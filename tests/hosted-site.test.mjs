import test from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'
import {openDatabase} from '../apps/server/src/storage/database.ts'
import {registerAccounts} from '../apps/server/src/auth/accounts.ts'

const site='https://play.example',key='setup-key-with-enough-length-0123'
function hostedSite(t){
  const app=Fastify(),db=openDatabase('',true)
  registerAccounts(app,db,key,undefined,undefined,undefined,{origins:[site,'https://preview.example'],closed:true})
  t.after(async()=>{await app.close();db.close()})
  return async function call(method,url,who,payload,status=200,headers={}){
    const response=await app.inject({method,url:'/api'+url,payload,
      headers:{host:'play.example',...(who?{authorization:'Bearer '+who.token}:{}),...headers}})
    assert.equal(response.statusCode,status,method+' '+url+' '+response.statusCode)
    return response.json()
  }
}
const account=(username,extra={})=>({username,password:'long-enough-password',...extra})

test('a hosted site answers only on its own addresses and says how it registers',async t=>{
  const call=hostedSite(t)
  assert.deepEqual(await call('GET','/config'),{hosted:true,registration:'invite',pdf:false,upload:'json'})
  await call('GET','/config',null,undefined,200,{host:'preview.example',origin:'https://preview.example'})
  await call('GET','/config',null,undefined,403,{host:'127.0.0.1:4174'})
  await call('GET','/config',null,undefined,403,{host:'evil.example'})
  await call('GET','/config',null,undefined,403,{origin:'https://evil.example'})
  await call('GET','/config',null,undefined,403,{origin:'http://play.example'})
})

test('closed registration admits only the setup key or a usable invite',async t=>{
  const call=hostedSite(t)
  await call('POST','/register',null,account('stranger'),403)
  await call('POST','/register',null,account('stranger',{key:'wrong-key-with-enough-length-0123'}),403)
  await call('POST','/register',null,account('stranger',{invite:'not-a-code'}),403)
  const dm=await call('POST','/register',null,account('dm',{key}))
  const {game}=await call('POST','/games',dm,{title:'Test'})
  const invite=await call('POST','/games/'+game+'/invites',dm,{expires:Date.now()+3600000,maxUses:1,approval:false})
  assert.ok(invite.link.startsWith(site+'/#join='))
  const player=await call('POST','/register',null,account('player',{invite:invite.code}))
  // Logging in needs neither, and the invite is only spent by joining.
  await call('POST','/login',null,account('player'))
  await call('POST','/join',player,{code:invite.code})
  await call('POST','/register',null,account('late',{invite:invite.code}),403)
  const second=await call('POST','/games/'+game+'/invites',dm,{expires:Date.now()+3600000,maxUses:5,approval:false})
  await call('DELETE','/games/'+game+'/invites/'+second.invite,dm)
  await call('POST','/register',null,account('revoked',{invite:second.code}),403)
})
