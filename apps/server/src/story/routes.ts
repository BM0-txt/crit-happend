import {load as inventory} from '../inventory/model.ts'
import type {FastifyInstance,FastifyRequest} from 'fastify'
import {createHash} from 'node:crypto'
import type {SQLInputValue} from 'node:sqlite'
import type {Db} from '../storage/db.ts'
import {calendar,changeClock,definition,effects,engine,init,isScene,key,reject,type Entry,type World} from './engine.ts'

interface Context{
 project?:(req:FastifyRequest,map:string)=>Promise<{asset:string|null}>
 member:(req:FastifyRequest,dm?:boolean)=>Promise<{id:string,game:string,role:string}>
 atomic:<T>(db:Db,fn:()=>T|Promise<T>)=>Promise<T>
 body:(req:FastifyRequest)=>Record<string,unknown>
 fail:(status:number)=>never
}
const base='/games/:game/story'
export function storyRoutes(api:FastifyInstance,db:Db,ctx:Context){
 const one=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).get(...args)
 const run=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).run(...args)
 async function load(game:string){
   const state=await one('SELECT * FROM story_state WHERE game_id=?',game)
   if(!state)reject(404)
   const start=String(state.current_node),version=Number(state.version)
   const world:World={...init(),visits:{[start]:1},...JSON.parse(String(state.world))}
   const nodes=new Map<string,Entry>()
   for(const row of await db.prepare('SELECT * FROM story_nodes WHERE game_id=? ORDER BY id').all(game)){
     const id=String(row.id)
     nodes.set(id,{id,kind:String(row.kind),def:JSON.parse(String(row.definition))})
   }
   const life=new Map<string,string>()
   for(const row of await db.prepare('SELECT id,sheet FROM cast_members WHERE game_id=?').all(game)){
     life.set(String(row.id),JSON.parse(String(row.sheet)).life??'alive')
   }
   const logic=engine(world,start,nodes,life)
   // A decision may itself satisfy the destination's entry conditions.
   function blockedRoute(action:Entry){
     if(!action.def.to)return false
     try{
       engine(structuredClone(world),logic.current(),nodes,life).fire(action)
       return false
     }catch(err){
       if((err as {statusCode?:number}).statusCode!==409)throw err
       return true
     }
   }
   // Only committed changes call this helper. Previews never change a viewer's map.
   async function syncMap(force=false){
     const current=logic.current()
     if(!world.followSceneMap||(!force&&current===start))return
     const def=nodes.get(current)?.def
     const map=def?.public&&def.mapId
     if(!map||!await one('SELECT 1 FROM maps WHERE game_id=? AND id=?',game,map)){
       await run("DELETE FROM map_views WHERE game_id=? AND viewer='all'",game)
       return
     }
     await run(`INSERT INTO map_views(game_id,viewer,map_id,camera) VALUES(?,'all',?,?)
       ON CONFLICT(game_id,viewer) DO UPDATE SET map_id=excluded.map_id,camera=excluded.camera
       WHERE map_views.map_id<>excluded.map_id`,game,map,JSON.stringify({x:0,y:0,zoom:1,locked:false}))
   }
   return {world,version,nodes,blockedRoute,logic,life,syncMap}
 }
 async function view(game:string,dm:boolean){
   const {world,version,nodes,logic,blockedRoute}=await load(game)
   const date=calendar(world.clock)
   const current=logic.current()
   const available=[...nodes.values()].filter(logic.ready)
   if(!dm){
     const visible=(n:Entry)=>({id:n.id,title:n.def.title,text:n.def.text,kind:n.kind})
     const scene=nodes.get(current)!
     return {date,scene:scene.def.public?visible(scene):null,
       options:available.filter(n=>n.def.public&&!isScene(n)&&n.kind!=='event').map(visible),
       revealed:world.done.flatMap(id=>{const n=nodes.get(id);return n?.def.public?[visible(n)]:[]})}
   }
   const blocked=available.filter(blockedRoute).map(n=>n.id)
   return {version,current,world,date,nodes:[...nodes.values()],blocked,
     available:available.map(n=>n.id),alerts:available.filter(n=>n.def.mode==='notify').map(n=>n.id),
     countdowns:world.clock.enabled?[...nodes.values()].filter(n=>n.def.deadline!==undefined&&!world.done.includes(n.id))
       .map(n=>({id:n.id,remaining:Math.max(0,n.def.deadline!-world.clock.minute)})):[]}
 }
 // A projection belongs to one uninterrupted run of a session.
 type Card={title:string,text:string,source?:string,visual?:unknown}
 async function visual(req:FastifyRequest,game:string,source:string){
   const [kind,id,...rest]=source.split(':')
   if(!id||rest.length||!['image','map'].includes(kind))return ctx.fail(400)
   const map=kind==='map'?await ctx.project!(req,id):null
   const asset=map?map.asset:id
   if(!asset)return {map}
   const image=await one(`SELECT g.asset,g.revision FROM game_assets g JOIN assets a ON a.id=g.asset
     WHERE g.game_id=? AND g.asset=? AND g.audience='all' AND a.kind='image' AND a.trashed IS NULL
     AND NOT EXISTS(SELECT 1 FROM maps m WHERE m.game_id=g.game_id AND m.asset=g.asset AND json_extract(m.state,'$.fog')=1)`,game,asset)
   if(!image)return ctx.fail(403)
   return {map,image}
 }
 api.post(base+'/screen/preview',async req=>{
   const {game}=await ctx.member(req,true)
   return visual(req,game,String(ctx.body(req).source))
 })
 // The group screen lives in the database so every server instance shows the same card.
 // It belongs to one run of the session and starts empty when that run changes.
 type Screen={run:string,version:number,card:Card|null}
 async function screen(game:string):Promise<Screen>{
   const session=await one("SELECT id,running_since FROM sessions WHERE game_id=? AND status='active'",game)
   const stamp=session?JSON.stringify([session.id,session.running_since]):''
   const old=await one('SELECT run,version,card FROM screens WHERE game_id=?',game)
   if(old?.run===stamp)return {run:stamp,version:Number(old.version),card:old.card?JSON.parse(String(old.card)):null}
   await run('INSERT INTO screens VALUES(?,?,0,NULL) ON CONFLICT(game_id) DO UPDATE SET run=excluded.run,version=0,card=NULL',game,stamp)
   return {run:stamp,version:0,card:null}
 }
 // Saves only if nobody changed the screen since it was read.
 async function show(game:string,state:Screen,card:Card|null){
   const saved=await run('UPDATE screens SET card=?,version=version+1 WHERE game_id=? AND run=? AND version=?',
     card?JSON.stringify(card):null,game,state.run,state.version)
   return Number(saved.changes)>0
 }
 api.get(base+'/screen',async(req,reply)=>{
   const {game,role}=await ctx.member(req)
   reply.header('Cache-Control','no-store')
   let state=await screen(game)
   const card=state.card
   if(card?.source){
     let valid=false
     try{valid=JSON.stringify(await visual(req,game,card.source))===JSON.stringify(card.visual)}
     catch(err){
       if(role!=='dm')return {card:null}
     }
     // A card published meanwhile is not the one that failed the check, so re-read instead.
     if(!valid)state=await show(game,state,null)?{...state,version:state.version+1,card:null}:await screen(game)
   }
   return role==='dm'?state:{card:state.card&&{...state.card,source:undefined}}
 })
 api.post(base+'/screen',async req=>{
   const {game}=await ctx.member(req,true),b=ctx.body(req),state=await screen(game)
   if(!state.run||b.run!==state.run||b.version!==state.version)ctx.fail(409)
   let card:Card|null=null
   if(b.hide!==true){
     const {title,text}=b
     if(typeof title!=='string'||!title.trim()||title.length>200||
       typeof text!=='string'||text.length>10000)return ctx.fail(400)
     card={title:title.trim(),text:text.trim()}
     if(b.source){
       card.source=String(b.source)
       card.visual=await visual(req,game,card.source)
       if(JSON.stringify(card.visual)!==JSON.stringify(b.visual))return ctx.fail(409)
     }
   }
   if(!await show(game,state,card))ctx.fail(409)
   return {run:state.run,version:state.version+1,card}
 })
 api.get(base,async req=>{
   const {game,role}=await ctx.member(req)
   return view(game,role==='dm')
 })
 api.get(base+'/rehearsal',async(req,reply)=>{
   const {game}=await ctx.member(req,true)
   const {world,version,nodes,logic,life}=await load(game)
   reply.header('Cache-Control','no-store')
   return {world,version,current:logic.current(),nodes:[...nodes.values()],life:[...life]}
 })
 api.get(base+'/history',async req=>{
   const {game}=await ctx.member(req,true)
   return (await db.prepare('SELECT * FROM story_log WHERE game_id=? ORDER BY version').all(game))
     .map(r=>({...r,entry:JSON.parse(String(r.entry))}))
 })
 api.post(base+'/preview',async req=>{
   const {game}=await ctx.member(req,true),b=ctx.body(req)
   const {version,world,nodes,logic,blockedRoute}=await load(game)
   if(b.version!==version)reject(409)
   const node=nodes.get(key(b.id))
   if(!node)reject(404)
   // The engine mutates only the freshly loaded copy.
   const candidates=[...nodes.values()].filter(n=>!isScene(n)&&logic.ready(n)&&!blockedRoute(n))
   const override=b.override===true&&isScene(node)
   logic.fire(node,override)
   logic.automatic()
   const skipped=candidates.filter(n=>!logic.fired.includes(n.id)&&(!logic.ready(n)||blockedRoute(n))).map(n=>n.id)
   return {current:logic.current(),fired:logic.fired,facts:world.facts,skipped,override}
 })
 function scriptFields(def:Entry['def']){
   return {title:def.title,text:def.text??'',notes:def.notes??'',public:!!def.public}
 }
 async function draft(game:string,id:string,node?:Entry){
   if(!node||!isScene(node))reject(404)
   const doc='scene:'+createHash('sha256').update(node.id).digest('hex')
   const row=await one('SELECT version,content FROM draft_versions WHERE game_id=? AND owner=? AND document=? ORDER BY version DESC LIMIT 1',game,id,doc)
   const saved=row?JSON.parse(String(row.content)):null
   const current=scriptFields(node.def)
   if(saved?.applied)return {doc,current,revision:Number(row?.version),original:current,proposal:current}
   return {doc,current,revision:Number(row?.version??0),original:saved?.original??current,proposal:saved?.proposal??current}
 }
 const draftPath=base+'/drafts/:scene'
 async function inspect(req:FastifyRequest){
   const {game,id}=await ctx.member(req,true)
   const {nodes,version,logic}=await load(game)
   const scene=key((req.params as {scene:string}).scene)
   const {doc,...data}=await draft(game,id,nodes.get(scene))
   return {game,id,doc,data:{...data,version,scene,active:logic.current()===scene}}
 }
 api.get(draftPath,async req=>(await inspect(req)).data)
 api.put(draftPath,{bodyLimit:256*1024},async req=>ctx.atomic(db,async()=>{
   const {game,id,doc,data}=await inspect(req),b=ctx.body(req)
   if(b.revision!==data.revision||b.version!==data.version)reject(409)
   if(JSON.stringify(data.current)!==JSON.stringify(data.original)&&b.rebase!==true)reject(409)
   const proposal=scriptFields(definition(b.proposal))
   const original=data.current,revision=data.revision+1
   await run('INSERT INTO draft_versions VALUES(?,?,?,?,?,?,NULL)',game,id,doc,revision,JSON.stringify({original,proposal}),Date.now())
   return {...data,revision,original,proposal}
 }))
 api.post(base,{bodyLimit:128*1024},async req=>ctx.atomic(db,async()=>{
   const {id,game}=await ctx.member(req,true)
   let b=ctx.body(req)
   const actionId=key(b.actionId),action=key(b.action)
   const {version,world,nodes,logic,syncMap}=await load(game)
   if(b.version!==version||await one('SELECT 1 FROM story_log WHERE game_id=? AND action_id=?',game,actionId))reject(409)
   const session=await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game)
   const sessionId=session?String(session.id):null
   const before=logic.current()
   if(action==='applyDraft'){
     const node=nodes.get(key(b.id))
     if(!node||!isScene(node))reject(404)
     const d=await draft(game,id,node)
     if(!d.revision||b.revision!==d.revision||b.confirm!==true||
       JSON.stringify(d.current)!==JSON.stringify(d.original)||
       JSON.stringify(d.current)===JSON.stringify(d.proposal))reject(409)
     b={action:'define',id:node.id,kind:node.kind,definition:{...node.def,...d.proposal},actionId,version}
     await run('INSERT INTO draft_versions VALUES(?,?,?,?,?,?,NULL)',game,id,d.doc,d.revision+1,
       JSON.stringify({applied:true}),Date.now())
   }
   if(action==='followSceneMap'){
     if(typeof b.enabled!=='boolean')reject()
     world.followSceneMap=b.enabled
   }else if(action==='define'||action==='applyDraft'){
     const nodeId=key(b.id),kind=key(b.kind),def=definition(b.definition)
     if(!['scene','ending','event','decision','quest','dialogue'].includes(kind))reject()
     if(def.speaker&&(kind!=='dialogue'||!await one("SELECT id FROM cast_members WHERE game_id=? AND id=? AND kind='npc'",game,def.speaker)))reject()
     const entry={id:nodeId,kind,def}
     if(def.surprise&&kind!=='scene')reject()
     if(world.returnScene&&(nodeId===logic.current()||nodeId===world.returnScene)&&
       !!def.surprise!==!!nodes.get(nodeId)?.def.surprise)reject(409)
     if((def.mapId||def.itemIds)&&!isScene(entry))reject()
     if(def.mapId&&!await one('SELECT id FROM maps WHERE game_id=? AND id=?',game,def.mapId))reject()
     if(def.itemIds?.length){
       const catalog=(await inventory(db,game)).s.items
       if(def.itemIds.some(id=>!Object.hasOwn(catalog,id)))reject()
     }
     if(nodes.has(nodeId)&&nodes.get(nodeId)?.kind!==kind)reject(409)
     if((def.to&&isScene(entry))||(def.mode==='auto'&&kind!=='event'))reject()
     for(const ref of [def.parent,def.from,def.to]){
       if(ref&&(!nodes.has(ref)||!isScene(nodes.get(ref)!)))reject()
     }
     let parent=def.parent
     while(parent){
       if(parent===nodeId)reject()
       parent=nodes.get(parent)?.def.parent
     }
     await run(`INSERT INTO story_nodes VALUES(?,?,?,?) ON CONFLICT(game_id,id)
       DO UPDATE SET definition=excluded.definition`,game,nodeId,kind,JSON.stringify(def))
     const prior=nodes.get(nodeId)?.def
     if(nodeId===before&&(prior?.mapId!==def.mapId||prior?.public!==def.public)){
       nodes.set(nodeId,entry)
       await syncMap(true)
     }
   }else{
     if(!sessionId)reject(409)
     if(b.session!==undefined&&b.session!==sessionId)reject(409)
     if(action==='fire'){
       const node=nodes.get(key(b.id))
       if(!node)reject(404)
       logic.fire(node,b.override===true)
     }else if(action==='resumeScene'){
       logic.resume()
     }else if(action==='improvise'){
       if(typeof b.text!=='string'||!b.text.trim()||b.text.length>16000)reject()
       logic.apply(effects(b.effects??[]))
     }else if(action==='clock')changeClock(world,b.clock)
     else if(action==='advance')logic.advance(b.minutes)
     else if(action!=='evaluate')reject()
     logic.automatic()
   }
   await syncMap(action==='followSceneMap')
   const entry=JSON.stringify({command:b,before,after:logic.current(),fired:logic.fired.map(k=>nodes.get(k)),
     minute:world.clock.enabled?world.clock.minute:null})
   if(!(await run('UPDATE story_state SET current_node=?,world=?,version=version+1 WHERE game_id=? AND version=?',
     logic.current(),JSON.stringify(world),game,version)).changes)reject(409)
   await run('INSERT INTO story_log(game_id,version,action_id,actor,session_id,entry) VALUES(?,?,?,?,?,?)',
     game,version+1,actionId,id,sessionId,entry)
   if(sessionId)await run('INSERT INTO events(game_id,session_id,action_id,kind,payload) VALUES(?,?,?,?,?)',
      game,sessionId,'story:'+actionId,'story.'+action,JSON.stringify({actor:id,version:version+1}))
   return view(game,true)
 }))

 // Runs inside the inventory transaction. A failed consequence rolls back both modules.
 async function syncItems(game:string,actor:string,version:number,before:Record<string,boolean>,after:Record<string,boolean>,minutes:number){
   const keys=[...new Set([...Object.keys(before),...Object.keys(after)])]
   const changed=keys.filter(k=>!!before[k]!==!!after[k])
   if(!changed.length&&!minutes)return
   const state=await load(game),{world,logic}=state
   const active=await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game)
   const session=active?String(active.id):null
   if(minutes){
     if(!session||!world.clock.enabled||world.clock.paused||world.clock.minute+minutes>1e9)reject(409)
     world.clock.minute+=minutes
   }
   for(const k of changed)world.facts[k]=!!after[k]
   if(session)logic.automatic()
   const actionId='inventory/'+version
   await state.syncMap()
   const entry={inventoryVersion:version,minutes,changes:changed.map(k=>[k,!!after[k]]),fired:logic.fired.map(k=>state.nodes.get(k))}
   await run('UPDATE story_state SET world=?,current_node=?,version=version+1 WHERE game_id=?',JSON.stringify(world),logic.current(),game)
   await run('INSERT INTO story_log(game_id,version,action_id,actor,session_id,entry) VALUES(?,?,?,?,?,?)',
     game,state.version+1,actionId,actor,session,JSON.stringify(entry))
   if(session&&logic.fired.length)await run('INSERT INTO events(game_id,session_id,action_id,kind,payload) VALUES(?,?,?,?,?)',
     game,session,actionId,'story.inventory',JSON.stringify({version:state.version+1}))
 }

 async function syncCombat(game:string,actor:string,version:number,session:string,changes:unknown){
   const state=await load(game),{world,logic}=state
   logic.apply(effects(changes))
   logic.automatic()
   const actionId='combat/'+version
   await state.syncMap()
   const entry={combatVersion:version,changes,fired:logic.fired.map(k=>state.nodes.get(k))}
   await run('UPDATE story_state SET world=?,current_node=?,version=version+1 WHERE game_id=?',JSON.stringify(world),logic.current(),game)
   await run('INSERT INTO story_log(game_id,version,action_id,actor,session_id,entry) VALUES(?,?,?,?,?,?)',
     game,state.version+1,actionId,actor,session,JSON.stringify(entry))
   if(logic.fired.length)await run('INSERT INTO events(game_id,session_id,action_id,kind,payload) VALUES(?,?,?,?,?)',
     game,session,actionId,'story.combat',JSON.stringify({version:state.version+1}))
 }
 async function fireMap(game:string,actor:string,event:string,action:string,override:boolean){
   const active=await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game)
   if(!active)reject(409)
   const state=await load(game),{world,logic}=state,node=state.nodes.get(event)
   if(!node||node.kind!=='event')reject(404)
   logic.fire(node,override)
   logic.automatic()
   const actionId='map/'+action
   await state.syncMap()
   const entry={mapAction:action,override,fired:logic.fired.map(k=>state.nodes.get(k))}
   await run('UPDATE story_state SET world=?,current_node=?,version=version+1 WHERE game_id=?',JSON.stringify(world),logic.current(),game)
   await run('INSERT INTO story_log(game_id,version,action_id,actor,session_id,entry) VALUES(?,?,?,?,?,?)',
     game,state.version+1,actionId,actor,String(active.id),JSON.stringify(entry))
   await run('INSERT INTO events(game_id,session_id,action_id,kind,payload) VALUES(?,?,?,?,?)',
     game,String(active.id),actionId,'story.map',JSON.stringify({version:state.version+1}))
 }
 async function settleQuest(game:string,actor:string,quest:string,outcome:string,changes:unknown){
   const active=await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game)
   if(!active)reject(409)
   const {world,logic,version,nodes,syncMap}=await load(game)
   const before=logic.current()
   logic.apply(effects(changes))
   logic.apply(effects([{key:'quest.'+quest,set:outcome}]))
   logic.automatic()
   const actionId='quest/'+quest+'/'+(version+1)
   await syncMap()
   const entry={quest,outcome,changes,before,after:logic.current(),fired:logic.fired.map(k=>nodes.get(k))}
   await run('UPDATE story_state SET world=?,current_node=?,version=version+1 WHERE game_id=?',JSON.stringify(world),logic.current(),game)
   await run('INSERT INTO story_log(game_id,version,action_id,actor,session_id,entry) VALUES(?,?,?,?,?,?)',
     game,version+1,actionId,actor,String(active.id),JSON.stringify(entry))
   await run('INSERT INTO events(game_id,session_id,action_id,kind,payload) VALUES(?,?,?,?,?)',
     game,String(active.id),actionId,'story.quest',JSON.stringify({version:version+1}))
 }
 async function publishedMap(req:FastifyRequest,game:string,id:string){
   const card=(await screen(game)).card
   return card?.source==='map:'+id&&JSON.stringify(card.visual)===JSON.stringify(await visual(req,game,card.source))
 }
 return {syncItems,syncCombat,fireMap,load,settleQuest,publishedMap}
}
