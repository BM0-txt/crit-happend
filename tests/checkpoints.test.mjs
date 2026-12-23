import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './api-fixture.mjs'
import {saveDue} from '../apps/server/src/storage/checkpoints.ts'

async function setup(t){
 const {db,call}=fixture(t)
 const dm=await call('POST','/register',null,{username:'DM',password:'only-for-tests'})
 const {game}=await call('POST','/games',dm,{title:'First'})
 const root='/games/'+game,path=root+'/checkpoints'
 const player=await call('POST',root+'/guests',dm)
 const {session}=await call('POST',root+'/sessions',dm,{title:'Test'})
 const step=(action,status)=>call('PATCH',root+'/sessions/'+session,dm,{action},status)
 const get=(url=path,who=dm,status)=>call('GET',url,who,undefined,status)
 const post=(url,payload,status)=>call('POST',url,dm,payload,status)
 return {db,call,dm,player,root,path,game,session,step,get,post}
}
test('active time, rotation, named and session boundaries',async t=>{
 const {db,path,game,step,get,post}=await setup(t)
 await post(path,{title:'Keep',description:'Before campaign'})
 await step('start')
 const interval=900000
 const start=Date.now()-12*interval
 db.prepare('UPDATE sessions SET running_since=? WHERE game_id=?').run(start,game)
 await saveDue(db,start+interval-1)
 assert.equal((await get()).length,2)
 for(let i=1;i<=12;i++)await saveDue(db,start+i*interval)
 await saveDue(db,start+12*interval)
 const points=await get()
 assert.equal(points.length,12)
 assert.equal(points.filter(p=>p.kind==='temporary').length,10)
 assert.equal(points.find(p=>p.kind==='named').description,'Before campaign')
 assert.equal(Math.min(...points.filter(p=>p.kind==='temporary').map(p=>p.elapsed)),3*interval)
 await step('pause')
 await saveDue(db,start+40*interval)
 assert.equal((await get()).length,12)
 await step('end')
 assert.equal((await get())[0].kind,'after')
})
test('branch restores saved progress, checks preview, protects original and denies non-DMs',async t=>{
 const {db,call,player,root,path,step,get,post,game}=await setup(t)
 await step('start')
 await get(path,player,403)
 await call('POST',path,player,{title:'bad'},403)
 const {id}=await post(path,{title:'First'})
 const url=path+'/'+id
 const first=await get(url)
 await post(root+'/maps',{title:'After',width:10,height:10})
 await post(url+'/branch',{title:'Stale',token:first.token},409)
 const preview=await get(url)
 assert.ok(preview.changed.includes('maps'))
 const copy=await post(url+'/branch',{title:'Back',token:preview.token})
 assert.equal((await get('/games/'+copy.game+'/maps')).length,0)
 assert.equal((await get(root+'/maps')).length,1)
 assert.equal(db.prepare('SELECT status FROM sessions WHERE game_id=?').get(copy.game).status,'paused')
 assert.equal(db.prepare('SELECT status FROM sessions WHERE game_id=?').get(game).status,'active')
 assert.equal((await get()).find(p=>p.id===copy.safety).kind,'safety')
 await get('/games/'+copy.game+'/checkpoints/'+id,undefined,404)
 db.prepare("UPDATE checkpoints SET payload=x'01' WHERE id=?").run(id)
 await get(url,undefined,409)
 await post(url+'/branch',{title:'Corrupt',token:preview.token},409)
 assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
})
test('private drafts preserve revisions and reject concurrent overwrites',async t=>{
 const {call,root,player,get}=await setup(t)
 const url=root+'/drafts/notes'
 const put=(data,status)=>call('PUT',url,player,data,status)
 await put({version:0,content:'One'})
 await put({version:1,content:'Two'})
 await put({version:1,content:'Conflict'},409)
 await put({version:2,restore:1})
 await put({version:3,restore:2})
 assert.deepEqual((await get(url,player)).map(r=>r.content),['Two','One','Two','One'])
 assert.deepEqual(await get(url),[])
 assert.equal((await get(root+'/drafts',player))[0].version,4)
})
test('failed automatic snapshot rolls the session transition back',async t=>{
 const {db,game,step,get}=await setup(t)
 db.exec("CREATE TEMP TRIGGER abort_save BEFORE INSERT ON checkpoints BEGIN SELECT RAISE(ABORT,'error'); END")
 await step('start',500)
 assert.equal(db.prepare('SELECT status FROM sessions WHERE game_id=?').get(game).status,'scheduled')
 assert.deepEqual(await get(),[])
})

test('selective map and note recovery keeps later unrelated changes and binds the preview to the scope',async t=>{
 const {root,call,dm,path,post,get}=await setup(t)
 const map=(await post(root+'/maps',{title:'Original',width:10,height:10})).id
 const {id:note}=await post(root+'/journal',{kind:'note',text:'Original',audience:'all'})
 const {id}=await post(path,{title:'Before'})
 await post(root+'/maps/'+map,{action:'fog',enabled:true,version:0,actionId:crypto.randomUUID()})
 await call('PATCH',root+'/journal/'+note,dm,{version:0,text:'Current'})
 const url=path+'/'+id
 const preview=await get(url+'?scope=map&target='+map)
 assert.deepEqual(preview.changed,['maps'])
 const action={title:'Map only',token:preview.token,scope:'map',target:map}
 await post(url+'/branch',{...action,scope:'note',target:note},409)
 const copy=await post(url+'/branch',action)
 const base='/games/'+copy.game
 assert.equal((await get(base+'/maps/'+map)).fog,false)
 assert.equal((await get(base+'/journal?kind=note'))[0].text,'Current')
 const {token}=await get(url+'?scope=note&target='+note)
 const second=await post(url+'/branch',{title:'Note only',token,scope:'note',target:note})
 assert.equal((await get('/games/'+second.game+'/maps/'+map)).fog,true)
 assert.equal((await get('/games/'+second.game+'/journal?kind=note'))[0].text,'Original')
 await get(url+'?scope=note&target=missing',dm,404)
})

test('ended session recovery preserves later unrelated sessions',async t=>{
 const {root,session,step,path,post,get,dm,call,db}=await setup(t)
 await step('start')
 await step('end')
 const {id}=(await get()).find(p=>p.kind==='after')
 await call('PATCH',root+'/sessions/'+session,dm,{action:'summary',summary:'Later'})
 const next=await post(root+'/sessions',{title:'Second'})
 const {token}=await get(path+'/'+id+'?scope=session&target='+session)
 const {game}=await post(path+'/'+id+'/branch',{title:'Back',scope:'session',target:session,token})
 const read=db.prepare('SELECT * FROM sessions WHERE game_id=? AND id=?')
 assert.notEqual(read.get(game,session).summary,'Later')
 assert.equal(read.get(game,next.session).title,'Second')
})

test('restart pauses live sessions without adding downtime to elapsed time',async t=>{
 const {startRun,heartbeat}=await import('../apps/server/src/storage/recovery.ts')
 const {db,game,step,root,get,player}=await setup(t)
 const started=Date.now()
 startRun(db,started)
 await step('start')
 const session=()=>db.prepare('SELECT * FROM sessions WHERE game_id=?').get(game)
 heartbeat(db,session().running_since+5000)
 const finish=startRun(db,started+86400000)
 assert.equal(session().status,'paused')
 assert.equal(session().elapsed,5000)
 const state=await get(root+'/recovery',player)
 assert.equal(state.run.interrupted,started)
 assert.equal(state.checkpoint,undefined)
 finish()
})
