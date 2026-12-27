import {StatusItem} from './StatusBar.jsx'
import {useLanguage} from '../language.jsx'
import {Audience} from './Listener.jsx'
import Mixes from './Mixes.jsx'
import ClipEditor from './ClipEditor.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {api} from './api.js'

const channels={music:'Glazba',ambience:'Ambijent',effects:'Efekti',voice:'Glas'}
function Track({epoch,base,file,levels,remove}){
  const {t:tr}=useLanguage()
 const player=useRef(null),frame=useRef(0),gain=useRef(1),level=useRef(1)
 const [channel,route]=useState('effects'),[volume,setVolume]=useState(100)
 const [state,status]=useState('loading'),[loop,repeat]=useState(false)
 const [fade,duration]=useState(0)
 useEffect(()=>{
   const audio=player.current
   let active=true,url
   api(base+'/assets/'+file.asset+'/file?revision='+file.revision,'GET',undefined,true)
    .then(blob=>{
      if(!active)return
      url=URL.createObjectURL(blob)
      audio.src=url
      status('ready')
    }).catch(()=>{if(active)status('error')})
   return ()=>{
     active=false
     cancelAnimationFrame(frame.current)
     audio.pause()
     audio.removeAttribute('src')
     audio.load()
     if(url)URL.revokeObjectURL(url)
   }
 },[base,file.asset,file.revision])
 useEffect(()=>{
   level.current=levels.master*levels[channel]*volume/1000000
   player.current.volume=level.current*gain.current
 },[levels,channel,volume])
 function ramp(target,done){
   cancelAnimationFrame(frame.current)
   const start=performance.now(),from=gain.current
   function tick(){
     const p=fade?Math.min(1,(performance.now()-start)/(fade*1000)):1
     gain.current=from+(target-from)*p
     player.current.volume=gain.current*level.current
     if(p<1)frame.current=requestAnimationFrame(tick)
     else done?.()
   }
   tick()
 }
 function pause(){
   cancelAnimationFrame(frame.current)
   player.current.pause()
   status('ready')
 }
 function stop(){
   pause()
   player.current.currentTime=0
 }
 useEffect(()=>{
   if(epoch&&player.current.hasAttribute('src'))stop()
 },[epoch])
 function play(){
   const audio=player.current
   gain.current=fade?0:1
   audio.volume=gain.current*level.current
   status('playing')
   audio.play().then(()=>{if(!audio.paused&&player.current===audio)ramp(1)})
    .catch(e=>{if(e.name!=='AbortError')status('error')})
 }
 return <div className="sound-track">
   <audio ref={player} loop={loop} onEnded={stop} onError={()=>status('error')}/>
   <strong>{file.name}</strong>
   <div className="filters">
    <label>{tr("Kanal")}<select value={channel} onChange={e=>route(e.target.value)}>
     {Object.entries(channels).map(([k,v])=><option key={k} value={k}>{tr(v)}</option>)}
    </select></label>
    <label>{tr("Glasnoća ·")} {volume}%<input type="range" value={volume} onChange={e=>setVolume(+e.target.value)}/></label>
    <label>{tr("Prijelaz")}<select value={fade} onChange={e=>duration(+e.target.value)}>
     {[0,1,2,5,10].map(s=><option key={s} value={s}>{s?s+' s':tr("Odmah")}</option>)}
    </select></label>
   </div>
   {state==='error'?<span role="alert">{tr("Zvuk nije dostupan. Ukloni ga i dodaj ponovno.")}</span>:
    <button disabled={state==='loading'} onClick={state==='playing'?pause:play}>{state==='playing'?tr("Pauza"):state==='loading'?tr("Učitavanje…"):tr("Pusti")}</button>}
   <button disabled={state!=='playing'&&state!=='ready'} onClick={()=>state==='playing'?ramp(0,stop):stop()}>{tr("Zaustavi")}</button>
   <button className="alt" aria-pressed={loop} onClick={()=>repeat(!loop)}>{tr("Petlja")} {loop?'✓':''}</button>
   <button className="alt" onClick={remove}>{tr("Ukloni")}</button>
 </div>
}

