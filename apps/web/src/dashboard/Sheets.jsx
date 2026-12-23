import {useLanguage} from '../language.jsx'
import {RestInfo} from './Rest.jsx'
import Personalize,{tabs,useAppearance} from './Personalize.jsx'
import PickCharacter from './PickCharacter.jsx'
import SheetHistory from './SheetHistory.jsx'
import CharacterDiary from './CharacterDiary.jsx'
import PlayerTurn from './PlayerTurn.jsx'
import Powers from './Powers.jsx'
import Inventory from './Inventory.jsx'
import SheetRoll from './SheetRoll.jsx'
import EditSheet from './EditSheet.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'
import './sheets.css'

const metrics={hp:'HP',maxHp:'Maks. HP',tempHp:'Privremeni HP',ac:'AC',initiative:'Inicijativa',speed:'Brzina',level:'Razina',xp:'XP'}
const groups={conditions:'Stanja',injuries:'Ozljede',proficiencies:'Obučenost',goals:'Ciljevi',decisions:'Odluke'}
export default function Sheets({base,battle,userId}){
  const {t:tr}=useLanguage()
  const [chosen,choose]=useState('')

  const [rows,error,retry]=usePoll(()=>api(base+'/my-sheets'),base)
  const current=rows?.find(r=>r.id===chosen)??rows?.[0]
  return <section className="mySheets" aria-label={tr("Moji likovi")}>
    {error?<button onClick={retry}>{tr("Ponovno učitaj likove")}</button>:!rows?<p>{tr("Učitavam likove…")}</p>:!rows.length?<PickCharacter base={base} refresh={retry}/>:<>
      {rows.length>1&&<label>{tr("Aktivni lik")}
        <select value={current.id} onChange={e=>{choose(e.target.value)}}>
          {rows.map(({id,sheet})=><option key={id} value={id}>{sheet.nickname||sheet.name||id}</option>)}
        </select>
      </label>}
      <Character battle={battle} base={base} refresh={retry} key={current.id} row={current} userId={userId}/>
    </>}
  </section>
}

function Character({battle,row,base,refresh,userId}){
  const {t:tr}=useLanguage()
      const appearance=useAppearance(JSON.stringify(['sheet',userId,base,row.id]))
      const [view,setView]=useState(appearance.prefs.start)
      const {id,sheet,effective}=row
      const s={...sheet,...effective}
      const fight=battle?.fight
      const turn=['active','paused'].includes(fight?.status)
        ?fight.units.find(u=>u.controlled&&u.id===id)?.turn:undefined
      if(turn?.ac!=null&&s.ac!=null)s.ac=turn.ac
      return <section key={id} className="playerCard" style={appearance.style}>
        <small>{tr("Moj lik")}</small>
        <h3>{s.nickname||s.name||id}</h3>
        <p>{[s.species,s.className,s.background].filter(Boolean).join(' · ')}</p>
        <Personalize appearance={appearance} base={base} row={row} refresh={refresh}/>
        <nav aria-label={tr("Dijelovi lista")}>
          {tabs.map(name=><button key={name} aria-pressed={view===name} onClick={()=>setView(name)}>{tr(name)}</button>)}
        </nav>
        {s.hp!=null&&<strong>HP {s.hp}{s.maxHp!=null&&' / '+s.maxHp}</strong>}
        {(s.life==='unconscious'||s.life==='dead')&&
          <p role="status" className="lifeStatus">{tr(s.life==='dead'?'Mrtav':'Bez svijesti')}</p>}
        {turn?.concentrationDC>0&&<p role="alert" className="warn concentrationCheck">
          {tr("Provjera koncentracije")} · DC {turn.concentrationDC}
        </p>}
        <CharacterDiary base={base} id={id} open={view==='Dnevnik'}/>
        {view==='Borba'&&<PlayerTurn battle={battle} base={base} row={row}/>}
        {view==='Inventar'&&<Inventory base={base} row={row} refresh={refresh}/>}
        {view==='Pregled'&&<>
        <dl>{Object.entries(metrics).map(([k,label])=>!['hp','maxHp'].includes(k)&&s[k]!=null&&<div key={k}><dt>{tr(label)}</dt><dd>{s[k]}</dd></div>)}</dl>
        <RestInfo battle={battle} row={row}/>
        <SheetHistory base={base} row={row}/>
        <EditSheet row={row} base={base} refresh={refresh}/>
        <details><summary>{tr("Pomoć za početnike")}</summary><p>{tr("HP su bodovi života. AC je klasa obrane. Inicijativa određuje redoslijed u borbi. Privremeni HP troši se prvi.")}</p></details>
        </>}
        {view==='Sposobnosti'&&<>
        <Powers base={base} row={row} battle={battle}/>
        <SheetRoll row={row} base={base}/>
        {!s.stats&&!Object.keys(s.skills||{}).length&&!s.abilities?.length&&!s.spells?.length&&!s.proficiencies?.length&&<p>{tr("Nema dostupnih sposobnosti.")}</p>}
        </>}
        {view==='Priča'&&<p>{s.description||s.motivation||tr("Još nema opisa.")}</p>}
        {view==='Priča'&&s.secrets?.length>0&&<details><summary>{tr("Tajna lika")}</summary>{s.secrets.map((v,i)=><p key={i}>{v}</p>)}</details>}
        {Object.entries(groups).filter(([k])=>view===(['conditions','injuries'].includes(k)?'Pregled':['goals','decisions'].includes(k)?'Priča':'Sposobnosti')).map(([k,label])=>s[k]?.length>0&&<details key={k}><summary>{tr(label)} ({s[k].length})</summary><ul>{s[k].map((v,i)=><li key={i}>{k==='proficiencies'?tr(v):v}</li>)}</ul></details>)}
      </section>
}
