import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'

export default function PickCharacter({base,refresh}){
  const {t:tr}=useLanguage()
  const path=base+'/characters/choices'
  const [data,error,reload]=usePoll(()=>api(path),path)
  const [busy,lock]=useState(false),[message,notify]=useState('')
  async function send(fields){
    lock(true);notify('')
    try{await api(path,'POST',fields)}
    catch{notify("Odabir nije potvrđen. Provjeri popis i pokušaj ponovno.")}
    finally{lock(false);reload();refresh()}
  }
  if(!data)return error?<button onClick={reload}>{tr("Ponovno učitaj likove")}</button>:<p>{tr("Učitavam likove…")}</p>
  return <fieldset disabled={busy}>
    <h3>{tr("Odaberi lika")}</h3>
    <p>{tr("DM potvrđuje dodjelu. Novi zahtjev zamjenjuje prethodni.")}</p>
    {message&&<p role="status">{tr(message)}</p>}
    {data.pending&&<p>{tr("Čeka se odluka za")} {data.pending.character}. <button onClick={()=>send({cancel:data.pending.request})}>{tr("Povuci zahtjev")}</button></p>}
    {!data.list.length&&<p>{tr("Nema slobodnih likova.")}</p>}
    {data.list.map(({id,sheet})=><section key={id}>
      <h4>{sheet.nickname||sheet.name||id}</h4>
      <p>{[sheet.background,sheet.species,sheet.className,sheet.level&&((tr("Razina")+" ")+sheet.level),sheet.description].filter(Boolean).join(' · ')}</p>
      <button disabled={data.pending?.character===id} onClick={()=>send({character:id})}>{tr("Zatraži")} {id}</button>
    </section>)}
  </fieldset>
}
