import {createPortal} from 'react-dom'
import {useLanguage} from '../language.jsx'
import Soundboard from './Soundboard.jsx'
import React,{useEffect,useState} from 'react'
import {api} from './api.js'
import AudioImport from './AudioImport.jsx'
import './collection.css'

function Preview({base,item,close}){
  const {t:tr}=useLanguage()
 const [url,setUrl]=useState(''),[error,fail]=useState(false)
 useEffect(()=>{
   let active=true,src
   api(base+'/assets/'+item.id+'/file?revision='+item.revision,'GET',undefined,true)
     .then(blob=>{if(active){src=URL.createObjectURL(blob);setUrl(src)}})
     .catch(()=>fail(true))
   return ()=>{active=false;if(src)URL.revokeObjectURL(src)}
 },[base,item.id,item.revision])
 return <div>
   <strong>{item.name}</strong> {tr("· Samo na ovom uređaju")}
   <button className="alt" onClick={close}>{tr("Zatvori pregled")}</button>
   {error?<p role="alert">{tr("Pregled nije dostupan. Provjeri datoteku i verziju.")}</p>:!url?<p>{tr("Učitavanje…")}</p>:
    item.kind==='audio'?<audio controls autoPlay src={url} onError={()=>fail(true)}/>:<img src={url} alt={item.name} onError={()=>fail(true)}/>}
 </div>
}
export default function Collection({libraryHost,sessionId,story,base,assets,refresh,covered}){
  const {t:tr}=useLanguage()
 const [open,toggle]=useState(false),[entries,set]=useState(null),[error,warn]=useState('')
 const [query,search]=useState(''),[category,filter]=useState(''),[stars,only]=useState(false)
 const [selected,select]=useState(null),[saving,save]=useState(false)
 useEffect(()=>{
   if(!open)return
   let active=true
   warn('')
   api(base+'/assets/library').then(r=>{if(active)set(r.entries)}).catch(()=>{if(active)warn("Zbirka nije dostupna. Zatvori je i pokušaj ponovno.")})
   return ()=>{active=false}
 },[open,base,assets])
 async function star(row){
   save(true)
   warn('')
   const favorite=!row.favorite
   try{
     await api(base+'/assets/'+row.id,'PATCH',{action:'metadata',favorite})
     set(list=>list.map(x=>x.id===row.id?{...x,favorite}:x))
   }catch{warn("Promjena favorita nije spremljena.")}
   finally{save(false)}
 }
 const linked=new Map(assets.map(x=>[x.asset,x.revision]))
 const rows=(entries||[]).filter(x=>linked.has(x.id)).sort((a,b)=>a.name.localeCompare(b.name,'hr'))
 const matches=rows.filter(x=>(!stars||x.favorite)&&(!category||x.categories.includes(category))&&
   [x.name,x.folder,...x.tags].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 const item=matches.find(x=>x.id===selected)
 useEffect(()=>{
   const settings=libraryHost?.closest('.dmSettings')
   if(!settings)return
   const stopPreview=e=>{if(e.target===settings&&e.newState==='closed')select(null)}
   settings.addEventListener('beforetoggle',stopPreview)
   return ()=>settings.removeEventListener('beforetoggle',stopPreview)
 },[libraryHost])
 useEffect(()=>{if(covered||!item)select(null)},[covered,item])
 return <><Soundboard sessionId={sessionId} story={story} covered={covered} base={base} assets={assets} closePreview={()=>select(null)}/>{libraryHost&&createPortal(<details className="collection" onToggle={e=>{if(e.target===e.currentTarget){toggle(e.target.open);select(null)}}}>
  <summary>{tr("Materijali igre ·")} {assets.length}</summary>
  <AudioImport base={base} refresh={refresh}/>
  <div className="filters">
   <input type="search" aria-label={tr("Pretraži zbirku")} placeholder={tr("Naziv, mapa ili oznaka")} value={query} onChange={e=>search(e.target.value)}/>
   <select aria-label={tr("Kategorija materijala")} value={category} onChange={e=>filter(e.target.value)}>
    <option value="">{tr("Sve kategorije")}</option>
    {[...new Set(rows.flatMap(r=>r.categories))].sort().map(c=><option key={c} value={c}>{c==='music'?tr("Glazba"):c==='sfx'?tr("Zvučni efekti"):c}</option>)}
   </select>
   <button className="alt" aria-pressed={stars} onClick={()=>only(!stars)}>{stars?'★':'☆'} {tr("Samo favoriti")}</button>
  </div>
  {error&&<p role="alert">{tr(error)}</p>}
  {entries&&<p>{matches.length} {tr("od")} {rows.length} · {rows.length?tr("Pregled je privatan za DM-a."):tr("Za početak uvezi mapu zvukova.")}</p>}
  {open&&!covered&&item&&<Preview key={item.id} base={base} item={{...item,revision:linked.get(item.id)}} close={()=>select(null)}/>}
  <div className="results">{matches.map(r=><div key={r.id}>
   <button disabled={saving} aria-label={(tr("Favorit")+" ")+r.name} aria-pressed={!!r.favorite} className="alt" onClick={()=>star(r)}>{r.favorite?'★':'☆'}</button>
   <button className="alt" aria-pressed={selected===r.id} onClick={()=>select(r.id)}>{r.name}<small>{r.folder} · {(r.bytes/1024).toFixed(0)} KB</small></button>
  </div>)}</div>
 </details>,libraryHost)}</>
}
