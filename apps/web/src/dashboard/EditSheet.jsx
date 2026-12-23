import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'

const fields={hp:'HP',maxHp:'Maks. HP',tempHp:'Privremeni HP',ac:'AC',speed:'Brzina',initiative:'Inicijativa'}
const stats={str:'Snaga',dex:'Spretnost',con:'Izdržljivost',int:'Inteligencija',wis:'Mudrost',cha:'Karizma'}
const messages={pending:'Čeka se odluka DM-a.',approved:'DM je odobrio izmjene.',rejected:'DM je odbio izmjene.',stale:'Zahtjev je zastario.'}
export default function EditSheet({row,base,refresh}){
  const {t:tr}=useLanguage()
  const [draft,setDraft]=useState(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  if(!row.editable.length)return <p>{tr("Samo za čitanje")}</p>
  async function submit(e){
    e.preventDefault()
    const form=new FormData(e.currentTarget)
    const changes={}
    for(const k of Object.keys(fields)){
      if(form.has(k)&&form.get(k)!==''&&Number(form.get(k))!==draft.sheet[k])changes[k]=Number(form.get(k))
    }
    const keys=Object.keys(stats)
    const filled=keys.filter(k=>form.get(k))
    if(filled.length){
      if(filled.length!==6)return setMessage(tr("Unesi svih šest atributa."))
      if(keys.some(k=>Number(form.get(k))!==draft.sheet.stats?.[k]))
        changes.stats=Object.fromEntries(keys.map(k=>[k,Number(form.get(k))]))
    }
    if(!Object.keys(changes).length)return setMessage(tr("Nema izmjena."))
    setBusy(true)
    try{
      const result=await api(base+'/characters/'+encodeURIComponent(row.id),'PATCH',{version:draft.version,...changes})
      setMessage(result.request?'':tr("Izmjene spremljene."))
      setDraft(null)
      refresh()
    }catch(err){
      setMessage(err===409?tr("List je promijenjen. Ponovno otvori obrazac."):err===403?tr("Nemaš pravo izmjene."):err===400?tr("Provjeri vrijednosti i maksimalni HP."):tr("Provjeri vezu i status zahtjeva."))
      refresh()
    }finally{setBusy(false)}
  }
  const stale=draft&&draft.version!==row.version
  function input(k,label,value){
    return <label key={k}>{tr(label)}<input type="number" name={k} min={k==='initiative'?-10000:k==='maxHp'?1:0} max={k in stats?1000:1000000} defaultValue={value??''} required={value!=null}/></label>
  }
  return <div className="sheetEdit">
    <p role="status">{message||tr(messages[row.lastRequest])}</p>
    {!draft?<button disabled={busy||row.lastRequest==='pending'} onClick={()=>{setDraft(row);setMessage('')}}>{tr("Uredi vrijednosti")}</button>:
    <form onSubmit={submit}>
      <p>{tr("Unesi osnovne vrijednosti bez bonusa opreme.")}</p>
      <fieldset disabled={busy||stale}>
        {Object.entries(fields).map(([k,label])=>row.editable.includes(k)&&input(k,label,draft.sheet[k]))}
        {row.editable.includes('stats')&&Object.entries(stats).map(([k,label])=>input(k,label,draft.sheet.stats?.[k]))}
        <button>{row.direct?tr("Spremi"):tr("Pošalji DM-u")}</button>
      </fieldset>
      {stale&&<p>{tr("List je promijenjen. Ponovno otvori obrazac.")}</p>}
      <button type="button" disabled={busy} onClick={()=>{setDraft(null);setMessage('')}}>{tr("Odustani")}</button>
    </form>}
  </div>
}
