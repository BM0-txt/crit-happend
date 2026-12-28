import {isSaint} from '../../../../packages/shared/docSave.js'
import AttackResult from './AttackResult.jsx'
import {useLanguage,useMessage} from '../language.jsx'
import React,{useState} from 'react'
import {neonPowers} from '../../../../packages/i18n/neonPowers.js'
import {searchKey} from './inventorySearch.js'
import {api} from './api.js'
import {spellRule} from '../../../../packages/shared/spells.js'

const kinds={abilities:'Sposobnosti',spells:'Čarolije'}
const slots={action:'Akcija',bonus:'Bonus akcija',reaction:'Reakcija'}
export default function Powers({base,row,battle,jump}){
  const {t:tr,sheetText}=useLanguage()
  const [query,search]=useState('')
  const [kind,filter]=useState('')
  const [selected,select]=useState('')
  const [busy,lock]=useState(false)
  const [message,notify]=useMessage()
  const [outcome,setReceipt]=useState(null)
  const receipt=React.useRef(null)
  React.useEffect(()=>{
    if(outcome)receipt.current?.scrollIntoView({block:'nearest'})
  },[outcome])
  const {fight,active,reload}=battle
  const unit=fight?.units.find(u=>u.id===row.id&&u.controlled)
  const list=Object.keys(kinds).flatMap(type=>(row.sheet[type]||[]).map((text,index)=>{
    // Preserve the sheet index while eliminating HEX's duplicate spell listing.
    const dagger=type==='abilities'&&searchKey(text)===searchKey('Fire Bolt: +5, 1d10 fire, 120 ft. Bodež: +4, 1d4+2 piercing.')&&row.sheet.spells?.some(s=>spellRule(s)?.name==='FireBolt')
    if(dagger)text='Bodež: +4, 1d4+2 probodne štete'
    return {
    type,text:sheetText(text),english:dagger?"Dagger":Object.hasOwn(neonPowers,text)?neonPowers[text]:text,source:text,index,key:type+'-'+index+'-'+row.version
    }
  }))
  React.useEffect(()=>{
    if(!jump)return
    const target=list.find(p=>p.type===jump.type&&p.source===jump.value)
    search('');filter(jump.type);select(target?.key||'');setReceipt(null);notify('')
  },[jump])
  const focus=React.useRef(null)
  React.useEffect(()=>{if(jump&&selected)focus.current?.scrollIntoView({block:'center'})},[jump,selected])
  if(!list.length)return null
  const term=searchKey(query)
  const shown=list.filter(p=>(!kind||p.type===kind)&&[p.text,p.english].some(value=>searchKey(value).includes(term)))
  const power=shown.find(p=>p.key===selected)
  const rule=power?.type==='spells'&&fight?.effectMode&&fight.effectMode!=='manual'?spellRule(power.source):null
  const available=Object.keys(slots).filter(k=>(!rule||rule.slot===k)&&unit?.turn[k]&&(unit.current||k==='reaction'))
  const targets=(fight?.units||[]).map((u,i)=>({i,label:u.name||u.id,self:u===unit})).filter(t=>t.label)
  const resources=Object.entries(unit?.resources||{})
  async function spend(event){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    const slot=form.get('slot'),resource=form.get('resource')===':none'?undefined:form.get('resource')
    const title=power.text.slice(0,100)
    const spellTargets=form.getAll('spellTarget').map(Number)
    if(rule&&rule.name!=='Shield'&&(!spellTargets.length||spellTargets.length>(rule.name==='Bless'?3:1)))return notify('Odaberi do tri mete.')
    if(!confirm((rule?tr("Automatski učinak")+" "+spellTargets.map(i=>targets.find(t=>t.i===i)?.label).join(", ")+"\n":"")+title+' · '+tr(slots[slot])+(resource?' · '+resource+' −1':'')+("\n"+(rule?tr("Potvrdi primjenu?"):tr("Potvrditi potrošnju? Učinak određuje DM.")))))return
    lock(true);notify('')
    setReceipt(null)
    try{
      const actionId=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
      const {result}=await api(base+'/combat','POST',{action:'spend',target:row.id,slot,resource,actionId,version:fight.version,
        ...(spellTargets.length?{spellTargets}:{}),
        sheetVersion:row.version,powerType:power.type,powerIndex:power.index})
      notify((tr,localize)=>localize(power.source).slice(0,100)+(" "+tr("· Potrošeno:")+" ")+tr(slots[slot])+(resource?(" "+tr("i 1 ×")+" ")+resource:'')+'.')
      if(result?.attack)setReceipt({attack:result.attack})
      else if(result?.healing)setReceipt({roll:result.healing,source:power.source,target:targets.find(t=>t.i===spellTargets[0])?.label})
      select('')
    }catch(e){
      notify(e===409?"Stanje se promijenilo ili akcija nije dostupna. Provjeri potez i resurse.":e===403?"Nemaš ovlasti za ovu radnju.":"Provjeri stanje prije ponavljanja.")
    }finally{reload();lock(false)}
  }
  const doc=isSaint(row.id)
  const detail=power&&<div ref={focus} className="powerDetail">
      <p style={{whiteSpace:'pre-wrap'}}>{power.text}</p>
      {!active||fight?.status!=='active'||!unit?<p>{tr("Potrošnja je dostupna tijekom aktivne borbe za lik kojim upravljaš.")}</p>:
      unit.turn.blocked||!available.length?<p>{tr("Nema dostupnih akcija.")}</p>:
      <form key={power.key+JSON.stringify(targets)} onSubmit={spend}>
        {rule&&<p>{tr('Automatski učinak')} · {rule.attack?rule.attack+' · '+rule.damage+' · '+tr('Štetu primjenjuje DM.'):rule.name==='Shield'?tr('+5 AC do početka tvog poteza'):rule.name==='MageArmor'?'AC 15':rule.formula||tr('Do tri mete, koncentracija, 10 poteza. Zamjenjuje prethodnu koncentraciju.')}</p>}
        {rule&&rule.name!=='Shield'&&(rule.name==='Bless'?<fieldset><legend>{tr('Mete')}</legend>
          {targets.map(t=><label key={t.i}><input type="checkbox" name="spellTarget" value={t.i} defaultChecked={t.self}/>{t.label}</label>)}
        </fieldset>:<label>{tr('Meta')}<select name="spellTarget" required defaultValue={rule.attack?"":fight.units.indexOf(unit)}>
          {rule.attack&&<option disabled value="">{tr("Odaberi metu")}</option>}
          {targets.filter(t=>!rule.attack||!t.self).map(t=><option key={t.i} value={t.i}>{t.label}</option>)}
        </select></label>)}
        <label>{tr("Vrsta akcije")}<select name="slot">{available.map(k=><option key={k} value={k}>{tr(slots[k])}</option>)}</select></label>
        <label>{tr("Resurs")}<select name="resource" required defaultValue="">
          <option value="" disabled>{tr("Odaberi potrošnju")}</option>
          <option value=":none">{tr("Bez resursa")}</option>
          {resources.map(([k,r])=><option key={k} value={k} disabled={!r.left}>{k} ({r.left}/{r.max})</option>)}
        </select></label>
        <button>{tr("Upotrijebi u borbi")}</button>
      </form>}
    </div>
  return <fieldset className="powers" disabled={busy}>
    {!doc&&<h4>{tr("Sposobnosti i čarolije")}</h4>}
    <label>{tr("Pretraži popis")}<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
    <label>{tr("Vrsta")}<select value={kind} onChange={e=>filter(e.target.value)}>
      <option value="">{tr("Sve (")}{list.length})</option>
      {Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{tr(v)} ({row.sheet[k]?.length||0})</option>)}
    </select></label>
    {resources.map(([k,r])=><p className="powerResource" key={k}>{doc&&<progress aria-label={k} max={r.max||1} value={r.left}/>} {k} · {r.left} / {r.max} · {r.rest==='short'?tr("kratki ili dugi odmor"):tr("dugi odmor")}</p>)}
    {!outcome&&<p role="status">{message}</p>}
    {!shown.length&&<p>{tr("Nema rezultata.")}</p>}
    {Object.keys(kinds).map(type=>shown.some(p=>p.type===type)&&<section className="powerGroup" key={type}>
      <h4>{tr(kinds[type])}</h4>
      {shown.filter(p=>p.type===type).map(p=>{
        const line=p.text.split('\n')[0].slice(0,80)
        const split=line.search(/: | \(/)
        const symbol=/^(Cure Wounds|Healing Word|Divine Spark)/.test(p.source)?'✚':/^(Sacred Flame|Guiding Bolt|Buzdovan)/.test(p.source)?'⚔':type==='spells'?'✦':'◆'
        return <React.Fragment key={p.key}><button className="alt" aria-pressed={p===power} onClick={()=>{setReceipt(null);select(p===power?'':p.key);notify('')}}>
          {doc&&<i aria-hidden="true" data-symbol={symbol}>{symbol}</i>}
          {split>0?<><strong>{line.slice(0,split+(line[split]===':'?1:0))}</strong><span>{line.slice(split+(line[split]===':'?1:0))}</span></>:line}
        </button>
        {doc&&p===power&&detail}
        </React.Fragment>
      })}
    </section>)}
    {outcome?.attack&&<div ref={receipt} role="status" className="healingResult"><AttackResult attack={outcome.attack} summary/></div>}
    {outcome?.roll&&<div ref={receipt} role="status" className="healingResult">
      <strong>{sheetText(outcome.source).split(':')[0]} → {outcome.target}</strong>
      <div>{tr('Bacanje za liječenje')} · {outcome.roll.formula}</div>
      <strong>{outcome.roll.terms.map(t=>t.dice?t.dice.join(' + '):t.constant).join(' + ')} = {outcome.roll.total} HP</strong>
    </div>}
    {!doc&&detail}
  </fieldset>
}
