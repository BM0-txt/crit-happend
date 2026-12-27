import {practiceAttack} from './practiceAttack.mjs'
import PracticeMap,{usePracticeRange} from './PracticeMap.jsx'
import {spellRule} from '../../../../packages/shared/spells.js'
import {EffectSummary} from './EffectLabel.jsx'
import {createPortal} from 'react-dom'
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
const slots=[['action','Akcija','A'],['bonus','Bonus akcija','B'],['reaction','Reakcija','R']]
function TurnList({f,current,next,name,active,paused,playing,busy,message,advance,send,canEdit,inspectUnit,showHp,inlineHp=false}){
  const {lang,t:tr}=useLanguage()
  const en=lang==='en'
  return <>
        <header className="dmRound"><strong>{tr('Runda')} {f.round}</strong>
          <span>{paused?tr('Pauza'):!playing?(en?'Session inactive':'Sesija neaktivna'):(en?'On turn':'Na potezu')}</span>
        </header>
        <h3 aria-live="polite">{name(current.id)}</h3>
        <div className="dmSlots">{slots.map(([key,label])=>
          <span key={key} data-used={!current[key]}>{tr(label)}<b>{!current[key]?tr('potroseno'):paused||!playing?(en?'Paused':'Pauza'):(en?'Ready':'Dostupno')}</b></span>)}</div>
        <fieldset disabled={busy||!playing}>
          {active&&<button disabled={!next} onClick={advance}>{tr('Sljedeci potez')}</button>}
          <button className="alt" onClick={()=>send(paused?'resume':'pause')}>{tr(paused?'Nastavi borbu':'Pauziraj borbu')}</button>
        </fieldset>
        {message&&<p role="status">{message}</p>}
        {next&&<small>{en?'Next':'Slijedi'} · {name(next.id)}</small>}
        <ol>{f.units.map(u=><li key={u.id}>
          <button className="alt" aria-current={u.id===current.id?'step':undefined} onClick={()=>{inspectUnit(u.id)}}>
            <b>{u.initiative}</b><span>{name(u.id)}{u.hidden?' · '+tr('Skriven'):''}</span>
            <span className="turnResources">{u.life!=='dead'&&slots.map(([key,label,letter])=>{
              const status=tr(label)+' '+tr(u[key]?'Neiskoristena':'Potrosena')
              return <span key={key} data-slot={key} data-used={!u[key]} title={status} aria-label={status}>{letter}</span>
            })}</span>

            {u.effects.map(e=><span className="turnEffect" key={e.source+'/'+e.name}>
              <EffectSummary effect={e} manual={f.modes.effects==='manual'}/>
            </span>)}
          </button>
          <button type="button" className="alt quickHealth" disabled={busy||!canEdit(u)}
            aria-haspopup={inlineHp?undefined:'dialog'} aria-label={(en?'Change HP for ':'Promijeni HP za ')+name(u.id)+' · '+(u.hp??'-')+' HP'}
            onClick={()=>{showHp(u.id)}}>
            <small>{u.life==='dead'?(en?'Dead':'Mrtav'):(u.hp??'–')+' HP'}</small>
          </button>
        </li>)}</ol>
  </>
}
function UnitStats({unit,manual,sheet}){
  const {lang,t,sheetText}=useLanguage()
  const en=lang==='en'
  const powers=[...new Set([...(unit.abilities||[]),...(sheet?.abilities||[]),...(sheet?.spells||[]).filter(s=>spellRule(s)?.attack)])]
  return <div className="unitStats">
    <p>AC {unit.ac??'—'} · {t('Brzina')} {unit.speed??'—'} · {en?'Initiative':'Inicijativa'} {unit.initiative}</p>
    <p>{en?'Attacks and abilities':'Napadi i sposobnosti'} · {powers.map(sheetText).join(', ')||(en?'None listed':'Nisu upisani')}</p>
    {unit.effects.map(e=><p key={e.source+'/'+e.name}><EffectSummary effect={e} manual={manual}/></p>)}
  </div>
}

