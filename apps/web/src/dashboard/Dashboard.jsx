import {StatusBar} from './StatusBar.jsx'
import {useLanguage,LanguageButton} from '../language.jsx'
import {useGameSync} from './useGameSync.js'
import Readiness from './Readiness.jsx'
import Collection from './Collection.jsx'
import Workspace from './Workspace.jsx'
import BattleMap from './BattleMap.jsx'
import Quick from './Quick.jsx'
import Screen from './Screen.jsx'
import React,{useEffect,useState} from 'react'
import Script from './Script.jsx'
import Cast from './Cast.jsx'
import Group from './Group.jsx'
import Combat from './Combat.jsx'
import Approvals from './Approvals.jsx'
import Polls from './Polls.jsx'
import Dice from './Dice.jsx'
import Journal from './Journal.jsx'
import './dashboard.css'
import {Party,WaitingRoom} from './Party.jsx'

import {api} from './api.js'
const labels={scheduled:'Planirana',active:'U tijeku',paused:'Pauzirana',ended:'Završena'}
const errors={400:'Provjeri unesene podatke.',401:'Provjeri prijavu i lozinku.',403:'Nemaš pristup ovoj radnji.',409:'Sukob podataka. Provjeri stanje igre ili odaberi drugo ime.',429:'Pričekaj prije novog pokušaja.'}

function TrialEntry({failure}){
  const {lang}=useLanguage()
  const [error,setError]=useState(false)
  const [busy,setBusy]=useState(false)
  const en=lang==='en'
  async function enter(e){
    e.preventDefault()
    const input=e.currentTarget.elements.seat.value.trim()
    const code=(input.startsWith(location.origin+'/seat/')?input.slice(location.origin.length+6):input).toLowerCase()
    setError(false)
    setBusy(true)
    try{
      const path='/seat/'+code
      if(!/^(?:\d{6}|[a-f0-9]{12}|[a-f0-9]{32})$/.test(code))throw Error()
      const response=await fetch(path,{method:'HEAD',cache:'no-store'})
      if(response.status===429){setError('limit');setBusy(false);return}
      if(!response.ok)throw Error()
      location.replace(path)
    }catch{setError(true);setBusy(false)}
  }
  return <main className="dm">
    <header>NEON SAINTS · Wi-Fi <LanguageButton/></header>
    <form className="login" onSubmit={enter}>
      <h2>{en?'Join rehearsal':'Ulazak u probu'}</h2>
      {failure&&<p role="alert">{en?'Sign-in failed. Check Wi-Fi and use the code from the current rehearsal.':'Prijava nije uspjela. Provjeri Wi-Fi i koristi kod iz trenutačne probe.'}</p>}
      <p>{en?'Enter the 6 digits shown for DOC or HEX on the PC. DM access is only available on the host PC.':'Upiši 6 znamenki za DOC-a ili HEX-a iz crnog prozora. DM pristup radi samo na računalu koje pokreće probu.'}</p>
      <label>{en?'Player code':'Kod igrača'}<input name="seat" placeholder={en?"Code or full link":"Kod ili cijela poveznica"} required autoComplete="off" autoCapitalize="none" spellCheck={false}/></label>
      <button disabled={busy}>{en?'Join game':'Uđi u igru'}</button>
      {error&&<p role="alert">{error==='limit'?(en?'Too many attempts. Try again in a minute.':'Previše pokušaja. Pokušaj ponovno za minutu.'):(en?'Check the code and port. DM access requires the host PC.':'Provjeri kod i port. DM može pristupiti samo s računala koje pokreće probu.')}</p>}
      <p>{en?'Use the code for this rehearsal':'Koristi kod za ovu probu'} · {location.host}</p>
    </form>
  </main>
}

