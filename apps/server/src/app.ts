import {createHash} from 'node:crypto'
import type {IncomingMessage} from 'node:http'
import type {Duplex} from 'node:stream'
import type {DatabaseSync} from 'node:sqlite'
import Fastify,{type FastifyInstance} from 'fastify'
import {WebSocketServer} from 'ws'
import {registerAccounts,type Site} from './auth/accounts.ts'
import {asDb,type Db} from './storage/db.ts'
import type {Files} from './assets/store.ts'

export type Options={
  db:Db|DatabaseSync
  setupKey?:string
  // A folder for the local server, or another store for the hosted one.
  assets?:string|Files
  beforeRestore?:()=>void|Promise<void>
  trialHost?:string
  // Hosted: the public addresses. Local: left out, and localOrigin names the
  // one address the launcher listens on (known only after listen()).
  site?:Site
  localOrigin?:()=>string
}

// Behind a platform proxy the client address comes from the forwarding header.
export const createApp=(options:{trustProxy?:boolean}={}):FastifyInstance=>Fastify(options)

// The part of the server shared by the local launcher and the hosted function:
// the API and the live channel that tells clients which area changed.
export function buildApp(app:FastifyInstance,options:Options){
  const db=asDb(options.db)
  const renewSeat=registerAccounts(app,db,options.setupKey,options.assets,options.beforeRestore,options.trialHost,options.site)
  const allowed=(origin?:string)=>options.site?!!origin&&options.site.origins.includes(origin):origin===options.localOrigin?.()
  return {renewSeat,...syncHub(app,db,allowed)}
}

const areas=['combat','characters','sheet-requests','inventory','sessions','members','requests','approvals','delegation','polls']
// Which event a successful change sends to the other clients of the game.
export function changeEvent(method:string,url:string,route:string){
  if(!['PATCH','PUT','POST','DELETE'].includes(method))return null
  const area=url.split('/')[4]?.split('?')[0]
  if(area==='story'&&route.endsWith('/story'))return 'scene-refresh'
  if(area==='audio'&&route.endsWith('/audio')||area==='assets'&&method==='PATCH')return 'audio-refresh'
  if(area==='maps'&&!route.endsWith('/preview'))return 'map-refresh'
  return areas.includes(area)?'refresh':null
}

function syncHub(app:FastifyInstance,db:Db,allowed:(origin?:string)=>boolean){
  const sync=new WebSocketServer({noServer:true,maxPayload:1024})
  const authorized=(client:any)=>db.prepare('SELECT 1 FROM auth_sessions a JOIN memberships m ON m.identity_id=a.identity_id WHERE a.digest=? AND a.expires>? AND m.game_id=?')
    .get(client.digest,Date.now(),client.game)
  app.addHook('onResponse',async(req,reply)=>{
    const game=(req.params as {game?:string}|undefined)?.game
    if(!game||reply.statusCode>=300)return
    const event=changeEvent(req.method,req.url,req.routeOptions.url??'')
    if(!event)return
    for(const client of [...sync.clients] as any[]){
      if(client.game!==game||client.readyState!==1)continue
      if(!await authorized(client))client.close(1008)
      else if(client.readyState===1)client.send(event)
    }
  })
  // Returns false when the request is not for the live channel, so the caller
  // can hand it to something else or drop it.
  function upgrade(req:IncomingMessage,socket:Duplex,head:Buffer){
    if(req.url!=='/game-sync'||!allowed(req.headers.origin))return false
    sync.handleUpgrade(req,socket,head,(client:any)=>{
      const timeout=setTimeout(()=>client.terminate(),5000)
      client.on('close',()=>clearTimeout(timeout))
      client.on('error',()=>client.terminate())
      client.on('message',async(raw:Buffer)=>{
        if(client.game)return client.close(1008)
        try{
          const {game,token}=JSON.parse(raw.toString())
          if(typeof game!=='string'||!game||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return client.close(1008)
          client.digest=createHash('sha256').update(token).digest('hex')
          client.game=game
          if(!await authorized(client))return client.close(1008)
          clearTimeout(timeout)
          client.send('ready')
        }catch{client.close(1008)}
      })
    })
    return true
  }
  return {upgrade}
}
