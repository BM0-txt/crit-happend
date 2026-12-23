import React from 'react'
import {useLanguage} from '../language.jsx'

export default function AttackResult({attack,summary=false}){
  const {t,sheetText}=useLanguage()
  const [check,damage]=attack.rolls
  return <section className="attackResult">
    <strong>{sheetText('Fire Bolt: +5, 1d10 fire, 120 ft').split(':')[0]} → {attack.target}</strong>
    <div>{t(attack.critical?'Kritični pogodak':attack.hit?'Pogodak':'Promašaj')}</div>
    {summary&&<div>{check.formula} · {check.terms[0].dice[0]} + 5{check.bless?' + '+check.bless+' (Bless)':''} = {check.total}</div>}
    {damage&&<div>{t('Vatrena šteta')} · {damage.total} ({damage.formula}) · {t('Štetu primjenjuje DM.')}</div>}
  </section>
}
