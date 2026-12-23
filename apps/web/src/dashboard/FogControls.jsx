import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'

export function rectangle(a,b){
  if(!a||!b)return null
  const width=Math.abs(a.x-b.x)+1,height=Math.abs(a.y-b.y)+1
  return {x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width,height}
}

export function FogOverlay({editor,viewer,box}){
  const cells={...editor.cells,...editor.personal[viewer]}
  return <g pointerEvents="none">
    {editor.fog&&Object.entries(cells).map(([key,state])=>{
      const [x,y]=key.split(',')
      const value=editor.cells[key]==='dm'?'dm':state
      if(value==='unexplored')return null
      return <rect key={key} x={x} y={y} width="1" height="1" fillOpacity=".45"
        fill={value==='visible'?'#23dfb4':value==='explored'?'#669aff':'#ff537d'}/>
    })}
    {box&&<rect {...box} fill="#ffce4655" stroke="#ffce46" strokeWidth=".08"/>}
  </g>
}

export function FogControls({base,map,refresh,plan,begin,box}){
  const {t:tr}=useLanguage()
  const [party]=usePoll(()=>api(base+'/presence','POST'),base,30000)
  const [message,say]=useState('')
  const [busy,lock]=useState(false)
  const [savedVersion,expectVersion]=useState(0)
  const m=map.editor
  const count=box?box.width*box.height:0
  const stale=plan&&plan.version!==map.version
  const open=()=>begin({fog:true,version:map.version,viewer:'all',state:'visible'})
  async function save(data){
    if(busy||stale)return
    if((data.enabled===false||data.action==='fogUndo'||data.action==='fogRedo')&&
      !confirm(tr("Ovo može otkriti sadržaj karte svim igračima. Nastaviti?")))return
    lock(true)
    try{
      const saved=await api(base+'/maps/'+encodeURIComponent(map.id),'POST',{
        action:'fog',version:map.version,actionId:crypto.getRandomValues(new Uint32Array(4)).join('-'),...data
      })
      expectVersion(saved.version)
      say("Magla spremljena.")
      window.dispatchEvent(new Event('game-refresh'))
    }catch(error){
      say(error===409?"Karta se promijenila ili je sloj zaključan. Ponovi odabir.":"Provjeri stanje magle prije ponovnog pokušaja.")
      refresh()
    }finally{begin(null);lock(false)}
  }
  function apply(){
    const points=Array.from({length:count},(_,i)=>({x:box.x+i%box.width,y:box.y+Math.floor(i/box.width)}))
    save({points,state:plan.state,viewer:plan.viewer})
  }
  return <fieldset disabled={busy||map.version<savedVersion} style={{minWidth:0}}>
    <legend>{tr("Magla ·")} {m.fog?tr("uključena"):tr("isključena")}</legend>
    {message&&<p role="status">{tr(message)}</p>}
    {plan?<><div style={{minHeight:'2em'}}>
      {stale?<p role="alert">{tr("Karta se promijenila. Ponovi odabir.")}</p>:<>
        <label>{tr("Vidljivost za")}<select value={plan.viewer} onChange={e=>begin({...plan,viewer:e.target.value,state:'visible'})}>
          <option value="all">{tr("Grupu")}</option>
          {party?.members?.filter(p=>p.role!=='dm').map(p=><option key={p.identity_id} value={p.identity_id}>{p.display_name||p.username||p.identity_id}</option>)}
        </select></label>
        <label>{tr("Stanje polja")}<select value={plan.state} onChange={e=>begin({...plan,state:e.target.value})}>
          <option value="visible">{tr("Vidljivo")}</option><option value="explored">{tr("Istraženo")}</option>
          <option value="unexplored">{tr("Neistraženo")}</option>
          {plan.viewer==='all'?<option value="dm">{tr("Samo DM")}</option>:<option value="inherit">{tr("Preuzmi postavke grupe")}</option>}
        </select></label>
        <p>{tr("Dodirni polje ili povuci preko prostorije. Zeleno je vidljivo, plavo istraženo, crveno samo za DM-a. Osobne postavke imaju prednost osim na crvenim poljima.")}</p>
        <output style={{display:'block'}}>{tr("Odabrano polja ·")} {count} / 5000</output>
        <button disabled={!count||count>5000} onClick={apply}>{tr("Primijeni maglu")}</button>
      </>}
    </div><button className="alt" onClick={()=>begin(null)}>{tr("Odustani")}</button></>:
    map.layers.fog.locked?<p>{tr("Sloj magle je zaključan.")}</p>:<>
      <button onClick={()=>save({enabled:!m.fog})}>{m.fog?tr("Isključi maglu"):tr("Uključi maglu")}</button>
      {m.fog&&<button onClick={()=>{say('');open()}}>{tr("Uredi područje")}</button>}
      {m.fogUndo&&<button onClick={()=>save({action:'fogUndo'})}>{tr("Poništi maglu")}</button>}
      {m.fogRedo&&<button onClick={()=>save({action:'fogRedo'})}>{tr("Ponovi maglu")}</button>}
      <small>{tr("Igrači vide samo otkrivena polja podijeljene slike. Istražena područja su zatamnjena. Isključivanje zadržava odabir polja.")}</small>
    </>}
  </fieldset>
}
