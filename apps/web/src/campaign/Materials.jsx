import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from '../dashboard/api.js'
import {Preview} from '../dashboard/BattleMap.jsx'
import {usePoll} from '../dashboard/usePoll.js'

export function SceneKit({base,scene}){
  const {t:tr}=useLanguage()
  const [inventory]=usePoll(()=>api(base+'/inventory'),base,30000)
  const [show,toggle]=useState(false)
  return <details onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>{tr("Materijali scene · samo DM")}</summary>
    {scene.def.itemIds?.map(id=><p key={id}>{inventory?.items[id]?.name||id}</p>)}
    {show&&scene.def.mapId&&<Preview key={scene.def.mapId} base={base} id={scene.def.mapId} dm={true}/>}
  </details>
}

function Editor({board,scene,update}){
  const {t:tr}=useLanguage()
  const {base,story}=board
  const [data,error,refresh]=usePoll(async()=>{
    const [maps,inventory,audio]=await Promise.all(['/maps','/inventory','/audio'].map(p=>api(base+p)))
    return {maps,items:inventory.items,mixes:audio.mixes.filter(m=>m.id.startsWith('mix-'))}
  },base,15000)
  const [draft,set]=useState(null),[busy,lock]=useState(false),[message,say]=useState('')
  if(!data)return <p>{error?tr("Materijali nisu dostupni."):tr("Učitavanje…")}<button onClick={refresh}>{tr("Osvježi")}</button></p>
  const {maps,items,mixes}=data
  const values=draft??{version:story.version,mapId:scene.def.mapId||'',itemIds:scene.def.itemIds||[]}
  const current=mixes.find(m=>m.autoplay&&m.scene===scene.id)
  async function save(){
    const definition={...scene.def,itemIds:values.itemIds}
    if(values.mapId)definition.mapId=values.mapId
    else delete definition.mapId
    lock(true)
    try{
      update(await api(base+'/story','POST',{action:'define',id:scene.id,kind:scene.kind,version:values.version,definition,actionId:crypto.randomUUID()}))
      set(null);say(tr("Mapa i predmeti spremljeni."))
    }catch(e){say(e===409?tr("Priča je promijenjena. Odbaci unos i provjeri najnoviju verziju."):tr("Provjeri dostupnost mape i predmeta."))}
    finally{lock(false)}
  }
  async function sound(id){
    const mix=current||mixes.find(m=>m.id===id)
    if(!mix)return
    lock(true)
    try{
      await api(base+'/audio/mixes/'+mix.id+'/scene','PATCH',{scene:id?scene.id:null,previous:mix.scene??null})
      window.dispatchEvent(new Event('scene-audio'))
      say(id?tr("Zvuk povezan za sljedeći ulazak."):tr("Zvuk odspojen."))
    }catch{say(tr("Veza nije potvrđena. Provjeri Soundboard."))}
    finally{refresh();lock(false)}
  }
  return <fieldset disabled={busy} data-dirty={!!draft}>
    <p>{tr("Privatna priprema za DM-a. Povezivanje ne mijenja vidljivost karte, a predmeti se ne dodjeljuju.")}</p>
    <label>{tr("Mapa scene")}<select value={values.mapId} onChange={e=>set({...values,mapId:e.target.value})}>
      <option value="">{tr("Bez mape")}</option>
      {maps.map(m=><option key={m.id} value={m.id}>{m.title}</option>)}
      {values.mapId&&!maps.some(m=>m.id===values.mapId)&&<option value={values.mapId}>{tr("Nedostupna mapa")}</option>}
    </select></label>
    <p>{tr("Predmeti (")}{values.itemIds.length})</p>
    {!Object.keys(items).length&&<p>{tr("Katalog je prazan.")}</p>}
    {[...new Set([...Object.keys(items),...values.itemIds])].map(id=><label key={id}>
      <input type="checkbox" checked={values.itemIds.includes(id)} onChange={e=>set({...values,itemIds:e.target.checked?[...values.itemIds,id]:values.itemIds.filter(x=>x!==id)})}/>
      {items[id]?.name||(tr("Nedostupno ·")+" ")+id}
    </label>)}
    <button disabled={!draft||values.itemIds.length>100} onClick={save}>{tr("Spremi mapu i predmete")}</button>
    {draft&&<button className="alt" onClick={()=>{set(null);say('')}}>{tr("Odbaci unos")}</button>}
    <label>{tr("Zvuk pri ulasku · sprema se odmah")}<select value={current?.id||''} onChange={e=>sound(e.target.value)}>
      <option value="">{tr("Bez zvuka")}</option>
      {mixes.map(m=><option key={m.id} value={m.id} disabled={!!current&&current.id!==m.id||!!m.scene&&m.scene!==scene.id}>{m.name}</option>)}
    </select></label>
    <small>{current?tr("Za zamjenu prvo odaberi Bez zvuka."):tr("Slobodne kombinacije dodaj u Soundboardu.")}</small>
    <button className="alt" onClick={refresh}>{tr("Osvježi materijale")}</button>
    {message&&<p role="status">{message}</p>}
  </fieldset>
}

export default function Materials({board,update}){
  const {t:tr}=useLanguage()
  const [id,choose]=useState(''),[visible,show]=useState(false)
  const scenes=board.story.nodes.filter(n=>['scene','ending'].includes(n.kind))
  const scene=scenes.find(n=>n.id===id)
  return <details className="sceneDraft materials" onToggle={e=>{if(e.currentTarget.open)show(true);if(!id)choose(board.story.current)}}>
    <summary>{tr("Mape, zvukovi i predmeti")}</summary>
    <label>{tr("Scena materijala")}<select value={id} onChange={e=>{if(!e.target.closest("details").querySelector("[data-dirty=true]")||confirm(tr("Odbaciti nespremljene veze?")))choose(e.target.value)}}>
      {scenes.map(n=><option key={n.id} value={n.id}>{n.def.title}</option>)}
    </select></label>
    {visible&&scene&&<Editor key={scene.id} board={board} scene={scene} update={update}/>}
  </details>
}
