import React,{useRef,useState} from 'react'
import {useLanguage} from '../language.jsx'
import {EffectLabel} from './EffectLabel.jsx'
import Inventory from './Inventory.jsx'
import {portraits} from './saintArt.js'

export function Portrait({s,row,base,refresh}){
  const {lang,t}=useLanguage()
  const ref=useRef(null)
  const [open,setOpen]=useState(false)
  const label=lang==='hr'?'Lik i oprema':'Character and gear'
  return <>
    <button className="docPortrait" aria-label={label} aria-haspopup="dialog"
      onClick={()=>{setOpen(true);ref.current.showModal()}}>
      <img src={portraits[row.id]} alt={row.id}/><span>{label} ↗</span>
    </button>
    <dialog className="docInspector" ref={ref} aria-label={label} onClose={()=>setOpen(false)}>
      <header><strong>{s.nickname||s.name} · {label}</strong>
        <button autoFocus onClick={()=>ref.current.close()}>{t('Zatvori')} ×</button></header>
      {open&&<Inventory inspector base={base} row={row} refresh={refresh}/>}
    </dialog>
  </>
}

export function Vitals({s,turn,battle,dice,id,children}){
  const {t,lang}=useLanguage()
  const hr=lang==='hr'
  const unit=turn&&battle.fight.units.find(u=>u.id===id&&u.controlled)
  const paused=turn&&(!battle.active||battle.fight.status==='paused')
  const effects=turn?.effects??unit?.statuses??[]
  return <aside className="docVitals">
    <strong>HP {s.hp} / {s.maxHp}</strong>
    <progress max={s.maxHp||1} value={s.hp||0}/>
    {!!s.tempHp&&<div>{t('Privremeni HP')} +{s.tempHp}</div>}
    {dice}
    <dl>{[['AC',s.ac],[t('Inicijativa'),s.initiative],[t('Brzina'),turn?.speed??s.speed],[t('Razina'),s.level],['XP',s.xp]].map(([k,v])=>v!=null&&<div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    {children}
    {turn&&<>
      <strong>{t('Runda')} {battle.fight.round} · {t(paused?'Pauza':unit.current?'Tvoj potez':'Cekas potez')}</strong>
      {Object.entries({action:'Akcija',bonus:'Bonus akcija',reaction:'Reakcija'}).map(([k,label])=>
        <p key={k}>{!paused&&!turn.blocked&&turn[k]&&(unit.current||k==='reaction')?'✓':'—'} {t(label)}</p>)}
    </>}
    <h4>{t('Aktivni efekti')}</h4>
    {effects.map((e,i)=><p key={i}><EffectLabel effect={e}/></p>)}
    {s.conditions?.map((c,i)=><p key={i}>{c}</p>)}
    {!effects.length&&!s.conditions?.length&&<small>{hr?'Nema aktivnih efekata':'No active effects'}</small>}
  </aside>
}

export function DocStory({s,id}){
  const {lang,t}=useLanguage()
  const hr=lang==='hr'
  return <div className="docStory">
    <img src={portraits[id]} alt={s.name||id}/>
    <div>
      <small>{s.background}</small>
      <h3>{s.nickname||s.name||id}</h3>
      <p>{[s.species,s.className,s.level!=null&&t('Razina')+' '+s.level].filter(Boolean).join(' · ')}</p>
      {s.description&&<><h4>{hr?'Biografija':'Biography'}</h4><p>{s.description}</p></>}
      {s.motivation&&<><h4>{hr?'Motivacija':'Motivation'}</h4><p>{s.motivation}</p></>}
      {!s.description&&!s.motivation&&<p>{t('Jos nema opisa.')}</p>}
    </div>
  </div>
}
