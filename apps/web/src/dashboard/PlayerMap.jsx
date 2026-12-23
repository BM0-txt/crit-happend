import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'
import {Visual} from './Visual.jsx'

export function PlayerMap({base}){
  const {t}=useLanguage()
  const [visual,error,refresh]=usePoll(async()=>{
    const visual=await api(base+'/maps?current=1')
    return visual.map?visual:null
  },base,2000,false,'map-refresh')
  if(error)return <p role="alert">{t('Karta trenutačno nije dostupna.')}</p>
  if(!visual)return null
  return <section className="playerMap" style={{display:'block',minWidth:0,width:'100%',overflowWrap:'anywhere'}}>
    <h3>{t('Karta ·')} {visual.map.title}</h3>
    <Visual key={visual.map.id} base={base} visual={visual} interactive
      playerControls={props=><Moves {...props} base={base} map={visual.map} refresh={refresh}/>}/>
  </section>
}

function Moves({base,map,plan,begin,destination,refresh}){
  const {t}=useLanguage()
  const [busy,lock]=useState(false)
  const [message,say]=useState('')
  const [sent,track]=useState(null)
  const mine=map.tokens.filter(t=>t.controlled&&!t.dead)
  const token=mine.find(t=>t.id===plan?.id)
  const previous=mine.find(t=>t.id===sent?.id)
  const valid=token&&map.version===plan.version
  async function move(){
    if(!valid||busy||!destination)return
    lock(true)
    try{
      const reply=await api(base+'/maps/'+encodeURIComponent(map.id),'POST',{
        action:'move',version:plan.version,id:token.id,points:[destination],
        actionId:crypto.getRandomValues(new Uint32Array(4)).join('-')
      })
      if(reply.pending)track({id:token.id,...destination,version:reply.version})
      else say('Pomak spremljen.')
    }catch{say('Pomak nije potvrđen. Provjeri kartu, putanju i red poteza.')}
    finally{begin(null);lock(false);refresh()}
  }
  return <div>
    {message&&<p role="status">{t(message)}</p>}
    {previous&&!previous.pending&&map.version>=sent.version&&<p role="status">
      {previous.x===sent.x&&previous.y===sent.y?t('Token je na traženom polju.'):t('Zahtjev je zatvoren bez pomaka na traženo polje.')}
    </p>}
    {plan?<fieldset disabled={busy}>
      {!valid?<p>{t('Karta se promijenila. Ponovi odabir.')}</p>:<>
        <p>{t('Odaberi polje ·')} {destination?(destination.x+1)+', '+(destination.y+1):'—'}</p>
        <button disabled={!destination||(destination.x===token.x&&destination.y===token.y)} onClick={move}>
          {token.policy==='approval'?t('Zatraži pomak'):t('Potvrdi pomak')}
        </button>
      </>}
      <button onClick={()=>begin(null)}>{t('Odustani')}</button>
    </fieldset>:mine.map(unit=><div key={unit.id}>
      {unit.pending?<p>{t('Čeka se DM ·')} {unit.label} → {unit.pending.x+1}, {unit.pending.y+1}</p>:
        unit.policy==='locked'||map.layers.tokens?.locked?<small>{unit.label} {t('· Kretanje zaključano')}</small>:
        <button onClick={()=>{say('');track(null);begin({id:unit.id,version:map.version})}}>{t('Pomakni')} {unit.label}</button>}
    </div>)}
  </div>
}
