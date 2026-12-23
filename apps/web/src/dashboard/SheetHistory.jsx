import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {usePoll} from './usePoll.js'
import {api} from './api.js'

const fields={level:'Razina',xp:'XP',hp:'HP',maxHp:'Maks. HP',tempHp:'Privremeni HP',ac:'AC',speed:'Brzina',initiative:'Inicijativa',life:'Stanje',stats:'Atributi',skills:'Vještine',abilities:'Sposobnosti',spells:'Čarolije',injuries:'Ozljede',conditions:'Stanja',decisions:'Odluke',goals:'Ciljevi'}
function describe(value){
  if(Array.isArray(value))return value.join(', ')||'—'
  if(value&&typeof value==='object')return Object.entries(value).map(([k,v])=>k+' '+v).join(', ')
  return String(value)
}
function Versions({base,row}){
  const {t:tr}=useLanguage()
  const path=base+'/characters/'+encodeURIComponent(row.id)+'/history'
  const [rows,error,retry]=usePoll(()=>api(path),path+row.version,30000)
  const [selected,choose]=useState('')
  if(error)return <button onClick={retry}>{tr("Ponovno učitaj povijest")}</button>
  if(!rows)return <p>{tr("Učitavam povijest…")}</p>
  if(!rows.length)return <p>{tr("Još nema spremljenih verzija.")}</p>
  const record=rows.find(r=>String(r.version)===selected)||rows[0]
  return <div>
    <label>{tr("Spremljena verzija")}<select value={record.version} onChange={e=>choose(e.target.value)}>
      {rows.map(r=><option key={r.version} value={r.version}>#{r.version} · {r.created} UTC</option>)}
    </select></label>
    <p>{tr("Osnovne vrijednosti bez bonusa opreme. Odabir ne mijenja lik.")}</p>
    {Object.entries(fields).map(([k,name])=>{
      const old=record.sheet[k],current=row.sheet[k]
      if(old==null)return null
      return <p key={k}>{tr(name)} · {describe(old)}{current!=null&&describe(old)!==describe(current)&&(" "+tr("→ sada")+" ")+describe(current)}</p>
    })}
  </div>
}
export default function History({base,row}){
  const {t:tr}=useLanguage()
  const [open,toggle]=useState(false)
  return <details onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>{tr("Povijest lika")}</summary>
    {open&&<Versions key={row.version} base={base} row={row}/>}
  </details>
}