function Practice({exit,board,melee,liveStatus}){
  const {lang,t}=useLanguage()
  const en=lang==='en'
  const [step,move]=useState(0),[paused,pause]=useState(false),[selected,select]=useState(0)
  const [changes,change]=useState({})
  const [result,report]=useState(null)
  const amount=React.useRef(null)
  const units=[
    ['DOC',18,19,14,16,4,8,2],
    [en?'Helix agent':'Helixov agent',15,22,13,12,5,6,3],
    ['HEX',12,14,12,10,5,10,0],
    ['RIOT',8,15,15,15,5,8,3]
  ].map(([id,initiative,maxHp,ac,hp,bonusHit,die,modifier],i)=>({
    id,initiative,maxHp,ac:ac+(i===2&&step<3?5:0),hp,speed:30,bonusHit,die,modifier,abilities:['1d'+die+(modifier?' + '+modifier:'')],
    action:true,bonus:true,reaction:i!==2||step>=2,
    effects:i===2&&step<3?[{name:'Shield',turns:1,ac:5,source:id}]:[],
    ...changes[i]
  }))
  const index=step%units.length,nextIndex=(step+1)%units.length
  const current=units[index],next=units[nextIndex],unit=units[selected]
  const inspect=id=>select(units.findIndex(u=>u.id===id))
  function patch(i,values){
    change(old=>({...old,[i]:{...old[i],...values}}))
  }
  const reach=current.reach??24
  const range=usePracticeRange(board,units,index,selected,reach)
  const fmt=n=>Number(n.toFixed(2))+' '+range.unit
  const canAttack=!paused&&index!==selected&&current.hp>0&&unit.hp>0&&current.action
  function attack(){
    if(!canAttack||!range.inside)return
    const roll=practiceAttack({bonus:current.bonusHit,die:current.die,modifier:current.modifier},unit)
    patch(index,{action:false})
    if(roll.hit)patch(selected,{hp:roll.remaining})
    report({...roll,source:index,target:selected,bonus:current.bonusHit,modifier:current.modifier,ac:unit.ac,hp:unit.hp})
  }
  function opportunity(source,hp){
    const enemy=units[source]
    if(!confirm(enemy.id+' → '+current.id+' · '+(en?'Use reaction for an opportunity attack?':'Potrošiti reakciju za napad iz prilike?')))return null
    const roll=practiceAttack({bonus:enemy.bonusHit,die:enemy.die,modifier:enemy.modifier},{...current,hp})
    patch(source,{reaction:false})
    report({...roll,source,target:index,bonus:enemy.bonusHit,modifier:enemy.modifier,ac:current.ac,hp})
    return roll.remaining
  }
  function advance(){
    report(null)
    if(current.tactic!=='Dodge')patch(index,{tactic:null})
    patch(nextIndex,{tactic:null,action:true,bonus:true,reaction:true,moved:0,undoMove:null})
    move(step+1)
    select(nextIndex)
  }
  function apply(e){
    e.preventDefault()
    if(paused)return
    report(null)
    const delta=amount.current.valueAsNumber*(e.nativeEvent.submitter?.value==='damage'?-1:1)
    const hp=Math.min(unit.maxHp,Math.max(0,unit.hp+delta))
    patch(selected,{hp,...(!hp?{tactic:null}:{})})
    amount.current.value=''
  }
  function reset(){
    move(0);select(0);pause(false);change({});report(null)
    amount.current.value=''
  }
  const pendingMelee=React.useRef(melee)
  function startMelee(){
    reset()
    const cell=100/range.width
    const x=(Math.floor(range.width/2)+0.5)*cell
    change({0:{position:[x,50],reach:1},1:{position:[x+cell,50],reach:1}})
  }
  React.useEffect(()=>{
    if(!pendingMelee.current||!range.map)return
    pendingMelee.current=false
    if(range.width>=4)startMelee()
  },[range.map])
  return <div className="combatPractice">
    <nav><b>{en?'Practice · sample data':'Probna borba · ogledni podaci'}{liveStatus&&' / '+liveStatus}</b>
      <button className="alt" onClick={reset}>{en?'Reset':'Vrati na početak'}</button>
      <button className="alt" disabled={!range.map||range.width<4} onClick={startMelee}>{en?'Restart in melee':'Nova proba izbliza'}</button>
      <button className="alt" onClick={exit}>{liveStatus?(en?'Back to combat':'Povratak u borbu'):(en?'Exit practice':'Zatvori probu')}</button></nav>
    <div className="practiceAttack">
      <span>{current.id} → {index===selected?(en?'Select another token':'Odaberi drugi token'):unit.id+' · AC '+unit.ac}</span>
      <label>{en?'Range':'Doseg'}{range.estimated?' *':''}
        <select value={reach} disabled={paused} onChange={e=>patch(index,{reach:Number(e.target.value)})}>
          {[1,6,12,24].map(n=><option key={n} value={n}>{fmt(n*range.scale)}</option>)}
        </select>
      </label>
      {selected!==index&&<span className="practiceDistance" data-inside={range.inside}>
        {fmt(range.distance)} · {range.inside?(en?'In range':'U dosegu'):(en?'Out of range':'Izvan dosega')}
      </span>}
      <button type="button" disabled={!canAttack||!range.inside} onClick={attack}>{en?'Attack':'Napad'} · d20 + {current.bonusHit}</button>
      <output aria-live="polite">
        {result?<>{units[result.source].id} → {units[result.target].id} · {result.rolls.length===2?'Dodge ('+result.rolls.join(', ')+') → ':''}{result.face} + {result.bonus} = {result.total} / AC {result.ac} · {result.critical?(en?'Critical hit':'Kritični pogodak'):result.hit?(en?'Hit':'Pogodak'):(en?'Miss':'Promašaj')}
          {result.hit&&<> · {result.dice.join(' + ')}{result.modifier?' + '+result.modifier:''} = {result.damage} {en?'damage':'štete'}</>} · HP {result.hp} → {result.remaining}
        </>:paused?(en?'Paused':'Pauza'):!current.hp?(en?'Attacker unconscious':'Napadač je bez svijesti'):!current.action?(en?'Action spent':'Akcija potrošena'):!unit.hp?(en?'Select a conscious target':'Odaberi metu pri svijesti'):(en?'Practice only · no campaign changes':'Samo proba · bez promjena u kampanji')}
      </output>
    </div>
    <div className="practiceGrid">
      <PracticeMap {...{board,units,selected,select,index,paused,patch,result,canAttack,range,opportunity}}/>
      <section className="dmTurns">
        <TurnList f={{units,round:1+Math.floor(step/units.length),modes:{}}} current={current} next={next}
          playing active={!paused} paused={paused} name={id=>id} advance={advance}
          send={()=>pause(!paused)} inspectUnit={inspect} canEdit={()=>!paused}
          showHp={id=>{inspect(id);requestAnimationFrame(()=>amount.current?.focus())}} inlineHp/>
        <div className="practiceTactics">
          {['Dash','Dodge','Disengage'].map((key,i)=><button type="button" className="alt" key={key}
            disabled={paused||!current.action||!current.hp} aria-pressed={current.tactic===key}
            onClick={()=>{patch(index,{action:false,tactic:key});select(index);report(null)}}>
            {key}<small>{(en?['Extra move','Harder to hit','Safe retreat']:['Dodatni pomak','Izbjegavanje','Sigurno povlačenje'])[i]}</small>
          </button>)}
        </div>
      </section>
      <div className="practiceStats">
        <h3 aria-live="polite">{unit.id} · {unit.hp}/{unit.maxHp} HP</h3>
        <UnitStats unit={unit}/>
        <form key={selected} onSubmit={apply}>
          <label>{t('Iznos HP')}<input ref={amount} type="number" required min="1" max="1000000" disabled={paused}/></label>
          <button value="damage" disabled={paused||!unit.hp}>{en?'Damage':'Šteta'}</button>
          <button value="heal" disabled={paused||unit.hp===unit.maxHp}>{en?'Heal':'Izliječi'}</button>
        </form>
        <p>{!unit.hp?(en?'Unconscious':'Bez svijesti'):index===selected?(en?'Spend an action':'Potroši akciju'):(en?'Off turn · reaction only':'Izvan poteza · samo reakcija')}</p>
        <div className="practiceActions">{slots.map(([key,label])=>
          <button key={key} className="alt" data-slot={key} disabled={paused||!unit.hp||!unit[key]||(index!==selected&&key!=='reaction')}
            onClick={()=>patch(selected,{[key]:false})}>{t(label)}{!unit[key]?' ✓':''}</button>)}</div>
      </div>
    </div>
  </div>
}
export default function Combat({board,live,update,turnHost,inspect}){
  const launch=React.useContext(PanelNavigation)
  const {t:tr,lang}=useLanguage()
  const {combat:f,base,cast}=board
  const path=base+'/combat'
  const [practice,preview]=useState(false)
  const [expanded,toggle]=useState(['active','paused'].includes(f.status))
  const open=!!inspect||expanded
  const startButton=React.useRef(null)
  const preparing=React.useRef(false)
  React.useEffect(()=>{
    if(f.status==='ready'&&preparing.current){
      preparing.current=false
      startButton.current?.focus()
    }
  },[f.status])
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
  const [hpId,setHpId]=useState(null)
  const hpUnit=f.units.find(u=>u.id===hpId)
  const hpDialog=React.useRef(null)
  const canEdit=u=>active&&playing&&u&&u.life!=='dead'&&u.hp!=null&&u.maxHp!=null
  React.useEffect(()=>{
    if(!hpId)return
    if(!canEdit(hpUnit)||!turnHost){setHpId(null);return}
    const dialog=hpDialog.current
    dialog.showModal()
    dialog.querySelector('input').focus()
    return ()=>dialog.close()
  },[hpId,active,playing,hpUnit?.life,turnHost])
  // A fast response can re-enable both turn controls before the second click.
  const pendingCommand=React.useRef(false)
  const lastCommand=React.useRef(null)
  async function send(action,fields={},question){
    if(pendingCommand.current)return
    const key=action==='next'?'next':['damage','heal'].includes(action)
      ?JSON.stringify([action,fields.target,fields.amount,fields.type,fields.extraDice,fields.attackRoll])
      :null
    const started=performance.now()
    if(key&&lastCommand.current?.key===key&&started-lastCommand.current.started<500)return
    pendingCommand.current=true
    try{
      return await execute(action,fields,question,()=>{lastCommand.current={key,started}})
    }finally{pendingCommand.current=false}
  }
  function execute(action,fields,question,onAccepted){
    return run(async()=>{
      const payload={...fields,action,version:f.version,actionId:crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),confirm:true,sessionId:playing?live.id:null}
      if(action==='damage'){
        const {after,amount}=await api(path+'/preview','POST',payload)
        const unit=f.units.find(u=>u.id===fields.target)
        question=name(fields.target)+(" "+tr("· Šteta")+" ")+amount+'\nHP '+unit.hp+' → '+after.hp+("\n"+tr("Privremeni HP")+" ")+(unit.tempHp||0)+' → '+(after.tempHp??unit.tempHp??0)+(after.life==='dead'?("\n"+tr("Lik umire.")):'')+("\n"+tr("Primijeniti?"))
      }
      if(question&&!confirm(question))return
      const result=await api(path,'POST',payload)
      if(action==='prepare')preparing.current=true
      onAccepted()
      if(hpId)setHpId(null)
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
  const advance=()=>send('next',{},current.reminders.length?tr("Postoje neriješeni podsjetnici. Završiti potez?"):'')
  const en=lang==='en'

  const ctx={f,cast,name,send,playing,path}
  if(practice)return <article className="battle expanded"><Practice melee={practice==='melee'} liveStatus={paused?(en?'Real combat paused':'Stvarna borba pauzirana'):active?(en?'Real combat still running':'Stvarna borba je u tijeku'):null} board={board} exit={()=>preview(false)}/></article>
  return <article className={'battle'+(open?' expanded':'')}>
    {turnHost&&(active||paused)&&current&&createPortal(
      <section className="dmTurns">
        <TurnList {...{f,current,next,name,active,paused,playing,busy,message,advance,send,canEdit}}
          inspectUnit={id=>{select(id);toggle(true);inspect()}} showHp={id=>{notify('');setHpId(id)}}/>
        {canEdit(hpUnit)&&<dialog className="healthDialog" ref={hpDialog} aria-labelledby="healthTitle" onCancel={()=>setHpId(null)}>
          <h3 id="healthTitle">{name(hpId)} · {hpUnit.hp}/{hpUnit.maxHp} HP</h3>
          <UnitStats unit={hpUnit} sheet={cast.find(c=>c.id===hpId)?.sheet} manual={f.modes.effects==="manual"}/>
          {!!hpUnit.tempHp&&<p>{tr('Privremeni HP')} +{hpUnit.tempHp}</p>}
          <form onSubmit={e=>{
            e.preventDefault()
            const action=e.nativeEvent.submitter?.value
            if(!action||busy)return
            const amount=Number(new FormData(e.currentTarget).get('amount'))
            const fields={target:hpId,amount,sheetVersion:cast.find(c=>c.id===hpId)?.version}
            if(action==='damage')send(action,{...fields,type:'normal'})
            else send('heal',fields,name(hpId)+' · '+(en?'Heal':'Liječenje')+' +'+amount+' HP?')
          }}>
            <label>{tr('Iznos HP')}<input name="amount" type="number" min="1" max="1000000" required disabled={busy}/></label>
            <button type="button" className="alt" onClick={()=>setHpId(null)}>{tr('Odustani')}</button>
            <button value="damage" disabled={busy}>{en?'Normal damage':'Obična šteta'}</button>
            <button value="heal" disabled={busy}>{en?'Heal':'Izliječi'}</button>
          </form>
          {message&&<p role="alert">{message}</p>}
        </dialog>}
      </section>,turnHost)}
    <nav><small>{tr("06 / Borba ·")} {tr(states[f.status])}</small>
      {!inspect&&<button onClick={()=>toggle(!open)}>{open?tr("Sažmi borbu"):tr("Otvori borbu")}</button>}
      <button className="practiceStart" onClick={()=>preview(true)}>{en?"Practice combat":"Probna borba"}</button>
      <button className="alt meleeStart" onClick={()=>preview('melee')}>{en?'Melee practice':'Nova proba izbliza'}</button>
      {open&&<button disabled={busy} className="alt" onClick={()=>run(refresh)}>{tr("Osvježi borbu")}</button>}
    </nav>
    {playing&&active&&f.pendingDamage?.filter(p=>p.session===live.id).map(p=>
      <DamageProposal key={p.roll} p={p} name={name} path={path} unit={f.units.find(u=>u.id===p.target)} version={f.version} busy={busy} send={send}/>)}
    {!open&&message&&<p role="status">{message}</p>}
    {open&&<fieldset disabled={busy}>
      {!playing&&inspect&&<button onClick={()=>launch('sessions')}>{en?'Go to sessions':'Otvori sesije'}</button>}
      {playing&&!ready&&!active&&!paused&&inspect&&<p>{en?'Load a preset or select participants below. Then choose Start combat.':'Učitaj predložak ili ručno odaberi sudionike i pripremi susret. Zatim klikni „Pokreni borbu”.'}</p>}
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
        {ready&&<button ref={startButton} disabled={!playing||!next} onClick={()=>send('start',{},(tr("Pokrenuti borbu s")+" ")+f.units.length+(" "+tr("sudionika?")))}>{tr("Pokreni borbu")}</button>}
        {paused&&<button disabled={!playing} onClick={()=>send('resume')}>{tr("Nastavi borbu")}</button>}
        {active&&<>
          <button disabled={!playing||!next} onClick={advance}>{tr("Sljedeći potez")}</button>
          <button className="alt" disabled={!playing||!f.canUndo} onClick={()=>send('undo')}>{tr("Vrati potez")}</button>
          <button className="alt" disabled={!playing||!f.canRedo} onClick={()=>send('redo')}>{tr("Ponovi potez")}</button>
          <button className="alt" disabled={!playing} onClick={()=>send('pause')}>{tr("Pauziraj borbu")}</button>
        </>}
      </nav>
      {(active||paused)&&<p className="turnLine">{tr("Na potezu ·")} {name(f.current)} {tr("→ Slijedi ·")} {next?name(next.id):tr('Nema živih sudionika')}</p>}
      {active&&playing&&<details onToggle={e=>{if(e.currentTarget.open&&!inventory)run(async()=>setInventory(await api(base+'/inventory')))}}><summary>{tr("Ishod i nagrade")}</summary>
        {inventory?<Rewards {...ctx} inventory={inventory}/>:<button onClick={()=>run(async()=>setInventory(await api(base+'/inventory')))}>{tr("Učitaj inventar")}</button>}
      </details>}
      {(ready||active||paused)&&<div className="battleGrid">
        <div>
        {f.units.map((u,i)=><div className={'orderRow'+(u.id===f.current?' now':'')} key={u.id}>
          <button className={chosen?.id===u.id?'':'alt'} onClick={()=>select(u.id)} aria-pressed={chosen?.id===u.id}>
            {u.initiative} · {name(u.id)} {u.hidden?tr("· Skriven"):''}<br/>{u.hp??'–'} / {u.maxHp??'–'} HP {u.group&&'· '+u.group}
          </button>
          {!paused&&[-1,1].map(d=><button key={d} className="alt" disabled={i+d<0||i+d>=f.units.length||active&&!playing}
            aria-label={name(u.id)+(d<0?' gore':' dolje')} onClick={()=>reorder(i,d)}>{d<0?'↑':'↓'}</button>)}
          {(active||paused)&&<div className="turnUsage">
            {slots.map(([key,label])=>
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
