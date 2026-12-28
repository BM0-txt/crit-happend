import {isSaint} from '../../../../packages/shared/docSave.js'
import DocEquipment from './DocEquipment.jsx'
import {useLanguage} from '../language.jsx'
import {searchKey} from './inventorySearch.js'
import {GearIcon} from './GearIcon.jsx'
import {Shared} from './Loot.jsx'
import Trade from './Trade.jsx'
import Merchant from './Merchant.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'

function Wallet({box,currencies,send}){
  const {t:tr}=useLanguage()
  const keys=Object.keys(currencies)
  const [a,from]=useState(keys[0]),[b,to]=useState(keys[1]),[n,amount]=useState('1')
  const cost=Number(n),gain=cost*currencies[a]?.rate/currencies[b]?.rate
  const valid=a!==b&&Number.isSafeInteger(cost)&&cost>0&&cost<=(box.money[a]||0)&&Number.isSafeInteger(gain)
  const options=keys.map(k=><option key={k} value={k}>{currencies[k].name}</option>)
  return <>
    <dl>{keys.map(k=><div key={k}><dt>{currencies[k].name}</dt><dd>{box.money[k]||0}</dd></div>)}</dl>
    {keys.length>1&&<details><summary>{tr("Zamjena valuta")}</summary>
      <label>{tr("Iz valute")}<select value={a} onChange={e=>from(e.target.value)}>{options}</select></label>
      <label>{tr("U valutu")}<select value={b} onChange={e=>to(e.target.value)}>{options}</select></label>
      <label>{tr("Iznos")}<input type="number" min="1" value={n} onChange={e=>amount(e.target.value)}/></label>
      {valid?<p>{cost} {currencies[a].name} → {gain} {currencies[b].name}<br/>{tr("Novi saldo:")} {box.money[a]-cost} {currencies[a].name}, {(box.money[b]||0)+gain} {currencies[b].name}</p>:<p>{tr("Odaberi različite valute i raspoloživ iznos koji daje cijeli broj jedinica.")}</p>}
      <button disabled={!valid} onClick={()=>send('exchange',{from:a,to:b,amount:cost})}>{tr("Potvrdi zamjenu")}</button>
    </details>}
  </>
}

