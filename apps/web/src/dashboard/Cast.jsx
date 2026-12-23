import {useLanguage} from '../language.jsx'
import React,{useEffect,useState} from 'react'
import {api} from './api.js'

const kinds={npc:'NPC',enemy:'Neprijatelj',companion:'Pratitelj',pet:'Ljubimac',summon:'Prizvani lik',ghost:'Duh'}
const sides={neutral:'Neutralan',ally:'Saveznik',hostile:'Protivnik'}
const lives={alive:'Živ',unconscious:'Bez svijesti',dead:'Mrtav',archived:'Arhiviran'}
const stats=['str','dex','con','int','wis','cha']
const numbers={hp:'HP',maxHp:'Maks. HP',tempHp:'Privremeni HP',ac:'AC',speed:'Brzina',initiative:'Bonus inicijative'}
const lists={abilities:'Sposobnosti',spells:'Čarolije',conditions:'Stanja',injuries:'Ozljede',factions:'Frakcije',encounters:'Dosadašnji susreti',goals:'Ciljevi',dialogue:'Dijalozi',secrets:'Tajne',knowledge:'Poznate informacije',schedule:'Raspored',phases:'Faze borbe'}
const privateFields=['dialogue','secrets','motivation','knowledge','schedule','behavior','relationships','phases','encounters','goals']
const name=c=>c.sheet.name||c.sheet.nickname||c.id
const options=(tr,values)=>Object.entries(values).map(([v,label])=><option key={v} value={v}>{tr(label)}</option>)
const lines=s=>s.split('\n').map(line=>line.trim()).filter(Boolean)

function Portrait({base,asset}){
  const [url,setUrl]=useState('')
  useEffect(()=>{
    if(!asset)return
    let disposed=false,src
    const controller=new AbortController()
    fetch('/api'+base+'/assets/'+encodeURIComponent(asset)+'/file',{headers:{Authorization:'Bearer '+sessionStorage.dmToken},signal:controller.signal})
      .then(r=>r.ok?r.blob():Promise.reject()).then(b=>{
        if(!disposed&&b.type.startsWith('image/')){src=URL.createObjectURL(b);setUrl(src)}
      }).catch(()=>{})
    return ()=>{disposed=true;controller.abort();if(src)URL.revokeObjectURL(src)}
  },[base,asset])
  return url?<img className="portrait" src={url} alt="Portret"/>:null
}

function Editor({actor,board,save,onEdit}){
  const {t:tr}=useLanguage()
  const s=actor.sheet
  const images=board.assets.filter(a=>a.mime?.startsWith('image/'))
  const others=board.cast.filter(c=>c.id!==actor.id&&(c.kind==='pc'||Object.hasOwn(s.relationships||{},c.id)))
  function submit(e){
    e.preventDefault()
    const f=new FormData(e.currentTarget),changes={}
    const relations={...s.relationships}
    const scores={...s.stats}
    for(const input of e.currentTarget.elements){
      const k=input.name
      if(!k||input.value===(input.tagName==='SELECT'?input.dataset.initial:input.defaultValue))continue
      const value=String(f.get(k)).trim()
      if(k.startsWith('relation.')){
        if(value)relations[k.slice(9)]=value
        else delete relations[k.slice(9)]
        changes.relationships=relations
      }else if(stats.includes(k)){
        for(const stat of stats)scores[stat]=Number(f.get(stat))
        changes.stats=scores
      }else if(Object.hasOwn(numbers,k))changes[k]=Number(value)
      else if(Object.hasOwn(lists,k))changes[k]=lines(value)
      else changes[k]=value
    }
    const published=Object.keys(changes).filter(k=>s.visibility?.[k]==='all')
    if(published.length&&!confirm((tr("Ova polja vidljiva su svima ·")+" ")+published.join(', ')+'. Spremiti?'))return
    if(Object.keys(changes).length)save(changes)
  }
  const select=(key,label,values,initial)=><label>{tr(label)}<select name={key} data-initial={initial} defaultValue={initial}>{options(tr,values)}</select></label>
  const area=(key,label)=><label key={key}>{tr(label)}<textarea name={key} rows={3} maxLength={4000} defaultValue={Array.isArray(s[key])?s[key].join('\n'):s[key]||''}/></label>
  return <form onSubmit={submit} onChange={onEdit} className="castEditor">
    <label>{tr("Ime lika")}<input name="name" required pattern=".*\S.*" maxLength={4000} defaultValue={name(actor)}/></label>
    {select('side',tr("Strana"),sides,s.side??(actor.kind==='enemy'?'hostile':'neutral'))}
    {select('life',tr("Status lika"),lives,s.life||'alive')}
    <label>{tr("Portret")}<select name="portrait" defaultValue={s.portrait||''} data-initial={s.portrait||''}>
      <option value="">{tr("Bez portreta")}</option>
      {s.portrait&&!images.some(a=>a.asset===s.portrait)&&<option value={s.portrait}>{tr("Postojeći portret")}</option>}
      {images.map(a=><option key={a.asset} value={a.asset}>{a.name}</option>)}
    </select></label>
    <div className="scores">{Object.entries(numbers).map(([k,label])=><label key={k}>{tr(label)}<input required type="number" name={k} min={k==='initiative'?-10000:k==='maxHp'?1:0} max={1000000} defaultValue={s[k]??(k==='maxHp'?1:0)}/></label>)}</div>
    <details><summary>{tr("Statistike i sposobnosti")}</summary>
      <div className="scores">{stats.map(k=><label key={k}>{k.toUpperCase()}<input name={k} type="number" min={0} max={1000} required defaultValue={s.stats?.[k]??10}/></label>)}</div>
      <p>{tr("Za popise unesi jednu stavku po retku.")}</p>
      {['abilities','spells','conditions','injuries'].map(k=>area(k,lists[k]))}
    </details>
    <details><summary>{tr("Opis, osobnost i frakcije")}</summary>
      {area('description',tr("Opis"))}{area('personality',tr("Osobnost"))}{area('factions',tr("Frakcije"))}
    </details>
    <details><summary>{tr("Dijalozi i bilješke DM-a")}</summary>
      {area('dmNotes',tr("Privatne bilješke"))}{area('motivation',tr("Motivacija"))}
      {['dialogue','secrets','knowledge','goals','schedule','encounters'].map(k=>area(k,lists[k]))}
    </details>
    <details><summary>{tr("Odnosi s likovima")}</summary>
      {others.map(c=><label key={c.id}>{tr("Odnos ·")} {name(c)}<input name={'relation.'+c.id} defaultValue={s.relationships?.[c.id]||''} maxLength={4000}/></label>)}
    </details>
    <details><summary>{tr("Grupa i ponašanje u borbi")}</summary>
      <label>{tr("Grupa")}<input name="group" defaultValue={s.group||''}/></label>
      <label>{tr("Težina")}<input name="difficulty" defaultValue={s.difficulty||''}/></label>
      {area('behavior',tr("Ponašanje"))}{area('phases',tr("Faze borbe"))}
    </details>
    <button>{tr("Spremi karticu")}</button>
  </form>
}

