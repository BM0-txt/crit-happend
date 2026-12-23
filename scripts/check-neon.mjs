import {fixture} from '../tests/api-fixture.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {inspectStory} from '../apps/web/src/campaign/inspectStory.mjs'

// Posljednja doza, DM priručnik. Provjerava strukturu nove igre u memoriji.
let close
const dir=mkdtempSync(join(tmpdir(),'ns-check-'))
const {db,call}=fixture({after(fn){close=fn}},dir)
try {
  const dm=await call('POST','/register',null,{username:'Master',password:'only-for-tests'})
  const {game}=await call('POST','/games',dm,{title:'Provjera',roster:'neon-saints'})
  const rows=table=>db.prepare('SELECT * FROM '+table+' WHERE game_id=?').all(game)
  const nodes=rows('story_nodes').map(({id,kind,definition})=>({id,kind,def:JSON.parse(definition)}))
  const sheets=rows('game_characters')
  const count=kind=>nodes.filter(n=>n.kind===kind).length
  const missing=['DOC','HEX','REX-09','RIOT'].filter(id=>!sheets.some(s=>
    s.template_id===id && Object.keys(JSON.parse(s.sheet)).length))
  console.log('Popunjeni listovi:',4-missing.length,'/ 4',...missing)
  console.log('Scene:',count('scene'),'/ 7 | Završeci:',count('ending'),'/ 3 | Odluke:',count('decision'))
  for(const n of nodes.filter(n=>['scene','ending'].includes(n.kind)))
    console.log(n.def.title,Object.keys(n.def))
  for(const table of ['cast_members','maps','game_assets','soundscapes','encounter_templates'])
    console.log(table,rows(table).length)
  const issues=inspectStory({current:rows('story_state')[0].current_node,nodes},rows('cast_members'))
  const maps=rows('maps')
  const music=rows('soundscapes'),sounds=rows('game_assets')
  for(const n of nodes.filter(n=>['scene','ending'].includes(n.kind))){
    if(!music.some(m=>m.scene===n.id&&m.autoplay))issues.push({code:'missing-music',id:n.id})
    if(!sounds.some(a=>JSON.parse(a.links).some(l=>l.type==='scene'&&l.target===n.id)))
      issues.push({code:'missing-cue',id:n.id})
  }
  const linked=nodes.filter(n=>n.def.mapId)
  if(maps.length<4||linked.length<6||linked.some(n=>!maps.some(m=>m.id===n.def.mapId&&m.asset)))
    issues.push({code:'missing-map'})
  for(const issue of issues)console.log(issue.code,issue.id??'')
  if(missing.length || count('scene')<7 || count('ending')<3 || !count('decision') || issues.length)
    process.exitCode=1
} finally {
  await close()
  rmSync(dir,{recursive:true,force:true})
}

