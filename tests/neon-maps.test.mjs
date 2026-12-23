import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fixture} from './api-fixture.mjs'

test('Scene follow respects previews, individual views, saved moves and manual mode',async t=>{
  const {call}=fixture(t)
  const dm=await call('POST','/register',null,{username:'Master',password:'only-for-tests'})
  const {game}=await call('POST','/games',dm,{title:'Test',roster:'neon-saints'})
  const base='/games/'+game
  const guest=await call('POST',base+'/guests',dm)
  const other=await call('POST',base+'/guests',dm)
  const get=(path,user=dm)=>call('GET',base+path,user)
  const send=async(path,data)=>call('POST',base+path,dm,{version:(await get(path)).version,actionId:crypto.randomUUID(),...data})
  const follow=enabled=>send('/story',{action:'followSceneMap',enabled})
  const fire=id=>send('/story',{action:'fire',id})
  const shown=async(user=guest)=>(await get('/maps',user)).map(m=>m.id)
  await call('POST',base+'/story',guest,{action:'followSceneMap',enabled:true},403)
  await follow(true)
  assert.deepEqual(await shown(),['bar'])
  assert.equal((await get('/maps/bar')).tokens.length,4)
  assert.equal((await get('/maps/bar',guest)).tokens.length,0)
  await call('PUT',base+'/characters/DOC/owner',dm,{target:guest.id})
  const {session}=await call('POST',base+'/sessions',dm,{title:'Test'})
  await call('PATCH',base+'/sessions/'+session,dm,{action:'start'})
  const [doc]=(await get('/maps/bar',guest)).tokens
  assert.equal(doc.policy,'approval')
  await send('/maps/bar',{action:'move',id:doc.id,points:[{x:doc.x+1,y:doc.y}]})
  await send('/maps/bar',{action:'camera',viewer:other.id,x:1,y:1})
  await call('POST',base+'/story/preview',dm,{version:(await get('/story')).version,id:'start-club'})
  assert.deepEqual(await shown(),['bar'])
  await fire('start-club')
  assert.deepEqual(await shown(),['club'])
  assert.deepEqual(await shown(other),['bar'])
  await fire('club-dream')
  assert.deepEqual(await shown(),[])
  await fire('dream-static')
  assert.equal((await get('/maps/bar',guest)).tokens[0].x,doc.x+1)
  await follow(false)
  await fire('static-tunnel')
  assert.deepEqual(await shown(),['bar'])
  await follow(true)
  assert.deepEqual(await shown(),['station'])
  await send('/story',{action:'define',kind:'scene',id:'secret',definition:{title:'Private',mapId:'street',public:false}})
  await fire('secret')
  assert.deepEqual(await shown(),[])
  for(const visible of [true,false]){
    await send('/story',{action:'define',kind:'scene',id:'secret',definition:{title:'Private',mapId:'street',public:visible}})
    assert.deepEqual(await shown(),visible?['street']:[])
  }
})

test('Neon Saints maps: scene links, shared PNG and private DM markers',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'ns-maps-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const {call,app}=fixture(t,dir)
  const dm=await call('POST','/register',null,{username:'Master',password:'only-for-tests'})
  const {game}=await call('POST','/games',dm,{title:'Test',roster:'neon-saints'})
  const base='/games/'+game
  const guest=await call('POST',base+'/guests',dm)
  const get=(path,user=dm)=>call('GET',base+path,user)
  const file=asset=>app.inject({method:'GET',url:'/api'+base+'/assets/'+asset+'/file',
    headers:{host:'127.0.0.1:4174',authorization:'Bearer '+guest.token}})
  const images=async()=> (await get('/assets',guest)).filter(a=>a.kind==='image')
  assert.deepEqual(await images(),[])
  assert.deepEqual(await get('/maps',guest),[])
  assert.deepEqual(await get('/maps?current=1',guest),{map:null})
  const story=await get('/story')
  assert.deepEqual(Object.fromEntries(story.nodes.filter(n=>n.def.mapId).map(n=>[n.id,n.def.mapId])),
    {start:'bar',static:'bar',street:'street',club:'club',tunnel:'station',core:'station'})
  let previous
  for(const id of ['bar','street','club','station']){
    const path='/maps/'+id
    const map=await get(path)
    assert.ok(map.objects.length>=3)
    assert.equal((await file(map.asset)).statusCode,404)
    await call('POST',base+path,dm,{action:'camera',viewer:'all',x:0,y:0,version:0,actionId:crypto.randomUUID()})
    const player=await get(path,guest)
    assert.deepEqual(player.objects,[])
    assert.equal(player.editor,undefined)
    assert.equal(player.asset,map.asset)
    const current=await get('/maps?current=1',guest)
    assert.deepEqual(current.map,player)
    assert.deepEqual(current.image,{asset:map.asset,revision:1})
    assert.deepEqual((await images()).map(a=>a.asset),[map.asset])
    assert.deepEqual((await file(map.asset)).rawPayload,readFileSync('campaigns/neon-saints/maps/'+id+'.png'))
    if(previous)assert.equal((await file(previous)).statusCode,404)
    previous=map.asset
  }
})
