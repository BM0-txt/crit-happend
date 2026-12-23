import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './api-fixture.mjs'

async function setup(t){
 const {db,call}=fixture(t)
 const dm=await call('POST','/register',null,{username:'DM',password:'only-for-tests'})
 const root='/games/'+(await call('POST','/games',dm,{title:'Test'})).game
 const a=await call('POST',root+'/guests',dm),b=await call('POST',root+'/guests',dm)
 const {session}=await call('POST',root+'/sessions',dm,{title:'First'})
 await call('PATCH',root+'/sessions/'+session,dm,{action:'start'})
 const base=root+'/journal/tracks'
 const get=(who=dm)=>call('GET',base,who)
 const track=(id,action,options={},status=200,user=dm)=>call('POST',base,user,{id,action,...options},status)
 const story=()=>call('GET',root+'/story',dm)
 const change=async(action,data)=>call('POST',root+'/story',dm,{version:(await story()).version,actionId:crypto.randomUUID(),action,...data})
 const history=(id,user=dm,status)=>call('GET',base+'/'+id+'/history',user,undefined,status)
 return {db,call,root,dm,a,b,get,track,story,change,history}
}
const when=[{key:'flag.open',op:'eq',value:true}]
const unlock={text:'Open',effects:[{key:'flag.open',set:true}]}

test('discovery order, conditional reveal, per-player variants and restricted history',async t=>{
 const {a,b,get,track,change,history,root,call,dm}=await setup(t)
 const create={kind:'discovery',title:'Tunnel',stages:[
   {text:'Noise',variants:{[a.id]:'Footsteps'}},{text:'Door',when}]}
 await track('clue','create',create,403,a)
 await track('clue','create',create)
 assert.deepEqual(await get(a),[])
 const reveal=(stage,readers,version,status)=>track('clue','reveal',{stage,readers,version},status)
 await reveal(1,[a.id],0,409)
 await reveal(0,[a.id],0)
 assert.deepEqual(await get(b),[])
 await reveal(1,[a.id],1,409)
 await change('improvise',unlock)
 await reveal(1,[a.id],1)
 await reveal(0,'all',2)
 assert.deepEqual((await get(a))[0].stages,['Footsteps','Door'])
 assert.deepEqual((await get(b))[0].stages,['Noise'])
 assert.ok(!JSON.stringify(await get(b)).includes('Footsteps'))
 const feed=root+'/journal?category=discovery'
 assert.equal((await call('GET',feed,dm)).length,4)
 assert.deepEqual(await call('GET',feed,b),[])
 await history('clue',b,403)
 assert.deepEqual((await history('clue'))[2].detail.readers,[a.id])
})
test('conditional quest, private tasks, atomic outcome and automatic story event',async t=>{
 const {a,b,db,get,track,story,change,call,root,dm}=await setup(t)
 await change('define',{id:'epilogue',kind:'event',definition:{title:'After',mode:'auto',
   when:[{key:'quest.key',op:'eq',value:'return'}],effects:[{key:'flag.after',set:true}]}})
 const action=(act,version,options={},status)=>track('key',act,{version,...options},status)
 await track('key','create',{kind:'quest',title:'Key',type:'personal',readers:[a.id],when,
   tasks:[{title:'Find',when}],locations:['station'],outcomes:[
    {id:'return',title:'Return',reward:'Trust',effects:[{key:'reputation.team',add:2}]},
    {id:'keep',title:'Secret ending'}]})
 assert.deepEqual(await get(b),[])
 assert.equal((await get(a))[0].status,'locked')
 await action('start',0,{},409)
 await change('improvise',unlock)
 assert.equal((await get(a))[0].status,'available')
 await action('start',0)
 await action('pause',1)
 await action('task',2,{index:0},409)
 await action('resume',2)
 await action('complete',3,{outcome:'return'},409)
 await action('task',3,{index:0})
 db.exec("CREATE TEMP TRIGGER reject_log BEFORE INSERT ON track_log BEGIN SELECT RAISE(ABORT,'error'); END")
 await action('complete',4,{outcome:'return'},500)
 db.exec('DROP TRIGGER reject_log')
 assert.equal((await story()).world.facts['reputation.team'],undefined)
 await action('complete',4,{outcome:'return'})
 await action('complete',4,{outcome:'return'},409)
 await action('complete',5,{outcome:'keep'},409)
 const facts=(await story()).world.facts
 assert.equal(facts['reputation.team'],2)
 assert.equal(facts['flag.after'],true)
 assert.equal((await get(a))[0].outcome.reward,'Trust')
 assert.ok(!JSON.stringify(await get(a)).includes('Secret ending'))
 const copy=await call('POST',root+'/branch',dm,{title:'Copy'})
 const tracks=await call('GET','/games/'+copy.game+'/journal/tracks',dm)
 assert.equal(tracks[0].status,'completed')
})
test('hidden quest expires at the deadline, even after clock correction',async t=>{
 const {a,b,get,track,change,history,root,call,dm}=await setup(t)
 await change('clock',{clock:{enabled:true}})
 await track('timer','create',{kind:'quest',type:'hidden',title:'Timer',deadline:5})
 assert.deepEqual(await get(a),[])
 await track('timer','reveal',{version:0,readers:[a.id]})
 assert.deepEqual(await get(b),[])
 await change('advance',{minutes:5})
 await change('clock',{clock:{minute:0}})
 assert.equal((await get(a))[0].status,'expired')
 assert.equal((await history('timer')).at(-1).detail.action,'expired')
 await track('timer','start',{version:2},409)
})

test('NPC links belong to the game and failed and abandoned quests stay closed',async t=>{
 const {track,call,root,dm,get,a}=await setup(t)
 const {id}=await call('POST',root+'/characters',dm,{kind:'npc',sheet:{name:'Contact',side:'neutral'}})
 const create={kind:'quest',type:'main',title:'Contact',locations:['City']}
 await track('contact','create',{...create,npcs:['missing']},404)
 await track('contact','create',{...create,npcs:[id]})
 assert.deepEqual((await get(a))[0].npcs,[id])
 await track('contact','start',{version:0})
 await track('contact','fail',{version:1})
 await track('contact','start',{version:2},409)
 await track('side','create',{...create,type:'side'})
 await track('side','abandon',{version:0})
 await track('side','start',{version:1},409)
 assert.deepEqual((await get(a)).map(q=>q.status),['failed','abandoned'])
})
