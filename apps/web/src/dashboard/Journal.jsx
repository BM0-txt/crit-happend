import {useLanguage,useMessage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'
import {Editor,ImageLink,NoteText,audience,character,person} from './Note.jsx'
import {Recaps,Export} from './Recaps.jsx'
import './journal.css'

const categories={note:'Bilješka',event:'Događaj',history:'Povijest',story:'Priča',sheet:'List lika',inventory:'Inventar',map:'Karta',combat:'Borba',roll:'Bacanje',poll:'Glasanje',recap:'Sažetak',decision:'Odluka',quest:'Zadatak',discovery:'Otkriće',message:'Poruka'}
const label=k=>Object.hasOwn(categories,k)?categories[k]:k
function Filters({ctx,apply}){
  const {t:tr}=useLanguage()
  return <form className="logFilters" onSubmit={e=>{
    e.preventDefault()
    apply(Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,v.trim()]).filter(([,v])=>v)))
  }} onReset={()=>apply({})}>
    <input type="search" maxLength={200} aria-label={tr("Pretraži dnevnik")} name="search" placeholder={tr("Pretraži dnevnik")}/>
    <select name="session" aria-label={tr("Filtriraj sesiju")}><option value="">{tr("Sve sesije")}</option>{ctx.sessions.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select>
    <select name="kind" aria-label={tr("Vrsta zapisa")}><option value="">{tr("Svi zapisi")}</option>
      {['note','event','history','recap','message'].map(k=><option key={k} value={k}>{tr(label(k))}</option>)}
    </select>
    <button>{tr("Filtriraj")}</button><button type="reset" className="alt">{tr("Poništi filtre")}</button>
    <details><summary>{tr("Dodatni filtri")}</summary>
      <select aria-label={tr("Filtriraj člana")} name="player"><option value="">{tr("Svi članovi")}</option>{ctx.people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <select aria-label={tr("Filtriraj lika")} name="npc"><option value="">{tr("Svi likovi")}</option>{ctx.characters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
      {ctx.dm&&<select aria-label={tr("Filtriraj scenu")} name="scene"><option value="">{tr("Sve scene")}</option>{ctx.scenes.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select>}
      <select name="importance" aria-label={tr("Filtriraj važnost")}><option value="">{tr("Sve razine važnosti")}</option><option value="high">{tr("Visoka")}</option><option value="normal">{tr("Uobičajena")}</option><option value="low">{tr("Niska")}</option></select>
      <input name="category" aria-label={tr("Filtriraj kategoriju")} list="categoryNames" placeholder={tr("Kategorija")}/>
      <datalist id="categoryNames">{Object.keys(categories).map(k=><option value={k} key={k}>{tr(label(k))}</option>)}</datalist>
      {Object.entries({location:tr("Lokacija"),tag:tr("Oznaka"),consequence:tr("Posljedica"),quest:'ID zadatka',decision:'ID odluke'}).map(([k,v])=><input key={k} maxLength={120} name={k} aria-label={(tr("Filtriraj ·")+" ")+v} placeholder={v}/>)}
    </details>
  </form>
}

function Entry({r,ctx,base,path,run,trash}){
  const {t:tr}=useLanguage()
  const [edit,setEdit]=useState(null)
  const [versions,setVersions]=useState(null)
  const owner=r.author===ctx.id&&r.kind==='note'
  const scene=ctx.scenes.find(s=>s.id===r.scene)?.title
  const session=ctx.sessions.find(s=>s.id===r.session_id)?.title
  return <div className={'logEntry'+(r.pinned?' pin':'')}>
    <small>{r.pinned?'★ ':''}{tr(label(r.category))} · {r.created} UTC {r.minute!=null?'· '+r.minute+(" "+tr("min igre")):''}</small>
    <div>{[r.author&&person(ctx,r.author,tr),session,scene,r.location,r.audience&&audience(ctx,r,tr)].filter(Boolean).join(' · ')}</div>
    <NoteText row={r}/>
    {r.characters?.length>0&&<p>{tr("Likovi ·")} {r.characters.map(k=>character(ctx,k)).join(', ')}</p>}
    {r.tags?.length>0&&<p>{r.tags.map(t=>'#'+t).join(' ')}</p>}
    {r.consequences?.length>0&&<p>{tr("Posljedice ·")} {r.consequences.join(', ')}</p>}
    {r.links?.map(l=>/^https?:\/\//i.test(l)?<p key={l}><a href={l} target="_blank" rel="noreferrer">{l}</a></p>:<p key={l}>{l}</p>)}
    {r.images?.map(id=><ImageLink key={id} base={base} id={id}/>)}
    {ctx.dm&&r.data&&<details><summary>{tr("Detalji događaja")}</summary><pre>{JSON.stringify(r.data,null,2)}</pre></details>}
    {owner&&<>
      <button className="alt" onClick={()=>setEdit(r)}>{tr("Uredi bilješku")}</button>
      <button className="alt" onClick={()=>run(async()=>setVersions(await api(path+'/'+r.id+'/versions')))}>{tr("Ranije verzije")}</button>
      <button className="alt" onClick={()=>trash(r,'remove')}>{tr("Premjesti u koš")}</button>
      {versions&&<div>{versions.map(v=><p key={v.version}>#{v.version} · {v.content.text}</p>)}<button onClick={()=>setVersions(null)}>{tr("Sakrij verzije")}</button></div>}
      {edit&&<Editor ctx={ctx} row={edit} cancel={()=>setEdit(null)} save={payload=>run(async()=>{
        await api(path+'/'+r.id,'PATCH',payload);setEdit(null);setVersions(null)
      },"Izmjene su spremljene.")}/>}
    </>}
  </div>
}

function Desk({base}){
  const {t:tr}=useLanguage()
  const path=base+'/journal'
  const [filters,apply]=useState({}),[tab,show]=useState('timeline')
  const [busy,lock]=useState(false),[message,notify]=useMessage(),[revision,reset]=useState({event:0,note:0})
  const [limit,more]=useState(30)
  const query=new URLSearchParams(filters).toString()
  const [data,error,refresh]=usePoll(async()=>{
    const [ctx,rows,recaps,bin,assets]=await Promise.all([api(path+'/context'),api(path+'/timeline?'+query),
      api(path+'/recaps'),api(base+'/trash'),api(base+'/assets')])
    return {ctx:{...ctx,images:assets.filter(a=>a.mime?.startsWith('image/'))},rows,recaps,bin,query}
  },base+query)
  async function run(task,success=''){
    lock(true);notify('')
    try{await task();notify(success)}catch(e){
      notify(e===409?"Zapis, scena ili ovlasti su se promijenili. Provjeri stanje prije ponavljanja.":e===400?"Provjeri tekst, oznake i odabrane primatelje.":"Radnja nije potvrđena. Provjeri vezu i ovlasti.")
    }finally{lock(false);refresh()}
  }
  if(!data)return <p>{error?tr("Ne mogu učitati dnevnik. Ponovno povezivanje…"):tr("Učitavam dnevnik…")}</p>
  const {ctx,rows,recaps,bin}=data
  function save(entry){
    run(async()=>{
      await api(path,'POST',entry)
      reset(v=>({...v,[entry.kind]:v[entry.kind]+1}))
      show('timeline');apply({});more(30)
    },"Zapis je spremljen.")
  }
  function trash(item,action){
    if(!confirm(action==='remove'?tr("Premjestiti bilješku u koš?"):tr("Vratiti bilješku s prethodnom vidljivošću?")))return
    run(()=>api(base+'/trash','POST',{action,entries:[{id:item.id,version:item.version}]}),"Promjena je spremljena.")
  }
  const visible=[...rows].reverse().sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned))
  return <fieldset disabled={busy}>
    <nav>{Object.entries({timeline:tr("Vremenska linija"),note:tr("Nova bilješka"),...(ctx.dm?{event:tr("Brzi unos")}:{}),recaps:tr("Sažeci"),bin:tr("Koš")}).map(([id,title])=>
      <button key={id} className={tab===id?'':'alt'} aria-pressed={tab===id} onClick={()=>{show(id);notify('')}}>{title}</button>)}</nav>
    {message&&<p role="status">{message}</p>}
    <div hidden={tab!=='note'}><Editor key={'note'+revision.note} ctx={ctx} save={save}/></div>
    {ctx.dm&&<div hidden={tab!=='event'}><Editor key={'event'+revision.event} ctx={ctx} kind="event" save={save}/></div>}
    <div hidden={tab!=='recaps'}><Recaps ctx={ctx} path={path} rows={recaps} run={run}/></div>
    <div hidden={tab!=='bin'}>
      <p>{tr("Bilješke u košu ·")} {bin.items.length}</p>
      {bin.items.map(r=><div key={r.id} className="logEntry"><p>{r.content.text}</p><button onClick={()=>trash(r,'restore')}>{tr("Vrati bilješku")}</button></div>)}
    </div>
    <div hidden={tab!=='timeline'}>
      <Filters key={revision.note+revision.event} ctx={ctx} apply={v=>{apply(v);more(30)}}/>
      <Export ctx={ctx} path={path} filters={filters} run={run}/>
      {data.query!==query?<p>{tr("Filtriram…")}</p>:<>
        <p>{tr("Pronađeno zapisa ·")} {rows.length}</p>
        {visible.slice(0,limit).map(r=><Entry key={r.id} r={r} ctx={ctx} path={path} base={base} run={run} trash={trash}/>)}
        {visible.length>limit&&<button onClick={()=>more(limit+30)}>{tr("Prikaži starije")}</button>}
      </>}
    </div>
  </fieldset>
}
export default function Journal({base,activePanel}){
  const {t:tr}=useLanguage()
  const [open,toggle]=useState(false)
  React.useEffect(()=>{if(activePanel)toggle(true)},[activePanel])
  return <article className="journalPanel">
    <nav><small>{tr("Dnevnik i bilješke")}</small><button hidden={!!activePanel} className="alt" onClick={()=>toggle(!open)}>{open?tr("Zatvori dnevnik"):tr("Otvori dnevnik")}</button></nav>
    {open&&<Desk base={base}/>}
  </article>
}
