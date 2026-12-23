import {useLanguage} from '../language.jsx'
import {PanelNavigation} from './Workspace.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {Setup,Rewards,Settings,outcomes} from './Encounter.jsx'
import Turn from './Turn.jsx'
import './combat.css'
import Distribute from './Distribute.jsx'
import {nextIndex} from '../../../../packages/shared/initiative.js'

function DamageProposal({p,name,path,unit,version,busy,send}){
  const {t}=useLanguage()
  const [value,setValue]=useState(String(p.amount))
  const [preview,setPreview]=useState(null)
  const amount=Number(value)
  const valid=value!==''&&Number.isSafeInteger(amount)&&amount>=0&&amount<=1000000
  const key=JSON.stringify([path,version,p.roll,unit?.hp,unit?.tempHp,amount])
  const current=preview?.key===key?preview:null
  const [retry,setRetry]=useState(0)
  React.useEffect(()=>{
    if(!valid)return
    let active=true
    const timer=setTimeout(async()=>{
      try{
        const result=await api(path+'/preview','POST',{target:p.target,type:p.type,amount})
        if(active)setPreview({key,...result})
      }catch{if(active)setPreview({key,error:true})}
    },160)
    return ()=>{active=false;clearTimeout(timer)}
  },[key,valid,retry,amount,path,p.target,p.type])
  return <form className="pendingDamage" onSubmit={event=>{
    event.preventDefault()
    if(!busy&&valid&&current?.after)send('damage',{target:p.target,type:p.type,amount,attackRoll:p.roll})
  }}>
    <h4>{t('Šteta čeka potvrdu')} · #{p.roll}</h4>
    <div>{name(p.source)} → <strong>{name(p.target)}</strong> · Fire Bolt · {t('Vatrena šteta')} {p.amount}</div>
    <label>{t('Iznos štete')}<input name="amount" type="number" min="0" max="1000000" required value={value} onChange={e=>setValue(e.target.value)} disabled={busy}/></label>
    <output aria-live="polite">
      {valid&&current?.after?<><strong>{name(p.target)} · HP {unit.hp} → {current.after.hp}</strong>
        {!!unit.tempHp&&<div>{t('Privremeni HP')} {unit.tempHp} → {current.after.tempHp??unit.tempHp}</div>}
        {amount!==current.amount&&<div>{t('Stvarna šteta')} · {current.amount}</div>}
      </>:valid&&!current?'…':null}
    </output>
    {valid&&current?.error&&<button type="button" onClick={()=>{setPreview(null);setRetry(n=>n+1)}}>{t('Ponovi pregled HP-a')}</button>}
    <button disabled={busy||!valid||!current?.after}>{t('Primijeni štetu')}</button>
  </form>
}

