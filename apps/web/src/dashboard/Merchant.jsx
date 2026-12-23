import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'

function Offer({price,p,bag,data,send}){
  const {t:tr}=useLanguage()
  const [amount,setAmount]=useState('1')
  const [alt,pay]=useState('')
  const item=data.items[p.item],money=bag.money,c=data.currencies
  const currency=c[p.currency],balance=money[p.currency]||0,owned=bag.items[p.item]||0
  const locked=bag.bound.includes(p.item)||bag.equipped.includes(p.item)
  const quantity=Number(amount),valid=Number.isSafeInteger(quantity)&&quantity>0
  const cost=quantity*p.buy,gain=quantity*p.sell,missing=Math.max(0,cost-balance)
  const debit=k=>missing*currency.rate/c[k].rate
  const alternatives=Object.keys(c).filter(k=>k!==p.currency&&Number.isSafeInteger(debit(k))&&debit(k)<=(money[k]||0))
  const converted=missing>0&&alternatives.includes(alt)
  const buy=valid&&quantity<=p.stock&&(!missing||converted)
  const sell=valid&&quantity<=owned&&!locked
  function trade(action){
    const buying=action==='buy',total=buying?cost:gain
    const extra=buying&&converted?{payWith:alt,exchangeCost:debit(alt)}:{}
    const payment=extra.payWith?("\n"+tr("Plaćanje:")+" ")+balance+' '+currency.name+' + '+extra.exchangeCost+' '+c[alt].name:''
    if(confirm((buying?(tr("Kupiti")+" "):(tr("Prodati")+" "))+quantity+' × '+item.name+' za '+total+' '+currency.name+'?'+payment))
      send(action,{price,quantity,total,...extra})
  }
  return <details>
    <summary>{item.name} · {p.buy} {currency.name}</summary>
    {item.description&&<p>{item.description}</p>}
    <p>{tr("Na zalihi:")} {p.stock} {tr("· Kod tebe:")} {owned}</p>
    <p>{tr("Kupnja")} {p.buy} {tr("· Prodaja")} {p.sell} {currency.name} {tr("po komadu")}</p>
    <label>{tr("Broj komada")}<input type="number" min="1" value={amount} onChange={e=>{setAmount(e.target.value);pay('')}}/></label>
    {valid&&<>
      <p>{tr("Saldo:")} {balance} {currency.name}</p>
      {quantity>p.stock?<p>{tr("Nema dovoljno zaliha.")}</p>:missing>0&&<div>
        {tr("Nedostaje")} {missing} {currency.name}.
        {alternatives.length>0&&<label>{tr("Doplata")}<select value={converted?alt:''} onChange={e=>pay(e.target.value)}>
          <option value="">{tr("Odaberi valutu")}</option>
          {alternatives.map(k=><option key={k} value={k}>{debit(k)} {c[k].name}</option>)}
        </select></label>}
      </div>}
      {buy&&<p>{tr("Nakon kupnje:")} {Math.max(0,balance-cost)} {currency.name}{converted&&', '+(money[alt]-debit(alt))+' '+c[alt].name}</p>}
      <button disabled={!buy} onClick={()=>trade('buy')}>{tr("Kupi za")} {cost} {currency.name}</button>
      {locked&&<p>{tr("Prije prodaje skini predmet i prekini vezu s njim.")}</p>}
      {sell&&<p>{tr("Nakon prodaje:")} {balance+gain} {currency.name}</p>}
      <button className="alt" disabled={!sell} onClick={()=>trade('sell')}>{tr("Prodaj za")} {gain} {currency.name}</button>
    </>}
  </details>
}

export default function Merchant({bag,data,send}){
  const {t:tr}=useLanguage()
  const [selected,choose]=useState('')
  const [query,search]=useState('')
  const prices=Object.entries(data.prices)
  const shops=new Map(prices.map(([,p])=>[p.shop,p.shopName||p.shop]))
  const shop=shops.has(selected)?selected:shops.keys().next().value
  const offers=prices.filter(([,p])=>p.shop===shop&&data.items[p.item].name.toLowerCase().includes(query.trim().toLowerCase()))
  return <details className="merchant">
    <summary>{tr("Trgovina (")}{shops.size})</summary>
    {!shops.size?<p>{tr("Nema dostupnih ponuda.")}</p>:<>
      <label>{tr("Trgovac")}<select value={shop} onChange={e=>{choose(e.target.value);search('')}}>
        {[...shops].map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>{tr("Pretraži ponude")}<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
      {!offers.length&&<p>{tr("Nema rezultata.")}</p>}
      {offers.map(([price,p])=><Offer key={price} {...{price,p,bag,data,send}}/>)}
    </>}
  </details>
}
