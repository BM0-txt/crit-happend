// Throwaway feasibility check for hosting the real server on Vercel.
// Every check reports what it saw instead of failing the request.
import {randomUUID} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createServer} from 'node:http'

// Every dependency is loaded on its own, so one that cannot load on the
// platform is reported by /api/ping instead of crashing the whole function.
const loaded:Record<string,string>={}
async function load<T>(name:string,importer:()=>Promise<T>):Promise<T|null>{
  try{const module=await importer();loaded[name]='ok';return module}
  catch(error:any){loaded[name]=(String(error?.code??'')+' '+String(error?.message??error)).slice(0,500);return null}
}
const fastifyModule:any=await load('fastify',()=>import('fastify'))
const wsModule:any=await load('ws',()=>import('ws'))
const libsqlNative:any=await load('@libsql/client',()=>import('@libsql/client'))
const libsqlWeb:any=await load('@libsql/client/web',()=>import('@libsql/client/web'))
const blob:any=await load('@vercel/blob',()=>import('@vercel/blob'))
const blobClient:any=await load('@vercel/blob/client',()=>import('@vercel/blob/client'))
const functions:any=await load('@vercel/functions',()=>import('@vercel/functions'))
const helper:any=await load('helper.mjs importing lib.ts',()=>import('../server/helper.mjs'))
const createClient=(process.env.TURSO_DATABASE_URL?.startsWith('file:')?libsqlNative:libsqlWeb??libsqlNative)?.createClient
// Same picture of the request as server/lib.ts gives, for when that module cannot be loaded.
const describe=helper?.describe??((req:any)=>{
  const headers:Record<string,string>={}
  for(const name of ['host','origin','upgrade','x-forwarded-host','x-forwarded-proto','x-matched-path','x-vercel-id','x-vercel-deployment-url','x-invoke-path','x-original-url','x-vercel-original-url'])
    if(req.headers[name]!==undefined)headers[name]=String(req.headers[name])
  return {url:String(req.url).replace(/([?&]key=)[^&]*/g,'$1…'),headers,cwd:process.cwd(),dirname:import.meta.dirname,note:'helper not loaded'}
})
type Client=any
let fatal=''

