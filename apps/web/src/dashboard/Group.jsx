import {EffectLabel} from './EffectLabel.jsx'
import {useLanguage} from '../language.jsx'
import {RestControl} from './Rest.jsx'
import React,{useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'

const life={alive:'Živ',unconscious:'Bez svijesti',dead:'Mrtav',archived:'Arhiviran'}
const actions={damage:'Šteta',heal:'Liječenje',temp:'Privremeni HP'}
const fields={hp:'HP',maxHp:'Maksimalni HP',tempHp:'Privremeni HP',ac:'AC',initiative:'Bonus inicijative',speed:'Brzina'}
const stats=['str','dex','con','int','wis','cha']
const title=p=>p.sheet.nickname||p.sheet.name||p.id
function member(group,id){
  const m=group.members.find(x=>x.id===id)
  return m?.username?'@'+m.username:'Gost '+String(id).slice(0,8)
}
function Setup({p,save}){
  const {t:tr}=useLanguage()
  const [version,setVersion]=useState(null)
  const stale=version!==null&&version!==p.version
  const loaded=p.sheet.hp!=null&&p.sheet.maxHp!=null
  function submit(e){
    e.preventDefault()
    const f=new FormData(e.currentTarget),patch={}
    for(const k of Object.keys(fields))if(f.get(k)&&Number(f.get(k))!==p.sheet[k])patch[k]=Number(f.get(k))
    const scores=stats.filter(k=>f.get(k))
    if(scores.length&&scores.length!==6)return alert(tr("Unesi svih šest atributa ili ih ostavi praznima."))
    if(scores.length)patch.stats=Object.fromEntries(stats.map(k=>[k,Number(f.get(k))]))
    if(!loaded&&patch.hp!==undefined&&!p.sheet.life)patch.life=patch.hp?'alive':'unconscious'
    if(!Object.keys(patch).length)return
    if((patch.hp??p.sheet.hp)>(patch.maxHp??p.sheet.maxHp)&&patch.maxHp!==undefined)return alert(tr("Provjeri maksimalni HP."))
    e.currentTarget.parentElement.open=false
    save('/characters/'+p.id,'PATCH',{version:p.version,...patch})
  }
  return <details onToggle={e=>setVersion(e.currentTarget.open?p.version:null)}>
    <summary>{loaded?tr("Uredi osnovne statistike"):tr("Unesi početne statistike")}</summary>
    {stale?<p className="warn">{tr("List je izmijenjen. Zatvori i ponovno otvori obrazac.")}</p>:
    <form key={p.version} onSubmit={submit}>
      {Object.entries(fields).filter(([k])=>!loaded||!['hp','tempHp'].includes(k)).map(([k,label])=>
        <label key={k}>{tr(label)}<input type="number" name={k} defaultValue={p.sheet[k]} required={['hp','maxHp'].includes(k)}
          min={k==='initiative'?-10000:k==='maxHp'?1:0} max={1000000}/></label>)}
      {stats.map(k=><label key={k}>{k.toUpperCase()}<input name={k} type="number" min={0} max={1000} defaultValue={p.sheet.stats?.[k]}/></label>)}
      <button>{tr("Spremi statistike")}</button>
    </form>}
  </details>
}
function Health({p,group,live,preview}){
  const {t:tr}=useLanguage()
  const [open,setOpen]=useState(false)
  const v=p.values,critical=v.hp<=v.maxHp/4
  if(v.maxHp==null||v.hp==null)return <p>{tr("HP još nije unesen.")}</p>
  const locked=live?.status!=='active'||group.status==='paused'||['dead','archived'].includes(v.life)
  return <>
    <button className={'health '+(critical?'low':'')} aria-expanded={open} aria-label={(tr("Promijeni HP ·")+" ")+p.id} onClick={()=>setOpen(!open)}>
      <span style={{width:Math.min(100,100*v.hp/v.maxHp)+'%'}}/>
      <span>{v.hp} / {v.maxHp} HP · +{v.tempHp??0} {tr("privremeno")}</span>
    </button>
    {critical&&<p className="warn">{v.hp===0?tr("Bez HP-a"):tr("Kritično · 25 % HP-a ili manje")}</p>}
    {open&&(locked?<p>{tr("Za promjenu je potrebna aktivna sesija i lik koji nije mrtav ili arhiviran. Pauziranu borbu prvo nastavi.")}</p>:
      <form onSubmit={e=>{
        e.preventDefault()
        const f=new FormData(e.currentTarget),action=e.nativeEvent.submitter.value
        const command={action,amount:Number(f.get('amount')),version:group.version,inventoryVersion:group.inventoryVersion,
          target:p.id,sheetVersion:p.version,session:live.id,groupVitals:true,actionId:crypto.randomUUID()}
        if(action==='damage'){
          command.type=f.get('type')||'normal'
          if(f.get('extra')){command.critical=true;command.extraDice=Number(f.get('extra'))}
        }
        preview(command,p)
      }}>
        <label>{tr("Iznos")}<input name="amount" type="number" min={1} max={1000000} required defaultValue={1}/></label>
        {p.unit&&!group.manual&&<label>{tr("Vrsta štete")}<input name="type" placeholder="normal" maxLength={60} pattern="[a-zA-Z0-9_]+"/></label>}
        {!group.manual&&<label>{tr("Dodatne kockice za kritični pogodak")}<input type="number" name="extra" min={0} max={1000000} placeholder={tr("Zbroj")}/></label>}
        {group.manual&&<p>{tr("Ručni način · unesi konačnu štetu.")}</p>}
        {!p.unit&&v.hp===0&&<p>{tr("Daljnja šteta na 0 HP-a zahtijeva sudjelovanje u aktivnoj borbi.")}</p>}
        {Object.entries(actions).map(([k,label])=><button key={k} value={k} disabled={k==='damage'&&!p.unit&&!v.hp}>{tr(label)}</button>)}
      </form>)}
  </>
}

export default function Group({board,live,update,compact,expand}){
  const {t:tr}=useLanguage()
  const {base}=board
  const [group,error,refresh]=usePoll(()=>api(base+'/combat/group'),base+(board.review||0))
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false)
  async function run(task){
    setBusy(true);setMessage('')
    try{await task()}catch(e){
      setMessage(e===409?"Stanje se promijenilo ili radnja više nije dostupna. Provjeri podatke prije ponavljanja.":e===400?"Provjeri vrijednosti i granice lista.":"Promjena nije potvrđena. Provjeri vezu i stanje igre.")
    }finally{setBusy(false);refresh()}
  }
  async function write(path,method,payload){
    await api(base+path,method,payload)
    const [cast,combat,story]=await Promise.all(['/characters','/combat','/story'].map(k=>api(base+k)))
    update({cast,combat,story})
    setMessage("Promjena je spremljena.")
  }
  const save=(...args)=>run(()=>write(...args))
  function preview(command,p){
    run(async()=>{
      const {after}=await api(base+'/combat/group/preview','POST',command)
      const v=p.values
      const summary=title(p)+' · '+actions[command.action]+' '+command.amount+'\nHP '+v.hp+' → '+(after.hp??v.hp)+
        ("\n"+tr("Privremeni HP")+" ")+(v.tempHp??0)+' → '+(after.tempHp??v.tempHp??0)+'\n'+(tr(life[after.life??v.life])||'')+
        (group.requests.some(r=>r.character===p.id)?("\n"+tr("Otvoreni zahtjevi za ovaj list postat će zastarjeli.")):'')
      if(confirm(summary+("\n"+tr("Primijeniti promjenu?"))))await write('/combat','POST',{...command,confirm:true})
    })
  }
  if(!group)return <article>{error?tr("Pregled grupe nije dostupan. Ponovno povezivanje…"):tr("Učitavam grupu…")}</article>
  return <article className={compact?'group liveSummary':'group'}>
    {compact&&<section className="partyReadout">
      <div><strong>{tr("Grupa")} · {group.players.length}</strong><button className="alt" onClick={expand}>{tr("Uredi")} ↗</button></div>
      {error&&<p role="alert">{tr("Pregled grupe nije dostupan. Ponovno povezivanje.")}</p>}
      {!group.players.length&&<p>{tr("Povezani igraci")} · 0</p>}
      {group.players.map(p=>{
        const {hp,maxHp,ac,tempHp}=p.values
        const ready=hp!=null&&maxHp>0
        return <section key={p.id}>
          <div><strong>{title(p)}</strong><small>AC {ac??'–'}</small></div>
          <div><span>{ready?hp+' / '+maxHp+' HP':'HP –'}{tempHp>0?' +'+tempHp:''}</span>{p.unit&&<small>{tr("Inicijativa")} {p.unit.initiative}</small>}</div>
          {ready&&<progress value={Math.max(0,hp)} max={maxHp} aria-label={title(p)+' HP'} style={{accentColor:hp<=maxHp/4?'#ff7186':'#42e4c2'}}/>}
          {p.unit?.effects.map((effect,i)=><div className="partyEffect" key={i}><EffectLabel effect={effect}/></div>)}
        </section>
      })}
    </section>}
    <small>{tr("04 / Igrački likovi ·")} {group.players.length}</small>
    <p>{tr("Za promjenu HP-a odaberi traku lika. Podaci se osvježavaju svakih 5 sekundi.")}</p>
    {message&&<p role="status">{tr(message)}</p>}
    <fieldset disabled={busy}>
      <div className="players">{group.players.map(p=>{
        const v=p.values,u=p.unit
        return <div className="pc" key={p.id} data-character={p.id}>
          <small>{p.owner?member(group,p.owner):tr("Bez igrača")}{u?.current?(" "+tr("· Na potezu")):''}</small>
          <h3>{title(p)} · {tr(life[v.life])||tr("Status nije unesen")}</h3>
          {(v.className||v.level)&&<p>{v.className} {v.level&&'· Razina '+v.level}</p>}
          <Health p={p} group={group} live={live} preview={preview}/>
          <p>AC {v.ac??'–'} · {u?(tr("Inicijativa")+" ")+u.initiative:(tr("Bonus inicijative")+" ")+(v.initiative??'–')} {tr("· Brzina")} {v.speed??'–'}</p>
          {v.stats&&<div className="attributes">{stats.map(k=><span key={k}>{k.toUpperCase()} {v.stats[k]}</span>)}</div>}
          {u?.check>0&&<p className="warn">{tr("Provjera koncentracije · DC")} {u.check}</p>}
          {u&&v.hp===0&&v.life!=='dead'&&<p>{u.stable?tr("Stabiliziran"):(tr("Neuspjele provjere smrti ·")+" ")+u.failures}</p>}
          {u?.effects.map((e,i)=><p key={i}><EffectLabel effect={e}/></p>)}
          {!!v.conditions?.length&&<p>{tr("Stanja ·")} {v.conditions.join(', ')}</p>}
          {!!v.injuries?.length&&<p>{tr("Ozljede ·")} {v.injuries.join(', ')}</p>}
          <details><summary>{tr("Inventar i sposobnosti")}</summary>
            <p>{tr("Sposobnosti ·")} {v.abilities?.join(', ')||'–'}</p>
            <p>{tr("Čarolije ·")} {v.spells?.join(', ')||'–'}</p>
            {v.items?.map((t,i)=><p key={i}>{t}</p>)}
            {p.boxes.map(b=><div key={b.id}><h4>{b.name}</h4>
              {b.items.map((item,i)=><p key={i}>{item.count} × {item.name}{item.equipped?' · opremljeno':''}</p>)}
              {b.money.map((m,i)=><p key={i}>{m.name} · {m.count}</p>)}
            </div>)}
            {!p.boxes.length&&!v.items?.length&&<p>{tr("Inventar je prazan.")}</p>}
          </details>
          <RestControl key={p.version+group.restMode} p={p} live={live} group={group} save={save}/>
          <Setup p={p} save={save}/>
          <details><summary>{tr("Dodijeli igrača")}</summary>
            <form key={p.owner||'-'} onSubmit={e=>{
              e.preventDefault()
              const target=new FormData(e.currentTarget).get('target')
              if(target!==p.owner&&confirm((tr("Dodijeliti")+" ")+title(p)+' korisniku '+member(group,target)+'?'))save('/characters/'+p.id+'/owner','PUT',{target})
            }}>
              <select name="target" aria-label={tr("Vlasnik lika")} required defaultValue={p.owner||''}><option value="" disabled>{tr("Odaberi člana")}</option>
                {group.members.map(m=><option key={m.id} value={m.id}>{member(group,m.id)}</option>)}
              </select><button>{tr("Dodijeli")}</button>
            </form>
          </details>
        </div>
      })}</div>
    </fieldset>
  </article>
}
