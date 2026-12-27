import React from 'react'
import {segmentDistance} from '../../../../packages/shared/mapMovement.js'

const cell=({x,y})=>Math.floor(x)+','+Math.floor(y)
export function movementRange(map,token,remaining){
  if(!token||!map.grid||remaining==null)return null
  const obstacles=new Set(map.objects.filter(o=>o.blocked).map(cell))
  const clear=p=>!obstacles.has(cell(p))&&(!map.fog||map.cells[cell(p)]==='visible')
  const permits=p=>{
    const distance=segmentDistance(map,token,p,clear)
    return distance!==null&&Math.round(distance*1e6)/1e6<=remaining
  }
  const radius=Math.ceil(remaining/map.scale)
  const left=Math.max(0,Math.floor(token.x-radius)),right=Math.min(Math.ceil(map.width)-1,Math.ceil(token.x+radius))
  const top=Math.max(0,Math.floor(token.y-radius)),bottom=Math.min(Math.ceil(map.height)-1,Math.ceil(token.y+radius))
  // On oversized maps keep exact target validation without drawing thousands of tiles.
  if((right-left+1)*(bottom-top+1)>16000)return {permits,path:null}
  const tiles=[]
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    if(x===token.x&&y===token.y)continue
    if(permits({x,y}))tiles.push('M'+x+' '+y+'h1v1h-1Z')
  }
  return {permits,path:tiles.join('')}
}

export function MovementOverlay({token,range,destination}){
  const valid=destination&&range?.permits(destination)
  const color=!range?'#fbd287':valid?'#85ffdb':'#ff777d'
  const route=destination?'M'+(token.x+.5)+' '+(token.y+.5)+'L'+(destination.x+.5)+' '+(destination.y+.5):''
  return <g pointerEvents="none" aria-hidden="true">
    {range?.path&&<path className="reachableTiles" d={range.path} fill="#24ebc5" fillOpacity=".19" stroke="#76ffe4" strokeOpacity=".44" strokeWidth=".035"/>}
    <rect x={token.x} y={token.y} width="1" height="1" rx=".15" fill="none" stroke="#fff" strokeWidth=".09"/>
    {destination&&<g className="movePath" data-allowed={range?!!valid:undefined}>
      <path d={route} stroke="#041824" strokeWidth=".22" strokeLinecap="round"/>
      <path d={route} stroke={color} strokeWidth=".12" strokeDasharray=".29 .14" strokeLinecap="round"/>
      <rect {...destination} width="1" height="1" rx=".12" fill={color} fillOpacity=".45" stroke={color} strokeWidth=".11"/>
      {!valid&&range&&<path d={'M'+(destination.x+.2)+' '+(destination.y+.2)+'l.6 .6m0-.6l-.6 .6'} stroke="white" strokeWidth=".1"/>}
    </g>}
  </g>
}
