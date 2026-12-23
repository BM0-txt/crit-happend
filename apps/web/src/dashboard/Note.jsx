import {useLanguage} from '../language.jsx'
import React,{useEffect,useState} from 'react'
import {api} from './api.js'

const split=(value,separator=',')=>value.split(separator).map(v=>v.trim()).filter(Boolean)
export const person=(ctx,id,tr)=>ctx.people.find(p=>p.id===id)?.name||tr('Bivši član')
export const character=(ctx,id)=>ctx.characters.find(c=>c.id===id)?.name||id
export const audience=(ctx,r,tr)=>r.audience==='all'?tr('Cijela grupa'):r.audience==='dm'?tr('Samo DM'):r.audience==='selected'?(r.readers?.map(id=>person(ctx,id,tr)).join(', ')||tr('Odabrani primatelj')):tr('Privatno')
export function ImageLink({base,id}){
  const [url,setUrl]=useState('')
  useEffect(()=>{
    let src,stop=false
    api(base+'/assets/'+encodeURIComponent(id)+'/file','GET',undefined,true).then(blob=>{
      if(!stop&&blob.type.startsWith('image/')){src=URL.createObjectURL(blob);setUrl(src)}
    }).catch(()=>{})
    return ()=>{stop=true;if(src)URL.revokeObjectURL(src)}
  },[base,id])
  return url?<a href={url} target="_blank" rel="noreferrer"><img src={url} alt="Prilog dnevnika"/></a>:null
}
export function NoteText({row}){
  if(row.format!=='markdown')return <p>{row.text}</p>
  return <p>{row.text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part,i)=>part.startsWith('**')&&part.endsWith('**')?<b key={i}>{part.slice(2,-2)}</b>:part.startsWith('*')&&part.endsWith('*')?<i key={i}>{part.slice(1,-1)}</i>:part)}</p>
}
export function Editor({ctx,save,row,kind='note',cancel}){
  const {t:tr}=useLanguage()
  const event=kind==='event'
  const [scope,setScope]=useState(row?.audience||(event?'dm':'private'))
  const active=ctx.sessions.find(s=>s.status==='active')
  const [scene,setScene]=useState(ctx.scene)
  const [session,setSession]=useState(active?.id??null)
  const changed=!row&&(scene!==ctx.scene||session!==(active?.id??null))
  function submit(e){
    e.preventDefault()
    if(changed)return
    const f=new FormData(e.currentTarget)
    const readers=scope==='selected'?f.getAll('readers'):[]
    if(scope==='selected'&&!readers.length)return alert(tr("Odaberi barem jednog primatelja."))
    const entry={kind,text:f.get('text').trim(),audience:scope,readers,category:f.get('category').trim()||kind,
      tags:split(f.get('tags')),location:f.get('location').trim(),characters:f.getAll('characters'),
      consequences:split(f.get('consequences')),importance:f.get('importance'),pinned:f.has('pinned'),
      links:split(f.get('links'),'\n'),images:f.getAll('images'),format:f.has('markdown')?'markdown':'plain',summary:f.has('summary')}
    if(!entry.text)return alert(tr("Upiši tekst zapisa."))
    if(entry.links.some(l=>!/^https?:\/\//i.test(l)))return alert(tr("Koristi poveznice koje počinju s https:// ili http://."))
    if(row)entry.version=row.version
    else{
      entry.session=session
      if(ctx.dm){entry.scene=f.get('scene')||scene;entry.currentScene=scene}
    }
    if(['all','selected'].includes(scope)){
      const details=[entry.text,entry.location,...entry.tags,...entry.characters.map(id=>character(ctx,id)),...entry.consequences,...entry.links,
        ...entry.images.map(id=>ctx.images.find(a=>a.asset===id)?.name)].filter(Boolean)
      if(!confirm((tr("Zapis će vidjeti ·")+" ")+audience(ctx,entry,tr)+'\n\n'+details.join('\n')+("\n\n"+tr("Podijeliti zapis?"))))return
    }
    save(entry)
  }
  return <form className="noteEditor" onSubmit={submit}>
    {event?<label>{tr("Brzi događaj")}<input name="text" required maxLength={16000} placeholder={tr("Što se dogodilo? Enter za spremanje")}/></label>:
      <label>{tr("Tekst bilješke")}<textarea name="text" rows={4} required maxLength={16000} defaultValue={row?.text}/></label>}
    <label>{tr("Vidljivost zapisa")}<select value={scope} onChange={e=>setScope(e.target.value)}>
      {event?<option value="dm">{tr("Samo DM")}</option>:<option value="private">{tr("Samo ja")}</option>}
      <option value="selected">{tr("Odabrani članovi")}</option><option value="all">{tr("Cijela grupa")}</option>
    </select></label>
    {scope==='selected'&&<div>{ctx.people.filter(p=>p.id!==ctx.id).map(p=>
      <label key={p.id}><input type="checkbox" name="readers" value={p.id} defaultChecked={row?.readers?.includes(p.id)}/> {p.name} · {p.role==='dm'?'DM':p.id.slice(0,6)}</label>)}</div>}
    {!row&&<p>{ctx.sessions.find(s=>s.id===session)?.title||tr("Izvan aktivne sesije")} {scene&&' · '+(ctx.scenes.find(s=>s.id===scene)?.title||scene)}</p>}
    {changed&&<div className="warn">{tr("Scena ili sesija promijenila se tijekom pisanja.")} <button type="button" onClick={()=>{setSession(active?.id??null);setScene(ctx.scene)}}>{tr("Poveži s trenutačnim stanjem")}</button></div>}
    <details><summary>{tr("Oznake, likovi i prilozi")}</summary>
      <label>{tr("Kategorija")}<input name="category" maxLength={120} defaultValue={row?.category} placeholder={event?'npr. Improvizacija':'npr. Trag'}/></label>
      <label>{tr("Važnost")}<select name="importance" defaultValue={row?.importance||'normal'}><option value="low">{tr("Niska")}</option><option value="normal">{tr("Uobičajena")}</option><option value="high">{tr("Visoka")}</option></select></label>
      {ctx.dm&&!row&&<label>{tr("Scena zapisa")}<select key={scene} name="scene" defaultValue={scene}>{ctx.scenes.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>}
      <label>{tr("Lokacija")}<input name="location" maxLength={120} defaultValue={row?.location||''}/></label>
      <label>{tr("Oznake odvojene zarezom")}<input name="tags" defaultValue={row?.tags?.join(', ')}/></label>
      <label>{tr("Posljedice odvojene zarezom")}<input name="consequences" defaultValue={row?.consequences?.join(', ')}/></label>
      <details><summary>{tr("Poveži likove")}</summary>
        {ctx.characters.map(c=><label key={c.id}><input name="characters" type="checkbox" value={c.id} defaultChecked={row?.characters?.includes(c.id)}/> {c.name}</label>)}
      </details>
      <label>{tr("Poveznice · jedna po retku")}<textarea name="links" defaultValue={row?.links?.join('\n')}/></label>
      {!!ctx.images.length&&<details><summary>{tr("Slike iz igre")}</summary>
        {ctx.images.map(a=><label key={a.asset}><input type="checkbox" name="images" value={a.asset} defaultChecked={row?.images?.includes(a.asset)}/> {a.name}</label>)}
        <p>{tr("Slike mogu otvoriti samo članovi s pravom pristupa.")}</p>
      </details>}
      <label><input type="checkbox" name="markdown" defaultChecked={row?.format==='markdown'}/> {tr("Oblikovanje · **podebljano** i *kurziv*")}</label>
      <label><input type="checkbox" name="pinned" defaultChecked={row?.pinned}/> {tr("Prikvači na vrh")}</label>
      {event&&<label><input type="checkbox" name="summary" defaultChecked/> {tr("Uključi u sažetak prema vidljivosti")}</label>}
    </details>
    <button disabled={changed}>{event?tr("Zabilježi događaj"):row?tr("Spremi izmjene bilješke"):tr("Spremi bilješku")}</button>
    {cancel&&<button type="button" className="alt" onClick={cancel}>{tr("Odustani od uređivanja")}</button>}
  </form>
}
