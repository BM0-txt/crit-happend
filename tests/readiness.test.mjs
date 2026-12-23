import {test} from 'node:test'
import assert from 'node:assert/strict'
import {inspectGame} from '../apps/web/src/dashboard/readiness.mjs'

function sample(){
  return {sessions:[{status:'scheduled'}],story:{current:'intro',nodes:[
    {kind:'scene',id:'intro',def:{title:'Intro',text:'Welcome'}},
    {kind:'decision',id:'leave',def:{from:'intro',to:'end',title:'Exit'}},
    {kind:'ending',id:'end',def:{title:'End',text:'Goodbye'}}
  ]},group:{players:[{id:'p',owner:'u',sheet:{hp:0,maxHp:12,ac:10}}]},
  approvals:{joins:[],sheets:[],offers:[],items:[],moves:[]},maps:[],assets:[]}
}
const result=g=>Object.fromEntries(inspectGame(g).map(c=>[c.id,c]))
test('optional assets and zero HP do not prevent readiness or change game data',()=>{
  const game=sample(),before=structuredClone(game),r=result(game)
  assert.deepEqual(game,before)
  assert.equal(r.media.status,'info')
  assert.equal(Object.values(r).filter(c=>c.status==='warn').length,0)
})
test('unassigned spare sheets are advisory, missing assigned stats and pending requests need review',()=>{
  const g=sample()
  g.group.players.push({id:'extra',sheet:{}},{id:'old',owner:'x',sheet:{life:'archived'}})
  assert.equal(result(g).stats.status,'info')
  g.group.players[1].owner='x'
  g.approvals.moves.push({})
  const r=result(g)
  assert.equal(r.stats.status,'warn')
  assert.doesNotMatch(r.stats.detail,/old/)
  assert.equal(r.pending.status,'warn')
})
test('empty script, invalid exit and ended sessions are detected',()=>{
  const g=sample()
  g.sessions[0].status='ended'
  g.story.nodes[0].def.text='  '
  g.story.nodes[1].def.to='missing'
  g.group.players=[]
  const r=result(g)
  for(const id of ['session','script','routes','owners','stats'])assert.equal(r[id].status,'warn')
  assert.match(r.routes.detail,/Exit/)
  g.story.current='end'
  g.story.nodes=g.story.nodes.slice(2)
  assert.equal(result(g).routes.status,'ok')
})
