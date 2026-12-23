import {GearIcon} from './GearIcon.jsx'
import './distribute.css'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'
import {useLanguage} from '../language.jsx'

export default function Distribute({base,owner,name,refresh}){
  const {t}=useLanguage()
  const path=base+'/inventory'
  const [data,error,reload]=usePoll(()=>api(path),path)
  const [busy,lock]=useState(false)
  const [message,setMessage]=useState('')
  if(!data)return error?<button onClick={reload}>{t('Ponovno učitaj inventar')}</button>:null
  const bags=Object.entries(data.boxes)
  const recipients=bags.filter(([,b])=>b.kind==='personal'&&b.owner&&!b.deadOwner&&b.owner!==owner)
  const sources=bags.filter(([,b])=>{
    while(b?.parent)b=data.boxes[b.parent]
    return b?.kind==='personal'&&b.owner===owner
  })
  async function give(event,from,item,locked){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    const to=form.get('to'),count=Number(form.get('count'))
    const summary=name(owner)+' → '+name(data.boxes[to].owner)+' · '+data.items[item].name+' × '+count
    if(busy||!confirm(summary+(locked?'\n'+t('Predmet će se skinuti i odvezati.'):'')+'\n'+t('Potvrdi prijenos')))return
    lock(true)
    try{
      await api(path,'POST',{action:'distribute',actionId:crypto.randomUUID(),version:data.version,from,owner,item,count,to})
      setMessage(summary)
      window.dispatchEvent(new Event('game-refresh'))
      await refresh()
    }catch{setMessage(t('Provjeri inventar prije ponovnog pokušaja.'))}
    finally{lock(false);reload()}
  }
  return <details className="distribute">
    <summary>{t('Raspodijeli predmete')}</summary>
    <p role="status">{message}</p>
    {!recipients.length?<p>{t('Nema dostupnih primatelja.')}</p>:
      !sources.some(([,b])=>Object.keys(b.items).length)?<p>{t('Nema predmeta za prikaz.')}</p>:
      <div className="lootGrid">{sources.map(([from,b])=>Object.entries(b.items).map(([item,n])=>
        <form key={JSON.stringify([from,item,n])} onSubmit={e=>give(e,from,item,b.equipped.includes(item)||b.bound.includes(item))}>
          <strong><GearIcon name={data.items[item].name}/>{data.items[item].name}<span>{n}x</span></strong>
          <label>{t('Količina')}<input type="number" name="count" required min="1" max={n} defaultValue="1"/></label>
          <label>{t('Primatelj')}<select name="to" required defaultValue="">
            <option value="" disabled>{t('Odaberi lik')}</option>
            {recipients.map(([key,bag])=><option key={key} value={key}>{name(bag.owner)}</option>)}
          </select></label>
          <button disabled={busy}>{t('Potvrdi prijenos')}</button>
        </form>))}</div>}
  </details>
}
