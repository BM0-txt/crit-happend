import {useLanguage} from '../language.jsx'
import {inspectStory} from '../campaign/inspectStory.mjs'
import Materials from '../campaign/Materials.jsx'
import Choices from '../campaign/Choices.jsx'
import Drafts from './Drafts.jsx'
import React,{useContext} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'
import {inspectGame} from './readiness.mjs'
import {PanelNavigation} from './Workspace.jsx'
import Rehearsal from './Rehearsal.jsx'

export default function Readiness({board,update}){
  const {t:tr}=useLanguage()
  const open=useContext(PanelNavigation)
  const {base}=board
  const revision=JSON.stringify([base,board.story.version,board.review,board.combat.version,board.sessions.map(s=>[s.id,s.status])])
  const [report,error,refresh]=usePoll(async()=>{
    const [{sessions},story,group,approvals,maps,assets]=await Promise.all(
      ['/sessions','/story','/combat/group','/approvals','/maps','/assets'].map(path=>api(base+path)))
    return {issues:inspectStory(story,board.cast),checks:inspectGame({sessions,story,group,approvals,maps,assets}),time:new Date().toLocaleTimeString('hr-HR')}
  },revision,60000)
  const count=report&&report.checks.filter(c=>c.status==='warn').length+report.issues.length
  return <article className="readiness">
    <small>{tr("03 / Priprema")}</small>
    <h2>{tr("Spremnost sesije")}</h2>
    {report&&!error&&<details className="storyChecks">
      <summary>{tr("Logika kampanje ·")} {report.issues.length} {tr("upozorenja")}</summary>
      <p>{tr("Provjera spremljenih veza od početka priče. Ručni prijelazi DM-a, redoslijed jednokratnih radnji i promjene stanja tijekom igre nisu simulirani.")}</p>
      {!report.issues.length?<p>{tr("Nisu pronađeni problemi u provjerenim vezama.")}</p>:
        <ul>{report.issues.map(({title,id,text},i)=><li key={i}><strong>{title}</strong> {id&&<small>({id})</small>} · {text}</li>)}</ul>}
    </details>}
    <Drafts board={board} update={update}/>
    <Choices board={board} update={update}/>
    <Choices board={board} update={update} dialogue/>
    <Materials board={board} update={update}/>
    <Rehearsal base={base} version={board.story.version}/>
    <button className="alt" onClick={refresh}>{tr("Ponovi provjeru")}</button>
    {error?<p role="alert">{tr("Provjera nije uspjela. Provjeri vezu i pristup igri.")}</p>:!report?<p>{tr("Provjeravam podatke…")}</p>:<>
      <p role="status">{count?(tr("Za provjeru ·")+" ")+count:tr("Nema upozorenja u provjerenim stavkama.")}</p>
      <small>{tr("Baza dostupna ·")} {report.time} {tr("· osvježavanje svake minute")}</small>
      <div className="sessionChecks">
      {[...report.checks].sort((a,b)=>Number(b.status==='warn')-Number(a.status==='warn')).map(c=><div key={c.id} data-check={c.id} className={'checkRow '+c.status}>
        <strong>{c.label}</strong> · {({ok:'U redu',warn:tr("Provjeri"),info:tr("Napomena")})[c.status]}
        <p>{c.detail}</p>
        {c.panel&&c.status!=='ok'&&<button className="alt" onClick={()=>open(c.panel)}>{tr("Otvori panel ·")} {c.label}</button>}
      </div>)}
      </div>
      <small>{tr("Provjera ne pokreće igru i ne blokira početak. Ne provjerava sadržaj cijele priče ni reprodukciju datoteka.")}</small>
    </>}
  </article>
}
