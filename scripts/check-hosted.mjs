// Smoke test of a hosted deployment: registration rules, a Neon Saints game, a stored
// file, an invited player and the live channel, with timings.
// Usage: BASE=https://address SETUP_KEY=key [SHARE=token of a Vercel share link] node scripts/check-hosted.mjs
// It leaves one test game and two test accounts with discarded passwords behind.
import {createHash,randomBytes} from 'node:crypto'
import WebSocket from 'ws'

const {BASE,SETUP_KEY,SHARE}=process.env
if(!BASE||!SETUP_KEY){console.error('BASE and SETUP_KEY are required');process.exit(2)}
let failed=0
const cookies=[]
if(SHARE){
  // A protected preview answers the share link with a cookie that opens it.
  const opened=await fetch(BASE+'/?_vercel_share='+encodeURIComponent(SHARE),{redirect:'manual'})
  cookies.push(...(opened.headers.getSetCookie?.()??[]).map(line=>line.split(';')[0]))
}
const base={...(cookies.length?{Cookie:cookies.join('; ')}:{})}
const median=list=>[...list].sort((a,b)=>a-b)[Math.floor(list.length/2)]
function report(ok,name,ms,detail=''){
  if(!ok)failed++
  console.log((ok?'ok   ':'FAIL ')+name.padEnd(46)+String(Math.round(ms)).padStart(6)+' ms  '+detail)
}
async function call(name,method,path,who,payload,expect=200){
  const at=performance.now()
  const response=await fetch(BASE+'/api'+path,{method,body:payload===undefined?undefined:JSON.stringify(payload),
    headers:{...base,...(who?{Authorization:'Bearer '+who.token}:{}),...(payload===undefined?{}:{'Content-Type':'application/json'})}})
  const text=await response.text(),ms=performance.now()-at
  let body
  try{body=JSON.parse(text)}catch{body=text.slice(0,120)}
  if(name)report(response.status===expect,name,ms,response.status===expect?'':'status '+response.status+' '+JSON.stringify(body).slice(0,160))
  return {status:response.status,body,ms}
}
const tag=randomBytes(3).toString('hex'),password=()=>randomBytes(12).toString('hex')

