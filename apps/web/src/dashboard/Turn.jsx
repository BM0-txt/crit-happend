import {EffectLabel} from './EffectLabel.jsx'
import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
const visibility={name:'Ime',initiative:'Inicijativa',ac:'AC',statuses:'Statusi',life:'Prikaži smrt lika',abilities:'Sposobnosti',rolls:'Bacanja'}
const slots={action:'Akcija',bonus:'Bonus akcija',reaction:'Reakcija'}
const warnings={deathSave:'Provjera smrti',concentration:'Provjera koncentracije',morale:'Provjeri moral',phase:'Moguća nova faza'}
const form=fn=>e=>{e.preventDefault();fn(new FormData(e.currentTarget),e.nativeEvent.submitter.value)}
export default function Turn({f,u,cast,send,name,playing,path}){
  const {t:tr}=useLanguage()
  const [presets,setPresets]=useState([]),[preset,choose]=useState('')
  const saved=presets.find(p=>p.name===preset)
  const [failed,setFailed]=useState(false)
  async function loadEffects(){
    try{setPresets(await api(path+'/effects'));setFailed(false)}
    catch{setFailed(true)}
  }
  const actor=cast.find(c=>c.id===u.id)
  const target=u.id,active=f.status==='active'&&playing,mine=f.current===target
  const act=(action,data={},question)=>send(action,{target,...data},question)
  const vital=(action,data,question)=>act(action,{...data,sheetVersion:actor?.version},question)
  const down=u.hp===0&&u.life!=='dead'
  const manual=f.modes.effects==='manual'
  return <div className="turnCard">
    <small>{mine?tr("Na potezu"):tr("Odabrani sudionik")}</small>
    <h3>{name(target)} {u.life==='dead'?tr("· Mrtav"):down?u.stable?tr("· Stabiliziran"):tr("· Bez svijesti"):''}</h3>
    {u.life==='dead'&&u.failures>=3&&<p className="warn finalSaves">{tr('Uspjesi')} {u.successes}/3 · {tr('Neuspjesi')} 3/3</p>}
    <p>HP {u.hp??'–'} / {u.maxHp??'–'} {tr("· Privremeno")} {u.tempHp||0} · AC {u.ac??'–'} {tr("· Kretanje")} {u.moved}/{u.speed??'–'}</p>
    {!!u.reminders.length&&<p className="warn">{u.reminders.map(k=>tr(warnings[k])).join(' · ')}</p>}
    {u.prepared&&<p>{tr("Pripremljeno ·")} {u.prepared}</p>}
    {u.phaseName&&<p>{tr("Faza ·")} {u.phaseName}</p>}
    {!!u.abilities?.length&&<p>{tr("Sposobnosti ·")} {u.abilities.join(', ')}</p>}
    {u.behavior&&<p>{tr("Ponašanje ·")} {u.behavior}</p>}
    <section className="activeEffects" aria-live="polite" style={{overflowWrap:'anywhere'}}>
    <h4>{tr('Aktivni efekti')} · {name(target)}</h4>
    {!u.effects.length&&<p>{tr('Nema aktivnih efekata.')}</p>}
    {u.effects.map(e=><div key={e.source+'/'+e.name}>
      <EffectLabel effect={e}/>
      {!!e.ac&&<> · AC {e.ac>0?'+':''}{e.ac}</>}
      {!!e.speed&&<> · {tr('Brzina')} {e.speed>0?'+':''}{e.speed}</>}
      {e.block&&<> · {tr('Blokira akcije')}</>}
      {manual&&<> · {tr('Ručno')}</>}
      <p>{e.concentration?tr('Koncentraciju održava'):tr('Izvor')} · {name(e.source)}</p>
      {active&&e.expiresAtStart&&<details>
        <summary>{tr('Izmijeni učinak')}</summary>
        <form key={e.turns+'-'+e.ac} onSubmit={form(d=>act('effect',{source:e.source,name:e.name,turns:Number(d.get('turns')),ac:Number(d.get('ac')),concentration:e.concentration,speed:e.speed,block:e.block},tr('Potvrdi primjenu?')))}>
          <label>{tr('Broj poteza')}<input type="number" name="turns" min="1" max="10000" required defaultValue={e.turns}/></label>
          <label>{tr('Promjena AC')}<input type="number" name="ac" min="-100" max="100" required defaultValue={e.ac}/></label>
          <button>{tr('Primijeni efekt')}</button>
        </form>
      </details>}
      {active&&<button className="alt" onClick={()=>act('effect',{source:e.source,name:e.name,remove:true},(tr("Ukloniti efekt")+" ")+e.name+'?')}>{tr("Ukloni efekt")}</button>}
    </div>)}
    </section>
    {active&&<>
      <nav>{Object.entries(slots).map(([slot,label])=><button key={slot} disabled={!u[slot]||(!mine&&slot!=='reaction')} onClick={()=>{
        const blocked=['dead','archived','unconscious'].includes(u.life)||u.hp===0||u.effects.some(e=>e.block&&!manual)
        act('spend',{slot},blocked?tr("Sudionik je onesposobljen. Dopustiti iznimku?"):'')
      }}>{tr(label)}{u[slot]?'':' ✓'}</button>)}</nav>
      {mine&&<details><summary>{tr("Kretanje i pripremljena akcija")}</summary>
        <form onSubmit={form(d=>act('spend',{slot:'move',distance:Number(d.get('distance'))}))}>
          <label>{tr("Udaljenost")}<input name="distance" type="number" min={1} max={(u.speed??0)-u.moved} required/></label>
          <button disabled={!u.speed||u.speed<=u.moved}>{tr("Pomakni")}</button>
        </form>
        <form onSubmit={form(d=>act('spend',{slot:'action',prepared:d.get('prepared')}))}>
          <input required maxLength={500} aria-label={tr("Pripremljena akcija")} name="prepared" placeholder={tr("Okidač i radnja")}/>
          <button disabled={!u.action}>{tr("Pripremi akciju")}</button>
        </form>
        <button className="alt" onClick={()=>act('resetTurn',{},tr("Obnoviti akcije i kretanje?"))}>{tr("Obnovi akcije")}</button>
      </details>}
      {u.check>0&&<form onSubmit={form(d=>act('concentration',{total:Number(d.get('total'))}))}>
        <label>{tr("Koncentracija · DC")} {u.check}<input type="number" required name="total" min={-1000}/></label>
        <button>{tr("Provjeri koncentraciju")}</button>
      </form>}
      {down&&!u.stable&&<form onSubmit={form((d,action)=>vital(action,d.get('face')?{face:Number(d.get('face'))}:{},action==='death'?tr("Primijeniti provjeru smrti?"):tr("Stabilizirati lika?")))}>
        <p>{tr("Uspjesi")} {u.successes}/3 {tr("· Neuspjesi")} {u.failures}/3</p>
        <label>{tr("Rezultat d20")}<input type="number" name="face" min={1} max={20} required={f.modes.death==='manual'} placeholder={tr("Automatski")}/></label>
        <button value="death" disabled={u.deathRolls?.at(-1)?.turn===f.stats.turns}>{tr("Provjera smrti")}</button><button formNoValidate value="stabilize">{tr("Stabiliziraj")}</button>
      </form>}
      {u.hp!=null&&u.maxHp!=null?<details><summary>{tr("Promjena HP-a")}</summary>
        <form onSubmit={form((d,action)=>{
          const amount=Number(d.get('amount'))
          const extra=d.get('extra')
          vital(action,{amount,...(action==='damage'?{type:d.get('type')||'normal',...(extra?{critical:true,extraDice:Number(extra)}:{})}:{})},
            action==='damage'?'':name(target)+' · '+(action==='temp'?tr("Privremeni HP"):action==='revive'?tr("Oživljavanje"):tr("Liječenje"))+' · '+amount+'?')
        })}>
          <label>{tr("Iznos HP")}<input name="amount" type="number" required min={1} max={1000000}/></label>
          {u.life==='dead'?<button value="revive">{tr("Oživi")}</button>:<>
            {f.modes.damage!=='manual'&&<>
              <label>{tr("Vrsta štete")}<input name="type" pattern="[a-zA-Z0-9_]+" placeholder="normal"/></label>
              <label>{tr("Dodatno za kritični pogodak")}<input type="number" name="extra" min={0}/></label>
            </>}
            <button value="damage">{tr("Primijeni štetu")}</button><button value="heal">{tr("Izliječi")}</button><button value="temp">{tr("Dodijeli privremeni HP")}</button>
          </>}
        </form>
      </details>:<p className="warn">{tr("Za promjenu HP-a prvo unesi statistike na kartici lika.")}</p>}
      <details onToggle={e=>{if(e.currentTarget.open)loadEffects()}}><summary>{tr("Dodaj efekt")}</summary>
        <p>{tr('Ova polja služe za novi unos. Primijenjene efekte vidiš iznad, pod Aktivni efekti.')}</p>
        <label>{tr("Homebrew efekt")}<select value={preset} onChange={e=>choose(e.target.value)}>
          <option value="">{tr("Novi efekt")}</option>
          {presets.map(p=><option key={p.name} value={p.name}>{p.name}</option>)}
        </select></label>
        {failed&&<p className="warn">{tr("Predlošci nisu učitani.")}</p>}
        <form key={preset} onSubmit={form(d=>act('effect',{source:d.get('source'),name:d.get('name'),turns:Number(d.get('turns')),ac:Number(d.get('ac')),speed:Number(d.get('speed')),concentration:d.has('concentration'),block:d.has('block'),saveEffect:d.has('saveEffect')},
          d.has('concentration')?tr("Primijeniti efekt i zamijeniti eventualnu drugu koncentraciju izvora?"):f.modes.effects==='assisted'?tr("Primijeniti efekt?"):''))}>
          <label>{tr("Izvor")}<select name="source" defaultValue={target}>{f.units.map(t=><option key={t.id} value={t.id}>{name(t.id)}</option>)}</select></label>
          <label>{tr("Naziv efekta")}<input name="name" required maxLength={60} defaultValue={saved?.name} pattern="[\p{L}\p{N}_\-]+" title={tr("Slova, brojevi, crtica i podvlaka")}/></label>
          <label>{tr("Broj poteza")}<input name="turns" type="number" min={1} max={10000} required defaultValue={saved?.turns??1}/></label>
          <label>{tr("Promjena AC")}<input type="number" name="ac" min={-100} max={100} defaultValue={saved?.ac}/></label>
          <label>{tr("Promjena brzine")}<input name="speed" type="number" min={-1000} max={1000} defaultValue={saved?.speed}/></label>
          <label><input type="checkbox" name="concentration" defaultChecked={saved?.concentration}/> {tr("Koncentracija")}</label>
          <label><input type="checkbox" name="block" defaultChecked={saved?.block}/> {tr("Blokira akcije")}</label>
          <label><input type="checkbox" name="saveEffect"/> {tr("Spremi ili ažuriraj predložak pri primjeni")}</label>
          <button>{tr("Primijeni efekt")}</button>
        </form>
      </details>
    </>}
    <details className="damageRules"><summary>{tr('Otpornost, imunitet i ranjivost')}</summary>
      <form key={JSON.stringify([u.id,u.resist,u.immune,u.weak])} onSubmit={form(d=>{
        const values=k=>[...new Set(String(d.get(k)).split(/[,\s]+/).filter(Boolean))]
        act('configure',{resist:values('resist'),immune:values('immune'),weak:values('weak')})
      })}>
        <p>{tr('Upiši vrste štete kao u polju za štetu, odvojene zarezom. Primjer: fire, cold')}</p>
        {Object.entries({resist:'Otpornost',immune:'Imunitet',weak:'Ranjivost'}).map(([k,label])=>
          <label key={k}>{tr(label)}<input name={k} defaultValue={(u[k]||[]).join(', ')} autoCapitalize="none" spellCheck={false}/></label>)}
        <button>{tr('Spremi pravila štete')}</button>
      </form>
    </details>
    <details><summary>{tr("Inicijativa i vidljivost")}</summary>
      <form key={u.initiative+'-'+u.hidden+'-'+u.show.join()} onSubmit={form(d=>{
        const initiative=Number(d.get('score')),hidden=d.has('hidden'),show=d.getAll('show'),hpView=d.get('hpView')
        act('configure',{hidden,show,hpView,...(initiative===u.initiative?{}:{initiative})},
          (hidden?tr("Sakriti sudionika?"):(tr("Svim igračima prikazati ·")+" ")+(show.map(k=>tr(visibility[k])).join(', ')||tr("samo oznaku poteza"))+' · HP '+({none:tr("skriven"),band:tr("opisno"),exact:tr("točno")})[hpView]+'?')+
          (initiative===u.initiative?'':("\n"+tr("Promjena inicijative ponovno će sortirati redoslijed."))))
      })}>
        <label>{tr("Rezultat inicijative")}<input name="score" required type="number" min={-10000} defaultValue={u.initiative}/></label>
        <label><input type="checkbox" name="hidden" defaultChecked={u.hidden}/> {tr("Skriven sudionik")}</label>
        {Object.entries(visibility).map(([k,label])=><label key={k}><input type="checkbox" name="show" value={k} defaultChecked={u.show.includes(k)}/> {tr(label)}</label>)}
        <label>{tr("Prikaz HP-a")}<select name="hpView" defaultValue={u.hpView}><option value="none">{tr("Skriven")}</option><option value="band">{tr("Opisno")}</option><option value="exact">{tr("Točno")}</option></select></label>
        <button>{tr("Spremi prikaz")}</button>
      </form>
    </details>
  </div>
}
