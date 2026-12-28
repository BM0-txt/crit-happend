import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {Visual} from './Visual.jsx'
import {usePoll} from './usePoll.js'

export function Preview({base,id,dm,edit=false,compact=false,modern=false}){
  const {t:tr}=useLanguage()
  const [status,say]=useState('')
  async function share(){
    if(!confirm(tr("Dodijeli kartu svim igračima i zamijeni pojedinačne prikaze?")))return
    try{
      await api(base+'/maps/'+encodeURIComponent(id),'POST',{action:'camera',viewer:'all',x:0,y:0,
        version:visual.map.version,actionId:crypto.getRandomValues(new Uint32Array(4)).join('-')})
      say(tr("Karta dodijeljena grupi."))
    }catch{say(tr("Dodjela nije potvrđena. Provjeri kartu."))}
    refresh()
  }
  const [visual,error,refresh]=usePoll(async()=>{
    if(!dm)return api(base+'/story/screen/preview','POST',{source:'map:'+id})
    const map=await api(base+'/maps/'+encodeURIComponent(id))
    const image=map.asset?(await api(base+'/assets')).find(a=>a.asset===map.asset):null
    return {image,map:{...map,fog:false,cells:{}}}
  },base+id+dm,5000,false,'map-refresh')
  if(compact)return error?<p>{tr("Karta nije dostupna. Provjeri prava pristupa i odabir karte.")}</p>:visual?<Visual interactive={false} base={base} visual={visual} dm={dm}/>:<p>{tr("Ucitavanje karte.")}</p>
  return <>
    {edit&&dm&&visual&&<><button onClick={share}>{tr("Dodijeli kartu grupi")}</button><small>{status}</small></>}
    <p className={dm?'warn':''}>{dm?tr("Samo DM · prikazane su i skrivene oznake i pozadina bez magle."):tr("Pregled za grupu · ništa se ne objavljuje.")}</p>
    <button className="alt" onClick={refresh}>{tr("Osvježi kartu")}</button>
    {error?<p role="alert">{tr("Karta nije dostupna. Provjeri prava pristupa i odabir karte.")}</p>:visual?<Visual modern={modern} interactive key={id+dm} base={base} visual={visual} dm={dm} refreshMap={edit&&dm?refresh:null}/>:<p>{tr("Učitavanje karte…")}</p>}
  </>
}
function MapView({base,id,modern}){
  const {t:tr}=useLanguage()
  const [dm,set]=useState(false)
  return <>
    <label><input type="checkbox" checked={dm} onChange={e=>set(e.target.checked)}/> {tr("Prikaži privatne slojeve DM-a")}</label>
    <Preview modern={modern} edit key={id+dm} base={base} id={id} dm={dm}/>
  </>
}
function NewMap({base,created,cancel}){
  const {t:tr}=useLanguage()
  const [assets,error,reload]=usePoll(()=>api(base+'/assets'),base,30000)
  const [busy,lock]=useState(false),[message,say]=useState('')
  const [asset,setAsset]=useState(''),[fog,setFog]=useState(false)
  const image=assets?.find(a=>a.asset===asset)
  async function submit(e){
    e.preventDefault()
    if(busy)return
    const form=new FormData(e.currentTarget)
    const title=form.get('title').trim()
    if(!title){say("Upiši naziv karte.");return}
    if(asset&&!image){say("Odabrana slika više nije dostupna.");return}
    if(asset&&fog&&!confirm(tr("Magla će ograničiti pristup izvornoj slici u cijeloj igri. Izraditi kartu?")))return
    lock(true)
    try{
      const {id}=await api(base+'/maps','POST',{title,asset:asset||null,fog,kind:'battle',
        width:Number(form.get('width')),height:Number(form.get('height')),
        grid:form.get('grid'),scale:Number(form.get('scale')),unit:form.get('unit')})
      created(id)
      window.dispatchEvent(new Event('game-refresh'))
    }catch{say("Izrada nije potvrđena. Provjeri popis karata prije ponovnog pokušaja.");lock(false)}
  }
  return <form onSubmit={submit}>
    <fieldset disabled={busy} style={{minWidth:0}}>
      <legend>{tr("Nova karta susreta")}</legend>
      <label>{tr("Naziv karte")}<input name="title" required maxLength={120}/></label>
      <label>{tr("Pozadinska slika")}<select value={asset} onChange={e=>setAsset(e.target.value)}>
        <option value="">{tr("Bez slike")}</option>
        {assets?.filter(a=>a.kind==='image').map(a=><option key={a.asset} value={a.asset}>{a.name}</option>)}
      </select></label>
      {error&&<button type="button" onClick={reload}>{tr("Ponovno učitaj slike")}</button>}
      {image&&<small>{tr("Pristup slici ostaje prema postavkama dijeljenja u materijalima igre.")}</small>}
      <label>{tr("Broj stupaca")}<input type="number" name="width" min="1" max="1000" defaultValue="20" required/></label>
      <label>{tr("Broj redaka")}<input type="number" name="height" min="1" max="1000" defaultValue="15" required/></label>
      <label>{tr("Mreža karte")}<select name="grid"><option value="square">{tr("Kvadratna")}</option><option value="free">{tr("Bez mreže")}</option></select></label>
      <label>{tr("Udaljenost po polju")}<input type="number" name="scale" min="0.01" max="10000" step="0.01" defaultValue="5" required/></label>
      <label>{tr("Mjerna jedinica")}<select name="unit"><option>ft</option><option>m</option></select></label>
      <label><input type="checkbox" checked={fog} onChange={e=>setFog(e.target.checked)}/> {tr("Uključi maglu pri izradi")}</label>
      <small>{tr("Karta se otvara samo u DM-ovu pregledu. Povezivanje sa scenom dostupno je u Pripremi.")}</small>
      {message&&<p role="alert">{tr(message)}</p>}
      <button type="submit">{tr("Izradi kartu")}</button>
      <button type="button" className="alt" onClick={cancel}>{tr("Odustani")}</button>
    </fieldset>
  </form>
}
function Picker({base,scene,modern}){
  const {t:tr}=useLanguage()
  const linked=scene?.def.mapId
  const [maps,error,refresh]=usePoll(()=>api(base+'/maps'),JSON.stringify([base,linked]),30000)
  const [choice,choose]=useState('')
  const [creating,create]=useState(false)
  if(creating)return <NewMap base={base} cancel={()=>create(false)} created={id=>{choose(id);create(false);refresh()}}/>
  if(error)return <p role="alert">{tr("Popis karata nije dostupan.")}</p>
  if(!maps)return <p>{tr("Učitavanje…")}</p>
  const add=<button className="alt mapAdd" onClick={()=>create(true)}>{tr("Nova karta")}</button>
  if(!maps.length)return <><p>{tr("U ovoj igri još nema karata.")}</p>{add}</>
  const id=choice||linked
  const selected=maps.find(m=>m.id===id)
  return <>
    <p>{choice?tr("Ručni odabir"):tr("Pratim scenu")} · {scene?.def.title||tr("Bez aktivne scene")}</p>
    {add}
    <label>{tr("Karta susreta")}<select value={choice} onChange={e=>choose(e.target.value)}>
      <option value="">{tr("Prati aktivnu scenu")}</option>
      {maps.map(m=><option key={m.id} value={m.id}>{m.title}</option>)}
    </select></label>
    {!id?<p>{tr("Scena nema povezanu kartu. Odaberi kartu ručno ili je poveži u Pripremi.")}</p>:
      !selected?<p role="alert">{tr("Karta nije dostupna.")} <button onClick={refresh}>{tr("Osvježi popis")}</button></p>:
      <>
        <strong>{tr("Otvorena karta ·")} {selected.title}</strong>
        <MapView modern={modern} key={JSON.stringify([id,choice?null:scene?.id])} base={base} id={id}/>
      </>}
  </>
}
export default function BattleMap({base,scene,mapPanel,modern}){
  const {t:tr}=useLanguage()
  const [open,set]=useState(false)
  return <details className="mapPicker" ref={mapPanel} onToggle={e=>set(e.currentTarget.open)}>
    <summary>{tr("Karta")}</summary>
    {open&&<Picker modern={modern} base={base} scene={scene}/>}
  </details>
}
