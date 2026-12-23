import React,{createContext,useContext,useLayoutEffect,useState} from 'react'
import {readLanguage,saveLanguage} from './ui.js'
import {english as dashboard} from '../../../packages/i18n/dashboard.js'
import {sheets} from '../../../packages/i18n/sheets.js'
import {panels} from '../../../packages/i18n/panels.js'
import {neonPowers} from '../../../packages/i18n/neonPowers.js'
import {powersHr,skillsHr} from '../../../packages/i18n/neonPowersHr.js'
const hrSheet={...powersHr,...skillsHr}
const english={...sheets,...dashboard,...panels,...neonPowers}

const Language=createContext(null)
export function LanguageProvider({children}){
  const [lang,setLang]=useState(readLanguage)
  useLayoutEffect(()=>saveLanguage(lang),[lang])
  const t=key=>lang==='en'&&Object.hasOwn(english,key)?english[key]:key
  const sheetText=key=>lang==='hr'&&Object.hasOwn(hrSheet,key)?hrSheet[key]:t(key)
  return <Language.Provider value={{lang,setLang,t,sheetText,locale:lang==='hr'?'hr-HR':'en-IE'}}>{children}</Language.Provider>
}
export const useLanguage=()=>useContext(Language)

// Keep the translation key or formatter until render, even across async requests.
export function useMessage(){
  const {t,sheetText}=useLanguage()
  const [message,setMessage]=useState('')
  const show=value=>setMessage(()=>value)
  return [typeof message==='function'?message(t,sheetText):t(message),show]
}
export function LanguageButton(){
  const {lang,setLang}=useLanguage()
  const next=lang==='hr'?'en':'hr'
  return <button type="button" id="lang" lang={next} title={next==='en'?'English':'Hrvatski'}
    onClick={()=>setLang(next)}>{next.toUpperCase()}</button>
}
