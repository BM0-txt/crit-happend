import {useLanguage} from '../language.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {api} from './api.js'

function peak(buffer,start,end){
 let max=0
 for(let c=0;c<buffer.numberOfChannels;c++){
   const data=buffer.getChannelData(c)
   for(let i=start;i<end;i++)max=Math.max(max,Math.abs(data[i]))
 }
 return max
}
function waveform(buffer){
 const values=[]
 for(let i=0;i<800;i++){
   const start=Math.floor(i*buffer.length/800)
   const end=Math.ceil((i+1)*buffer.length/800)
   const height=Math.max(.5,peak(buffer,start,end)*49)
   values.push('M'+i+' '+(50-height)+'v'+2*height)
 }
 return values.join('')
}
export default function ClipEditor({base,file,epoch,covered}){
  const {t:tr}=useLanguage()
 const [buffer,load]=useState(null),[path,draw]=useState(''),[clips,list]=useState([])
 const [name,title]=useState(''),[message,notify]=useState(''),[busy,lock]=useState(false)
 const [range,set]=useState({}),[playing,show]=useState(false)
 const context=useRef(null),source=useRef(null)
 function stop(){
   if(source.current){source.current.onended=null;source.current.stop();source.current=null}
   show(false)
 }
 useEffect(()=>{stop()},[epoch,covered])
 useEffect(()=>{
   let active=true
   const ctx=new AudioContext()
   context.current=ctx
   Promise.all([api(base+'/audio'),api(base+'/assets/'+file.asset+'/file?revision='+file.revision,'GET',undefined,true)
     .then(blob=>blob.arrayBuffer()).then(data=>ctx.decodeAudioData(data))])
    .then(([audio,b])=>{
     if(!active)return
     const end=Math.floor(b.duration*1000)
     list(audio.mixes.filter(m=>m.id.startsWith('clip-')&&m.tracks.length===1&&m.tracks[0].asset===file.asset))
     set({start:0,end,loopStart:0,loopEnd:end,normalize:false,loop:false})
     draw(waveform(b))
     load(b)
    }).catch(()=>{if(active)notify("Učitavanje nije uspjelo. Provjeri datoteku i vezu.")})
   return ()=>{active=false;stop();ctx.close()}
 },[base,file.asset,file.revision])
 if(!buffer)return <p role="status">{message||tr("Pripremam zvučni val…")}</p>
 const max=Math.floor(buffer.duration*1000)
 const {start,end,loopStart,loopEnd,loop,normalize}=range
 const valid=[start,end,loopStart,loopEnd].every(Number.isInteger)&&start>=0&&start<end&&end<=max&&
   (!loop||(start<=loopStart&&loopStart<loopEnd&&loopEnd<=end))
 function change(patch){
   stop()
   notify('')
   set({...range,...patch})
 }
 function edit(k,v){
   const value=v===''?'':Number(v)
   const patch={[k]:value}
   if(k==='start'&&(loopStart===start||value>loopStart))patch.loopStart=value
   if(k==='end'&&(loopEnd===end||value<loopEnd))patch.loopEnd=value
   change(patch)
 }
 function play(){
   stop()
   const ctx=context.current
   const node=ctx.createBufferSource(),gain=ctx.createGain()
   source.current=node
   node.buffer=buffer
   if(normalize){
     const peakValue=peak(buffer,Math.floor(start*buffer.sampleRate/1000),Math.ceil(end*buffer.sampleRate/1000))
     if(peakValue)gain.gain.value=.98/peakValue
   }
   node.connect(gain).connect(ctx.destination)
   node.loop=loop
   if(loop){node.loopStart=loopStart/1000;node.loopEnd=loopEnd/1000}
   node.onended=()=>{if(source.current===node){source.current=null;show(false)}}
   show(true)
   ctx.resume().then(()=>{
     if(source.current!==node)return
     if(loop)node.start(0,start/1000)
     else node.start(0,start/1000,(end-start)/1000)
   }).catch(()=>{notify("Reprodukcija nije uspjela.");show(false)})
 }
 async function save(){
   lock(true)
   const id='clip-'+Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
   const clip={name:name.trim(),tracks:[{asset:file.asset,channel:'effects',start,end,normalize,loop,
     loopStart:loop?loopStart:start,loopEnd:loop?loopEnd:end}]}
   try{
     await api(base+'/audio/mixes/'+id,'PUT',clip)
     list(old=>[...old,{id,...clip}])
     notify("Isječak spremljen.")
   }catch{notify("Spremanje nije uspjelo. Pokušaj ponovno.")}
   finally{lock(false)}
 }
 return <div className="clip-editor">
   <strong>{file.name} · {max} ms</strong>
   <svg viewBox="0 0 800 100" preserveAspectRatio="none" role="img" aria-label={tr("Zvučni val")} style={{width:'100%',height:110,background:'#081521',display:'block',marginBlock:12}}>
     {valid&&<rect x={800*start/max} width={800*(end-start)/max} height="100" fill="#164a59"/>}
     <path d={path} stroke="#76e9da"/>
     {valid&&loop&&<rect x={800*loopStart/max} width={800*(loopEnd-loopStart)/max} height="100" fill="#ffc65d44" stroke="#ffc65d"/>}
   </svg>
   <div className="filters">
    {Object.entries({start:tr("Početak"),end:tr("Kraj"),...(loop?{loopStart:tr("Početak petlje"),loopEnd:tr("Kraj petlje")}:{})}).map(([k,label])=>
     <label key={k}>{tr(label)} (ms)<input type="number" min="0" max={max} value={range[k]} onChange={e=>edit(k,e.target.value)}/></label>)}
   </div>
   <button className="alt" aria-pressed={loop} onClick={()=>change({loop:!loop})}>{tr("Ponavljaj dio")}</button>
   <button className="alt" aria-pressed={normalize} onClick={()=>change({normalize:!normalize})}>{tr("Normalizacija")} {normalize?'✓':''}</button>
   <button disabled={!valid} onClick={playing?stop:play}>{playing?tr("Prekini pregled"):tr("Preslušaj isječak")}</button>
   {!valid&&<p role="alert">{tr("Provjeri redoslijed i trajanje. Petlja mora biti unutar isječka.")}</p>}
   <div className="filters">
    <input aria-label={tr("Naziv isječka")} placeholder={tr("Naziv isječka")} maxLength={120} value={name} onChange={e=>title(e.target.value)}/>
    <button disabled={!valid||busy||!name.trim()} onClick={save}>{tr("Spremi novi isječak")}</button>
   </div>
   <p role="status">{tr(message)}</p>
   {clips.map(c=><button key={c.id} className="alt" onClick={()=>{stop();set(c.tracks[0]);title(c.name);notify('')}}>{c.name} · {c.tracks[0].start}–{c.tracks[0].end} ms</button>)}
 </div>
}