export default function Cast({board,live,update}){
  const {t:tr}=useLanguage()
  const {cast,base,combat}=board
  const [id,select]=useState(''),[query,search]=useState(''),[filter,setFilter]=useState('')
  const [busy,setBusy]=useState(false),[message,notify]=useState('')
  const [dirty,setDirty]=useState(false)
  const canLeave=()=>!dirty||confirm(tr("Odbaciti nespremljene promjene kartice?"))
  const actors=cast.filter(c=>c.kind!=='pc')
  const shown=actors.filter(c=>(!filter||c.kind===filter)&&[name(c),c.sheet.group,...c.sheet.factions||[]].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const actor=actors.find(c=>c.id===id),s=actor?.sheet
  const unit=combat.units.find(u=>u.id===id)
  const fresh=['idle','ended'].includes(combat.status)
  async function run(task){
    setBusy(true);notify('')
    try{await task()}catch(e){
      notify(e===409?"Stanje se promijenilo. Provjeri susret i osvježi podatke prije ponavljanja.":e===400?"Provjeri vrijednosti, uključujući maksimalni HP.":"Promjena nije potvrđena. Osvježi prikaz.")
    }finally{setBusy(false)}
  }
  function change(payload,create=false){
    if(create&&!canLeave())return
    run(async()=>{
      const path=base+'/characters'
      const result=await api(create?path:path+'/'+id,create?'POST':'PATCH',create?payload:{version:actor.version,...payload})
      const [next,story]=await Promise.all([api(path),api(base+'/story')])
      update({cast:next,story})
      setDirty(false)
      select(result.id||id)
      search('');setFilter('');notify("Kartica je spremljena.")
    })
  }
  function create(e){
    e.preventDefault()
    const f=new FormData(e.currentTarget),kind=f.get('kind'),hp=Number(f.get('hp'))
    change({kind,sheet:{name:f.get('name').trim(),hp,maxHp:hp,life:'alive',ac:10,speed:30,side:kind==='enemy'?'hostile':'neutral',visibility:Object.fromEntries(privateFields.map(k=>[k,'dm']))}},true)
  }
  function join(e){
    e.preventDefault()
    const f=new FormData(e.currentTarget),participant={id,hidden:true}
    if(f.get('initiative')!=='')participant.initiative=Number(f.get('initiative'))
    if(f.get('group'))participant.group=f.get('group')
    const command=fresh?{action:'prepare',title:f.get('title').trim(),participants:[participant]}:{action:'add',participant}
    if(!confirm((tr("Dodati")+" ")+name(actor)+(" "+tr("kao skrivenog sudionika u susret „"))+(command.title||combat.title)+'”?'))return
    run(async()=>{
      const next=await api(base+'/combat','POST',{...command,version:combat.version,actionId:crypto.randomUUID()})
      update({combat:next});notify("Sudionik dodan u susret.")
    })
  }
  function toggleVisibility(){
    const hide=!unit.hidden
    if(!confirm(hide?tr("Sakriti sudionika u prikazu borbe?"):tr("Svim igračima u prikazu borbe otkriti ime „")+(s.nickname||name(actor))+tr("” i oznaku poteza? HP i sposobnosti ostaju skriveni.")))return
    run(async()=>{
      const next=await api(base+'/combat','POST',{action:'configure',target:id,hidden:hide,
        ...(!hide?{show:['name'],hpView:'none'}:{}),version:combat.version,actionId:crypto.randomUUID()})
      update({combat:next});notify("Vidljivost u borbi je promijenjena.")
    })
  }
  return <article className="cast">
    <small>{tr("05 / NPC-evi i neprijatelji ·")} {actors.length}</small>
    <fieldset disabled={busy}>
      <form onSubmit={create}>
        <select name="kind" aria-label={tr("Vrsta novog lika")}>{options(tr,{npc:'NPC',enemy:tr("Neprijatelj")})}</select>
        <input required name="name" pattern=".*\S.*" placeholder={tr("Ime novog lika")} aria-label={tr("Ime novog lika")} maxLength={120}/>
        <label>HP <input required type="number" min={1} max={1000000} defaultValue={10} name="hp"/></label>
        <button>{tr("Dodaj lika")}</button>
      </form>
      {message&&<p role="status">{tr(message)}</p>}
      <div className="castLayout"><div>
        <input type="search" placeholder={tr("Ime, grupa ili frakcija")} aria-label={tr("Pretraži likove")} value={query} onChange={e=>search(e.target.value)}/>
        <select value={filter} aria-label={tr("Filtriraj po vrsti")} onChange={e=>setFilter(e.target.value)}><option value="">{tr("Sve vrste")}</option>{options(tr,kinds)}</select>
        {shown.map(c=><button key={c.id} className={id===c.id?'':'alt'} aria-pressed={id===c.id} onClick={()=>{if(id!==c.id&&canLeave()){select(c.id);setDirty(false);notify('')}}}>{name(c)} · {tr(kinds[c.kind])} · {c.sheet.hp??'–'}/{c.sheet.maxHp??'–'} HP</button>)}
      </div>
      {actor?<div key={id+':'+actor.version}>
        <Portrait base={base} asset={s.portrait}/>
        <h2>{name(actor)}</h2>
        <p>{lives[s.life||'alive']} · {sides[s.side||'neutral']} · AC {s.ac??'–'}</p>
        {!!s.dialogue?.length&&<details><summary>{tr("Pripremljene replike")}</summary>{s.dialogue.map((line,i)=><p key={i}>{line}</p>)}</details>}
        <Editor actor={actor} board={board} save={patch=>change(patch)} onEdit={()=>setDirty(true)}/>
        {dirty&&<p className="warn">{tr("Nespremljene promjene · za susret se koriste spremljeni podaci.")}</p>}
        {['npc','enemy'].includes(actor.kind)&&<button className="alt" onClick={()=>{
          const copy=prompt(tr("Ime kopije"),name(actor)+' II')
          if(copy?.trim())change({source:id,kind:actor.kind,sheet:{name:copy.trim(),visibility:Object.fromEntries(privateFields.map(k=>[k,'dm']))}},true)
        }}>{tr("Dupliciraj karticu")}</button>}
        <h3>{tr("Susret ·")} {fresh?tr("Novi susret"):combat.title}</h3>
        {!fresh&&unit?<><p>{unit.hidden?tr("Skriveni sudionik"):tr("Vidljivi sudionik")} {tr("· Inicijativa")} {unit.initiative}</p>
          <button disabled={dirty} onClick={toggleVisibility}>{unit.hidden?tr("Otkrij ime u borbi"):tr("Sakrij u borbi")}</button></>:
          s.life==='archived'?<p>{tr("Lik je arhiviran.")}</p>:combat.status==='paused'||(combat.status==='active'&&live?.status!=='active')?<p>{tr("Nastavi sesiju i borbu za dodavanje.")}</p>:
          <form onSubmit={join}>
            {fresh&&<input name="title" required maxLength={200} aria-label={tr("Naziv susreta")} placeholder={tr("Naziv susreta")}/>}
            <input name="initiative" type="number" required={combat.modes.initiative==='manual'} min={-10000} max={1000000} aria-label={tr("Inicijativa susreta")} placeholder={tr("Inicijativa")}/>
            <input name="group" aria-label={tr("Grupa inicijative")} pattern="[a-zA-Z0-9_]+" maxLength={60} placeholder={tr("Grupa inicijative")}/>
            <button>{fresh?tr("Pripremi susret"):tr("Dodaj u susret")}</button>
          </form>}
      </div>:<p>{tr("Odaberi karticu ili dodaj lika za improvizirani susret.")}</p>}
      </div>
    </fieldset>
  </article>
}
