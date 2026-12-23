import {useLanguage} from '../language.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {api} from './api.js'

export function prepare(ctx,t,b){
 const start=t.start/1000,end=t.end==null?b.duration:t.end/1000
 if(end<=start||end>b.duration+.001)throw Error()
 const gain=ctx.createGain()
 let peak=0
 if(t.normalize)for(let c=0;c<b.numberOfChannels;c++){
   const data=b.getChannelData(c)
   for(let i=Math.floor(start*b.sampleRate);i<Math.min(data.length,Math.ceil(end*b.sampleRate));i++)peak=Math.max(peak,Math.abs(data[i]))
 }
 gain.gain.value=t.volume/100*(peak ? .98/peak : 1)
 return {t,b,gain,start,end}
}

export function launch(ctx,parts,levels,fade,finished,elapsed=0,seed=Date.now()){
 const bus=ctx.createGain(),nodes=new Set()
 bus.connect(ctx.destination)
 let stopped=false,remaining=parts.length
 const when=ctx.currentTime+.03+Math.max(0,-elapsed)
 elapsed=Math.max(0,elapsed)
 bus.gain.setValueAtTime(fade?0:1,when)
 bus.gain.linearRampToValueAtTime(1,when+fade)
 function adjust(values){
   for(const p of parts)p.channel.gain.value=values.master*values[p.t.channel]/10000
 }
 function stop(seconds=0){
   stopped=true
   const now=ctx.currentTime
   bus.gain.cancelAndHoldAtTime(now)
   bus.gain.linearRampToValueAtTime(0,now+seconds)
   for(const node of nodes)node.stop(now+seconds)
 }
 for(const p of parts){
   const {t,b,gain,start,end}=p
   p.channel=ctx.createGain()
   gain.connect(p.channel).connect(bus)
   function play(time,position=start){
     const node=ctx.createBufferSource()
     nodes.add(node)
     node.buffer=b
     node.connect(gain)
     node.loop=t.loop
     node.loopStart=t.loopStart/1000
     node.loopEnd=t.loopEnd==null?end:t.loopEnd/1000
     node.onended=()=>{
       nodes.delete(node)
       if(!stopped&&t.maxDelay>0)play(ctx.currentTime+delay())
       else if(!--remaining){bus.disconnect();finished()}
     }
     if(t.loop)node.start(time,position)
     else node.start(time,position,end-position)
   }
   let state=(seed+remaining+parts.indexOf(p))>>>0
   function delay(){
     state=(Math.imul(state,1664525)+1013904223)>>>0
     return (t.minDelay+state/4294967296*(t.maxDelay-t.minDelay))/1000
   }
   let offset=t.offset/1000+delay()-elapsed
   const length=end-start
   if(!t.loop&&t.maxDelay)while(offset+length<=0)offset+=length+delay()
   let position=start+Math.max(0,-offset)
   if(t.loop){
     const a=t.loopStart/1000,b=t.loopEnd==null?end:t.loopEnd/1000
     if(position>=b)position=a+(position-a)%(b-a)
   }else if(position>=end){
     if(!--remaining)queueMicrotask(finished)
     continue
   }
   play(when+Math.max(0,offset),position)
 }
 adjust(levels)
 return {stop,adjust}
}

