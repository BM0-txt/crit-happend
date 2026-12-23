import {useLanguage,useMessage} from '../language.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {api} from './api.js'

export default function Quick({board,live,update,launcher}){
  const {t:tr}=useLanguage()
  const dialog=useRef(null)
  const {base,story}=board
  const scene=story.nodes.find(n=>n.id===story.current)
  const [mode,choose]=useState('note'),[message,say]=useMessage(),[busy,lock]=useState(false)
  const [context,bind]=useState(null)
  const active=live?.status==='active'
  const current={session:live?.id,scene:scene.id,version:story.version}
  const stale=context&&(context.session!==current.session||context.scene!==current.scene||context.version!==current.version)
  useEffect(()=>{
    launcher.current=id=>{
      choose(id);say('')
      if(!dialog.current.open)dialog.current.showModal()
    }
    function key(e){
      if(dialog.current?.closest('[inert]')||document.querySelector('dialog[open]'))return
      if(e.altKey&&e.code==='KeyI'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){
        e.preventDefault()
        if(!dialog.current.open)dialog.current.showModal()
      }
    }
    window.addEventListener('keydown',key)
    return ()=>{launcher.current=null;window.removeEventListener('keydown',key)}
  },[])
  async function hide(){
    lock(true)
    try{
      const path=base+'/story/screen',s=await api(path)
      if(s.card)await api(path,'POST',{run:s.run,version:s.version,hide:true})
      say("Grupni prikaz je prazan. Uređaji se osvježavaju svakih 5 sekundi.")
    }catch{say("Skrivanje nije potvrđeno. Provjeri grupni prikaz.")}
    finally{lock(false)}
  }
  async function save(e){
    e.preventDefault()
    if(!active||busy||stale)return
    const form=e.currentTarget,f=new FormData(form),text=f.get('text').trim()
    if(!text)return
    lock(true);say('')
    try{
      if(mode==='note'){
        await api(base+'/journal','POST',{kind:'note',category:tr("Improvizacija"),text,audience:'private',scene:scene.id,currentScene:scene.id,session:live.id,tags:['improvizacija']})
        say("Privatna bilješka spremljena u dnevnik.")
      }else if(mode==='npc'){
        const name=f.get('npc').trim()
        await api(base+'/characters','POST',{kind:'npc',sheet:{name,life:'alive',side:'neutral',dmNotes:scene.def.title+' · '+text,visibility:{name:'dm'}}})
        say("NPC je spremljen. Detalje možeš urediti na kartici lika.")
        try{update({cast:await api(base+'/characters')})}catch{say(tr=>tr("NPC je spremljen. Osvježi popis likova."))}
      }else{
        const key=mode+'.'+f.get('key').trim(),before=story.world.facts[key]??(mode==='flag'?false:0)
        const effect=mode==='flag'?{key,set:f.get('value')==='yes'}:{key,add:Number(f.get('delta'))}
        const after=effect.set??(before+effect.add)
        if(!confirm(key+' · '+before+' → '+after+'\n'+text+("\n"+tr("Mogu se pokrenuti automatski događaji i promijeniti scena. Primijeniti?"))))return
        const next=await api(base+'/story','POST',{action:'improvise',text,effects:[effect],session:live.id,version:story.version,actionId:crypto.randomUUID()})
        update({story:next})
        say(tr=>(tr("Promjena spremljena ·")+" ")+key+' → '+next.world.facts[key])
      }
      form.reset();bind(null)
    }catch(err){
      say(err===409?"Stanje igre promijenjeno. Provjeri sesiju i scenu prije nastavka.":err===400?"Provjeri unos i naziv oznake.":"Spremanje nije potvrđeno. Provjeri zapis prije ponavljanja.")
    }finally{lock(false)}
  }
  return <>
    <button onClick={()=>dialog.current.showModal()}>{tr("Brze akcije · Alt + I")}</button>
    <dialog ref={dialog} aria-label={tr("Brze akcije")} className="quickDM" onKeyDown={e=>{if(e.key==='Escape')e.stopPropagation()}}>
      <nav><strong>{tr("Improvizacija")}</strong><button className="alt" onClick={()=>dialog.current.close()}>{tr("Natrag na scenu")}</button></nav>
      <small>{scene.def.title} · {active?live.title:tr("Za spremanje pokreni sesiju")}</small>
      <fieldset disabled={busy}>
        <label>{tr("Brza radnja")}<select value={mode} onChange={e=>{choose(e.target.value);say('')}}>
          <option value="note">{tr("Privatna bilješka")}</option><option value="npc">{tr("Novi NPC")}</option>
          <option value="reputation">{tr("Promjena ugleda")}</option><option value="flag">{tr("Oznaka priče")}</option>
        </select></label>
        <form onSubmit={save} onChange={()=>{if(!context)bind(current);say('')}}>
          <label hidden={mode!=='npc'}>{tr("Ime novog NPC-a")}<input name="npc" required={mode==='npc'} maxLength={80}/></label>
          <label hidden={mode==='npc'||mode==='note'}>{tr("Ključ bez prefiksa")}<input name="key" disabled={mode==="note"||mode==="npc"} required={['flag','reputation'].includes(mode)} pattern="[a-zA-Z0-9_]+" maxLength={60} placeholder={tr("npr. guild")}/></label>
          <label hidden={mode!=='reputation'}>{tr("Promjena ugleda")}<input type="number" name="delta" disabled={mode!=="reputation"} defaultValue="1" required={mode==='reputation'}/></label>
          <label hidden={mode!=='flag'}>{tr("Stanje oznake")}<select name="value"><option value="yes">{tr("Uključena")}</option><option value="no">{tr("Isključena")}</option></select></label>
          <label>{tr("Opis improvizacije")}<textarea name="text" required rows={3} maxLength={1000}/></label>
          {stale&&<button type="button" onClick={()=>bind(current)}>{tr("Poveži nacrt s trenutačnom scenom")}</button>}
          <button disabled={!active||!!stale}>{tr("Spremi improvizaciju")}</button>
        </form>
        <button className="alt" onClick={hide}>{tr("Odmah sakrij grupni prikaz")}</button>
      </fieldset>
      <p role="status">{message}</p>
    </dialog>
  </>
}

