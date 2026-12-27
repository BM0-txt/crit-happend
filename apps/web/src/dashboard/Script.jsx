import {StatusItem} from './StatusBar.jsx'
import {useLanguage} from '../language.jsx'
import {SceneKit} from '../campaign/Materials.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {api} from './api.js'
import {Navigator,History} from './Navigator.jsx'

function useChecklist(key){
  const [tasks,set]=useState(()=>{
    try{
      const data=JSON.parse(localStorage.getItem(key))
      if(Array.isArray(data)&&data.every(t=>typeof t?.text==='string'&&typeof t.done==='boolean'))return data
    }catch{}
    return []
  })
  const [failed,warn]=useState(false)
  function change(next){
    set(next)
    try{localStorage.setItem(key,JSON.stringify(next));warn(false)}catch{warn(true)}
  }
  return [tasks,change,failed]
}

function Reader({text,storage,active=true,modern,sizeKey}){
  useEffect(()=>{if(!active)play(false)},[active])
  const {t:tr}=useLanguage()
  const box=useRef(null)
  const [speed,setSpeed]=useState(28),[classicSize,setClassicSize]=useState(24),[playing,play]=useState(false)
  const [readingSize,setReadingSize]=useState(()=>{
    try{
      const px=Number(localStorage.getItem(sizeKey))
      if(Number.isInteger(px)&&px>=13&&px<=42)return px
    }catch{}
    return 16
  })
  const size=modern?readingSize:classicSize
  function setSize(px){
    if(!modern)return setClassicSize(px)
    setReadingSize(px)
    try{localStorage.setItem(sizeKey,String(px))}catch{}
  }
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
    const pauseForTool=e=>{
      if(e.newState==='open'&&e.target.matches('.dmTool'))play(false)
    }
    document.addEventListener('beforetoggle',pauseForTool,true)
    let pos=el.scrollTop
    const timer=setInterval(()=>{
      pos+=speed/25
      el.scrollTop=pos
      if(el.scrollTop+el.clientHeight>=el.scrollHeight-1)play(false)
    },40)
    return ()=>{
      clearInterval(timer)
      document.removeEventListener('beforetoggle',pauseForTool,true)
    }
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
      <label>{tr("Slova")}{modern&&" · "+size+" px"} <input type="range" min={modern?13:16} max="42" value={size} onChange={e=>setSize(+e.target.value)}/></label>
    </nav>
  </>
}

