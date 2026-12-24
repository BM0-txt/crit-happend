import {useLanguage} from '../language.jsx'
import React from 'react'
import {api,useSiteConfig} from './api.js'
import {person} from './Note.jsx'
const targetLabel=(ctx,id,tr)=>id==='self'?tr('Samo DM'):id==='group'?tr('Cijela grupa'):person(ctx,id,tr)
function Targets({ctx}){
  const {t:tr}=useLanguage()
  return <label>{tr("Primatelj")}<select name="target" defaultValue="self">
    <option value="self">{tr("Samo ja")}</option>
    {ctx.dm&&<><option value="group">{tr("Cijela grupa")}</option>{ctx.people.filter(p=>p.role!=='dm').map(p=>
      <option key={p.id} value={p.id}>{p.name} · {p.id.slice(0,6)}</option>)}</>}
  </select></label>
}
export function Recaps({ctx,rows,run,path}){
  const {t:tr}=useLanguage()
  const sessionName=id=>ctx.sessions.find(s=>s.id===id)?.title||tr("Sve sesije")
  return <div>
    {ctx.dm&&<form onSubmit={e=>{
      e.preventDefault()
      const f=new FormData(e.currentTarget)
      run(()=>api(path+'/recaps','POST',{target:f.get('target'),session:f.get('session')||undefined}),tr("Nacrt je spreman za pregled."))
    }}>
      <label>{tr("Sesija za sažetak")}<select name="session" defaultValue={ctx.sessions.find(s=>s.status==='active')?.id||''}>
        <option value="">{tr("Sve sesije")}</option>{ctx.sessions.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}
      </select></label>
      <Targets ctx={ctx}/><button>{tr("Izradi nacrt sažetka")}</button>
    </form>}
    {!rows.length&&<p>{tr("Još nema sažetaka.")}</p>}
    {[...rows].reverse().map(r=><div key={r.id} className="logEntry">
      <small>{r.published?tr("Objavljeno"):tr("Privatni nacrt")} · {sessionName(r.session_id)} · {targetLabel(ctx,r.target,tr)}</small>
      {r.published?<><p>{r.text}</p><h4>{tr("Uvod za sljedeću sesiju")}</h4><p>{r.intro}</p></>:
        <form className="noteEditor" key={r.revision} onSubmit={e=>{
          e.preventDefault()
          const f=new FormData(e.currentTarget)
          const changes={revision:r.revision,text:f.get('text').trim(),intro:f.get('intro').trim(),publish:e.nativeEvent.submitter.value==='publish'}
          if(changes.publish&&!confirm((tr("Primatelj ·")+" ")+targetLabel(ctx,r.target,tr)+'\n\n'+changes.text+'\n\n'+changes.intro+("\n\n"+tr("Nakon objave tekst se ne može mijenjati. Objaviti?"))))return
          run(()=>api(path+'/recaps/'+r.id,'PATCH',changes),changes.publish?tr("Sažetak je objavljen."):tr("Nacrt je spremljen."))
        }}>
          <label>{tr("Tekst sažetka")}<textarea name="text" required maxLength={64000} rows={6} defaultValue={r.text}/></label>
          <label>{tr("Uvod za sljedeću sesiju")}<textarea name="intro" required maxLength={2000} rows={3} defaultValue={r.intro}/></label>
          <button value="save" className="alt">{tr("Spremi nacrt")}</button>
          {r.target!=='self'&&<button value="publish">{tr("Objavi sažetak")}</button>}
        </form>}
    </div>)}
  </div>
}
export function Export({ctx,path,filters,run}){
  const {t:tr}=useLanguage()
  // PDF needs a browser on the server, which a hosted site does not have.
  const config=useSiteConfig(),formats=['pdf','html','md','txt','json'].filter(k=>k!=='pdf'||config?.pdf!==false)
  return <details><summary>{tr("Izvoz kronike")}</summary>
    <p>{tr("Primjenjuju se filtri vremenske linije i ovlasti odabrane publike. Datoteka se preuzima na ovaj uređaj.")}</p>
    <form onSubmit={e=>{
      e.preventDefault()
      const f=new FormData(e.currentTarget),format=f.get('format'),target=f.get('target')
      run(async()=>{
        const blob=await api(path+'/export','POST',{...filters,target,format,images:f.has('images'),stats:f.has('stats')},true)
        const link=document.createElement('a')
        link.href=URL.createObjectURL(blob)
        link.download=tr("Kronika-")+(target==='self'?'privatno':target==='group'?'grupa':'osobno')+'.'+format
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),30000)
      },tr("Izvoz je pripremljen."))
    }}>
      <Targets ctx={ctx}/>
      <label>Format<select name="format">{formats.map(k=><option key={k} value={k}>{k.toUpperCase()}</option>)}</select></label>
      <label><input name="stats" type="checkbox"/> {tr("Statistika")}</label>
      <label><input name="images" type="checkbox"/> {tr("Slike")}</label>
      <button>{tr("Preuzmi kroniku")}</button>
    </form>
  </details>
}
