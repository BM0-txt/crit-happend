import React from 'react'
import {useLanguage} from '../language.jsx'

export function EffectLabel({effect:e}){
  const {lang,t}=useLanguage()
  const armor=e.name==='MageArmor'
  const seconds=e.turns*6
  const time=[Math.floor(seconds/3600)+' h',Math.floor(seconds/60)%60+' min',seconds%60+' s']
    .filter(part=>!part.startsWith('0 ')).join(' ')
  const name=armor?(lang==='hr'?'Čarobni oklop':'Mage Armor'):e.name
  return <><span className="effectName">{name}</span> {armor
    ?(lang==='hr'?'· preostalo: ':'· time left: ')+time
    :t('· preostalo poteza:')+' '+e.turns}</>
}
