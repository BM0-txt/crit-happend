import test from 'node:test'
import assert from 'node:assert/strict'
import {practiceRange} from '../apps/web/src/dashboard/practiceRange.mjs'

const grid=grid=>({editor:{width:10,height:10,unit:'m',scale:1.5,objects:{},grid}})
test('Square grid includes the exact diagonal limit',()=>{
  const r=practiceRange(grid('square'),[10,10],[40,40],3)
  assert.equal(r.distance,4.5)
  assert.equal(r.inside,true)
  assert.equal(r.unit,'m')
})
test('Hex distance respects axial directions',()=>{
  assert.equal(practiceRange(grid('hex'),[10,10],[40,40],3).inside,false)
  assert.equal(practiceRange(grid('hex'),[10,40],[40,10],3).inside,true)
})
test('Free map uses straight line distance',()=>{
  const r=practiceRange(grid('free'),[10,10],[40,50],5)
  assert.equal(r.distance,7.5)
  assert.equal(r.circle.r,5)
  assert.equal(r.inside,true)
})
test('Practice without a map uses a labelled fallback scale',()=>{
  const r=practiceRange(null,[10,20],[60,20],6)
  assert.equal(r.estimated,true)
  assert.equal(r.distance,50)
  assert.equal(r.inside,false)
})

import {provokes} from '../apps/web/src/dashboard/practiceRange.mjs'
test('Leaving reach requires a conscious opponent with a reaction and no Disengage',()=>{
  const check=(actor={},enemy={})=>provokes(grid('square'),[20,20],[50,20],[10,20],actor,{hp:10,reaction:true,...enemy})
  assert.equal(check(),true)
  assert.equal(check({tactic:'Disengage'}),false)
  assert.equal(check({},{reaction:false}),false)
  assert.equal(check({},{hp:0}),false)
})
