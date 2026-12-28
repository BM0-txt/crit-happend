import {readFileSync} from 'node:fs'
import {seedMaps} from './neonMaps.ts'
import {seedAudio} from './neonAudio.ts'
import type {Db} from '../storage/db.ts'
import type {Files} from '../assets/store.ts'
import {validate,type Sheet} from '../characters/sheet.ts'
import {inventory} from '../inventory/routes.ts'
import {definition,key,type Entry} from '../story/engine.ts'

const story:Entry[]=JSON.parse(readFileSync(
  new URL('../../../../campaigns/neon-saints/story/nodes.json',import.meta.url),'utf8'
))

const roster:Record<string,{sheet:Sheet,gear:string[]}>=JSON.parse(readFileSync(
  new URL('../../../../campaigns/neon-saints/characters.json',import.meta.url),'utf8'
))

type Talk={from:string,title:string,lines:string[]}
const fighters:Record<string,Sheet & {hp:number}>=JSON.parse(readFileSync(
  new URL('../../../../campaigns/neon-saints/encounters/combat.json',import.meta.url),'utf8'
))
const cast:Record<string,{sheet:Sheet,attitude:string,talks:Talk[]}>=JSON.parse(readFileSync(
  new URL('../../../../campaigns/neon-saints/npcs/cast.json',import.meta.url),'utf8'
))

// Called inside the game creation transaction. The insert trigger snapshots version zero.
export async function startNeonSaints(db:Db,game:string,actor:string,files:Files|undefined,created:string[]){
  const maps=await seedMaps(db,game,actor,files,created)
  // The game trigger already created the start node. Only seed this new game.
  const seed=db.prepare(`INSERT INTO story_nodes(game_id,id,kind,definition) VALUES(?,?,?,?)
    ON CONFLICT(game_id,id) DO UPDATE SET definition=excluded.definition`)
  for(const node of story){
    const mapId=maps.get(node.id)
    await seed.run(game,key(node.id),node.kind,JSON.stringify(definition(mapId?{...node.def,mapId}:node.def)))
  }
  if(files)await seedAudio(db,game,actor,files,created)
  const {act,s}=await inventory(db,game,actor,true)
  const insert=db.prepare("INSERT INTO game_characters(game_id,campaign_id,template_id,sheet) VALUES(?,'neon-saints',?,?)")
  for(const [owner,{sheet,gear}] of Object.entries(roster)){
    validate(sheet,()=>{throw Error('Invalid character template '+owner)})
    await insert.run(game,owner,JSON.stringify(sheet))
    const box='pack-'+owner
    await act({action:'box',kind:'personal',owner,id:box,name:'Oprema · '+owner})
    const items:Record<string,number>={}
    for(const name of gear){
      const id='gear-'+owner+'-'+gear.indexOf(name)
      if(!items[id])await act({action:'item',id,name})
      items[id]=(items[id]||0)+1
    }
    await act({action:'grant',box,items})
  }
  await db.prepare('UPDATE economy SET state=? WHERE game_id=?').run(JSON.stringify(s),game)
  const npc=db.prepare("INSERT INTO cast_members(game_id,id,kind,sheet) VALUES(?,?,?,?)")
  const history=db.prepare('INSERT INTO sheet_history(game_id,character,version,actor,sheet) VALUES(?,?,0,?,?)')
  const dialogue=db.prepare("INSERT INTO story_nodes(game_id,id,kind,definition) VALUES(?,?,'dialogue',?)")
  for(const id of new Set([...Object.keys(cast),...Object.keys(fighters)])){
    const role=cast[id],fighter=fighters[id]
    const talks=role?.talks??[]
    const data={life:'alive',...role?.sheet,...fighter,...(fighter?{maxHp:fighter.hp}:{}),
      ...(role?{dialogue:talks.flatMap(t=>t.lines),
        relationships:Object.fromEntries(Object.keys(roster).map(pc=>[pc,role.attitude]))}:{side:'hostile'})}
    validate(data,()=>{throw Error('Invalid NPC '+id)})
    const json=JSON.stringify(data)
    await npc.run(game,key(id),role?'npc':'enemy',json)
    await history.run(game,id,actor,json)
    for(const {from,title,lines} of talks){
      if(!story.some(n=>n.kind==='scene'&&n.id===from))throw Error('Unknown scene '+from)
      const def=definition({from,title,speaker:id,text:lines.join('\n\n'),public:false})
      await dialogue.run(game,key('talk-'+from+'-'+id),JSON.stringify(def))
    }
  }
  const save=db.prepare('INSERT INTO encounter_templates VALUES(?,?,?,?)')
  const pcs=Object.keys(roster)
  for(const omit of [null,...pcs]){
    const party=pcs.filter(id=>id!==omit)
    async function encounter(code:string,title:string,...foes:string[]){
      const label=title+' · '+party.length+' igrača'+(omit?' · bez '+omit:'')
      const units=[...party,...foes].map(id=>({id,show:['name','initiative']}))
      await save.run(game,'ns_'+code+'_'+(omit??'all'),label,JSON.stringify(units))
    }
    await encounter('club','Crni Orhidej','rina','kade')
    await encounter('station','Postaja','root','turret1',...(omit?[]:['turret2']))
    await encounter('easy','Postaja za iscrpljenu grupu','turret1')
    await encounter('off','Postaja bez kupola','root')
    if(omit){
      await encounter('voss','Jezgra – Voss','voss')
      await encounter('agent','Jezgra – agent','agent')
    }else await encounter('core','Jezgra – Voss i agent','voss','agent')
  }
}
