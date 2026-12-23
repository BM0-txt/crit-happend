import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './api-fixture.mjs'

test('Neon Saints encounter rosters, privacy and second round reinforcement',async t=>{
  const {call}=fixture(t)
  const dm=await call('POST','/register',null,{username:'Master',password:'only-for-tests'})
  const {game}=await call('POST','/games',dm,{title:'Test',roster:'neon-saints'})
  const base='/games/'+game,path=base+'/combat'
  const guest=await call('POST',base+'/guests',dm)
  const {session}=await call('POST',base+'/sessions',dm,{title:'Test'})
  await call('PATCH',base+'/sessions/'+session,dm,{action:'start'})
  let state=await call('GET',path,dm)
  async function send(action,fields={}){
    state=await call('POST',path,dm,{action,version:state.version,actionId:crypto.randomUUID(),confirm:true,...fields})
  }
  const pcs=['DOC','HEX','REX-09','RIOT']
  assert.equal(state.templates.length,29)
  for(const {name} of state.templates){
    const [,code,omit]=name.split('_')
    const party=pcs.filter(id=>id!==omit)
    const foes={club:['rina','kade'],station:party.length===4?['root','turret1','turret2']:['root','turret1'],
      easy:['turret1'],off:['root'],voss:['voss'],agent:['agent'],core:['voss','agent']}
    await send('prepare',{template:name})
    assert.deepEqual(state.units.map(u=>u.id).sort(),[...party,...foes[code]].sort())
    assert.ok(state.units.every(u=>u.hp>0&&u.ac>0))
  }
  await send('prepare',{template:'ns_club_all'})
  await send('start')
  for(let i=0;i<6;i++)await send('next')
  assert.equal(state.round,2)
  await send('add',{participant:{id:'guard',show:['name','initiative']}})
  assert.equal(state.units.find(u=>u.id==='guard').hp,15)
  const view=await call('GET',path,guest)
  assert.equal(view.templates,undefined)
  assert.ok(view.units.every(u=>!u.behavior&&!u.abilities&&u.hp===undefined))
})
