import React,{useState} from 'react'
import {GearIcon} from './GearIcon.jsx'
import {searchKey} from './inventorySearch.js'
import {useLanguage} from '../language.jsx'
import {portraits} from './saintArt.js'

const slots=[
 ['Glava','Head',/kacig|helmet|helm\b|slusalic|kapulj/],
 ['Oklop','Armor',/oklop|armor|armour|jakna|chain mail/],
 ['Rukavice','Gloves',/rukavic|glove|gauntlet/],
 ['Obuća','Boots',/cizm|obuc|boot|shoes/],
 ['Prsten','Ring',/prsten|\bring\b/],
 ['Oružje','Weapon',/buzdovan|mac\b|sjekir|bodez|dagger|sword|mace|axe|weapon|oruzje/],
 ['Štit','Shield',/stit|shield/],
 ['Dalekometno','Ranged',/samostrel|luk\b|bow|ranged|dalekomet/],
 ['Oprema','Gear',/ruksak|backpack|radio|komunikator|kaseta/],
 ['Fokus','Focus',/ogrlic|amulet|necklace|privjes|gitara|knjiga/]
]
function slot(item){
  for(const field of [item.name,item.category||'']){
    const key=searchKey(field)
    const index=[7,6,8,0,2,3,4,9,1,5].find(i=>slots[i][2].test(key))
    if(index!=null)return index
  }
  return -1
}
function color(item){
  if(item.durability===0)return '#ff7272'
  return ({common:'#b6c4ce',obicno:'#b6c4ce',uncommon:'#62dc92',neuobicajeno:'#62dc92',rare:'#73afff',rijetko:'#73afff','very rare':'#ce94ff','vrlo rijetko':'#ce94ff',legendary:'#fac66b',legendarno:'#fac66b'})[searchKey(item.rarity||'')]||'#afc1ce'
}
export default function DocEquipment({row,items,bag,visible,send,busy,message}){
  const {lang,t}=useLanguage(),hr=lang==='hr'
  const [filter,filterBy]=useState(null),[selected,select]=useState('')
  const keys=visible.filter(k=>filter===null||slot(items[k])===filter)
  const id=keys.includes(selected)?selected:keys[0],item=items[id]
  const on=bag.equipped.includes(id)
  const s={...row.sheet,...row.effective}
  function side(start){
    return <div className="gearSide">{slots.slice(start,start+5).map(([name,en],i)=>{
      const index=start+i
      const label=row.id==='DOC'&&index===8?(hr?'Ruksak':'Pack'):row.id==='DOC'&&index===9?'Amulet':hr?name:en
      const worn=bag.equipped.filter(k=>slot(items[k])===index)
      const current=items[worn[0]]
      return <button key={name} type="button" className="gearSlot" data-filled={!!current}
        aria-pressed={filter===index} title={worn.map(k=>items[k].name).join(', ')||label}
        onClick={()=>{filterBy(filter===index?null:index);select(worn[0]||'')}}>
        <GearIcon name={current?.name||name}/>
        <span>{label}{current&&<b>{current.name}{worn.length>1&&' +'+(worn.length-1)}</b>}</span>
      </button>
    })}</div>
  }
  const stats={ac:'AC',speed:t('Brzina'),initiative:t('Inicijativa'),maxHp:t('Maks. HP')}
  const reason=item&&!on&&(item.durability===0?t('Trajnost:')+' 0':item.requiredLevel>(s.level||0)?t('Potrebna razina:')+' '+item.requiredLevel:item.attune&&!bag.bound.includes(id)?(hr?'Prvo poveži predmet u inventaru.':'Bind in inventory first.'):null)
  const grams=bag.equipped.reduce((sum,k)=>sum+items[k].weight,0)
  return <div className="docLoadout">
    <div className="gearStage">{side(0)}
      <div className="gearArt"><img src={portraits[row.id]} alt={row.id} title={hr?'Ilustracija početne opreme':'Starting gear illustration'}/>
        <div>HP {s.hp}/{s.maxHp} · AC {s.ac} · {s.speed} ft</div></div>
      {side(5)}
    </div>
    <div className="gearBar"><b>{t('Opremljeno')} · {bag.equipped.length}/{visible.length}</b>
      <button className="alt" aria-pressed={filter===null} onClick={()=>filterBy(null)}>{t('Sve')}</button></div>
    <div className="gearStrip">{keys.map(k=><button key={k} style={{'--tone':color(items[k])}}
      aria-pressed={id===k} onClick={()=>select(k)}><GearIcon name={items[k].name}/>{items[k].name}{bag.equipped.includes(k)&&' ✓'}</button>)}</div>
    {!item?<p>{t('Nema predmeta za prikaz.')}</p>:<div className="gearCompare">
      <div><strong>{item.name}</strong> · {item.weight} g {item.rarity&&' · '+item.rarity}
        <details><summary>{hr?'Detalji':'Details'}</summary>
          {item.identified?item.category||t('Predmet'):t('Neidentificirano')} {item.description}
          {item.charges!=null&&<div>{t('Preostale uporabe:')} {item.charges}</div>}
          {item.durability!=null&&<div>{t('Trajnost:')} {item.durability}</div>}
          {item.requiredLevel>0&&<div>{t('Potrebna razina:')} {item.requiredLevel}</div>}
        </details>
        {reason&&<p>{reason}</p>}
      </div>
      <table><thead><tr><th></th><th>{hr?'Sada':'Now'}</th><th>{hr?'Poslije':'After'}</th></tr></thead>
        <tbody>{Object.entries({...stats,grams:hr?'Oprema (g)':'Gear (g)'}).map(([key,label])=>{
          const before=key==='grams'?grams:s[key]
          const bonus=key==='grams'?item.weight:item.identified&&item.durability!==0?item.bonus?.[key]||0:0
          if(before==null||(!bonus&&!['ac','speed','grams'].includes(key)))return null
          const after=Math.max(0,before+(on?-bonus:bonus))
          return <tr key={key}><th>{label}</th><td>{before}</td><td style={{color:after===before||key==='grams'?'inherit':after>before?'#68ebad':'#ff8686'}}>{after}</td></tr>
        })}</tbody></table>
      {bag.kind==='personal'&&s.life!=='dead'&&<button className="gearEquip" disabled={busy||!!reason} onClick={()=>send('equip',{item:id,on:!on})}>{t(on?'Skini':'Opremi')}</button>}
    </div>}
    {message&&<div role="status">{t(message)}</div>}
  </div>
}
