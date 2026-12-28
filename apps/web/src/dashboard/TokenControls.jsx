import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'

export default function TokenControls({base,map,refresh,plan,destination,begin}){
  const {t:tr}=useLanguage()
  const [cast]=usePoll(()=>api(base+'/characters'),base,30000)
  const [character,choose]=useState('')
  const [busy,lock]=useState(false)
  const [message,say]=useState('')
  const {tokens,pending}=map.editor
  const available=(cast||[]).filter(c=>!Object.values(tokens).some(t=>t.character===c.id))
  const selected=available.find(c=>c.id===character)
  const name=c=>c.sheet?.nickname||c.sheet?.name||c.id
  const start=data=>{say('');begin({...data,version:map.version})}
  async function save(data){
    if(busy)return
    lock(true)
    say('')
    try{
      await api(base+'/maps/'+encodeURIComponent(map.id),'POST',{
        version:map.version,actionId:crypto.getRandomValues(new Uint32Array(4)).join('-'),...data
      })
      say("Promjena spremljena.")
      window.dispatchEvent(new Event('game-refresh'))
    }catch(error){
      say(error===409?"Promjena odbijena. Provjeri red poteza, brzinu, zaključavanje i verziju karte.":"Provjeri stanje karte prije ponovnog pokušaja.")
      refresh()
    }finally{begin(null);lock(false)}
  }
  return <fieldset disabled={busy} style={{minWidth:0}}>
    <legend>{tr("Tokeni na karti")}</legend>
    {message&&<p role="status">{tr(message)}</p>}
    {plan?<div>
      {plan.version!==map.version?<p role="alert">{tr("Karta se promijenila. Ponovi odabir.")}</p>:<>
        <p>{plan.label} {tr("· Povuci token ili dodirni odredište na karti.")}</p>
        <p>{tr("Odredište ·")} {destination?<>{tr("Stupac")} {destination.x+1}{tr(", redak")} {destination.y+1}</>:'—'}</p>
        <button disabled={!destination||(plan.id&&tokens[plan.id].x===destination.x&&tokens[plan.id].y===destination.y)}
          onClick={()=>save(plan.id?{action:'move',id:plan.id,points:[destination]}:
            {action:'token',character:plan.character,label:plan.label,hidden:true,...destination})}>
          {plan.id?tr("Potvrdi pomak"):tr("Postavi skriveni token")}
        </button>
      </>}
      <button className="alt" onClick={()=>begin(null)}>{tr("Odustani")}</button>
    </div>:map.layers.tokens.locked?<p>{tr("Sloj tokena je zaključan.")}</p>:<>
      {available.length>0&&<>
        <label>{tr("Lik ili NPC")}<select value={character} onChange={e=>choose(e.target.value)}>
          <option value="">{tr("Odaberi lik")}</option>
          {available.map(c=><option key={c.id} value={c.id}>{name(c)}</option>)}
        </select></label>
        <button disabled={!selected} onClick={()=>start({character,label:name(selected)})}>{tr("Dodaj token")}</button>
      </>}
      {Object.entries(tokens).map(([id,t])=>{
        const dead=map.tokens.find(token=>token.id===id)?.dead
        const request=dead?null:pending[id],end=request?.points.at(-1)
        const update=fields=>save({...t,id,action:'token',...fields})
        return <div key={id} data-token-row>
          <strong>{t.label} ({t.x+1}, {t.y+1})</strong>
          {request?<>
            <p>{tr("Zahtjev za pomak na (")}{end.x+1}, {end.y+1})</p>
            <button onClick={()=>save({action:'resolve',id,approve:true})}>{tr("Odobri pomak")}</button>
            <button onClick={()=>save({action:'resolve',id,approve:false})}>{tr("Odbij pomak")}</button>
          </>:<>
            <button onClick={()=>start({id,label:t.label})}>{dead?tr('Pomakni tijelo'):tr("Pomakni")} {t.label}</button>
            <button className="alt" onClick={()=>update({hidden:!t.hidden})}>{t.hidden?tr("Otkrij token"):tr("Sakrij token")}</button>
            <label>{tr("Kretanje igrača ·")} {t.label}<select value={t.policy} onChange={e=>update({policy:e.target.value})}>
              <option value="locked">{tr("Samo DM")}</option>
              <option value="approval">{tr("Uz odobrenje DM-a")}</option>
              <option value="free">{tr("Samostalno")}</option>
            </select></label>
          </>}
        </div>
      })}
    </>}
  </fieldset>
}
