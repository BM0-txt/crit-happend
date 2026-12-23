import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './api-fixture.mjs'

async function setup(t){
 const {call,db,app}=fixture(t)
 const dm=await call('POST','/register',null,{username:'DM',password:'only-for-tests'})
 const root='/games/'+(await call('POST','/games',dm,{title:'Test'})).game
 const base=root+'/journal'
 const a=await call('POST',root+'/guests',dm),b=await call('POST',root+'/guests',dm)
 const {session}=await call('POST',root+'/sessions',dm,{title:'Start'})
 await call('PATCH',root+'/sessions/'+session,dm,{action:'start'})
 const get=(url,user=dm,status)=>call('GET',base+url,user,undefined,status)
 const post=(url,data,user=dm,status)=>call('POST',base+url,user,data,status)
 const put=(url,data,user=a,status)=>call('PUT',base+url,user,data,status)
 const download=(payload,user=dm)=>app.inject({method:'POST',url:'/api'+base+'/export',payload,
   headers:{host:'127.0.0.1:4174',authorization:'Bearer '+user.token}})
 return {call,db,base,root,session,dm,a,b,get,post,put,download}
}

test('recaps retain audience, exclude hidden stages, drafts and private notes',async t=>{
 const {call,base,dm,a,b,get,post,session}=await setup(t)
 await post('',{text:'DMonly'})
 await post('',{text:'Open',audience:'all'})
 await post('',{text:'Skip',audience:'all',summary:false})
 await post('',{text:'ToA',audience:'selected',readers:[a.id]})
 await post('',{kind:'note',text:'SecretNote'},a)
 await post('/tracks',{action:'create',id:'door',kind:'discovery',title:'Clue',stages:[
   {text:'Default',variants:{[a.id]:'Personal'}},{text:'Later'}]})
 await post('/tracks',{action:'reveal',id:'door',version:0,stage:0,readers:'all'})
 const group=await get('/recaps/preview?target=group&session='+session)
 assert.match(group.text,/Open/)
 assert.match(group.text,/Default/)
 assert.doesNotMatch(JSON.stringify(group),/DMonly|Skip|ToA|Personal|SecretNote|Later/)
 const personal=await post('/recaps',{target:a.id,session})
 assert.match(personal.text,/Personal/)
 assert.match(personal.text,/ToA/)
 assert.doesNotMatch(personal.text,/DMonly|SecretNote|Later/)
 assert.deepEqual(await get('/recaps',a),[])
 const patch=(data,status)=>call('PATCH',base+'/recaps/'+personal.id,dm,data,status)
 await patch({target:'group',revision:0,publish:true},409)
 await patch({revision:0,intro:'Next'})
 await patch({revision:0,publish:true},409)
 await patch({revision:1,publish:true})
 assert.equal((await get('/recaps',a))[0].intro,'Next')
 assert.deepEqual(await get('/recaps',b),[])
 await get('/recaps/preview',a,403)
})
test('notifications follow current permissions, per-member quiet mode, snooze and acknowledgements',async t=>{
 const {dm,a,b,call,base,post,get,put}=await setup(t)
 const {id}=await post('',{kind:'note',text:'Reminder',audience:'all',importance:'high'})
 const path='/notifications',item=async user=>(await get(path,user)).items.find(i=>i.id===id)
 await put(path+'/settings',{quiet:true})
 assert.equal((await item(a)).sound,false)
 assert.equal((await item(b)).sound,true)
 await put(path+'/settings',{quiet:false,priority:'high'})
 await put(path,{id,action:'snooze',minutes:1})
 assert.equal((await item(a)).popup,false)
 await put(path,{id,action:'ack'})
 assert.equal((await item(a)).unread,false)
 assert.equal((await item(b)).unread,true)
 await call('PATCH',base+'/'+id,dm,{version:0,audience:'private',readers:[]})
 assert.equal(await item(a),undefined)
 await put(path,{id,action:'ack'},a,404)
})
test('timeline filters and five export formats apply privacy before counting',async t=>{
 const {a,b,dm,post,get,download,session}=await setup(t)
 await post('',{text:'SecretDM'})
 await post('',{text:'PrivateA',kind:'note'},a)
 await post('',{text:'Visible <script>bad()</script>',audience:'all',category:'road',importance:'high',
   location:'club',consequences:['alarm']})
 const rows=await get('/timeline?session='+session+'&importance=high&location=club&consequence=alarm')
 assert.equal(rows.length,1)
 assert.equal((await download({target:b.id},a)).statusCode,403)
 assert.doesNotMatch((await download({target:a.id})).body,/PrivateA|SecretDM/)
 for(const format of ['json','html','txt','md','pdf']){
   const res=await download({target:'group',format,stats:true,sessions:[session]},dm)
   assert.equal(res.statusCode,200,format)
   assert.match(res.headers['content-disposition'],/attachment/)
   if(format==='pdf'){
     assert.equal(res.rawPayload.subarray(0,5).toString(),'%PDF-')
     assert.ok(res.rawPayload.length>1000)
   }else{
     assert.match(res.body,/Visible/)
     assert.doesNotMatch(res.body,/SecretDM|PrivateA/)
     if(format==='html')assert.doesNotMatch(res.body,/<script>/)
     if(format==='json')assert.equal(res.json().stats.total,1)
   }
 }
})

test('journal context and filters respect session, scene and reader permissions',async t=>{
 const {call,root,base,dm,a,b,session,get,post}=await setup(t)
 await call('POST',root+'/characters',dm,{kind:'npc',sheet:{name:'HiddenAgent'}})
 const ctx=await get('/context')
 assert.ok(ctx.characters.some(c=>c.name==='HiddenAgent'))
 const player=await get('/context',a)
 assert.equal(player.scene,undefined)
 assert.doesNotMatch(JSON.stringify(player),/HiddenAgent/)
 await post('',{text:'Wrong session',session:'old'},dm,409)
 await post('',{text:'Wrong scene',currentScene:'old'},dm,409)
 await post('',{kind:'note',text:'Wrong scene',scene:'start'},a,400)
 await post('',{text:'Open the gate',session,currentScene:'start',scene:'start',category:'custom',tags:['key'],audience:'all'})
 await post('',{kind:'note',text:'Private note',tags:['key'],audience:'selected',readers:[a.id]})
 assert.equal((await get('/timeline?scene=start&kind=event&tag=key&search=GATE')).length,1)
 assert.equal((await get('/timeline?kind=note&tag=key',a)).length,1)
 assert.equal((await get('/timeline?kind=note&tag=key',b)).length,0)
 const group=await get('/recaps/preview?session='+session+'&target=group')
 assert.match(group.text,/Open the gate/)
 assert.doesNotMatch(group.text,/Private note/)
})
