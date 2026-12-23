import {useLanguage} from '../language.jsx'
import React,{useEffect,useState} from 'react'
import {api} from './api.js'
import {checkedLayout,portable} from './layout.mjs'

export default function Transfer({base,book,apply}){
  const {t:tr}=useLanguage()
  const path=base+'/dm-layout'
  const [revision,set]=useState(null),[notice,say]=useState(''),[busy,lock]=useState(false)
  const [local,keep]=useState(true)
  useEffect(()=>{
    let stop=false
    api(path).then(r=>{if(!stop)set(r.revision)}).catch(()=>{if(!stop)say("Račun nije dostupan. Lokalni rasporedi ostaju dostupni.")})
    return ()=>{stop=true}
  },[path])
  function accept(config){
    const next=checkedLayout(config)
    if(!confirm((tr("Zamijeniti lokalne rasporede i povijest? Za sigurnosnu kopiju najprije izvezi JSON.")+"\n\n")+next.spaces.map(s=>s.name).join(' · ')))return false
    if(local)for(const s of next.spaces){
      const old=book.spaces.find(x=>x.name===s.name)?.prefs||book.spaces[book.active].prefs
      s.prefs.scale=old.scale;s.prefs.column=old.column
    }
    apply(next)
    return true
  }
  async function transfer(action,file){
    lock(true);say('')
    try{
      if(action==='import'){
        if(file.size>262144)throw Error()
        if(accept(JSON.parse(await file.text())))say("Rasporedi su uvezeni na ovaj uređaj.")
      }else if(action==='save'){
        if(revision&&!confirm(tr("Zamijeniti rasporede na računu za ovu igru?")))return
        const result=await api(path,'PUT',{revision,config:portable(book)})
        set(result.revision);say("Spremljeno na račun.")
      }else{
        const result=await api(path)
        if(!result.config){set(0);say("Na računu još nema rasporeda za ovu igru.");return}
        if(accept(result.config)){set(result.revision);say("Preuzeto s računa.")}
      }
    }catch(e){
      say(e===409?"Drugi uređaj je promijenio rasporede. Izvezi lokalnu kopiju i preuzmi novu verziju.":action==='import'?"Neispravan JSON rasporeda ili datoteka veća od 256 KB.":"Prijenos nije uspio. Provjeri vezu i ovlasti.")
    }finally{lock(false)}
  }
  function download(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(portable(book))],{type:'application/json'}))
    const link=document.createElement('a')
    link.href=url;link.download='DM-rasporedi.json';link.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  return <details>
    <summary>{tr("Sinkronizacija i prijenos rasporeda")}</summary>
    <p>{tr("Ručna sinkronizacija za ovu igru. Prenose se imena prostora, rasporedi, omiljene radnje i prečaci. Povijest, nacrti i položaji prozora ostaju lokalni.")}</p>
    <fieldset disabled={busy}>
      <label><input type="checkbox" checked={local} onChange={e=>keep(e.target.checked)}/> {tr("Zadrži veličinu i način prikaza stupaca na ovom uređaju")}</label>
      <nav>
        <button disabled={revision===null} onClick={()=>transfer('save')}>{tr("Spremi na račun")}</button>
        <button className="alt" onClick={()=>transfer('load')}>{tr("Preuzmi s računa")}</button>
        <button className="alt" onClick={download}>{tr("Izvezi JSON")}</button>
      </nav>
      <label>{tr("Uvezi JSON")}<input type="file" accept=".json,application/json" onChange={e=>{
        const file=e.target.files[0];e.target.value='';if(file)transfer('import',file)
      }}/></label>
    </fieldset>
    <p role="status">{tr(notice)}</p>
  </details>
}
