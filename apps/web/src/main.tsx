import React,{useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {labels} from '../../../packages/i18n/ui.js'
import {mount} from './ui.js'
import './ui.css'
import styles from './App.module.css'
function App(){
 const ref=useRef<HTMLElement>(null)
 useEffect(()=>mount(ref.current,labels),[])
 return <main className={styles.panel} ref={ref}/>
}
createRoot(document.getElementById('root')!).render(<App/>)
