import test from 'node:test'
import assert from 'node:assert/strict'
import {inspectStory} from '../apps/web/src/campaign/inspectStory.mjs'
const node=(id,kind='scene',extra={})=>({id,kind,def:{title:id,...extra}})
const edge=(from,to,when=[])=>node(from+'-'+to,'decision',{from,to,when})
const check=(...nodes)=>inspectStory({current:'b',nodes:[node('start'),node('b'),node('end','ending'),edge('start','b'),...nodes]}).map(x=>x.code+':'+x.id)
test('cycle with exit and valid inclusive bounds',()=>{
 assert.deepEqual(check(edge('b','start'),edge('b','end',['lte','gte','eq'].map(op=>({op,key:'roll.test',value:1})))),[])
})
test('closed cycle and disconnected ending',()=>{
 const issues=check(edge('b','start'))
 assert.deepEqual(issues,['trapped:start','trapped:b','unreachable:end'])
})
test('broken target and impossible conditions',()=>{
 const issues=check(edge('b','gone'),edge('b','end',[{key:'time',op:'lte',value:2},{key:'time',op:'gte',value:3}]))
 for(const x of ['link:b-gone','condition:b-end','dead:b','unreachable:end'])assert.ok(issues.includes(x))
})
test('global actions and references',()=>{
 assert.deepEqual(check(edge(undefined,'end')),[])
 const issues=check(edge('b','end',[{key:'decision.missing',op:'eq',value:false}]))
 assert.deepEqual(issues,['reference:b-end'])
})
test('source mismatch and absent ending',()=>{
 const issues=inspectStory({current:'start',nodes:[node('start'),node('b','scene',{from:'b'}),edge('start','b')]})
 assert.ok(issues.some(i=>i.code==='source'))
 assert.ok(issues.some(i=>i.code==='ending'))
})