export default function Mixes({sessionId,story,base,files,levels,epoch,editing}){
  const {t:tr}=useLanguage()
 const [mixes,list]=useState([]),[tracks,set]=useState([]),[name,title]=useState('')
 const [fade,duration]=useState(2),[message,notify]=useState(''),[busy,lock]=useState(false)
 const ctx=useRef(),runs=useRef(new Set()),ticket=useRef(0),current=useRef(levels)
 const [mode,choose]=useState('tabletop')
 const version=useRef(null),queue=useRef(Promise.resolve())
 function send(action,mix,selected=mode){
   queue.current=queue.current.then(async()=>{
     const state=await api(base+'/audio')
     if(version.current!==null&&state.version!==version.current&&action!=='stop')version.current=state.version
     const result=await api(base+'/audio','POST',{version:state.version,mode:selected,action,mix})
     version.current=result.version
     return result
   }).catch(()=>{notify("Promjena zvuka nije potvrđena. Provjeri vezu.");return null})
   return queue.current
 }
 const [active,mark]=useState('')
 useEffect(()=>{
   let live=true
   const reload=()=>api(base+'/audio').then(x=>{if(live){list(x.mixes);if(version.current===null){version.current=x.version;choose(x.version?x.mode:'tabletop')}}}).catch(()=>notify("Ne mogu učitati kombinacije."))
   reload()
   window.addEventListener('scene-audio',reload)
   return ()=>{live=false;window.removeEventListener('scene-audio',reload)}
 },[base,editing])
 function halt(){
   automatic.current=false
   ticket.current++
   for(const run of runs.current)run.stop()
   runs.current.clear()
   mark('')
 }
 useEffect(()=>{halt();if(epoch)send("stop")},[epoch])
 useEffect(()=>()=>{halt();ctx.current?.close()},[])
 useEffect(()=>{
   current.current=levels
   for(const r of runs.current)r.adjust(levels)
 },[levels])
 async function play(mix,scene=false){
   const id=++ticket.current
   const audio=ctx.current??=new AudioContext()
   mark((tr("Učitavanje ·")+" ")+mix.name)
   try{
     const resumed=audio.resume()
     const result=scene?await api(base+'/audio'):await send('play',mix.id)
     if(id!==ticket.current)return
     if(!result){halt();return}
     if(mode==='online'){
       for(const r of runs.current)r.stop()
       mark('Online · '+mix.name)
       return
     }
     const clock=performance.now()
     await resumed
     const cache=new Map()
     const parts=[]
     for(const t of mix.tracks){
       if(id!==ticket.current)return
       const file=files.find(f=>f.asset===t.asset)
       if(!cache.has(t.asset)){
         const blob=await api(base+'/assets/'+t.asset+'/file?revision='+file.revision,'GET',undefined,true)
         cache.set(t.asset,await audio.decodeAudioData(await blob.arrayBuffer()))
       }
       parts.push(prepare(audio,t,cache.get(t.asset)))
     }
     if(id!==ticket.current)return
     const seconds=mix.tracks[0].crossfade/1000
     for(const r of runs.current)r.stop(seconds)
     const run=launch(audio,parts,current.current,seconds,()=>{
       runs.current.delete(run)
       if(id===ticket.current)mark('')
     },mode==='hybrid'?(result.serverTime-result.started+performance.now()-clock)/1000:0,result.started)
     runs.current.add(run)
     mark((tr("Svira ·")+" ")+mix.name)
   }catch{if(id===ticket.current){halt();notify("Provjeri dostupnost i trajanje zvukova.")}}
 }
 const previous=useRef(story.current),automatic=useRef(false)
 const currentMix=mixes.find(m=>m.autoplay&&m.scene===story.current)
 const lastSession=useRef(sessionId)
 useEffect(()=>{
   if(lastSession.current===sessionId)return
   if(sessionId&&!mixes.length)return
   lastSession.current=sessionId
   if(sessionId&&currentMix?.id.startsWith('mix-ns-')){
     automatic.current=true
     play(currentMix)
   }else if(!sessionId&&automatic.current){
     halt()
     send('stop')
   }
 },[sessionId,mixes])
 const scenes=story.nodes.filter(n=>['scene','ending'].includes(n.kind))
 useEffect(()=>{
   if(previous.current===story.current)return
   previous.current=story.current
   const target=mixes.find(m=>m.autoplay&&m.scene===story.current)
   if(target){
     automatic.current=true
     play(target,true)
   }else if(automatic.current)halt()
 },[story.current])
 async function assign(m,scene){
   lock(true)
   try{
     await api(base+'/audio/mixes/'+m.id+'/scene','PATCH',{scene:scene||null,previous:m.scene??null})
     list(old=>old.map(x=>x.id===m.id?{...x,scene:scene||null,autoplay:!!scene}:x))
     notify(scene?"Povezano. Zvuk kreće pri sljedećem ulasku u scenu.":"Veza sa scenom uklonjena.")
   }catch(e){notify(e===409?"Veza se promijenila ili je scena zauzeta. Osvježi prikaz.":"Povezivanje nije uspjelo.")}
   finally{lock(false)}
 }
 const clips=mixes.filter(m=>m.id.startsWith('clip-'))
 const sources=[...clips.map(m=>({name:(tr("Isječak ·")+" ")+m.name,...m.tracks[0]})),...files.map(f=>({name:f.name,asset:f.asset,start:0,loopStart:0,channel:'effects',volume:100,loop:false,minDelay:0,maxDelay:0,offset:0}))]
 function patch(i,delta){set(tracks.map((t,j)=>i===j?{...t,...delta}:t))}
 const valid=tracks.length&&tracks.every(t=>(!t.random||t.maxDelay>0)&&t.minDelay<=t.maxDelay&&['minDelay','maxDelay','offset'].every(k=>Number.isInteger(t[k])&&t[k]>=0&&t[k]<=86400000))
 async function save(){
   lock(true)
   const id='mix-'+crypto.getRandomValues(new Uint32Array(4)).join('-')
   const mix={name:name.trim(),tracks:tracks.map(t=>({...t,crossfade:fade*1000}))}
   try{
     await api(base+'/audio/mixes/'+id,'PUT',mix)
     list(old=>[...old,{...mix,id}])
     notify("Kombinacija spremljena.")
   }catch{notify("Spremanje nije uspjelo.")}
   finally{lock(false)}
 }
 return <div className="mix-panel">
  {currentMix&&<button disabled={busy} onClick={()=>{automatic.current=true;play(currentMix)}}>
    {tr("Pusti glazbu scene ·")} {currentMix.name}
  </button>}
  <strong>{tr("Zvučne kombinacije")}</strong>
  <label>{tr("Izlaz kombinacija")}<select value={mode} onChange={async e=>{
    const value=e.target.value
    halt()
    if(await send('stop',undefined,value))choose(value)
  }}>
   <option value="tabletop">Tabletop · DM</option>
   <option value="online">{tr("Online · igrači")}</option>
   <option value="hybrid">{tr("Hybrid · DM i igrači")}</option>
  </select></label>
  <small>{tr("Promjena izlaza zaustavlja kombinaciju. Igrači čuju samo zvukove kojima imaju pristup.")}</small>
  <div>{mixes.filter(m=>m.id.startsWith('mix-')).map(m=><div key={m.id} className="filters">
    <button onClick={()=>{automatic.current=false;play(m)}}>{tr("Pokreni ·")} {m.name}</button>
    <label>{tr("Zvuk pri ulasku ·")} {m.name}
     <select disabled={busy} value={m.autoplay?m.scene:''} onChange={e=>assign(m,e.target.value)}>
      <option value="">{tr("Samo ručno")}</option>
      {scenes.map(n=><option key={n.id} value={n.id} disabled={mixes.some(x=>x.id!==m.id&&x.autoplay&&x.scene===n.id)}>{n.def.title}</option>)}
     </select>
    </label>
   </div>)}</div>
  {active&&<p role="status">{active} <button onClick={()=>{halt();send("stop")}}>{tr("Prekini kombinaciju")}</button></p>}
  <details><summary>{tr("Nova kombinacija")}</summary>
   <select aria-label={tr("Dodaj u kombinaciju")} value="" disabled={tracks.length>=100} onChange={e=>set([...tracks,sources[Number(e.target.value)]])}>
    <option value="" disabled>{tr("Dodaj zvuk ili isječak…")}</option>
    {sources.map((s,i)=><option key={i} value={i}>{s.name}</option>)}
   </select>
   {tracks.map((t,i)=><div className="mix-row" key={i}>
    <strong>{i+1} · {t.name}</strong>
    <div className="filters">
     <label>{tr("Kanal")}<select value={t.channel} onChange={e=>patch(i,{channel:e.target.value})}>
      <option value="music">{tr("Glazba")}</option><option value="ambience">{tr("Ambijent")}</option><option value="effects">{tr("Efekti")}</option><option value="voice">{tr("Glas")}</option>
     </select></label>
     <label>{tr("Glasnoća ·")} {t.volume}%<input type="range" value={t.volume} onChange={e=>patch(i,{volume:+e.target.value})}/></label>
     <label>{tr("Način")}<select value={t.loop?'loop':t.random?'random':'once'} onChange={e=>patch(i,{random:e.target.value==='random',loop:e.target.value==='loop',minDelay:e.target.value==='random'?15000:0,maxDelay:e.target.value==='random'?45000:0})}>
      <option value="once">{tr("Jednom")}</option><option value="loop">{tr("Petlja")}</option><option value="random">{tr("Nasumično")}</option>
     </select></label>
     {Object.entries({offset:tr("Odgoda"),...(t.random?{minDelay:tr("Najkraća stanka"),maxDelay:tr("Najdulja stanka")}:{})}).map(([k,label])=>
      <label key={k}>{tr(label)} (s)<input type="number" step=".001" min={k==='maxDelay'?0.001:0} value={t[k]===''?'':t[k]/1000} onChange={e=>patch(i,{[k]:e.target.value===''?'':Math.round(+e.target.value*1000)})}/></label>)}
    </div>
    <button className="alt" onClick={()=>set(tracks.filter((_,j)=>i!==j))}>{tr("Ukloni traku")}</button>
   </div>)}
   {!!tracks.length&&!valid&&<p role="alert">{tr("Provjeri odgodu i raspon stanki.")}</p>}
   <div className="filters">
    <input aria-label={tr("Naziv kombinacije")} placeholder={tr("Naziv kombinacije")} maxLength={120} value={name} onChange={e=>title(e.target.value)}/>
    <label>{tr("Prijelaz između kombinacija")}<select value={fade} onChange={e=>duration(+e.target.value)}>{[0,1,2,5,10].map(s=><option key={s} value={s}>{s} s</option>)}</select></label>
    <button disabled={!valid||!name.trim()||busy} onClick={save}>{tr("Spremi kombinaciju")}</button>
   </div>
  </details>
  <p role="status">{tr(message)}</p>
 </div>
}


