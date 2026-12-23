import {useLanguage} from '../language.jsx'
import {LootDesk} from './Loot.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'

const labels={hp:'HP',maxHp:'Maksimalni HP',tempHp:'Privremeni HP',ac:'AC',initiative:'Bonus inicijative',speed:'Brzina',
  'join.accepted':'Ulazak odobren','join.rejected':'Ulazak odbijen','sheet.approved':'Izmjene odobrene','sheet.rejected':'Izmjene odbijene'}
const display=v=>v===undefined?'–':typeof v==='object'?JSON.stringify(v):String(v)
export default function Approvals({base,update}){
  const {t:tr}=useLanguage()
  const [data,error,refresh]=usePoll(()=>api(base+'/approvals'),base)
  const [busy,lock]=useState(false),[message,notify]=useState('')
  async function decide(url,body,question){
    if(question&&!confirm(question))return
    lock(true);notify('')
    try{
      await api(base+url,'POST',body)
      const [cast,combat,story]=await Promise.all(['/characters','/combat','/story'].map(p=>api(base+p)))
      update({cast,combat,story})
      notify("Odluka je spremljena.")
    }catch(e){
      notify(e===409?"Zahtjev je izmijenjen, istekao ili je već obrađen. Provjeri najnovije stanje.":"Odluka nije potvrđena. Provjeri zahtjev i ovlasti.")
    }finally{lock(false);refresh()}
  }
  if(!data)return error?<p role="alert">{tr("Zahtjevi nisu dostupni.")}</p>:null
  const {joins,sheets,offers,items,moves,version}=data
  const inventory=(action,fields,question)=>decide('/inventory',{action,version,actionId:crypto.randomUUID(),...fields},question)
  return <article className="decisions approvals">
    <small>{tr("Odobrenja · Na čekanju")} {data.choices.length+joins.length+sheets.length+offers.length+items.length+moves.length}</small>
    {message&&<p role="status">{tr(message)}</p>}
    <LootDesk base={base}/>
    <fieldset disabled={busy}>
      {data.choices.map(c=><div className="question" key={c.request}>
        <p>{c.username||(tr("Gost")+" ")+c.applicant.slice(0,8)} {tr("traži lika")} {c.character}</p>
        <button onClick={()=>decide('/characters/choices',{request:c.request,approve:true})}>{tr("Dodijeli")} {c.character}</button>
        <button className="alt" onClick={()=>decide('/characters/choices',{request:c.request,approve:false})}>{tr("Odbij odabir")}</button>
      </div>)}
      {joins.map(r=><div className="question" key={r.id}>
        <p>{r.display_name} (@{r.username}) · {r.guest?(tr("Preuzimanje gosta")+" ")+r.guest.slice(0,8):tr("Ulazak u igru")}</p>
        <button onClick={()=>decide('/requests/'+r.id,{approve:true},r.guest?tr("Prenijeti gosta i njegove likove na račun @")+r.username+'?':'')}>{tr("Odobri")}</button>
        <button className="alt" onClick={()=>decide('/requests/'+r.id,{approve:false})}>{tr("Odbij")}</button>
      </div>)}
      {sheets.map(r=><div key={r.id} className="question">
        <p>{r.username?'@'+r.username:(tr("Gost")+" ")+r.applicant.slice(0,8)} · {r.name}</p>
        {r.changes.map(c=><p key={c.key}>{tr(labels[c.key])||c.key} · {display(c.before)} → {display(c.value)}</p>)}
        <button onClick={()=>decide('/sheet-requests/'+r.id,{approve:true})}>{tr("Odobri izmjene")}</button>
        <button className="alt" onClick={()=>decide('/sheet-requests/'+r.id,{approve:false})}>{tr("Odbij izmjene")}</button>
      </div>)}
      {moves.map(m=><div key={m.id+m.token} className="question">
        <p>{m.title} · {m.label} · {[m.origin,...m.points].map(p=>'('+p.x+', '+p.y+')').join(' → ')}</p>
        {[true,false].map(approve=><button key={String(approve)} className={approve?'':'alt'} onClick={()=>decide('/maps/'+m.id,{action:'resolve',id:m.token,version:m.version,actionId:crypto.randomUUID(),approve})}>{approve?tr("Odobri pomak"):tr("Odbij pomak")}</button>)}
      </div>)}
      {offers.map(o=><div className="question" key={o.id}>
        <p>{tr("Razmjena · Potvrde")} {o.confirmed}/2</p><p>{o.a} {tr("daje")} {o.left}</p><p>{o.b} {tr("daje")} {o.right}</p>
        <button onClick={()=>inventory('approve',{id:o.id},tr("Odobriti razmjenu? Prijenos se izvršava kad obje strane potvrde."))}>{tr("Odobri razmjenu")}</button>
        <button className="alt" onClick={()=>inventory('cancel',{id:o.id},tr("Otkazati razmjenu za obje strane?"))}>{tr("Odbij razmjenu")}</button>
      </div>)}
      {items.map(i=><div className="question" key={[i.from,i.item,i.to].join(':')}>
        <p>{i.name} · {i.source} ({i.stock}) → {i.target}</p>
        <button disabled={!i.stock} onClick={()=>inventory('award',{from:i.from,item:i.item,to:i.to},tr("Dodijeliti jedan predmet i zaključiti sve zahtjeve za njega iz ovog spremnika?"))}>{tr("Dodijeli predmet")}</button>
        <button className="alt" onClick={()=>inventory('denyRequest',{from:i.from,item:i.item,to:i.to})}>{tr("Odbij zahtjev")}</button>
      </div>)}
      <details><summary>{tr("Posljednje odluke o ulasku i listovima")}</summary>
        {data.history.map((h,i)=><p key={i}>{h.created} UTC · {tr(labels[h.action])} · {h.username?'@'+h.username:(tr("Gost")+" ")+h.subject.slice(0,8)}</p>)}
      </details>
    </fieldset>
  </article>
}
