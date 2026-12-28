import {useLanguage} from '../language.jsx'
import React,{useEffect,useRef,useState} from 'react'

const initial={x:0,y:0,z:1}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
function gesture([a,b=a]){
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
}

export default function MapViewport({children,interactive,style}){
  const {t:tr}=useLanguage()
  const frame=useRef(null), fingers=useRef(new Map()), dragged=useRef(false)
  const [{x,y,z},set]=useState(initial)
  // Store offsets as fractions of the viewport so resizing preserves the view.
  function change(factor,from={x:.5,y:.5},to=from){
    set(old=>{
      const z=clamp(old.z*factor,1,5)
      const axis=k=>clamp(to[k]-(from[k]-old[k])*z/old.z,1-z,0)
      return {x:axis('x'),y:axis('y'),z}
    })
  }
  useEffect(()=>{
    const el=frame.current
    if(!interactive)return
    function wheel(e){
      if(e.ctrlKey||!e.deltaY)return
      e.preventDefault()
      const r=el.getBoundingClientRect()
      change(e.deltaY<0?1.25:.8,{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height})
    }
    el.addEventListener('wheel',wheel,{passive:false})
    return ()=>el.removeEventListener('wheel',wheel)
  },[interactive])
  if(!interactive)return <div style={style}>{children}</div>
  const pointers=fingers.current
  function start(e){
    if(e.button!==0||pointers.size>=2)return
    dragged.current=pointers.size>0
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    e.target.setPointerCapture(e.pointerId)
  }
  function move(e){
    const last=pointers.get(e.pointerId)
    if(!last)return
    if(!dragged.current&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<5)return
    dragged.current=true
    const before=gesture([...pointers.values()])
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const after=gesture([...pointers.values()])
    const r=frame.current.getBoundingClientRect()
    const local=p=>({x:(p.x-r.left)/r.width,y:(p.y-r.top)/r.height})
    change(before.d?after.d/before.d:1,local(before),local(after))
  }
  const end=e=>pointers.delete(e.pointerId)
  return <>
    <div className="mapZoom" style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
      <button aria-label={tr("Umanji kartu")} disabled={z<=1} onClick={()=>change(.8)}>−</button>
      <output>{Math.round(z*100)}%</output>
      <button aria-label={tr("Povećaj kartu")} disabled={z>=5} onClick={()=>change(1.25)}>+</button>
      <button className="alt" onClick={()=>set(initial)}>{tr("Cijela karta")}</button>
    </div>
    <small>{tr("Zumiraj kotačićem ili s dva prsta. Povuci za pomicanje.")}</small>
    <div className="mapFrame" ref={frame} style={{...style,overflow:'hidden',touchAction:'none',userSelect:'none',cursor:z>1?'grab':'auto'}}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      onLostPointerCapture={end} onDragStart={e=>e.preventDefault()}
      onClickCapture={e=>{if(dragged.current)e.stopPropagation()}}>
      <div style={{position:'absolute',inset:0,transformOrigin:'0 0',transform:`translate(${x*100}%,${y*100}%) scale(${z})`}}>{children}</div>
    </div>
  </>
}
