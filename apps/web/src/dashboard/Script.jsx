import {useLanguage} from '../language.jsx'
import {SceneKit} from '../campaign/Materials.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {api} from './api.js'
import {Navigator,History} from './Navigator.jsx'

function Reader({text,storage}){
  const {t:tr}=useLanguage()
  const box=useRef(null)
  const [speed,setSpeed]=useState(28),[size,setSize]=useState(24),[playing,play]=useState(false)
  useEffect(()=>{
    const el=box.current
    if(!el)return
    el.scrollTop=Number(localStorage[storage])||0
    const pause=()=>play(false)
    document.addEventListener('visibilitychange',pause)
    return ()=>document.removeEventListener('visibilitychange',pause)
  },[storage])
  useEffect(()=>{
    if(!playing)return
    const el=box.current
    let pos=el.scrollTop
    const timer=setInterval(()=>{
      pos+=speed/25
      el.scrollTop=pos
      if(el.scrollTop+el.clientHeight>=el.scrollHeight-1)play(false)
    },40)
    return ()=>clearInterval(timer)
  },[playing,speed])
  if(!text)return <p>{tr("Dodaj tekst za čitanje u skriptu scene.")}</p>
  return <>
    <div className="reader" ref={box} tabIndex={0} style={{fontSize:size}}
      onScroll={e=>{localStorage[storage]=e.currentTarget.scrollTop}}
      onWheel={()=>play(false)} onTouchStart={()=>play(false)}>{text}</div>
    <nav>
      <button onClick={()=>play(!playing)}>{playing?tr("Zaustavi čitanje"):tr("Pokreni teleprompter")}</button>
      <button className="alt" onClick={()=>{play(false);box.current.scrollTop=0}}>{tr("Na početak")}</button>
      <label>{tr("Brzina")} <input type="range" min="8" max="90" value={speed} onChange={e=>setSpeed(+e.target.value)}/></label>
      <label>{tr("Slova")} <input type="range" min="16" max="42" value={size} onChange={e=>setSize(+e.target.value)}/></label>
    </nav>
  </>
}