const config=await call('config','GET','/config')
report(config.body?.hosted===true&&config.body?.registration==='invite','hosted and closed',0,JSON.stringify(config.body))
await call('registration without invite or key refused','POST','/register',null,{username:'proba-x-'+tag,password:password()},403)
const dm=(await call('DM registers with the setup key','POST','/register',null,{username:'proba-dm-'+tag,password:password(),key:SETUP_KEY})).body
if(!dm?.token){console.log('cannot continue without a DM account');process.exit(1)}
const created=await call('new Neon Saints game','POST','/games',dm,{title:'Dimni test '+tag,roster:'neon-saints'})
const game=created.body?.game
if(!game){console.log('cannot continue without a game');process.exit(1)}
const root='/games/'+game
await call('game details','GET',root,dm)
const assets=(await call('asset list','GET',root+'/assets',dm)).body
const images=Array.isArray(assets)?assets.filter(a=>a.kind==='image'):[]
report(images.length>=4,'maps stored as assets',0,images.length+' images, '+(Array.isArray(assets)?assets.length:0)+' assets')
const sounds=Array.isArray(assets)?assets.filter(a=>a.kind==='audio'):[]
report(sounds.length>=17,'campaign sounds stored as assets',0,sounds.length+' sounds')
if(sounds.length){
  const sound=sounds.reduce((largest,next)=>next.bytes>largest.bytes?next:largest),at=performance.now()
  const response=await fetch(BASE+'/api'+root+'/assets/'+sound.asset+'/file?revision='+sound.revision,{headers:{...base,Authorization:'Bearer '+dm.token}})
  const bytes=Buffer.from(await response.arrayBuffer())
  report(response.status===200&&bytes.length===sound.bytes,'largest sound through the server',performance.now()-at,bytes.length+' bytes '+sound.mime)
}
if(images.length){
  const image=images[0],at=performance.now()
  const response=await fetch(BASE+'/api'+root+'/assets/'+image.asset+'/file?revision='+image.revision,{headers:{...base,Authorization:'Bearer '+dm.token}})
  const bytes=Buffer.from(await response.arrayBuffer())
  report(response.status===200&&bytes.length===image.bytes&&bytes.subarray(1,4).toString()==='PNG','map file through the server',performance.now()-at,bytes.length+' bytes')
  const at2=performance.now()
  const part=await fetch(BASE+'/api'+root+'/assets/'+image.asset+'/file',{headers:{...base,Authorization:'Bearer '+dm.token,Range:'bytes=0-7'}})
  const head=Buffer.from(await part.arrayBuffer())
  report(part.status===206&&head.length===8,'file range',performance.now()-at2,part.headers.get('content-range')??'')
}
// Direct upload: a 6 MiB sound goes from here straight to the store, then the server checks it.
if(config.body?.upload==='direct'){
  const {put}=await import('@vercel/blob/client')
  const sound=Buffer.concat([Buffer.from('RIFF'),Buffer.alloc(4),Buffer.from('WAVE'),randomBytes(6*1024*1024)])
  const entry={name:'dimni-test-'+tag+'.wav',folder:'Dimni test',categories:['sfx'],hash:createHash('sha256').update(sound).digest('hex'),bytes:sound.length}
  const grants=(await call('upload permit','POST',root+'/assets/uploads',dm,{files:[{hash:entry.hash,bytes:entry.bytes}]})).body
  const grant=Array.isArray(grants)?grants[0]:null
  report(grant?.present===false&&!!grant.token,'permit for a new file',0)
  await call('import before the upload refused','POST',root+'/assets/import',dm,{files:[entry],commit:true},409)
  if(grant?.token){
    const at=performance.now()
    let sent=''
    try{await put(grant.pathname,sound,{access:'private',token:grant.token,contentType:'audio/wav'})}catch(error){sent=String(error.message)}
    report(!sent,'6 MiB straight to the store',performance.now()-at,sent)
    let second=''
    try{await put(grant.pathname,Buffer.from('other bytes'),{access:'private',token:grant.token,contentType:'audio/wav'})}catch(error){second=String(error.message).slice(0,80)}
    report(!!second,'the permit cannot replace the stored file',0,second)
    let elsewhere=''
    try{await put('assets/'+'0'.repeat(64),Buffer.from('other bytes'),{access:'private',token:grant.token,contentType:'audio/wav'})}catch(error){elsewhere=String(error.message).slice(0,80)}
    report(!!elsewhere,'the permit covers no other path',0,elsewhere)
    const done=(await call('server accepts the uploaded file','POST',root+'/assets/import',dm,{files:[entry],commit:true})).body
    report(done?.[0]?.mime==='audio/wav'&&done[0].bytes===sound.length,'server saw the right type and size',0,JSON.stringify(done?.[0]??null).slice(0,120))
    if(done?.[0]?.asset){
      const at2=performance.now()
      const back=await fetch(BASE+'/api'+root+'/assets/'+done[0].asset+'/file',{headers:{...base,Authorization:'Bearer '+dm.token}})
      const bytes=Buffer.from(await back.arrayBuffer())
      report(back.status===200&&bytes.equals(sound),'uploaded file reads back identical',performance.now()-at2,bytes.length+' bytes')
    }
  }
}
const invite=(await call('invite','POST',root+'/invites',dm,{expires:Date.now()+3600000,maxUses:1,approval:false})).body
report(String(invite?.link).startsWith(BASE+'/#join='),'invite link uses this address',0,String(invite?.link).split('#')[0])
const player=(await call('player registers with the invite','POST','/register',null,{username:'proba-igrac-'+tag,password:password(),invite:invite?.code})).body
await call('player joins','POST','/join',player,{code:invite?.code})
await call('player sees the game','GET',root,player)