export default function Script({board,live,user,update,modern=false,reading=true}){
  const {t:tr}=useLanguage()
  const {lang}=useLanguage()
  const en=lang==='en'
  const {story,base}=board
  const path=base+'/story'
  const node=id=>story.nodes.find(n=>n.id===id)
  const scene=node(story.current)
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[preview,setPreview]=useState(null)
  const [tab,choose]=useState('read')
  const [tasks,change,failed]=useChecklist(JSON.stringify(['dm-tasks',user.id,board.game.details.id,scene.id]))
  const draftKey=JSON.stringify(['dm-scene-draft',user.id,board.game.details.id,scene.id])
  const saved=scene.def.notes||''
  const [savingNote,saving]=useState(false)
  const [notes,setNotes]=useState(()=>{
    try{
      const draft=JSON.parse(sessionStorage.getItem(draftKey))
      if(draft?.original===saved&&typeof draft.text==='string')return draft.text
    }catch{}
    return saved
  })
  function write(text){
    setNotes(text)
    try{
      if(text===saved)sessionStorage.removeItem(draftKey)
      else sessionStorage.setItem(draftKey,JSON.stringify({original:saved,text}))
    }catch{}
  }
  const done=tasks.filter(t=>t.done).length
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
    saving(command.action==='define'&&command.id===scene.id)
    setBusy(true);setError('');setPreview(null)
    try{
      const data=await api(path+(simulate?'/preview':''),'POST',{...command,version:story.version,actionId:crypto.randomUUID()})
      if(simulate)setPreview({...data,id:command.id})
      else {
        if(command.action==='define'&&command.id===scene.id){
          try{sessionStorage.removeItem(draftKey)}catch{}
        }
        update(data)
      }
    }catch(e){
      setError(e===409?"Stanje igre ili uvjeti scene su se promijenili. Kopiraj nacrt prije osvježavanja.":"Radnja nije potvrđena. Provjeri vezu i ovlasti.")
    }finally{setBusy(false);saving(false)}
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
  const readingScope=modern&&live ? 'session-'+live.id : story.world.visits[scene.id]
  const bookmark=['script',user.id,board.game.details.id,scene.id,readingScope].join('/')
  const hide=id=>modern&&tab!==id
  return <article className="script">
    <small>{tr("02 / Trenutna scena ·")} {scene.def.public?tr("Javna"):tr("Privatna")}</small>
    <h2>{scene.def.title}</h2>
    {scene.kind==='ending'&&<p className="warn">{tr("Završetak priče · sesiju možeš zasebno završiti u panelu Sesije.")}</p>}
    {modern&&<StatusItem>
      <span className="dmNoteStatus" role="status" data-state={savingNote||notes!==saved?'draft':'ok'}>
        {en?'Notes':'Bilješke'} · {savingNote?(en?'Saving…':'Spremam…'):notes!==saved?(en?'Draft':'Nacrt'):saved?(en?'Saved':'Spremljeno'):(en?'Empty':'Prazno')}
      </span>
    </StatusItem>}
    {modern&&<nav className="sceneTabs" aria-label={en?'Scene tools':'Alati scene'}>
      {Object.entries({read:en?'Read aloud':'Čitanje',tasks:(en?'Tasks':'Zadaci')+(tasks.length?' '+done+'/'+tasks.length:''),notes:(en?'Notes':'Bilješke')+(notes!==(scene.def.notes||'')?' •':''),control:en?'Scenes':'Scene'}).map(([id,label])=>
        <button key={id} className="alt" aria-pressed={tab===id} onClick={()=>choose(id)}>{label}</button>)}
    </nav>}
    <div hidden={hide('read')} className="sceneText">
    <button hidden={modern} className="alt" onClick={()=>setFocus(!focus)}>{focus?tr("Prikaži DM kontrole"):tr("Samo tekst za čitanje")}</button>
    <Reader modern={modern} sizeKey={"dm-reader-size:"+user.id} active={reading&&!hide('read')} key={bookmark} storage={bookmark} text={scene.def.text}/>
    </div>
    {modern&&<section hidden={hide('notes')} className="sceneNotes">
      <label>{tr('Privatne bilješke DM-a')}
        <textarea disabled={busy} rows={5} maxLength={16000} value={notes} onChange={e=>write(e.target.value)}/>
      </label>
      <button disabled={busy||notes===(scene.def.notes||'')} onClick={()=>send({action:'define',id:scene.id,kind:scene.kind,definition:{...scene.def,notes}})}>
        {en?'Save notes':'Spremi bilješke'}
      </button>
    </section>}
    <div hidden={!modern&&focus}>
      <div hidden={hide('control')}>

      {story.nodes.some(n=>n.def.mapId)&&<div>
        <label><input type="checkbox" checked={!!story.world.followSceneMap} disabled={busy}
          onChange={e=>send({action:'followSceneMap',enabled:e.target.checked})}/>
          {tr("Automatski mijenjaj kartu grupe sa scenom")}</label>
        <small>{tr("Uključivanjem se odmah prikazuje karta javne scene. Privatna scena ili scena bez karte skriva grupnu kartu. Osobne dodjele ostaju.")}</small>
      </div>}
      {(scene.def.mapId||scene.def.itemIds?.length>0)&&<SceneKit base={base} scene={scene}/>}
      <p>{tr("Posjet ·")} {story.world.visits[scene.id]||1} {tr("/ Dovršene radnje ·")} {story.world.done.length}</p>
      <details><summary>{tr("Privatne bilješke DM-a")}</summary><p>{scene.def.notes||tr("Nema bilješki.")}</p></details>
      </div>
      <fieldset disabled={busy}>
        <div hidden={hide('control')}>
        <Navigator story={story} simulate={(id,override=false)=>send({id,override},true)}/>
        <History path={path} story={story}/>
        <details><summary>{tr("Uredi skriptu")}</summary>
          <form onSubmit={define('edit')}>
            <label>{tr("Tekst za čitanje")}<textarea name="text" maxLength={16000} defaultValue={scene.def.text} rows={6}/></label>
            <label>{tr("Samo za DM-a")}<textarea name="notes" maxLength={16000} value={notes} onChange={e=>write(e.target.value)} rows={3}/></label>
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
        </div>
        <div hidden={hide('tasks')}>
        {modern&&<section className="sceneTasks">
          <small>{en?'Personal checklist · this browser':'Osobni popis · ovaj preglednik'}</small>
          {tasks.map((task,i)=><div key={i}>
            <label><input type="checkbox" checked={task.done} onChange={()=>change(tasks.map((v,j)=>i===j?{...v,done:!v.done}:v))}/>{task.text}</label>
            <button className="alt" aria-label={(en?'Remove ':'Ukloni ')+task.text} onClick={()=>change(tasks.filter((_,j)=>i!==j))}>×</button>
          </div>)}
          <form onSubmit={e=>{
            e.preventDefault()
            const input=e.currentTarget.elements.task
            if(input.value.trim()){change([...tasks,{text:input.value.trim(),done:false}]);input.value=''}
          }}>
            <input name="task" maxLength={200} required aria-label={en?'New task':'Novi zadatak'} placeholder={en?'New task…':'Novi zadatak…'}/>
            <button>{en?'Add':'Dodaj'}</button>
          </form>
          {failed&&<p role="alert">{en?'Browser could not save this list.':'Preglednik nije spremio popis.'}</p>}
        </section>}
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
        </div>
        {preview&&(!modern||tab==='control'||tab==='tasks')&&<div ref={review} className="consequence">
          <small>{tr("Pregled posljedica")}</small>
          {preview.override&&<p className="warn">{tr("Zaobilaziš uvjete zaključane scene.")}</p>}
          {preview.skipped.length>0&&<p className="warn">{tr("Nakon prijelaza više neće biti dostupno ·")} {preview.skipped.map(id=>node(id).def.title).join(', ')}</p>}
          {node(preview.current).kind==='ending'&&<p className="warn">{tr("Ova radnja vodi do završetka priče. Sesija ostaje otvorena.")}</p>}
          {preview.fired.map(id=><p key={id}>{node(id).def.title} · {node(id).def.public?tr("Javno"):tr("Privatno")}</p>)}
          {Object.entries(preview.facts).filter(([k,v])=>story.world.facts[k]!==v).map(([k,v])=><p key={k}>{k} · {String(story.world.facts[k]??'—')} → {String(v)}</p>)}
          <p>{tr("Odredište ·")} {node(preview.current).def.title}</p>
          <button disabled={!active} onClick={commit}>{preview.override?tr("Zaobiđi uvjete"):tr("Potvrdi radnju")}</button> <button className="alt" onClick={()=>setPreview(null)}>{tr("Odustani")}</button>
        </div>}
        <div hidden={hide('control')}>
        <details><summary>{tr("Napredak priče")}</summary>
          {story.world.done.map(id=><p key={id}>{node(id)?.def.title||id}</p>)}
          {Object.entries(story.world.visits).map(([id,count])=><p key={id}>{node(id)?.def.title||id} · {count}×</p>)}
        </details>
        <details><summary>{tr("DM pomoćnik")}</summary><p>{tr("Pročitaj tekst i pričekaj odluku grupe. Odaberi radnju za pregled posljedica prije potvrde.")}</p></details>
        </div>
      </fieldset>
      {error&&<p role="alert">{tr(error)}</p>}
    </div>
  </article>
}
