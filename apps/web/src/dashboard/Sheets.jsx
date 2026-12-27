import {isSaint} from '../../../../packages/shared/docSave.js'
import DocShortcuts from './DocShortcuts.jsx'
import {Portrait,Vitals,DocStory} from './DocPanels.jsx'
import PanelIcon from './PanelIcon.jsx'
import './doc-layout.css'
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
export default function Sheets({base,battle,userId,dice,playerMap,setDocMode}){
  const {t:tr}=useLanguage()
  const [chosen,choose]=useState('')

  const [rows,error,retry]=usePoll(()=>api(base+'/my-sheets'),base)
  const current=rows?.find(r=>r.id===chosen)??rows?.[0]
  React.useLayoutEffect(()=>{
    setDocMode?.(isSaint(current?.id))
    return ()=>setDocMode?.(false)
  },[current?.id,setDocMode])
  return <section className="mySheets" aria-label={tr("Moji likovi")}>
    {error?<button onClick={retry}>{tr("Ponovno učitaj likove")}</button>:!rows?<p>{tr("Učitavam likove…")}</p>:!rows.length?<PickCharacter base={base} refresh={retry}/>:<>
      {rows.length>1&&<label>{tr("Aktivni lik")}
        <select value={current.id} onChange={e=>{choose(e.target.value)}}>
          {rows.map(({id,sheet})=><option key={id} value={id}>{sheet.nickname||sheet.name||id}</option>)}
        </select>
      </label>}
      <Character dice={dice} playerMap={playerMap} battle={battle} base={base} refresh={retry} key={current.id} row={current} userId={userId}/>
    </>}
  </section>
}