export default function Dashboard({trial=false}){
  const {t,lang,locale}=useLanguage()
  const settings=React.useRef(null)
  const [libraryHost,setLibraryHost]=useState(null)
  const [statusHost,setStatusHost]=useState(null)
  const quick=React.useRef(null)
  const openMap=React.useRef(null)
  const mapPanel=React.useRef(null)
  const [code,setCode]=useState(()=>new URLSearchParams(location.hash.slice(1)).get('join')||'')
  const [room,setRoom]=useState(null)
  const [user,setUser]=useState(null), [games,setGames]=useState([]), [board,setBoard]=useState(null)
  const [busy,setBusy]=useState(false), [error,setError]=useState(''), [hidden,setHidden]=useState(false)
  const [docMode,setDocMode]=React.useState(false)
  const sync=useGameSync(room?room.game:board?.game.details.id,!room,setBoard)
  function clear(){
    delete sessionStorage.waitingRoom
    delete sessionStorage.dmToken
    setBoard(null);setGames([]);setUser(null);setRoom(null)
  }
  async function run(task){
    setBusy(true);setError('')
    try{await task()}catch(code){
      if(code===401)clear()
      if(code===403||code===404)setBoard(null)
      setError(errors[code]||'Podaci nisu potvrđeni. Provjeri vezu i osvježi prikaz.')
    }finally{setBusy(false)}
  }
  async function load(preferred,keepSessionView=false){
    if(!keepSessionView)setBoard(null)
    const me=await api('/me')
    setUser(me)
    if(code)return
    if(sessionStorage.waitingRoom){
      const saved=JSON.parse(sessionStorage.waitingRoom)
      if(saved.user===me.id){setRoom(saved);return}
    }
    const list=await Promise.all(me.games.filter(g=>g.role==='dm').map(g=>api('/games/'+g.game_id)))
    const choices=list.filter(g=>g.role==='dm'&&!g.details.archived)
    setGames(choices)
    const key='dm.game.'+me.id
    const game=choices.find(g=>g.details.id===(preferred??localStorage[key]))??choices[0]
    if(!game)return
    const base='/games/'+game.details.id
    const [{sessions},story,cast,maps,assets,combat]=await Promise.all(['/sessions','/story','/characters','/maps','/assets','/combat'].map(path=>api(base+path)))
    if(!story.nodes)throw 403
    localStorage[key]=game.details.id
    setBoard({base,game,sessions,story,cast,maps,assets,combat})
  }
  useEffect(()=>{
    if(sessionStorage.dmToken)run(()=>load())
    const hide=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open],.dmTool:popover-open'))setHidden(true)}
    window.addEventListener('keydown',hide)
    return ()=>window.removeEventListener('keydown',hide)
  },[])
  const submit=fn=>e=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(e.currentTarget))
    const mode=e.nativeEvent.submitter?.value
    run(()=>fn(data,mode))
  }
  if(trial&&!user)return sessionStorage.dmToken&&!error?<main className="dm">{t('Provjeravam stanje…')}</main>:<TrialEntry failure={error}/>
  const live=board?.sessions.find(s=>['active','paused'].includes(s.status))
  function transition(s,action){
    if(action==='end'&&!confirm(lang==='en'?'End session “'+s.title+'” and save the summary?':'Završiti sesiju „'+s.title+'” i spremiti sažetak?'))return
    run(async()=>{
      await api(board.base+'/sessions/'+s.id,'PATCH',{action})
      await load(board.game.details.id,true)
    })
  }
  return <>
    {hidden&&<div className="dm curtain"><button autoFocus onClick={()=>setHidden(false)}>{t('Zatvori zastor')}</button></div>}
    <main className="dm" hidden={hidden} inert={hidden} style={hidden?{display:'none'}:undefined}>
    {room&&docMode?<header className="docTop">
      <a href="/">NEON SAINTS</a><span>{lang==='en'?'Players':'Igrači'}</span>
      {sync&&<span className="gameSync" role="status" data-sync={sync}>{sync==='offline'?(lang==='en'?'Offline':'Bez veze'):(lang==='en'?{connecting:'Connecting',live:'Live',polling:'Periodic refresh'}:{connecting:'Povezivanje',live:'Uživo',polling:'Periodičko osvježavanje'})[sync]}</span>}
      <strong>{user?.profile?.displayName}</strong><LanguageButton/>
      <button className="alt" onClick={()=>setHidden(true)}>{lang==='en'?'Curtain':'Zastor'} · Esc</button>
      <button disabled={busy} className="alt" onClick={()=>run(async()=>{try{await api('/logout','POST')}finally{clear()}})}>{t('Odjava')}</button>
    </header>:<header><a href="/">NEON SAINTS</a> / {room||code?t('Igrači'):t('DM ploča')}<LanguageButton/>
      {sync&&<span className="gameSync" role="status" data-sync={sync}>{sync==='offline'?(lang==='en'?'Offline':'Bez veze'):t({connecting:'Povezivanje',live:'Uživo',polling:'Periodičko osvježavanje'}[sync])}</span>}
      <span id="dm-layout-controls"/>
      {board&&!room&&<button onClick={()=>openMap.current?.()}>{t('Otvori kartu')}</button>}
      {board&&!room&&<Quick launcher={quick} key={board.base} board={board} live={live} update={patch=>setBoard(old=>old?.base===board.base?{...old,...patch}:old)}/>}
      <button onClick={()=>setHidden(true)}>{t('Zastor · Esc')}</button>
    </header>}
    {error&&<p role="alert">{t(error)}</p>}
    {busy&&<p role="status">{t('Provjeravam stanje…')}</p>}
    <StatusBar.Provider value={statusHost}>
    <fieldset disabled={busy}>
    {!user?<form className="login" onSubmit={submit(async(data,mode)=>{
      const auth=await api('/'+mode,'POST',data)
      sessionStorage.dmToken=auth.token
      await load()
    })}>
      <small>{t('Privatni prostor')}</small><h2>{t(code?'Prijava za igrača':'Prijava za DM-a')}</h2>
      <label>{t('Korisničko ime')}<input required name="username" minLength={2} maxLength={40} autoComplete="username"/></label>
      <label>{t('Lozinka · najmanje 12 znakova')}<input type="password" name="password" required minLength={12} maxLength={256} autoComplete="current-password"/></label>
      <button value="login">{t('Prijavi se')}</button> <button className="alt" value="register">{t('Registriraj se')}</button>
    </form>:<>
      {!(room&&docMode)&&<nav>{user.profile?.displayName}
        {!!games.length&&<select aria-label={t('Igra')} value={board?.game.details.id||''} onChange={e=>run(()=>load(e.target.value))}>
          <option value="" disabled>{t('Odaberi igru')}</option>
          {games.map(({details:g})=><option key={g.id} value={g.id}>{g.title}</option>)}
        </select>}
        {board&&!room&&<div className="dmStatusBar" ref={setStatusHost}/>}
        {!room&&<button onClick={()=>run(()=>load(board?.game.details.id))}>{t('Osvježi')}</button>}
        <button className="alt" onClick={()=>run(async()=>{try{await api('/logout','POST')}finally{clear()}})}>{t('Odjava')}</button>
      </nav>}
      {room?<WaitingRoom setDocMode={setDocMode} docMode={docMode} audioLive={sync==='live'} userId={user.id} room={room} leave={()=>{delete sessionStorage.waitingRoom;setRoom(null);run(()=>load())}}/>:<>
      <div className="dmSettings" ref={settings} tabIndex={-1}>
      <div className="dmSettingsTitle">
        <h2>{lang==='en'?'Settings':'Postavke'}</h2>
        <button className="alt" onClick={()=>settings.current.hidePopover()}>{lang==='en'?'Close':'Zatvori'} ×</button>
      </div>
      <details open={!!code}><summary>{t('Pridruži se igri')}</summary>
        <form onSubmit={submit(async data=>{
          const result=await api('/join','POST',{code:data.code.trim()})
          sessionStorage.waitingRoom=JSON.stringify({...result,user:user.id})
          history.replaceState(null,'','/?dm')
          setCode('');setBoard(null);setGames([]);setRoom(result)
        })}>
          <input required name="code" defaultValue={code} aria-label={t('Kod pozivnice')} placeholder={t('Kod pozivnice')}/>
          <button>{t('Pošalji zahtjev')}</button>
        </form>
      </details>
      {user.games.filter(g=>g.role!=='dm').map(g=><button key={g.game_id} onClick={()=>{
        const selected={game:g.game_id,state:'accepted',user:user.id}
        sessionStorage.waitingRoom=JSON.stringify(selected)
        setBoard(null);setGames([]);setRoom(selected)
      }}>{t('Čekaonica ·')} {g.game_id.slice(0,8)}</button>)}
      <details open={!code&&!games.length&&!busy&&!user.games.length}><summary>{t('Nova igra · Neon Saints')}</summary>
        <form onSubmit={submit(async data=>load((await api('/games','POST',data)).game))}>
          <input required name="title" placeholder={t('Naziv igre')} aria-label={t('Naziv igre')}/>
          <label>{t('Početni listovi')}<select name="roster" defaultValue="neon-saints"><option value="neon-saints">{t('Neon Saints · 4 pripremljena lika')}</option><option value="empty">{t('Prazni listovi')}</option></select></label>
          <button>{t('Kreiraj igru')}</button>
        </form>
      </details>
      {board&&<div ref={setLibraryHost}/>}
      </div>
      {board&&<Collection libraryHost={libraryHost} sessionId={live?.id} story={board.story} assets={board.assets} covered={hidden} key={'audio'+board.base} base={board.base} refresh={async()=>{
        const assets=await api(board.base+'/assets')
        setBoard(old=>old?.base===board.base?{...old,assets}:old)
      }}/>}
      {board&&<Workspace settings={settings} base={board.base} covered={hidden} key={board.base} storage={JSON.stringify(["dm-work-v1",user.id,board.base])} quick={quick} openMap={openMap} mapPanel={mapPanel}>
        <BattleMap panelId="map" mapPanel={mapPanel} base={board.base} scene={board.story.nodes.find(n=>n.id===board.story.current)}/>
        <Approvals panelId="approvals" key={board.base} base={board.base} update={patch=>setBoard(old=>old?.base===board.base?{...old,...patch,review:(old.review||0)+1}:old)}/>
        <Polls panelId="polls" key={'polls'+board.base} base={board.base} live={live} dm revision={board.review}/>
        <Combat panelId="combat" key={board.base} board={board} live={live} update={patch=>setBoard(old=>old?.base===board.base?{...old,...patch}:old)}/>
        <Dice panelId="dice" key={board.base} base={board.base} board={board} update={patch=>setBoard(old=>old?.base===board.base&&patch.combat.version>=old.combat.version?{...old,...patch}:old)}/>
        <Screen panelId="screen" key={'screen'+board.base} base={board.base} story={board.story}/>
        <Journal panelId="journal" key={'journal'+board.base} base={board.base}/>
        <Party panelId="party" revision={board.review} key={board.base} base={board.base} live={live} reload={()=>run(()=>load(board.game.details.id))} expired={clear}/>
        <article data-panel-id="sessions"><small>{t('01 / Sesije')}</small>
          {board.sessions.filter(s=>s.status!=='ended').sort((a,b)=>Number(b===live)-Number(a===live)).map(s=><div key={s.id} data-session={s.id} className={s===live?'currentSession':undefined}>
            <h3>{s.title} · {t(labels[s.status])}</h3>
            {s.scheduled!=null&&<p>{new Date(s.scheduled).toLocaleString(locale)}</p>}
            {s===live?<><button onClick={()=>transition(s,s.status==='active'?'pause':'resume')}>{s.status==='active'?t('Pauziraj'):t('Nastavi')}</button> <button className="alt" onClick={()=>transition(s,'end')}>{t('Završi')}</button></>:<button disabled={!!live} onClick={()=>transition(s,'start')}>{t('Pokreni')}</button>}
          </div>)}
          <form onSubmit={submit(async data=>{
            const {session}=await api(board.base+'/sessions','POST',{title:data.title,scheduled:data.scheduled?new Date(data.scheduled).getTime():null})
            await load(board.game.details.id,true)
            requestAnimationFrame(()=>{
              const item=document.querySelector('[data-session="'+CSS.escape(session)+'"]')
              item?.parentElement.querySelector('form')?.reset()
              item?.querySelector('button')?.focus()
            })
          })}><input name="title" required placeholder={t('Naziv sesije')} aria-label={t('Naziv sesije')}/>
            <label>{t('Termin (neobavezno)')} <input type="datetime-local" name="scheduled"/></label>
            <button>{t('Dodaj sesiju')}</button></form>
          <details><summary>{t('Završene sesije')}</summary>{board.sessions.filter(s=>s.status==='ended').map(s=><details key={s.id}>
            <summary>{s.title}</summary>
            <p>{t('Trajanje ·')} {Math.floor(s.duration/60000)} min {Math.floor(s.duration/1000)%60} s</p>
            <form onSubmit={submit(async data=>{
              await api(board.base+'/sessions/'+s.id,'PATCH',{action:'summary',summary:data.summary})
              await load(board.game.details.id)
            })}>
              <textarea name="summary" aria-label={t('Sažetak')} rows={6} maxLength={20000} defaultValue={s.summary}/>
              <button>{t('Spremi sažetak')}</button>
            </form>
          </details>)}</details>
        </article>
        <Script panelId="script" key={board.base+board.story.version} board={board} live={live} user={user} update={story=>setBoard(old=>old?.base===board.base?{...old,story}:old)}/>
        <Readiness panelId="prep" board={board} update={story=>setBoard(old=>old?.base===board.base&&old.story.version<=story.version?{...old,story}:old)}/>
        <Group panelId="group" key={board.base} board={board} live={live} update={patch=>setBoard(old=>old?.base===board.base?{...old,...patch}:old)}/>
        <Cast panelId="cast" key={board.base} board={board} live={live} update={patch=>setBoard(old=>old?.base===board.base?{...old,...patch}:old)}/>
      </Workspace>}
      </>}
    </>}
    </fieldset>
    </StatusBar.Provider>
  </main></>
}
