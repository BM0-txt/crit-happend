import {rehearsal} from './src/rehearsal.mjs'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync} from 'node:fs'
import {createServer} from 'node:http'
import {createBackup} from './src/storage/backup.mjs'
import {startRun,purgeExpired,heartbeat} from './src/storage/recovery.ts'
import {saveDue} from './src/storage/checkpoints.ts'
import {openDatabase,preview} from './src/storage/database.ts'
import {randomInt,randomBytes} from 'node:crypto'
import {networkInterfaces} from 'node:os'
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {createRequire} from 'node:module'
import {validRoll} from '../../packages/shared/roll.js'
const require=createRequire(import.meta.url)
const lan=process.argv.includes('--lan-test')
const dev=lan||process.argv.includes('--dev')
const wifi=process.argv.includes('--wifi-rehearsal')
const trial=wifi||process.argv.includes('--local-rehearsal')
if(trial&&lan)throw Error('Odaberi samo jednu vrstu probe.')
const host=lan||wifi?Object.entries(networkInterfaces()).filter(([name])=>/wi-fi|wlan|wireless/i.test(name))
 .flatMap(([,ips])=>ips??[]).find(ip=>ip.family==='IPv4'&&!ip.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address))?.address:'127.0.0.1'
if(!host)throw Error('Nema privatne Wi-Fi adrese. Provjeri vezu racunala.')
const key=lan?randomBytes(6).toString('hex'):''
const root=resolve(import.meta.dirname,'../..')
const dir=trial?mkdtempSync(join(tmpdir(),'neon-trial-')):process.env.DND_TEST_DIR || process.env.DND_DATA_DIR || join(process.env.LOCALAPPDATA || process.env.HOME || process.cwd(), 'DnDOnline',dev?'development':'')
for(const d of ['data','assets','saves','checkpoints','backups','exports','logs']) mkdirSync(join(dir,d),{recursive:true})
const db=openDatabase(dir,lan)
const latest=()=>db.prepare('SELECT version,value FROM rolls ORDER BY version DESC LIMIT 1').get() || {version:0,value:null}
const campaign=preview(db)
const built=join(root,'apps/web/dist')
const full=!lan && existsSync(join(built,'index.html')) && existsSync(join(root,'node_modules/fastify'))
// The LAN test serves only the first prototype and must start without installed packages.
const hosting=lan?null:await import('./src/app.ts')
const app=hosting?hosting.createApp():null
if(trial&&!full)throw Error('Prvo pokreni npm run build.')
const prepare=trial?rehearsal(app,host):null
const server:any=app?.server || createServer()
const shared=app&&hosting!.buildApp(app,{db,setupKey:trial?undefined:process.env.DND_SETUP_KEY,assets:join(dir,'assets'),
 beforeRestore:trial?undefined:async()=>{
   await createBackup(dir,process.env.DND_BACKUP_DIR||join(dir,'backups','archive'),{mirror:process.env.DND_BACKUP_MIRROR})
 },trialHost:trial?host:undefined,localOrigin:()=>'http://'+host+':'+server.address().port})
const renewSeat=shared?.renewSeat
const files:Record<string,string>={'/':'apps/web/preview.html','/ui.js':'apps/web/src/ui.js','/ui.css':'apps/web/src/ui.css','/labels.js':'packages/i18n/ui.js'}
function file(url:string){
 if(full) return url==='/'?join(built,'index.html'):/^\/assets\/[\w.-]+\.(js|css|png)$/.test(url)?join(built,url):null
 return Object.hasOwn(files,url)?join(root,files[url]):null
}
function serve(url:string,res:any){
 const path=file(url==='/?dm'?'/':url)
 if(!path || !existsSync(path))return res.writeHead(404).end()
 if(path.endsWith('.png'))return res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'private, max-age=86400'}).end(readFileSync(path))
 const mime=path.endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'text/javascript'
 const content=trial&&mime==='text/html'?readFileSync(path,'utf8').replace('<html ','<html data-trial="1" '):readFileSync(path)
 res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store'}).end(content)
}
if(app)app.get('/*',(req:any,reply:any)=>{reply.hijack();serve(req.url,reply.raw)})
else server.on('request',(req:any,res:any)=>serve(req.url,res))
let WSS
try{WSS=require('ws').WebSocketServer}catch{
 WSS=require(resolve(dirname(process.execPath),'../node_modules/playwright-core/lib/utilsBundle.js')).wsServer
}
const sockets=new WSS({noServer:true,maxPayload:1024})
server.on('upgrade',(req:any,s:any,h:any)=>{
 if(shared?.upgrade(req,s,h))return
 if(trial||req.url!=='/live'+(lan?'/'+key:'')||req.headers.origin!=='http://'+host+':'+server.address().port)return s.destroy()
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
let playerCodes:{DOC:string,HEX:string}
const links=prepare?await prepare(renewSeat,(codes:{DOC:string,HEX:string})=>{
  playerCodes=codes
}):null
const ready=()=>{
 if(app&&!lan){
   const finish=startRun(db)
   process.once('exit',code=>{if(code===0)finish()})
   for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>process.exit(0))
   let cleanup=0
   let busy=false
   const tick=async()=>{
     if(busy)return
     busy=true
     try{
       heartbeat(db)
       await saveDue(db)
       if(Date.now()>=cleanup){await purgeExpired(db);cleanup=Date.now()+3600000}
     }catch(error){console.error('Pogreška pri održavanju baze',error)}
     finally{busy=false}
   }
   tick()
   setInterval(tick,15000).unref()
 }
 const url='http://'+host+':'+server.address().port+(lan?'#'+key:'')
 if(links){
   if(process.connected)process.once('disconnect',()=>process.exit(0))
   process.once('exit',()=>{
     db.close()
     rmSync(dir,{recursive:true,force:true})
   })
   if(host==='127.0.0.1'&&process.argv.includes('--sheet-preview')){
     const requested=process.env.DND_PREVIEW_CHARACTER
     const character=process.env.DND_DOC_COMBAT!=='1'&&requested&&['HEX','RIOT','REX-09'].includes(requested)?requested:'DOC'
     const sheetUrl=url+'/sheet/'+character
     console.log(character+' - otvori u pregledniku: '+sheetUrl)
     console.log('Ostavi ovaj prozor otvoren tijekom pregleda. Ctrl+C za kraj.')
     setTimeout(()=>process.exit(0),7200000).unref()
     if(process.argv.includes('--open'))require('node:child_process').spawn('explorer.exe',[sheetUrl],{windowsHide:true}).on('error',()=>console.error('Otvori poveznicu iznad.'))
     return
   }
   console.log('Privremena HTTP proba na privatnoj mrezi. Ctrl+C za kraj. Linkovi vrijede najvise dva sata.')
   console.log('DM '+url+links.DM)
   console.log('\nMOBITELI - otvori '+url+'/')
   for(const role of ['DOC','HEX'] as const){
     const code=playerCodes[role]
     console.log('KOD '+role+' = '+code)
     console.log(role+' '+url+'/seat/'+code)
   }
   console.log('\nDOC = '+playerCodes.DOC+'     HEX = '+playerCodes.HEX+'\n')
   setTimeout(()=>process.exit(0),7200000).unref()
 }else console.log(url)
 if(process.argv.includes('--open'))require('node:child_process').spawn('explorer.exe',[url+(links?.DM??'')],{windowsHide:true})
}
if(app){await app.listen(options);ready()}else server.listen(options,ready)
