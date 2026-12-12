import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomInt,randomBytes} from 'node:crypto'
import {networkInterfaces} from 'node:os'
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {createRequire} from 'node:module'
import {validRoll} from '../../packages/shared/roll.js'
const require=createRequire(import.meta.url)
const lan=process.argv.includes('--lan-test')
const dev=lan||process.argv.includes('--dev')
const host=lan?Object.entries(networkInterfaces()).filter(([name])=>/wi-fi|wlan|wireless/i.test(name))
 .flatMap(([,ips])=>ips??[]).find(ip=>ip.family==='IPv4'&&!ip.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address))?.address:'127.0.0.1'
if(!host)throw Error('Nema privatne Wi-Fi adrese. Provjeri vezu racunala.')
const key=lan?randomBytes(6).toString('hex'):''
const root=resolve(import.meta.dirname,'../..')
const dir=process.env.DND_TEST_DIR || join(process.env.LOCALAPPDATA || process.env.HOME || process.cwd(), 'DnDOnline',dev?'development':'')
for(const d of ['data','assets','saves','checkpoints','backups','exports','logs']) mkdirSync(join(dir,d),{recursive:true})
const db=new DatabaseSync(lan?':memory:':join(dir,'data','preview.sqlite'))
db.exec('CREATE TABLE IF NOT EXISTS rolls(version INTEGER PRIMARY KEY, id TEXT UNIQUE, value INTEGER, created TEXT DEFAULT CURRENT_TIMESTAMP)')
const latest=()=>db.prepare('SELECT version,value FROM rolls ORDER BY version DESC LIMIT 1').get() || {version:0,value:null}
const campaign=JSON.parse(readFileSync(join(root,'campaigns/neon-saints/campaign.json'),'utf8'))
const built=join(root,'apps/web/dist')
const full=!lan && existsSync(join(built,'index.html')) && existsSync(join(root,'node_modules/fastify'))
const app=full?require('fastify')():null
const server=app?.server || createServer()
const files:Record<string,string>={'/':'apps/web/preview.html','/ui.js':'apps/web/src/ui.js','/ui.css':'apps/web/src/ui.css','/labels.js':'packages/i18n/ui.js'}
function file(url:string){
 if(full) return url==='/'?join(built,'index.html'):/^\/assets\/[\w.-]+\.(js|css)$/.test(url)?join(built,url):null
 return Object.hasOwn(files,url)?join(root,files[url]):null
}
function serve(url:string,res:any){
 const path=file(url)
 if(!path || !existsSync(path))return res.writeHead(404).end()
 const mime=path.endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'text/javascript'
 res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store'}).end(readFileSync(path))
}
if(app)app.get('/*',(req:any,reply:any)=>{reply.hijack();serve(req.url,reply.raw)})
else server.on('request',(req:any,res:any)=>serve(req.url,res))
let WSS
try{WSS=require('ws').WebSocketServer}catch{
 WSS=require(resolve(dirname(process.execPath),'../node_modules/playwright-core/lib/utilsBundle.js')).wsServer
}
const sockets=new WSS({noServer:true,maxPayload:1024})
server.on('upgrade',(req:any,s:any,h:any)=>{
 if(req.url!=='/live'+(lan?'/'+key:'')||req.headers.origin!=='http://'+host+':'+server.address().port)return s.destroy()
 sockets.handleUpgrade(req,s,h,(client:any)=>{
 const send=(c:any)=>c.send(JSON.stringify({...latest(),dev,campaign}))
 send(client)
 client.on('error',()=>client.terminate())
 client.on('message',(raw:Buffer)=>{
 let m
 try{m=JSON.parse(raw.toString())}catch{return client.close(1007)}
 if(!validRoll(m))return client.close(1008)
 const result=db.prepare('INSERT OR IGNORE INTO rolls(id,value) SELECT ?,? WHERE ?=(SELECT COALESCE(MAX(version),0) FROM rolls)').run(m.id,randomInt(1,21),m.version)
 if(!result.changes)return send(client)
 for(const c of sockets.clients)if(c.readyState===1)send(c)
 })
 })
})
const options={port:Number(process.env.DND_PORT??(dev?4174:4173)),host}
const ready=()=>{
 const url='http://'+host+':'+server.address().port+(lan?'#'+key:'')
 console.log(url)
 if(process.argv.includes('--open'))require('node:child_process').spawn('explorer.exe',[url],{windowsHide:true})
}
if(app){await app.listen(options);ready()}else server.listen(options,ready)
