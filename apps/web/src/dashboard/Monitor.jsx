import {useLanguage} from '../language.jsx'
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {panels} from './layout.mjs'

// Keep the same React tree and DOM nodes when changing monitors.
export default function Monitor({id,children,covered,visible,scale}){
  const {t:tr}=useLanguage()
  const home=useRef(null)
  const [host]=useState(()=>document.createElement('div'))
  const [popup,setPopup]=useState(null)
  const [blocked,setBlocked]=useState(false)
  useLayoutEffect(()=>{
    home.current.appendChild(host)
    return ()=>host.remove()
  },[host])
  useLayoutEffect(()=>{
    if(!popup)return
    const dock=()=>setPopup(null)
    const close=()=>popup.close()
    const escape=e=>{if(e.key==='Escape'&&!popup.document.querySelector('dialog[open]'))dock()}
    const root=popup.document.createElement('main')
    root.className='dm'
    root.style.cssText='padding:12px;width:95vw;margin:auto'
    root.appendChild(host)
    popup.document.body.appendChild(root)
    popup.addEventListener('pagehide',dock)
    popup.addEventListener('keydown',escape)
    window.addEventListener('pagehide',close)
    return ()=>{
      window.removeEventListener('pagehide',close)
      popup.removeEventListener('pagehide',dock)
      popup.removeEventListener('keydown',escape)
      home.current?.appendChild(host)
      close()
    }
  },[popup,host])
  useLayoutEffect(()=>{
    if(!popup)return
    if(covered||!visible){setPopup(null);return}
    host.style.zoom=String(scale/100)
    return ()=>{host.style.zoom=''}
  },[popup,covered,visible,scale,host])
  function open(){
    const win=window.open('','_blank','popup,width=940,height=800')
    if(!win){setBlocked(true);return}
    win.document.title='DM · '+panels[id]
    for(const style of document.querySelectorAll('style,link[rel="stylesheet"]'))win.document.head.appendChild(style.cloneNode(true))
    win.document.body.style.cssText='display:block;background:#080912;color:#eef3ff;margin:0'
    setBlocked(false);setPopup(win)
  }
  return <>
    <div className="monitorBar">
      {popup?<><span>{panels[id]} {tr("· zaseban prozor")}</span><button className="alt" onClick={()=>setPopup(null)}>{tr("Vrati panel")}</button></>:
        <button className="alt" aria-label={(tr("Odvoji ·")+" ")+panels[id]} onClick={open}>{tr("↗ Odvoji")}</button>}
    </div>
    {blocked&&<p role="alert">{tr("Preglednik je blokirao otvaranje prozora. Dopusti skočne prozore za ovu aplikaciju.")}</p>}
    <div ref={home}/>
    {createPortal(<>{popup&&<button className="alt" onClick={()=>setPopup(null)}>{tr("Vrati na Dashboard")}</button>}{children}</>,host)}
  </>
}
