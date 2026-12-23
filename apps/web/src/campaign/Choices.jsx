import {useLanguage} from '../language.jsx'
import React,{useState} from 'react'
import {api} from '../dashboard/api.js'

function Rules({conditions=false,rows,change}){
  const {t:tr}=useLanguage()
  const ops=conditions?{eq:tr("Jednako"),gte:tr("Najmanje"),lte:tr("Najviše"),missing:tr("Nije postavljeno")}:{set:tr("Postavi"),add:tr("Pribroji")}
  return <section>
    <strong>{conditions?tr("Uvjeti · svi moraju vrijediti"):tr("Posljedice · redom")}</strong>
    {rows.map((row,i)=>{
      const op=conditions?row.op:'add'in row?'add':'set'
      const value=conditions?row.value:row[op]
      const replace=(key,action,v)=>change(rows.map((r,j)=>i!==j?r:conditions?
        action==='missing'?{key,op:action}:{key,op:action,value:v}:{key,[action]:v}))
      const set=v=>replace(row.key,op,v)
      return <fieldset key={i}>
        <label>{tr("Ključ")}<input required placeholder="flag.alarm" value={row.key} onChange={e=>replace(e.target.value,op,value)}/></label>
        <label>{tr("Radnja")}<select value={op} onChange={e=>{
          const next=e.target.value
          replace(row.key,next,['eq','set'].includes(next)?value??true:typeof value==='number'?value:0)
        }}>{Object.entries(ops).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        {['eq','set'].includes(op)&&<label>{tr("Vrsta vrijednosti")}<select value={typeof value} onChange={e=>set(({boolean:true,string:'',number:0})[e.target.value])}>
          <option value="boolean">{tr("Da / ne")}</option><option value="number">{tr("Broj")}</option><option value="string">{tr("Tekst")}</option>
        </select></label>}
        {op!=='missing'&&<label>{tr("Vrijednost")}{typeof value==='boolean'?
          <select value={String(value)} onChange={e=>set(e.target.value==='true')}><option value="true">{tr("Da")}</option><option value="false">{tr("Ne")}</option></select>:
          typeof value==='number'?<input type="number" required min="-1000000000" max="1000000000" value={Number.isNaN(value)?'':value} onChange={e=>set(e.target.valueAsNumber)}/>:
          <input maxLength={1000} value={value} onChange={e=>set(e.target.value)}/>}</label>}
        <button type="button" className="alt" onClick={()=>change(rows.filter((_,j)=>j!==i))}>{tr("Ukloni redak")}</button>
      </fieldset>
    })}
    <button type="button" disabled={rows.length>=100} onClick={()=>change([...rows,conditions?{key:'',op:'eq',value:true}:{key:'',set:true}])}>
      {conditions?tr("Dodaj uvjet"):tr("Dodaj posljedicu")}
    </button>
  </section>
}

export default function Choices({board,update,dialogue=false}){
  const {t:tr}=useLanguage()
  const {story}=board
  const kind=dialogue?'dialogue':'decision'
  const speakers=board.cast.filter(c=>c.kind==='npc')
  const name=c=>c.sheet.name||c.sheet.nickname||c.id
  const [draft,set]=useState(null),[busy,lock]=useState(false),[message,say]=useState('')
  const scenes=story.nodes.filter(n=>['scene','ending'].includes(n.kind))
  const def=draft?.definition
  function edit(node){
    say('')
    set({version:story.version,id:node?.id??crypto.randomUUID(),definition:node?.def??{title:'',from:story.current,public:false}})
  }
  function change(key,value){
    const definition={...def,[key]:value}
    if(value==='')delete definition[key]
    set({...draft,definition})
  }
  async function save(e){
    e.preventDefault()
    if(dialogue?!confirm((tr("Spremiti dijalog?")+" ")+(def.public?tr("Igrači će moći vidjeti naslov i repliku čim dijalog bude dostupan."):tr("Dijalog ostaje privatan."))):!confirm((tr("Spremiti izbor u igru?")+" ")+(def.public?(tr("Igrači mogu vidjeti javni izbor.")+" "):'')+tr("Posljedice se izvršavaju tek aktiviranjem izbora.")))return
    lock(true)
    try{
      update(await api(board.base+'/story','POST',{...draft,action:'define',kind,actionId:crypto.randomUUID()}))
      set(null);say(dialogue?tr("Dijalog je spremljen."):tr("Izbor je spremljen."))
    }catch(error){
      say(error===409?tr("Priča se promijenila. Prije ponovnog uređivanja kopiraj unos i otvori aktualnu verziju."):error===400?tr("Provjeri ključeve i vrste vrijednosti. Ugled, odnosi i bacanja zahtijevaju cijeli broj."):tr("Spremanje nije potvrđeno. Provjeri vezu."))
    }finally{lock(false)}
  }
  return <details className={dialogue?'sceneDraft dialogues':'sceneDraft choices'}>
    <summary>{dialogue?tr("NPC-evi i dijalozi"):tr("Izbori i posljedice")}</summary>
    {!draft?<div>
      <button type="button" onClick={()=>edit()}>{dialogue?tr("Novi dijalog"):tr("Novi izbor")}</button>
      {story.nodes.filter(n=>n.kind===kind).map(n=><button type="button" className="alt" key={n.id} disabled={story.world.done.includes(n.id)} onClick={()=>edit(n)}>
        {dialogue&&n.def.speaker?speakers.filter(c=>c.id===n.def.speaker).map(name).join('')+' · ':''}{n.def.title} · {n.id}{story.world.done.includes(n.id)?(" "+tr("· Dovršeno")):''}
      </button>)}
    </div>:<form onSubmit={save}>
      <fieldset disabled={busy}>
        {dialogue&&<>
          <label>{tr("Govornik")}<select required value={def.speaker??''} onChange={e=>change('speaker',e.target.value)}>
            <option value="">{tr("Odaberi NPC-a")}</option>
            {speakers.map(c=><option key={c.id} value={c.id}>{name(c)}</option>)}
          </select></label>
          {!speakers.length&&<p>{tr("Najprije dodaj NPC-a u popis likova.")}</p>}
          {speakers.find(c=>c.id===def.speaker)?.sheet.dialogue?.map((line,i)=>
            <button type="button" className="alt" key={i} onClick={()=>change('text',[def.text,line].filter(Boolean).join('\n'))}>{tr("Dodaj repliku ·")} {line}</button>)}
          <label>{tr("Replika")}<textarea required maxLength={16000} value={def.text??''} onChange={e=>change('text',e.target.value)}/></label>
          <label>{tr("Upute za DM-a")}<textarea maxLength={16000} value={def.notes??''} onChange={e=>change('notes',e.target.value)}/></label>
        </>}
        <label>{dialogue?tr("Naslov dijaloga"):tr("Naziv izbora")}<input required maxLength={200} value={def.title??''} onChange={e=>change('title',e.target.value)}/></label>
        {['from','to'].map(k=><label key={k}>{k==='from'?tr("Polazište"):tr("Odredište")}<select value={def[k]??''} onChange={e=>change(k,e.target.value)}>
          <option value="">{k==='from'?tr("Sve scene"):tr("Ostani u sceni")}</option>
          {scenes.map(n=><option key={n.id} value={n.id}>{n.def.title}</option>)}
        </select></label>)}
        <label><input type="checkbox" checked={!!def.public} onChange={e=>change('public',e.target.checked)}/> {dialogue?tr("Javni dijalog · naslov i replika dostupni igračima"):tr("Javni izbor")}</label>
        <p>{tr("Primjeri ključeva su flag.alarm, reputation.group i relationship.npc.DOC. Za uvjet ranijeg izbora koristi decision.ID.")}</p>
        <Rules conditions rows={def.when??[]} change={v=>change('when',v)}/>
        <Rules rows={def.effects??[]} change={v=>change('effects',v)}/>
        {draft.version!==story.version&&<p>{tr("Verzija priče se promijenila. Kopiraj unos prije ponovnog otvaranja izbora.")}</p>}
        <button disabled={draft.version!==story.version||!def.title?.trim()||(dialogue&&(!def.text?.trim()||def.text.length>16000))}>{dialogue?tr("Spremi dijalog"):tr("Spremi izbor")}</button>
        <button type="button" className="alt" onClick={()=>{set(null);say('')}}>{tr("Odustani")}</button>
      </fieldset>
    </form>}
    {message&&<p role="status">{message}</p>}
  </details>
}
