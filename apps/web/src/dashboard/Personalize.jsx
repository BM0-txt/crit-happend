import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'

export const tabs=['Pregled','Sposobnosti','Borba','Inventar','Dnevnik','Priča']
const colors={Mint:'#81e7d6',Ljubičasta:'#d1b4ff',Zlatna:'#ffd482',Plava:'#94d9ff'}
const defaults={color:'Mint',size:'100',start:'Pregled'}
export function useAppearance(key){
  const [prefs,set]=useState(()=>{
    try{
      const p=JSON.parse(localStorage.getItem(key))
      if(p&&Object.hasOwn(colors,p.color)&&['100','115','130'].includes(p.size)&&tabs.includes(p.start))return p
    }catch{}
    return defaults
  })
  const [notice,notify]=useState('')
  function change(next){
    const value=next?{...prefs,...next}:defaults
    set(value)
    try{
      localStorage.setItem(key,JSON.stringify(value))
      notify('Prikaz je spremljen u ovom pregledniku.')
    }catch{notify('Postavke vrijede do zatvaranja lista.')}
  }
  const style={'--accent':colors[prefs.color],'--scale':Number(prefs.size)/100}
  return {prefs,style,change,notice}
}

export default function Personalize({appearance,base,row,refresh}){
  const {t:tr}=useLanguage()
  const {prefs,change,notice}=appearance
  const [draft,edit]=useState(null)
  const [busy,lock]=useState(false)
  const [message,notify]=useState('')
  const stale=draft&&draft.version!==row.version
  const nickname=row.sheet.nickname||''
  async function save(e){
    e.preventDefault()
    if(!draft||stale||!draft.value.trim())return
    lock(true)
    try{
      await api(base+'/characters/'+encodeURIComponent(row.id),'PATCH',{version:draft.version,nickname:draft.value.trim()})
      edit(null);notify("Nadimak je spremljen.")
    }catch(err){
      notify(err===409?"List se promijenio. Ponovno učitaj nadimak.":"Nadimak nije spremljen. Provjeri vezu i ovlasti.")
    }finally{lock(false);refresh()}
  }
  return <details className="personalize">
    <summary>{tr("Prilagodi list")}</summary>
    {row.canRename&&<>
      <p>{tr("Nadimak se mijenja odmah. Vide ga osobe kojima je DM dopustio prikaz.")}</p>
      {row.lastRequest==='pending'?<p>{tr("Pričekaj odluku o izmjenama lista prije promjene nadimka.")}</p>:
      <form onSubmit={save}>
        <label>{tr("Nadimak lika")}<input maxLength={60} required disabled={busy} value={draft?.value??nickname} onChange={e=>{
          edit({version:draft?.version??row.version,value:e.target.value});notify('')
        }}/></label>
        {stale?<p>{tr("List je promijenjen. Učitaj aktualni nadimak prije uređivanja.")}</p>:
        <button disabled={busy||!draft?.value.trim()||draft.value.trim()===nickname}>{tr("Spremi nadimak")}</button>}
        {draft&&<button type="button" className="alt" disabled={busy} onClick={()=>{edit(null);notify('')}}>{tr("Učitaj aktualni nadimak")}</button>}
      </form>}
      <p role="status">{tr(message)}</p>
    </>}
    <h4>{tr("Samo u ovom pregledniku")}</h4>
    <label>{tr("Boja naglaska")}<select value={prefs.color} onChange={e=>change({color:e.target.value})}>
      {Object.keys(colors).map(k=><option key={k} value={k}>{tr(k)}</option>)}
    </select></label>
    <label>{tr("Veličina teksta")}<select value={prefs.size} onChange={e=>change({size:e.target.value})}>
      {['100','115','130'].map(k=><option key={k} value={k}>{k}%</option>)}
    </select></label>
    <label>{tr("Početna kartica")}<select value={prefs.start} onChange={e=>change({start:e.target.value})}>
      {tabs.map(k=><option key={k} value={k}>{tr(k)}</option>)}
    </select></label>
    <button className="alt" onClick={()=>change(null)}>{tr("Vrati zadani prikaz")}</button>
    <p role="status">{tr(notice)}</p>
  </details>
}
