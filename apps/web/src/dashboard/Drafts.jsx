import {useLanguage} from '../language.jsx'
import StoryTree from '../campaign/StoryTree.jsx'
import React,{useState} from 'react'
import {api} from './api.js'

const fields={title:'Naslov',text:'Tekst za čitanje',notes:'Privatne bilješke',public:'Vidljivost'}
const equal=(a,b)=>Object.keys(fields).every(k=>a[k]===b[k])
const display=(key,value)=>key==='public'?(value?'Javna scena':'Privatna scena'):value||'Prazno'

function SceneLinks({nodes,id,open}){
  const {t:tr}=useLanguage()
  const scenes=new Map(nodes.filter(n=>['scene','ending'].includes(n.kind)).map(n=>[n.id,n.def.title]))
  const actions=nodes.filter(n=>!scenes.has(n.id))
  function group(title,links,key){
    return <section><strong>{title} ({links.length})</strong>
      {links.map(({id:action,def})=>{
        const target=def[key]
        return <div key={action}>{def.title} · {def.when?.length?(tr("Uvjetno ·")+" "):''}
          {!target?(key==='from'?tr("Bilo koja scena"):tr("Ista scena")):target===id?tr("Ista scena"):
            scenes.has(target)?<button type="button" className="alt" onClick={()=>open(target)}>{tr("Otvori nacrt ·")} {scenes.get(target)}</button>:
            <span className="warn">{tr("Nepoznata scena ·")} {target}</span>}
        </div>
      })}
    </section>
  }
  return <details>
    <summary>{tr("Veze scene ·")} {scenes.get(id)}</summary>
    <p>{tr("Pregled svih veza bez provjere dostupnosti u igri.")}</p>
    {group(tr("Dolazak iz drugih scena"),actions.filter(n=>n.def.to===id&&n.def.from!==id),'from')}
    {group(tr("Izbori u sceni"),actions.filter(n=>n.def.from===id),'to')}
    {group(tr("Zajedničke radnje"),actions.filter(n=>!n.def.from),'to')}
  </details>
}

