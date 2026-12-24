import {upload} from '@vercel/blob/client'

const out=document.querySelector('#out')
const report=[]
const field=document.querySelector('#key'),state=document.querySelector('#keystate')
field.value=sessionStorage.getItem('spike-key')??''
const key=()=>field.value.trim()
function showKey(){
  sessionStorage.setItem('spike-key',key())
  state.textContent=!key()?'Polje je prazno. Provjere koje traže ključ vratit će 403.':key().length<16?'Upisano '+key().length+' znakova. Ključ ima barem 16.':'Upisano '+key().length+' znakova.'
}
field.oninput=showKey
showKey()
// The key must never end up in the copied report, whatever a response echoes.
const scrub=text=>{let clean=text;for(const secret of new Set([key(),encodeURIComponent(key())]))if(secret)clean=clean.split(secret).join('<ključ>');return clean}
function log(title,data){
  report.push({title,at:new Date().toISOString(),data})
  out.textContent=scrub(report.map(entry=>'## '+entry.title+' ('+entry.at+')\n'+JSON.stringify(entry.data,null,1)).join('\n\n'))
  out.scrollIntoView({block:'end'})
}
async function call(path){
  const at=performance.now()
  try{
    const response=await fetch(path+'?key='+encodeURIComponent(key()))
    const text=await response.text()
    let body
    try{body=JSON.parse(text)}catch{body=text.slice(0,500)}
    log('GET '+path,{status:response.status,ms:Math.round(performance.now()-at),body})
    return body
  }catch(error){log('GET '+path,{failed:String(error)})}
}
let signedUrl
for(const button of document.querySelectorAll('[data-get]'))button.onclick=async()=>{
  const body=await call(button.dataset.get)
  if(button.id==='blob')signedUrl=body?.find?.(step=>step.name==='signed url')?.result?.presignedUrl
}
document.querySelector('#signed').onclick=async()=>{
  if(!signedUrl)return log('Potpisani URL',{error:'Prvo pokreni „Blob na poslužitelju”.'})
  const result={}
  for(const [name,headers] of [['whole',{}],['range',{Range:'bytes=2-4'}]]){
    try{
      const response=await fetch(signedUrl,{headers})
      result[name]={status:response.status,text:(await response.text()).slice(0,40),type:response.headers.get('content-type'),
        contentRange:response.headers.get('content-range'),cache:response.headers.get('cache-control')}
    }catch(error){result[name]={failed:String(error),note:'Vjerojatno CORS.'}}
  }
  // Media elements load without CORS, so this works even when fetch is blocked.
  result.mediaElement=await new Promise(done=>{
    const audio=new Audio()
    audio.onerror=()=>done('element reached the URL but could not decode text (expected)')
    audio.onloadedmetadata=()=>done('loaded')
    setTimeout(()=>done('no answer in 5 s'),5000)
    audio.src=signedUrl
  })
  log('Potpisani URL iz preglednika',result)
}
document.querySelector('#upload').onclick=async()=>{
  const file=document.querySelector('#file').files[0]
  if(!file)return log('Upload',{error:'Odaberi datoteku.'})
  const at=performance.now()
  try{
    const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join('')
    const blob=await upload('spike/'+digest,file,{access:'private',handleUploadUrl:'/api/blob/upload',clientPayload:key(),
      multipart:file.size>20*1024*1024})
    log('Izravan upload',{bytes:file.size,ms:Math.round(performance.now()-at),blob})
  }catch(error){log('Izravan upload',{bytes:file.size,failed:String(error)})}
}
let socket
for(const button of document.querySelectorAll('[data-ws]'))button.onclick=()=>{
  const path=button.dataset.ws,opened=Date.now()
  const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+path+'?key='+encodeURIComponent(key()))
  socket=ws
  ws.onopen=()=>log('WS '+path+' otvoren',{ms:Date.now()-opened})
  ws.onmessage=event=>{
    const message=JSON.parse(event.data)
    if(message.type!=='tick'||message.seconds%60<20)log('WS '+path+' poruka',message)
  }
  ws.onclose=event=>log('WS '+path+' zatvoren',{code:event.code,reason:event.reason,clean:event.wasClean,seconds:Math.round((Date.now()-opened)/1000)})
  ws.onerror=()=>log('WS '+path+' greška',{seconds:Math.round((Date.now()-opened)/1000)})
}
document.querySelector('#say').onclick=()=>socket?.readyState===1?socket.send('pozdrav '+Date.now()):log('WS',{error:'Veza nije otvorena.'})
document.querySelector('#copy').onclick=async()=>{
  await navigator.clipboard.writeText(out.textContent)
  log('Kopirano',{entries:report.length})
}
