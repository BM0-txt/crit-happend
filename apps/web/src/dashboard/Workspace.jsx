import PanelIcon from './PanelIcon.jsx'
import {Preview} from './BattleMap.jsx'
import {createPortal} from 'react-dom'
import './live.css'
import {useLanguage} from '../language.jsx'
import Monitor from './Monitor.jsx'
import Transfer from './Transfer.jsx'
import React,{useEffect,useRef,useState} from 'react'
export const PanelNavigation=React.createContext(null)
import {panels,actions,labels,ids,defaults,restore,revise} from './layout.mjs'
const has=Object.hasOwn
function read(key){
  try{return restore(JSON.parse(localStorage.getItem(key)))}catch{return restore(null)}
}
function toggle(xs,id){return xs.includes(id)?xs.filter(v=>v!==id):[...xs,id]}
export default function Workspace({settings,base,covered,storage,quick,openMap,mapPanel,children}){
  const {t,lang}=useLanguage()
  const en=lang==='en'
  const modeKey=storage+':dashboard'
  const [modern,setModern]=useState(()=>{if(location.hash==='#dashboard')return true;try{return localStorage.getItem(modeKey)==='new'}catch{return false}})
  useEffect(()=>{
    function enterDashboard(){if(location.hash==='#dashboard')setModern(true)}
    window.addEventListener('hashchange',enterDashboard)
    return ()=>window.removeEventListener('hashchange',enterDashboard)
  },[])
  const [panel,pick]=useState('script')
  const [turnHost,setTurnHost]=useState(null)
  const rail=panel==='group'?'party':'group'
  const search=useRef(null)
  const [query,filter]=useState('')
  const commandName=id=>id==='settings'?(en?'Settings':'Postavke'):id==='sound'?'Soundboard':t(labels[id])
  const results=[...Object.keys(labels),'sound','settings'].filter(id=>commandName(id).toLowerCase().includes(query.trim().toLowerCase()))
  function toggleMode(){
    if(location.hash==='#dashboard')history.replaceState(null,'',location.pathname+location.search)
    setModern(!modern)
    try{localStorage.setItem(modeKey,modern?'classic':'new')}catch{}
  }
  const [book,set]=useState(()=>read(storage))
  const {active,spaces}=book,space=spaces[active],prefs=space.prefs
  const [focus,focusOn]=useState(null)
  const [tabs,activate]=useState({})
  const groups=prefs.groups||{}
  const opened=prefs.order.filter(id=>!prefs.hidden.includes(id))
  const siblings=id=>groups[id]?opened.filter(k=>groups[k]===groups[id]):[id]
  function group(id,value){
    const next={...groups}
    if(value)next[id]=value
    else delete next[id]
    save({groups:next})
  }
  const drag=useRef(null)
  const [warning,warn]=useState('')
  const nodes=useRef({})
  React.useLayoutEffect(()=>{
    const el=settings?.current
    if(!modern||!el)return
    el.popover='auto'
    el.classList.add('dmTool')
    return ()=>{el.removeAttribute('popover');el.classList.remove('dmTool')}
  },[modern,settings])
  const [sound,setSound]=useState(null)
  React.useLayoutEffect(()=>{
    if(!modern)return
    const el=nodes.current.script?.closest('fieldset')?.querySelector('.soundboard')
    if(!el)return
    el.popover='auto'
    el.classList.add('dmTool')
    setSound(el)
    return ()=>{el.removeAttribute('popover');el.classList.remove('dmTool');setSound(null)}
  },[modern,base])
  useEffect(()=>{
    if(covered)document.querySelector('.dmTool:popover-open')?.hidePopover()
  },[covered])
  const views=Object.fromEntries(React.Children.toArray(children).map(child=>[child.props.panelId||child.props['data-panel-id'],child])||[])
  function persist(next){
    set(next)
    try{localStorage.setItem(storage,JSON.stringify(next));warn('')}
    catch{warn('Postavke vrijede samo do osvježavanja. Preglednik nije dopustio spremanje.')}
  }
  function save(changes){
    persist({...book,spaces:spaces.map((s,i)=>i===active?revise(s,changes):s)})
  }
  function select(index){
    activate({})
    focusOn(null)
    persist({...book,active:index})
  }
  function nameSpace(copy){
    if(copy&&spaces.length>=64)return alert("Najviše 64 prostora po igri.")
    const value=prompt(copy?t('Ime nove kopije rasporeda'):t('Novo ime radnog prostora'),copy?'':space.name)?.trim()
    if(!value)return
    if(value.length>40||spaces.some((s,i)=>(copy||i!==active)&&s.name.toLocaleLowerCase('hr')===value.toLocaleLowerCase('hr'))){
      alert(t('Odaberi jedinstveno ime do 40 znakova.'));return
    }
    if(copy)persist({active:spaces.length,spaces:[...spaces,{name:value,prefs,past:[],future:[]}]})
    else persist({...book,spaces:spaces.map((s,i)=>i===active?{...s,name:value}:s)})
  }
  function launch(id){
    if(modern){
      const tool=id==='settings'?settings.current:id==='sound'?sound:id==='dice'?nodes.current.dice:null
      if(tool){tool.showPopover();tool.scrollTop=0;tool.focus({preventScroll:true});return}
      document.querySelector('.dmTool:popover-open')?.hidePopover()
    }
    if(has(actions,id)){quick.current?.(id);return}
    if(modern)pick(id)
    else {
      if(groups[id])activate({...tabs,[groups[id]]:id})
      if(focus)focusOn(id)
      else if(prefs.hidden.includes(id))save({hidden:toggle(prefs.hidden,id)})
    }
    requestAnimationFrame(()=>{
      const node=nodes.current[id]
      if(id==='map'&&mapPanel.current){
        const map=mapPanel.current
        map.open=true
        if(map.ownerDocument!==document)map.ownerDocument.defaultView?.focus()
        map.querySelector('summary')?.focus({preventScroll:true})
        if(modern&&map.ownerDocument===document)node.scrollTop=0
        else map.scrollIntoView({block:'start'})
        return
      }
      node?.focus({preventScroll:true})
      if(!modern)node?.scrollIntoView({block:'start'})
    })
  }
  React.useImperativeHandle(openMap,()=>()=>launch('map'))
  useEffect(()=>{
    function press(e){
      if(document.querySelector('.dm.curtain'))return
      if(modern&&e.ctrlKey&&e.code==='KeyK'&&!e.repeat&&!document.querySelector('dialog[open]')&&!e.target.closest?.('input,textarea,select,[contenteditable=true]')){
        e.preventDefault();filter('');search.current.showModal();return
      }
      if(!e.altKey||!e.shiftKey||e.ctrlKey||e.metaKey||e.repeat||e.defaultPrevented||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return
      const id=Object.keys(prefs.keys).find(k=>e.code==='Digit'+prefs.keys[k])
      if(id){e.preventDefault();launch(id)}
    }
    window.addEventListener('keydown',press)
    return ()=>window.removeEventListener('keydown',press)
  },[prefs,focus,book,tabs,modern,sound])
  function move(i,d){
    const order=[...prefs.order]
    order.splice(i+d,0,order.splice(i,1)[0])
    save({order})
  }
  function row(id,i){
    const label=t(labels[id]),panel=has(panels,id)
    return <div key={id} className="workRow" onDragOver={e=>{if(panel&&drag.current)e.preventDefault()}} onDrop={e=>{
      if(!panel||!drag.current)return
      e.preventDefault()
      const from=prefs.order.indexOf(drag.current)
      if(from>=0&&from!==i)move(from,i-from)
      drag.current=null
    }}>
      <button className="alt" aria-pressed={prefs.stars.includes(id)} aria-label={t('Omiljeno · ')+label} onClick={()=>save({stars:toggle(prefs.stars,id)})}>{prefs.stars.includes(id)?'★':'☆'}</button>
      <span draggable={panel} onDragStart={e=>{drag.current=id;e.dataTransfer.setData('text/plain',id)}} onDragEnd={()=>{drag.current=null}}>{panel?'⠿ ':''}{label}</span>
      {panel&&<>
        <select aria-label={t('Spoji · ')+label} value={groups[id]||''} onChange={e=>group(id,e.target.value)}>
          <option value="">{t('Samostalno')}</option>
          {['A','B','C'].map(g=><option key={g} value={g}>{t('Kartice')} {g}</option>)}
        </select>
        <button className="alt" aria-label={t('Širina · ')+label} disabled={prefs.column} onClick={()=>save({compact:toggle(prefs.compact,id)})}>{prefs.compact.includes(id)?t('U stupcu'):t('Puna širina')}</button>
        <button className="alt" aria-label={t('Gore · ')+label} disabled={!i} onClick={()=>move(i,-1)}>↑</button>
        <button className="alt" aria-label={t('Dolje · ')+label} disabled={i===ids.length-1} onClick={()=>move(i,1)}>↓</button>
        <button className="alt" aria-label={t('Vidljivost · ')+label} aria-pressed={!prefs.hidden.includes(id)} onClick={()=>save({hidden:toggle(prefs.hidden,id)})}>{prefs.hidden.includes(id)?t('Prikaži'):t('Sakrij')}</button>
      </>}
      <select aria-label={t('Prečac · ')+label} value={prefs.keys[id]||''} onChange={e=>{
        const keys={...prefs.keys}
        if(e.target.value)keys[id]=e.target.value
        else delete keys[id]
        save({keys})
      }}><option value="">{t('Bez prečaca')}</option>{[...'123456789'].map(n=><option key={n} value={n} disabled={prefs.keys[id]!==n&&Object.values(prefs.keys).includes(n)}>Alt + Shift + {n}</option>)}</select>
    </div>
  }
  const scene=views.map?.props.scene
  const header=document.getElementById('dm-layout-controls')
  const controls=<div className='dmMode'>
      {modern&&<strong className="dmLocation">{views.group.props.board.game.details.title} · {scene?.def.title}</strong>}
      <button className="alt" onClick={toggleMode}>{modern?(en?'Classic layout':'Stari raspored'):(en?'New Dashboard':'Novi Dashboard')}</button>
      {modern&&<button onClick={()=>{filter('');search.current.showModal()}}>{en?'Commands':'Naredbe'} · Ctrl + K</button>}
    </div>
  return <>
    {modern&&sound&&createPortal(<button className="dmDismiss alt" onClick={()=>sound.hidePopover()}>{en?'Close':'Zatvori'} ×</button>,sound)}
    {header?createPortal(controls,header):controls}
    {modern&&<dialog className="dmFind" ref={search} aria-label={en?'Commands':'Naredbe'}>
      <input autoFocus placeholder={en?'Find a command':'Pronađi naredbu'} value={query} onChange={e=>filter(e.target.value)}
        onKeyDown={e=>{if(e.key==='Enter'&&results.length){e.preventDefault();search.current.close();launch(results[0])}}}/>
      {results.map(id=><button key={id} className="alt" onClick={()=>{search.current.close();launch(id)}}><PanelIcon id={id}/>{commandName(id)}</button>)}
      {!results.length&&<p>{en?'No matches':'Nema rezultata'}</p>}
      <button onClick={()=>search.current.close()}>{en?'Close':'Zatvori'}</button>
    </dialog>}
    <div hidden={modern}>
    <nav aria-label={t('Omiljene radnje')}>{prefs.stars.map(id=><button key={id} className="alt" onClick={()=>launch(id)}>{t(labels[id])}{prefs.keys[id]&&<small> · Alt ⇧ {prefs.keys[id]}</small>}</button>)}</nav>
    <div className="spaceBar">
      <label>{t('Radni prostor')} <select value={active} onChange={e=>select(Number(e.target.value))}>{spaces.map((s,i)=><option key={i} value={i}>{s.name}</option>)}</select></label>
      <label>{t('Fokus')} <select value={focus||''} onChange={e=>focusOn(e.target.value||null)}>
        <option value="">{t('Cijeli raspored')}</option>
        {prefs.order.map(id=><option key={id} value={id}>{t(panels[id])}</option>)}
      </select></label>
      {focus&&<button onClick={()=>focusOn(null)}>{t('Izađi iz fokusa')}</button>}
      <button className="alt" disabled={!space.past.length} onClick={()=>save('undo')}>{t('Poništi raspored')} ({space.past.length})</button>
      <button className="alt" disabled={!space.future.length} onClick={()=>save('redo')}>{t('Ponovi raspored')} ({space.future.length})</button>
    </div>
    <nav className="panelStrip" aria-label={t('Otvoreni paneli')}>
      {opened.map(id=><button className="alt" key={id} onClick={()=>launch(id)}>{t(panels[id])}</button>)}
    </nav>
    <details className="workSettings">
      <summary>{t('Prilagodi radni prostor')}</summary>
      <p>{t('Promjene se spremaju za ovaj račun i igru u ovom pregledniku. Zvjezdica dodaje prečac na vrh. Skriveni panel možeš otvoriti prečacem.')}</p>
      <nav>
        <button onClick={()=>nameSpace(true)}>{t('Spremi kao novi prostor')}</button>
        <button className="alt" onClick={()=>nameSpace(false)}>{t('Preimenuj prostor')}</button>
        <button className="alt" disabled={spaces.length===1} onClick={()=>{
          if(confirm(t('Ukloniti raspored „{name}” i njegovu povijest? Podaci igre ostaju sačuvani.').replace('{name}',()=>space.name))){
            focusOn(null);persist({active:0,spaces:spaces.filter((_,i)=>i!==active)})
          }
        }}>{t('Ukloni prostor')}</button>
      </nav>
      <p>{t('Povuci naziv panela ili koristi strelice. Svaki prostor pamti 20 promjena. Fokus privremeno prikazuje samo jedan panel.')}</p>
      <label>{t('Veličina panela')} <select value={prefs.scale} onChange={e=>save({scale:Number(e.target.value)})}>{[85,100,115,130].map(n=><option key={n} value={n}>{n}%</option>)}</select></label>
      <label><input type="checkbox" checked={prefs.column} onChange={()=>save({column:!prefs.column})}/> {t('Jedan stupac')}</label>
      <Transfer base={base} book={book} apply={next=>{focusOn(null);persist(next)}}/>
      <h3>{t('Raspored panela')}</h3>
      <p>{t('Dodijeli istu grupu kartica dvama ili više panela. Grupa zauzima mjesto i širinu prvog vidljivog panela.')}</p>
      {prefs.order.map(row)}
      <h3>{t('Brze radnje')}</h3>{Object.keys(actions).map(row)}
      <button className="alt" onClick={()=>{if(confirm(t('Vratiti početni raspored, omiljene radnje i prečace?')))save(defaults)}}>{t('Vrati početne postavke')}</button>
    </details>
    {warning&&<p role="alert">{t(warning)}</p>}
    </div>
    <PanelNavigation.Provider value={launch}><div data-panel={modern?panel:undefined} className={modern?"dmLive":"grid"} style={modern?undefined:{zoom:prefs.scale/100,gridTemplateColumns:prefs.column||focus?'minmax(0,1fr)':undefined}}>
      {modern&&<nav className="dmSections" aria-label="Dashboard">
        {['script','map','combat','group','dice','sound','party','cast','journal','screen','approvals','polls','prep','sessions','settings'].map(id=>
          <button key={id} className="alt" aria-pressed={panel===id} onClick={()=>launch(id)}><PanelIcon id={id}/>{id==='script'?'Dashboard':commandName(id)}</button>)}
      </nav>}
      {prefs.order.map(id=>{
        const members=siblings(id),first=members[0]||id,selected=tabs[groups[id]]
        const diceTool=modern&&id==='dice'
        const visible=modern?(diceTool||id===panel||id===rail):focus?focus===id:opened.includes(id)&&id===(members.includes(selected)?selected:first)
        return <div key={id} data-work={id} popover={diceTool?'auto':undefined} className={diceTool?'dmTool':undefined} ref={el=>{nodes.current[id]=el}} tabIndex={-1} hidden={!visible}
          style={modern?{gridArea:id===rail?"rail":"main"}:{minWidth:0,order:prefs.order.indexOf(first),gridColumn:prefs.compact.includes(first)?'auto':'1/-1'}}>
          {!modern&&!focus&&members.length>1&&<nav className="panelStrip" aria-label={t('Kartice')+' '+groups[id]}>
            {members.map(k=><button key={k} className="alt" aria-pressed={id===k} onClick={()=>launch(k)}>{t(panels[k])}</button>)}
          </nav>}
          {modern&&id==='script'&&visible&&<section className="sceneOverview">
            <div><div><small>{en?'ACTIVE SCENE':'AKTIVNA SCENA'}</small><h2>{scene?.def.title||(en?'No active scene':'Nema aktivne scene')}</h2></div>
              <button className="alt" onClick={()=>launch('map')}>{en?'Open map':'Otvori mapu'} ↗</button></div>
            {scene?.def.mapId&&<div className="sceneMini"><Preview key={scene.def.mapId} base={base} id={scene.def.mapId} dm compact/></div>}
          </section>}
          {diceTool&&<button className="dmDismiss alt" onClick={()=>nodes.current.dice.hidePopover()}>{en?'Close':'Zatvori'} ×</button>}
          {modern&&id===rail&&<>
            <div ref={setTurnHost} className="dmTurnHost"/>
            <section className="dmShortcuts">
              <strong>{t('Brze radnje')}</strong>
              <div>{['note','npc','dice','sound'].map(key=><button key={key} className="alt" title={commandName(key)} aria-label={commandName(key)} onClick={()=>launch(key)}><PanelIcon id={key}/>{commandName(key)}</button>)}</div>
            </section>
          </>}
          <Monitor id={id} covered={covered} visible={visible} scale={prefs.scale}>{modern&&id==='journal'?React.cloneElement(views[id],{activePanel:visible}):modern&&id==='map'?React.cloneElement(views[id],{modern:true}):modern&&id==='party'?React.cloneElement(views[id],{showPlayers:()=>launch('party')}):modern&&id==='script'?React.cloneElement(views[id],{modern:true,reading:visible}):diceTool?React.cloneElement(views[id],{tool:true,turnHost}):modern&&id==='combat'?React.cloneElement(views[id],{turnHost,inspect:()=>launch('combat')}):modern&&id==='group'?React.cloneElement(views[id],{compact:panel!=='group',expand:()=>launch('group')}):views[id]}</Monitor>
        </div>
      })}
    </div></PanelNavigation.Provider>
  </>
}
