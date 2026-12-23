import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './api-fixture.mjs'

test('presence is scoped to membership and does not change attendance',async t=>{
  const {call}=fixture(t)
  const register=username=>call('POST','/register',null,{username,password:'testing-1234567'})
  const dm=await register('Master'),player=await register('TestPlayer'),other=await register('Other')
  const {game}=await call('POST','/games',dm,{title:'Table'})
  const base='/games/'+game
  const ping=(user,status)=>call('POST',base+'/presence',user,undefined,status)
  const {code}=await call('POST',base+'/invites',dm,{approval:true,expires:Date.now()+60000})
  const {request}=await call('POST','/join',player,{code})
  await call('GET','/join/'+request,other,undefined,404)
  await ping(player,403)
  assert.equal((await ping(dm)).pending.length,1)
  await call('POST',base+'/requests/'+request,dm,{approve:true})
  const {session}=await call('POST',base+'/sessions',dm,{title:'Night'})
  const path=base+'/sessions/'+session
  await call('PATCH',path,dm,{action:'start'})
  await call('PUT',path+'/attendance/'+player.id,dm,{present:false})
  assert.deepEqual(await ping(player),{role:'player',status:'active',title:'Table'})
  const [member]=(await ping(dm)).members
  assert.equal(member.present,0)
  assert.equal(member.recent,true)
  const now=Date.now()
  t.mock.method(Date,'now',()=>now+31000)
  assert.equal((await ping(dm)).members[0].recent,false)
  await call('DELETE',base+'/members/'+player.id,dm)
  await ping(player,403)
})
