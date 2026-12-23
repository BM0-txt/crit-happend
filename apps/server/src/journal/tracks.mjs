import {definition,key} from '../story/engine.ts'

const path='/games/:game/journal/tracks'
const finished=['completed','failed','abandoned','expired']

export function trackRoutes(api,db,ctx){
 const {member,atomic,body,fail,load,settleQuest,one,all,run,text,list,choice}=ctx
 function object(v){
   if(!v||typeof v!=='object'||Array.isArray(v))fail(400)
   return v
 }
 function array(v,min=0){
   if(!Array.isArray(v)||v.length<min||v.length>50)fail(400)
   return v.map(object)
 }
 function rules(when=[]){return definition({title:'condition',when}).when}
 function ready(story,when){
   return story.logic.matches(when)
 }
 function status(s,story){
   if(s.status==='locked'&&ready(story,s.when))return 'available'
   return s.status
 }
 async function targets(game,value){
   if(value==='all')return ['all']
   const ids=list(value)
   if(!ids.length)fail(400)
   for(const id of ids)if(!await one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,id))fail(404)
   return ids
 }
 async function build(game,b,story){
   const title=text(b.title,200)
   if(b.kind==='discovery'){
     const stages=[]
     for(const stage of array(b.stages,1)){
       const variants={}
       for(const [id,value] of Object.entries(object(stage.variants??{}))){
         await targets(game,[id])
         variants[id]=text(value,16000)
       }
       stages.push({text:text(stage.text,16000),when:rules(stage.when),variants,seen:[]})
     }
     return {title,stages}
   }
   const type=choice(b.type??'side',['main','side','hidden','personal'])
   const readers=type==='hidden'?[]:await targets(game,b.readers??'all')
   if(type==='personal'&&(readers.length!==1||readers[0]==='all'))fail(400)
   const {deadline=null}=b
   if(deadline!==null){
     definition({title,deadline})
     if(story.world.clock.enabled&&deadline<=story.world.clock.minute)fail(409)
   }
   const npcs=list(b.npcs)
   for(const id of npcs)if(!await one("SELECT 1 FROM cast_members WHERE game_id=? AND id=? AND kind='npc'",game,id))fail(404)
   const tasks=array(b.tasks??[]).map(t=>({title:text(t.title),when:rules(t.when),done:false}))
   const outcomes=array(b.outcomes??[{id:'completed',title:'Completed'}],1).map(o=>{
     const id=key(o.id)
     const {effects,when}=definition({title:text(o.title),effects:o.effects??[],when:o.when??[]})
     return {id,title:o.title,effects,when,reward:o.reward?text(o.reward,2000):null}
   })
   if(new Set(outcomes.map(o=>o.id)).size!==outcomes.length)fail(400)
   return {type,title,description:b.description?text(b.description,16000):'',readers,npcs,locations:list(b.locations),
     tasks,outcomes,when:rules(b.when),deadline,status:'locked'}
 }
 api.get(path,async req=>{
   const {game,id,role}=await member(req),dm=role==='dm',story=await load(game)
   const result=[]
   for(const row of await all('SELECT * FROM journal_tracks WHERE game_id=? ORDER BY id',game)){
     const s=JSON.parse(row.state),base={id:row.id,kind:row.kind,title:s.title}
     if(row.kind==='quest')s.status=status(s,story)
     if(dm){
       result.push({...base,...s,version:row.version})
     }else if(row.kind==='discovery'){
       const stages=s.stages.filter(t=>t.seen.includes('all')||t.seen.includes(id))
         .map(t=>t.variants[id]??t.text)
       if(stages.length)result.push({...base,stages})
     }else if(s.readers.includes('all')||s.readers.includes(id)){
       const {type,description,npcs,locations,deadline,status,outcome}=s
       result.push({...base,type,description,npcs,locations,deadline,status,outcome,
         tasks:s.tasks.map(({title,done})=>({title,done}))})
     }
   }
   return result
 })
 api.get(path+'/:track/history',async req=>{
   const {game}=await member(req,true)
   return (await all('SELECT * FROM track_log WHERE game_id=? AND track=? ORDER BY version',game,key(req.params.track)))
     .map(r=>({...r,detail:JSON.parse(r.detail)}))
 })
 api.post(path,{bodyLimit:131072},async req=>atomic(db,async()=>{
   const {game,id:actor}=await member(req,true),b=body(req),id=key(b.id)
   if(id.length>110)fail(400)
   const story=await load(game),clock=story.world.clock
   const row=await one('SELECT * FROM journal_tracks WHERE game_id=? AND id=?',game,id)
   const session=await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game)
   const detail={action:key(b.action)}
   let version=0,state
   if(b.action==='create'){
     if(row)fail(409)
     const kind=choice(b.kind,['discovery','quest'])
     state=await build(game,b,story)
     await run('INSERT INTO journal_tracks(game_id,id,kind,state) VALUES(?,?,?,?)',game,id,kind,JSON.stringify(state))
   }else{
     if(!row)fail(404)
     if(b.version!==row.version)fail(409)
     version=row.version+1
     state=JSON.parse(row.state)
     if(row.kind==='discovery'){
       choice(b.action,['reveal'])
       const stage=state.stages[b.stage]
       if(!Number.isInteger(b.stage)||!stage)fail(400)
       const users=await targets(game,b.readers)
       if(!ready(story,stage.when)||stage.seen.includes('all'))fail(409)
       for(const user of users){
         if(stage.seen.includes(user)||state.stages.slice(0,b.stage).some(t=>!t.seen.includes('all')&&!t.seen.includes(user)))fail(409)
       }
       stage.seen.push(...users)
       Object.assign(detail,{stage:b.stage,readers:users})
     }else{
       const before=status(state,story)
       detail.before=before
       if(b.action==='reveal'){
         if(state.type!=='hidden'||state.readers.includes('all'))fail(409)
         const readers=await targets(game,b.readers)
         if(readers.some(x=>state.readers.includes(x)))fail(409)
         state.readers.push(...readers)
         detail.readers=readers
       }else{
         if(finished.includes(before))fail(409)
         if(b.action==='task'){
           const task=state.tasks[b.index]
           if(!Number.isInteger(b.index)||!task)fail(400)
           if(before!=='active'||task.done||!ready(story,task.when))fail(409)
           task.done=true
           detail.index=b.index
         }else if(b.action==='complete'){
           const o=state.outcomes.find(o=>o.id===b.outcome)
           if(before!=='active'||state.tasks.some(t=>!t.done)||!o||!ready(story,o.when))fail(409)
           await settleQuest(game,actor,id,o.id,o.effects)
           state.status='completed'
           state.outcome={id:o.id,title:o.title,reward:o.reward}
           detail.outcome=o.id
         }else{
           const transitions={start:['available'],pause:['active'],resume:['paused'],fail:['active','paused'],abandon:['active','paused','available']}
           const action=choice(b.action,Object.keys(transitions))
           if(!transitions[action].includes(before))fail(409)
           state.status={start:'active',pause:'paused',resume:'active',fail:'failed',abandon:'abandoned'}[action]
         }
       }
       detail.after=status(state,story)
     }
     await run('UPDATE journal_tracks SET version=?,state=? WHERE game_id=? AND id=?',version,JSON.stringify(state),game,id)
   }
   await run('INSERT INTO track_log(game_id,track,version,actor,session_id,minute,detail) VALUES(?,?,?,?,?,?,?)',
     game,id,version,actor,session?.id??null,clock.enabled?clock.minute:null,JSON.stringify(detail))
   return {id,version}
 }))
}
