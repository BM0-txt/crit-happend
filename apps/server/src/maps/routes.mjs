import {randomUUID,createHash} from 'node:crypto'
import {renderFog} from './fog-image.mjs'
import {fail,obj,key,text,num,choice,initial,point,points,cell,fogFor,measure,area} from './geometry.mjs'
import {asDb} from '../storage/db.ts'
const base='/games/:game/maps'
const path=base+'/:map'
const json=JSON.stringify
const parse=JSON.parse
const at=({x,y})=>({x,y})

export function mapRoutes(api,db,ctx){
 db=asDb(db)
 // one/all/run and members/assigned return promises: every use is awaited.
 const one=(sql,...args)=>db.prepare(sql).get(...args)
 const all=(sql,...args)=>db.prepare(sql).all(...args)
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 const members=(game,user)=>one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,user)
 async function checkViewer(game,user){
   if(user!=='screen'&&user!=='all'&&!await members(game,user))fail(404)
   return user
 }
 function assigned(game,user){
   return one('SELECT * FROM map_views WHERE game_id=? AND viewer IN (?,?) ORDER BY viewer=? DESC LIMIT 1',game,user,'all',user)
 }
 async function read(req,viewer,projection,assignedMap){
   const {game,id,role}=await ctx.member(req)
   if(!projection&&viewer!==undefined&&role!=='dm')fail(403)
   const user=viewer===undefined?id:await checkViewer(game,key(viewer)),dm=viewer===undefined&&role==='dm'
   const map=key(projection??assignedMap??req.params.map),target=await assigned(game,user)
   if(!projection&&!dm&&target?.map_id!==map)fail(403)
   const row=await one('SELECT * FROM maps WHERE game_id=? AND id=?',game,map)
   if(!row)fail(404)
   const m=parse(row.state),combat=await ctx.combatContext(req,viewer)
   const fog=fogFor(m,user)
   const clear=p=>dm||(!m.fog||fog[cell(p)]==='visible')
   const layer=k=>dm||m.layers[k].visible
   async function tokenVisible(t){
     if(!dm&&t.assignedOnly&&!await one('SELECT 1 FROM character_owners WHERE game_id=? AND template_id=?',game,t.character))return false
     return dm||(!t.hidden&&layer('tokens')&&clear(t)&&!combat.f.units.some(u=>u.id===t.character&&u.hidden))
   }
   async function background(){
     if(!ctx.files||dm||!m.fog||!row.asset||!layer('background')||!Object.keys(fog).length)return
     const source=await one(`SELECT v.hash,f.mime FROM game_assets g JOIN assets a ON a.id=g.asset
       JOIN asset_versions v ON v.asset=g.asset AND v.revision=g.revision JOIN media_files f ON f.hash=v.hash
       WHERE g.game_id=? AND g.asset=? AND a.trashed IS NULL AND a.kind='image' AND
       (g.audience='all' OR (g.audience='selected' AND EXISTS(SELECT 1 FROM asset_readers
       WHERE game_id=g.game_id AND asset=g.asset AND reader=?)))`,game,row.asset,user)
     if(!source)return
     const view={width:m.width,height:m.height,cells:fog}
     const stamp=createHash('sha256').update(json([game,map,source.hash,view])).digest('hex')
     return {source,view,stamp,url:'/maps/'+map+'/background?stamp='+stamp+(projection?'&group=1':'')}
   }
   async function show(){
     const marks=(await all('SELECT * FROM map_marks WHERE game_id=? AND map_id=? AND (expires IS NULL OR expires>?)',game,map,Date.now()))
       .filter(r=>!r.private||(r.author===id&&viewer===undefined))
       .map(r=>({id:r.id,expires:r.expires,private:!!r.private,canErase:dm||r.author===id,...parse(r.data)}))
       .filter(r=>layer('drawings')&&r.points.every(clear))
     const combatView=await combat.view()
     const unitIds=combat.f.units.filter(u=>dm||!u.hidden).map(u=>u.id)
     // Two passes keep the old order: every visibility check first, then the token details.
     const visible=[],tokens=[]
     for(const entry of Object.entries(m.tokens))if(await tokenVisible(entry[1]))visible.push(entry)
     for(const [k,t] of visible){
       const unit=combatView.units[unitIds.indexOf(t.character)]
       const controlled=await combat.controls(t.character)
       const sheet=controlled?(await combat.data(t.character)).values:undefined
       const dead=controlled?sheet.life==='dead':unit?.dead===true
       const speed=sheet?.speed
       const moved=combat.f.units.find(u=>u.id===t.character)?.moved
       const remaining=typeof speed==='number'&&moved!==undefined?Math.max(0,speed-moved):undefined
       tokens.push({id:k,...at(t),size:t.size,rotation:t.rotation,label:t.label,unit,controlled,remaining,dead:dead||undefined,
         pending:controlled&&m.pending[k]?.actor===user?m.pending[k].points.at(-1):undefined,
         character:controlled?t.character:undefined,policy:controlled?t.policy:undefined})
     }
     const objects=Object.entries(m.objects).filter(([,o])=>dm||(!o.hidden&&o.layer!=='dm'&&layer(o.layer)&&clear(o)))
       .map(([k,o])=>({id:k,...at(o),title:o.title,description:o.description,state:o.state,layer:o.layer,
         blocked:o.blocked||undefined,link:dm?o.link:undefined,canTravel:!!o.link}))
     const layers=Object.fromEntries(Object.entries(m.layers).filter(([k])=>dm||k!=='dm'))
     const shared=row.asset&&await one(`SELECT 1 FROM game_assets g WHERE g.game_id=? AND g.asset=? AND
       (audience='all' OR (audience='selected' AND EXISTS(SELECT 1 FROM asset_readers WHERE game_id=g.game_id AND asset=g.asset AND reader=?)))`,game,row.asset,user)
     const result={id:map,title:row.title,version:row.version,width:m.width,height:m.height,kind:m.kind,
       grid:layer('grid')?m.grid:null,scale:m.scale,pixels:m.pixels,unit:m.unit,layers,marks,tokens,objects,
       fog:m.fog,cells:m.fog?fog:{},background:(await background())?.url,camera:target?.map_id===map?parse(target.camera):null,
       asset:dm||(!m.fog&&shared&&layer('background'))?row.asset:null,drawing:m.drawing}
     return dm?{...result,editor:m,checkpoints:(await all('SELECT name FROM map_saves WHERE game_id=? AND map_id=?',game,map)).map(r=>r.name)}:result
   }
   return {game,id,user,dm,map,target,row,m,combat,clear,tokenVisible,show,background}
 }
 api.get(base,async req=>{
   const {game,id,role}=await ctx.member(req)
   const mine=await assigned(game,id)
   if(req.query?.current==='1'){
     if(role==='dm'||!mine)return {map:null}
     const map=await (await read(req,undefined,undefined,mine.map_id)).show()
     const image=map.asset?await one('SELECT asset,revision FROM game_assets WHERE game_id=? AND asset=?',game,map.asset):null
     return {map,image}
   }
   return role==='dm'?await all('SELECT id,title,version FROM maps WHERE game_id=?',game):
     mine?await all('SELECT id,title,version FROM maps WHERE game_id=? AND id=?',game,mine.map_id):[]
 })
 api.post(base,async req=>ctx.atomic(db,async()=>{
   const {game}=await ctx.member(req,true),b=ctx.body(req),map=randomUUID()
   const asset=b.asset==null?null:key(b.asset)
   if(asset&&!await one("SELECT 1 FROM game_assets g JOIN assets a ON a.id=g.asset WHERE game_id=? AND asset=? AND a.kind='image' AND a.trashed IS NULL",game,asset))fail(404)
   await run('INSERT INTO maps(game_id,id,title,asset,state) VALUES(?,?,?,?,?)',game,map,text(b.title),asset,json(initial(b)))
   return {id:map,version:0}
 }))
 api.get(path,async req=>await (await read(req,req.query?.viewer)).show())
 api.get(path+'/background',async(req,reply)=>{
   reply.header('Cache-Control','private, no-store')
   async function authorize(){
     const {game,role}=await ctx.member(req)
     const map=key(req.params.map),group=req.query.group==='1'
     if(group&&role!=='dm'&&!await ctx.publishedMap(req,game,map))fail(403)
     const image=await (await (group?read(req,'all',map):read(req))).background()
     if(!image||image.stamp!==req.query.stamp)fail(404)
     return image
   }
   const {source,view,stamp}=await authorize()
   const png=await renderFog(ctx.files,source,view,stamp).catch(()=>fail(503))
   await authorize()
   return reply.type('image/png').send(png)
 })
 api.get(path+'/trash',async req=>{
   const {game,map,id,dm,clear,m}=await read(req)
   if(!dm&&!m.layers.drawings.visible)fail(403)
   return (await all('SELECT * FROM mark_bin WHERE game_id=? AND map_id=? AND (author=? OR (?=1 AND private=0))',game,map,id,Number(dm)))
     .map(({data,...r})=>({...r,...parse(data)})).filter(r=>r.points.every(clear))
 })
 api.post(path+'/preview',async req=>{
   const {m,tokenVisible}=await read(req),b=ctx.body(req)
   if(b.action==='measure')return {distance:measure(m,points(m,b.points)),unit:m.unit}
   if(b.action!=='area')fail()
   const inside=area(m,b),tokens=[]
   for(const k of Object.keys(m.tokens))if(await tokenVisible(m.tokens[k])&&inside(m.tokens[k]))tokens.push(k)
   return {tokens}
 })
 api.post(path,{bodyLimit:262144},async req=>ctx.atomic(db,async()=>{
   const {game,id,dm,map,row,m,combat,clear,tokenVisible,target}=await read(req)
   const b=ctx.body(req),action=key(b.action),actionId=key(b.actionId)
   if(!dm&&!['move','draw','erase','restoreMarks','camera'].includes(action))fail(403)
   if(row.version!==b.version||await one('SELECT 1 FROM map_log WHERE game_id=? AND action_id=?',game,actionId))fail(409)
   const unlocked=k=>{if(!m.layers[k]||m.layers[k].locked)fail(409)}
   const cast=k=>one('SELECT 1 FROM sheets WHERE game_id=? AND id=?',game,k)
   const checkMap=async k=>{if(!await one('SELECT 1 FROM maps WHERE game_id=? AND id=?',game,k))fail(404);return k}
   const send=async(viewer,destination,camera)=>{
     if(viewer==='all')await run('DELETE FROM map_views WHERE game_id=? AND viewer<>?',game,'screen')
     await run('INSERT INTO map_views VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET map_id=excluded.map_id,camera=excluded.camera',game,viewer,destination,json(camera))
   }
   async function recycleMarks(mark){
     await run(`INSERT OR REPLACE INTO mark_bin SELECT game_id,map_id,id,author,private,data,?,? FROM map_marks
       WHERE game_id=? AND map_id=? AND expires IS NULL AND (author=? OR (?=1 AND private=0))
       AND ((? IS NULL AND private=0) OR id=?)`,id,Date.now(),game,map,id,Number(dm),mark,mark)
   }
   if(['object','interact','token'].includes(action)){delete m.undo;delete m.redo}
   let result={}
   if(action==='camera'){
     const viewer=dm?await checkViewer(game,key(b.viewer??'all')):id
     if(!dm&&parse(target.camera).locked)fail(403)
     const camera={...point(m,b),zoom:num(b.zoom??1,0.1,20),locked:dm&&b.locked===true}
     await send(viewer,map,camera)
   }else if(action==='layer'){
     const k=key(b.layer),l=m.layers[k]
     if(!l)fail()
     for(const field of ['visible','locked'])if(b[field]!==undefined)l[field]=choice(b[field],[true,false])
     if(b.opacity!==undefined)l.opacity=num(b.opacity,0,100)
     if(b.order!==undefined)l.order=num(b.order,0,100)
     if(k==='drawings'&&b.drawing!==undefined)m.drawing=choice(b.drawing,[true,false])
   }else if(['fog','fogUndo','fogRedo'].includes(action)){
     unlocked('fog')
     if(action!=='fog'){
       const source=action==='fogUndo'?'fogUndo':'fogRedo'
       if(!m[source])fail(409)
       m[source==='fogUndo'?'fogRedo':'fogUndo']={cells:m.cells,personal:m.personal,fog:m.fog}
       Object.assign(m,m[source]);delete m[source]
     }else{
       delete m.fogRedo
       m.fogUndo=structuredClone({cells:m.cells,personal:m.personal,fog:m.fog})
       if(b.enabled!==undefined)m.fog=choice(b.enabled,[true,false])
       if(b.points){
         const viewer=await checkViewer(game,key(b.viewer??'all'))
         const cells=viewer==='all'?m.cells:(m.personal[viewer]??={})
         for(const p of points(m,b.points,5000)){
           if(viewer!=='all'&&b.state==='inherit')delete cells[cell(p)]
           else cells[cell(p)]=choice(b.state,['visible','explored','unexplored','dm'])
         }
       }
     }
   }else if(action==='token'){
     unlocked('tokens')
     const k=b.id?key(b.id):randomUUID(),character=key(b.character)
     if(!await cast(character)||Object.entries(m.tokens).some(([other,t])=>other!==k&&t.character===character))fail(409)
     m.tokens[k]={...point(m,b),character,label:text(b.label??'Token'),size:num(b.size??1,0.1,100),rotation:num(b.rotation??0,0,360),
       policy:choice(b.policy??'locked',['free','approval','locked']),hidden:b.hidden===true}
     delete m.pending[k];delete m.undo
     result={token:k}
   }else if(action==='object'){
     const k=b.id?key(b.id):randomUUID(),layer=choice(b.layer??'objects',['objects','environment','effects','dm'])
     unlocked(layer)
     if(m.objects[k])unlocked(m.objects[k].layer)
     const event=b.event?key(b.event):null
     if(event&&!await one("SELECT 1 FROM story_nodes WHERE game_id=? AND id=? AND kind='event'",game,event))fail(404)
     m.objects[k]={...point(m,b),title:text(b.title),description:b.description?text(b.description,4000):'',
       state:text(b.state??'idle'),notes:b.notes?text(b.notes,4000):'',link:b.link?await checkMap(key(b.link)):null,
       hidden:b.hidden===true,blocked:b.blocked===true,layer,requires:b.requires?text(b.requires):null,
       dc:b.dc==null?null:num(b.dc,0,100),event}
     result={object:k}
   }else if(action==='interact'){
     const o=m.objects[key(b.id)]
     if(!o)fail(404)
     unlocked(o.layer)
     const world=parse((await one('SELECT world FROM story_state WHERE game_id=?',game)).world)
     if(b.override!==true&&((o.requires&&!world.facts?.[o.requires])||(o.dc!==null&&num(b.total,-1000)<o.dc)))fail(409)
     o.state=text(b.state)
     if(b.blocked!==undefined)o.blocked=choice(b.blocked,[true,false])
     if(o.event&&b.fire===true)await ctx.fireMap(game,id,o.event,actionId,b.override===true)
     if(o.link&&b.travel===true)await send(await checkViewer(game,key(b.viewer??'all')),o.link,{})
   }else if(action==='move'||action==='resolve'){
     unlocked('tokens')
     const k=key(b.id),t=m.tokens[k]
     if(!t||!await tokenVisible(t))fail(404)
     const request=action==='resolve'?m.pending[k]:null
     if(action==='resolve'&&!request)fail(404)
     if(request&&b.approve===false)delete m.pending[k]
     else{
       const moving=request?await read(req,request.actor):{combat,clear,tokenVisible,dm}
       if(!moving.dm&&(!await moving.combat.controls(t.character)||!await moving.tokenVisible(t)||t.policy==='locked'))fail(403)
       const dead=(await combat.data(t.character)).values.life==='dead'
       if(dead&&!moving.dm)fail(409)
       if(request&&(b.approve!==true||request.origin.x!==t.x||request.origin.y!==t.y))fail(409)
       const route=request?request.points:points(m,b.points)
       const distance=measure(m,[at(t),...route],dm&&!request&&b.override===true?undefined:moving.clear)
       if(!dm&&t.policy==='approval'){
         if(m.pending[k])fail(409)
         m.pending[k]={actor:id,points:route,origin:at(t)}
         result={pending:true,distance}
       }else{
         const f=combat.f
         const u=f.units.find(u=>u.id===t.character)
         if(!moving.dm&&f.status==='paused')fail(409)
         if(!dead&&f.status==='active'&&(!dm||request||u)){
           const session=await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game)
           if(!session||!u)fail(409)
           const s=(await combat.data(t.character)).values
           if(!dm||request||b.override!==true){
             if(f.current!==u.id||!s.hp||['dead','unconscious','archived'].includes(s.life)||
               (f.modes.effects!=='manual'&&u.effects.some(e=>e.block))||typeof s.speed!=='number'||u.moved+distance>s.speed)fail(409)
           }
           u.moved+=distance
           delete f.undo;delete f.redo
           const v=combat.version+1
           await run('UPDATE combat_state SET version=?,state=? WHERE game_id=?',v,json(f),game)
           await run('INSERT INTO combat_log(game_id,version,action_id,actor,session_id,audience,entry) VALUES(?,?,?,?,?,?,?)',
             game,v,'map/'+actionId,id,session.id,'dm',json({map,token:k,distance}))
           await run('INSERT INTO events(game_id,session_id,action_id,kind,payload) VALUES(?,?,?,?,?)',game,session.id,'map/'+actionId,'map.move',json({version:v}))
         }
         delete m.redo
         if(['active','paused'].includes(f.status))delete m.undo
         else m.undo={[k]:at(t)}
         Object.assign(t,route.at(-1));delete m.pending[k]
         result={distance}
       }
     }
   }else if(['group','undo','redo'].includes(action)){
     unlocked('tokens')
     if(['active','paused'].includes(combat.f.status))fail(409)
     if(action!=='group'){
       if(!m[action])fail(409)
       const reverse={}
       for(const [k,p] of Object.entries(m[action])){
         if(!m.tokens[k]||m.pending[k])fail(409)
         reverse[k]=at(m.tokens[k])
         Object.assign(m.tokens[k],p)
       }
       m[action==='undo'?'redo':'undo']=reverse
       delete m[action]
     }else{
       delete m.redo
       if(!Array.isArray(b.ids)||!b.ids.length)fail()
       m.undo={}
       for(const k of new Set(b.ids.map(key))){
         const t=m.tokens[k]
         if(!t)fail(404)
         m.undo[k]=at(t)
         const dest=point(m,{x:t.x+num(b.dx,-1000),y:t.y+num(b.dy,-1000)})
         measure(m,[t,dest],()=>true)
         Object.assign(t,dest);delete m.pending[k]
       }
     }
   }else if(action==='restoreMarks'){
     unlocked('drawings')
     if(!dm&&(!m.drawing||!m.layers.drawings.visible))fail(403)
     if(!Array.isArray(b.ids)||!b.ids.length||b.ids.length>100)fail()
     for(const mark of new Set(b.ids.map(key))){
       const old=await one('SELECT * FROM mark_bin WHERE game_id=? AND map_id=? AND id=? AND (author=? OR (?=1 AND private=0))',game,map,mark,id,Number(dm))
       if(!old)fail(404)
       if(!parse(old.data).points.every(clear))fail(403)
       if(await one('SELECT 1 FROM map_marks WHERE game_id=? AND map_id=? AND id=?',game,map,mark))fail(409)
       await run('INSERT INTO map_marks VALUES(?,?,?,?,?,NULL,?)',game,map,mark,old.author,old.private,old.data)
       await run('DELETE FROM mark_bin WHERE game_id=? AND map_id=? AND id=?',game,map,mark)
     }
   }else if(action==='draw'||action==='erase'){
     unlocked('drawings')
     if(!dm&&(!m.drawing||!m.layers.drawings.visible))fail(403)
     if(action==='erase'){
       await recycleMarks(key(b.id))
       if(!(await run('DELETE FROM map_marks WHERE game_id=? AND map_id=? AND id=? AND (author=? OR (?=1 AND private=0))',game,map,key(b.id),id,Number(dm))).changes)fail(404)
     }else{
       const p=points(m,b.points),kind=choice(b.kind,['ping','line','arrow','text','circle','rectangle','free'])
       if(!p.every(clear))fail(403)
       if(!/^#[a-fA-F0-9]{6}$/.test(b.color??'#00ffff'))fail()
       const data={points:p,kind,color:b.color??'#00ffff',text:b.text?text(b.text,500):''}
       const mark=randomUUID(),ttl=b.ttl??(kind==='ping'?3000:0)
       await run('INSERT INTO map_marks VALUES(?,?,?,?,?,?,?)',game,map,mark,id,Number(b.private===true),num(ttl,0,86400000)?Date.now()+ttl:null,json(data))
       result={mark}
     }
   }else if(action==='save'||action==='restore'){
     const name=text(b.name)
     if(action==='save'){
       const marks=await all('SELECT * FROM map_marks WHERE game_id=? AND map_id=? AND private=0 AND expires IS NULL',game,map)
       const snap={...m,pending:{},undo:undefined,redo:undefined,fogUndo:undefined,fogRedo:undefined}
       await run('INSERT INTO map_saves VALUES(?,?,?,?,?) ON CONFLICT DO UPDATE SET state=excluded.state,marks=excluded.marks',game,map,name,json(snap),json(marks))
     }else{
       if(['active','paused'].includes(combat.f.status))fail(409)
       const saved=await one('SELECT * FROM map_saves WHERE game_id=? AND map_id=? AND name=?',game,map,name)
       if(!saved)fail(404)
       delete m.undo;delete m.redo;delete m.fogUndo;delete m.fogRedo
       Object.assign(m,parse(saved.state))
       await recycleMarks(null)
       for(const mark of parse(saved.marks))await run('DELETE FROM mark_bin WHERE game_id=? AND map_id=? AND id=?',game,map,mark.id)
       await run('DELETE FROM map_marks WHERE game_id=? AND map_id=? AND private=0',game,map)
       for(const mark of parse(saved.marks))if(await members(game,mark.author))
         await run('INSERT INTO map_marks VALUES(?,?,?,?,0,NULL,?)',game,map,mark.id,mark.author,mark.data)
     }
   }else if(action==='reset'){
     const layer=key(b.layer)
     unlocked(layer)
     if(layer==='tokens'){m.tokens={};m.pending={};delete m.undo;delete m.redo}
     else if(layer==='fog'){m.cells={};m.personal={};delete m.fogUndo;delete m.fogRedo}
     else if(layer==='drawings'){await recycleMarks(null);await run('DELETE FROM map_marks WHERE game_id=? AND map_id=? AND private=0',game,map)}
     else for(const [k,o] of Object.entries(m.objects))if(o.layer===layer)delete m.objects[k]
   }else fail()
   const v=row.version+1
   await run('UPDATE maps SET version=?,state=? WHERE game_id=? AND id=?',v,json(m),game,map)
   await run('INSERT INTO map_log(game_id,map_id,version,action_id,actor,action) VALUES(?,?,?,?,?,?)',game,map,v,actionId,id,action)
   return {version:v,...result}
 }))
 return async(req,map)=>{
   const v=await (await read(req,'all',map)).show()
   return {width:v.width,height:v.height,grid:v.grid,asset:v.asset,fog:v.fog,cells:v.cells,background:v.background,
     marks:v.marks.filter(r=>!r.private&&!r.expires).map(({points,kind,color,text})=>({points,kind,color,text})),
     tokens:v.tokens.map(({x,y,label})=>({x,y,label})),
     objects:v.objects.map(({x,y,title})=>({x,y,title}))}
 }
}

