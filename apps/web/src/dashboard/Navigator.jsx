import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'

const location=n=>n.kind==='scene'||n.kind==='ending'
const describe=r=>r.key+' '+({eq:'=',gte:'≥',lte:'≤',missing:'nije postavljeno'}[r.op])+' '+String(r.value??'')

export function Navigator({story,simulate}){
  const {t:tr}=useLanguage()
  const [query,search]=useState('')
  const nodes=new Map(story.nodes.map(n=>[n.id,n]))
  const title=id=>nodes.get(id)?.def.title||id
  const allowed=n=>story.available.includes(n.id)&&!story.blocked.includes(n.id)
  const scenes=story.nodes.filter(location).sort((a,b)=>Number(b.id===story.current)-Number(a.id===story.current))
  const actions=story.nodes.filter(n=>!location(n))
  const routes=new Map()
  for(const a of actions){
    const from=a.def.from||'*'
    if(!routes.has(from))routes.set(from,[])
    routes.get(from).push(a)
  }
  const matches=text=>text.toLocaleLowerCase('hr').includes(query.trim().toLocaleLowerCase('hr'))
  const filtered=scenes.filter(n=>matches(n.def.title+' '+(n.def.chapter||''))||routes.get(n.id)?.some(a=>matches(a.def.title)))
  function route(a){
    const done=story.world.done.includes(a.id)
    const status=done?tr("Dovršeno"):a.def.from&&a.def.from!==story.current?tr("Druga scena"):!allowed(a)?tr("Zaključano"):a.def.mode==='auto'?tr("Automatski"):tr("Dostupno")
    return <li key={a.id}>
      <span>{a.def.title} → {a.def.to?title(a.def.to):tr("Ista scena")}</span>
      <div>{status}</div>
      {story.blocked.includes(a.id)&&<p className="warn">{tr("Uvjeti odredišta ili posljedice blokiraju prijelaz.")}</p>}
      {a.def.when?.map((r,i)=><div key={i}>{describe(r)}</div>)}
      {status===tr("Dostupno")&&<button className="alt" onClick={()=>simulate(a.id)}>{tr("Pregled izbora ·")} {a.def.title}</button>}
    </li>
  }
  return <details className="navigator">
    <summary>{tr("Navigator scena ·")} {scenes.length}</summary>
    <input type="search" aria-label={tr("Pretraži scene i izbore")} placeholder={tr("Scena, poglavlje ili izbor")} value={query} onChange={e=>search(e.target.value)}/>
    <p>{tr("Ručni prijelaz primjenjuje učinke odredišta. Učinci izbora vrijede samo ako pokreneš taj izbor.")}</p>
    <div className="branches">
      {filtered.map(n=>{
        const current=n.id===story.current
        const direct=allowed(n)
        const outgoing=routes.get(n.id)||[]
        return <div key={n.id} className={current?'branch here':'branch'}>
          <small>{n.kind==='ending'?tr("Završetak"):tr("Scena")} · {current?tr("Trenutna"):direct?tr("Dostupna"):tr("Zaključana")}</small>
          <h3>{n.def.title}</h3>
          <div>{n.def.chapter} {tr("· Posjeti")} {story.world.visits[n.id]||0}</div>
          {n.def.from&&<div>{tr("Polazište ·")} {title(n.def.from)}</div>}
          {n.def.when?.map((r,i)=><div key={i}>{describe(r)}</div>)}
          {n.def.deadline!=null&&<div>{tr("Rok ·")} {n.def.deadline} min</div>}
          {!current&&<button className="alt" onClick={()=>simulate(n.id,!direct)}>{direct?tr("Pregled prijelaza"):tr("Pregled zaobilaženja")} · {n.def.title}</button>}
          {!!outgoing.length&&<ul>{outgoing.map(route)}</ul>}
        </div>
      })}
    </div>
    {routes.has('*')&&<><h3>{tr("Radnje bez određene scene")}</h3><ul>{routes.get('*').filter(a=>matches(a.def.title)).map(route)}</ul></>}
  </details>
}

export function History({path,story}){
  const {t:tr}=useLanguage()
  const [rows,setRows]=useState(null),[error,setError]=useState(false)
  const title=id=>story.nodes.find(n=>n.id===id)?.def.title||id
  async function load(){
    setError(false)
    try{
      const data=await api(path+'/history')
      setRows(data.filter(r=>r.entry.fired?.length).reverse())
    }catch{setError(true)}
  }
  return <details onToggle={e=>{if(e.currentTarget.open&&!rows)load()}}>
    <summary>{tr("Povijest odluka i prijelaza")}</summary>
    {error?<button onClick={load}>{tr("Pokušaj ponovno")}</button>:!rows?<p>{tr("Učitavanje…")}</p>:!rows.length?<p>{tr("Nema zabilježenih prijelaza ni odluka.")}</p>:rows.map(({version,entry})=>
      <div key={version} className="person">
        <small>#{version} · {entry.command?.override?tr("Zaobilaženje uvjeta"):tr("Tijek priče")}</small>
        {entry.before&&entry.after&&<p>{title(entry.before)} → {title(entry.after)}</p>}
        {entry.fired.map((n,i)=><div key={i}>{n.def.title}
          {n.def.effects?.map((e,j)=><p key={j}>{e.key} {e.add!==undefined?'Δ '+e.add:'= '+String(e.set)}</p>)}
        </div>)}
      </div>)}
  </details>
}
