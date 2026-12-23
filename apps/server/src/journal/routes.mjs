import {recoveryRoutes} from './recovery.mjs'
import {chronicleRoutes} from './chronicle.mjs'
import {trackRoutes} from './tracks.mjs'
import {inventory} from '../inventory/routes.ts'
import {randomUUID} from 'node:crypto'
const base='/games/:game/journal'

export function journalRoutes(api,db,{member,atomic,body,fail,readable,load,settleQuest,assetDir}){
 const one=(sql,...args)=>db.prepare(sql).get(...args)
 const all=(sql,...args)=>db.prepare(sql).all(...args)
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 function text(v,n=120){
   if(typeof v!=='string'||!v.trim()||v.length>n)fail(400)
   return v.trim()
 }
 function choice(v,allowed){if(!allowed.includes(v))fail(400);return v}
 function list(v=[]){
   if(!Array.isArray(v)||v.length>50)fail(400)
   return [...new Set(v.map(x=>text(x)))].sort()
 }
 trackRoutes(api,db,{member,atomic,body,fail,load,settleQuest,one,all,run,text,list,choice})
 async function policy(game){
   const mode=(await one('SELECT mode FROM journal_policy WHERE game_id=?',game))?.mode??'private'
   const dm=(await one("SELECT identity_id FROM memberships WHERE game_id=? AND role='dm'",game))?.identity_id
   return {mode,dm}
 }
 async function access(m,b,kind){
   const {game,id,role}=m
   const audience=choice(b.audience??(kind==='event'?'dm':kind==='message'?'all':'private'),
     kind==='message'?['all','selected']:kind==='event'?['all','selected','dm']:['private','all','selected'])
   const readers=list(b.readers).filter(x=>x!==id)
   if((audience==='selected')!==!!readers.length)fail(400)
   for(const user of readers)if(!await one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,user))fail(404)
   if(kind==='message'&&audience==='selected'&&role!=='dm'){
     const {mode,dm}=await policy(game)
     if(readers.some(x=>x!==dm)){
       if(mode==='disabled')fail(403)
       if(mode==='monitored'&&(!dm||!readers.includes(dm)))fail(409)
     }
   }
   return {audience,readers}
 }
 function visible(m,r){
   return r.audience==='all'||r.author===m.id||(r.audience==='dm'&&m.role==='dm')||
     (r.audience==='selected'&&JSON.parse(r.readers).includes(m.id))
 }
 async function entry(m,id){
   const r=await one('SELECT * FROM journal WHERE game_id=? AND id=?',m.game,text(id))
   if(!r||!visible(m,r)||await one('SELECT 1 FROM note_bin WHERE game_id=? AND note=?',m.game,r.id))fail(404)
   return r
 }
 // Both checkers read the database, so they are async and must be awaited one id at a time.
 // The item catalog is still loaded only when the first item reference is checked.
 function attachments(m){
   const dm=m.role==='dm'
   let catalog
   const images=new Map()
   return {
     item:async id=>Object.hasOwn(catalog??=(await (await inventory(db,m.game,m.id,dm)).view()).items,id),
     image:async id=>{
       if(!images.has(id))images.set(id,(await readable?.(m.game,id,m.id,dm))?.kind==='image')
       return images.get(id)
     }
   }
 }
 async function keep(ids,can){
   const kept=[]
   for(const id of ids)if(await can(id))kept.push(id)
   return kept
 }
 async function content(m,b,kind,scope){
   const images=list(b.images),items=list(b.items),can=attachments(m)
   for(const id of images)if(!await can.image(id))fail(404)
   for(const id of items)if(!await can.item(id))fail(404)
   const value={images,items,text:text(b.text,16000),category:text(b.category??kind),tags:list(b.tags),
     links:list(b.links),format:choice(b.format??'plain',['plain','markdown'])}
   if(kind==='message'){
     value.channel=text(b.channel??'general')
     value.mentions=list(b.mentions)
     for(const user of value.mentions){
       if(!await one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',m.game,user)||
         (scope.audience==='selected'&&!scope.readers.includes(user)&&user!==m.id))fail(400)
     }
     if(b.reply){
       const parent=await entry(m,b.reply)
       if(parent.kind!=='message'||JSON.parse(parent.content).channel!==value.channel||
          parent.audience!==scope.audience)fail(409)
       const users=[...JSON.parse(parent.readers),parent.author].sort()
       if(scope.audience==='selected'&&JSON.stringify(users)!==JSON.stringify([...scope.readers,m.id].sort()))fail(409)
       value.reply=parent.id
     }
   }else{
     value.pinned=b.pinned===true
     value.characters=list(b.characters)
     value.location=b.location?text(b.location):null
     value.importance=choice(b.importance??'normal',['low','normal','high'])
     value.consequences=list(b.consequences)
     value.summary=kind==='event'&&b.summary!==false
   }
   return JSON.stringify(value)
 }
 api.get(base+'/policy',async req=>policy((await member(req)).game))
 api.get(base+'/context',async req=>{
   const {game,id,role}=await member(req),dm=role==='dm'
   const people=await all(`SELECT m.identity_id AS id,m.role,coalesce(a.display_name,'Gost '||substr(m.identity_id,1,8)) AS name
     FROM memberships m LEFT JOIN accounts a ON a.id=m.identity_id WHERE game_id=? ORDER BY name`,game)
   const sessions=await all('SELECT id,title,status FROM sessions WHERE game_id=? ORDER BY rowid DESC',game)
   const characters=(await all("SELECT id,kind,sheet FROM sheets WHERE game_id=? AND (kind='pc' OR ?)",game,Number(dm)))
     .map(c=>({id:c.id,kind:c.kind,name:dm?JSON.parse(c.sheet).name||c.id:c.id}))
   const scenes=dm?await all(`SELECT id,json_extract(definition,'$.title') AS title FROM story_nodes
     WHERE game_id=? AND kind IN ('scene','ending')`,game):[]
   const scene=dm?(await one('SELECT current_node FROM story_state WHERE game_id=?',game))?.current_node:undefined
   return {id,dm,people,sessions,characters,scenes,scene}
 })
 api.put(base+'/policy',async req=>atomic(db,async()=>{
   const {game}=await member(req,true)
   const mode=choice(body(req).mode,['private','monitored','disabled'])
   await run('INSERT INTO journal_policy VALUES(?,?) ON CONFLICT(game_id) DO UPDATE SET mode=excluded.mode',game,mode)
   return policy(game)
 }))
 api.post(base,{bodyLimit:65536},async req=>atomic(db,async()=>{
   const m=await member(req),b=body(req),{game,id,role}=m
   const kind=choice(b.kind??'event',['event','note','message'])
   if(kind==='event'&&role!=='dm')fail(403)
   const scope=await access(m,b,kind),key=randomUUID()
   const session=await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game)
   const state=await one('SELECT current_node,world FROM story_state WHERE game_id=?',game)
   if(b.session!==undefined&&b.session!==(session?.id??null))fail(409)
   if(b.currentScene!==undefined&&b.currentScene!==state.current_node)fail(409)
   const scene=b.scene??state.current_node
   if(b.scene!==undefined&&(role!=='dm'||!await one("SELECT id FROM story_nodes WHERE game_id=? AND id=? AND kind IN ('scene','ending')",game,text(scene))))fail(400)
   const clock=JSON.parse(state.world).clock
   await run(`INSERT INTO journal(game_id,id,author,kind,audience,readers,session_id,scene,minute,content)
     VALUES(?,?,?,?,?,?,?,?,?,?)`,game,key,id,kind,scope.audience,JSON.stringify(scope.readers),
     session?.id??null,scene,clock?.enabled?clock.minute:null,await content(m,b,kind,scope))
   return {id:key,version:0,...scope}
 }))
 api.patch(base+'/:id',async req=>atomic(db,async()=>{
   const m=await member(req),b=body(req),r=await entry(m,req.params.id)
   if(r.author!==m.id||r.kind!=='note')fail(403)
   if(r.version!==b.version)fail(409)
   const scope=await access(m,{audience:r.audience,readers:JSON.parse(r.readers),...b},r.kind)
   const data=await content(m,{...JSON.parse(r.content),...b},r.kind,scope)
   await run('UPDATE journal SET content=?,version=version+1,audience=?,readers=? WHERE game_id=? AND id=?',
     data,scope.audience,JSON.stringify(scope.readers),m.game,r.id)
   return {version:r.version+1,...scope}
 }))
 api.put(base+'/:id/reaction',async req=>atomic(db,async()=>{
   const m=await member(req),r=await entry(m,req.params.id),b=body(req)
   if(r.kind!=='message')fail(400)
   const emoji=text(b.emoji,20),active=choice(b.active,[true,false])
   await run(active?'INSERT OR IGNORE INTO journal_reactions VALUES(?,?,?,?)':
     'DELETE FROM journal_reactions WHERE game_id=? AND entry=? AND actor=? AND emoji=?',m.game,r.id,m.id,emoji)
   return {active}
 }))
 api.get(base,async req=>feed(await member(req),req.query))
 recoveryRoutes(api,db,{member,body,atomic,one,all,run,text,list,choice,fail,feed,entry,content})
 chronicleRoutes(api,db,{member,body,atomic,one,all,run,text,list,choice,fail,feed,readable,assetDir})
 async function feed(m,q={}){
   const dm=m.role==='dm'
   const rows=await all(`SELECT * FROM journal WHERE game_id=? AND NOT EXISTS
     (SELECT 1 FROM note_bin b WHERE b.game_id=journal.game_id AND b.note=journal.id) AND (author=? OR audience='all'
     OR (audience='dm' AND ?='dm') OR (audience='selected' AND ? IN (SELECT value FROM json_each(readers))))`,
     m.game,m.id,m.role,m.id)
   const reactions=new Map()
   for(const {entry,actor,emoji} of await all('SELECT * FROM journal_reactions WHERE game_id=?',m.game)){
     if(!reactions.has(entry))reactions.set(entry,[])
     reactions.get(entry).push({actor,emoji})
   }
   const can=attachments(m)
   const result=rows.map(({game_id,content,readers,scene,...r})=>({
     ...r,...JSON.parse(content),readers:JSON.parse(readers),scene:dm?scene:undefined,reactions:reactions.get(r.id)??[]
   }))
   for(const r of result){
     r.images=await keep(r.images,can.image)
     r.items=await keep(r.items,can.item)
   }
   if(!q.kind||q.kind==='history'){
     if(dm){
       for(const {detail,...r} of await all(`SELECT t.kind AS category,l.track,l.actor AS author,l.created,l.session_id,l.minute,l.version,l.detail
         FROM track_log l JOIN journal_tracks t ON t.game_id=l.game_id AND t.id=l.track WHERE l.game_id=?`,m.game)){
         result.push({...r,id:'track:'+r.track+':'+r.version,kind:'history',audience:'dm',data:JSON.parse(detail)})
       }
     }
     for(const {game_id,entry,...r} of await all(`SELECT * FROM journal_history WHERE game_id=? AND
       (audience='all' OR (audience='private' AND author=?) OR (audience='dm' AND ?='dm'))`,m.game,m.id,m.role)){
       result.push({...r,kind:'history',data:JSON.parse(entry)})
     }
   }
   return result.filter(r=>['author','category','kind','channel','importance','location','scene'].every(k=>!q[k]||r[k]===q[k])&&
     (!q.session||r.session_id===q.session)&&(!q.character||r.characters?.includes(q.character)||r.data?.character===q.character)&&
     (!q.tag||r.tags?.includes(q.tag))&&(!q.search||JSON.stringify(r).toLowerCase().includes(text(q.search).toLowerCase())))
     .sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.created.localeCompare(a.created))
 }
}
