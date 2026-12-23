import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'
import {NoteText} from './Note.jsx'

export default function CharacterDiary({base,id,open}){
  const {t:tr}=useLanguage()
  const path=base+'/journal'
  const [rows,error,refresh]=usePoll(()=>open?api(path+'/timeline?npc='+encodeURIComponent(id)):Promise.resolve(null),path+id+open)
  const [text,write]=useState('')
  const [pinned,pin]=useState(false)
  const [editing,edit]=useState(null)
  const [privateOnly,scope]=useState(true)
  const [query,search]=useState('')
  const [busy,lock]=useState(false)
  const [message,notify]=useState('')
  function reset(){
    write('');pin(false);edit(null)
  }
  async function submit(e){
    e.preventDefault()
    if(!text.trim()||busy)return
    lock(true);notify('')
    try{
      const payload={text:text.trim(),pinned,audience:'private'}
      if(editing)await api(path+'/'+editing.id,'PATCH',{...payload,version:editing.version})
      else await api(path,'POST',{...payload,kind:'note',characters:[id]})
      reset();scope(true);search('');notify("Privatna bilješka spremljena.")
    }catch(err){
      notify(err===409?"Bilješka je promijenjena. Tekst je sačuvan u obrascu. Usporedi ga s novom verzijom.":"Spremanje nije potvrđeno. Provjeri dnevnik prije ponavljanja.")
    }finally{lock(false);refresh()}
  }
  if(!open)return null
  const personal=r=>r.kind==='note'&&r.audience==='private'
  const visible=(rows||[]).filter(r=>personal(r)===privateOnly&&[r.text,r.location,...(r.tags||[])].join(' ').toLowerCase().includes(query.trim().toLowerCase())).reverse().sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned))
  return <div className="characterDiary">
    <h4>{editing?tr("Uredi privatnu bilješku"):tr("Nova privatna bilješka")}</h4>
    <p>{tr("Vidiš je samo ti. Bilješka ostaje na tvojem računu i ako lik preuzme drugi igrač.")}</p>
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>{tr("Privatni tekst")}<textarea rows={4} required maxLength={16000} value={text} onChange={e=>{write(e.target.value);notify('')}}/></label>
        <label><input type="checkbox" checked={pinned} onChange={e=>pin(e.target.checked)}/> {tr("Prikvači na vrh")}</label>
        <button disabled={!text.trim()}>{tr("Spremi privatno")}</button>
        {editing&&<button type="button" className="alt" onClick={()=>{reset();notify('')}}>{tr("Odustani")}</button>}
      </fieldset>
    </form>
    <p role="status">{tr(message)}</p>
    <nav aria-label={tr("Zapisi lika")}>
      <button aria-pressed={privateOnly} onClick={()=>scope(true)}>{tr("Moje bilješke")}</button>
      <button aria-pressed={!privateOnly} onClick={()=>scope(false)}>{tr("Ostali zapisi")}</button>
    </nav>
    <label>{tr("Traži u zapisima lika")}<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
    {error?<button onClick={refresh}>{tr("Ponovno učitaj zapise")}</button>:!rows?<p>{tr("Učitavam zapise…")}</p>:!visible.length?<p>{tr("Nema zapisa za prikaz.")}</p>:null}
    {visible.map(r=><div key={r.id} className="logEntry">
      <small>{r.pinned?'★ ':''}{r.created} UTC</small>
      <NoteText row={r}/>
      {personal(r)&&<button className="alt" disabled={busy||!!editing||!!text||pinned} onClick={()=>{
        edit(r);write(r.text);pin(!!r.pinned);notify('')
      }}>{tr("Uredi privatno")}</button>}
    </div>)}
  </div>
}