const states={idle:'Bez susreta',ready:'Pripremljeno',active:'U tijeku',paused:'Pauza',ended:'Završeno'}
const labels={prepare:'Priprema',start:'Početak',pause:'Pauza',resume:'Nastavak',next:'Novi potez',order:'Redoslijed',undo:'Povrat',redo:'Ponovljeni potez',spend:'Radnja',add:'Novi sudionik',damage:'Šteta',heal:'Liječenje',temp:'Privremeni HP',death:'Provjera smrti',stabilize:'Stabilizacija',revive:'Oživljavanje',effect:'Efekt',concentration:'Koncentracija',configure:'Promjena sudionika',settings:'Postavke',end:'Završetak',resetTurn:'Obnova poteza',rest:'Odmor'}
export default function Combat({board,live,update}){
  const launch=React.useContext(PanelNavigation)
  const {t:tr}=useLanguage()
  const {combat:f,base,cast}=board
  const path=base+'/combat'
  const [open,toggle]=useState(['active','paused'].includes(f.status))
  const [busy,lock]=useState(false),[message,notify]=useState('')
  const [selected,select]=useState(''),[inventory,setInventory]=useState(null),[history,setHistory]=useState(null)
  const playing=live?.status==='active'
  const active=f.status==='active',ready=f.status==='ready',paused=f.status==='paused'
  const name=id=>{const s=cast.find(c=>c.id===id)?.sheet;return s?.nickname||s?.name||id}
  const index=f.units.findIndex(u=>u.id===f.current)
  const next=f.units[nextIndex(f.units,index)]
  const current=f.units[index]
  const chosen=f.units.find(u=>u.id===selected)||current||f.units[0]
  const present=id=>f.units.some(u=>u.id===id)
  const club=present('rina')&&present('kade')&&cast.some(c=>c.id==='guard'&&c.sheet.life==='alive')
  const backup=club&&!present('guard')&&cast.filter(c=>c.kind==='pc'&&present(c.id)).length===4
  async function run(task){
    lock(true);notify('')
    try{await task()}catch(e){
      notify(e===409?tr("Stanje se promijenilo ili radnja nije dopuštena. Provjeri sesiju, redoslijed i resurse te osvježi borbu."):e===400?tr("Provjeri vrijednosti, HP i nazive efekata."):tr("Radnja nije potvrđena. Osvježi borbu prije ponavljanja."))
    }finally{lock(false)}
  }
  async function refresh(){
    const [combat,cast,story]=await Promise.all([path,base+'/characters',base+'/story'].map(p=>api(p)))
    update({combat,cast,story});setInventory(null);setHistory(null)
  }
  function send(action,fields={},question){
    return run(async()=>{
      const payload={...fields,action,version:f.version,actionId:crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),confirm:true,sessionId:playing?live.id:null}
      if(action==='damage'){
        const {after,amount}=await api(path+'/preview','POST',payload)
        const unit=f.units.find(u=>u.id===fields.target)
        question=name(fields.target)+(" "+tr("· Šteta")+" ")+amount+'\nHP '+unit.hp+' → '+after.hp+("\n"+tr("Privremeni HP")+" ")+(unit.tempHp||0)+' → '+(after.tempHp??unit.tempHp??0)+(after.life==='dead'?("\n"+tr("Lik umire.")):'')+("\n"+tr("Primijeniti?"))
      }
      if(question&&!confirm(question))return
      const result=await api(path,'POST',payload)
      if(fields.attackRoll)notify(tr('Šteta obrađena.'))
      setHistory(null)
      if(['start','prepare','next','undo','redo','end'].includes(action))select('')
      if(['damage','heal','revive','temp','death','stabilize','end','rest'].includes(action))await refresh()
      else update({combat:result})
      if(action==='death')notify((tr("Provjera smrti · d20 =")+" ")+result.result.face)
      if(action==='end')notify(tr("Borba je završena. Ishod i dodijeljene nagrade su spremljeni."))
    })
  }
  function reorder(i,d){
    const order=f.units.map(u=>u.id)
    const [id]=order.splice(i,1)
    order.splice(i+d,0,id)
    send('order',{order})
  }
  const ctx={f,cast,name,send,playing,path}
  return <article className={'battle'+(open?' expanded':'')}>
    <nav><small>{tr("06 / Borba ·")} {tr(states[f.status])}</small>
      <button onClick={()=>toggle(!open)}>{open?tr("Sažmi borbu"):tr("Otvori borbu")}</button>
      {open&&<button disabled={busy} className="alt" onClick={()=>run(refresh)}>{tr("Osvježi borbu")}</button>}
    </nav>
    {playing&&active&&f.pendingDamage?.filter(p=>p.session===live.id).map(p=>
      <DamageProposal key={p.roll} p={p} name={name} path={path} unit={f.units.find(u=>u.id===p.target)} version={f.version} busy={busy} send={send}/>)}
    {!open&&message&&<p role="status">{message}</p>}
    {open&&<fieldset disabled={busy}>
      <button className="alt" onClick={()=>launch('map')}>{tr('Karta borbe')}</button>
      {message&&<p role="status" className="warn">{message}</p>}
      {!playing&&<p className="warn">{tr("Za vođenje borbe pokreni ili nastavi sesiju.")}</p>}
      {f.title&&<h2>{f.title}</h2>}
      {backup&&(ready||active)&&<p className="warn">{tr("Zaštitar dolazi nakon prve runde.")}
        {active&&playing&&f.round>=2&&<button onClick={()=>send('add',
          {participant:{id:'guard',show:['name','initiative']}},
          tr("Dodati Helixova zaštitara i prikazati ime i inicijativu igračima?"))}>{tr("Dodaj pojačanje")}</button>}
      </p>}
      {f.status==='ended'&&<p>{tr("Ishod ·")} {tr(outcomes[f.outcome])}</p>}
      {(active||paused||f.status==='ended')&&<p>{tr("Runda")} {f.round} {tr("· Potezi")} {f.stats.turns} {tr("· Šteta")} {f.stats.damage} {tr("· Liječenje")} {f.stats.healed}</p>}
      <nav>
        {ready&&<button disabled={!playing||!next} onClick={()=>send('start',{},(tr("Pokrenuti borbu s")+" ")+f.units.length+(" "+tr("sudionika?")))}>{tr("Pokreni borbu")}</button>}
        {paused&&<button disabled={!playing} onClick={()=>send('resume')}>{tr("Nastavi borbu")}</button>}
        {active&&<>
          <button disabled={!playing||!next} onClick={()=>send('next',{},current.reminders.length?tr("Postoje neriješeni podsjetnici. Završiti potez?"):'')}>{tr("Sljedeći potez")}</button>
          <button className="alt" disabled={!playing||!f.canUndo} onClick={()=>send('undo')}>{tr("Vrati potez")}</button>
          <button className="alt" disabled={!playing||!f.canRedo} onClick={()=>send('redo')}>{tr("Ponovi potez")}</button>
          <button className="alt" disabled={!playing} onClick={()=>send('pause')}>{tr("Pauziraj borbu")}</button>
        </>}
      </nav>
      {(active||paused)&&<p className="turnLine">{tr("Na potezu ·")} {name(f.current)} {tr("→ Slijedi ·")} {next?name(next.id):tr('Nema živih sudionika')}</p>}
      {(ready||active||paused)&&<div className="battleGrid">
        <div>
        {f.units.map((u,i)=><div className={'orderRow'+(u.id===f.current?' now':'')} key={u.id}>
          <button className={chosen?.id===u.id?'':'alt'} onClick={()=>select(u.id)} aria-pressed={chosen?.id===u.id}>
            {u.initiative} · {name(u.id)} {u.hidden?tr("· Skriven"):''}<br/>{u.hp??'–'} / {u.maxHp??'–'} HP {u.group&&'· '+u.group}
          </button>
          {!paused&&[-1,1].map(d=><button key={d} className="alt" disabled={i+d<0||i+d>=f.units.length||active&&!playing}
            aria-label={name(u.id)+(d<0?' gore':' dolje')} onClick={()=>reorder(i,d)}>{d<0?'↑':'↓'}</button>)}
          {(active||paused)&&<div className="turnUsage">
            {[['action','Akcija'],['bonus','Bonus akcija'],['reaction','Reakcija']].map(([key,label])=>
              <span key={key} data-slot={key} className={u[key]?'unused':'spent'}>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <circle cx="8" cy="8" r="7" fill={u[key]?'#51ed94':'#ff6576'}/>
                  <path d={u[key]?'M4 8l3 3 5-6':'M4 8h8'} stroke="#101822" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                {tr(label)} · {tr(u[key]?'Neiskorištena':'Potrošena')}
              </span>)}
          </div>}
        </div>)}
        </div>
        {chosen&&<div><Turn key={chosen.id} {...ctx} u={chosen}/>
          {chosen.life==='dead'&&<>
            <button type="button" className="alt" onClick={()=>launch('map')}>{tr('Pomakni tijelo')} · {tr('Karta borbe')}</button>
            <p>{tr('Na karti uključi privatne slojeve DM-a i pronađi tokene na karti.')}</p>
            <Distribute key={chosen.id} base={base} owner={chosen.id} name={name} refresh={refresh}/>
          </>}
        </div>}
      </div>}
      {!paused&&<Setup {...ctx} scene={board.story.current} key={f.status}/>}
      <Settings {...ctx}/>
      {active&&playing&&<details onToggle={e=>{if(e.currentTarget.open&&!inventory)run(async()=>setInventory(await api(base+'/inventory')))}}><summary>{tr("Ishod i nagrade")}</summary>
        {inventory?<Rewards {...ctx} inventory={inventory}/>:<button onClick={()=>run(async()=>setInventory(await api(base+'/inventory')))}>{tr("Učitaj inventar")}</button>}
      </details>}
      <details onToggle={e=>{if(e.currentTarget.open)run(async()=>setHistory(await api(path+'/history')))}}><summary>{tr("Zapis borbe")}</summary>
        {!history?<button onClick={()=>run(async()=>setHistory(await api(path+'/history')))}>{tr("Učitaj zapis")}</button>:history.filter(r=>r.entry.command).map(({version,entry})=>{
          const c=entry.command
          const died=entry.result?.patch?.life==='dead'
          if(c.action==='death'&&died)return <p key={version} className="fatalSave">
            #{version} · {tr(labels.death)} · {name(c.target)} · d20 {c.face} · {tr('Neuspjesi')} 3/3 · {tr('Lik je umro.')}
          </p>
          if(c.action==='damage'){
            const info=entry.result?.damageInfo
            const patch=entry.result?.patch
            const type=c.type==='fire'?tr('Vatrena šteta'):tr('Šteta')+(c.type&&c.type!=='normal'?' ('+c.type+')':'')
            return <p key={version} className="damageLog">
              #{version} · {name(c.target)} · {type} {c.amount}
              {c.attackRoll!=null&&<> · {tr('Bacanje')} #{c.attackRoll} ({c.rolledDamage})</>}
              {info&&info.effectiveDamage!==c.amount&&<> · {tr('Stvarna šteta')} {info.effectiveDamage}</>}
              {patch?.hp!=null&&<> · HP {info?.hpBefore!=null&&<>{info.hpBefore} → </>}{patch.hp}</>}
              {info?.tempBefore>0&&<> · {tr('Privremeni HP')} {info.tempBefore} → {patch.tempHp??info.tempBefore}</>}
              {died&&<> · {tr('Lik je umro.')}</>}
            </p>
          }
          return <p key={version}>#{version} · {tr(labels[c.action])||c.action} {c.title||''} {c.target?name(c.target):''} {c.slot||''} {c.name||''} {c.outcome?tr(outcomes[c.outcome]):''} {entry.result?.patch?.hp!=null?'· HP '+entry.result.patch.hp:''} {c.face?'· d20 '+c.face:''}</p>
        })}
      </details>
    </fieldset>}
  </article>
}
