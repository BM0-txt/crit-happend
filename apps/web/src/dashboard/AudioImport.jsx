import {useLanguage,useMessage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {batches,metadata} from './audioImport.mjs'

function encode(file){
 return new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve({...metadata(file),data:reader.result.split(',')[1]})
   reader.onerror=()=>reject(reader.error)
   reader.readAsDataURL(file)
 })
}

const sha256=async file=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),byte=>byte.toString(16).padStart(2,'0')).join('')
// Hosted: the server names a file by hash and size, and the bytes go straight to object storage.
const describe=async file=>({...metadata(file),hash:await sha256(file),bytes:file.size})
async function send(base,group,payload){
  const grants=await api(base+'/assets/uploads','POST',{files:payload.map(({hash,bytes})=>({hash,bytes}))})
  if(grants.every(grant=>grant.present))return
  const {put}=await import('@vercel/blob/client')
  for(const [index,grant] of grants.entries()){
    if(grant.present)continue
    // The store refuses a second copy of the same bytes; the server checks what is there either way.
    await put(grant.pathname,group[index],{access:'private',token:grant.token,contentType:group[index].type||'application/octet-stream',
      multipart:group[index].size>16*1024*1024}).catch(()=>{})
  }
}

export default function AudioImport({base,refresh}){
  const {t:tr}=useLanguage()
  const [direct,setDirect]=useState(false)
  React.useEffect(()=>{api('/config').then(config=>setDirect(config.upload==='direct'),()=>{})},[])
 const [rows,setRows]=useState([]),[busy,setBusy]=useState(false),[message,status]=useMessage()
 const [folder,choose]=useState('')
 const selected=rows.filter(r=>!folder||r.folder===folder||r.folder.startsWith(folder+'/'))
 const seen=new Set()
 const fresh=selected.filter(r=>{
   if(r.attached||seen.has(r.hash))return false
   seen.add(r.hash)
   return true
 })
 async function processFiles(files,commit){
   setBusy(true)
   setRows([])
   choose('')
   let done=0
   const results=[]
   try{
     for(const group of batches(files)){
       const progress=done+' / '+files.length
       status(tr=>tr(commit?'Uvoz':'Pregled')+' · '+progress)
       const payload=await Promise.all(group.map(direct?describe:encode))
       if(direct&&commit)await send(base,group,payload)
       const response=await api(base+'/assets/import','POST',{files:payload,commit})
       if(!commit)response.forEach((row,i)=>results.push({...row,file:group[i]}))
       done+=group.length
     }
     setRows(results)
     status(tr=>commit?(tr("Uvezeno u igru:")+" ")+done:(tr("Pregledano:")+" ")+done)
   }catch{
     status(tr=>(commit?(tr("Potvrđeno unosa:")+" "):(tr("Pregledano:")+" "))+done+tr(". Provjeri format, veličinu i vezu pa ponovno odaberi mapu."))
   }finally{
     if(commit)await refresh().catch(()=>status("Osvježi prikaz zbirke."))
     setBusy(false)
   }
 }
 return <details>
   <summary>{tr("Zvukovi i glazba · Uvoz mape")}</summary>
   <p>{tr("Odaberi Music ili Sounds zasebno. Pregled šalje zvukove poslužitelju bez spremanja. Podmape ostaju sačuvane.")}</p>
   <input type="file" aria-label={tr("Mapa zvukova")} webkitdirectory="" multiple disabled={busy} onChange={e=>{
     const files=Array.from(e.target.files).filter(f=>/\.(mp3|wav|flac|ogg|m4a)$/i.test(f.name))
     e.target.value=''
     processFiles(files,false)
   }}/>
   <p role="status">{message}</p>
   {!!rows.length&&<>
     <label>{tr("Podmapa")}<select value={folder} onChange={e=>choose(e.target.value)}>
       <option value="">{tr("Sve podmape")}</option>
       {[...new Set(rows.flatMap(r=>r.folder.split('/').map((_,i,a)=>a.slice(0,i+1).join('/'))))].sort().map(f=><option key={f}>{f}</option>)}
     </select></label>
     <p>{tr("Za uvoz")} {fresh.length} {tr("· Kopije ili već u igri")} {selected.length-fresh.length}</p>
     <ul style={{maxHeight:180,overflow:'auto',overflowWrap:'anywhere'}}>{fresh.map(r=><li key={r.hash}>{r.folder}/{r.name}</li>)}</ul>
     <button disabled={!fresh.length||busy} onClick={()=>processFiles(fresh.map(r=>r.file),true)}>{tr("Uvezi u igru (")}{fresh.length})</button>
   </>}
 </details>
}