function Character({battle,row,base,refresh,userId,dice,playerMap}){
  const {t:tr,lang}=useLanguage()
      const appearance=useAppearance(JSON.stringify(['sheet',userId,base,row.id]))
      const [view,setView]=useState(row.id==='DOC'&&location.hash==='#doc-combat'?'Borba':appearance.prefs.start)
      const {id,sheet,effective}=row
      const s={...sheet,...effective}
      const fight=battle?.fight
      const turn=['active','paused'].includes(fight?.status)
        ?fight.units.find(u=>u.controlled&&u.id===id)?.turn:undefined
      if(turn?.ac!=null&&s.ac!=null)s.ac=turn.ac
      const doc=isSaint(id)
      const cardRef=React.useRef(null)
      const [jump,setJump]=useState(null)
      function go(id){
        if(id==='dice'){
          const panel=cardRef.current.closest('article').querySelector('.dicePanel')
          if(!panel)return
          const toggle=panel.querySelector('nav button')
          if(toggle?.getAttribute('aria-expanded')==='false')toggle.click()
          panel.scrollIntoView({block:'nearest'})
          return
        }
        const type=id.split(':')[0]
        if(!id.includes(':'))return changeTab(id)
        changeTab(type==='skills'?'Pregled':type==='item'?'Inventar':'Sposobnosti')
        setJump({type,value:id.slice(type.length+1)})
      }
      function changeTab(name){
        setJump(null)
        setView(name)
        if(!doc)return
        const card=cardRef.current
        if(card.getBoundingClientRect().top<0){
          requestAnimationFrame(()=>{
            if(!card.isConnected)return
            if(window.matchMedia('(min-width:960px)').matches)card.scrollIntoView({block:'start',behavior:'instant'})
            else window.scrollBy({top:card.querySelector('.sheetBody').getBoundingClientRect().top-card.querySelector('.docMenu').offsetHeight-6,behavior:'instant'})
          })
        }
      }
      const icons=['script','dice','combat','prep','journal','flag','map']
      return <section ref={cardRef} key={id} className={doc?'playerCard docSheet':'playerCard'} style={doc?{...appearance.style,'--health':s.hp<=0?'#8895a4':s.hp<=s.maxHp/4?'#fe6363':s.hp<=s.maxHp/2?'#ffbf57':'#44dbbb'}:appearance.style}>
        <div className="sheetIdentity" style={doc?undefined:{display:"contents"}}>
        {doc?<Portrait {...{s,row,base,refresh}}/>:<small>{tr('Moj lik')}</small>}
        <h3>{s.nickname||s.name||id}</h3>
        <p>{[s.species,s.className,s.background].filter(Boolean).join(' · ')}</p>
        <Personalize appearance={appearance} base={base} row={row} refresh={refresh}/>
        </div>
        <nav className={doc?"docMenu":undefined} aria-label={tr("Dijelovi lista")}>
          {(doc?[...tabs,'Mapa']:tabs).map((name,i)=><button key={name} aria-pressed={view===name} onClick={()=>changeTab(name)}>{doc&&<PanelIcon id={icons[i]}/>}{name==="Mapa"&&lang==="en"?"Map":tr(name)}</button>)}
        </nav>
        {doc&&<Vitals {...{s,turn,battle,dice,id}}><SheetRoll overview rail row={row} base={base}/></Vitals>}
        <div className="sheetBody" style={doc?undefined:{display:"contents"}}>
        {doc&&<h2 className="docHeading">{view==="Mapa"&&lang==="en"?"Map":tr(view)}</h2>}
        {!doc&&s.hp!=null&&<strong>HP {s.hp}{s.maxHp!=null&&' / '+s.maxHp}</strong>}
        {(s.life==='unconscious'||s.life==='dead')&&
          <p role="status" className="lifeStatus">{tr(s.life==='dead'?'Mrtav':'Bez svijesti')}</p>}
        {turn?.concentrationDC>0&&<p role="alert" className="warn concentrationCheck">
          {tr("Provjera koncentracije")} · DC {turn.concentrationDC}
        </p>}
        <CharacterDiary base={base} id={id} open={view==='Dnevnik'}/>
        {doc&&view==='Mapa'&&<div className="docMap">{playerMap||<p>{tr('Karta trenutacno nije dostupna.')}</p>}</div>}
        {view==='Borba'&&<PlayerTurn battle={battle} base={base} row={row}/>}
        {view==='Inventar'&&<Inventory jump={jump} base={base} row={row} refresh={refresh}/>}
        {view==='Pregled'&&<>
        {doc?<SheetRoll jump={jump} overview row={row} base={base}/>:<dl>{Object.entries(metrics).map(([k,label])=>!['hp','maxHp'].includes(k)&&s[k]!=null&&<div key={k}><dt>{tr(label)}</dt><dd>{s[k]}</dd></div>)}</dl>}
        <RestInfo battle={battle} row={row}/>
        <SheetHistory base={base} row={row}/>
        <EditSheet row={row} base={base} refresh={refresh}/>
        <details><summary>{tr("Pomoć za početnike")}</summary><p>{tr("HP su bodovi života. AC je klasa obrane. Inicijativa određuje redoslijed u borbi. Privremeni HP troši se prvi.")}</p></details>
        </>}
        {view==='Sposobnosti'&&<>
        <Powers jump={jump} base={base} row={row} battle={battle}/>
        {!doc&&<SheetRoll row={row} base={base}/> }
        {!s.stats&&!Object.keys(s.skills||{}).length&&!s.abilities?.length&&!s.spells?.length&&!s.proficiencies?.length&&<p>{tr("Nema dostupnih sposobnosti.")}</p>}
        </>}
        {view===tabs[5]&&(doc?<DocStory id={id} s={s}/>:<p>{s.description||s.motivation||tr('Još nema opisa.')}</p>)}
        {view==='Priča'&&s.secrets?.length>0&&<details className={doc?'docSecret':undefined}><summary>{tr("Tajna lika")}</summary>{s.secrets.map((v,i)=><p key={i}>{v}</p>)}</details>}
        {Object.entries(groups).filter(([k])=>view===(['conditions','injuries'].includes(k)?'Pregled':['goals','decisions'].includes(k)?'Priča':'Sposobnosti')).map(([k,label])=>s[k]?.length>0&&<details key={k}><summary>{tr(label)} ({s[k].length})</summary><ul>{s[k].map((v,i)=><li key={i}>{k==='proficiencies'?tr(v):v}</li>)}</ul></details>)}
        {doc&&<DocShortcuts key={base+userId} {...{base,userId,row,go}}/>}
        </div>
      </section>
}
