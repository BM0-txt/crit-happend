import {StatusItem} from './StatusBar.jsx'
import {EffectLabel} from './EffectLabel.jsx'
import {useLanguage} from '../language.jsx'
import {Listener} from './Listener.jsx'
import Sheets from './Sheets.jsx'
import Screen from './Screen.jsx'
import React,{useEffect,useState} from 'react'
import {api} from './api.js'

import {usePoll} from './usePoll.js'
import Polls from './Polls.jsx'
import Dice from './Dice.jsx'
import Journal from './Journal.jsx'
const roles=['Igrač','Pomoćni DM','Pomoćni DM · čitanje svih listova','Pomoćni DM · uređivanje svih listova']
const sessions={active:'Sesija je u tijeku',paused:'Sesija je pauzirana'}
const health={down:'Na tlu',critical:'Kritično',badlyWounded:'Teško ranjen',wounded:'Ranjen',healthy:'Dobro'}
function PublicCombat({fight}){
  const {t}=useLanguage()
  if(!fight||!['active','paused'].includes(fight.status))return null
  return <div className="publicCombat">
    <h3>{t('Borba · Runda')} {fight.round}{fight.status==='paused'?t(' · Pauza'):''}</h3>
    {fight.units.map((u,i)=><div className="person" key={i}>
      <p>{u.current?t('Na potezu · '):''}{u.name||t('Sudionik')} {u.initiative!=null&&t('· Inicijativa ')+u.initiative}</p>
      {u.hp!=null&&<p>HP {u.hp} / {u.maxHp} {t('· Privremeno')} {u.tempHp}</p>}
      {u.dead?<p>☠ {t('Mrtav')}</p>:u.band&&<p>{t(health[u.band])}</p>}
      {u.ac!=null&&<p>AC {u.ac}</p>}
      {!!u.abilities?.length&&<p>{u.abilities.join(', ')}</p>}
      {u.statuses?.map((e,j)=><p key={j}><EffectLabel effect={e}/></p>)}
    </div>)}
  </div>
}
import {PlayerMap} from './PlayerMap.jsx'
export function WaitingRoom({room,leave,userId,audioLive,setDocMode,docMode}){
  const {t}=useLanguage()
  const [data,error,reloadBattle]=usePoll(async()=>{
    const result=room.state==='pending'?await api('/join/'+room.request):room
    if(result.state!=='accepted')return result
    const base='/games/'+room.game
    const presence=await api(base+'/presence','POST')
    if(presence.status&&presence.role!=='dm')presence.fight=await api(base+'/combat')
    return presence
  },room.game,5000,true)
  const map=data?.status==='active'&&data.role!=='dm'?<PlayerMap embedded={docMode} key={'PlayerMap:'+room.game} base={'/games/'+room.game}/>:null
  const dice=data?.status?<Dice compact={docMode} key={'Dice:'+room.game} base={'/games/'+room.game} disconnected={!!error}/>:null
  const Session=docMode?'div':React.Fragment
  return <article className={docMode?'docRoom':undefined}>
    <Session {...(docMode?{className:'docSession'}:{})}>
    <small>{t('Čekaonica')}</small>
    <h2>{data?.title||'Neon Saints'}</h2>
    <p>{error?t('Provjeri vezu ili pristup igri.'):!data?t('Provjera…'):data.state==='rejected'?t('Zahtjev je odbijen.'):data.state==='pending'?t('Čeka se odobrenje DM-a.'):t(sessions[data.status])||t('Čeka se početak sesije.')}</p>
    {data?.role&&<Listener key={'Listener:'+room.game} base={"/games/"+room.game} audioLive={audioLive}/>}
    </Session>
    {data?.role&&<Sheets dice={dice} playerMap={map} setDocMode={setDocMode} userId={userId} battle={{fight:data.fight,active:data.status==='active',reload:reloadBattle}} key={'Sheets:'+room.game} base={'/games/'+room.game}/>}
    {data?.role&&<Polls base={'/games/'+room.game}/>}
    <PublicCombat fight={data?.fight}/>
    {!docMode&&map}
    {!docMode&&dice}
    {data?.status==='active'&&<Screen key={'Screen:'+room.game} base={'/games/'+room.game}/>}
    {data?.role&&<Journal base={'/games/'+room.game}/>}
    <button onClick={leave}>{t('Natrag na igre')}</button>
  </article>
}
export function Party({base,live,reload,expired,revision=0,showPlayers}){
  const {t:tr,lang}=useLanguage()
  const [invite,setInvite]=useState(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [data,failure,refresh]=usePoll(async()=>{
    const [party,invites]=await Promise.all([api(base+'/presence','POST'),api(base+'/invites')])
    return {...party,invites}
  },base+revision)
  useEffect(()=>{if(failure===401||failure===403)expired()},[failure])
  async function change(path,method,payload){
    setBusy(true);setError('')
    try{
      const result=await api(base+path,method,payload)
      if(result.code)setInvite(result)
      if(method==='DELETE'&&path==='/invites/'+invite?.invite)setInvite(null)
    }catch(e){
      if(e===401)expired()
      else setError(e===409?"Stanje se promijenilo ili je pozivnica istekla.":"Radnja nije potvrđena. Provjeri stanje i ovlasti.")
    }finally{setBusy(false);refresh()}
  }
  if(!data)return <article>
    {showPlayers&&<StatusItem><button className="alt dmOnline" onClick={showPlayers}>
      <span data-state={failure?'error':'idle'}>●</span> {lang==='en'?'Players':'Igrači'} {failure?'—':'…'}
    </button></StatusItem>}
    {failure?tr("Veza s grupom prekinuta. Pokušavam ponovno…"):tr("Provjeravam grupu…")}</article>
  const mismatch=data.session!==(live?.id??null)||data.status!==(live?.status??null)
  const players=data.members.filter(m=>m.role==='player'||m.role==='guest')
  const recent=players.filter(m=>m.recent).length
  return <article className="party">
    {showPlayers&&<StatusItem><button className="alt dmOnline" onClick={showPlayers}
      title={lang==='en'?'Players and guests with a signal in the last 30 seconds':'Igrači i gosti sa signalom u zadnjih 30 sekundi'}>
      <span data-state={failure?'error':recent?'ok':'idle'}>●</span> {lang==='en'?'Players':'Igrači'} {failure?'—':recent+'/'+players.length}
    </button></StatusItem>}
    <small>{tr("Grupa ·")} {data.members.length} {tr("/ Zahtjevi ·")} {data.pending.length}</small>
    {error&&<p role="alert">{tr(error)}</p>}
    {mismatch&&<p>{tr("Sesija je promijenjena.")} <button onClick={reload}>{tr("Učitaj promjene")}</button></p>}
    <fieldset disabled={busy}>
      {data.members.map(m=>{
        const id=m.identity_id
        const level=m.role==='player'?0:m.edit_all?3:m.read_all?2:1
        const name=m.username?'@'+m.username:(tr("Gost")+" ")+id.slice(0,8)
        return <div key={id} className="person">
          <h3>{m.display_name} {name}</h3>
          <p>{m.recent?tr("Veza potvrđena u zadnjih 30 s"):tr("Bez signala u zadnjih 30 s")}</p>
          {m.role!=='guest'&&<select aria-label={(tr("Ovlasti")+" ")+name} value={level} onChange={e=>{
            const n=Number(e.target.value)
            if(confirm(name+' · '+tr(roles[n])+'?'))change('/members/'+id,'PUT',{role:n?'co-dm':'player',readAll:n>=2,editAll:n===3})
          }}>{roles.map((text,i)=><option value={i} key={i}>{tr(text)}</option>)}</select>}
          {live&&!mismatch&&<form onSubmit={e=>{
            e.preventDefault()
            const f=new FormData(e.currentTarget)
            const present=e.nativeEvent.submitter.value==='yes'
            const controller=f.get('controller')||null
            if(!present&&!confirm((tr("Označiti")+" ")+name+(" "+tr("odsutnim i primijeniti odabranu kontrolu likova?"))))return
            change('/sessions/'+live.id+'/attendance/'+id,'PUT',{present,controller:present?null:controller})
          }}>
            <span>{m.present===null?tr("Prisutnost nije označena"):m.present?tr("Prisutan"):tr("Odsutan")}</span>
            <select name="controller" aria-label={(tr("Zamjena za")+" ")+name}>
              <option value="">{tr("Bez zamjene")}</option>
              {data.members.filter(o=>o.identity_id!==id&&o.present===1).map(o=><option key={o.identity_id} value={o.identity_id}>{o.username||o.identity_id.slice(0,8)}</option>)}
            </select>
            <button type="submit" name="state" value="yes">{tr("Prisutan")}</button>

            <button className="alt" type="submit" name="state" value="no">{tr("Odsutan")}</button>
          </form>}
        </div>
      })}
      <details><summary>{tr("Pozivnice")}</summary>
        <form onSubmit={e=>{
          e.preventDefault()
          const f=new FormData(e.currentTarget)
          change('/invites','POST',{expires:Date.now()+Number(f.get('minutes'))*60000,maxUses:Number(f.get('uses')),approval:true,target:f.get('target').trim()||null})
        }}>
          <label>{tr("Minuta")} <input type="number" required min="1" defaultValue="60" name="minutes"/></label>
          <label>{tr("Broj ulazaka")} <input type="number" required min="1" defaultValue="1" name="uses"/></label>
          <input name="target" placeholder={tr("ID računa (neobavezno)")} aria-label={tr("ID računa")}/>
          <button>{tr("Izradi pozivnicu")}</button>
        </form>
        {invite&&data.invites.some(i=>i.id===invite.invite&&i.active)&&<div>
          <p>{tr("Potrebno je odobrenje DM-a. Lokalna poveznica radi samo na ovom računalu.")}</p>
          <input readOnly aria-label={tr("Kod")} value={invite.code} onFocus={e=>e.target.select()}/>
          <p><a href={invite.link} target="_blank" rel="noreferrer">{invite.link}</a></p>
          <img width="144" alt="QR pozivnice" src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(invite.qr)}/>
        </div>}
        {data.invites.map(i=><p key={i.id}>{i.id.slice(0,8)} · {i.uses}/{i.max_uses} · {new Date(i.expires).toLocaleString('hr-HR')} {i.revoked?tr("Opozvana"):i.active?<button className="alt" onClick={()=>{
          if(confirm(tr("Opozvati pozivnicu i odbiti zahtjeve na čekanju?")))change('/invites/'+i.id,'DELETE')
        }}>{tr("Opozovi")}</button>:i.uses>=i.max_uses?tr("Iskorištena"):tr("Istekla")}</p>)}
      </details>
    </fieldset>
  </article>
}
