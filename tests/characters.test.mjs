import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './api-fixture.mjs'

async function setup(t){
  const {db,call}=fixture(t)
  const register=username=>call('POST','/register',null,{username,password:'only-for-tests-1234'})
  const dm=await register('DM'),player=await register('Player')
  const {game}=await call('POST','/games',dm,{title:'Test'})
  const root='/games/'+game,base=root+'/characters',doc=base+'/DOC'
  await call('PUT',root+'/members/'+player.id,dm,{role:'player'})
  await call('PUT',doc+'/owner',dm,{target:player.id})
  const get=(url,user=dm,status)=>call('GET',url,user,undefined,status)
  const patch=(url,user,data,status)=>call('PATCH',url,user,data,status)
  const create=(data,status)=>call('POST',base,dm,data,status)
  return {db,call,dm,player,game,root,base,doc,get,patch,create}
}

test('sheet limits, DM approval, rejected and stale changes, private history',async t=>{
  const {db,call,dm,player,root,doc,get,patch}=await setup(t)
  const queue=root+'/sheet-requests'
  const decide=(r,approve=true,status)=>call('POST',queue+'/'+r.request,dm,{approve},status)
  await patch(doc,dm,{version:0,hp:15,maxHp:12},400)
  await patch(doc,dm,{version:0,stats:{str:12}},400)
  await patch(doc,dm,{version:0,level:2,hp:12,maxHp:12,stats:{str:11,dex:12,con:13,int:14,wis:15,cha:16},
    abilities:['A'],dmNotes:'hidden',secrets:['hidden'],goals:['old']})
  await patch(doc,player,{version:1,dmNotes:'x'},403)
  await patch(doc,player,{version:1,visibility:{hp:'all'}},403)
  const request=await patch(doc,player,{version:1,level:3})
  assert.equal((await get(doc)).sheet.level,2)
  await call('POST',queue+'/'+request.request,player,{approve:true},403)
  await decide(request)
  assert.equal((await get(doc)).sheet.level,3)
  await decide(request,true,409)
  const rejected=await patch(doc,player,{version:2,level:5})
  await decide(rejected,false)
  assert.equal((await get(queue,player))[0].status,'rejected')
  const stale=await patch(doc,player,{version:2,hp:5})
  await patch(doc,dm,{version:2,visibility:{goals:'dm'}})
  await decide(stale,true,409)
  assert.equal((await get(queue,player))[0].status,'stale')
  const history=await get(doc+'/history',player)
  assert.equal(history.length,4)
  assert.doesNotMatch(JSON.stringify(history),/hidden|old|dmNotes/)
  assert.equal((await get(doc+'/history'))[1].sheet.dmNotes,'hidden')
  db.exec("CREATE TEMP TRIGGER stop_history BEFORE INSERT ON sheet_history BEGIN SELECT RAISE(ABORT,'stop'); END")
  await patch(doc,dm,{version:3,hp:1},500)
  assert.equal((await get(doc)).sheet.hp,12)
})

test('cast, visibility, duplicate, death, return and branch history isolation',async t=>{
  const {call,dm,player,root,base,doc,get,patch,create}=await setup(t)
  await call('POST',base,player,{kind:'npc',sheet:{name:'X'}},403)
  await create({kind:'pc',sheet:{name:'New'}},400)
  await create({kind:'npc',sheet:{name:'X',relationships:{missing:'Y'}}},400)
  const {id}=await create({kind:'npc',sheet:{name:'A',side:'neutral',relationships:{DOC:'ally'},
    encounters:['bar'],dialogue:['secret'],dmNotes:'secret',visibility:{name:'all'}}})
  const npc=base+'/'+id
  assert.deepEqual((await get(npc,player)).sheet,{name:'A'})
  const enemy=await create({source:id,kind:'enemy',sheet:{side:'hostile',group:'G',difficulty:'hard',phases:['A','B']}})
  await get(base+'/'+enemy.id,player,403)
  assert.equal((await get(npc)).sheet.side,'neutral')
  await create({source:'DOC',kind:'ghost',sheet:{name:'Ghost'}},409)
  await patch(doc,dm,{version:0,life:'dead',name:'DOC'})
  await create({source:'DOC',kind:'ghost'})
  await patch(doc,dm,{version:1,life:'archived'})
  await patch(doc,player,{version:2,nickname:'X'},403)
  const branch='/games/'+(await call('POST',root+'/branch',dm,{title:'Copy'})).game+'/characters'
  await patch(branch+'/DOC',dm,{version:2,life:'alive'})
  await patch(branch+'/'+id,dm,{version:0,side:'ally'})
  assert.equal((await get(doc)).sheet.life,'archived')
  assert.equal((await get(npc)).sheet.side,'neutral')
  assert.equal((await get(branch+'/DOC/history')).length,4)
  assert.equal((await get(doc+'/history')).length,3)
})

