import {useLanguage} from '../language.jsx'
import React,{useState,useRef,useMemo} from 'react'
import {api} from './api.js'
import {startTrial,trialStep,options} from './rehearsal.mjs'

function Run({trial,version}){
  const {t:tr}=useLanguage()
  const [history,set]=useState([trial.initial]),[error,warn]=useState('')
  const state=history.at(-1),scene=trial.nodes.get(state.current)
  const {choices,scenes}=useMemo(()=>options(trial,state),[trial,state])
  const clock=state.world.clock
  function step(action,label){
    try{
      const next=trialStep(trial,state,action)
      set([...history,{...next,label}]);warn('')
    }catch{warn("Korak nije moguć. Provjeri uvjete, naziv oznake ili sat. Simulacija je ostala na istom koraku.")}
  }
  function back(index){set(history.slice(0,index+1));warn('')}
  return <>
    <small>{tr("Početna verzija priče ·")} {trial.version} {tr("/ Korak ·")} {history.length-1}</small>
    {version>trial.version&&<p className="warn">{tr("Stvarna priča se promijenila. Za novu kopiju zatvori i ponovno otvori simulaciju.")}</p>}
    <h2>{scene.def.title}</h2>
    <p style={{whiteSpace:'pre-wrap',maxHeight:'25vh',overflow:'auto'}}>{scene.def.text||tr("Nema teksta za čitanje.")}</p>
    {scene.def.notes&&<details><summary>{tr("Bilješke za DM-a")}</summary><p>{scene.def.notes}</p></details>}
    <nav>
      <button disabled={history.length===1} onClick={()=>back(history.length-2)}>{tr("Vrati korak")}</button>
      <button className="alt" disabled={history.length===1} onClick={()=>back(0)}>{tr("Na početak probe")}</button>
    </nav>
    {error&&<p role="alert">{tr(error)}</p>}
    {state.label&&<div className="checkRow" role="status">
      <strong>{state.label}</strong>
      {state.fired.length>0&&<p>{state.fired.map(id=>trial.nodes.get(id).def.title).join(' → ')}</p>}
      {state.changes.map(c=><p key={c}>{c}</p>)}
    </div>}
    <h3>{scene.kind==='ending'?tr("Završetak priče"):tr("Dostupne radnje")}</h3>
    {!choices.length&&scene.kind!=='ending'&&<p>{tr("Nema dostupnih izbora. Provjeri uvjete ili isprobaj ručni prijelaz.")}</p>}
    {choices.map(n=><button key={n.id} onClick={()=>step({kind:'fire',id:n.id},n.def.title)}>{n.def.title}</button>)}
    <details><summary>{tr("Ručni prijelazi i uvjeti")}</summary>
      {scenes.map(n=><p key={n.id}><button className="alt" onClick={()=>step({kind:'fire',id:n.id,override:n.locked},(n.locked?(tr("Zaobiđeni uvjeti ·")+" "):(tr("Prijelaz ·")+" "))+n.def.title)}>{n.locked?tr("Zaobiđi uvjete"):tr("Idi na scenu")} · {n.def.title}</button></p>)}
      <form onSubmit={e=>{
        e.preventDefault()
        const f=new FormData(e.currentTarget),name=f.get('flag').trim(),value=f.get('value')==='yes'
        step({kind:'flag',name,value},(tr("Probna oznaka ·")+" ")+name)
      }}>
        <input aria-label={tr("Probna oznaka")} name="flag" placeholder={tr("Oznaka bez flag.")} required maxLength={115} pattern="[a-zA-Z0-9_]+"/>
        <select name="value" aria-label={tr("Vrijednost probne oznake")}><option value="yes">{tr("Uključena")}</option><option value="no">{tr("Isključena")}</option></select>
        <button>{tr("Isprobaj oznaku")}</button>
      </form>
    </details>
    {clock.enabled&&!clock.paused&&<form onSubmit={e=>{
      e.preventDefault()
      const minutes=Number(new FormData(e.currentTarget).get('minutes'))
      step({kind:'advance',minutes},(tr("Pomak sata ·")+" ")+minutes*clock.speed+' min')
    }}><label>{tr("Minuta svijeta ·")} {clock.minute}<input name="minutes" type="number" aria-label={tr("Broj minuta")} required min={1} defaultValue={10}/></label><button>{tr("Pomakni sat")}</button></form>}
    <details><summary>{tr("Putanja i posljedice")}</summary>
      {history.map((h,i)=><p key={i}><button className="alt" disabled={h===state} onClick={()=>back(i)}>{i} · {h.label||tr("Početak")} → {trial.nodes.get(h.current).def.title}</button> {h.changes.join(' / ')}</p>)}
    </details>
  </>
}

export default function Rehearsal({base,version}){
  const {t:tr}=useLanguage()
  const ref=useRef(null)
  const [trial,set]=useState(null),[error,warn]=useState(false),[busy,lock]=useState(false)
  async function open(){
    lock(true);warn(false)
    try{
      const snapshot=await api(base+'/story/rehearsal')
      if(!ref.current||ref.current.closest('[inert],[hidden]')||document.querySelector('dialog[open]'))return
      set(startTrial(snapshot));ref.current.showModal()
    }catch{warn(true)}
    finally{lock(false)}
  }
  return <>
    <button onClick={open} disabled={busy}>{busy?tr("Učitavam kopiju…"):tr("Pokreni simulaciju")}</button>
    {error&&<p role="alert">{tr("Kopija priče nije dostupna. Provjeri vezu i ovlasti.")}</p>}
    <dialog ref={ref} className="quickDM trialDM" aria-label={tr("Simulacija priče")} onClose={()=>set(null)}>
      <nav><strong>{tr("SIMULACIJA · SAMO DM")}</strong><button className="alt" onClick={()=>ref.current.close()}>{tr("Završi probu")}</button></nav>
      <p>{tr("Privatna kopija priče. Igrači ne vide probu. Zatvaranjem ili tipkom Esc brišeš probne korake.")}</p>
      {trial&&<Run trial={trial} version={version}/>}
    </dialog>
  </>
}
