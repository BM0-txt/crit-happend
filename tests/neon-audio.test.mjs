import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fixture} from './api-fixture.mjs'

test('Neon Saints audio: every scene, private effects and online playback',{skip:!process.env.DND_TEST_AUDIO},async t=>{
  const dir=mkdtempSync(join(tmpdir(),'ns-audio-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const {call}=fixture(t,dir)
  const dm=await call('POST','/register',null,{username:'Master',password:'only-for-tests'})
  const {game}=await call('POST','/games',dm,{title:'Test',roster:'neon-saints'})
  const base='/games/'+game
  const guest=await call('POST',base+'/guests',dm)
  const get=(path,user=dm)=>call('GET',base+path,user)
  const {session}=await call('POST',base+'/sessions',dm,{title:'Audio'})
  await call('PATCH',base+'/sessions/'+session,dm,{action:'start'})
  const audio=await get('/audio')
  assert.equal(audio.mode,'tabletop')
  assert.equal(audio.mixes.length,10)
  const assets=await get('/assets')
  const publicAssets=await get('/assets',guest)
  await call('POST',base+'/audio',dm,{action:'play',mix:'mix-ns-start',version:audio.version,mode:'online'})
  for(const id of ['start','street','club','dream','static','tunnel','core','destroy','free','deal']){
    const cue=assets.find(a=>a.kind==='audio'&&a.links.some(l=>l.type==='scene'&&l.target===id))
    assert.ok(cue&&!publicAssets.some(a=>a.asset===cue.asset))
    if(id!=='start')await call('POST',base+'/story',dm,{action:'fire',id,version:(await get('/story')).version,actionId:crypto.randomUUID()})
    const mix=audio.mixes.find(m=>m.scene===id)
    assert.ok(mix.tracks.length&&mix.tracks.every(t=>t.loop&&t.volume<=35))
    assert.deepEqual((await get('/audio',guest)).active,mix.tracks)
  }
})