export default function Inventory({base,row,refresh,inspector=false,jump}){
  const {t:tr}=useLanguage()
  const path=base+'/inventory'
  const [data,error,reload]=usePoll(()=>api(path),path)
  const [selected,choose]=useState('')
  const [query,search]=useState('')
  const [filter,setFilter]=useState('all')
  const [grid,toggle]=useState(false)
  const [busy,lock]=useState(false)
  const [message,notify]=useState('')
  const jumpTarget=React.useRef(null)
  React.useEffect(()=>{
    if(!jump||!data)return
    choose('');search('');setFilter('all')
    requestAnimationFrame(()=>{
      if(!jumpTarget.current)return notify('Nema predmeta za prikaz.')
      jumpTarget.current.open=true
      jumpTarget.current.scrollIntoView({block:'center'})
    })
  },[jump,!!data])
  if(!data)return error?<button onClick={reload}>{tr("Ponovno učitaj inventar")}</button>:<p>{tr("Učitavam inventar…")}</p>
  const {boxes,items,currencies}=data
  const keys=Object.keys(boxes).filter(k=>{
    let root=boxes[k]
    while(root?.parent)root=boxes[root.parent]
    return root?.owner===row.id
  })
  if(!keys.length)return <p>{tr("Za ovaj lik nema dostupnog inventara.")}</p>
  const box=keys.includes(selected)?selected:keys.find(k=>boxes[k].kind==='personal')||keys[0]
  const bag=boxes[box]
  const destinations=keys.filter(k=>k!==box&&boxes[k].kind!=='bank')
  async function send(action,fields){
    lock(true);notify('')
    try{
      const actionId=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
      const response=await api(path,'POST',{action,actionId,version:data.version,box,...fields})
      notify(response.result?.settled?"Razmjena je dovršena.":"Promjena je spremljena.")
      refresh()
      return true
    }catch(e){
      notify(e===409&&['request','vote'].includes(action)?"Plijen se promijenio. Provjeri popis i ponovi zahtjev ili glasanje.":e===409?"Provjeri novo stanje, ograničenja opreme i saldo.":e===403?"Nemaš ovlasti za ovu radnju.":"Provjeri inventar prije ponavljanja.")
    }finally{reload();lock(false)}
  }
  const term=searchKey(query)
  const visible=Object.keys(bag.items).filter(k=>
    (filter==='all'||bag[filter].includes(k))&&searchKey([items[k].name,items[k].category].join(' ')).includes(term))
  if(inspector)return <DocEquipment {...{row,items,bag,visible,send,busy,message}}/>
  const doc=isSaint(row.id)
  const tools=row.sheet.life==='dead'?<p>{tr('Inventar je dostupan samo za pregled.')}</p>:<>
    {bag.kind==='personal'&&<Shared key={'shared:'+box} box={box} data={data} send={send}/>}
    {bag.kind==='personal'&&<Trade key={'trade:'+box} box={box} data={data} send={send}/>}
    {bag.kind==='personal'&&<Merchant key={'merchant:'+box} bag={bag} data={data} send={send}/>}
    <Wallet key={'wallet:'+box+JSON.stringify(Object.keys(currencies))} box={bag} currencies={currencies} send={send}/>
    </>
  const filters=<>
<label>{tr("Traži predmet ili kategoriju")}<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
    <label>{tr("Prikaži")}<select value={filter} onChange={e=>setFilter(e.target.value)}>
      <option value="all">{tr("Sve")}</option><option value="equipped">{tr("Opremljeno")}</option><option value="favorites">{tr("Omiljeno")}</option>
    </select></label>
    <button className="alt" onClick={()=>toggle(!grid)}>{grid?tr("Popis"):tr("Mreža")}</button>
  </>
  return <fieldset className="pack" disabled={busy}>
    <label>{tr("Spremnik")}<select value={box} onChange={e=>{choose(e.target.value);search('');setFilter('all');notify('')}}>
      {keys.map(k=><option key={k} value={k}>{boxes[k].name}</option>)}
    </select></label>
    <p>{bag.grams} g {bag.mode!=='off'&&'/ '+bag.capacity+' g'} {bag.overloaded&&(" "+tr("· Preopterećenje"))}</p>
    <p role="status">{tr(message)}</p>
    {!doc&&tools}
    {doc?<div className="bagFilters">{filters}</div>:filters}
    {!visible.length&&<p>{tr("Nema predmeta za prikaz.")}</p>}
    <div className={grid?'packGrid':'packList'} key={'items:'+box}>
      {visible.map(k=>{
        const item=items[k],on=bag.equipped.includes(k),bound=bag.bound.includes(k),fav=bag.favorites.includes(k)
        return <details key={k} ref={jump?.value===k?jumpTarget:null}>
          <summary><GearIcon name={item.name}/><span>{fav?'★ ':''}<span className="gearName">{item.name}</span>{grid?<span className="gearCount">{bag.items[k]}x</span>:<> × {bag.items[k]}</>} {on&&(" "+tr("· Opremljeno"))}</span></summary>
          <p>{item.weight} g · {item.identified?item.category||tr("Predmet"):tr("Neidentificirano")}</p>
          {item.description&&<p>{item.description}</p>}
          {item.charges!=null&&<p>{tr("Preostale uporabe:")} {item.charges}</p>}
          {item.durability!=null&&<p>{tr("Trajnost:")} {item.durability}</p>}
          {item.requiredLevel>0&&<p>{tr("Potrebna razina:")} {item.requiredLevel}</p>}
          {Object.entries(item.bonus||{}).map(([stat,n])=>{
            const current=row.effective[stat]??row.sheet[stat]
            return <p key={stat}>{({ac:'AC',maxHp:tr("Maks. HP"),speed:tr("Brzina"),initiative:tr("Inicijativa")})[stat]} {n>=0?'+':''}{n}
              {current!=null&&bag.kind==='personal'&&<> · {current} → {Math.max(0,current+(on?-n:n))}</>}</p>
          })}
          {row.sheet.life!=='dead'&&<>
          <button className="alt" onClick={()=>send('favorite',{item:k,on:!fav})}>{fav?tr("Ukloni iz omiljenih"):tr("Dodaj u omiljene")}</button>
          {bag.kind==='personal'&&<>
            {item.attune&&<button disabled={on} onClick={()=>send('bind',{item:k,on:!bound})}>{bound?tr("Prekini vezu"):tr("Poveži")}</button>}
            <button disabled={!on&&(item.attune&&!bound||item.durability===0)} onClick={()=>send('equip',{item:k,on:!on})}>{on?tr("Skini"):tr("Opremi")}</button>
          </>}
          {!on&&!bound&&destinations.length>0&&<form onSubmit={e=>{
            e.preventDefault()
            const f=new FormData(e.currentTarget)
            send('move',{from:box,to:f.get('destination'),items:{[k]:Number(f.get('quantity'))}})
          }}>
            <label>{tr("Odredište")}<select name="destination">{destinations.map(d=><option key={d} value={d}>{boxes[d].name}</option>)}</select></label>
            <label>{tr("Količina")}<input name="quantity" type="number" min="1" max={bag.items[k]} defaultValue="1" required/></label>
            <button>{tr("Premjesti")}</button>
          </form>}
          {item.identified&&<button className="alt" disabled={on||bound||item.charges===0} onClick={()=>{
            if(confirm(item.name+' · '+(item.charges!=null?tr("Potrošiti jednu uporabu?"):tr("Ukloniti jedan primjerak iz inventara?"))))send('consume',{item:k})
          }}>{tr("Potroši")}</button>}
          </>}
        </details>
      })}
    </div>
    {doc&&tools}
  </fieldset>
}
