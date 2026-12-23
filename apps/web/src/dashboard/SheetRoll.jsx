import {useLanguage,useMessage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'

const signed=n=>n<0?String(n):'+'+n
export default function SheetRoll({base,row}){
  const {t:tr,sheetText}=useLanguage()
  const [check,select]=useState(null)
  const [busy,lock]=useState(false)
  const [message,notify]=useMessage()
  const [mode,setMode]=useState('normal')
  const [audience,share]=useState('private')
  const {sheet,id,version}=row
  function option(type,k,v){
    const bonus=type==='stat'?Math.floor((v-10)/2):v
    const name=type==='stat'?k.toUpperCase():k
    return <button type="button" className="alt" key={type+k} aria-pressed={check?.type===type&&check.k===k}
      onClick={()=>{select({type,k,bonus,name,version});notify('');share('private');setMode('normal')}}>
      {sheetText(name)} {type==='stat'&&v} ({signed(bonus)})</button>
  }
  async function submit(e){
    e.preventDefault()
    if(audience==='all'&&!confirm(tr("Podijeliti naziv provjere, bonus i rezultat sa svima?")))return
    const facesForm=new FormData(e.currentTarget)
    const faces=facesForm.get('faces').trim()
    const physical=faces?faces.split(/[ ,]+/).map(Number):undefined
    lock(true);notify('')
    try{
      const data=await api(base+'/combat/dice')
      if(!data.session)return notify("Za bacanje je potrebna aktivna sesija.")
      const actionId=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
      const {result}=await api(base+'/combat','POST',{action:'roll',actionId,sessionId:data.session,version:data.version,
        rollKind:facesForm.get('rollKind'),character:id,characterVersion:check.version,[check.type]:check.k,label:check.name.slice(0,120),mode,audience,physical})
      const r=result.rolls[0]
      notify((tr,localize)=>localize(check.name)+' · '+r.formula+' · ['+r.terms[0].dice.join(', ')+'] = '+r.total+(r.bless?' (Bless +'+r.bless+')':'')+(audience==='dm'?(" "+tr("· Poslano DM-u")):''))
    }catch(err){
      notify(err===409?"Stanje se promijenilo. Ponovno odaberi provjeru.":err===403?"Nemaš pravo bacati za ovaj lik.":err===400?"Provjeri unos kockica. Vrijednosti moraju biti od 1 do 20.":"Provjeri povijest prije ponavljanja.")
    }finally{lock(false)}
  }
  return <fieldset className="sheetRoll" disabled={busy}>
    {sheet.stats&&<><h4>{tr("Atributi")}</h4>{Object.entries(sheet.stats).map(([k,v])=>option('stat',k,v))}</>}
    {!!Object.keys(sheet.skills||{}).length&&<><h4>{tr("Vještine")}</h4>{Object.entries(sheet.skills).map(([k,v])=>option('skill',k,v))}</>}
    {check&&<form key={JSON.stringify(check)} onSubmit={submit}>
      <b>{sheetText(check.name)} · d20{signed(check.bonus)}</b>
      {check.type==='stat'&&<label>{tr('Vrsta bacanja')}<select name="rollKind">
        <option value="">{tr('Obično bacanje')}</option><option value="attack">{tr('Napad')}</option><option value="save">{tr('Spašavanje')}</option>
      </select></label>}
      <label>{tr("Način bacanja")}<select value={mode} onChange={e=>setMode(e.target.value)}>
        <option value="normal">{tr("Obično")}</option><option value="advantage">{tr("Prednost")}</option><option value="disadvantage">{tr("Nedostatak")}</option>
      </select></label>
      <label>{tr("Vidljivost")}<select value={audience} onChange={e=>share(e.target.value)}>
        <option value="private">{tr("Samo ja")}</option><option value="dm">{tr("Pošalji DM-u")}</option><option value="all">{tr("Svi u igri")}</option>
      </select></label>
      <label>{tr("Fizičke kockice (")}{mode==='normal'?'1d20':'2d20'})<input name="faces" key={mode} placeholder={tr("Prazno za virtualno")}/></label>
      {version!==check.version?<p>{tr("List je promijenjen. Ponovno odaberi provjeru.")}</p>:<button>{tr("Baci d20")}</button>}
    </form>}
    <p role="status">{message}</p>
  </fieldset>
}
