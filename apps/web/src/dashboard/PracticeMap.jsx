import React,{useEffect,useRef,useState} from 'react'
import {api} from './api.js'
import {useLanguage} from '../language.jsx'
import {ImageView} from './Visual.jsx'

import {practiceRange,provokes} from './practiceRange.mjs'

const initial=[[23,52],[72,38],[42,72],[46,30]]
const arrows={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}
const clamp=(v,min)=>Math.max(min,Math.min(100-min,v))


export function usePracticeRange(board,units,index,selected,reach){
  const id=board.story.nodes.find(n=>n.id===board.story.current)?.def.mapId
  const [loaded,setMap]=useState(null)
  useEffect(()=>{
    let stale=false
    setMap(null)
    if(id)api(board.base+'/maps/'+encodeURIComponent(id))
      .then(data=>{if(!stale)setMap({id,data})}).catch(()=>{})
    return ()=>{stale=true}
  },[board.base,id])
  const map=loaded?.id===id?loaded?.data:null
  return {map,...practiceRange(map,units[index].position||initial[index],units[selected].position||initial[selected],reach)}
}

export default function PracticeMap({board,units,selected,select,index,paused,patch,result,canAttack,range,opportunity}){
  const {lang}=useLanguage()
  const scene=board.story.nodes.find(n=>n.id===board.story.current)
  const id=scene?.def.mapId
  const map=range.map
  const [aspect,setAspect]=useState(null)
  const drag=useRef(null)
  const arrowId=React.useId()
  const [impact,showImpact]=useState(null)
  useEffect(()=>{
    showImpact(result)
    if(!result)return
    const timeout=setTimeout(()=>showImpact(null),2400)
    return ()=>clearTimeout(timeout)
  },[result])
  const hit=impact&&impact===result&&impact.target===selected?impact:null
  const aiming=canAttack||!!hit
  const [ax,ay]=units[index].position||initial[index]
  const [tx,ty]=units[selected].position||initial[selected]
  const tone=!hit?(range.inside?'aim':'far'):hit.critical?'critical':hit.hit?'hit':'miss'
  const image=map?.background?map:map?.asset&&board.assets.find(a=>a.asset===map.asset)
  const actor=units[index],en=lang==='en'
  const budget=actor.speed*(actor.tactic==='Dash'?2:1)
  const remaining=Number((budget-(actor.moved||0)).toFixed(6))
  const [blocked,warn]=useState(false)
  const [preview,show]=useState(null)
  const moving=!paused&&actor.hp>0
  useEffect(()=>{
    if(!blocked)return
    const timeout=setTimeout(()=>warn(false),2000)
    return ()=>clearTimeout(timeout)
  },[blocked])
  // While dragging, outline reachable cells from the original position.
  const steps=remaining/range.scale
  const overlay=preview?practiceRange(map,[ax,ay],preview.position,map?.editor?.grid==='free'?steps:Math.floor(steps+1e-8)):range
  useEffect(()=>{drag.current=null;show(null);warn(false)},[index,paused,map])
  function attempt(start,x,y){
    const position=[clamp(x,10),clamp(y,20)]
    const cost=practiceRange(map,start,position,1).distance
    return {position,cost,valid:cost<=remaining&&remaining>0}
  }
  function commit(start,plan){
    if(!moving||!plan)return
    warn(!plan.valid)
    if(!plan.valid||start.every((v,i)=>v===plan.position[i]))return
    const moved=actor.moved||0
    let hp=actor.hp,reacted=false
    for(const [i,enemy] of units.entries()){
      if((index===1)===(i===1)||!provokes(map,start,plan.position,enemy.position||initial[i],actor,enemy))continue
      const after=opportunity(i,hp)
      if(after===null)continue
      reacted=true
      hp=after
      if(!hp){patch(index,{hp,tactic:null,undoMove:null});return}
    }
    patch(index,{hp,position:plan.position,moved:Number((moved+plan.cost).toFixed(6)),undoMove:reacted?null:{position:start,moved}})
  }
  function stop(){
    drag.current=null
    show(null)
  }
  const format=n=>Number(n.toFixed(2))+' '+range.unit
  return <div className="practiceField">
    <div className="practiceMat">
    <div className="practiceTerrain" style={aspect?{aspectRatio:aspect,width:'min(100%, '+(100*aspect)+'cqh)',height:'auto'}:undefined}
      onLoadCapture={e=>{if(e.target.naturalHeight)setAspect(e.target.naturalWidth/e.target.naturalHeight)}}>
      {image&&<ImageView dm base={board.base} image={image} key={id}/>}
      {moving&&(preview||actor.action)&&<svg className="practiceReach" data-moving={!!preview} aria-hidden="true"
        viewBox={'0 0 '+range.width+' '+range.height} preserveAspectRatio="none">
        {overlay.circle?<circle {...overlay.circle}/>:<polygon points={overlay.area}/>}
      </svg>}
      {aiming&&<svg className="practiceAim" aria-hidden="true" data-tone={tone}>
        <defs><marker id={arrowId} markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" refX="7" refY="7" orient="auto">
          <path d="M1 1L13 7L1 13L4 7Z" fill="currentColor"/>
        </marker></defs>
        <line x1={ax+'%'} y1={ay+'%'} x2={tx+'%'} y2={ty+'%'} stroke="currentColor" strokeWidth="2" strokeDasharray={hit?undefined:'6 4'}/>
        <line x1={ax+'%'} y1={ay+'%'} x2={(ax+tx)/2+'%'} y2={(ay+ty)/2+'%'} markerEnd={'url(#'+arrowId+')'}/>
      </svg>}
      {hit&&<div className="practiceImpact" aria-hidden="true" data-tone={tone}
        style={{left:'clamp(54px, '+tx+'%, 100% - 54px)',top:ty+'%',marginTop:ty<36?28:-68}}>
        {hit.hit?(hit.critical?'CRIT ':'')+'−'+(hit.hp-hit.remaining)+' HP':lang==='en'?'Miss':'Promašaj'}
      </div>}
      {units.map((u,i)=>{
        const [x,y]=i===index&&preview?preview.position:(u.position||initial[i])
        return <button type="button" className="practiceToken" key={i} data-enemy={i===1}
          data-tactic={u.tactic||undefined} data-invalid={i===index&&!!preview&&!preview.valid} data-target={aiming&&selected===i} data-turn={index===i} aria-pressed={selected===i} aria-label={u.id+' '+u.hp+' HP'}
          style={{left:x+'%',top:y+'%'}}
          onClick={()=>select(i)}
          onPointerDown={e=>{
            if(!e.isPrimary||e.button!==0)return
            select(i)
            if(!moving||i!==index)return
            warn(false)
            const el=e.currentTarget
            el.setPointerCapture(e.pointerId)
            drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,start:[x,y]}
          }}
          onPointerMove={e=>{
            const d=drag.current
            if(paused||d?.id!==e.pointerId||!e.currentTarget.hasPointerCapture(e.pointerId))return
            const r=e.currentTarget.parentElement.getBoundingClientRect()
            d.plan=attempt(d.start,d.start[0]+100*(e.clientX-d.x)/r.width,d.start[1]+100*(e.clientY-d.y)/r.height)
            show(d.plan)
          }}
          onPointerUp={e=>{
            const d=drag.current
            if(d?.id!==e.pointerId)return
            commit(d.start,d.plan)
            stop()
          }}
          onPointerCancel={stop}
          onLostPointerCapture={stop}
          onKeyDown={e=>{
            const delta=arrows[e.key]
            if(!delta||!moving||index!==i||drag.current)return
            e.preventDefault()
            commit([x,y],attempt([x,y],x+delta[0]*50/range.width,y+delta[1]*50/range.height))
          }}>
          <span>{i===1?'Helix':u.id}</span>{u.tactic&&<em>{u.tactic}</em>}{u.hp||'×'}
        </button>
      })}
    </div>
    </div>
    <div className="practiceMovement">
      <span>{actor.id} · {en?'Movement left':'Preostalo kretanje'} <strong>{format(remaining)} / {format(budget)}</strong></span>
      <button type="button" className="alt" disabled={paused||!actor.undoMove||!!preview}
        onClick={()=>{patch(index,{...actor.undoMove,undoMove:null});warn(false)}}>{en?'Undo move':'Poništi pomak'}</button>
    </div>
    <p role="status">{range.estimated&&(en?'* Sample scale · 5 ft per cell. ':'* Probno mjerilo · 5 ft po polju. ')}
      {paused?(en?'Paused':'Pauza'):!actor.hp?(en?'Unconscious':'Bez svijesti'):
       (preview?!preview.valid:blocked)?(en?'Not enough movement.':'Nema dovoljno kretanja.'):
       preview?(en?'Move cost · ':'Cijena pomaka · ')+format(preview.cost):
       remaining===0?(en?'No movement left.':'Kretanje je potrošeno.'):
       (en?'Drag the gold token or use the arrow keys.':'Povuci zlatno označen token ili ga pomakni strelicama.')}
    </p>
  </div>
}