// Live channel: both sign in, then every DM change must reach the player.
function live(who){
  return new Promise((resolve,reject)=>{
    const at=performance.now()
    const socket=new WebSocket(BASE.replace(/^http/,'ws')+'/game-sync',{headers:{...base,Origin:BASE}})
    socket.once('open',()=>socket.send(JSON.stringify({game,token:who.token})))
    socket.once('message',data=>data.toString()==='ready'?resolve({socket,ms:performance.now()-at}):reject(Error('unexpected '+data)))
    socket.once('unexpected-response',(request,response)=>reject(Error('upgrade refused '+response.statusCode)))
    socket.once('error',reject)
    socket.once('close',code=>reject(Error('closed '+code)))
  })
}
try{
  const [dmLive,playerLive]=await Promise.all([live(dm),live(player)])
  report(true,'live channel ready for DM and player',Math.max(dmLive.ms,playerLive.ms))
  const delays=[]
  for(let round=0;round<5;round++){
    const arrived=new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('no event in 5 s')),5000)
      playerLive.socket.once('message',data=>{clearTimeout(timer);resolve([data.toString(),performance.now()])})
    })
    const sent=performance.now()
    const change=call(null,'POST',root+'/sessions',dm,{title:'Proba '+round})
    const [event,at]=await arrived
    const done=await change
    delays.push(at-sent)
    if(event!=='refresh'||done.status!==200)report(false,'change '+round,at-sent,event+' status '+done.status)
  }
  report(median(delays)<500,'DM change reaches the player (median of 5)',median(delays),delays.map(Math.round).join(' '))
  // A running session and a scene change: the player hears about it and sees the new scene.
  const session=(await call('session scheduled','POST',root+'/sessions',dm,{title:'Scena'})).body?.session
  await call('session starts (saves a checkpoint)','PATCH',root+'/sessions/'+session,dm,{action:'start'})
  const story=(await call('story for the DM','GET',root+'/story',dm)).body
  const next=story?.nodes?.find(node=>node.kind==='scene'&&node.id!==story.current&&node.def?.public&&story.available?.includes(node.id))
    ??story?.nodes?.find(node=>node.kind==='scene'&&node.id!==story.current&&node.def?.public)
  if(next){
    const heard=new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('no scene event in 5 s')),5000)
      const listen=data=>{if(data.toString()==='scene-refresh'){clearTimeout(timer);playerLive.socket.off('message',listen);resolve(performance.now())}}
      playerLive.socket.on('message',listen)
    })
    const sent=performance.now()
    const moved=call('DM changes the scene','POST',root+'/story',dm,{action:'fire',id:next.id,override:true,actionId:'check-'+tag,version:story.version})
    const at=await heard
    report(true,'scene change reaches the player',at-sent)
    report((await moved).body?.current===next.id,'story moved to the chosen scene',0,next.id)
    const seen=(await call('story for the player','GET',root+'/story',player)).body
    report(seen?.scene?.id===next.id,'player sees the new scene',0,String(seen?.scene?.title??''))
    const sound=(await call('sound for the DM','GET',root+'/audio',dm)).body
    report(Array.isArray(sound?.mixes)&&sound.mixes.length>=10,'scene mixes are there',0,(sound?.mixes?.length??0)+' mixes')
    const maps=(await call('maps for the DM','GET',root+'/maps',dm)).body
    report(Array.isArray(maps)&&maps.length===4,'four maps',0)
  }else report(false,'a public scene to move to',0)
  dmLive.socket.close();playerLive.socket.close()
}catch(error){report(false,'live channel',0,String(error.message))}
const reads=[]
for(let i=0;i<5;i++)reads.push((await call(null,'GET','/me',dm)).ms)
report(true,'signed-in read (median of 5)',median(reads),reads.map(Math.round).join(' '))
const boards=[]
for(let i=0;i<3;i++)boards.push((await call(null,'GET',root+'/story',dm)).ms)
report(true,'story read (median of 3)',median(boards),boards.map(Math.round).join(' '))
console.log(failed?failed+' check(s) failed':'all checks passed','· test game',game)
process.exit(failed?1:0)
