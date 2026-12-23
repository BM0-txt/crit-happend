import {load,effective} from '../inventory/model.ts'
import type {FastifyInstance,FastifyRequest} from 'fastify'
import type {SQLInputValue} from 'node:sqlite'
import type {Db} from '../storage/db.ts'
import {randomUUID} from 'node:crypto'
import {object,project,validate,visibility,type Sheet} from './sheet.ts'

type Member={id:string,game:string,role:string,readAll:boolean,editAll:boolean}
interface Context {
  member:(r:FastifyRequest,dm?:boolean)=>Promise<Member>
  audit:(actor:string,subject:string,action:string,changes:unknown,game:string)=>Promise<void>
  body:(r:FastifyRequest)=>Sheet
  fail:(status:number)=>never
  atomic:<T>(db:Db,fn:()=>T|Promise<T>)=>Promise<T>
}
type Actor={id:string,game_id:string,kind:string,parent_character:string|null,sheet:string,version:number}
const params=(req:FastifyRequest)=>req.params as Record<string,string>
const base='/games/:game/characters'
const path=base+'/:character'
const privileged=new Set(['visibility','life','dmNotes','relationships','side','rules','roundsRemaining'])

export function characterRoutes(api:FastifyInstance,db:Db,ctx:Context){
  const {member,audit,atomic,body}=ctx
  function fail(code:number):never{return ctx.fail(code)}
  const one=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).get(...args)
  const run=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).run(...args)
  async function find(game:string,id:string){
    const row=await one('SELECT * FROM sheets WHERE game_id=? AND id=?',game,id)
    if(!row)fail(404)
    return row as unknown as Actor
  }
  async function access(m:Member,row:Actor){
    const parent=row.parent_character
    const owner=parent&&await one('SELECT identity_id FROM character_owners WHERE game_id=? AND template_id=?',m.game,parent)
    const delegated=parent?await one('SELECT controller FROM delegation WHERE game_id=? AND character=?',m.game,parent):undefined
    const owns=!!owner&&owner.identity_id===m.id
    const controls=delegated?delegated.controller===m.id:owns
    const dm=m.role==='dm'
    return {dm,assigned:owns||controls,read:dm||m.readAll||owns||controls,write:dm||m.editAll||controls}
  }
  async function check(game:string,sheet:Sheet,character?:string){
    const limit=character?effective((await load(db,game)).s,character,sheet).maxHp:undefined
    validate(sheet,fail,typeof limit==='number'?limit:undefined)
    if(object(sheet.relationships)){
      for(const id of Object.keys(sheet.relationships))
        if(!await one('SELECT 1 FROM sheets WHERE game_id=? AND id=?',game,id))fail(400)
    }
  }
  async function snapshot(game:string,id:string,version:number,actor:string,sheet:string){
    await run('INSERT INTO sheet_history(game_id,character,version,actor,sheet) VALUES(?,?,?,?,?)',game,id,version,actor,sheet)
  }
  async function save(m:Member,row:Actor,next:Sheet,request?:string){
    const json=JSON.stringify(next),version=row.version+1
    const sql=row.kind==='pc'?
      'UPDATE game_characters SET sheet=?,version=? WHERE game_id=? AND template_id=? AND version=?':
      'UPDATE cast_members SET sheet=?,version=? WHERE game_id=? AND id=? AND version=?'
    if(!(await run(sql,json,version,m.game,row.id,row.version)).changes)fail(409)
    await snapshot(m.game,row.id,version,m.id,json)
    await run("UPDATE sheet_requests SET status='stale' WHERE game_id=? AND character=? AND status='pending'",m.game,row.id)
    await audit(m.id,m.id,'sheet.update',{character:row.id,version,request},m.game)
    return {version}
  }
  async function visible(m:Member,row:Actor){
    const {dm,read}=await access(m,row)
    const sheet=project(JSON.parse(row.sheet),dm,read)
    if(!read&&!Object.keys(sheet).length)return null
    const equipment=read?effective((await load(db,m.game)).s,row.id,sheet):{}
    return {id:row.id,kind:row.kind,version:row.version,sheet,effective:equipment}
  }
  const choices=base+'/choices'
  const free=async(game:string)=>(await db.prepare("SELECT * FROM sheets WHERE game_id=? AND kind='pc' AND NOT EXISTS(SELECT 1 FROM character_owners o WHERE o.game_id=sheets.game_id AND o.template_id=sheets.id) ORDER BY id").all(game))
    .filter(r=>!['dead','archived'].includes(JSON.parse(String(r.sheet)).life))
  api.get(choices,async req=>{
    const {game,id}=await member(req)
    const pending=await one('SELECT request,character FROM character_choices WHERE game_id=? AND applicant=?',game,id)
    return {pending,list:(await free(game)).map(r=>({id:r.id,sheet:project(JSON.parse(String(r.sheet)),false,false)}))}
  })
  api.post(choices,async req=>atomic(db,async()=>{
    const {game,id}=await member(req),b=body(req)
    if(typeof b.cancel==='string'){
      if(!(await run('DELETE FROM character_choices WHERE game_id=? AND applicant=? AND request=?',game,id,b.cancel)).changes)fail(409)
    }else if(typeof b.request==='string'){
      await member(req,true)
      const r=await one('SELECT * FROM character_choices WHERE game_id=? AND request=?',game,b.request)
      if(!r||typeof b.approve!=='boolean')fail(409)
      if(b.approve){
        if(!(await free(game)).some(c=>c.id===r.character))fail(409)
        await run('INSERT INTO character_owners VALUES(?,?,?)',game,r.character,r.applicant)
        await audit(id,String(r.applicant),'owner',{character:r.character},game)
      }else await run('DELETE FROM character_choices WHERE game_id=? AND request=?',game,b.request)
    }else{
      if(typeof b.character!=='string'||!(await free(game)).some(c=>c.id===b.character)||await one('SELECT 1 FROM character_owners WHERE game_id=? AND identity_id=?',game,id))fail(409)
      await run('INSERT OR REPLACE INTO character_choices VALUES(?,?,?,?)',game,id,b.character,randomUUID())
    }
    return {ok:true}
  }))
  api.get('/games/:game/my-sheets',async req=>{
    const m=await member(req)
    const rows=await db.prepare("SELECT * FROM sheets WHERE game_id=? AND kind='pc' ORDER BY id").all(m.game) as unknown as Actor[]
    // Two passes keep the original order of queries: every row is filtered before the first one is built.
    const assigned:Actor[]=[]
    for(const row of rows)if((await access(m,row)).assigned)assigned.push(row)
    const list=[]
    for(const row of assigned){
      const sheet=JSON.parse(row.sheet)
      const allowed=(await access(m,row)).write && (m.role==='dm'||!['dead','archived'].includes(sheet.life))
      const editable=allowed?['hp','maxHp','tempHp','ac','speed','initiative','stats'].filter(k=>m.role==='dm'||visibility(sheet,k)!=='dm'):[]
      const lastRequest=(await one('SELECT status FROM sheet_requests WHERE game_id=? AND character=? AND applicant=? ORDER BY rowid DESC LIMIT 1',m.game,row.id,m.id))?.status
      list.push({...(await visible(m,row)),editable,canRename:allowed&&(m.role==='dm'||visibility(sheet,'nickname')!=='dm'),direct:m.role==='dm'||m.editAll,lastRequest})
    }
    return list
  })
  api.get(base,async req=>{
    const m=await member(req)
    const rows=await db.prepare('SELECT * FROM sheets WHERE game_id=? ORDER BY id').all(m.game)
    const list=[]
    for(const row of rows){
      const shown=await visible(m,row as unknown as Actor)
      if(shown)list.push(shown)
    }
    return list
  })
  api.get(path,async req=>{
    const m=await member(req),row=await find(m.game,params(req).character)
    return (await visible(m,row))??fail(403)
  })
  api.post(base,async req=>atomic(db,async()=>{
    const m=await member(req,true),b=body(req),id=randomUUID()
    const source=typeof b.source==='string'?await find(m.game,b.source):null
    const kind=b.kind??source?.kind,parent=b.parent??null
    if(typeof kind!=='string'||!['npc','enemy','companion','pet','summon','ghost'].includes(kind))fail(400)
    if(source?.kind==='pc'&&(!['dead','archived'].includes(JSON.parse(source.sheet).life)||!['npc','enemy','ghost'].includes(kind)))fail(409)
    if(parent!==null&&(typeof parent!=='string'||!['companion','pet','summon'].includes(kind)||(await find(m.game,parent)).kind!=='pc'))fail(400)
    if(b.sheet!==undefined&&!object(b.sheet))fail(400)
    const original=source?JSON.parse(source.sheet):{}
    // A copy must not inherit the source's reveal settings.
    delete original.visibility
    if(source?.kind==='pc')original.life='alive'
    const sheet={...original,...(b.sheet??{})}
    await check(m.game,sheet)
    if(!sheet.name?.trim()&&!sheet.nickname?.trim())fail(400)
    const json=JSON.stringify(sheet)
    await run('INSERT INTO cast_members(game_id,id,kind,parent_character,source_id,sheet) VALUES(?,?,?,?,?,?)',
      m.game,id,kind,parent,source?.id??null,json)
    await snapshot(m.game,id,0,m.id,json)
    await audit(m.id,m.id,'cast.create',{id,kind,parent,source:source?.id},m.game)
    return {id,version:0}
  }))
  api.patch(path,async req=>atomic(db,async()=>{
    const m=await member(req),row=await find(m.game,params(req).character),b=body(req)
    const {write,dm}=await access(m,row)
    if(!write)fail(403)
    if(row.version!==b.version)fail(409)
    const {version,...changes}=b
    const keys=Object.keys(changes),before=JSON.parse(row.sheet)
    if(!keys.length)fail(400)
    if(!dm&&(before.life==='archived'||before.life==='dead'||
      keys.some(k=>privileged.has(k)||visibility(before,k)==='dm')))fail(403)
    if(changes.visibility!==undefined&&!object(changes.visibility))fail(400)
    if(object(changes.visibility))changes.visibility={...before.visibility,...changes.visibility}
    const next={...before,...changes}
    await check(m.game,next,row.id)
    if(!dm&&!m.editAll&&keys.some(k=>k!=='nickname')){
      const request=randomUUID()
      await run('INSERT INTO sheet_requests(id,game_id,character,applicant,base_version,changes) VALUES(?,?,?,?,?,?)',
        request,m.game,row.id,m.id,row.version,JSON.stringify(changes))
      await audit(m.id,m.id,'sheet.request',{character:row.id,request},m.game)
      return {request,status:'pending',version:row.version}
    }
    return await save(m,row,next)
  }))

  api.get(path+'/history',async req=>{
    const m=await member(req),row=await find(m.game,params(req).character)
    const {dm,read}=await access(m,row)
    if(!read)fail(403)
    const latest=JSON.parse(row.sheet)
    return (await db.prepare('SELECT * FROM sheet_history WHERE game_id=? AND character=? ORDER BY version DESC').all(m.game,row.id))
      .map(h=>{
        const old=project(JSON.parse(String(h.sheet)),dm,true)
        // Historical views must also respect today's restrictions.
        if(!dm)for(const k of Object.keys(old))if(visibility(latest,k)==='dm')delete old[k]
        return {version:h.version,created:h.created,sheet:old,actor:dm?h.actor:undefined}
      })
  })
  api.get('/games/:game/sheet-requests',async req=>{
    const m=await member(req)
    const rows=await db.prepare(`SELECT * FROM sheet_requests WHERE game_id=? AND (applicant=? OR ?='dm')
      ORDER BY rowid DESC`).all(m.game,m.id,m.role)
    return rows.map(({changes,...row})=>({...row,changes:JSON.parse(String(changes))}))
  })
  api.post('/games/:game/sheet-requests/:request',async req=>atomic(db,async()=>{
    const m=await member(req,true),{request}=params(req),{approve}=body(req)
    if(typeof approve!=='boolean')fail(400)
    const r=await one("SELECT * FROM sheet_requests WHERE game_id=? AND id=? AND status='pending'",m.game,request)
    if(!r)fail(409)
    const row=await find(m.game,String(r.character)),applicant=String(r.applicant)
    const status=approve?'approved':'rejected'
    await run('UPDATE sheet_requests SET status=? WHERE id=?',status,request)
    if(approve){
      const author={id:applicant,game:m.game,role:'player',readAll:false,editAll:false}
      if(row.version!==r.base_version||!(await access(author,row)).write)fail(409)
      const next={...JSON.parse(row.sheet),...JSON.parse(String(r.changes))}
      await check(m.game,next,row.id)
      await save(m,row,next,request)
    }
    await audit(m.id,applicant,'sheet.'+status,{request},m.game)
    return {status}
  }))
  return async function combatSheet(game:string,id:string,character:string,patch:Sheet){
    const row=await find(game,character),next={...JSON.parse(row.sheet),...patch}
    await check(game,next,character)
    return await save({game,id,role:'dm',readAll:true,editAll:true},row,next)
  }
}
