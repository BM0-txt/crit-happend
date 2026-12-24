import {journalRoutes} from '../journal/routes.mjs'
import {checkedLayout} from '../../../../packages/dm-layout.mjs'
import {mapRoutes} from '../maps/routes.mjs'
import {assetRoutes} from '../assets/routes.ts'
import {diskFiles,type Files} from '../assets/store.ts'
import {combatRoutes} from '../combat/routes.ts'
import {inventoryRoutes} from '../inventory/routes.ts'
import {storyRoutes} from '../story/routes.ts'
import {characterRoutes} from '../characters/routes.ts'
import {gameRoutes} from '../campaign/games.ts'
import type {FastifyInstance, FastifyRequest} from 'fastify'
import type {DatabaseSync} from 'node:sqlite'
import {asDb,atomic,type Db} from '../storage/db.ts'
import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto'

const digest=(token:string)=>createHash('sha256').update(token).digest('hex')
const derive=(password:string,salt:Uint8Array)=>new Promise<Buffer>((resolve,reject)=>{
  scrypt(password,salt,64,{N:131072,r:8,p:1,maxmem:160*1024*1024},
    (error,result)=>error?reject(error):resolve(result))
})
function fail(statusCode:number):never{throw Object.assign(Error('request rejected'),{statusCode})}
function body(req:FastifyRequest){
  if(!req.body || typeof req.body!=='object'||Array.isArray(req.body))fail(400)
  return req.body as Record<string,unknown>
}
function name(value:unknown){
  if(typeof value!=='string'||!value.trim()||value.length>60||/[\x00-\x1f]/.test(value))fail(400)
  return value.trim().normalize('NFC')
}
function language(value:unknown){
  if(value!=='hr'&&value!=='en')fail(400)
  return value
}
// Public addresses the hosted app answers on, e.g. https://example.org. Without
// it the server keeps the local rule: 127.0.0.1 or the rehearsal Wi-Fi address.
// `closed` limits registration to people holding an invite or the setup key.
export type Site={origins:string[],closed?:boolean}

