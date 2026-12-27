import test from 'node:test'
import assert from 'node:assert/strict'
import {practiceAttack} from '../apps/web/src/dashboard/practiceAttack.mjs'

const attack=(ac,...faces)=>practiceAttack({bonus:4,die:8,modifier:2},{ac,hp:12},sides=>{
  const n=faces.shift()
  assert.ok(n>=1&&n<=sides)
  return n
})
test('Matching AC hits and adds the modifier once',()=>{
  const result=attack(13,9,5)
  assert.equal(result.damage,7)
  assert.equal(result.remaining,5)
})
test('A miss never rolls damage',()=>{
  assert.equal(attack(13,8).remaining,12)
  assert.equal(attack(1,1).hit,false)
})
test('Natural 20 doubles dice only and HP stops at zero',()=>{
  const result=attack(30,20,7,8)
  assert.equal(result.critical,true)
  assert.equal(result.damage,17)
  assert.equal(result.remaining,0)
})

test('Dodge keeps the lower d20, even when the first is a natural 20',()=>{
  const faces=[20,2]
  const r=practiceAttack({bonus:4,die:8,modifier:2},{ac:13,hp:12,tactic:'Dodge'},()=>faces.shift())
  assert.equal(r.face,2)
  assert.equal(r.hit,false)
  assert.equal(r.critical,false)
})