const instance=randomUUID().slice(0,8)
const started=Date.now()
const key=process.env.SPIKE_KEY??''
let app:any=null
try{
app=fastifyModule.default({bodyLimit:1024*1024})

type Step={name:string,ok:boolean,ms:number,result?:unknown,error?:string}
async function steps(list:[string,()=>unknown][]){
  const out:Step[]=[]
  for(const [name,fn] of list){
    const at=performance.now()
    try{out.push({name,ok:true,ms:Math.round(performance.now()-at),result:plain(await fn())})}
    catch(error:any){out.push({name,ok:false,ms:Math.round(performance.now()-at),error:String(error?.code??'')+' '+String(error?.message??error)})}
    out.at(-1)!.ms=Math.round(performance.now()-at)
  }
  return out
}
const plain=(value:unknown):unknown=>JSON.parse(JSON.stringify(value??null,(_,v)=>
  typeof v==='bigint'?Number(v):v instanceof ArrayBuffer?{arrayBuffer:v.byteLength}:ArrayBuffer.isView(v)?{view:v.constructor.name,bytes:v.byteLength}:v))

let client:Client|undefined
const db=()=>client??=createClient({url:process.env.TURSO_DATABASE_URL!,authToken:process.env.TURSO_AUTH_TOKEN})
const rows=async(sql:string,args:any[]=[])=>(await db().execute({sql,args})).rows

// The path may arrive as the original URL or as the rewrite target.
function route(req:any){
  const url=new URL(req.url,'http://x')
  const path=url.searchParams.get('__path')
  return path!==null?'/'+path:url.pathname.replace(/^\/api/,'')
}
app.addHook('onRequest',async(req:any,reply:any)=>{
  reply.header('Cache-Control','no-store')
  const url=new URL(req.url,'http://x')
  if(route(req)==='/blob/upload')return
  const sent=url.searchParams.get('key')??''
  if(key.length>=16&&sent===key)return
  const reason=!key?'Na poslužitelju nema varijable SPIKE_KEY za ovo okruženje (Preview). Dodaj je i pokreni Redeploy.'
    :key.length<16?'SPIKE_KEY na poslužitelju je kraći od 16 znakova. Upiši dulju vrijednost i pokreni Redeploy.'
    :!sent?'Polje za ključ na stranici je prazno. Upiši vrijednost varijable SPIKE_KEY.'
    :'Upisani ključ nije jednak vrijednosti varijable SPIKE_KEY.'
  // Module load results are not secret and are what the first run needs to show.
  return reply.code(403).send({error:'key',reason,sentLength:sent.length,instance,...(route(req)==='/ping'?{node:process.version,loaded}:{})})
})

const checks:Record<string,(req:any)=>unknown>={
  '/ping':req=>({instance,uptime:Date.now()-started,node:process.version,region:process.env.VERCEL_REGION,
    env:process.env.VERCEL_ENV,loaded,database:libsqlWeb?'web':libsqlNative?'native':'none',seen:describe(req.raw),routed:route(req)}),
  '/files':()=>steps([
    ['cwd listing',()=>readdirSync(process.cwd())],
    ['server folder',()=>readdirSync(join(process.cwd(),'server'))],
    ['api folder',()=>readdirSync(join(process.cwd(),'api'))],
    ['campaign file',()=>JSON.parse(readFileSync(join(process.cwd(),'campaigns/sample/seed.json'),'utf8'))],
    ['migrations',()=>readdirSync(join(process.cwd(),'database/migrations'))],
    ['node:sqlite',async()=>Object.keys(await import('node:sqlite'))],
    ['tmp write',async()=>{const fs=await import('node:fs');fs.writeFileSync('/tmp/spike.txt','x');return fs.readFileSync('/tmp/spike.txt','utf8')}]
  ]),
  '/db':()=>steps([
    ['cleanup before',()=>db().executeMultiple('DROP TRIGGER IF EXISTS spike_count;DROP TABLE IF EXISTS spike_child;DROP TABLE IF EXISTS spike_parent;DROP TABLE IF EXISTS spike_log;')],
    ['user_version read',()=>rows('PRAGMA user_version')],
    ['user_version write',()=>db().execute('PRAGMA user_version=7')],
    ['user_version read again',()=>rows('PRAGMA user_version')],
    ['migration script with trigger',()=>db().executeMultiple(readFileSync(join(process.cwd(),'database/migrations/001.sql'),'utf8'))],
    ['table_info',()=>rows('PRAGMA table_info(spike_child)')],
    ['sqlite_master',()=>rows("SELECT type,name FROM sqlite_master WHERE name LIKE 'spike%' ORDER BY name")],
    ['foreign_keys value',()=>rows('PRAGMA foreign_keys')],
    ['insert parent with blob',()=>db().execute({sql:'INSERT INTO spike_parent(id,body) VALUES(?,?)',args:['p',new Uint8Array([1,2,3])]})],
    ['insert child fires trigger',()=>db().execute({sql:'INSERT INTO spike_child(id,parent) VALUES(?,?)',args:['a','p']})],
    ['trigger result and blob type',()=>rows('SELECT n,body,typeof(body) AS kind FROM spike_parent')],
    ['orphan child must fail',async()=>{
      try{await db().execute({sql:'INSERT INTO spike_child(id,parent) VALUES(?,?)',args:['b','missing']});return 'INSERTED: foreign keys are OFF'}
      catch(error:any){return 'rejected: '+error.message}
    }],
    ['glob check must fail',async()=>{
      try{await db().execute({sql:'INSERT INTO spike_child(id,parent) VALUES(?,?)',args:['9','p']});return 'INSERTED'}
      catch(error:any){return 'rejected: '+error.message}
    }],
    ['upsert, json, subsec',()=>rows(`INSERT INTO spike_parent(id,n) VALUES('p',5) ON CONFLICT(id) DO UPDATE SET n=excluded.n
      RETURNING n,json_extract('{"a":{"b":2}}','$.a.b') AS j,unixepoch('subsec') AS t`)],
    ['transaction rollback',async()=>{
      const tx=await db().transaction('write')
      const t=performance.now()
      await tx.execute({sql:'INSERT INTO spike_log(note) VALUES(?)',args:['inside']})
      const inside=(await tx.execute('SELECT count(*) AS c FROM spike_log')).rows[0].c
      const each=Math.round((performance.now()-t)/2)
      await tx.rollback()
      return {inside,after:(await rows('SELECT count(*) AS c FROM spike_log'))[0].c,msPerStatement:each}
    }],
    ['transaction commit with rowid',async()=>{
      const tx=await db().transaction('write')
      const r=await tx.execute({sql:'INSERT INTO spike_log(note) VALUES(?)',args:['kept']})
      await tx.commit()
      return {rowsAffected:r.rowsAffected,lastInsertRowid:r.lastInsertRowid}
    }],
    ['two transactions at once',async()=>{
      const a=await db().transaction('write')
      const t=performance.now()
      let second='started'
      const b=db().transaction('write').then(async tx=>{second='got lock after '+Math.round(performance.now()-t)+' ms';await tx.rollback()},error=>{second='refused: '+error.message})
      await new Promise(done=>setTimeout(done,300))
      await a.commit()
      await b
      return second
    }],
    ['10 sequential reads',async()=>{for(let i=0;i<10;i++)await rows('SELECT 1');return 'see ms'}],
    ['10 reads in one batch',async()=>(await db().batch(Array.from({length:10},()=>'SELECT 1'),'read')).length],
    ['cleanup after',()=>db().executeMultiple('DROP TRIGGER IF EXISTS spike_count;DROP TABLE IF EXISTS spike_child;DROP TABLE IF EXISTS spike_parent;DROP TABLE IF EXISTS spike_log;')]
  ]),
  '/blob':()=>{
    const pathname='spike/hello.txt'
    return steps([
      ['env',()=>({store:!!process.env.BLOB_STORE_ID,token:!!process.env.BLOB_READ_WRITE_TOKEN,oidc:!!process.env.VERCEL_OIDC_TOKEN})],
      ['put',()=>blob.put(pathname,'0123456789',{access:'private',allowOverwrite:true,contentType:'text/plain'})],
      ['head',()=>blob.head(pathname)],
      ['get',async()=>{
        const r=await blob.get(pathname,{access:'private',useCache:false})
        return {status:r?.statusCode,text:r?.stream?await new Response(r.stream).text():null,type:r?.blob.contentType,size:r?.blob.size}
      }],
      ['get with range',async()=>{
        const r=await blob.get(pathname,{access:'private',headers:{range:'bytes=2-4'}} as any)
        return {status:r?.statusCode,text:r?.stream?await new Response(r.stream).text():null,contentRange:r?.headers.get('content-range')}
      }],
      ['signed url',async()=>{
        const token=await blob.issueSignedToken({pathname,operations:['get'],validUntil:Date.now()+600000})
        const {presignedUrl}=await blob.presignUrl(token,{operation:'get',pathname,access:'private',validUntil:Date.now()+300000})
        return {presignedUrl}
      }]
    ])
  },
  // Removes everything the spike left behind: its blobs and its tables.
  '/blob/clean':()=>steps([
    ['delete spike blobs',async()=>{
      const found=(await blob.list({prefix:'spike/'})).blobs.map((entry:any)=>entry.pathname)
      if(found.length)await blob.del(found)
      return found
    }],
    ['blobs left',async()=>(await blob.list({prefix:'spike/'})).blobs.length],
    ['drop spike tables',()=>db().executeMultiple('DROP TRIGGER IF EXISTS spike_count;DROP TABLE IF EXISTS spike_child;DROP TABLE IF EXISTS spike_parent;DROP TABLE IF EXISTS spike_log;DROP TABLE IF EXISTS spike_wait;')],
    ['tables left',()=>rows("SELECT name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'")]
  ]),
  '/wait':()=>{
    functions.waitUntil((async()=>{
      await new Promise(done=>setTimeout(done,3000))
      await db().executeMultiple('CREATE TABLE IF NOT EXISTS spike_wait(at INTEGER);DELETE FROM spike_wait;')
      await db().execute({sql:'INSERT INTO spike_wait VALUES(?)',args:[Date.now()]})
    })())
    return {answered:Date.now(),instance}
  },
  '/wait/result':()=>steps([['row written after response',()=>rows('SELECT at FROM spike_wait')],['drop',()=>db().execute('DROP TABLE IF EXISTS spike_wait')]])
}
app.post('/*',async(req:any,reply:any)=>{
  if(route(req)!=='/blob/upload')return reply.code(404).send({seen:describe(req.raw)})
  try{
    return await blobClient.handleUpload({body:req.body,request:req.raw,
      onBeforeGenerateToken:async(pathname:string,payload:string|null)=>{
        if(!key||payload!==key||!pathname.startsWith('spike/'))throw Error('not allowed')
        return {allowedContentTypes:['image/*','audio/*','text/*','application/octet-stream'],maximumSizeInBytes:60*1024*1024,allowOverwrite:true}
      },
      onUploadCompleted:async(done:any)=>{console.log('upload completed',done.blob.pathname)}
    })
  }catch(error:any){return reply.code(400).send({error:String(error?.message??error)})}
})
app.get('/*',async(req:any,reply:any)=>{
  const check=checks[route(req)]
  if(!check)return reply.code(404).send({error:'no such check',routed:route(req),seen:describe(req.raw)})
  return check(req)
})

const sockets=new wsModule.WebSocketServer({noServer:true,maxPayload:1024})
app.server.on('upgrade',(req:any,socket:any,head:any)=>{
  const url=new URL(req.url??'/','http://x')
  if(!key||url.searchParams.get('key')!==key)return socket.destroy()
  sockets.handleUpgrade(req,socket,head,(ws:any)=>{
    const opened=Date.now()
    const say=(type:string)=>ws.readyState===1&&ws.send(JSON.stringify({type,instance,seconds:Math.round((Date.now()-opened)/1000),peers:sockets.clients.size,seen:type==='hello'?describe(req):undefined}))
    say('hello')
    const timer=setInterval(()=>say('tick'),20000)
    ws.on('message',(raw:any)=>{for(const peer of sockets.clients)if(peer.readyState===1)peer.send(JSON.stringify({type:'echo',instance,text:raw.toString().slice(0,200)}))})
    ws.on('close',()=>clearInterval(timer))
    ws.on('error',()=>ws.terminate())
  })
})

await app.ready()
}catch(error:any){
  fatal=String(error?.stack??error).slice(0,1500)
  app=null
}
// If the real server could not be built, answer every request with the reason.
export default app?app.server:createServer((req,res)=>{
  res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify({instance,node:process.version,loaded,fatal,url:String(req.url).replace(/([?&]key=)[^&]*/g,'$1…')}))
})
