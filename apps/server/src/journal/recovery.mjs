import {isDeepStrictEqual as equal} from 'node:util'
const base='/games/:game'
const fields=['text','category','tags','links','format','images','items','pinned','characters','location','importance','consequences']

export function recoveryRoutes(api,db,ctx){
 const {member,body,atomic,one,all,run,text,choice,fail,feed,entry,content}=ctx
 async function own(m,id){
   const r=await entry(m,id)
   if(r.kind!=='note'||r.author!==m.id)fail(403)
   return r
 }
 async function version(m,r,v){
   if(!Number.isSafeInteger(v)||v<0)fail(400)
   const row=await one('SELECT * FROM note_versions WHERE game_id=? AND note=? AND version=?',m.game,r.id,v)
   if(!row)fail(409)
   return JSON.parse(row.content)
 }
 api.get(base+'/journal/:id/versions',async req=>{
   const m=await member(req),r=await own(m,req.params.id)
   return (await all('SELECT * FROM note_versions WHERE game_id=? AND note=? ORDER BY version DESC',m.game,r.id))
     .map(v=>({...v,content:JSON.parse(v.content)}))
 })
 api.get(base+'/conflicts',async req=>{
   const m=await member(req,true)
   return (await all(`SELECT c.*,j.content FROM note_conflicts c JOIN journal j ON j.game_id=c.game_id AND j.id=c.note
      WHERE j.game_id=? AND j.audience='all' AND j.version=c.version`,m.game))
     .map(({proposed,content,...r})=>({...r,proposed:JSON.parse(proposed),current:JSON.parse(content)}))
 })
 api.post(base+'/journal/:id/reconcile',async req=>atomic(db,async()=>{
   const m=await member(req),b=body(req),r=await entry(m,req.params.id)
   const action=choice(b.action??'merge',['merge','undo','redo','resolve'])
   const shared=r.audience==='all'
   if(r.kind!=='note'||(r.author!==m.id&&!(shared&&m.role==='dm'&&action==='resolve')))fail(403)
   const current=JSON.parse(r.content),updates={},conflicts=[]
   let initial
   if(action==='undo'||action==='redo'){
     if(!Number.isSafeInteger(b.version)||b.version<=0)fail(400)
     if(await one(`SELECT 1 FROM note_versions WHERE game_id=? AND note=? AND version>=? AND audience!=?`,
       m.game,r.id,b.version-1,r.audience))fail(409)
     const before=await version(m,r,b.version-1),after=await version(m,r,b.version)
     initial=action==='undo'?after:before
     const desired=action==='undo'?before:after
     for(const k of fields)if(!equal(before[k],after[k]))updates[k]=desired[k]
   }else{
     if(action==='resolve'&&(b.version!==r.version||shared&&m.role!=='dm'))fail(409)
     initial=await version(m,r,b.version)
     if(!b.changes||typeof b.changes!=='object'||Array.isArray(b.changes))fail(400)
     for(const [k,v] of Object.entries(b.changes)){
       if(!fields.includes(k))fail(400)
       updates[k]=v
     }
   }
   if(action==='merge'&&await one(`SELECT 1 FROM note_versions WHERE game_id=? AND note=? AND version>=? AND audience!=?`,
     m.game,r.id,b.version,r.audience))fail(409)
   for(const k of Object.keys(updates)){
     if(!equal(current[k],initial[k])&&!equal(current[k],updates[k]))conflicts.push(k)
   }
   if(conflicts.length){
     // Never forward old private text to a new audience.
     const canForward=shared&&action==='merge'&&!await one(`SELECT 1 FROM note_versions
       WHERE game_id=? AND note=? AND version>=? AND audience!='all'`,m.game,r.id,b.version)
     if(canForward){
       await content(m,{...current,...updates},'note',{audience:'all',readers:[]})
       await run(`INSERT OR REPLACE INTO note_conflicts(game_id,note,author,version,proposed)
         VALUES(?,?,?,?,?)`,m.game,r.id,m.id,r.version,JSON.stringify(updates))
     }
     return {saved:false,version:r.version,current,proposed:updates,conflicts,requiresDM:shared,forwarded:canForward}
   }
   const data=await content(m,{...current,...updates},'note',{audience:r.audience,readers:JSON.parse(r.readers)})
   if(equal(JSON.parse(data),current)){
     if(action==='resolve')await run('DELETE FROM note_conflicts WHERE game_id=? AND note=?',m.game,r.id)
     return {saved:true,version:r.version,unchanged:true}
   }
   await run('UPDATE journal SET content=?,version=version+1 WHERE game_id=? AND id=?',data,m.game,r.id)
   await run('UPDATE note_versions SET actor=?,action=? WHERE game_id=? AND note=? AND version=?',m.id,action,m.game,r.id,r.version+1)
   return {saved:true,version:r.version+1}
 }))
 api.post(base+'/trash',async req=>atomic(db,async()=>{
   const m=await member(req),b=body(req),action=choice(b.action,['remove','restore'])
   if(!Array.isArray(b.entries)||!b.entries.length||b.entries.length>100)fail(400)
   for(const item of b.entries){
     const id=text(item?.id)
     const r=action==='remove'?await own(m,id):await one(`SELECT j.* FROM journal j JOIN note_bin b ON b.game_id=j.game_id AND b.note=j.id
       WHERE j.game_id=? AND j.author=? AND j.id=?`,m.game,m.id,id)
     if(!r)fail(404)
     if(r.version!==item.version)fail(409)
     if(action==='remove')await run('INSERT INTO note_bin VALUES(?,?,?,?)',m.game,id,m.id,Date.now())
     else await run('DELETE FROM note_bin WHERE game_id=? AND note=?',m.game,id)
     await run('UPDATE journal SET version=version+1 WHERE game_id=? AND id=?',m.game,id)
     await run('UPDATE note_versions SET action=? WHERE game_id=? AND note=? AND version=?',action,m.game,id,r.version+1)
   }
   return {count:b.entries.length}
 }))
 api.put(base+'/trash/policy',async req=>atomic(db,async()=>{
   const {game}=await member(req,true),{days}=body(req)
   if(!Number.isInteger(days)||days<0||days>3650)fail(400)
   await run('INSERT INTO bin_policy VALUES(?,?) ON CONFLICT DO UPDATE SET days=excluded.days',game,days)
   return {days}
 }))
 api.get(base+'/trash',async req=>{
   const {game,id}=await member(req)
   const days=(await one('SELECT days FROM bin_policy WHERE game_id=?',game))?.days??30
   const items=(await all(`SELECT j.id,j.version,j.content,j.session_id,j.scene,b.removed,b.actor FROM journal j
     JOIN note_bin b ON b.game_id=j.game_id AND b.note=j.id WHERE j.game_id=? AND j.author=? ORDER BY b.removed DESC`,game,id))
     .map(({scene,content,...r})=>({...r,content:JSON.parse(content)}))
   return {days,items}
 })
 api.get(base+'/recovery',async req=>{
   const m=await member(req)
   const run=await one('SELECT started,interrupted FROM recovery_run WHERE singleton=1')
   const drafts=await all('SELECT document,max(version) AS version,created FROM draft_versions WHERE game_id=? AND owner=? GROUP BY document',m.game,m.id)
   const checkpoint=m.role==='dm'?await one('SELECT id,created,title FROM checkpoints WHERE game_id=? ORDER BY created DESC,rowid DESC LIMIT 1',m.game):undefined
   return {run,drafts,checkpoint,entries:await feed(m,{kind:'note'}),serverTime:Date.now()}
 })
}
