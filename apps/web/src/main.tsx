import React,{useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {labels} from '../../../packages/i18n/ui.js'
import {mount} from './ui.js'
import './ui.css'
import styles from './App.module.css'
import Dashboard from './dashboard/Dashboard.jsx'
import {LanguageProvider} from './language.jsx'
import './checkboxes.css'
// LAN HTTP may expose getRandomValues without randomUUID.
if(!crypto.randomUUID)crypto.randomUUID=()=>{
 const bytes=crypto.getRandomValues(new Uint8Array(16))
 bytes[6]=(bytes[6]&15)|64
 bytes[8]=(bytes[8]&63)|128
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
 return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`
}
function App(){
 const ref=useRef<HTMLElement>(null)
 const [lang,setLang]=useState('hr')
 useLayoutEffect(()=>mount(ref.current,labels,setLang),[])
 return <><main className={styles.panel} ref={ref}/><a className="dm-link" href="?dm">{lang==='en'?'DM dashboard':'DM ploča'} →</a></>
}
const join=location.hash.startsWith('#join=')
// The first Wi-Fi launcher on port 4175 predates the trial marker.
const trial=document.documentElement.dataset.trial==='1'||(location.port==='4175'&&location.hostname!=='127.0.0.1')
// The hosted build has no local prototype page, so every address opens the dashboard.
const hosted=import.meta.env.VITE_HOSTED==='1'
createRoot(document.getElementById('root')!).render(location.search==='?dm'||join||trial||hosted?<LanguageProvider><Dashboard trial={trial}/></LanguageProvider>:<App/>)