export default function Script({board,live,user,update}){
  const {t:tr}=useLanguage()
  const {story,base}=board
  const path=base+'/story'
  const node=id=>story.nodes.find(n=>n.id===id)
  const scene=node(story.current)
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[preview,setPreview]=useState(null)
  const [focus,setFocus]=useState(false)
  const choices=story.nodes.filter(n=>story.available.includes(n.id)&&!story.blocked.includes(n.id)&&!['scene','ending'].includes(n.kind)&&n.def.mode!=='auto')
  const review=useRef(null)
  useEffect(()=>{if(preview)review.current?.scrollIntoView({block:'center'})},[preview])
  function commit(){
    if(preview.override&&!confirm(tr("Zaobići uvjete ulaska i primijeniti posljedice scene? Odluka će biti zabilježena.")))return
    send({action:'fire',id:preview.id,session:live.id,override:preview.override})
  }
  const locations=story.nodes.filter(n=>['scene','ending'].includes(n.kind)&&n.id!==story.current)
  const active=live?.status==='active'
  async function send(command,simulate=false){
    setBusy(true);setError('');setPreview(null)
    try{
      const data=await api(path+(simulate?'/preview':''),'POST',{...command,version:story.version,actionId:crypto.randomUUID()})
      if(simulate)setPreview({...data,id:command.id})
      else update(data)
    }catch(e){
      setError(e===409?"Stanje igre ili uvjeti scene su se promijenili. Kopiraj nacrt prije osvježavanja.":"Radnja nije potvrđena. Provjeri vezu i ovlasti.")
    }finally{setBusy(false)}
  }
  function define(kind){
    return e=>{
      e.preventDefault()
      const fields=Object.fromEntries(new FormData(e.currentTarget))
      if(kind==='edit'){
        const visible=fields.visible==='on'
        if(visible&&!confirm(tr("Svi članovi igre moći će vidjeti naslov i tekst ove scene. Spremiti?")))return
        send({action:'define',id:scene.id,kind:scene.kind,definition:{...scene.def,text:fields.text,notes:fields.notes,public:visible}})
      }else{
        const definition={title:fields.title.trim(),public:false}
        if(kind==='decision'){
          definition.from=scene.id
          if(fields.to)definition.to=fields.to
          if(fields.flag)definition.effects=[{key:'flag.'+fields.flag,set:true}]
        }else{
          definition.text=fields.text
          if(fields.ending&&fields.surprise){setError("Iznenadna scena ne može biti završetak.");return}
          if(fields.surprise)definition.surprise=true
          if(fields.ending)kind='ending'
        }
        if(fields.requires)definition.when=[{key:'flag.'+fields.requires,op:'eq',value:true}]
        send({action:'define',id:crypto.randomUUID(),kind,definition})
      }
    }
  }
  const bookmark=['script',user.id,board.game.details.id,scene.id,story.world.visits[scene.id]].join('/')
  return <article className="script">
    <small>{tr("02 / Trenutna scena ·")} {scene.def.public?tr("Javna"):tr("Privatna")}</small>
    <h2>{scene.def.title}</h2>
    {scene.kind==='ending'&&<p className="warn">{tr("Završetak priče · sesiju možeš zasebno završiti u panelu Sesije.")}</p>}
    <button className="alt" onClick={()=>setFocus(!focus)}>{focus?tr("Prikaži DM kontrole"):tr("Samo tekst za čitanje")}</button>
    <Reader key={bookmark} storage={bookmark} text={scene.def.text}/>
    <div hidden={focus}>
      {story.nodes.some(n=>n.def.mapId)&&<div>
        <label><input type="checkbox" checked={!!story.world.followSceneMap} disabled={busy}
          onChange={e=>send({action:'followSceneMap',enabled:e.target.checked})}/>
          {tr("Automatski mijenjaj kartu grupe sa scenom")}</label>
        <small>{tr("Uključivanjem se odmah prikazuje karta javne scene. Privatna scena ili scena bez karte skriva grupnu kartu. Osobne dodjele ostaju.")}</small>
      </div>}
      {(scene.def.mapId||scene.def.itemIds?.length>0)&&<SceneKit base={base} scene={scene}/>}
      <p>{tr("Posjet ·")} {story.world.visits[scene.id]||1} {tr("/ Dovršene radnje ·")} {story.world.done.length}</p>
      <details><summary>{tr("Privatne bilješke DM-a")}</summary><p>{scene.def.notes||tr("Nema bilješki.")}</p></details>
      <fieldset disabled={busy}>
        <Navigator story={story} simulate={(id,override=false)=>send({id,override},true)}/>
        <History path={path} story={story}/>
        <details><summary>{tr("Uredi skriptu")}</summary>
          <form onSubmit={define('edit')}>
            <label>{tr("Tekst za čitanje")}<textarea name="text" maxLength={16000} defaultValue={scene.def.text} rows={6}/></label>
            <label>{tr("Samo za DM-a")}<textarea name="notes" maxLength={16000} defaultValue={scene.def.notes} rows={3}/></label>
            <label><input type="checkbox" name="visible" defaultChecked={!!scene.def.public}/> {tr("Naslov i tekst vidljivi svim članovima")}</label>
            <button>{tr("Spremi skriptu")}</button>
          </form>
        </details>
        <details><summary>{tr("Dodaj privatnu scenu")}</summary>
          <form onSubmit={define('scene')}>
            <input required name="title" aria-label={tr("Naziv scene")} placeholder={tr("Naziv scene")} maxLength={200} pattern=".*\S.*"/>
            <textarea name="text" aria-label={tr("Tekst nove scene")} maxLength={16000} placeholder={tr("Tekst nove scene")}/>
            <label><input name="surprise" type="checkbox"/> {tr("Iznenadna scena s povratkom")}</label>
            <label><input name="ending" type="checkbox"/> {tr("Alternativni završetak")}</label>
            <input name="requires" aria-label={tr("Uvjet scene")} placeholder={tr("Potrebna oznaka (opcija)")} pattern="[a-zA-Z0-9_]+" maxLength={100}/>
            <button>{tr("Dodaj scenu")}</button>
          </form>
        </details>
        <details><summary>{tr("Dodaj izbor")}</summary>
          <form onSubmit={define('decision')}>
            <input required name="title" aria-label={tr("Naziv izbora")} placeholder={tr("Naziv izbora")} maxLength={200} pattern=".*\S.*"/>
            <select name="to" aria-label={tr("Odredište")}><option value="">{tr("Ostani u sceni")}</option>
              {locations.map(n=><option key={n.id} value={n.id}>{n.def.title}</option>)}
            </select>
            <input name="flag" aria-label={tr("Oznaka posljedice")} placeholder={tr("Oznaka posljedice (opcija)")} pattern="[a-zA-Z0-9_]+" maxLength={100}/>
            <input name="requires" aria-label={tr("Uvjet izbora")} placeholder={tr("Potrebna oznaka (opcija)")} pattern="[a-zA-Z0-9_]+" maxLength={100}/>
            <button>{tr("Spremi izbor")}</button>
          </form>
        </details>
        {story.world.returnScene&&<button disabled={!active||busy} onClick={()=>{
          if(confirm(tr("Nastaviti prethodnu scenu bez ponavljanja ulaznih posljedica?")))send({action:'resumeScene',session:live.id})
        }}>{tr("Povratak ·")} {node(story.world.returnScene)?.def.title}</button>}
        {locations.some(n=>n.def.surprise)&&<details>
          <summary>{tr("Iznenadne scene")}</summary>
          <p>{tr("Pregledaj pa potvrdi ulazak. Povratak čuva posljedice. Prijelaz u drugu običnu scenu završava iznenađenje.")}</p>
          {locations.filter(n=>n.def.surprise).map(n=><button key={n.id} disabled={busy||!story.available.includes(n.id)} onClick={()=>send({id:n.id},true)}>{tr("Pregled iznenađenja ·")} {n.def.title}</button>)}
        </details>}
        <h3>{tr("Dostupne radnje")}</h3>
        {!active&&<p>{tr("Pregled je dostupan. Za primjenu pokreni ili nastavi sesiju.")}</p>}
        {!choices.length&&<p>{tr("Nema dostupnih radnji za ovu scenu.")}</p>}
        {choices.filter(n=>n.kind==='dialogue').map(n=>{
          const actor=board.cast.find(c=>c.id===n.def.speaker)
          return <details key={n.id}>
            <summary>{actor?.sheet.name||actor?.sheet.nickname||tr("Dijalog")} · {n.def.title}</summary>
            <p style={{whiteSpace:'pre-wrap'}}>{n.def.text}</p>
            {n.def.notes&&<p>{tr("Samo za DM-a ·")} {n.def.notes}</p>}
          </details>
        })}
        {choices.map(n=><button key={n.id} className="alt" onClick={()=>send({id:n.id},true)}>{n.def.title}</button>)}
        {preview&&<div ref={review} className="consequence">
          <small>{tr("Pregled posljedica")}</small>
          {preview.override&&<p className="warn">{tr("Zaobilaziš uvjete zaključane scene.")}</p>}
          {preview.skipped.length>0&&<p className="warn">{tr("Nakon prijelaza više neće biti dostupno ·")} {preview.skipped.map(id=>node(id).def.title).join(', ')}</p>}
          {node(preview.current).kind==='ending'&&<p className="warn">{tr("Ova radnja vodi do završetka priče. Sesija ostaje otvorena.")}</p>}
          {preview.fired.map(id=><p key={id}>{node(id).def.title} · {node(id).def.public?tr("Javno"):tr("Privatno")}</p>)}
          {Object.entries(preview.facts).filter(([k,v])=>story.world.facts[k]!==v).map(([k,v])=><p key={k}>{k} · {String(story.world.facts[k]??'—')} → {String(v)}</p>)}
          <p>{tr("Odredište ·")} {node(preview.current).def.title}</p>
          <button disabled={!active} onClick={commit}>{preview.override?tr("Zaobiđi uvjete"):tr("Potvrdi radnju")}</button> <button className="alt" onClick={()=>setPreview(null)}>{tr("Odustani")}</button>
        </div>}
        <details><summary>{tr("Napredak priče")}</summary>
          {story.world.done.map(id=><p key={id}>{node(id)?.def.title||id}</p>)}
          {Object.entries(story.world.visits).map(([id,count])=><p key={id}>{node(id)?.def.title||id} · {count}×</p>)}
        </details>
        <details><summary>{tr("DM pomoćnik")}</summary><p>{tr("Pročitaj tekst i pričekaj odluku grupe. Odaberi radnju za pregled posljedica prije potvrde.")}</p></details>
      </fieldset>
      {error&&<p role="alert">{tr(error)}</p>}
    </div>
  </article>
}
