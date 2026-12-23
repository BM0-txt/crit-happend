import test from 'node:test'
import assert from 'node:assert/strict'
import {restore,revise,defaults} from '../apps/web/src/dashboard/layout.mjs'

test('legacy layout keeps order, hidden panels, favorites and valid shortcuts',()=>{
 const old={order:['dice','script'],hidden:['party'],stars:['npc'],keys:{npc:'3',script:'3',fake:'5'},column:true}
 const {spaces}=restore(old)
 assert.deepEqual(spaces[0].prefs,{...defaults,...old,order:['dice','script',...defaults.order.filter(k=>!old.order.includes(k))],keys:{npc:'3'}})
 assert.deepEqual(restore({spaces:[null]}),restore(null))
})
test('twenty independent undo steps survive reload and new changes clear redo',()=>{
 const main=restore(null).spaces[0]
 let copy={...main,name:'Test'}
 for(let i=0;i<24;i++)copy=revise(copy,{column:!copy.prefs.column})
 const saved=restore(JSON.parse(JSON.stringify({active:1,spaces:[main,copy]})))
 assert.equal(saved.active,1)
 assert.equal(saved.spaces[0].past.length,0)
 copy=saved.spaces[1]
 assert.equal(copy.past.length,20)
 for(let i=0;i<20;i++)copy=revise(copy,'undo')
 assert.equal(copy.future.length,20)
 assert.equal(revise(copy,'undo'),copy)
 copy=revise(copy,'redo')
 assert.equal(copy.prefs.column,true)
 copy=revise(copy,{scale:130})
 assert.equal(copy.future.length,0)
 assert.equal(main.prefs.scale,100)
})

test('portable layouts exclude history and reject invalid settings or unexpected content',async()=>{
 const {portable,checkedLayout}=await import('../packages/dm-layout.mjs')
 const local=restore(null)
 local.spaces[0].past.push(defaults)
 const config=portable(local)
 assert.equal(checkedLayout(config).spaces[0].past.length,0)
 assert.throws(()=>checkedLayout({...config,notes:'private'}))
 assert.throws(()=>checkedLayout({...config,format:'different'}))
 config.spaces[0].prefs.scale=999
 assert.throws(()=>checkedLayout(config))
})

test('panel groups survive exchange, reject unknown panel names and preserve older JSON',async()=>{
 const {portable,checkedLayout}=await import('../packages/dm-layout.mjs')
 const old=portable(restore(null))
 assert.equal(checkedLayout(old).spaces[0].prefs.groups,undefined)
 const groups={combat:'A',dice:'A',script:'B',journal:'B'}
 old.spaces[0].prefs.groups=groups
 assert.deepEqual(checkedLayout(old).spaces[0].prefs.groups,groups)
 groups.invalid='C'
 assert.throws(()=>checkedLayout(old))
})
