// Entry of the hosted server: the same API and live channel as the local launcher,
// over a remote database and object storage. It never listens; the platform
// serves the exported HTTP server.
import {createClient} from '@libsql/client/web'
import {waitUntil} from '@vercel/functions'
import {buildApp,createApp} from './src/app.ts'
import {blobFiles} from './src/assets/blob.ts'
import {saveDue} from './src/storage/checkpoints.ts'
import {purgeExpired} from './src/storage/recovery.ts'
import {remoteVersion} from './src/storage/remote-schema.ts'
import {schemaVersion} from './src/storage/schema.ts'
import {remoteDb} from './src/storage/turso.ts'

const env=process.env
if(!env.TURSO_DATABASE_URL)throw Error('TURSO_DATABASE_URL is not set')
// Addresses this deployment answers on: production first, since invite links
// fall back to the first one, then the branch and deployment previews.
const hosts=[env.VERCEL_PROJECT_PRODUCTION_URL,env.VERCEL_BRANCH_URL,env.VERCEL_URL,...(env.DND_ORIGINS??'').split(',')]
const origins=[...new Set(hosts.map(host=>host?.trim()??'').filter(Boolean).map(host=>/^https?:\/\//.test(host)?host:'https://'+host))]

const client=createClient({url:env.TURSO_DATABASE_URL,authToken:env.TURSO_AUTH_TOKEN})
const db=remoteDb(client)
const app=createApp({trustProxy:true})
const report=(error:unknown)=>console.error(error)

// Migrations run in the build. A function that finds another schema answers 503
// instead of reading or writing tables it does not understand.
let schema:Promise<void>|undefined
const checked=()=>schema??=remoteVersion(client).then(version=>{
  if(version!==schemaVersion)throw Error('Database schema is '+version+', this build needs '+schemaVersion)
})
app.addHook('onRequest',async(req,reply)=>{
  try{await checked()}
  catch(error){
    schema=undefined
    report(error)
    return reply.code(503).header('Cache-Control','no-store').send({status:503,error:'schema'})
  }
})

// No process runs between requests, so upkeep rides on requests that change
// something: automatic checkpoints at most once a minute, expired bins a few times a day.
let saved=0,purged=0
app.addHook('onResponse',async(req,reply)=>{
  if(req.method==='GET'||reply.statusCode>=300)return
  const now=Date.now()
  if(now-saved>=60_000){saved=now;waitUntil(saveDue(db).catch(report))}
  if(now-purged>=6*3600_000){purged=now;waitUntil(purgeExpired(db).then(()=>{},report))}
})

const shared=buildApp(app,{db,setupKey:env.DND_SETUP_KEY,assets:blobFiles(),site:{origins,closed:true}})
app.server.on('upgrade',(req,socket,head)=>{if(!shared.upgrade(req,socket,head))socket.destroy()})
await app.ready()
export default app.server