export function registerAccounts(app:FastifyInstance,source:Db|DatabaseSync,setupKey?:string,assets?:string|Files,beforeRestore?:()=>void|Promise<void>,trialHost?:string,site?:Site){
  const db=asDb(source)
  const files=typeof assets==='string'?diskFiles(assets):assets
  const hosts=new Map(site?.origins.map(origin=>[new URL(origin).host,origin]))
  const local=(host:string)=>/^127\.0\.0\.1(:\d+)?$/.test(host)||!!trialHost&&host.split(':')[0]===trialHost
  function origin(req:FastifyRequest){
    const host=req.headers.host??''
    return site?hosts.get(host)??site.origins[0]:'http://'+host
  }
  const read=(sql:string,...args:string[])=>db.prepare(sql).get(...args)
  async function audit(actor:string,subject:string,action:string,changes:unknown={},game:string|null=null){
    await db.prepare('INSERT INTO account_history(actor,subject,action,changes,game_id) VALUES(?,?,?,?,?)')
      .run(actor,subject,action,JSON.stringify(changes),game)
  }
  async function issue(id:string){
    const token=randomBytes(32).toString('hex')
    const expires=Date.now()+12*3600_000
    await db.prepare('DELETE FROM auth_sessions WHERE expires<=?').run(Date.now())
    await db.prepare('INSERT INTO auth_sessions VALUES(?,?,?)').run(digest(token),id,expires)
    return {id,token,expires}
  }
  async function current(req:FastifyRequest){
    const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
    if(!token)fail(401)
    const hash=digest(token)
    const row=await db.prepare('SELECT identity_id FROM auth_sessions WHERE digest=? AND expires>?').get(hash,Date.now())
    if(!row)fail(401)
    return {id:String(row.identity_id),hash}
  }
  function account(id:string){
    return read(`SELECT a.username,a.display_name AS displayName,a.language FROM identities i
      JOIN accounts a ON a.id=i.account_id WHERE i.id=?`,id)
  }
  async function member(req:FastifyRequest,dmOnly=false){
    const {id}=await current(req)
    const {game}=req.params as {game:string}
    const m=await read('SELECT role,read_all,edit_all FROM memberships WHERE game_id=? AND identity_id=?',game,id)
    if(!m||(dmOnly&&m.role!=='dm'))fail(403)
    if(req.method!=='GET' && req.routeOptions.url!=='/api/games/:game' &&
      await read('SELECT 1 FROM games WHERE id=? AND archived',game))fail(409)
    return {id,game,...m,role:String(m.role),readAll:!!m.read_all,editAll:!!m.edit_all}
  }

  app.register(async api=>{
    api.addHook('onRequest',async(req,reply)=>{
      reply.header('Cache-Control','no-store')
      const host=req.headers.host??''
      if(req.headers.origin && req.headers.origin!==origin(req))fail(403)
      if(site?!hosts.has(host):!local(host))fail(403)
    })
    api.setErrorHandler((err,req,reply)=>{
      const status=(err as {statusCode?:number}).statusCode??500
      reply.code(status).send({status})
    })
    // What the client cannot know by itself about the server it talks to.
    api.get('/config',async()=>({hosted:!!site,registration:site?.closed?'invite':'open',pdf:!site,upload:files?.grant?'direct':'json'}))
    const layoutPath='/games/:game/dm-layout'
    api.get(layoutPath,async req=>{
      const {id,game}=await member(req,true)
      const row=await read('SELECT revision,config FROM dm_layouts WHERE game_id=? AND actor=?',game,id)
      return row?{revision:row.revision,config:JSON.parse(String(row.config))}:{revision:0,config:null}
    })
    api.put(layoutPath,{bodyLimit:262144},async req=>atomic(db,async()=>{
      const {id,game}=await member(req,true),{revision,config}=body(req)
      try{checkedLayout(config)}catch{fail(400)}
      const old=await read('SELECT revision FROM dm_layouts WHERE game_id=? AND actor=?',game,id)
      if(revision!==(old?.revision??0))fail(409)
      const next=Number(revision)+1
      await db.prepare('INSERT INTO dm_layouts VALUES(?,?,?,?) ON CONFLICT(game_id,actor) DO UPDATE SET revision=excluded.revision,config=excluded.config')
        .run(game,id,next,JSON.stringify(config))
      return {revision:next}
    }))
    const readable=files?assetRoutes(api,db,files,{member,atomic,body,audit}):undefined
    gameRoutes(api,db,{current,member,audit,body,name,atomic,fail,files,beforeRestore,origin})
    let busy=0
    // Counted in the database so every server instance shares the limit: per address and per account, each minute.
    async function attempt(key:string,limit:number){
      const now=Date.now()
      const row=await db.prepare(`INSERT INTO login_attempts(key,started,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET
        count=CASE WHEN ?-started>=60000 THEN 1 ELSE count+1 END,
        started=CASE WHEN ?-started>=60000 THEN ? ELSE started END RETURNING count`).get(key,now,now,now,now)
      return Number(row?.count)>limit
    }
    const same=(a:string,b:string)=>timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest())
    // On a closed site a new account needs a usable invite code or the setup key.
    async function admitted(b:Record<string,unknown>){
      if(typeof b.key==='string'&&setupKey&&setupKey.length>=24&&same(b.key,setupKey))return true
      return typeof b.invite==='string'&&b.invite.length<=64&&!!await db.prepare(
        'SELECT 1 FROM invites WHERE digest=? AND NOT revoked AND expires>? AND uses<max_uses').get(digest(b.invite),Date.now())
    }
    for(const mode of ['register','login']){
      api.post('/'+mode,{bodyLimit:4096},async req=>{
        const b=body(req),username=name(b.username),key=username.toLowerCase()
        if(!/^[\p{L}\p{N}_.-]{2,40}$/u.test(username)||typeof b.password!=='string'||
            b.password.length<12||b.password.length>256)fail(400)
        const crowded=await attempt('address:'+req.ip,30),hammered=await attempt('account:'+key,10)
        if(crowded||hammered||busy>=2)fail(429)
        if(mode==='register'&&site?.closed&&!await admitted(b))fail(403)
        const user=await read('SELECT * FROM accounts WHERE login_key=?',key)
        const salt=user?user.salt as Uint8Array:randomBytes(16)
        busy++
        let hash:Buffer
        try{hash=await derive(b.password,salt)}finally{busy--}
        return atomic(db,async()=>{
          if(mode==='register'){
            if(await read('SELECT id FROM accounts WHERE login_key=?',key))fail(409)
            const id=randomUUID()
            await db.prepare('INSERT INTO accounts(id,username,login_key,salt,password_hash,display_name,language) VALUES(?,?,?,?,?,?,?)')
              .run(id,username,key,salt,hash,username,language(b.language??'hr'))
            await db.prepare('INSERT INTO identities VALUES(?,?)').run(id,id)
            await audit(id,id,'register')
            return issue(id)
          }
          if(!user||!timingSafeEqual(hash,user.password_hash as Uint8Array))fail(401)
          const id=String(user.id)
          await audit(id,id,'login')
          return issue(id)
        })
      })
    }
    api.post('/logout',async req=>{
      const {id,hash}=await current(req)
      return atomic(db,async()=>{
        await db.prepare('DELETE FROM auth_sessions WHERE digest=?').run(hash)
        await audit(id,id,'logout')
        return {ok:true}
      })
    })
    api.get('/me',async req=>{
      const {id}=await current(req)
      return {id,profile:await account(id)??null,games:await db.prepare('SELECT game_id,role,read_all,edit_all FROM memberships WHERE identity_id=?').all(id)}
    })
    api.patch('/me',async req=>{
      const {id}=await current(req),b=body(req),before=await account(id)
      if(!before)fail(403)
      if(!Object.keys(b).length||Object.keys(b).some(k=>!['displayName','language'].includes(k)))fail(400)
      return atomic(db,async()=>{
        await db.prepare('UPDATE accounts SET display_name=?,language=? WHERE id=?')
          .run(name(b.displayName??before.displayName),language(b.language??before.language),id)
        const after=await account(id)
        await audit(id,id,'profile',{before,after})
        return after
      })
    })
    api.post('/setup',async req=>{
      const {id}=await current(req)
      if(!setupKey||setupKey.length<24||!await account(id)||body(req).key!==setupKey)fail(403)
      if(await read("SELECT 1 FROM memberships WHERE game_id='preview' AND role='dm'"))fail(409)
      return atomic(db,async()=>{
        await db.prepare("INSERT INTO memberships(game_id,identity_id,role) VALUES('preview',?,'dm')").run(id)
        await audit(id,id,'setup',{},'preview')
        return {ok:true}
      })
    })
    api.post('/games/:game/guests',async req=>{
      const {id,game}=await member(req,true)
      return atomic(db,async()=>{
        if(await read('SELECT 1 FROM game_settings WHERE game_id=? AND locked',game))fail(403)
        const guest=randomUUID()
        await db.prepare('INSERT INTO identities VALUES(?,NULL)').run(guest)
        await db.prepare("INSERT INTO memberships(game_id,identity_id,role) VALUES(?,?,'guest')").run(game,guest)
        await audit(id,guest,'guest',{},game)
        return issue(guest)
      })
    })
    api.put('/games/:game/members/:target',async req=>{
      const {id,game}=await member(req,true),b=body(req)
      const {target}=req.params as {target:string}
      if(id===target||!await account(target)||!['player','co-dm'].includes(String(b.role))||typeof b.role!=='string')fail(400)
      if(await read('SELECT 1 FROM bans WHERE game_id=? AND identity_id=?',game,target))fail(403)
      const before=await read('SELECT role,read_all,edit_all FROM memberships WHERE game_id=? AND identity_id=?',game,target)
      if(!before&&await read('SELECT 1 FROM game_settings WHERE game_id=? AND locked',game))fail(403)
      const role=b.role,view=Number(b.readAll===true),edit=Number(b.editAll===true)
      if(edit>view||(role==='player'&&view))fail(400)
      return atomic(db,async()=>{
        await db.prepare(`INSERT INTO memberships VALUES(?,?,?,?,?) ON CONFLICT(game_id,identity_id)
          DO UPDATE SET role=excluded.role,read_all=excluded.read_all,edit_all=excluded.edit_all`)
          .run(game,target,role,view,edit)
        await audit(id,target,'membership',{before,role,view,edit},game)
        return {ok:true}
      })
    })
    api.put('/games/:game/characters/:character/owner',async req=>{
      const {id,game}=await member(req,true),{target}=body(req)
      const {character}=req.params as {character:string}
      if(typeof target!=='string'||!await read('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,target))fail(400)
      if(!await read('SELECT 1 FROM game_characters WHERE game_id=? AND template_id=?',game,character))fail(404)
      return atomic(db,async()=>{
        const before=await read('SELECT identity_id FROM character_owners WHERE game_id=? AND template_id=?',game,character)
        await db.prepare('INSERT INTO character_owners VALUES(?,?,?) ON CONFLICT(game_id,template_id) DO UPDATE SET identity_id=excluded.identity_id').run(game,character,target)
        await audit(id,target,'owner',{before,character},game)
        return {ok:true}
      })
    })
    let project:ReturnType<typeof mapRoutes>
    const {syncItems,syncCombat,fireMap,load,settleQuest,publishedMap}=storyRoutes(api,db,{member,atomic,body,fail,project:(req,id)=>project(req,id)})
    inventoryRoutes(api,db,{member,atomic,body,syncItems})
    const combatSheet=characterRoutes(api,db,{member,audit,atomic,body,fail})
    const combatContext=combatRoutes(api,db,{member,atomic,body,syncCombat,combatSheet,syncItems})
    journalRoutes(api,db,{member,atomic,body,fail,readable,load,settleQuest,files})
    project=mapRoutes(api,db,{member,atomic,body,combatContext,fireMap,files,publishedMap})
  },{prefix:'/api'})
  if(trialHost)return async(id:string,token:string)=>{
    const active=await read('SELECT 1 FROM auth_sessions WHERE digest=? AND identity_id=? AND expires>?',digest(token),id,Date.now())
    return active?token:(await issue(id)).token
  }
}