export default function Drafts({board,update}){
  const {t:tr}=useLanguage()
  const path=board.base+'/story'
  const [data,set]=useState(null),[edit,write]=useState(null)
  const [busy,lock]=useState(false),[message,say]=useState('')
  const [review,show]=useState(false),[conflicts,mark]=useState([])
  const dirty=data&&!equal(edit,data.proposal)
  const changed=data&&!equal(edit,data.current)
  const stale=data&&board.story.version>data.version
  const url=id=>path+'/drafts/'+encodeURIComponent(id)
  async function run(fn){
    lock(true);say('')
    try{await fn()}catch(err){
      show(false)
      say(err===409?"Verzija se promijenila. Usporedi s najnovijom verzijom. Tvoj unos je zadržan.":"Radnja nije potvrđena. Provjeri vezu, ovlasti i unos.")
    }finally{lock(false)}
  }
  function load(id,merge=false){
    if(!merge&&dirty&&!confirm(tr("Odbaciti nespremljeni unos i otvoriti drugu scenu?")))return
    run(async()=>{
      const next=await api(url(id))
      const proposal={...next.proposal}
      const competing=merge&&next.revision!==data.revision
      const unresolved=[]
      for(const k of Object.keys(fields)){
        const latest=competing&&next.proposal[k]!==data.proposal[k]
        const sceneChanged=next.original[k]!==next.current[k]||(merge&&data.current[k]!==next.current[k])
        if(merge&&edit[k]!==data.proposal[k])proposal[k]=edit[k]
        if((latest&&proposal[k]!==next.proposal[k])||(sceneChanged&&proposal[k]!==next.current[k])){
          unresolved.push(k)
        }
      }
      set(next);write(proposal);mark(unresolved);show(false)
      say(unresolved.length?"Odaberi vrijednosti za sukobljena polja.":competing?"Učitana je i novija verzija nacrta.":'')
    })
  }
  function save(){
    run(async()=>{
      const next=await api(url(data.scene),'PUT',{version:data.version,revision:data.revision,proposal:edit,rebase:true})
      set(next);write(next.proposal);show(false);say("Privatni nacrt je spremljen. Priča nije promijenjena.")
    })
  }
  function apply(){
    if(!confirm(tr("Primijeniti pregledane izmjene na stvarnu scenu „")+data.current.title+'”?'+(edit.public?(" "+tr("Naslov i tekst mogu biti vidljivi igračima.")):(" "+tr("Scena ostaje privatna.")))))return
    run(async()=>{
      const story=await api(path,'POST',{action:'applyDraft',id:data.scene,actionId:crypto.randomUUID(),version:data.version,revision:data.revision,confirm:true})
      update(story);set(null);write(null);show(false);say("Izmjene su primijenjene na scenu.")
    })
  }
  function change(k,value){write({...edit,[k]:value});show(false);say('')}
  const rebase=data&&!equal(data.current,data.original)
  return <details className="sceneDraft">
    <summary>{tr("Privatni nacrti scena")}</summary>
    <p>{tr("Spremanje nacrta ne mijenja igru. Prije odlaska spremi unos.")}</p>
    <fieldset disabled={busy}>
      <StoryTree story={board.story} selected={data?.scene} open={load}/>
      <form onSubmit={e=>{e.preventDefault();load(new FormData(e.currentTarget).get('scene'))}}>
        <label>{tr("Scena za nacrt")}<select name="scene" key={data?.scene} defaultValue={data?.scene??board.story.current}>
          {board.story.nodes.filter(n=>['scene','ending'].includes(n.kind)).map(n=><option key={n.id} value={n.id}>{n.def.title}</option>)}
        </select></label>
        <button>{tr("Otvori nacrt")}</button>
      </form>
      {message&&<p role="status">{tr(message)}</p>}
      {data&&<>
        <SceneLinks nodes={board.story.nodes} id={data.scene} open={load}/>
        <h3>{data.current.title} · v{data.revision}</h3>
        <small>{data.active?tr("Aktivna scena"):tr("Druga scena")} {tr("· verzija priče")} {data.version}</small>
        {stale&&<p className="warn">{tr("Priča je promijenjena. Ponovno usporedi nacrt.")}</p>}
        <button className="alt" onClick={()=>load(data.scene,true)}>{tr("Usporedi s najnovijom verzijom")}</button>
        {Object.keys(fields).map(k=><div key={k}>
          <label>{tr(fields[k])}{k==='public'?<input type="checkbox" checked={edit[k]} onChange={e=>change(k,e.target.checked)}/>:
            <textarea rows={k==='title'?1:4} maxLength={k==='title'?200:16000} value={edit[k]} onChange={e=>change(k,e.target.value)}/>}</label>
          {conflicts.includes(k)&&<div className="checkRow warn">
            <p>{tr("U igri ·")} {display(k,data.current[k])}</p>
            <button onClick={()=>{change(k,data.current[k]);mark(conflicts.filter(x=>x!==k))}}>{tr("Uzmi iz igre")}</button>
            {data.proposal[k]!==edit[k]&&<><p>{tr("Spremljeni nacrt ·")} {display(k,data.proposal[k])}</p>
              <button onClick={()=>{change(k,data.proposal[k]);mark(conflicts.filter(x=>x!==k))}}>{tr("Uzmi spremljeno")}</button></>}
            <button onClick={()=>mark(conflicts.filter(x=>x!==k))}>{tr("Zadrži moj unos")}</button>
          </div>}
        </div>)}
        <button disabled={stale||!!conflicts.length||(!dirty&&!rebase)||!edit.title.trim()} onClick={save}>{tr("Spremi privatni nacrt")}</button>
        <button className="alt" disabled={stale||!!conflicts.length||dirty||rebase||!changed} onClick={()=>show(!review)}>{tr("Pregled izmjena")}</button>
        {review&&!stale&&<div className="checkRow">
          {Object.keys(fields).filter(k=>edit[k]!==data.current[k]).map(k=><div key={k}>
            <strong>{tr(fields[k])}</strong><p>{tr("Prije ·")} {display(k,data.current[k])}</p><p>{tr("Poslije ·")} {display(k,edit[k])}</p>
          </div>)}
          <p>{edit.public?tr("Naslov i tekst javne scene mogu vidjeti igrači."):tr("Naslov i tekst scene bit će privatni.")} {tr("Bilješke ostaju privatne. Prijelazi i uvjeti ostaju isti.")}</p>
          <button onClick={apply}>{tr("Primijeni na igru")}</button>
        </div>}
      </>}
    </fieldset>
  </details>
}
