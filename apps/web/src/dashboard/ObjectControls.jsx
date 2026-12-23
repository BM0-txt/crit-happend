import {useLanguage,useMessage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'

const presets={
  Vrata:['Zatvoreno',true],Ventilacija:['Zatvoreno',false],
  Spremnik:['Neotvoreno',false],Trag:['Neistraženo',false],
  'Tajni prolaz':['Zatvoreno',true]
}

export default function ObjectControls({base,map,selected,plan,destination,begin,refresh}){
  const {t:tr}=useLanguage()
  const [maps]=usePoll(()=>api(base+'/maps'),base,30000)
  const [message,say]=useMessage()
  const [busy,lock]=useState(false)
  const current=selected&&map.editor.objects[selected.id]
  function start(item,interact=false){
    say('')
    begin({object:true,interact,id:item?selected.id:undefined,version:map.version,
      item:item||{title:'',state:tr("Zatvoreno"),hidden:true,blocked:true,layer:'objects'}})
  }
  if(!plan)return <fieldset style={{minWidth:0}}>
    <legend>{tr("Objekti i prolazi")}</legend>
    {message&&<p role="status">{message}</p>}
    <button onClick={()=>start(null)}>{tr("Dodaj objekt")}</button>
    {current?<div>
      <strong>{current.title} · {current.state==='idle'?tr("Početno stanje"):current.state}</strong>
      <p>{current.hidden||current.layer==='dm'?tr("Skriveno"):tr("Vidljivost prema magli i sloju")} · {current.blocked?tr("Blokira kretanje"):tr("Prohodno")}</p>
      <p>{current.description}</p>
      {current.notes&&<p className="warn">{tr("Samo DM ·")} {current.notes}</p>}
      <button onClick={()=>start(current)}>{tr("Uredi objekt")}</button>
      <button onClick={()=>start(current,true)}>{tr("Interakcija")}</button>
    </div>:<small>{tr("Odaberi objekt na karti ili u legendi za uređivanje.")}</small>}
  </fieldset>
  const o=plan.item
  const stale=plan.version!==map.version
  const linked=maps?.find(m=>m.id===o.link)
  async function save(e){
    e.preventDefault()
    if(busy||stale)return
    const form=new FormData(e.currentTarget)
    const travel=form.has('travel')
    const blocked=form.has('blocked')
    if(travel&&blocked){say("Prije prijelaza ukloni blokadu kretanja.");return}
    if(travel&&!confirm((tr("Prebaci grupu na kartu")+" ")+linked.title+(" "+tr("i zamijeni pojedinačne prikaze?"))))return
    const data=plan.interact?
      {action:'interact',total:Number(form.get('total')),travel,fire:form.has('fire')}:
      {...o,...destination,action:'object',title:form.get('title').trim(),description:form.get('description').trim(),
        notes:form.get('notes').trim(),link:form.get('link')||null,hidden:form.has('hidden'),
        dc:form.get('dc')===''?null:Number(form.get('dc'))}
    lock(true)
    try{
      await api(base+'/maps/'+encodeURIComponent(map.id),'POST',{...data,id:plan.id,blocked,
        state:form.get('state').trim(),version:plan.version,actionId:crypto.getRandomValues(new Uint32Array(4)).join('-')})
      say(tr=>travel?(tr("Grupi je dodijeljena karta")+" ")+linked.title+'.':tr("Objekt spremljen."))
      begin(null)
      window.dispatchEvent(new Event('game-refresh'))
    }catch(error){
      say(error===409?"Provjeri uvjete, rezultat, zaključavanje sloja i verziju karte.":"Spremanje nije potvrđeno. Provjeri podatke objekta.")
      refresh()
    }finally{lock(false)}
  }
  return <form onSubmit={save}>
    <fieldset disabled={busy} style={{minWidth:0}}>
      <legend>{plan.interact?(tr("Interakcija ·")+" ")+o.title:plan.id?tr("Uredi objekt"):tr("Novi objekt")}</legend>
      {message&&<p role="alert">{message}</p>}
      {stale&&<p role="alert">{tr("Karta se promijenila. Ponovi odabir.")}</p>}
      {!plan.interact&&<>
        {!plan.id&&<label>{tr("Predložak")}<select onChange={e=>{
          const [state,blocked]=presets[e.target.value]
          e.target.form.elements.namedItem('state').value=state
          e.target.form.elements.namedItem('blocked').checked=blocked
        }}>{Object.keys(presets).map(k=><option key={k}>{k}</option>)}</select></label>}
        <label>{tr("Naziv objekta")}<input name="title" required maxLength={120} defaultValue={o.title}/></label>
        <label>{tr("Opis objekta")}<textarea name="description" maxLength={4000} defaultValue={o.description}/></label>
        <label>{tr("Bilješka za DM-a")}<textarea name="notes" maxLength={4000} defaultValue={o.notes}/></label>
        <label>{tr("Težina provjere (DC)")}<input type="number" name="dc" min="0" max="100" defaultValue={o.dc??''}/></label>
        <label>{tr("Odredišna karta")}<select name="link" defaultValue={o.link||''}>
          <option value="">{tr("Bez prijelaza")}</option>
          {o.link&&!linked&&<option value={o.link}>{tr("Postojeća veza")}</option>}
          {maps?.filter(m=>m.id!==map.id||m.id===o.link).map(m=><option key={m.id} value={m.id}>{m.title}</option>)}
        </select></label>
        {o.layer==='dm'?<p>{tr("Privatni sloj DM-a")}</p>:<label><input type="checkbox" name="hidden" defaultChecked={o.hidden}/> {tr("Skriveno igračima")}</label>}
        <p>{tr("Dodirni polje za položaj ·")} {destination||plan.id?((destination||o).x+1)+', '+((destination||o).y+1):'—'}</p>
      </>}
      <label>{tr("Stanje objekta")}<input name="state" required maxLength={120} defaultValue={o.state}/></label>
      <label><input name="blocked" type="checkbox" defaultChecked={o.blocked}/> {tr("Blokira kretanje")}</label>
      {plan.interact&&<>
        {o.requires&&<p>{tr("Uvjet ·")} {o.requires}</p>}
        {o.dc!=null&&<label>{tr("Rezultat provjere (DC")} {o.dc})<input name="total" type="number" required min="-1000" max="10000"/></label>}
        {o.event&&<label><input name="fire" type="checkbox"/> {tr("Aktiviraj događaj")} {o.event}</label>}
        {linked&&<label><input name="travel" type="checkbox"/> {tr("Prebaci grupu na")} {linked.title}</label>}
      </>}
      <button type="submit" disabled={stale||(!plan.id&&!destination)}>{plan.interact?tr("Potvrdi interakciju"):tr("Spremi objekt")}</button>
      <button type="button" className="alt" onClick={()=>{say('');begin(null)}}>{"Odustani"}</button>
    </fieldset>
  </form>
}