function SceneEffect({base,file,levels}){
  const {t:tr}=useLanguage()
 const audio=useRef(null)
 const [url,setUrl]=useState(''),[error,fail]=useState(false)
 useEffect(()=>{
   let live=true,src
   api(base+'/assets/'+file.asset+'/file?revision='+file.revision,'GET',undefined,true)
     .then(blob=>{if(live){src=URL.createObjectURL(blob);setUrl(src)}})
     .catch(()=>{if(live)fail(true)})
   return ()=>{live=false;if(src)URL.revokeObjectURL(src)}
 },[base,file.asset,file.revision])
 useEffect(()=>{audio.current.volume=levels.master*levels.effects/10000},[levels])
 return <>
   <audio ref={audio} src={url||undefined} onError={()=>fail(true)}/>
   <button className="alt" disabled={!url||error} onClick={()=>{
     audio.current.currentTime=0
     audio.current.play().catch(()=>fail(true))
   }}>{file.name}{error?(" "+tr("· nije dostupno")):''}</button>
 </>
}

export default function Soundboard({sessionId,story,base,assets,closePreview,covered}){
  const {t:tr}=useLanguage()
 const {lang}=useLanguage()
 const previousMusic=useRef(100)
 const [editing,edit]=useState(false)
 const files=assets.filter(x=>x.kind==='audio').sort((a,b)=>a.name.localeCompare(b.name,'hr'))
 const [selected,pick]=useState(''),[tracks,set]=useState([]),[epoch,reset]=useState(0)
 const next=useRef(0)
 const [levels,adjust]=useState({master:80,music:100,ambience:100,effects:100,voice:100})
 const choice=files.find(x=>x.asset===selected)||files[0]
 const cues=files.filter(f=>f.links?.some(l=>l.type==='scene'&&l.target===story.current))
 return <section className="collection soundboard" tabIndex={-1}>
  <StatusItem><div className="dmMusic">
    <button className="alt" aria-pressed={levels.music===0}
      aria-label={lang==='en'?'Mute local music':'Utišaj lokalnu glazbu'}
      onClick={()=>{
        if(levels.music)previousMusic.current=levels.music
        adjust({...levels,music:levels.music?0:previousMusic.current})
      }}>♫ {levels.music}%</button>
    <input type="range" min="0" max="100" aria-label={lang==='en'?'Local music volume':'Glasnoća lokalne glazbe'}
      value={levels.music} onChange={e=>{
        const music=Number(e.target.value)
        if(music)previousMusic.current=music
        adjust({...levels,music})
      }}/>
  </div></StatusItem>
  {!!cues.length&&<div className="filters"><strong>{tr("Efekti scene · ovaj uređaj")}</strong>
    {cues.map(f=><SceneEffect key={[base,story.current,f.asset,f.revision,epoch].join('/')} base={base} file={f} levels={levels}/>)}
  </div>}
  <div className="filters"><strong>{tr("Soundboard · Ovaj uređaj")}</strong>
   <button onClick={()=>{closePreview();reset(n=>n+1)}}>{tr("Zaustavi sve")}</button></div>
  <details><summary>{tr("Glasnoća kanala")}</summary>
   <div className="filters">{Object.entries({master:tr("Ukupno"),...channels}).map(([k,v])=>
    <label key={k}>{tr(v)} · {levels[k]}%<input type="range" aria-label={tr(v)} value={levels[k]} onChange={e=>adjust({...levels,[k]:+e.target.value})}/></label>)}</div>
  </details>
  {choice?<div className="filters">
    <select aria-label={tr("Odaberi zvuk")} value={choice.asset} onChange={e=>pick(e.target.value)}>
     {files.map(f=><option key={f.asset} value={f.asset}>{f.name}</option>)}
    </select>
    <button onClick={()=>set([...tracks,{id:next.current++,asset:choice.asset}])}>{tr("Dodaj zvuk")}</button>
  </div>:<p>{tr("Uvezi zvukove u Materijale igre.")}</p>}
  {choice&&<Audience key={choice.asset} file={choice} base={base}/>}
  {choice&&<button className="alt" onClick={()=>{closePreview();edit(!editing)}}>{editing?tr("Zatvori uređivač"):tr("Uredi zvuk")}</button>}
  {editing&&choice&&<ClipEditor key={choice.asset+'-'+choice.revision} base={base} file={choice} epoch={epoch} covered={covered}/>}
  <Mixes sessionId={sessionId} story={story} base={base} files={files} levels={levels} epoch={epoch} editing={editing}/>
  {tracks.map(t=>{
    const file=files.find(f=>f.asset===t.asset)
    return file&&<Track key={t.id+'-'+file.revision} epoch={epoch} base={base} file={file} levels={levels} remove={()=>set(tracks.filter(x=>x.id!==t.id))}/>
  })}
 </section>
}
