import React,{useState,useRef} from 'react'
import {useLanguage} from '../language.jsx'
import {api} from './api.js'

export default function DocShortcuts({base,userId,row,go}){
  const {lang,t,sheetText}=useLanguage()
  const hr=lang==='hr',dialog=useRef(null)
  const storage=JSON.stringify(['doc-bar',userId,base,row.id])
  const choices=[['Borba',t('Borba')],['dice',t('Kockice')],['Mapa',hr?'Mapa':'Map'],['Inventar',t('Inventar')]]
  for(const type of ['skills','abilities','spells']){
    const entries=type==='skills'?Object.keys(row.sheet.skills||{}):row.sheet[type]||[]
    for(const text of entries)choices.push([type+':'+text,sheetText(text).split(/:| \(/)[0]])
  }
  const actions={
    DOC:['skills:Medicine','spells:Healing Word','spells:Cure Wounds','spells:Bless'],
    HEX:['skills:Arcana','spells:Fire Bolt','spells:Mage Hand','skills:Investigation'],
    RIOT:['skills:Performance','spells:Vicious Mockery','abilities:Bardic Inspiration','skills:Persuasion'],
    'REX-09':['skills:Athletics','abilities:Energetski','abilities:Second Wind','skills:Perception']
  }
  const defaults=['Borba','dice',...actions[row.id],'Inventar','Mapa'].map(k=>choices.find(([id])=>id.startsWith(k))?.[0]||'')
  const [values,set]=useState(()=>{
    try{const saved=JSON.parse(localStorage.getItem(storage));if(Array.isArray(saved)&&saved.length===8)return saved}catch{}
    return defaults
  })
  const [items,setItems]=useState([])
  const [warning,warn]=useState(false)
  const [draft,edit]=useState(values)
  async function configure(){
    edit(values);warn(false);dialog.current.showModal()
    try{
      const data=await api(base+'/inventory')
      const bag=Object.values(data.boxes).find(b=>b.owner===row.id&&b.kind==='personal')
      setItems(Object.keys(bag?.items||{}).map(k=>['item:'+k,data.items[k].name]))
    }catch{warn(true)}
  }
  const all=[...choices,...items]
  const label=id=>all.find(([key])=>key===id)?.[1]||''
  const [names,rename]=useState(()=>{
    try{return JSON.parse(localStorage.getItem(storage+'-names'))||{}}catch{return {}}
  })
  function save(){
    const titles=Object.fromEntries(draft.filter(id=>id.startsWith('item:')).map(id=>[id,label(id)||names[id]]))
    try{localStorage.setItem(storage,JSON.stringify(draft));localStorage.setItem(storage+'-names',JSON.stringify(titles))}
    catch{warn(true);return}
    set(draft);rename(titles);dialog.current.close()
  }
  return <div className="docShortcuts" role="group" aria-label={hr?'Brze radnje':'Quick actions'}>
    {values.map((id,i)=>{
      const title=label(id)||names[id]
      return <button key={i} className="alt" title={title} onClick={()=>title?go(id):configure()}>
        <span>{i+1}</span>{title||'+'}
      </button>
    })}
    <button className="alt" onClick={configure} aria-label={hr?'Uredi prečace':'Edit shortcuts'}>⚙</button>
    <dialog ref={dialog} className="docBarEditor">
      <h3>{hr?'Brze radnje na ovom uređaju':'Quick actions on this device'}</h3>
      {draft.map((id,i)=><label key={i}>{i+1}
        <select value={id} onChange={e=>edit(draft.map((old,j)=>j===i?e.target.value:old))}>
          <option value="">—</option>
          {id&&!label(id)&&<option value={id}>{names[id]||'—'}</option>}
          {all.map(([k,v],j)=><option key={j} value={k}>{v}</option>)}
        </select>
      </label>)}
      {warning&&<p role="alert">{hr?'Provjeri vezu ili lokalnu pohranu.':'Check connection or local storage.'}</p>}
      <button onClick={save}>{t('Spremi')}</button>
      <button className="alt" onClick={()=>dialog.current.close()}>{t('Zatvori')}</button>
    </dialog>
  </div>
}
