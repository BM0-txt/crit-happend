// Throwaway feasibility check for hosting the real server on Vercel.
// Every check reports what it saw instead of failing the request.
import {randomUUID} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import Fastify from 'fastify'
import {WebSocketServer} from 'ws'
import {createClient,type Client} from '@libsql/client'
import {put,get,head,del,issueSignedToken,presignUrl} from '@vercel/blob'
import {handleUpload} from '@vercel/blob/client'
import {waitUntil} from '@vercel/functions'
import {describe} from '../server/helper.mjs'

const instance=randomUUID().slice(0,8)
const started=Date.now()
const key=process.env.SPIKE_KEY??''
const app=Fastify({bodyLimit:1024*1024})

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
app.addHook('onRequest',async(req,reply)=>{
  reply.header('Cache-Control','no-store')
  const url=new URL(req.url,'http://x')
  if(route(req)==='/blob/upload')return
  if(!key||key.length<16||url.searchParams.get('key')!==key)return reply.code(403).send({error:'key',instance})
})

const checks:Record<string,(req:any)=>unknown>={
  '/ping':req=>({instance,uptime:Date.now()-started,node:process.version,region:process.env.VERCEL_REGION,
    env:process.env.VERCEL_ENV,seen:describe(req.raw),routed:route(req)}),
  '/files':()=>steps([
    ['cwd listing',()=>readdirSync(process.cwd())],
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
    ['cleanup after',()=>db().executeMultiple('DROP TRIGGER IF EXISTS spike_count;DROP TABLE IF EXISTS spike_child;DROP TABLE IF EXISTS spike_parent;DROP TABLE IF EXISTS spike_log;PRAGMA user_version=0;')]
  ]),
  '/blob':()=>{
    const pathname='spike/hello.txt'
    return steps([
      ['env',()=>({store:!!process.env.BLOB_STORE_ID,token:!!process.env.BLOB_READ_WRITE_TOKEN,oidc:!!process.env.VERCEL_OIDC_TOKEN})],
      ['put',()=>put(pathname,'0123456789',{access:'private',allowOverwrite:true,contentType:'text/plain'})],
      ['head',()=>head(pathname)],
      ['get',async()=>{
        const r=await get(pathname,{access:'private',useCache:false})
        return {status:r?.statusCode,text:r?.stream?await new Response(r.stream).text():null,type:r?.blob.contentType,size:r?.blob.size}
      }],
      ['get with range',async()=>{
        const r=await get(pathname,{access:'private',headers:{range:'bytes=2-4'}} as any)
        return {status:r?.statusCode,text:r?.stream?await new Response(r.stream).text():null,contentRange:r?.headers.get('content-range')}
      }],
      ['signed url',async()=>{
        const token=await issueSignedToken({pathname,operations:['get'],validUntil:Date.now()+600000})
        const {presignedUrl}=await presignUrl(token,{operation:'get',pathname,access:'private',validUntil:Date.now()+300000})
        return {presignedUrl}
      }]
    ])
  },
  '/blob/clean':()=>steps([['del',()=>del('spike/hello.txt')]]),
  '/wait':()=>{
    waitUntil((async()=>{
      await new Promise(done=>setTimeout(done,3000))
      await db().executeMultiple('CREATE TABLE IF NOT EXISTS spike_wait(at INTEGER);DELETE FROM spike_wait;')
      await db().execute({sql:'INSERT INTO spike_wait VALUES(?)',args:[Date.now()]})
    })())
    return {answered:Date.now(),instance}
  },
  '/wait/result':()=>steps([['row written after response',()=>rows('SELECT at FROM spike_wait')],['drop',()=>db().execute('DROP TABLE IF EXISTS spike_wait')]])
}
app.post('/*',async(req:any,reply)=>{
  if(route(req)!=='/blob/upload')return reply.code(404).send({seen:describe(req.raw)})
  try{
    return await handleUpload({body:req.body,request:req.raw,
      onBeforeGenerateToken:async(pathname,payload)=>{
        if(!key||payload!==key||!pathname.startsWith('spike/'))throw Error('not allowed')
        return {allowedContentTypes:['image/*','audio/*','text/*','application/octet-stream'],maximumSizeInBytes:60*1024*1024,allowOverwrite:true}
      },
      onUploadCompleted:async({blob})=>{console.log('upload completed',blob.pathname)}
    })
  }catch(error:any){return reply.code(400).send({error:String(error?.message??error)})}
})
app.get('/*',async(req:any,reply)=>{
  const check=checks[route(req)]
  if(!check)return reply.code(404).send({error:'no such check',routed:route(req),seen:describe(req.raw)})
  return check(req)
})

const sockets=new WebSocketServer({noServer:true,maxPayload:1024})
app.server.on('upgrade',(req,socket,head)=>{
  const url=new URL(req.url??'/','http://x')
  if(!key||url.searchParams.get('key')!==key)return socket.destroy()
  sockets.handleUpgrade(req,socket,head,ws=>{
    const opened=Date.now()
    const say=(type:string)=>ws.readyState===1&&ws.send(JSON.stringify({type,instance,seconds:Math.round((Date.now()-opened)/1000),peers:sockets.clients.size,seen:type==='hello'?describe(req):undefined}))
    say('hello')
    const timer=setInterval(()=>say('tick'),20000)
    ws.on('message',raw=>{for(const peer of sockets.clients)if(peer.readyState===1)peer.send(JSON.stringify({type:'echo',instance,text:raw.toString().slice(0,200)}))})
    ws.on('close',()=>clearInterval(timer))
    ws.on('error',()=>ws.terminate())
  })
})

await app.ready()
export default app.server
