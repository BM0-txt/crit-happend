import {useLanguage} from '../language.jsx'
import {Visual,VisualPicker} from './Visual.jsx'
import React,{useState,useRef,useEffect} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'

function Card({card,base}){
  const {t:tr}=useLanguage()
  const ref=useRef(null)
  useEffect(()=>{
    const node=ref.current
    return ()=>{if(node.ownerDocument.fullscreenElement===node)node.ownerDocument.exitFullscreen()}
  },[])
  return <section ref={ref} style={{background:'#101426',color:'#f4f6ff',padding:'1.2rem',overflow:'auto',overflowWrap:'anywhere',borderLeft:'4px solid #45e3c9'}}>
    <h2>{card.title}</h2><Visual base={base} visual={card.visual}/>
    <p style={{whiteSpace:'pre-wrap',fontSize:'1.2em',lineHeight:1.55}}>{card.text}</p>
    {document.fullscreenEnabled&&<button type="button" className="alt" onClick={()=>{
      const doc=ref.current.ownerDocument
      return doc.fullscreenElement?doc.exitFullscreen():ref.current.requestFullscreen()
    }}>{tr("Cijeli zaslon / povratak")}</button>}
  </section>
}

export default function Screen({base,story}){
  const {t:tr}=useLanguage()
  const path=base+'/story/screen'
  const [data,error,refresh]=usePoll(()=>api(path),path)
  const [draft,set]=useState({title:'',text:''})
  const [busy,lock]=useState(false),[notice,say]=useState('')
  if(!story)return data?.card?<article><small>{tr("Poruka DM-a")}</small><Card base={base} card={data.card}/></article>:null
  const scene=story.nodes.find(n=>n.id===story.current)?.def
  async function send(hide){
    if(!hide&&!confirm((tr("Prikazati cijeloj grupi?")+"\n\n")+draft.title+'\n'+draft.text))return
    lock(true)
    try{
      await api(path,'POST',{run:data.run,version:data.version,...(hide?{hide:true}:draft)})
      say(hide?"Prikaz je uklonjen.":"Objavljeno grupi.")
    }catch(e){say(e===409?"Stanje se promijenilo. Ponovno učitaj pregled prije objave.":"Provjeri vezu i trenutni prikaz.")}
    finally{refresh();lock(false)}
  }
  return <article>
    <h2>{tr("Prikaz za igrače")}</h2>
    <p>{error?tr("Prikaz nije dostupan."):!data?tr("Učitavanje…"):!data.run?tr("Za objavu pokreni sesiju."):data.card?tr("Trenutno prikazano grupi"):tr("Zaslon je prazan.")}</p>
    {data?.card&&<><Card base={base} card={data.card}/><button disabled={busy} onClick={()=>send(true)}>{tr("Sakrij prikaz")}</button></>}
    <div role="status">{tr(notice)}</div>
    <details><summary>{tr("Pripremi prikaz")}</summary>
      <p>{tr("Privatni pregled · uređaji se osvježavaju svakih 5 sekundi. Nakon promjene scene poruka ostaje do zamjene ili skrivanja.")}</p>
      {scene?.public&&<button className="alt" onClick={()=>set({title:scene.title,text:scene.text||''})}>{tr("Preuzmi javnu scenu")}</button>}
      <label>{tr("Naslov prikaza")}<input maxLength={200} value={draft.title} onChange={e=>set({...draft,title:e.target.value})}/></label>
      <label>{tr("Tekst prikaza")}<textarea rows={4} maxLength={10000} value={draft.text} onChange={e=>set({...draft,text:e.target.value})}/></label>
      <VisualPicker base={base} draft={draft} set={set}/>
      {(draft.title.trim()||draft.visual)&&<Card base={base} card={draft}/>}
      <button disabled={busy||!data?.run||!draft.title.trim()||draft.title.length>200||draft.text.length>10000} onClick={()=>send(false)}>{tr("Prikaži grupi")}</button>
    </details>
  </article>
}
