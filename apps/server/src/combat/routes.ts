import {docSave,isSaint} from '../../../../packages/shared/docSave.js'
import {visibility} from '../characters/sheet.ts'
import {spellRule} from '../../../../packages/shared/spells.js'
import type {FastifyInstance,FastifyRequest} from 'fastify'
import type {SQLInputValue} from 'node:sqlite'
import type {Db} from '../storage/db.ts'
import {load,effective,bundle,transfer,itemFacts,root} from '../inventory/model.ts'
import {fail,key,num,parse,roll} from './dice.ts'
import {add,configure,damage,effect,initial,next,obj,release,settings,unit,vitals,type Data,type Fight,type Unit} from './engine.ts'

interface Context{
 member:(req:FastifyRequest,dm?:boolean)=>Promise<{id:string,game:string,role:string}>
 atomic:<T>(db:Db,fn:()=>T|Promise<T>)=>Promise<T>
 body:(req:FastifyRequest)=>Data
 combatSheet:(game:string,id:string,character:string,patch:Data)=>Promise<unknown>
 syncCombat:(game:string,id:string,version:number,session:string,changes:unknown)=>Promise<unknown>
 syncItems:(game:string,id:string,version:number,before:Record<string,boolean>,after:Record<string,boolean>,minutes:number)=>Promise<unknown>
}
const base='/games/:game/combat'
export function combatRoutes(api:FastifyInstance,db:Db,ctx:Context){
 const one=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).get(...args)
 const run=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).run(...args)
 async function pending(game:string,session:string){
   const rows=await db.prepare(`SELECT action_id,entry FROM combat_log WHERE game_id=? AND session_id=?
     AND (json_extract(entry,'$.action')='ask' OR json_extract(entry,'$.resolved') IS NOT NULL)
     ORDER BY version`).all(game,session)
   const requests=new Map<string,Data>()
   for(const row of rows){
     const entry=JSON.parse(String(row.entry))
     if(entry.resolved)requests.delete(entry.resolved)
     else requests.set(String(row.action_id),entry.check)
   }
   return requests
 }
 async function controller(game:string,session:string,character:string){
   const delegated=await one('SELECT controller FROM delegation WHERE game_id=? AND session_id=? AND character=?',game,session,character)
   const id=delegated?delegated.controller:(await one('SELECT identity_id FROM character_owners WHERE game_id=? AND template_id=?',game,character))?.identity_id
   if(typeof id!=='string'||!(await one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,id)))return null
   return id
 }
 async function context(req:FastifyRequest,viewer?:string){
   const m=await ctx.member(req),game=m.game,id=viewer??m.id,dm=!viewer&&m.role==='dm'
   const row=await one('SELECT * FROM combat_state WHERE game_id=?',game)
   if(!row)fail(404)
   const f:Fight={...initial(),...JSON.parse(String(row.state))},version=Number(row.version)
   const economy=await load(db,game)
   async function data(character:string){
     const r=await one('SELECT * FROM sheets WHERE game_id=? AND id=?',game,character)
     if(!r)fail(404)
     const sheet:Data=JSON.parse(String(r.sheet))
     const values={...sheet,...effective(economy.s,character,sheet)}
     const u=f.units.find(t=>t.id===character)
     if(u&&f.modes.effects!=='manual'){
       for(const k of ['ac','speed'] as const)if(typeof values[k]==='number')
         values[k]=Math.max(0,values[k]+u.effects.reduce((n,e)=>n+e[k],0))
     }
     return {r,sheet,values}
   }
   async function controls(character:string){
     if(dm)return true
     const parent=(await data(character)).r.parent_character
     if(!parent)return false
     const delegate=await one('SELECT controller FROM delegation WHERE game_id=? AND character=?',game,parent)
     if(delegate)return delegate.controller===id
     return (await one('SELECT identity_id FROM character_owners WHERE game_id=? AND template_id=?',game,parent))?.identity_id===id
   }
   async function view(){
     const shown=async(u:Unit)=>{
       const {values:s,r}=await data(u.id)
       const pct=typeof s.hp==='number'&&typeof s.maxHp==='number'?100*s.hp/s.maxHp:null
       const visible=(field:string)=>dm||u.show.includes(field)
       const band=pct===null?undefined:pct===0?'down':pct<=f.thresholds[0]?'critical':
         pct<=f.thresholds[1]?'badlyWounded':pct<=f.thresholds[2]?'wounded':'healthy'
       const hp=dm||u.hpView==='exact'?{hp:s.hp,maxHp:s.maxHp,tempHp:s.tempHp??0}:u.hpView==='band'?{band}:{}
       const reminders:string[]=[]
       if(s.hp===0&&!u.stable&&s.life!=='dead'&&u.deathRolls?.at(-1)?.turn!==f.stats.turns)reminders.push('deathSave')
       if(u.check)reminders.push('concentration')
       if(pct!==null&&pct<=u.morale&&r.kind==='enemy')reminders.push('morale')
       if(Array.isArray(s.phases)&&pct!==null&&pct<=50&&u.phase+1<s.phases.length)reminders.push('phase')
       const publicData={...hp,name:visible('name')?s.nickname??s.name??u.id:undefined,
         dead:visible('life')&&s.life==='dead'?true:undefined,
         initiative:visible('initiative')?u.initiative:undefined,ac:visible('ac')?s.ac:undefined,
         abilities:visible('abilities')?s.abilities:undefined,
         statuses:visible('statuses')?u.effects.map(e=>({name:e.name,turns:e.turns})):undefined,
         current:u.id===f.current}
       if(!dm){
         const controlled=await controls(u.id)
         return {...publicData,controlled,id:controlled?u.id:undefined,
           resources:controlled?u.resources:undefined,turn:controlled?{
             concentrationDC:u.check||undefined,
             deathSave:s.hp===0||u.deathRolls?.length?{
               successes:u.successes,failures:u.failures,stable:u.stable,rolls:u.deathRolls??[],
               available:f.status==='active'&&u.id===f.current&&s.hp===0&&s.life==='unconscious'&&!u.stable&&
                 f.modes.death==='automatic'&&u.deathRolls?.at(-1)?.turn!==f.stats.turns
             }:undefined,
             concentratingOn:f.units.flatMap(t=>t.effects).find(e=>e.concentration&&e.source===u.id)?.name,
             effects:u.effects.map(e=>({
               name:e.name,turns:e.turns,
               ac:visibility(s,'ac')==='dm'?undefined:e.ac,
               speed:visibility(s,'speed')==='dm'?undefined:e.speed,
               block:e.block,manual:f.modes.effects==='manual'
             })),
             speed:visibility(s,'speed')==='dm'?undefined:s.speed,
             ac:visibility(s,'ac')==='dm'?undefined:s.ac,
             blocked:['surrender','escape'].includes(u.stance)||['archived','dead','unconscious'].includes(String(s.life))||s.hp===0||(f.modes.effects!=='manual'&&u.effects.some(e=>e.block)),
             action:u.action,bonus:u.bonus,reaction:u.reaction,moved:u.moved,prepared:u.prepared}:undefined}
       }
       const suggestions=r.kind!=='enemy'?[]:s.life==='dead'||s.hp===0?['inactive']:
         reminders.includes('morale')?['surrender','escape']:reminders.includes('phase')?['nextPhase']:
         Object.values(u.resources).some(r=>r.left>0)?['ability']:['continue']
       return {...publicData,...u,suggestions,reminders,speed:s.speed,life:s.life,behavior:s.behavior,
         phaseName:Array.isArray(s.phases)?s.phases[u.phase]:undefined}
     }
     // One unit at a time, in initiative order, as the former filter().map() did.
     const units=[]
     for(const u of f.units)if(dm||!u.hidden)units.push(await shown(u))
     const presets=await db.prepare('SELECT name,formula FROM dice_presets WHERE game_id=? AND actor=?').all(game,id)
     const templates=dm?await db.prepare('SELECT name,title FROM encounter_templates WHERE game_id=?').all(game):[]
     return dm?{...f,templates,undo:undefined,redo:undefined,canUndo:!!f.undo,canRedo:!!f.redo,units,version,presets}:
       {status:f.status,restMode:f.modes.rest,effectMode:f.modes.effects,round:f.round,units,version,presets}
   }
   async function award(b:Data,session:string){
     const {s,version:v}=economy
     if(b.inventoryVersion!==undefined&&b.inventoryVersion!==v)fail(409)
     const before=itemFacts(s)
     if(b.xp!==undefined)for(const [target,amount] of Object.entries(obj(b.xp))){
       unit(f,target)
       const xp=num((await data(target)).sheet.xp??0,0,1e9)+num(amount)
       await ctx.combatSheet(game,id,target,{xp:num(xp,0,1e9)})
     }
     if(b.loot!==undefined){
       if(!Array.isArray(b.loot)||b.loot.length>100)fail()
       for(const raw of b.loot){
         const part=obj(raw),from=s.boxes[key(part.from)],to=s.boxes[key(part.to)]
         if(!from||from.kind!=='shared'||!to||to.kind!=='personal'||!to.owner)fail()
         unit(f,to.owner)
         transfer(from,to,bundle(part,s))
       }
       await run('UPDATE economy SET version=?,state=? WHERE game_id=?',v+1,JSON.stringify(s),game)
       await run('INSERT INTO inventory_log(game_id,version,action_id,actor,session_id,entry) VALUES(?,?,?,?,?,?)',
         game,v+1,'combat/'+(version+1),id,session,JSON.stringify({loot:b.loot}))
       await ctx.syncItems(game,id,v+1,before,itemFacts(s),0)
     }
   }
   async function groupVitals(b:Data){
     if(!dm)fail(403)
     const target=key(b.target),{r,values}=await data(target)
     if(r.kind!=='pc'||!['damage','heal','temp'].includes(key(b.action)))fail()
     const session=await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game)
     if(!session||session.id!==b.session||b.sheetVersion!==r.version||b.version!==version||
       b.inventoryVersion!==economy.version||f.status==='paused')fail(409)
     num(b.amount,1)
     // Keep out-of-encounter changes out of initiative and encounter totals.
     const participant=f.status==='active'&&f.units.find(u=>u.id===target)
     const fight=participant?f:initial()
     if(!participant){
       fight.modes=f.modes
       add(fight,{id:target,initiative:0},0)
       if(values.hp===0&&b.action==='damage')fail(409)
     }
     const u=unit(fight,target)
     const patch=vitals(fight,u,values,b)
     return {patch,previous:values.life,target}
   }
   return {game,id,dm,f,version,data,controls,view,award,economy,groupVitals}
 }
 api.get(base+'/group',async req=>{
   const {game,dm,f,version,data,economy}=await context(req)
   if(!dm)fail(403)
   const {s}=economy
   const members=await db.prepare(`SELECT m.identity_id AS id,a.display_name AS name,a.username
     FROM memberships m LEFT JOIN accounts a ON m.identity_id=a.id WHERE game_id=?`).all(game)
   const players=[]
   for(const row of await db.prepare(`SELECT g.template_id AS id,o.identity_id AS owner FROM game_characters g
     LEFT JOIN character_owners o USING(game_id,template_id) WHERE g.game_id=? ORDER BY g.template_id`).all(game)){
     const id=String(row.id),{r,sheet,values}=await data(id)
     const u=['active','paused'].includes(f.status)?f.units.find(t=>t.id===id):undefined
     const boxes=Object.entries(s.boxes).filter(([k])=>s.boxes[root(s,k)].owner===id).map(([k,b])=>({
       id:k,name:b.name,items:Object.entries(b.items).map(([item,count])=>({name:s.items[item]?.name??item,count,equipped:b.equipped.includes(item)})),
       money:Object.entries(b.money).map(([currency,count])=>({name:s.currencies[currency]?.name??currency,count}))
     }))
     players.push({...row,sheet,resources:f.units.find(t=>t.id===id)?.resources,version:r.version,values:u?values:{...sheet,...effective(s,id,sheet)},boxes,
       unit:u?{initiative:u.initiative,effects:u.effects,check:u.check,current:f.current===id,stable:u.stable,failures:u.failures}:null})
   }
   const requests=(await db.prepare("SELECT id,applicant,character,changes FROM sheet_requests WHERE game_id=? AND status='pending' ORDER BY rowid").all(game))
     .map(r=>({...r,changes:JSON.parse(String(r.changes))}))
   return {members,players,requests,version,inventoryVersion:economy.version,status:f.status,restMode:f.modes.rest,manual:f.modes.damage==='manual'}
 })
 api.post(base+'/group/preview',async req=>{
   const {groupVitals}=await context(req)
   return {after:(await groupVitals(ctx.body(req))).patch}
 })
 api.get(base,async req=>(await context(req)).view())
 api.get(base+'/effects',async req=>{
   const {game}=await ctx.member(req,true)
   const rows=await db.prepare(`SELECT entry FROM combat_log WHERE game_id=? AND audience='dm'
     AND json_extract(entry,'$.command.action')='effect'
     AND json_extract(entry,'$.command.saveEffect')=1
     AND NOT coalesce(json_extract(entry,'$.command.remove'),0)
     ORDER BY version DESC`).all(game)
   const presets=new Map<string,Data>()
   for(const row of rows){
     const {name,turns,ac,speed,concentration,block}=JSON.parse(String(row.entry)).command
     if(!presets.has(name))presets.set(name,{name,turns,ac,speed,concentration,block})
   }
   return [...presets.values()]
 })
 api.get(base+'/dice',async req=>{
   const {game,id,role}=await ctx.member(req),dm=role==='dm'
   const session=(await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game))?.id
   const sid=session?String(session):null
   const requests=[]
   if(sid)for(const [request,c] of await pending(game,sid)){
     if(!dm&&(c.recipient!==id||(await controller(game,sid,String(c.character)))!==id))continue
     requests.push({request,character:c.character,formula:c.formula,mode:c.mode,label:c.label,audience:c.audience,physical:c.physical,dc:dm||c.audience==='all'?c.dc:undefined})
   }
   const history=[]
   for(const {actor,entry,...row} of await db.prepare(`SELECT version,created,audience,entry,actor FROM combat_log WHERE game_id=?
      AND (json_extract(entry,'$.action')='roll' OR json_extract(entry,'$.command.action')='death' OR
        (json_extract(entry,'$.command.action')='spend' AND (json_type(entry,'$.result.healing')='object' OR json_type(entry,'$.result.attack')='object'))) AND
      (audience='all' OR (actor=? AND (audience='private' OR (audience='dm' AND json_type(entry,'$.resolved') IS NULL))) OR (audience='dm' AND ?='dm')
       OR (audience='dm' AND json_extract(entry,'$.command.action')='death' AND json_extract(entry,'$.deathRecipient')=?))
      ORDER BY version DESC LIMIT 50`).all(game,id,role,id)){
        const saved=JSON.parse(String(entry))
        if(saved.command?.action==='death'){
          const face=saved.command.face
          history.push({...row,roller:saved.roller??await roller(game,String(actor)),result:{
            character:saved.command.target,deathFace:face,
            rolls:[{formula:'1d20',mode:'normal',physical:saved.manualDeath,total:face,terms:[{dice:[face],kept:[face],sign:1}]}]
          }})
        }else if(saved.result.attack){
          const attack=saved.result.attack
          history.push({...row,roller:saved.roller??await roller(game,String(actor)),result:{character:saved.command.target,attack,rolls:attack.rolls}})
        }else if(saved.result.healing){
          const {healing,spell}=saved.result
          history.push({...row,roller:saved.roller??await roller(game,String(actor)),result:{
            character:saved.command.target,spell,rolls:[healing]
          }})
        }else history.push({...row,result:saved.result,roller:saved.roller??await roller(game,String(actor))})
      }
   const presets=await db.prepare('SELECT name,formula FROM dice_presets WHERE game_id=? AND actor=? ORDER BY name').all(game,id)
   const choices=[]
   if(dm&&sid)for(const r of await db.prepare('SELECT template_id FROM game_characters WHERE game_id=?').all(game)){
     const character=String(r.template_id)
     choices.push({character,recipient:await controller(game,sid,character)})
   }
   const {f,controls,version}=await context(req)
   const blessed:string[]=[]
   if(f.status==='active'&&f.modes.effects!=='manual')for(const u of f.units)
     if((dm||(!u.hidden&&await controls(u.id)))&&u.effects.some(e=>e.name==='Bless'))blessed.push(u.id)
   return {session:sid,requests,history,presets,choices,version,blessed}
 })
 async function roller(game:string,actor:string){
   const account=await one(`SELECT m.role,a.display_name FROM identities i
     LEFT JOIN accounts a ON a.id=i.account_id
     LEFT JOIN memberships m ON m.identity_id=i.id AND m.game_id=?
     WHERE i.id=?`,game,actor)
   if(account?.role==='dm')return {kind:'dm'}
   if(account?.display_name)return {kind:'player',name:account.display_name}
   return {kind:'guest',name:actor.slice(0,6)}
 }
 api.get(base+'/history',async req=>{
   const {game,id,role}=await ctx.member(req)
   return (await db.prepare(`SELECT * FROM combat_log WHERE game_id=? AND
     (audience='all' OR (audience='private' AND actor=?) OR (audience='dm' AND ?='dm')) ORDER BY version DESC`)
     .all(game,id,role)).map(r=>({version:r.version,created:r.created,audience:r.audience,entry:JSON.parse(String(r.entry))}))
 })
 api.post(base+'/preview',async req=>{
   const {dm,f,data}=await context(req)
   if(!dm)fail(403)
   const b=ctx.body(req),u=unit(f,b.target),amount=damage(u,b,f.modes.damage==='manual')
   return {amount,after:vitals(structuredClone(f),structuredClone(u),(await data(u.id)).values,{...b,action:'damage'})}
 })
 api.post(base,{bodyLimit:65536},async req=>ctx.atomic(db,async()=>{
   const {game,id,dm,f,version,data,controls,view,award,groupVitals,economy}=await context(req)
   const b=ctx.body(req),action=key(b.action),actionId=key(b.actionId)
   const manualDeath=action==='death'&&b.face!==undefined
   if(!dm&&!['roll','preset','spend','answer','death'].includes(action))fail(403)
   if(!dm&&action==='death'){
     const owner=unit(f,b.target)
     if(owner.hidden||!(await controls(owner.id))||b.face!==undefined||f.modes.death!=='automatic')fail(403)
     if(owner.id!==f.current||(await data(owner.id)).values.life!=='unconscious')fail(409)
   }
   // Each answer consumes its own pending request inside this transaction.
   // Another player's simultaneous answer need not invalidate it.
   if((action!=='answer'&&b.version!==version)||await one('SELECT 1 FROM combat_log WHERE game_id=? AND action_id=?',game,actionId))fail(409)
   const session=(await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game))?.id
   const sid=session?String(session):null
   if(b.sessionId!==undefined&&b.sessionId!==sid)fail(409)
   if(b.sheetVersion!==undefined&&(await data(key(b.target))).r.version!==b.sheetVersion)fail(409)
   const preparing=(action==='add'||action==='order')&&f.status==='ready'
   if(!sid&&!preparing&&!['preset','prepare','settings','configure'].includes(action))fail(409)
   const system=action==='damage'||action==='heal'?'damage':action==='rest'?'rest':
     action==='death'?'death':action==='effect'?'effects':action==='start'?'initiative':null
   if(system&&f.modes[system]==='assisted'&&b.confirm!==true)fail(409)
   let audience=dm?'dm':'private',result:Data={},changes:unknown[]=[]
   const addParticipant=async(raw:unknown)=>{
     const input=obj(raw),actor=key(input.id),s=(await data(actor)).values
     if(s.life==='archived')fail(409)
     const dex=typeof s.stats==='object'&&s.stats?Number(obj(s.stats).dex):10
     add(f,input,Number(s.initiative??Math.floor((dex-10)/2)))
   }
   const redo=f.redo
   if(!['preset','roll','ask','answer','cancelCheck'].includes(action))delete f.redo
   let special:Data|undefined
   async function checkedRoll(formula:unknown,mode:unknown,physical:unknown,kind:unknown,character:unknown){
     const r=roll(formula,mode,physical)
     if(kind!=='attack'&&kind!=='save')return r
     if(!/^(?:1)?d20(?:[+-]|$)/i.test(r.formula))fail()
     const target=f.units.find(t=>t.id===character)
     if(f.status!=='active'||f.modes.effects==='manual'||!target||(!dm&&(target.hidden||!(await controls(target.id))))||!target.effects.some(e=>e.name==='Bless'))return r
     const bless=roll('1d4').total
     return {...r,bless,total:r.total+bless}
   }
   async function formulaForCheck(){
     if(!b.stat&&!b.skill)return b.formula
     if(b.stat&&b.skill)fail(403)
     const character=key(b.character)
     if(!dm&&(!sid||(await controller(game,sid,character))!==id))fail(403)
     const {values,r,sheet}=await data(character)
     if(!dm&&visibility(sheet,b.stat?'stats':'skills')==='dm')fail(403)
     if(b.characterVersion!==r.version)fail(409)
     let modifier=b.stat?Math.floor((num(obj(values.stats)[key(b.stat)],0,1000)-10)/2):
       num(obj(values.skills)[typeof b.skill==='string'&&Object.hasOwn(obj(values.skills),b.skill)?b.skill:fail()],-1000,1000)
     if(isSaint(character)&&b.stat&&b.rollKind==='save'){
       if(!dm&&visibility(sheet,'proficiencies')==='dm')fail(403)
       modifier=docSave(sheet.proficiencies,key(b.stat),modifier)
     }
     return 'd20'+(modifier<0?'':'+')+modifier
   }
   function label(){
     if(b.label===undefined)return ''
     if(typeof b.label!=='string'||b.label.length>120)fail()
     return b.label.trim()
   }
   if(b.groupVitals===true){
     if(b.confirm!==true)fail(409)
     const {patch,previous,target}=await groupVitals(b)
     delete f.undo
     await ctx.combatSheet(game,id,target,patch)
     if(patch.life!==undefined&&patch.life!==previous)changes.push({key:'flag.life.'+target,set:patch.life})
     result={patch}
   }else if(action==='preset'){
     const name=key(b.name),formula=parse(b.formula).formula
     await run('INSERT INTO dice_presets VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET formula=excluded.formula',game,id,name,formula)
   }else if(action==='ask'){
     const character=key(b.character),recipient=await controller(game,sid!,character)
     if(!recipient||recipient===id||recipient!==b.recipient)fail(409)
     if(!['all','dm'].includes(key(b.audience)))fail()
     const mode=b.mode??'normal',formula=parse(await formulaForCheck(),mode).formula
     const check={character,recipient,formula,mode,label:label(),physical:b.physical===true,audience:b.audience,dc:b.dc===undefined?undefined:num(b.dc)}
     special={action,check:{...check,rollKind:b.skill?undefined:b.rollKind}}
   }else if(action==='answer'||action==='cancelCheck'){
     const resolved=key(b.request),check=(await pending(game,sid!)).get(resolved)
     if(!check)fail(409)
     if(action==='cancelCheck')special={action,resolved}
     else{
       if(id!==check.recipient||(await controller(game,sid!,String(check.character)))!==id)fail(403)
       if(!check.physical&&b.physical!==undefined)fail(403)
       audience=String(check.audience)
       result={rolls:[await checkedRoll(check.formula,check.mode,b.physical,check.rollKind,check.character)],label:check.label,character:check.character,dc:check.dc}
       special={action:'roll',resolved,result}
     }
   }else if(action==='roll'){
     audience=key(b.audience??'private')
     if(!['dm','private','all'].includes(audience))fail()
     const formula=b.preset?(await one('SELECT formula FROM dice_presets WHERE game_id=? AND actor=? AND name=?',game,id,key(b.preset)))?.formula:await formulaForCheck()
     const count=num(b.count??1,1,30)
     if(count>1&&b.physical!==undefined)fail()
     if(b.target!==undefined){
       const u=unit(f,b.target)
       if(!(await controls(u.id))||(!dm&&u.hidden)||(audience==='all'&&(u.hidden||!u.show.includes('rolls'))))fail(403)
     }
     const rolls=[]
     for(let i=0;i<count;i++)rolls.push(await checkedRoll(formula,b.mode,b.physical,b.skill?undefined:b.rollKind,b.character))
     result={rolls,label:label(),dc:b.dc===undefined?undefined:num(b.dc)}
     if(b.storyKey!==undefined){
       if(!dm||audience==='private'||count!==1)fail(403)
       changes.push({key:'roll.'+key(b.storyKey),set:rolls[0].total})
     }
   }else if(action==='settings'){
     settings(f,b);delete f.undo
   }else if(action==='prepare'){
     if(['active','paused'].includes(f.status))fail(409)
     if(b.template!==undefined){
       const saved=await one('SELECT * FROM encounter_templates WHERE game_id=? AND name=?',game,key(b.template))
       if(!saved)fail(404)
       b.title=saved.title
       b.participants=JSON.parse(String(saved.participants))
     }
     if(!Array.isArray(b.participants)||!b.participants.length||typeof b.title!=='string'||!b.title.trim()||b.title.length>200)fail()
     const {modes,thresholds}=f
     Object.assign(f,initial(),{modes,thresholds,status:'ready',title:b.title,pendingDamage:[]})
     delete f.undo;delete f.outcome
     for(const participant of b.participants)await addParticipant(participant)
     if(b.saveAs!==undefined)await run(`INSERT INTO encounter_templates VALUES(?,?,?,?)
       ON CONFLICT DO UPDATE SET title=excluded.title,participants=excluded.participants`,game,key(b.saveAs),b.title,JSON.stringify(b.participants))
   }else if(action==='order'&&(preparing||f.status==='active')){
     if(!Array.isArray(b.order)||new Set(b.order).size!==f.units.length||b.order.length!==f.units.length)fail()
     f.units=b.order.map(k=>unit(f,k))
     delete f.undo
   }else if(preparing){
     await addParticipant(b.participant)
     delete f.undo
   }else if(action==='configure'){
     configure(unit(f,b.target),b)
     if(b.initiative!==undefined)f.units.sort((a,b)=>b.initiative-a.initiative)
     delete f.undo
   }else if(action==='start'||action==='pause'||action==='resume'){
     if(action==='start'){
       if(f.status!=='ready')fail(409)
       let first:Unit|undefined
       for(const u of f.units)if((await data(u.id)).values.life!=='dead'){first=u;break}
       if(!first)fail(409)
       f.current=first.id;f.round=1
     }else if(f.status!==(action==='pause'?'active':'paused'))fail(409)
     f.status=action==='pause'?'paused':'active'
     delete f.undo
   }else if(action==='rest'){
     if(b.inventoryVersion!==undefined&&b.inventoryVersion!==economy.version)fail(409)
     if(f.status==='active'||f.status==='paused')fail(409)
     const target=key(b.target),s=(await data(target)).values
     if(!['long','short'].includes(String(b.kind))||s.life==='dead'||s.life==='archived')fail(409)
     const u=f.units.find(t=>t.id===target)
     if(u&&f.modes.rest!=='manual')for(const res of Object.values(u.resources))if(b.kind==='long'||res.rest==='short')res.left=res.max
     if(f.modes.rest==='manual'){
       const hp=num(b.hp,0,num(s.maxHp,1))
       await ctx.combatSheet(game,id,target,{hp,life:hp?'alive':'unconscious'})
     }else{
       const max=num(s.maxHp,1),hp=b.kind==='long'?max:Math.min(max,num(s.hp)+num(b.healing??0))
       await ctx.combatSheet(game,id,target,{hp,life:hp?'alive':'unconscious',...(b.kind==='long'?{tempHp:0}:{})})
     }
   }else{
     if(f.status!=='active')fail(409)
     const undo=f.undo
     delete f.undo
     if(action==='next'){
       f.undo=structuredClone(f)
       // next() asks for a unit's life from a sync callback. Read the same sheets
       // it would read, in the same order, and stop at the first one not dead.
       const lives=new Map<string,unknown>(),at=f.units.findIndex(u=>u.id===f.current)
       if(at>=0)for(let step=1;step<=f.units.length;step++){
         const u=f.units[(at+step)%f.units.length],life=(await data(u.id)).values.life
         lives.set(u.id,life)
         if(life!=='dead')break
       }
       next(f,u=>lives.get(u.id))
     }else if(action==='undo'){
       if(!undo)fail(409)
       const current=structuredClone(f)
       Object.assign(f,undo)
       f.redo=current
     }else if(action==='redo'){
       if(!redo)fail(409)
       const current=structuredClone(f)
       Object.assign(f,redo)
       f.undo=current
     }else if(action==='add')await addParticipant(b.participant)
     else if(action==='end'){
       const outcome=key(b.outcome)
       if(!['victory','defeat','escape','surrender','agreement'].includes(outcome))fail()
       f.status='ended';f.outcome=outcome
       await award(b,sid!)
       if(b.effects!==undefined&&!Array.isArray(b.effects))fail()
       changes=[{key:'flag.combat',set:outcome},...((b.effects??[]) as unknown[])]
       result={outcome,rounds:f.round,...f.stats}
     }else{
       const u=unit(f,b.target)
       const s=(await data(u.id)).values
       if(action==='spend'){
         if(!(await controls(u.id))||(!dm&&u.hidden))fail(403)
         let spell
         if(b.powerType!==undefined){
           const type=b.powerType
           if((type!=='abilities'&&type!=='spells')||b.slot==='move')fail()
           if(!dm&&visibility(s,type)==='dm')fail(403)
           if(b.sheetVersion!==(await data(u.id)).r.version)fail(409)
           const entries=s[type]
           if(!Array.isArray(entries)||typeof entries[num(b.powerIndex)]!=='string')fail()
           if(type==='spells'&&f.modes.effects!=='manual'){
             spell=spellRule(entries[num(b.powerIndex)])
             if(spell&&spell.slot!==b.slot)fail(409)
           }
         }
         if(!dm&&['surrender','escape'].includes(u.stance))fail(409)
         if(b.slot!=='reaction'&&u.id!==f.current)fail(409)
         if(!dm&&(s.life==='archived'||s.life==='dead'||s.life==='unconscious'||s.hp===0||(f.modes.effects!=='manual'&&u.effects.some(e=>e.block))))fail(409)
         if(b.slot==='move'){
           u.moved+=num(b.distance,1)
           if(u.moved>num(s.speed))fail(409)
         }else{
           const slot=b.slot
           if(slot!=='action'&&slot!=='bonus'&&slot!=='reaction')fail()
           if(!u[slot])fail(409)
           u[slot]=false
           if(b.prepared!==undefined){
             if(typeof b.prepared!=='string'||b.prepared.length>500||slot!=='action')fail()
             u.prepared=b.prepared
           }
           if(b.resource!==undefined){
             const r=u.resources[key(b.resource)]
             if(!r||!r.left)fail(409)
             r.left--
           }
           if(spell){
             const visible=f.units.filter(t=>dm||!t.hidden)
             const indices=b.spellTargets??[visible.indexOf(u)]
             if(!Array.isArray(indices)||!indices.length||indices.length>(spell.name==='Bless'?3:1)||new Set(indices).size!==indices.length)fail()
             const targets:Unit[]=[]
             for(const index of indices){
               const t=visible[num(index,0,visible.length-1)]
               if(t!==u&&(spell.name==='Shield'||(!dm&&!t.show.includes('name')&&!(await controls(t.id)))))fail(403)
               targets.push(t)
             }
             const source=u.id,name=spell.name
             result={spell:name}
             if(name==='Bless')release(f,source)
             for(const t of targets){
               if(spell.name==='FireBolt'){
                 if(t===u)fail()
                 const target=(await data(t.id)).values
                 if(typeof target.ac!=='number')fail(409)
                 const attack=await checkedRoll(spell.attack,'normal',undefined,'attack',source)
                 const face=attack.terms[0].dice![0]
                 const hit=face===20||(face!==1&&attack.total>=target.ac)
                 audience='dm'
                 const fire=hit?roll(face===20?'2d10':spell.damage):null
                 if(fire){
                   f.pendingDamage??=[]
                   f.pendingDamage.push({roll:version+1,source,target:t.id,amount:fire.total,type:'fire',session:sid!})
                 }
                 result={spell:name,attack:{target:target.nickname||target.name||t.id,hit,critical:face===20,
                   rolls:fire?[attack,fire]:[attack]}}
               }else if(spell.formula){
                 audience='dm'
                 const healing=roll(spell.formula)
                 const stats=(await data(t.id)).values
                 const patch=vitals(f,t,stats,{action:'heal',amount:healing.total})
                 await ctx.combatSheet(game,id,t.id,patch)
                 if(patch.life!==stats.life)changes.push({key:'flag.life.'+t.id,set:patch.life})
                 result={spell:name,healing}
               }else{
                 if(name==='MageArmor')t.effects=t.effects.filter(e=>e.name!==name)
                 const base=(await data(t.id)).values.ac
                 const ac=name==='Shield'?5:name==='MageArmor'?15-num(base)+t.effects.filter(e=>e.name==='Shield').reduce((n,e)=>n+e.ac,0):0
                 effect(f,t,{source,name,ac,turns:name==='Shield'?1:name==='Bless'?10:4800,concentration:name==='Bless'})
                 t.effects[t.effects.length-1].expiresAtStart=true
               }
             }
           }
         }
       }else if(action==='resetTurn'){
         Object.assign(u,{action:true,bonus:true,reaction:true,moved:0,prepared:''})
       }else if(action==='effect')effect(f,u,b)
       else if(action==='concentration'){
         if(!u.check)fail(409)
         if(num(b.total,-1000)<u.check)release(f,u.id)
         u.check=0
       }else if(['damage','heal','revive','temp','death','stabilize'].includes(action)){
         if(action==='damage'&&b.attackRoll!==undefined){
           const pending=f.pendingDamage?.find(p=>p.roll===b.attackRoll&&p.session===sid)
           if(!pending||pending.target!==u.id||b.confirm!==true)fail(409)
           b.type=pending.type
           b.critical=false
           b.rolledDamage=pending.amount
           num(b.amount)
           f.pendingDamage=f.pendingDamage!.filter(p=>p!==pending)
         }
         if(action==='death'){
           if(u.deathRolls?.at(-1)?.turn===f.stats.turns)fail(409)
           audience='dm'
         }
         if(action==='death'&&b.face===undefined){
           if(f.modes.death==='manual')fail(409)
           b.face=roll('d20').total
         }
         const patch=vitals(f,u,s,b)
         if(action==='death'){
           u.deathRolls??=[]
           u.deathRolls.push({face:num(b.face,1,20),round:f.round,turn:f.stats.turns})
         }
         const damageInfo=action==='damage'?{
           hpBefore:s.hp,tempBefore:s.tempHp??0,effectiveDamage:damage(u,b,f.modes.damage==='manual')
         }:undefined
         await ctx.combatSheet(game,id,u.id,patch)
         if(patch.life!==undefined&&patch.life!==s.life)changes.push({key:'flag.life.'+u.id,set:patch.life})
         result=action==='death'?{patch,face:b.face}:{patch,damageInfo}
       }else fail()
     }
   }
   const v=version+1
   if(changes.length)await ctx.syncCombat(game,id,v,sid!,changes)
   const entry:Data=special??(action==='roll'?{action,result}:{command:b,result})
   if(action==='death'){
     entry.command={action,target:b.target,face:b.face}
     entry.manualDeath=manualDeath
     entry.roller=await roller(game,id)
     if(!unit(f,b.target).hidden)entry.deathRecipient=await controller(game,sid!,String(b.target))
   }
   if(entry.action==='roll'||result.healing||result.attack)entry.roller=await roller(game,id)
   if(!(await run('UPDATE combat_state SET state=?,version=? WHERE game_id=? AND version=?',JSON.stringify(f),v,game,version)).changes)fail(409)
   await run('INSERT INTO combat_log(game_id,version,action_id,actor,session_id,audience,entry) VALUES(?,?,?,?,?,?,?)',
     game,v,actionId,id,sid,audience,JSON.stringify(entry))
   if(sid&&audience!=='private')await run('INSERT INTO events(game_id,session_id,action_id,kind,payload) VALUES(?,?,?,?,?)',
     game,sid,'combat:'+actionId,'combat.'+action,JSON.stringify({version:v}))
   return {...(await view()),version:v,result:action==='answer'&&audience==='dm'?{submitted:true}:result}
 }))
 return context
}
