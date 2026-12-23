import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './api-fixture.mjs'

test('Neon Saints: every route, private notes and independent games',async t=>{
  const {call}=fixture(t)
  const dm=await call('POST','/register',null,{username:'Master',password:'only-for-tests'})
  const create=async roster=>'/games/'+(await call('POST','/games',dm,{title:'Test',roster})).game
  const original=await create('empty')
  const before=await call('GET',original+'/story',dm)
  for(const street of [true,false])for(const visit of [true,false]){
    for(const [ending,result] of Object.entries({destroy:'uništenje',free:'sloboda',deal:'Helix'})){
      const base=await create('neon-saints')
      const guest=await call('POST',base+'/guests',dm)
      const {session}=await call('POST',base+'/sessions',dm,{title:'Test'})
      await call('PATCH',base+'/sessions/'+session,dm,{action:'start'})
      const path=base+'/story'
      let state=await call('GET',path,dm)
      const speakers={start:['static-npc'],street:[],club:['barman','bork','glitch','kade','rina'],
        dream:['gardener'],static:['static-npc'],tunnel:['hacker404'],core:['gardener','voss']}
      const npcs=(await call('GET',base+'/characters',dm)).filter(c=>c.kind==='npc')
      assert.equal(npcs.length,9)
      for(const {sheet} of npcs){
        assert.ok(sheet.dialogue.length&&sheet.secrets.length&&sheet.motivation&&sheet.personality)
        assert.deepEqual(Object.keys(sheet.relationships).sort(),['DOC','HEX','REX-09','RIOT'])
      }
      const visible=await call('GET',base+'/characters',guest)
      assert.ok(!visible.some(c=>c.kind==='npc'))
      assert.equal(state.current,'start')
      const route=[street&&'street','club','dream',visit&&'static','tunnel','core',ending].filter(Boolean)
      for(const to of [...route,null]){
        const talks=state.nodes.filter(n=>n.kind==='dialogue'&&state.available.includes(n.id))
        assert.deepEqual(talks.map(n=>n.def.speaker).sort(),speakers[state.current]??[])
        for(const {def} of talks){
          const npc=npcs.find(c=>c.id===def.speaker)
          assert.ok(def.text.split('\n\n').every(line=>npc.sheet.dialogue.includes(line)))
        }
        const {def,kind}=state.nodes.find(n=>n.id===state.current)
        assert.ok(def.notes && def.text)
        const player=await call('GET',path,guest)
        assert.deepEqual(player.scene,{id:state.current,title:def.title,text:def.text,kind})
        assert.deepEqual(player.options,[])
        assert.deepEqual(player.revealed,[])
        if(!to)break
        const id=state.current+'-'+to
        assert.ok(state.available.includes(id))
        await call('POST',path,dm,{action:'fire',actionId:crypto.randomUUID(),id,version:state.version})
        state=await call('GET',path,dm)
        assert.equal(state.current,to)
      }
      assert.equal(state.world.facts['flag.ishod'],result)
      assert.equal(state.world.facts['flag.istraga'],street)
      assert.equal(state.world.facts['flag.povratak'],visit)
    }
  }
  assert.deepEqual(await call('GET',original+'/story',dm),before)
})
