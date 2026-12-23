import {useLanguage} from '../language.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {api} from './api.js'
import {prepare,launch} from './Mixes.jsx'

export function Listener({base,audioLive}){
  const {t:tr}=useLanguage()
 const [ctx,enable]=useState(null),[status,mark]=useState(''),[levels,set]=useState(null)
 const run=useRef(null),values=useRef(null)
 const connected=useRef(audioLive)
 useEffect(()=>{
   connected.current=audioLive
   window.dispatchEvent(new Event('audio-refresh'))
 },[audioLive])
 useEffect(()=>{
   if(!ctx)return
   let live=true,timer,key='',last=performance.now(),reading=false,pending=false
   const cache=new Map()
   function wake(){
     if(!live)return
     if(reading){pending=true;return}
     clearTimeout(timer)
     timer=setTimeout(poll,0)
   }
   async function poll(){
     reading=true
     try{
       const sent=performance.now(),data=await api(base+'/audio')
       if(!live)return
       const received=performance.now()
       if(!values.current){
         values.current={master:100,music:100,ambience:100,effects:100,voice:100,...data.levels}
         set(values.current)
       }
       const next=JSON.stringify([data.version,data.active])
       if(next!==key||received-last>3000){
         run.current?.stop()
         run.current=null
         key=''
         if(!data.active.length){mark("Čekam zvuk.");cache.clear()}
         else{
           const parts=[]
           for(const id of cache.keys())if(!data.active.some(t=>t.asset+'-'+t.revision===id))cache.delete(id)
           for(const t of data.active){
             const id=t.asset+'-'+t.revision
             if(!cache.has(id)){
               const blob=await api(base+'/assets/'+t.asset+'/file?revision='+t.revision,'GET',undefined,true)
               if(!live)return
               cache.set(id,await ctx.decodeAudioData(await blob.arrayBuffer()))
             }
             if(!live)return
             parts.push(prepare(ctx,t,cache.get(id)))
           }
           const elapsed=(data.serverTime-data.started+(received-sent)/2+performance.now()-received)/1000
           mark("Reprodukcija u tijeku")
           run.current=launch(ctx,parts,values.current,Math.max(0,parts[0].t.crossfade/1000-Math.max(0,elapsed)),()=>{if(live&&key===next)mark("Čekam zvuk.")},elapsed,data.started)
         }
         key=next
       }
       last=received
     }catch{
       if(live){run.current?.stop();run.current=null;cache.clear();key='';mark("Ponovno povezivanje…")}
     }finally{
       reading=false
       if(live)timer=setTimeout(poll,pending?0:connected.current?1500:200)
       pending=false
     }
   }
   const events=['audio-refresh','online','focus']
   for(const event of events)window.addEventListener(event,wake)
   poll()
   return ()=>{
     live=false
     for(const event of events)window.removeEventListener(event,wake)
     clearTimeout(timer);run.current?.stop();run.current=null;ctx.close()
   }
 },[ctx,base])
 if(!ctx)return <button onClick={()=>{const audio=new AudioContext();audio.resume();enable(audio)}}>{tr("Uključi zvuk igre")}</button>
 return <details className="collection"><summary>{tr("Zvuk igre ·")} {tr(status)}</summary>
  <button onClick={()=>enable(null)}>{tr("Isključi zvuk igre")}</button>
  {levels&&Object.entries({master:tr("Ukupno"),music:tr("Glazba"),ambience:tr("Ambijent"),effects:tr("Efekti"),voice:tr("Glas")}).map(([k,label])=>
   <label key={k}>{tr(label)} · {levels[k]}%<input type="range" value={levels[k]} onChange={e=>{
     const v={...values.current,[k]:+e.target.value}
     values.current=v;set(v);run.current?.adjust(v)
   }}/></label>)}
  <button onClick={()=>api(base+'/audio/levels','PUT',values.current).then(()=>mark("Glasnoća spremljena.")).catch(()=>mark("Spremanje nije uspjelo."))}>{tr("Spremi glasnoću")}</button>
 </details>
}

export function Audience({base,file}){
  const {t:tr}=useLanguage()
 const [members,list]=useState([]),[ids,pick]=useState([]),[msg,notify]=useState('')
 return <details onToggle={e=>{if(e.currentTarget.open)api(base+'/presence','POST').then(x=>list(x.members.filter(m=>m.role!=='dm'))).catch(()=>notify("Grupa nije dostupna."))}}>
   <summary>{tr("Pristup cijeloj datoteci ·")} {file.name}</summary>
   <p>{tr("Odabir zamjenjuje prava u svim kombinacijama ove igre. Prazan odabir vraća zvuk samo DM-u.")}</p>
   {members.map(m=><label key={m.identity_id}><input type="checkbox" checked={ids.includes(m.identity_id)} onChange={e=>pick(e.target.checked?[...ids,m.identity_id]:ids.filter(i=>i!==m.identity_id))}/>{m.username||m.identity_id.slice(0,8)}</label>)}
   <button onClick={()=>api(base+'/assets/'+file.asset,'PATCH',{action:'share',audience:ids.length?'selected':'dm',readers:ids}).then(()=>notify("Pristup spremljen.")).catch(()=>notify("Provjeri članove grupe."))}>{tr("Primijeni odabir")}</button>
   <p role="status">{tr(msg)}</p>
 </details>
}
