import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'

const names={ping:'Ping',arrow:'Strelica',line:'Linija',free:'Slobodna ruka',circle:'Krug',rectangle:'Pravokutnik',text:'Tekst'}

export function Mark({mark}){
  const {kind,color,points,text}=mark
  const a=points[0],b=points.at(-1)
  if(!a)return null
  const dx=b.x-a.x,dy=b.y-a.y
  return <g data-mark={kind} pointerEvents="none" transform={'translate('+(a.x+.5)+' '+(a.y+.5)+')'}
    stroke={color} fill="none" strokeWidth=".09" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={mark.private?'.18 .1':undefined}>
    {kind==='ping'&&<><circle r=".43"/><circle r=".19" fill={color}/></>}
    {kind==='text'&&<text stroke="#101426" strokeWidth=".06" paintOrder="stroke" fill={color} fontSize=".48" y=".15" textAnchor="middle">{text}</text>}
    {kind==='circle'&&<circle r={Math.hypot(dx,dy)}/>}
    {kind==='rectangle'&&<rect x={Math.min(0,dx)-.45} y={Math.min(0,dy)-.45} width={Math.abs(dx)+.9} height={Math.abs(dy)+.9}/>}
    {['line','arrow','free'].includes(kind)&&<polyline points={points.map(p=>(p.x-a.x)+','+(p.y-a.y)).join(' ')}/>}
    {kind==='arrow'&&<path transform={'translate('+dx+' '+dy+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')'} d="M-.35 -.22L0 0L-.35 .22"/>}
  </g>
}

export function DrawTools({map,base,dm,plan,begin,draft}){
  const {t:tr}=useLanguage()
  const [busy,lock]=useState(false),[message,say]=useState('')
  const layer=map.layers.drawings
  const allowed=layer&&!layer.locked&&(dm||map.drawing&&layer.visible)
  async function send(data){
    if(busy)return
    lock(true)
    try{
      await api(base+'/maps/'+encodeURIComponent(map.id),'POST',{...data,version:map.version,
        actionId:crypto.getRandomValues(new Uint32Array(4)).join('-')})
      begin(null)
      say(data.kind==='ping'?"Ping poslan.":"Promjena spremljena.")
    }catch{say("Provjeri ovlasti, vidljivost polja i verziju karte.")}
    finally{lock(false);window.dispatchEvent(new Event('game-refresh'))}
  }
  if(!allowed&&!plan&&!dm)return null
  const stale=plan&&plan.version!==map.version
  const valid=draft&&draft.points.length<=128&&(plan.kind==='text'?plan.text.trim().length>0:
    ['ping','rectangle'].includes(plan.kind)||draft.points.some(p=>p.x!==draft.points[0].x||p.y!==draft.points[0].y))
  return <fieldset disabled={busy} style={{minWidth:0}}>
    <legend>{tr("Oznake i crteži")}</legend>
    {message&&<small role="status">{tr(message)}</small>}
    {plan?<>{stale||!allowed?<p>{tr("Karta se promijenila. Ponovi odabir.")}</p>:<>
      <label>{tr("Alat za crtanje")}<select value={plan.kind} onChange={e=>begin({...plan,kind:e.target.value})}>
        {Object.entries(names).map(([v,n])=><option key={v} value={v}>{n}</option>)}
      </select></label>
      <label>{tr("Boja crteža")}<input type="color" value={plan.color} onChange={e=>begin({...plan,color:e.target.value})}/></label>
      <label><input type="checkbox" checked={plan.private} onChange={e=>begin({...plan,private:e.target.checked})}/> {tr("Samo za mene")}</label>
      {plan.kind==='text'&&<label>{tr("Tekst oznake")}<input maxLength={80} value={plan.text} onChange={e=>begin({...plan,text:e.target.value})}/></label>}
      <p>{['ping','text'].includes(plan.kind)?tr("Dodirni polje."):tr("Povuci po karti.")} {plan.kind==='ping'?tr("Ping traje 8 sekundi."):''}</p>
      {draft?.points.length>128&&<p>{tr("Odaberi kraći potez, do 128 točaka.")}</p>}
      <button disabled={!valid} onClick={()=>send({action:'draw',points:draft.points,kind:plan.kind,color:plan.color,
        private:plan.private,text:plan.kind==='text'?plan.text.trim():'',ttl:plan.kind==='ping'?8000:0})}>
        {plan.kind==='ping'?tr("Pošalji ping"):plan.private?tr("Spremi privatno"):tr("Podijeli crtež")}
      </button>
    </>}
    <button className="alt" onClick={()=>begin(null)}>{tr("Odustani")}</button></>:<>
      {dm&&<label><input type="checkbox" checked={map.drawing} onChange={e=>send({action:'layer',layer:'drawings',drawing:e.target.checked})}/> {tr("Dopusti igračima crtanje")}</label>}
      {allowed&&<button onClick={()=>{say('');begin({draw:true,version:map.version,kind:'ping',private:false,color:'#ffca54',text:''})}}>{tr("Ping i crtanje")}</button>}
      {allowed&&map.marks.filter(m=>m.canErase&&!m.expires).map(m=><div key={m.id}>
        {names[m.kind]} · {m.points[0].x+1}, {m.points[0].y+1} {m.private?'(privatno)':''} {m.text}
        <button className="alt" onClick={()=>send({action:'erase',id:m.id})}>{tr("Ukloni crtež")}</button>
      </div>)}
    </>}
  </fieldset>
}
