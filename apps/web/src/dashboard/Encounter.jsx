import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'

export const outcomes={victory:'Pobjeda',defeat:'Poraz',escape:'Bijeg',surrender:'Predaja',agreement:'Dogovor'}
const modes={automatic:'Automatski',assisted:'Uz potvrdu',manual:'Ručno'}
const systems={initiative:'Inicijativa',damage:'Šteta i liječenje',effects:'Efekti',death:'Provjere smrti',rest:'Odmor'}
const options=(obj,tr)=>Object.entries(obj).map(([v,label])=><option key={v} value={v}>{tr(label)}</option>)
export function Settings({f,send}){
  const {t:tr}=useLanguage()
  return <details><summary>{tr("Pravila borbe")}</summary>
    <form onSubmit={e=>{
      e.preventDefault()
      const fields=new FormData(e.currentTarget)
      send('settings',{modes:Object.fromEntries(Object.keys(systems).map(k=>[k,fields.get(k)])),thresholds:fields.getAll('threshold').map(Number)})
    }}>
      {Object.entries(systems).map(([key,label])=><label key={key}>{tr(label)}<select name={key} defaultValue={f.modes[key]}>{options(modes,tr)}</select></label>)}
      {f.thresholds.map((v,i)=><label key={i}>{tr("Prag HP")} {i+1} (%)<input type="number" min={1} max={99} name="threshold" defaultValue={v} required/></label>)}
      <button>{tr("Spremi pravila")}</button>
    </form>
  </details>
}
export function Setup({f,cast,name,send,playing,scene}){
  const {t:tr}=useLanguage()
  const fresh=['idle','ended'].includes(f.status)
  const eligible=cast.filter(c=>c.sheet.life!=='archived'&&(fresh||!f.units.some(u=>u.id===c.id)))
  const [picked,setPicked]=useState([])
  const [party,setParty]=useState('')
  const codes={club:['club'],tunnel:['station','easy','off'],core:['core','voss','agent']}[scene]||[]
  const matches=t=>codes.some(code=>t.name.startsWith('ns_'+code+'_'))
  const templates=f.templates.filter(t=>!party||!t.name.startsWith('ns_')||t.name.endsWith('_'+party))
    .sort((a,b)=>Number(matches(b))-Number(matches(a)))
  function submit(e){
    e.preventDefault()
    const form=new FormData(e.currentTarget)
    const participants=eligible.filter(c=>picked.includes(c.id)).map(c=>{
      const id=c.id,group=form.get('group-'+id),value=form.get('init-'+id)
      const hidden=form.has('hide-'+id)
      return {id,hidden,show:hidden?[]:['name','initiative'],...(group?{group}:{}),...(value!==''?{initiative:Number(value)}:{})}
    })
    if(!participants.length)return
    const saveAs=form.get('saveAs')
    const replace=saveAs&&f.templates.some(t=>t.name===saveAs)
    const visible=participants.filter(p=>!p.hidden).map(p=>name(p.id))
    const question=(replace?(tr("Zamijeniti postojeći predložak?")+"\n"):'')+(tr("Sudionici ·")+" ")+participants.map(p=>name(p.id)).join(', ')+
      ("\n"+tr("Ime i inicijativa vidljivi igračima ·")+" ")+(visible.join(', ')||tr("nitko"))+("\n"+tr("Potvrditi?"))
    if(fresh)send('prepare',{title:form.get('title'),participants,...(saveAs?{saveAs}:{})},question)
    else send('add',{participant:participants[0]},question)
  }
  return <details open={fresh}><summary>{fresh?tr("Priprema susreta"):tr("Dodaj sudionika")}</summary>
    {fresh&&f.templates.some(t=>t.name==='ns_club_all')&&<>
      <label>{tr("Grupa za Neon Saints")}<select value={party} onChange={e=>setParty(e.target.value)}>
        <option value="">{tr("Sve kombinacije")}</option><option value="all">{tr("Četiri igrača")}</option>
        {cast.filter(c=>c.kind==='pc').map(c=><option key={c.id} value={c.id}>{tr("Troje bez lika")} {name(c.id)}</option>)}
      </select></label>
      {scene==='tunnel'&&<p>{tr("Ako je prekidač isključen, odaberi postaju bez kupola.")}</p>}
      {scene==='core'&&<p>{tr("Pokreni sukob samo ako pregovori propadnu.")}</p>}
    </>}
    {fresh&&!!f.templates.length&&<form onSubmit={e=>{
      e.preventDefault()
      send('prepare',{template:new FormData(e.currentTarget).get('template')},tr("Učitati sudionike i njihove postavke vidljivosti iz predloška?"))
    }}><select key={scene+party} name="template" aria-label={tr("Predložak susreta")}>{templates.map(t=><option key={t.name} value={t.name}>{t.title} · {t.name}</option>)}</select><button>{tr("Učitaj predložak")}</button></form>}
    <form onSubmit={submit}>
      {fresh&&<><label>{tr("Ime susreta")}<input name="title" required maxLength={200}/></label>
        <label>{tr("Spremi kao predložak (opcija)")}<input name="saveAs" pattern="[a-zA-Z0-9_]+" maxLength={60}/></label></>}
      <p className="full">{tr("Prazna inicijativa znači automatsko bacanje. Članovi iste grupe dijele inicijativu prvog člana.")}</p>
      {eligible.map(c=>{
        const id=c.id,on=picked.includes(id)
        return <div key={id} className="lineup full">
          <label><input type={fresh?'checkbox':'radio'} name="pick" checked={on} onChange={()=>setPicked(fresh?on?picked.filter(x=>x!==id):[...picked,id]:[id])}/>{name(id)}</label>
          {on&&<>
            <label>{tr("Inicijativa ·")} {name(id)}<input type="number" min={-10000} name={'init-'+id} required={f.modes.initiative==='manual'}/></label>
            <label>{tr("Grupa")}<input name={'group-'+id} pattern="[a-zA-Z0-9_]+" maxLength={60}/></label>
            <label><input type="checkbox" name={'hide-'+id} defaultChecked={c.kind!=='pc'}/> {tr("Skriven")}</label>
            {c.sheet.hp==null&&<span className="warn">{tr("HP nije unesen")}</span>}
          </>}
        </div>
      })}
      <button disabled={!eligible.some(c=>picked.includes(c.id))||f.status==='active'&&!playing}>{fresh?tr("Pripremi borbu"):tr("Uključi sudionika")}</button>
    </form>
  </details>
}
export function Rewards({f,name,cast,send,inventory}){
  const {t:tr}=useLanguage()
  const [rows,setRows]=useState([])
  const players=f.units.filter(u=>cast.some(c=>c.id===u.id&&c.kind==='pc'))
  const targets=Object.entries(inventory.boxes).filter(([,b])=>b.kind==='personal'&&players.some(p=>p.id===b.owner))
  const stock=Object.entries(inventory.boxes).filter(([,b])=>b.kind==='shared').flatMap(([from,b])=>
    ['items','money'].flatMap(kind=>Object.entries(b[kind]).filter(([k,q])=>q>0&&(kind==='money'||!b.bound.includes(k)&&!b.equipped.includes(k))).map(([k,q])=>({
      from,kind,k,q,label:b.name+' · '+(kind==='items'?inventory.items[k]?.name:inventory.currencies[k]?.name)
    }))))
  function submit(e){
    e.preventDefault()
    const form=new FormData(e.currentTarget),outcome=form.get('outcome')
    const xp={},loot=[],summary=[(tr("Ishod ·")+" ")+tr(outcomes[outcome])],totals={}
    for(const p of players){
      const amount=Number(form.get('xp-'+p.id))
      if(amount){xp[p.id]=amount;summary.push(name(p.id)+' · '+amount+' XP')}
    }
    for(const row of rows){
      const i=form.get('item-'+row),to=form.get('box-'+row),count=Number(form.get('qty-'+row))
      const {from,kind,k,q,label}=stock[i]
      totals[i]=(totals[i]||0)+count
      if(totals[i]>q)return alert((tr("Nema dovoljno zaliha za")+" ")+label)
      loot.push({from,to,[kind]:{[k]:count}})
      summary.push(name(inventory.boxes[to].owner)+' · '+count+' × '+label)
    }
    const reputation=Number(form.get('rep'))
    if(reputation)summary.push((tr("Ugled grupe ·")+" ")+reputation)
    send('end',{outcome,xp,...(loot.length?{loot,inventoryVersion:inventory.version}:{}),
      effects:reputation?[{key:'reputation.team',add:reputation}]:[]},summary.join('\n')+("\n"+tr("Završiti borbu i primijeniti nagrade?")))
  }
  return <form onSubmit={submit}>
    <label>{tr("Ishod")}<select name="outcome">{options(outcomes,tr)}</select></label>
    <label>{tr("Promjena ugleda grupe")}<input type="number" name="rep" min={-1000000} max={1000000} defaultValue={0}/></label>
    {players.map(p=><label key={p.id}>XP · {name(p.id)}<input name={'xp-'+p.id} type="number" min={0} max={1000000} defaultValue={0}/></label>)}
    {stock.length&&targets.length?<div className="full">
      {rows.map(row=><div key={row} className="lineup">
        <select aria-label={tr("Plijen")} name={'item-'+row}>{stock.map((s,i)=><option key={i} value={i}>{s.label} ({s.q})</option>)}</select>
        <select aria-label={tr("Primatelj")} name={'box-'+row}>{targets.map(([k,b])=><option key={k} value={k}>{name(b.owner)} · {b.name}</option>)}</select>
        <input aria-label={tr("Količina")} required name={'qty-'+row} type="number" defaultValue={1} min={1}/>
        <button type="button" className="alt" onClick={()=>setRows(rows.filter(r=>r!==row))}>{tr("Ukloni")}</button>
      </div>)}
      <button type="button" className="alt" disabled={rows.length>=100} onClick={()=>setRows([...rows,crypto.randomUUID()])}>{tr("Dodaj plijen")}</button>
    </div>:<p className="full">{tr("Za podjelu plijena potrebne su zalihe u zajedničkom spremniku i osobni spremnik sudionika.")}</p>}
    <button>{tr("Pregled završetka")}</button>
  </form>
}
