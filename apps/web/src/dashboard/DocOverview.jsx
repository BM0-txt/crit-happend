import React from 'react'
import {useLanguage} from '../language.jsx'

const help={
 str:['Snaga za podizanje i guranje.','Strength for lifting and pushing.'],
 dex:['Spretnost za ravnotežu i izbjegavanje zamki.','Dexterity for balance and dodging traps.'],
 con:['Izdržljivost protiv otrova i za koncentraciju.','Constitution to resist poison and maintain concentration.'],
 int:['Inteligencija za znanje i zaključivanje.','Intelligence for knowledge and reasoning.'],
 wis:['Mudrost za opažanje i procjenu ljudi.','Wisdom for awareness and reading people.'],
 cha:['Karizma za utjecaj na druge.','Charisma for influencing others.'],
 Medicine:['Procijeni ozljedu ili stabiliziraj saveznika.','Assess an injury or stabilize an ally.'],
 Insight:['Procijeni tuđe namjere.','Read someone’s intentions.'],
 Religion:['Prisjeti se obreda i svetih simbola.','Recall rites and sacred symbols.'],
 Persuasion:['Uvjeri sugovornika.','Convince someone.']
}
export default function DocOverview({sheet,option,rail}){
  const {lang,t,sheetText}=useLanguage()
  const hr=lang==='hr',stats=Object.entries(sheet.stats||{}),skills=Object.entries(sheet.skills||{})
  const hint=k=>help[k]?.[hr?0:1]||''
  const passive=[['Perception','wis'],['Insight','wis'],['Investigation','int']]
  if(rail)return <>
    <h4>{t('Atributi')}</h4>
    <div className="docChecks">{stats.map(([k,v])=>option('stat',k,v,false,hint(k)))}</div>
    <h4>{hr?'Bacanja za spašavanje':'Saving throws'}</h4>
    <div className="docChecks">{stats.map(([k,v])=>option('stat',k,v,true,(hr?'Obrana od učinka. ':'Resist an effect. ')+hint(k)))}</div>
  </>
  return <>
    <h4>{t('Vjestine')}</h4>
    <div className="docChecks docSkills">{skills.map(([k,v])=>option('skill',k,v,false,hint(k)))}</div>
    <h4>{hr?'Pasivne provjere':'Passive checks'}</h4>
    <div className="docChecks docPassive">{passive.map(([name,key])=>{
      const bonus=sheet.skills?.[name]??Math.floor((sheet.stats?.[key]-10)/2)
      return Number.isFinite(bonus)&&<div key={name} title={'10 + ('+bonus+')'}>{sheetText(name)} <strong>{10+bonus}</strong></div>
    })}</div>
    <details><summary>{hr?'Kako se bacaju provjere?':'How do checks work?'}</summary>
      <p>{hr?'Odaberi atribut, spašavanje ili vještinu. Ispod odaberi vidljivost i baci d20. Bonus se dodaje automatski. Pasivna provjera koristi 10 umjesto bacanja.':'Choose an ability, save or skill. Set visibility below and roll a d20. Bonuses apply automatically. Passive checks use 10 instead of a roll.'}</p>
      {[...stats,...skills].map(([k])=>hint(k)&&<p key={k}>{sheetText(k.length===3?k.toUpperCase():k)} · {hint(k)}</p>)}
    </details>
  </>
}
