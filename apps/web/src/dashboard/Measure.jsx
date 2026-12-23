import {useLanguage} from '../language.jsx'
import React from 'react'
import {area,measure} from '../../../server/src/maps/geometry.mjs'

const modes={distance:'Kretanje',circle:'Krug',cone:'Stožac',line:'Linija',square:'Kvadrat',ring:'Prsten'}
const fmt=n=>Number(n.toFixed(2))

export function MeasureTools({plan,begin,map}){
  const {t:tr}=useLanguage()
  if(!plan)return <button onClick={()=>begin({measure:true,version:map.version,shape:'distance'})}>{tr("Mjerenje i efekti")}</button>
  return <fieldset style={{minWidth:0}}>
    <legend>{tr("Privatno mjerenje")}</legend>
    {plan.version!==map.version?<p role="alert">{tr("Karta se promijenila. Ponovi mjerenje.")}</p>:<>
      <label>{tr("Način mjerenja")}<select value={plan.shape} onChange={e=>begin({...plan,shape:e.target.value})}>
        {Object.entries(modes).map(([id,name])=><option key={id} value={id}>{tr(name)}</option>)}
      </select></label>
      <small>{tr("Povuci od početnog polja do cilja. Stožac ima kut 90°, linija i prsten širinu jednog polja. Pregled uključuje skrivene tokene.")}</small>
    </>}
    <button className="alt" onClick={()=>begin(null)}>{tr("Završi mjerenje")}</button>
  </fieldset>
}

export function previewMeasurement(map,shape,a,b,tr){
  if(!shape||!a||!b)return null
  const m=map.editor
  const unit=' '+map.unit
  if(shape==='distance'){
    const distance=measure(m,[a,b])
    let text=tr('Udaljenost')+' · '+fmt(distance)+unit
    try{measure(m,[a,b],()=>true)}catch(error){
      if(error.statusCode!==409)throw error
      text+=' · '+tr('Prepreka na putu')
    }
    for(const t of map.tokens){
      if(Math.floor(t.x)!==a.x||Math.floor(t.y)!==a.y||t.remaining==null)continue
      text+=' · '+t.label+' '+tr('ima')+' '+fmt(t.remaining)+unit+' ('+tr(distance>t.remaining?'izvan dometa':'u dometu')+')'
    }
    return {text}
  }
  const hex=m.grid==='hex',dy=b.y-a.y
  const x=b.x-a.x+(hex?dy/2:0),y=hex?dy*Math.sqrt(3)/2:dy
  const r=shape==='square'?Math.max(Math.abs(x),Math.abs(y)):Math.hypot(x,y)
  const angle=(Math.atan2(y,x)*180/Math.PI+360)%360
  const radius=r*m.scale
  if(radius>10000)return {text:tr('Odaberi područje do 10 000')+unit+'.'}
  const inside=area(m,{shape,origin:a,radius,angle,inner:Math.max(0,radius-m.scale)})
  const hits=map.tokens.filter(inside)
  const size=shape==='line'?'Duljina':shape==='square'?'Polovica stranice':'Polumjer'
  return {r,angle,hex,hits,text:tr(size)+' · '+fmt(radius)+unit+' · '+tr('Obuhvaćeni tokeni')+' ('+hits.length+') · '+(hits.map(t=>t.label).join(', ')||tr('nema'))}
}

export function MeasureOverlay({result,shape,a,b}){
  if(!result)return null
  const {r,angle,hex,hits}=result
  const h=r/Math.SQRT2
  return <g pointerEvents="none" stroke="#ffe075" strokeWidth=".065" fill="#ffcf4138">
    {hits&&<g transform={'translate('+(a.x+.5)+' '+(a.y+.5)+')'+(hex?' matrix(1 0 -0.57735027 1.15470054 0 0)':'')}>
      {shape==='circle'&&<circle r={r}/>}
      {shape==='ring'&&<circle r={r-Math.min(1,r)/2} stroke="#ffcf4188" strokeWidth={Math.min(1,r)} fill="none"/>}
      {shape==='square'&&<rect x={-r} y={-r} width={2*r} height={2*r}/>}
      <g transform={'rotate('+angle+')'}>
        {shape==='line'&&<rect y={-.5} width={r} height="1"/>}
        {shape==='cone'&&<path d={['M',0,0,'L',h,-h,'A',r,r,0,0,1,h,h,'Z'].join(' ')}/>}
      </g>
    </g>}
    <line x1={a.x+.5} y1={a.y+.5} x2={b.x+.5} y2={b.y+.5} strokeDasharray=".2 .1"/>
    {[a,b].map((p,i)=><circle key={i} cx={p.x+.5} cy={p.y+.5} r=".11" fill="#ffe075"/>)}
    {hits?.map(t=><circle key={t.id} cx={t.x+.5} cy={t.y+.5} r=".47" fill="none"/>)}
  </g>
}
