import {createPortal} from 'react-dom'
import AttackResult from './AttackResult.jsx'
import {PanelNavigation} from './Workspace.jsx'
import {useLanguage} from '../language.jsx'
import React,{useEffect,useState} from 'react'
import {api} from './api.js'
import {usePoll} from './usePoll.js'
import Die from './Die.jsx'
import './dice.css'

const modes={normal:'Obično',advantage:'Prednost',disadvantage:'Nedostatak'}
const audiences={private:'Samo ja',dm:'Samo DM',all:'Svi u igri'}
const physical=value=>value?.trim()?value.trim().split(/[\s,;]+/).map(Number):undefined
const signed=n=>n<0?String(n):'+'+n
function Result({row,three}){
  const {t:tr}=useLanguage()
  const r=row.result
  const who=row.roller
  const name=who?.kind==='dm'?'DM':who?.kind==='guest'?tr('Gost')+' '+who.name:who?.name
  return <div className="rollResult">
    {name&&<div className="roller">{tr('Bacač')} · {name}</div>}
    <small>#{row.version} · {tr(audiences[row.audience])} {r.character&&r.character!==name&&'· '+r.character}</small>
    {r.attack&&<AttackResult attack={r.attack}/>}
    {r.deathFace!=null&&<h4>{tr('Provjera smrti')} · {tr(r.deathFace===20?'Oporavak (+1 HP)':r.deathFace===1?'Dva neuspjeha':r.deathFace>=10?'Uspjeh':'Neuspjeh')}</h4>}
    {r.label&&<h4>{r.label}</h4>}
    {r.spell&&<h4>{tr(r.spell==='HealingWord'?'Riječ ozdravljenja':'Liječenje rana')} · {tr('Bacanje za liječenje')}</h4>}
    {r.rolls.map((roll,i)=>{
      const sides=Array.from(roll.formula.matchAll(/d(\d+)/g),m=>Number(m[1]))
      let index=0
      return <div key={i}>
        <p>{roll.formula} · {tr(modes[roll.mode])} · {roll.physical?tr("Fizički unos"):tr("Virtualno")}　<strong>{roll.total}</strong>{r.dc!=null&&' · DC '+r.dc+' · '+(roll.total>=r.dc?tr("Uspjeh"):tr("Neuspjeh"))}</p>
        {roll.bless&&<strong> Bless +{roll.bless} (1d4) </strong>}
        {roll.terms.map((t,j)=>{
          if(t.constant!==undefined)return <span key={j}> {signed(t.constant)} </span>
          const size=sides[index++]
          return <span key={j} className="faces">
            {t.sign<0?'− ':''}{three&&i===0&&t.dice.length<=10&&t.dice.map((v,k)=><Die key={k} sides={size} value={v}/>)}
            [{t.dice.join(', ')}]{t.dice.length!==t.kept.length?' → '+t.kept.join(', '):''}
          </span>
        })}
      </div>
    })}
  </div>
}
function RollForm({formula,mode,onSubmit,children,...props}){
  const {t:tr}=useLanguage()
  const [issue,setIssue]=useState(null)
  function validate(e,submit=false){
    const input=e.currentTarget.elements.namedItem('physical')
    const values=physical(input?.value)
    if(values){
      const limits=[]
      for(const [,n,sides] of formula.replace(/\s/g,'').matchAll(/(\d*)d(\d+)/gi)){
        const count=mode==='normal'?Number(n||1):2
        if(count+limits.length>100)break
        for(let i=0;i<count;i++)limits.push(Number(sides))
      }
      const bad=values.findIndex((v,i)=>!Number.isInteger(v)||v<1||v>limits[i])
      if(limits.length&&(values.length!==limits.length||bad>=0)){
        if(submit)e.preventDefault()
        setIssue(values.length!==limits.length?{count:limits.length}:{max:limits[bad],index:bad+1})
        if(submit){
          input.blur()
          requestAnimationFrame(()=>input.closest('form')?.querySelector('.rollError')?.scrollIntoView({block:'center'}))
        }
        return
      }
    }
    setIssue(null)
    if(submit)onSubmit(e)
  }
  return <form {...props} onSubmit={e=>validate(e,true)} onChange={e=>e.target.name==="physical"?validate(e):setIssue(null)}>
    {issue&&<p role="alert" className="rollError">{issue.count
      ?tr('Upisi {n} rezultata odvojenih zarezom.').replace('{n}',issue.count)
      :tr('Za rezultat {i} upisi cijeli broj od 1 do {max}.').replace('{i}',issue.index).replace('{max}',issue.max)}</p>}
    {children}
  </form>
}
function Composer({board,data,send,compact}){
  const {t:tr}=useLanguage()
  const {lang}=useLanguage()
  const Options=compact?'details':React.Fragment
  const [formula,setFormula]=useState('d20'),[mode,setMode]=useState('normal')
  const [id,select]=useState(''),[check,setCheck]=useState(''),[ask,setAsk]=useState(false)
  const [audience,setAudience]=useState(board?'dm':'private'),[count,setCount]=useState(1)
  const actor=board?.cast.find(c=>c.id===id)
  const recipient=data.choices.find(c=>c.character===id)?.recipient
  const attrs=Object.entries(actor?.sheet.stats||{}).map(([k,v])=>({type:'stat',k,bonus:Math.floor((v-10)/2)}))
  const skills=Object.entries(actor?.sheet.skills||{}).map(([k,v])=>({type:'skill',k,bonus:v}))
  const checks=[...attrs,...skills]
  const modifier=checks.find(c=>c.type+':'+c.k===check)
  const expression=modifier?'d20'+signed(modifier.bonus):formula
  function submit(e){
    e.preventDefault()
    const f=new FormData(e.currentTarget)
    const label=f.get('label').trim()||modifier?.k.toUpperCase()||''
    const payload={mode,label,audience,formula:expression}
    if(f.get('rollKind'))Object.assign(payload,{rollKind:f.get('rollKind'),character:board?id:f.get('blessed')})
    if(f.get('dc'))payload.dc=Number(f.get('dc'))
    if(modifier)Object.assign(payload,{character:id,characterVersion:actor.version,[modifier.type]:modifier.k})
    if(ask){
      if(!recipient)return
      if(confirm((tr("Poslati provjeru za")+" ")+id+' · '+expression+' · '+tr(modes[mode])+'?\n'+tr('Rezultat')+' · '+tr(audiences[audience])))send('ask',{...payload,character:id,recipient,physical:f.has('allow')})
    }else{
      const storyKey=f.get('storyKey')
      if((audience==='all'||storyKey)&&!confirm((tr("Bacanje ·")+" ")+expression+' · '+tr(audiences[audience])+(storyKey?("\n"+tr("Može pokrenuti događaje priče.")):'')+("\n"+tr("Nastaviti?"))))return
      send('roll',{...payload,count:Number(count),physical:physical(f.get('physical')),...(storyKey?{storyKey}:{})})
    }
  }
  return <>
    <nav>{[4,6,8,10,12,20,100].map(n=><button type="button" className="alt" key={n} onClick={()=>{setFormula('d'+n);setCheck('');setMode('normal')}}>d{n}</button>)}</nav>
    <RollForm className="rollComposer" formula={expression} mode={mode} onSubmit={submit}>
      {!!data.blessed?.length&&(!board||data.blessed.includes(id))&&modifier?.type!=='skill'&&<>
        {!board&&<label>Bless<select name="blessed">{data.blessed.map(k=><option key={k}>{k}</option>)}</select></label>}
        <label>{tr('Vrsta bacanja')}<select name="rollKind" key={id+check}>
          <option value="">{tr('Obično bacanje')}</option>
          <option value="attack">{tr('Napad')} (+1d4)</option>
          <option value="save">{tr('Spašavanje')} (+1d4)</option>
        </select></label>
      </>}
      {board&&<>
        <label><input type="checkbox" checked={ask} onChange={e=>{setAsk(e.target.checked);select('');setCheck('');setAudience('dm');setCount(1)}}/> {tr("Zatraži bacanje od igrača")}</label>
        <label>{tr("Lik za provjeru")}<select required={ask} value={id} onChange={e=>{select(e.target.value);setCheck('')}}>
          <option value="">{tr("Bez lika")}</option>
          {board.cast.filter(c=>!ask||c.kind==='pc').map(c=><option key={c.id} value={c.id}>{c.sheet.nickname||c.sheet.name||c.id}</option>)}
        </select></label>
        {actor&&<label>{tr("Modifikator")}<select value={check} onChange={e=>setCheck(e.target.value)}>
          <option value="">{tr("Vlastita formula")}</option>
          {checks.map(c=><option key={c.type+c.k} value={c.type+':'+c.k}>{c.k.toUpperCase()} ({signed(c.bonus)})</option>)}
        </select></label>}
        {ask&&id&&!recipient&&<p className="warn">{tr("Za ovaj lik nema dodijeljenog igrača ili zamjene.")}</p>}
      </>}
      <label>{tr("Formula bacanja")}<input required maxLength={100} value={expression} readOnly={!!modifier} onChange={e=>setFormula(e.target.value)}/></label>
      <label>{tr("Način bacanja")}<select value={mode} onChange={e=>setMode(e.target.value)}>
        {Object.entries(modes).map(([k,v])=><option key={k} value={k}>{tr(v)}</option>)}
      </select></label>
      <label>{tr("Rezultat vidi")}<select value={audience} onChange={e=>setAudience(e.target.value)}>
        {Object.entries(audiences).filter(([k])=>!ask||k!=='private').map(([k,v])=><option key={k} value={k}>{tr(k==='dm'&&!board?'Posalji DM-u':v)}</option>)}
      </select></label>
      <Options>
      {compact&&<summary>{lang==='hr'?'Opis, DC i broj bacanja':'Label, DC and roll count'}{Number(count)>1?' ×'+count:''}</summary>}
      <label>{tr("Opis provjere")}<input name="label" maxLength={120} placeholder={tr("Npr. Percepcija")}/></label>
      <label>{tr("Težina (DC)")}<input type="number" name="dc" min={0} max={1000000} placeholder={tr("Opcija")}/></label>
      {ask?<label><input type="checkbox" name="allow"/> {tr("Dopusti fizičke kockice")}</label>:<>
        <label>{tr("Broj bacanja")}<input type="number" min={1} max={30} required value={count} onChange={e=>setCount(e.target.value)}/></label>
      </>}
      </Options>
      {!ask&&<>
        {Number(count)===1&&<label>{tr("Fizičke kockice")}<input name="physical" placeholder={tr("Prazno za virtualno")}/></label>}
        {board&&Number(count)===1&&audience!=='private'&&<label>{tr("Oznaka priče (opcija)")}<input name="storyKey" pattern="[a-zA-Z0-9_]+" maxLength={60}/></label>}
      </>}
      <button disabled={!data.session||(ask&&!recipient)}>{ask?tr("Pošalji provjeru"):tr("Baci kockice")}</button>
    </RollForm>
    <Options>
    {compact&&<summary>{lang==='hr'?'Kako bacati?':'How to roll'}</summary>}
    <p>{tr("Prednost i nedostatak koriste 2d20. Za fizičko bacanje upiši svaku vrijednost odvojeno, npr. 8, 17. Formula 4d6kh3 zadržava tri najveće vrijednosti, a 2d20kl1 manju.")}</p>
    </Options>
    <details><summary>{tr("Spremljene formule ·")} {data.presets.length}</summary>
      <form onSubmit={e=>{
        e.preventDefault()
        const name=new FormData(e.currentTarget).get('name')
        if(!data.presets.some(p=>p.name===name)||confirm((tr("Zamijeniti formulu")+" ")+name+'?'))send('preset',{name,formula:expression})
      }}>
        <label>{tr("Naziv formule")}<input name="name" required maxLength={60} pattern="[\p{L}\p{N}_\-]+"/></label>
        <button>{tr("Spremi formulu")}</button>
      </form>
      {data.presets.map(p=><button key={p.name} className="alt" onClick={()=>{setFormula(p.formula);setCheck('');setMode('normal')}}>{p.name} · {p.formula}</button>)}
    </details>
  </>
}
export default function Dice({base,board,update,disconnected=false,tool,turnHost,compact=false}){
  const launch=React.useContext(PanelNavigation)
  const {t:tr}=useLanguage()
  const path=base+'/combat'
  const [data,error,refresh]=usePoll(()=>api(path+'/dice'),base,5000,true)
  const [busy,lock]=useState(false),[message,notify]=useState('')
  const [three,setThree]=useState(()=>localStorage.dice3d==='1')
  const [open,toggle]=useState(false)
  const version=board?.combat.version
  useEffect(()=>{
    if(version==null||!data||data.version<=version)return
    let cancelled=false
    api(path).then(combat=>{if(!cancelled)update({combat})}).catch(()=>{})
    return ()=>{cancelled=true}
  },[data,version,path])
  useEffect(()=>{if(data&&version>data.version)refresh()},[version])
  async function send(action,fields){
    lock(true);notify('')
    try{
      // Sheet rolls can advance the version between polls. Keep the original session guard.
      const version=!board&&action==='roll'?(await api(path+'/dice')).version:data.version
      const combat=await api(path,'POST',{action,...fields,version,sessionId:data.session,actionId:crypto.randomUUID()})
      if(board)update({combat,...(fields.storyKey?{story:await api(base+'/story')}:{})})
      notify(({ask:"Provjera je poslana.",preset:"Formula je spremljena.",cancelCheck:"Zahtjev je povučen.",answer:"Rezultat je poslan."})[action]||"Bacanje je spremljeno.")
    }catch(e){
      notify(e===409?"Stanje se promijenilo. Provjeri zahtjev i sesiju prije ponavljanja.":e===400?"Provjeri formulu, način i broj fizičkih kockica.":e===403?"Nemaš ovlasti za ovu provjeru.":"Provjeri povijest prije ponavljanja bacanja.")
    }finally{lock(false);refresh()}
  }
  if(!data)return error?<p role="alert">{tr("Veza s kockicama je prekinuta.")}</p>:null
  const last=data.history[0]
  const recent=last?.result.rolls[0]
  return <article className={compact?'dicePanel docDice':'dicePanel'}>
    {turnHost&&last&&createPortal(<button className="dmLastRoll alt" onClick={()=>launch('dice')}>
      <span>{last.roller?.kind==='dm'?'DM':last.roller?.name||last.result.character||tr('Kockice')} · {tr(audiences[last.audience])}</span>
      {last.result.rolls.map((r,i)=><strong key={i}>{r.formula} → {r.total}</strong>)}
    </button>,turnHost)}
    {launch&&board?.combat.status==='active'&&board.combat.pendingDamage?.filter(p=>p.session===data.session).map(p=>
      <button key={p.roll} onClick={()=>launch('combat')}>{tr('Šteta čeka potvrdu')} · #{p.roll} · {p.target} · {p.amount} ({p.type}) →</button>)}
    <nav>{(!compact||data.requests.length>0)&&<small>{tr("Kockice i provjere ·")} {data.requests.length} {tr("na čekanju")}</small>}
      {!tool&&<button className="alt" aria-expanded={open} onClick={()=>toggle(!open)}>{open?tr("Sažmi kockice"):tr("Otvori kockice")}</button>}
    </nav>
    {compact&&!open&&recent&&<div className="docLast" aria-live="polite">
      <span>{last.roller?.name||last.result.character||tr('Kockice')} · {recent.formula}</span>
      <strong>{recent.total}</strong>
    </div>}
    {message&&<p role="status">{tr(message)}</p>}
    {(error||disconnected)&&<p role="alert">{tr("Veza s kockicama je prekinuta.")}</p>}
    <fieldset disabled={busy||!!error||disconnected}>
      {data.requests.map(r=><RollForm formula={r.formula} mode={r.mode} className="pendingRoll" key={r.request} onSubmit={e=>{
        e.preventDefault()
        if(board)send('cancelCheck',{request:r.request})
        else send('answer',{request:r.request,physical:physical(new FormData(e.currentTarget).get('physical'))})
      }}>
        <p>{r.character} · {r.label} · {r.formula} · {tr(modes[r.mode])} · {tr(audiences[r.audience])}{r.dc!=null&&' · DC '+r.dc}</p>
        {!board&&r.physical&&<label>{tr("Fizički rezultat")}<input name="physical" placeholder={tr("Prazno za virtualno")}/></label>}
        <button>{board?tr("Povuci zahtjev"):tr("Odgovori bacanjem")}</button>
      </RollForm>)}
      {(tool||open)&&<>
        {!data.session&&<p>{tr("Za bacanje pokreni ili nastavi sesiju.")}</p>}
        <Composer compact={compact} board={board} data={data} send={send}/>
        <label><input type="checkbox" checked={three} onChange={e=>{setThree(e.target.checked);localStorage.dice3d=e.target.checked?'1':'0'}}/> {tr("3D prikaz zadnjeg bacanja")}</label>
        {data.history.length>0&&<Result row={data.history[0]} three={three}/>}
        <details><summary>{tr("Povijest bacanja · zadnjih")} {data.history.length}</summary>
          {data.history.map(r=><Result key={r.version} row={r}/>)}
        </details>
      </>}
    </fieldset>
  </article>
}

