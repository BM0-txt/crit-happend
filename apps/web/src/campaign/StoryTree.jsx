import {useLanguage} from '../language.jsx'
import React from 'react'
import './tree.css'

export default function StoryTree({story,selected,open}){
  const {t:tr}=useLanguage()
  const scenes=new Map(),edges=new Map()
  for(const n of story.nodes){
    if(['scene','ending'].includes(n.kind)) scenes.set(n.id,n)
    else {
      const key=n.def.from||null
      if(!edges.has(key))edges.set(key,[])
      edges.get(key).push(n)
    }
  }
  const seen=new Set()
  function branch(id){
    const scene=scenes.get(id)
    if(!scene)return <span className="warn">{tr("Nepoznata scena ·")} {id}</span>
    const repeat=seen.has(id)
    seen.add(id)
    return <div key={id}>
      <button type="button" className="alt" aria-pressed={selected===id} onClick={()=>open(id)}>
        {repeat?'↪ ':''}{scene.def.title}
        {scene.kind==='ending'?(" "+tr("· Završetak")):''}{story.current===id?' · U igri':''}
      </button>
      {!repeat&&choices(id)}
    </div>
  }
  function choices(id){
    return edges.get(id)?.map(({id:key,def})=><div className="storyEdge" key={key}>
      <span>{def.title}{def.when?.length?' · Uvjetno':''}{def.mode==='auto'?' · Automatski':''}</span>
      {def.to?branch(def.to):<small>{tr("Ostaje u sceni")}</small>}
    </div>)
  }
  const root=branch(story.current)
  const others=[]
  for(const id of scenes.keys())if(!seen.has(id))others.push(branch(id))
  return <details className="storyTree">
    <summary>{tr("Stablo priče ·")} {scenes.size} {tr("scena i završetaka")}</summary>
    <p>{tr("Odaberi naslov za otvaranje nacrta. ↪ označava već prikazanu scenu. Prikaz uključuje i zaključane izbore.")}</p>
    <div className="storyBranches">
      {root}
      {!!others.length&&<strong>{tr("Ostale grane")}</strong>}
      {others}
      {edges.has(null)&&<strong>{tr("Zajedničke radnje")}</strong>}
      {choices(null)}
    </div>
  </details>
}
