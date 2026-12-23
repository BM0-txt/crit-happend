import type {FastifyInstance} from 'fastify'
import type {DatabaseSync,SQLInputValue} from 'node:sqlite'
import {randomUUID,createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {lstatSync,readFileSync} from 'node:fs'
import {itemFacts} from '../inventory/model.ts'
import {filePath} from '../assets/media.ts'
import type {GameContext} from '../campaign/games.ts'
import {asDb,atomic as transaction} from './db.ts'
import type {Db} from './db.ts'

const interval=15*60*1000
const tables=['game_characters','cast_members','sheet_history','sessions','attendance','events',
 'story_nodes','story_state','story_log','economy','inventory_log','combat_state','combat_log',
 'encounter_templates','game_assets','soundscapes','sound_tracks','maps','journal','journal_tracks','track_log']
type Row=Record<string,string|number|null>
type Snapshot={format:number,game:string,campaign:string,scene:string,rows:Record<string,Row[]>}
const digest=(bytes:Uint8Array)=>createHash('sha256').update(bytes).digest('hex')
const filters:Record<string,string>={
 combat_log:" AND audience!='private'",
 journal:" AND kind!='message' AND audience IN ('all','dm')",
 events:' ORDER BY seq'
}

// Only state eligible for a new DM-only branch belongs in a checkpoint.
export async function capture(db:Db|DatabaseSync,game:string,now:number):Promise<Snapshot>{
 db=asDb(db)
 const source=(await db.prepare('SELECT campaign_id,scene_id FROM games WHERE id=?').get(game))!
 const rows:Record<string,Row[]>={}
 const hidden=await db.prepare("SELECT 1 FROM sqlite_master WHERE name='note_bin'").get()?
   new Set((await db.prepare('SELECT note FROM note_bin WHERE game_id=?').all(game)).map(r=>r.note)):new Set()
 for(const table of tables){
   rows[table]=await db.prepare('SELECT * FROM '+table+' WHERE game_id=?'+(filters[table]??'')).all(game) as Row[]
   for(const r of rows[table])delete r.game_id
 }
 rows.journal=rows.journal.filter(r=>!hidden.has(r.id))
 for(const r of rows.events)delete r.seq
 for(const r of rows.sessions)if(r.status==='active'){
   r.elapsed=Number(r.elapsed)+Math.max(0,now-Number(r.running_since??now))
   r.running_since=null
   r.status='paused'
 }
 for(const r of rows.game_assets)r.audience='dm'
 for(const r of rows.maps){
   const state=JSON.parse(String(r.state))
   delete state.undo
   delete state.redo
   delete state.fogRedo
   delete state.fogUndo
   state.pending={}
   state.personal={}
   r.state=JSON.stringify(state)
 }
 const economy=JSON.parse(String(rows.economy[0].state))
 for(const k of ['offers','votes','requests'])delete economy[k]
 rows.economy[0].state=JSON.stringify(economy)
 const fight=JSON.parse(String(rows.combat_state[0].state))
 delete fight.undo
 delete fight.redo
 if(fight.status==='active')fight.status='paused'
 rows.combat_state[0].state=JSON.stringify(fight)
 return {format:1,game,campaign:String(source.campaign_id),scene:String(source.scene_id),rows}
}
async function describe(db:Db,s:Snapshot,session:string|null){
 const r=s.rows
 const participants=session?r.attendance.filter(a=>a.session_id===session&&a.present).map(a=>a.participant):[]
 const camera=await db.prepare("SELECT map_id FROM map_views WHERE game_id=? AND viewer='all'").get(s.game)
 const map=r.maps.find(m=>m.id===camera?.map_id)
 return {scene:r.story_state[0].current_node,participants,
   map:map?{id:map.id,title:map.title,asset:map.asset}:null,
   counts:{sessions:r.sessions.length,events:r.events.length,characters:r.game_characters.length,
     cast:r.cast_members.length,maps:r.maps.length,assets:r.game_assets.length,notes:r.journal.length},
   versions:{story:r.story_state[0].version,combat:r.combat_state[0].version,inventory:r.economy[0].version}}
}

async function save(db:Db,game:string,author:string|null,kind:string,title:string,description:string,now:number,session?:string){
 const snap=await capture(db,game,now),id=randomUUID()
 const selected=snap.rows.sessions.find(r=>session?r.id===session:r.status==='paused')
 const sid=selected?String(selected.id):null
 const preview=await describe(db,snap,sid),bytes=gzipSync(JSON.stringify(snap))
 await db.prepare('INSERT INTO checkpoints VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
   .run(game,id,author,kind,title,description,now,sid,Number(selected?.elapsed??0),JSON.stringify(preview),digest(bytes),bytes)
 if(kind==='temporary')await db.prepare(`DELETE FROM checkpoints WHERE rowid IN
   (SELECT rowid FROM checkpoints WHERE game_id=? AND kind='temporary' ORDER BY created DESC,rowid DESC LIMIT -1 OFFSET 10)`).run(game)
 return {id,preview}
}

// Use accumulated play time, including earlier stretches of a resumed session.
export async function saveDue(db:Db|DatabaseSync,now=Date.now(),onlyGame?:string){
 db=asDb(db)
 // Joins the caller's transaction when there is one.
 await transaction(db,async()=>{
   const active=await db.prepare(`SELECT s.game_id,s.id,s.elapsed,s.running_since,
     (SELECT max(c.elapsed) FROM checkpoints c WHERE c.game_id=s.game_id AND c.session_id=s.id AND c.kind='temporary') AS last
     FROM sessions s WHERE s.status='active' AND (? IS NULL OR s.game_id=?)`).all(onlyGame??null,onlyGame??null)
   for(const r of active){
     const elapsed=Number(r.elapsed)+Math.max(0,now-Number(r.running_since??now))
     if(elapsed-Number(r.last??0)>=interval)await save(db,String(r.game_id),null,'temporary','Automatska točka','',now,String(r.id))
   }
 })
}

// Select one unit of recovery without overwriting unrelated progress.
function selectState(current:Snapshot,saved:Snapshot,scope:string,target:string,fail:GameContext['fail']){
 if(scope==='game')return saved
 const out=structuredClone(current),r=out.rows,old=saved.rows
 function replace(table:string,column:string,value:string,required=true){
   const selected=old[table].filter(x=>x[column]===value)
   if(required&&!selected.length)fail(404)
   r[table]=r[table].filter(x=>x[column]!==value).concat(selected)
 }
 if(scope==='character'||scope==='npc'){
   replace(scope==='character'?'game_characters':'cast_members',scope==='character'?'template_id':'id',target)
   replace('sheet_history','character',target)
 }else if(scope==='session'){
   const session=old.sessions.find(x=>x.id===target)
   if(!session) return fail(404)
   if(session.status==='paused'||r.sessions.some(x=>x.id===target&&x.status==='paused'))return fail(409)
   replace('sessions','id',target)
   replace('attendance','session_id',target,false)
   replace('events','session_id',target,false)
 }else if(scope==='map'){
   replace('maps','id',target)
   const asset=old.maps.find(x=>x.id===target)?.asset
   if(asset){
     const prior=old.game_assets.find(x=>x.asset===asset)
     const now=r.game_assets.find(x=>x.asset===asset)
     if(now&&now.revision!==prior?.revision)return fail(409)
     if(!now)replace('game_assets','asset',String(asset))
   }
 }else if(scope==='asset'){
   replace('game_assets','asset',target)
 }else if(scope==='note'){
   if(!old.journal.some(x=>x.kind==='note'&&x.id===target))return fail(404)
   replace('journal','id',target)
 }else if(scope==='inventory'){
   const facts=(row:Row)=>itemFacts({boxes:{},items:{},...JSON.parse(String(row.state))})
   const before=facts(r.economy[0]),after=facts(old.economy[0])
   r.economy=old.economy
   r.inventory_log=old.inventory_log
   const world=JSON.parse(String(r.story_state[0].world))
   world.facts??={}
   for(const k of new Set([...Object.keys(before),...Object.keys(after)])){
     if(!!before[k]!==!!after[k])world.facts[k]=!!after[k]
   }
   r.story_state[0].world=JSON.stringify(world)
 }else if(scope==='combat'){
   r.combat_state=old.combat_state
   r.combat_log=old.combat_log
   for(const unit of JSON.parse(String(r.combat_state[0].state)).units??[]){
     const pc=old.game_characters.some(x=>x.template_id===unit.id)
     replace(pc?'game_characters':'cast_members',pc?'template_id':'id',unit.id)
     replace('sheet_history','character',unit.id)
   }
 }else return fail(400)
 return out
}

export async function insertBranch(db:Db|DatabaseSync,s:Snapshot,id:string,title:string,parent:string|null){
   db=asDb(db)
   const run=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).run(...args)
   const next=randomUUID()
   await run('INSERT INTO games VALUES(?,?,?,0)',next,s.campaign,s.scene)
   await run('INSERT INTO game_settings(game_id,title,parent) VALUES(?,?,?)',next,title,parent)
   await run("INSERT INTO memberships(game_id,identity_id,role) VALUES(?,?,'dm')",next,id)
   for(const t of ['story_state','story_nodes','economy','combat_state'])await run('DELETE FROM '+t+' WHERE game_id=?',next)
   for(const t of tables){
     if(t==='sheet_history')await run('DELETE FROM sheet_history WHERE game_id=?',next)
     if(!s.rows[t].length)continue
     // Column identifiers come exclusively from the installed schema.
     const cols=(await db.prepare('PRAGMA table_info('+t+')').all()).map(c=>String(c.name))
       .filter(k=>k!=='game_id'&&!(t==='events'&&k==='seq'))
     const stmt=db.prepare('INSERT INTO '+t+'(game_id,'+cols.join(',')+') VALUES(?'+',?'.repeat(cols.length)+')')
     for(const r of s.rows[t])await stmt.run(next,...cols.map(k=>r[k]))
   }
   return {game:next}
 }
export function checkpointRoutes(api:FastifyInstance,db:Db,ctx:GameContext){
 const {member,body,atomic,audit,name,fail}=ctx
 const base='/games/:game/checkpoints'
 const one=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).get(...args)
 const run=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).run(...args)
 async function branch(s:Snapshot,id:string,title:string,point?:string){
   const result=await insertBranch(db,s,id,title,s.game)
   await audit(id,id,'game.branch',{parent:s.game,point},result.game)
   return result
 }
 api.post('/games/:game/branch',async req=>atomic(db,async()=>{
   const {game,id}=await member(req,true)
   return branch(await capture(db,game,Date.now()),id,name(body(req).title))
 }))
 api.post(base,async req=>atomic(db,async()=>{
   const {game,id}=await member(req,true),b=body(req),description=b.description??''
   if(typeof description!=='string'||description.length>2000)return fail(400)
   const result=await save(db,game,id,'named',name(b.title),description,Date.now())
   await audit(id,id,'checkpoint.create',{point:result.id},game)
   return result
 }))
 api.get(base,async req=>{
   const {game}=await member(req,true)
   return (await db.prepare(`SELECT id,kind,title,description,author,created,session_id,elapsed,preview,length(payload) AS bytes
     FROM checkpoints WHERE game_id=? ORDER BY created DESC,rowid DESC`).all(game))
     .map(r=>({...r,preview:JSON.parse(String(r.preview))}))
 })
 async function inspect(game:string,point:string,input:Record<string,unknown>){
   const scope=input.scope===undefined?'game':name(input.scope)
   const target=input.target===undefined?'':name(input.target)
   const row=await one('SELECT digest,payload,preview FROM checkpoints WHERE game_id=? AND id=?',game,point)
   if(!row)return fail(404)
   const bytes=row.payload as Uint8Array
   if(digest(bytes)!==row.digest)return fail(409)
   const original:Snapshot=JSON.parse(gunzipSync(bytes).toString())
   if(original.format!==1||original.game!==game)return fail(409)
   const current=await capture(db,game,Date.now())
   const saved=selectState(current,original,scope,target,fail)
   const unavailable=[]
   for(const a of saved.rows.game_assets){
     const ref=await one(`SELECT hash FROM asset_versions v JOIN assets a ON a.id=v.asset
       WHERE v.asset=? AND v.revision=? AND a.trashed IS NULL`,a.asset,a.revision)
     const path=ref&&ctx.assetDir?filePath(ctx.assetDir,String(ref.hash)):null
     if(!path||!lstatSync(path,{throwIfNoEntry:false})?.isFile()||digest(readFileSync(path))!==ref?.hash)unavailable.push(a.asset)
   }
   const changed=tables.filter(t=>JSON.stringify(current.rows[t])!==JSON.stringify(saved.rows[t]))
   const stable=structuredClone(current)
   for(const r of stable.rows.sessions)if(r.status==='paused')r.elapsed=0
   const live=await one("SELECT id,running_since FROM sessions WHERE game_id=? AND status='active'",game)
   const token=createHash('sha256').update(String(row.digest)).update(JSON.stringify([stable,live,scope,target])).digest('hex')
   return {saved,report:{token,scope,target,changed,unavailable,preview:scope==='game'?JSON.parse(String(row.preview)):await describe(db,saved,null),current:await describe(db,current,null)}}
 }
 api.get(base+'/:point',async req=>{
   const {game}=await member(req,true)
   return (await inspect(game,(req.params as {point:string}).point,req.query as Record<string,unknown>)).report
 })
 api.post(base+'/:point/branch',async req=>atomic(db,async()=>{
   const {game,id}=await member(req,true),b=body(req),point=(req.params as {point:string}).point
   const {saved,report}=await inspect(game,point,b)
   if(report.unavailable.length||b.token!==report.token)return fail(409)
   const title=name(b.title)
   await ctx.beforeRestore?.()
   const safety=await save(db,game,id,'safety','Prije povrata','',Date.now())
   return {...await branch(saved,id,title,point),safety:safety.id}
 }))
 const drafts='/games/:game/drafts'
 api.get(drafts,async req=>{
   const {game,id}=await member(req)
   return db.prepare(`SELECT document,max(version) AS version,created FROM draft_versions
     WHERE game_id=? AND owner=? GROUP BY document ORDER BY created DESC`).all(game,id)
 })
 api.get(drafts+'/:document',async req=>{
   const {game,id}=await member(req),doc=name((req.params as {document:string}).document)
   return db.prepare(`SELECT version,content,created,restored_from FROM draft_versions
     WHERE game_id=? AND owner=? AND document=? ORDER BY version DESC`).all(game,id,doc)
 })
 api.put(drafts+'/:document',async req=>atomic(db,async()=>{
   const {game,id}=await member(req),doc=name((req.params as {document:string}).document),b=body(req)
   const version=Number((await one('SELECT max(version) AS v FROM draft_versions WHERE game_id=? AND owner=? AND document=?',game,id,doc))?.v??0)
   if(b.version!==version)return fail(409)
   let content=b.content,source:number|null=null
   if(b.restore!==undefined){
     if(typeof b.restore!=='number'||!Number.isSafeInteger(b.restore)||content!==undefined)return fail(400)
     source=b.restore
     content=(await one('SELECT content FROM draft_versions WHERE game_id=? AND owner=? AND document=? AND version=?',game,id,doc,source))?.content
     if(content===undefined)return fail(404)
   }
   if(typeof content!=='string'||content.length>64000)return fail(400)
   const created=Date.now()
   await run('INSERT INTO draft_versions VALUES(?,?,?,?,?,?,?)',game,id,doc,version+1,content,created,source)
   return {version:version+1,created}
 }))
 return {save:(game:string,id:string,session:string,kind:'before'|'after',now:number)=>
   save(db,game,id,kind,kind==='before'?'Prije sesije':'Nakon sesije','',now,session)}
}
