import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'

const terms=offer=>JSON.stringify([offer.left,offer.right])

export default function Trade({box,data,send}){
  const {t:tr}=useLanguage()
  const [draft,edit]=useState(null)
  const [failed,setFailed]=useState(null)
  async function confirmOffer(id){
    setFailed(null)
    const snapshot=terms(data.offers[id])
    if(!await send('confirm',{id}))setFailed({id,version:data.version,snapshot})
  }
  const bag=data.boxes[box]
  const partners=Object.entries(data.partners).filter(([id])=>id!==box)
  const offers=Object.entries(data.offers).filter(([,o])=>o.a===box||o.b===box)
  const name=k=>data.partners[k]||k
  const label=(kind,k)=>(kind==='items'?data.items:data.currencies)[k]?.name||k
  const summary=part=>['items','money'].flatMap(kind=>Object.entries(part[kind]).map(([k,n])=>n+' × '+label(kind,k))).join(', ')||tr("Ništa")
  const locked=k=>bag.bound.includes(k)||bag.equipped.includes(k)
  function start(id,o){
    if(!id||id===failed?.id)setFailed(null)
    edit({id,o,version:data.version,own:o?.b===box?'right':'left'})
  }
  function inputs(side){
    const mine=side===draft.own
    const part=draft.o?.[side]
    return <fieldset>
      <legend>{mine?tr("Daješ"):tr("Primaš")}</legend>
      {['items','money'].map(kind=>{
        const keys=kind==='money'?Object.keys(data.currencies):[...new Set([...Object.keys(part?.items||{}),...(mine?Object.keys(bag.items):[])])]
        return keys.map(k=>{
          const max=mine?(kind==='items'&&locked(k)?0:bag[kind][k]||0):undefined
          return <label key={kind+k}>{label(kind,k)}{mine?' · dostupno '+max:''}
            <input type="number" min="0" max={max} name={side+'.'+kind+'.'+k} defaultValue={part?.[kind][k]??0}/>
          </label>
        })
      })}
    </fieldset>
  }
  async function submit(e){
    e.preventDefault()
    const f=new FormData(e.currentTarget)
    const left={items:{},money:{}},right={items:{},money:{}}
    let any=false
    for(const [key,value] of f){
      if(key==='partner'||Number(value)<=0)continue
      const [side,kind,k]=key.split('.')
      ;({left,right})[side][kind][k]=Number(value)
      any=true
    }
    if(!any)return alert(tr("Unesi barem jedan predmet ili iznos."))
    const id=draft.id||Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
    if(await send('offer',{id,a:draft.o?.a||box,b:draft.o?.b||f.get('partner'),left,right}))edit(null)
  }
  return <details className="trade">
    <summary>{tr("Razmjena s igračima (")}{offers.length})</summary>
    {failed&&!data.offers[failed.id]&&<div className="tradeAlert" role="alert">
      <p>{tr('Ponuda više nije aktivna. Potvrda nije prihvaćena. Provjeri inventar prije slanja nove ponude.')}</p>
      <button type="button" className="alt" onClick={()=>setFailed(null)}>{tr('Zatvori upozorenje')}</button>
    </div>}
    {draft?<form onSubmit={submit}>
      {draft.o?<p>{tr("Izmjena poništava sve potvrde.")}</p>:<label>{tr("Drugi lik")}<select required name="partner" defaultValue="">
        <option value="" disabled>{tr("Odaberi lika")}</option>
        {partners.map(([k,v])=><option key={k} value={k}>{v}</option>)}
      </select></label>}
      <p>{tr("Za predmet drugog igrača zatraži da ga doda protuponudom.")}</p>
      {inputs(draft.own)}
      {inputs(draft.own==='left'?'right':'left')}
      {draft.version===data.version?<button>{tr("Pošalji ponudu")}</button>:<p>{tr("Inventar se promijenio. Zatvori obrazac i provjeri ponudu.")}</p>}
      <button type="button" className="alt" onClick={()=>edit(null)}>{tr("Odustani")}</button>
    </form>:partners.length?<button onClick={()=>start()}>{tr("Nova ponuda")}</button>:<p>{tr("Nema drugih dodijeljenih likova s osobnim inventarom.")}</p>}
    {offers.map(([id,o])=>{
      const first=o.a===box,other=first?o.b:o.a
      const mine=Object.keys((first?o.left:o.right).items).filter(locked)
      const blocked=[...new Set([...mine,...(o.blockedItems||[])])]
      const give=summary(first?o.left:o.right),take=summary(first?o.right:o.left)
      return <div key={id} className="logEntry">
        <h4>{name(other)}</h4><p>{tr("Daješ:")} {give}</p><p>{tr("Primaš:")} {take}</p>
        <p>{tr("Potvrde:")} {o.confirmed.length}/2 · {o.confirmed.includes(box)?tr("Potvrdio si"):tr("Čeka se tvoja potvrda")}</p>
        {data.approval&&<p>{o.approved?tr("DM je odobrio razmjenu."):tr("Čeka se odobrenje DM-a.")}</p>}
        {o.unavailable?<p className="tradeAlert">{tr('Razmjena nije dostupna.')}</p>:blocked.length>0?<p className="tradeAlert" role="alert">
          <strong>{blocked.map(k=>label('items',k)).join(', ')}</strong>{' - '}
          {tr('Za nastavak razmjene vlasnik mora skinuti predmet i ukloniti vezu ako postoji.')}
        </p>:failed?.id===id&&failed.snapshot!==terms(o)&&!o.confirmed.includes(box)?<p className="tradeAlert" role="alert">
          {tr('Ponuda je izmijenjena. Prethodna potvrda nije prihvaćena. Provjeri nove uvjete prije ponovne potvrde.')}
        </p>:failed?.id===id&&failed.version===data.version&&<p className="tradeAlert" role="alert">
          {tr('Potvrda nije uspjela. Provjerite je li predmet opremljen ili vezan te provjerite stanje inventara i saldo.')}
        </p>}
        {!draft&&<>
          <button disabled={o.unavailable||blocked.length>0||o.confirmed.includes(box)} onClick={()=>{if(confirm(name(other)+("\n"+tr("Daješ:")+" ")+give+("\n"+tr("Primaš:")+" ")+take+("\n"+tr("Potvrditi razmjenu?"))))confirmOffer(id)}}>{tr("Potvrdi razmjenu")}</button>
          <button className="alt" disabled={o.unavailable} onClick={()=>start(id,o)}>{tr("Izmijeni ponudu")}</button>
          <button className="alt" onClick={()=>{if(confirm(tr("Otkazati razmjenu?")))send('cancel',{id})}}>{tr("Otkaži razmjenu")}</button>
        </>}
      </div>
    })}
  </details>
}
