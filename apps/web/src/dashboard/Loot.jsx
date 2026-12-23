import {useLanguage,useMessage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'

export function Shared({data,box,send}){
  const {t:tr}=useLanguage()
  const sources=Object.entries(data.boxes).filter(([,b])=>b.kind==='shared')
  if(!sources.length)return null
  return <details className="sharedLoot">
    <summary>{tr("Zajednički plijen (")}{sources.length})</summary>
    {sources.map(([from,b])=><div key={from}>
      <h4>{b.name}</h4>
      {Object.entries(b.money).map(([k,n])=><p key={k}>{n} {data.currencies[k].name}</p>)}
      {!Object.keys(b.items).length&&<p>{tr("Nema predmeta.")}</p>}
      {Object.entries(b.items).map(([item,n])=>{
        const info=data.claims[from+':'+item]
        const targets=info?.targets||[]
        const name=data.items[item].name
        return <details key={item}>
          <summary>{name} × {n}</summary>
          {!targets.length&&<button onClick={()=>{if(confirm((tr("Preuzeti 1 ×")+" ")+name+'?'))send('move',{from,to:box,items:{[item]:1}})}}>{tr("Preuzmi jedan")}</button>}
          <button className="alt" disabled={targets.includes(box)} onClick={()=>send('request',{from,item,to:box})}>{targets.includes(box)?tr("Zahtjev poslan"):tr("Zatraži predmet")}</button>
          {targets.length>0&&<p>{tr("Odaberi kome daješ glas. Glas možeš promijeniti do dodjele.")}</p>}
          {targets.map(to=><button key={to} aria-pressed={info.mine===to} onClick={()=>send('vote',{from,item,to})}>
            {info.mine===to?tr("Tvoj glas"):tr("Glasaj za")} · {data.partners[to]||to}
          </button>)}
        </details>
      })}
    </div>)}
  </details>
}

function Split({from,b,data,currency,total,act}){
  const {t:tr}=useLanguage()
  const [picked,pick]=useState([])
  const targets=Object.keys(data.partners).filter(k=>picked.includes(k))
  const share=targets.length?Math.floor(total/targets.length):0
  const name=data.currencies[currency].name
  return <details>
    <summary>{b.name} · {total} {name}</summary>
    {Object.entries(data.partners).map(([k,label])=><label key={k}>
      <input type="checkbox" checked={targets.includes(k)} onChange={e=>pick(e.target.checked?[...targets,k]:targets.filter(t=>t!==k))}/>{label}
    </label>)}
    <p>{tr("Po liku:")} {share} {tr("· Ostatak:")} {total-share*targets.length}</p>
    <button disabled={!share} onClick={()=>act('split',{from,currency,targets},(tr("Podijeliti po")+" ")+share+' '+name+' za '+targets.map(k=>data.partners[k]).join(', ')+'?')}>{tr("Podijeli valutu")}</button>
  </details>
}

export function LootDesk({base}){
  const {t:tr}=useLanguage()
  const path=base+'/inventory'
  const [data,error,reload]=usePoll(()=>api(path),path)
  const [busy,lock]=useState(false),[message,notify]=useMessage()
  if(!data)return error?<button onClick={reload}>{tr("Ponovno učitaj plijen")}</button>:null
  const sources=Object.entries(data.boxes).filter(([,b])=>b.kind==='shared')
  if(!sources.length)return null
  async function act(action,fields,question){
    if(!confirm(question))return
    lock(true)
    try{
      const {result}=await api(path,'POST',{action,...fields,version:data.version,actionId:crypto.randomUUID()})
      notify(tr=>result.winner?(tr("Predmet dobiva")+" ")+(data.partners[result.winner]||result.winner):tr("Podjela je spremljena."))
    }catch{notify("Provjeri zalihe, glasove i stanje spremnika prije ponavljanja.")}
    finally{lock(false);reload()}
  }
  return <details className="lootDesk">
    <summary>{tr("Podjela plijena")}</summary>
    <p role="status">{message}</p>
    <fieldset disabled={busy}>
      {sources.map(([from,b])=><div key={from}>
        <h4>{b.name}</h4>
        {Object.entries(b.money).map(([k,n])=><Split key={k} {...{from,b,data,act}} currency={k} total={n}/>)}
        {Object.keys(b.items).map(item=>{
          const key=from+':'+item,targets=data.requests[key]||[],votes=Object.values(data.votes[key]||{})
          const award=method=>act('award',{from,item,method},tr("Dodijeliti jedan primjerak i zaključiti zahtjeve?"))
          return <details key={item}>
            <summary>{data.items[item].name} × {b.items[item]}</summary>
            {targets.map(k=><p key={k}>{data.partners[k]||k} · {tr('glasova:')} {votes.filter(v=>v===k).length}</p>)}
            {!!targets.length&&<>
              <button disabled={!votes.length} onClick={()=>award('vote')}>{tr("Dodijeli prema glasovima")}</button>
              <button onClick={()=>award('random')}>{tr("Nasumično među prijavljenima")}</button>
              <p>{tr("Kod jednakog broja glasova odlučuje slučajni odabir.")}</p>
            </>}
            <form onSubmit={e=>{e.preventDefault();const to=new FormData(e.currentTarget).get('target')
              act('award',{from,item,to},(tr("Dodijeliti predmet liku")+" ")+data.partners[to]+(" "+tr("i zaključiti zahtjeve?")))}}>
              <select aria-label={tr("Primatelj plijena")} name="target" required defaultValue=""><option value="">{tr("Odaberi lika")}</option>
                {Object.entries(data.partners).map(([k,v])=><option key={k} value={k}>{v}</option>)}
              </select><button>{tr("Dodijeli ručno")}</button>
            </form>
          </details>
        })}
      </div>)}
    </fieldset>
  </details>
}
