import {useLanguage} from '../language.jsx'
import React,{useEffect,useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'
import './decisions.css'

function Countdown({deadline,now,refresh}){
  const {t:tr}=useLanguage()
  const [seconds,setSeconds]=useState(0)
  useEffect(()=>{
    const start=performance.now()
    const tick=()=>{
      const left=Math.max(0,Math.ceil((deadline-now-performance.now()+start)/1000))
      setSeconds(left)
      if(!left){clearInterval(timer);refresh()}
    }
    const timer=setInterval(tick,500)
    tick()
    return ()=>clearInterval(timer)
  },[deadline,now])
  return <span> {tr("· Preostalo")} {Math.floor(seconds/60)} min {seconds%60} s</span>
}

function Question({poll:p,dm,send,refresh,now}){
  const {t:tr}=useLanguage()
  const high=p.counts?Math.max(...p.counts):0
  const best=p.options.filter((_,i)=>p.counts?.[i]===high)
  return <div className="question">
    <small>{p.title} · {p.anonymous?tr("Anonimno"):tr("Javno")} · {p.closed?tr("Zatvoreno"):p.paused?tr("Pauza"):tr("Otvoreno")}</small>
    <h3>{p.question}</h3>
    <p>{tr("Glasovi")} {p.received} / {p.total}
      {!p.closed&&p.deadline&&<Countdown deadline={p.deadline} now={now} refresh={refresh}/>}
    </p>
    {dm&&<p>{tr("Pravo glasa ·")} {p.invited.join(', ')}</p>}
    {p.options.map((option,i)=><div className="voteLine" key={i}>
      {p.counts&&<progress value={p.counts[i]} max={p.received||1}/>}
      <span>{option}{p.counts&&' · '+p.counts[i]}</span>
      {!dm&&!p.voted&&!p.closed&&!p.paused&&<button aria-label={(tr("Glasaj za")+" ")+option} onClick={()=>{
        if(confirm(tr("Potvrditi glas za „")+option+tr("”? Glas se ne može promijeniti.")+(p.anonymous?'':(" "+tr("Tvoj izbor vidjet će DM i pozvani igrači.")))))send('/'+p.id,{action:'vote',choice:i})
      }}>{tr("Glasaj")}</button>}
    </div>)}
    {p.ballots?.map((b,i)=><p key={i}>{b.label} → {p.options[b.choice]}</p>)}
    {p.closed?<p className="outcome">{!high?tr("Bez glasova"):best.length>1?(tr("Izjednačeno ·")+" ")+best.join(' / '):(tr("Najviše glasova ·")+" ")+best[0]}</p>:
      dm?<button className="alt" onClick={()=>{if(confirm(tr("Zatvoriti glasanje i prikazati rezultate pozvanim igračima?")))send('/'+p.id,{action:'close'})}}>{tr("Zatvori glasanje")}</button>:
      p.voted?<p>{tr("Glas je zabilježen.")}</p>:p.paused?<p>{tr("Glasanje se nastavlja sa sesijom. Rok i dalje teče.")}</p>:null}
  </div>
}

export default function Polls({base,live,dm=false,revision=0}){
  const {t:tr}=useLanguage()
  const path=base+'/polls'
  const [data,error,refresh]=usePoll(()=>api(path),path+revision)
  const [busy,lock]=useState(false),[message,notify]=useState(''),[revisionKey,reset]=useState(0)
  const [anonymous,privacy]=useState(true)
  async function send(url,payload){
    lock(true);notify('')
    try{
      await api(path+url,'POST',payload)
      if(!url){reset(n=>n+1);privacy(true)}
    }catch(e){
      notify(e===409?"Glasanje više nije dostupno ili je glas već zabilježen.":e===400?"Provjeri pitanje, različite odgovore i popis glasača.":"Upis nije potvrđen. Provjeri stanje glasanja.")
    }finally{lock(false);refresh()}
  }
  if(!data)return error?<p role="alert">{tr("Glasanja nisu dostupna.")}</p>:null
  if(!dm&&!data.polls.length)return null
  const open=data.polls.filter(p=>!p.closed),past=data.polls.filter(p=>p.closed)
  const render=p=><Question key={p.id} poll={p} dm={dm} send={send} refresh={refresh} now={data.now}/>
  return <article className="decisions">
    <small>{tr("Glasanje · Otvoreno")} {open.length}</small>
    {message&&<p role="alert">{tr(message)}</p>}
    <fieldset disabled={busy}>
      {dm&&(live?.status!=='active'?<p>{tr("Za novo glasanje pokreni ili nastavi sesiju.")}</p>:!data.members.length?<p>{tr("Prvo pozovi igrače u igru.")}</p>:
        <details key={revisionKey}><summary>{tr("Novo glasanje")}</summary>
          <form onSubmit={e=>{
            e.preventDefault()
            const f=new FormData(e.currentTarget),voters=f.getAll('voter')
            const options=f.get('options').split('\n').map(s=>s.trim()).filter(Boolean)
            if(!voters.length||options.length<2||options.length>12)return notify("Odaberi glasače i unesi od 2 do 12 odgovora.")
            const names=data.members.filter(m=>voters.includes(m.id)).map(m=>m.label)
            if(confirm((anonymous?tr("Anonimno"):tr("Javno"))+' glasanje · '+f.get('question')+'\n'+options.join(' / ')+("\n"+tr("Glasači ·")+" ")+names.join(', ')+("\n"+tr("Pokrenuti glasanje?"))))
              send('',{session:live.id,question:f.get('question'),options,anonymous,seconds:Number(f.get('seconds')),voters})
          }}>
            <label>{tr("Pitanje")}<input required name="question" maxLength={500}/></label>
            <label>{tr("Odgovori · svaki u novom retku")}<textarea rows={4} required name="options" placeholder={tr("Ulaz kroz klub\nProlaz kroz tunel")}/></label>
            <label>{tr("Rok u sekundama · 0 bez roka")}<input name="seconds" type="number" min={0} max={86400} required defaultValue={0}/></label>
            <label><input type="checkbox" checked={anonymous} onChange={e=>privacy(e.target.checked)}/> {tr("Anonimno glasanje")}</label>
            <p>{anonymous?tr("Prikazuju se samo zbrojevi nakon zatvaranja. U maloj grupi izbor se ponekad može zaključiti."):tr("DM i pozvani igrači vide imena i pojedinačne glasove.")}</p>
            <h4>{tr("Pravo glasa")}</h4>
            <button type="button" className="alt" onClick={e=>{for(const input of e.currentTarget.form.querySelectorAll('[name=voter]'))input.checked=true}}>{tr("Odaberi sve")}</button>
            {data.members.map(m=><label key={m.id}><input type="checkbox" name="voter" value={m.id}/> {m.label}</label>)}
            <p>{tr("Glasanje se zatvara nakon svih glasova, isteka roka, odluke DM-a ili završetka sesije. Rok teče i tijekom pauze.")}</p>
            <button>{tr("Pokreni glasanje")}</button>
          </form>
        </details>)}
      {open.map(render)}
      {!!past.length&&<details><summary>{tr("Rezultati glasanja ·")} {past.length}</summary>
        {past.map(p=><details key={p.id}><summary>{p.question} · {new Date(p.created).toLocaleString('hr-HR')}</summary>{render(p)}</details>)}
      </details>}
    </fieldset>
  </article>
}
