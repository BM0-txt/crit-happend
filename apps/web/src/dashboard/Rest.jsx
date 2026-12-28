import {isSaint} from '../../../../packages/shared/docSave.js'
import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'

function Recovery({resources,kind,manual}){
  return Object.entries(resources||{}).map(([name,r])=>{
    const restore=!manual&&(kind==='long'||r.rest==='short')
    return <p key={name}>{name} · {r.left}/{r.max}{restore?' → '+r.max+'/'+r.max:''}</p>
  })
}

export function RestInfo({battle,row}){
  const {t:tr,lang}=useLanguage()
  const {fight,active}=battle
  const unit=fight?.units.find(u=>u.controlled&&u.id===row.id)
  const manual=fight?.restMode==='manual'
  const doc=isSaint(row.id)
  const max=row.effective?.maxHp??row.sheet.maxHp
  return <details>
    <summary>{tr("Odmor")}{doc&&(' · '+(lang==='hr'?'Oporavak i resursi':'Recovery and resources'))}</summary>
    {!active||['active','paused'].includes(fight?.status)?<p>{tr("Odmor je moguć u aktivnoj sesiji izvan borbe.")}</p>:
    ['dead','archived'].includes(row.sheet.life)?<p>{tr("Odmor nije dostupan.")}</p>:manual?<p>{tr("DM ručno određuje oporavak.")}</p>:<>
      <p>{tr("DM potvrđuje odmor. Kratki odmor vraća dogovoreni broj HP-a do maksimuma.")}</p>
      {doc&&<h4>{tr('Kratki odmor')} · HP {row.sheet.hp}/{max}</h4>}
      <Recovery resources={unit?.resources} kind="short"/>
      {doc&&<h4>{tr('Dugi odmor')} · HP {max}/{max}</h4>}
      <p>{tr("Dugi odmor vraća puni HP i uklanja privremeni HP.")}</p>
      <Recovery resources={unit?.resources} kind="long"/>
    </>}
  </details>
}

export function RestControl({p,live,group,save}){
  const {t:tr}=useLanguage()
  const [kind,select]=useState('short')
  const {hp,maxHp,tempHp,life}=p.values
  const manual=group.restMode==='manual'
  const initial=manual?String(hp??''):'0'
  const [amount,change]=useState(initial)
  const locked=live?.status!=='active'||['active','paused'].includes(group.status)||['dead','archived'].includes(life)||hp==null||!maxHp
  const next=manual?Number(amount):kind==='long'?maxHp:Math.min(maxHp,hp+Number(amount))
  const title=kind==='long'?tr("Dugi odmor"):tr("Kratki odmor")
  function submit(e){
    e.preventDefault()
    if(locked)return
    const warn=group.requests.some(r=>r.character===p.id)?(" "+tr("Otvoreni zahtjevi za list postat će zastarjeli.")):''
    if(!confirm(title+' · '+(p.sheet.nickname||p.sheet.name||p.id)+' · HP '+hp+' → '+next+'.'+warn+(" "+tr("Potvrditi?"))))return
    save('/combat','POST',{action:'rest',target:p.id,kind,confirm:true,sessionId:live.id,version:group.version,
      inventoryVersion:group.inventoryVersion,sheetVersion:p.version,actionId:crypto.randomUUID(),
      ...(manual?{hp:next}:kind==='short'?{healing:Number(amount)}:{})})
    change(initial)
  }
  return <details className="restControl">
    <summary>{tr("Odmor")}</summary>
    {locked?<p>{tr("Potrebna je aktivna sesija izvan borbe i živ lik s upisanim HP-om i maksimumom.")}</p>:
    <form onSubmit={submit}>
      <label>{tr("Vrsta odmora")}<select value={kind} onChange={e=>{select(e.target.value);change(initial)}}>
        <option value="short">{tr("Kratki odmor")}</option><option value="long">{tr("Dugi odmor")}</option>
      </select></label>
      {(manual||kind==='short')&&<label>{manual?tr("Konačni HP"):tr("Obnovi HP")}<input type="number" min="0" max={manual?maxHp:1000000} required value={amount} onChange={e=>change(e.target.value)}/></label>}
      <div>
        <p>HP {hp} → {next} / {maxHp}</p>
        <p>{tr("Privremeni HP")} {tempHp||0} → {!manual&&kind==='long'?0:tempHp||0}</p>
        {manual&&<p>{tr("Ručni način ostavlja resurse nepromijenjenima.")}</p>}
        <Recovery resources={p.resources} kind={kind} manual={manual}/>
      </div>
      <button>{tr("Primijeni odmor")}</button>
    </form>}
  </details>
}