test('companion control follows owner, delegation, session end and guest removal',async t=>{
  const {call,dm,player,root,base,get,patch,create}=await setup(t)
  const guest=await call('POST',root+'/guests',dm)
  const summon=base+'/'+(await create({kind:'summon',parent:'DOC',sheet:{name:'Test',hp:4,roundsRemaining:2}})).id
  await get(summon,guest,403)
  await get(summon,player)
  const sessions=root+'/sessions'
  const path=sessions+'/'+(await call('POST',sessions,dm,{title:'S'})).session
  await patch(path,dm,{action:'start'})
  await call('PUT',path+'/attendance/'+player.id,dm,{present:false,controller:guest.id})
  await patch(summon,player,{version:0,nickname:'No'},403)
  await patch(summon,guest,{version:0,nickname:'Yes'})
  const {request}=await patch(summon,guest,{version:1,hp:2})
  await patch(path,dm,{action:'end'})
  await get(summon,guest,403)
  await call('POST',root+'/sheet-requests/'+request,dm,{approve:true},409)
  assert.equal((await get(summon,player)).sheet.nickname,'Yes')
  await call('DELETE',root+'/members/'+guest.id,dm)
  await get(summon,guest,403)
})

test('selective PC and NPC recovery preserve unrelated edits',async t=>{
 const {call,dm,root,base,doc,get,patch,create}=await setup(t)
 const npc=await create({kind:'npc',sheet:{name:'First',side:'neutral'}})
 await patch(doc,dm,{version:0,nickname:'Old'})
 const path=root+'/checkpoints'
 const {id}=await call('POST',path,dm,{title:'Before'})
 await patch(doc,dm,{version:1,nickname:'New'})
 await patch(base+'/'+npc.id,dm,{version:(await get(base+'/'+npc.id)).version,name:'Second'})
 for(const [scope,target] of [['character','DOC'],['npc',npc.id]]){
   const {token}=await get(path+'/'+id+'?scope='+scope+'&target='+target)
   const {game}=await call('POST',path+'/'+id+'/branch',dm,{title:'Back',scope,target,token})
   const chars='/games/'+game+'/characters/'
   assert.equal((await get(chars+'DOC')).sheet.nickname,scope==='character'?'Old':'New')
   assert.equal((await get(chars+npc.id)).sheet.name,scope==='npc'?'First':'Second')
 }
})

test('personal sheets only include assigned PCs and respect field visibility',async t=>{
  const {root,doc,dm,player,get,patch}=await setup(t)
  const url=root+'/my-sheets'
  assert.deepEqual(await get(url,dm),[])
  await patch(doc,dm,{version:0,hp:0,maxHp:12,dmNotes:'private',visibility:{maxHp:'dm'}})
  const rows=await get(url,player)
  assert.deepEqual(rows.map(r=>r.id),['DOC'])
  assert.equal(rows[0].sheet.hp,0)
  assert.equal(rows[0].sheet.maxHp,undefined)
  assert.equal(rows[0].sheet.dmNotes,undefined)
})

test('two players may request the same free PC but only DM assigns it once',async t=>{
  const {call,dm,player,root,get}=await setup(t)
  const a=await call('POST',root+'/guests',dm),b=await call('POST',root+'/guests',dm)
  const path=root+'/characters/choices'
  const post=(who,data,status)=>call('POST',path,who,data,status)
  await post(a,{character:'DOC'},409)
  for(const u of [a,b])await post(u,{character:'HEX'})
  const first=(await get(path,a)).pending.request
  const second=(await get(path,b)).pending.request
  await post(player,{request:first,approve:true},403)
  await post(dm,{request:first,approve:true})
  await post(dm,{request:second,approve:true},409)
  assert.equal((await get(path,b)).pending,undefined)
  assert.equal((await get(root+'/my-sheets',a))[0].id,'HEX')
  assert.deepEqual(await get(root+'/my-sheets',b),[])
})

test('Neon Saints preset creates independent sheets, history and private starting gear',async t=>{
  const {call,dm,player,root,get}=await setup(t)
  const create=async()=>'/games/'+(await call('POST','/games',dm,{title:'Neon',roster:'neon-saints'})).game
  const base=await create(),other=await create()
  const rows=(await get(base+'/characters')).filter(r=>r.kind==='pc')
  assert.deepEqual(rows.map(r=>[r.id,r.sheet.hp,r.sheet.ac]),[['DOC',19,18],['HEX',14,12],['REX-09',22,19],['RIOT',15,14]])
  for(const r of rows){
    assert.deepEqual((await get(base+'/characters/'+r.id+'/history'))[0].sheet,r.sheet)
    assert.equal(Object.keys(r.sheet.stats).length,6)
    assert.equal(Object.keys(r.sheet.skills).length,4)
    assert.ok(r.sheet.description&&r.sheet.secrets.length&&r.sheet.abilities.length)
  }
  await call('PUT',base+'/members/'+player.id,dm,{role:'player'})
  const choices=await get(base+'/characters/choices',player)
  assert.ok(choices.list.every(c=>c.sheet.className&&!c.sheet.secrets&&!c.sheet.description))
  await call('PUT',base+'/characters/RIOT/owner',dm,{target:player.id})
  assert.equal((await get(base+'/my-sheets',player))[0].sheet.secrets.length,1)
  const inv=await get(base+'/inventory',player)
  assert.deepEqual(Object.keys(inv.boxes),['pack-RIOT'])
  assert.equal(inv.boxes['pack-RIOT'].items['gear-RIOT-3'],2)
  await call('PATCH',base+'/characters/DOC',dm,{version:0,hp:3})
  assert.equal((await get(other+'/characters/DOC')).sheet.hp,19)
  assert.equal((await get(root+'/characters/DOC')).sheet.hp,undefined)
})
