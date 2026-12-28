import {isSaint} from '../../../../packages/shared/docSave.js'
import {PlayerMap} from './PlayerMap.jsx'
import {EffectLabel} from './EffectLabel.jsx'
import {useLanguage,useMessage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'

const labels={action:'Akcija',bonus:'Bonus akcija',reaction:'Reakcija'}
export default function PlayerTurn({battle,base,row}){
  const {t:tr,lang}=useLanguage()
  const mapDialog=React.useRef(null)
  const [mapOpen,showMap]=useState(false)
  const {fight,active,reload}=battle
  const [busy,lock]=useState(false)
  const [message,notify]=useMessage()
  if(!fight||!['active','paused'].includes(fight.status))return <p>{tr("Trenutno nema aktivne borbe.")}</p>
  const unit=fight.units.find(u=>u.controlled&&u.id===row.id)
  if(!unit)return <p>{tr("Ovaj lik nema dostupan potez u borbi.")}</p>
  const t=unit.turn
  const saves=row.sheet.life==='alive'||row.sheet.hp>0?null:t.deathSave
  const needsSave=saves&&row.sheet.life==='unconscious'&&!saves.stable
  async function deathSave(){
    if(busy||!saves?.available||!confirm(tr('Baciti d20 za provjeru smrti?')))return
    lock(true);notify('')
    try{
      await api(base+'/combat','POST',{action:'death',target:row.id,version:fight.version,actionId:crypto.randomUUID()})
    }catch{notify('Provjeri stanje prije ponavljanja.')}
    finally{reload();lock(false)}
  }
  const paused=!active||fight.status==='paused'
  const remaining=t.speed==null?null:Math.max(0,t.speed-t.moved)
  async function spend(slot,fields={}){
    const summary=tr=>fields.prepared?(tr("Pripremi:")+" ")+fields.prepared:slot==='move'?(tr("Kretanje:")+" ")+fields.distance:tr(labels[slot])
    if(!confirm(summary(tr)+(" "+tr("· Potvrdi potrošnju?"))))return
    lock(true);notify('')
    try{
      const actionId=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
      await api(base+'/combat','POST',{action:'spend',target:row.id,slot,...fields,actionId,version:fight.version,sheetVersion:row.version})
      notify(tr=>(tr("Zabilježeno ·")+" ")+summary(tr))
    }catch(e){
      notify(e===409?"Potez se promijenio ili radnja nije dostupna. Provjeri stanje.":e===403?"Više ne upravljaš ovim likom.":"Provjeri stanje prije ponavljanja.")
    }finally{reload();lock(false)}
  }
  return <div className="playerTurn">
    <h4 aria-live="polite">{tr("Runda")} {fight.round} · {paused?tr("Pauza"):unit.current?tr("Tvoj potez"):tr("Čekaš potez")}</h4>
    {isSaint(row.id)&&<>
      <ol className="docOrder" aria-label={lang==='hr'?'Redoslijed borbe':'Turn order'}>
        {fight.units.map((u,i)=><li key={i} aria-current={u.current?'step':undefined}>
          {u.current?'▶ ':''}{u.name||tr('Sudionik')} {u.initiative??''}
        </li>)}
      </ol>
      {remaining!=null&&<div className="docMove">{lang==='hr'?'Preostalo kretanje':'Movement left'} · {remaining} / {t.speed} ft
        <progress value={remaining} max={t.speed||1}/></div>}
    </>}
    {t.blocked&&!needsSave&&<p>{tr("Lik trenutačno ne može djelovati.")}</p>}
    {saves&&<section aria-live="polite" className="deathSaves">
      <h4>{tr('Provjera smrti')}{saves.stable?' · '+tr('Stabiliziran'):''}</h4>
      {row.sheet.hp===0&&!saves.stable&&<p>{tr('Uspjesi')} {saves.successes}/3 · {tr('Neuspjesi')} {saves.failures}/3</p>}
      {saves.rolls.map(r=><p key={r.turn}>{tr('Runda')} {r.round} · d20 = {r.face} · {tr(r.face===20?'Oporavak (+1 HP)':r.face===1?'Dva neuspjeha':r.face>=10?'Uspjeh':'Neuspjeh')}</p>)}
      {needsSave&&<>
        <button disabled={busy||paused||!saves.available} onClick={deathSave}>{tr('Provjera smrti')} · d20</button>
        {!saves.available&&!paused&&<p>{tr(!unit.current?'Pričekaj svoj potez.':
          saves.rolls.at(-1)?.round===fight.round?'Provjera je već obavljena. Sljedeća je na tvom idućem potezu.':
          'Provjeru vodi DM.')}</p>}
      </>}
    </section>}
    {t.ac!=null&&<p>{tr("AC u borbi ·")} {t.ac}</p>}
    {t.concentratingOn&&<p className="focusSpell" role="status">{tr('Održavaš koncentraciju')} · <strong>{t.concentratingOn}</strong></p>}
    {!!(t.effects??unit.statuses)?.length&&<section aria-live="polite" className="ownEffects" style={{overflowWrap:'anywhere'}}>
      <h4>{tr('Aktivni efekti')}</h4>
      {(t.effects??unit.statuses).map((e,i)=><p key={i}>
        <EffectLabel effect={e}/>
        {!!e.ac&&<> · AC {e.ac>0?'+':''}{e.ac}</>}
        {!!e.speed&&<> · {tr('Brzina')} {e.speed>0?'+':''}{e.speed}</>}
        {e.block&&<> · {tr('Blokira akcije')}</>}
        {e.manual&&<> · {tr('Ručno')}</>}
      </p>)}
    </section>}
    {row.sheet.conditions?.map((name,i)=><p key={i}>{tr("Stanje ·")} {name}</p>)}
    {t.prepared&&<p>{tr("Pripremljeno ·")} {t.prepared}</p>}
    {isSaint(row.id)&&<dialog className="moveDialog" ref={mapDialog} onClose={()=>showMap(false)} aria-label={lang==='hr'?'Kretanje na karti':'Move on map'}>
      <header><strong>{lang==='hr'?'Kretanje':'Movement'} · {row.id} · {remaining} ft</strong>
        <button type="button" className="alt" onClick={()=>mapDialog.current.close()}>{tr('Zatvori')} ×</button>
      </header>
      {mapOpen&&<PlayerMap embedded base={base} movement={{id:row.id,remaining,disabled:paused||!unit.current||t.blocked||!remaining,reload}}/>}
    </dialog>}
    <fieldset disabled={busy||paused||t.blocked}>
      {Object.entries(labels).map(([slot,name])=><button key={slot} disabled={!t[slot]||(!unit.current&&slot!=='reaction')} onClick={()=>spend(slot)}>
        {tr(name)} · {!t[slot]?tr("potrošeno"):!unit.current&&slot!=='reaction'?tr("izvan poteza"):tr("iskoristi")}
      </button>)}
      <p>{tr("Prijeđeno:")} {t.moved}{remaining!=null&&(" "+tr("· Preostalo:")+" ")+remaining}</p>
      {unit.current&&remaining>0&&(isSaint(row.id)?<div className="moveChoice">
        <button type="button" onClick={()=>{showMap(true);mapDialog.current.showModal()}}>{lang==='hr'?'Kretanje na karti':'Move on map'} ↗</button>
        <details><summary>{lang==='hr'?'Ručni unos bez pomaka tokena':'Manual entry without moving the token'}</summary>
          <p>{lang==='hr'?'Potvrđeni pomak na karti već je uračunat.':'Confirmed map moves are already counted.'}</p>
          <form key={t.moved} onSubmit={e=>{e.preventDefault();spend('move',{distance:Number(e.currentTarget.elements.distance.value)})}}>
        <label>{tr("Udaljenost")}<input required name="distance" type="number" min="1" max={remaining}/></label>
        <button>{tr("Zabilježi kretanje")}</button>
      </form>
        </details>
      </div>:<form key={t.moved} onSubmit={e=>{e.preventDefault();spend('move',{distance:Number(e.currentTarget.elements.distance.value)})}}>
        <label>{tr("Udaljenost")}<input required name="distance" type="number" min="1" max={remaining}/></label>
        <button>{tr("Zabilježi kretanje")}</button>
      </form>)}
      {unit.current&&t.action&&<form onSubmit={e=>{e.preventDefault();const prepared=e.currentTarget.elements.plan.value.trim();if(prepared)spend('action',{prepared})}}>
        <label>{tr("Okidač i radnja")}<input required name="plan" maxLength={500} placeholder={tr("Kad se vrata otvore…")}/></label>
        <button>{tr("Pripremi akciju")}</button>
      </form>}
    </fieldset>
    <p role="status">{message}</p>
  </div>
}
