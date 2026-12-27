import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'
import {Visual} from './Visual.jsx'

export function PlayerMap({base,embedded,movement}){
  const {t}=useLanguage()
  const [visual,error,refresh]=usePoll(async()=>{
    const visual=await api(base+'/maps?current=1')
    return visual.map?visual:null
  },base,2000,false,'map-refresh')
  if(error)return <p role="alert">{t('Karta trenutačno nije dostupna.')}</p>
  if(!visual)return embedded?<p>{t('Karta trenutacno nije dostupna.')}</p>:null
  const controlled=movement&&visual.map.tokens.filter(t=>t.controlled&&!t.dead&&t.character===movement.id)
  const initial=controlled?.length===1?controlled[0]:null
  return <section className="playerMap" style={{display:'block',minWidth:0,width:'100%',overflowWrap:'anywhere'}}>
    <h3>{t('Karta ·')} {visual.map.title}</h3>
    <Visual movement={movement} initialMove={initial&&!initial.pending&&initial.policy!=='locked'&&!visual.map.layers.tokens?.locked?{id:initial.id,version:visual.map.version}:null} key={visual.map.id} base={base} visual={visual} interactive
      playerControls={props=><Moves movement={movement} {...props} base={base} map={visual.map} refresh={refresh}/>}/>
  </section>
}

function Moves({movement,range,base,map,plan,begin,destination,refresh}){
  const {t}=useLanguage()
  const [busy,lock]=useState(false)
  const [message,say]=useState('')
  const [sent,track]=useState(null)
  const mine=map.tokens.filter(t=>t.controlled&&!t.dead&&(!movement||t.character===movement.id))
  const token=mine.find(t=>t.id===plan?.id)
  const previous=mine.find(t=>t.id===sent?.id)
  const valid=token&&map.version===plan.version
  const {lang}=useLanguage()
  const [preview,setPreview]=useState(null)
  const selected=movement&&valid&&destination&&(destination.x!==token.x||destination.y!==token.y)
  const path=base+'/maps/'+encodeURIComponent(map.id)
  const request=selected?JSON.stringify([path,map.version,token.id,token.x,token.y,destination.x,destination.y]):null
  React.useEffect(()=>{
    if(!request)return
    let cancelled=false
    const timer=setTimeout(()=>api(path+'/preview','POST',{action:'measure',points:[{x:token.x,y:token.y},destination]})
      .then(result=>{if(!cancelled)setPreview({request,...result})})
      .catch(()=>{if(!cancelled)setPreview({request,error:true})}),100)
    return ()=>{cancelled=true;clearTimeout(timer)}
  },[request])
  const distance=request&&preview?.request===request?preview.distance:null
  const obstructed=selected&&range&&distance!=null&&distance<=movement.remaining&&!range.permits(destination)
  const blocked=movement&&(obstructed||movement.disabled||distance==null||distance>movement.remaining)
  async function move(){
    if(blocked||!valid||busy||!destination)return
    lock(true)
    try{
      const reply=await api(base+'/maps/'+encodeURIComponent(map.id),'POST',{
        action:'move',version:plan.version,id:token.id,points:[destination],
        actionId:crypto.getRandomValues(new Uint32Array(4)).join('-')
      })
      if(reply.pending)track({id:token.id,...destination,version:reply.version})
      else say('Pomak spremljen.')
    }catch{say('Pomak nije potvrđen. Provjeri kartu, putanju i red poteza.')}
    finally{begin(null);lock(false);refresh();movement?.reload()}
  }
  return <div>
    {movement&&!mine.length&&<p>{lang==='hr'?'Na ovoj karti nema dostupnog tokena za odabrani lik.':'No character token available on this map.'}</p>}
    {movement?.disabled&&<p>{lang==='hr'?'Kretanje trenutačno nije dostupno.':'Movement is unavailable.'}</p>}
    {message&&<p role="status">{t(message)}</p>}
    {previous&&!previous.pending&&map.version>=sent.version&&<p role="status">
      {previous.x===sent.x&&previous.y===sent.y?t('Token je na traženom polju.'):t('Zahtjev je zatvoren bez pomaka na traženo polje.')}
    </p>}
    {plan?<fieldset disabled={busy}>
      {!valid?<p>{t('Karta se promijenila. Ponovi odabir.')}</p>:<>
        <p>{t('Odaberi polje ·')} {destination?(destination.x+1)+', '+(destination.y+1):'—'}</p>
        {range?.path&&!request&&<span className="moveLegend">{lang==='hr'?'Izravni doseg · odaberi zeleno polje':'Direct range · select a green space'}</span>}
        {request&&<p role="status">{obstructed?(lang==='hr'?'Put je blokiran. Odaberi drugo polje.':'Path blocked. Choose another space.'):distance==null?(preview?.request===request&&preview.error?(lang==='hr'?'Odaberi drugo polje.':'Choose another space.'):'…'):
          distance>movement.remaining?(lang==='hr'?'Izvan dosega':'Out of range')+' · '+distance+' ft':
          (lang==='hr'?'Pomak':'Move')+' '+distance+' ft · '+(lang==='hr'?'Ostaje':'Remaining')+' '+Number((movement.remaining-distance).toFixed(6))+' ft'}</p>}
        <button disabled={blocked||!destination||(destination.x===token.x&&destination.y===token.y)} onClick={move}>
          {token.policy==='approval'?t('Zatraži pomak'):t('Potvrdi pomak')}
        </button>
      </>}
      <button onClick={()=>begin(null)}>{t('Odustani')}</button>
    </fieldset>:mine.map(unit=><div key={unit.id}>
      {unit.pending?<p>{t('Čeka se DM ·')} {unit.label} → {unit.pending.x+1}, {unit.pending.y+1}</p>:
        unit.policy==='locked'||map.layers.tokens?.locked?<small>{unit.label} {t('· Kretanje zaključano')}</small>:
        <button disabled={movement?.disabled} onClick={()=>{say('');track(null);begin({id:unit.id,version:map.version})}}>{t('Pomakni')} {unit.label}</button>}
    </div>)}
  </div>
}
