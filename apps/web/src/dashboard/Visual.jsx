import {movementRange,MovementOverlay} from './MovementOverlay.jsx'
import {useLanguage} from '../language.jsx'
import React,{useEffect,useId,useState} from 'react'
import {api} from './api.js'
import MapViewport from './MapViewport.jsx'
import TokenControls from './TokenControls.jsx'
import ObjectControls from './ObjectControls.jsx'
import {DrawTools,Mark} from './DrawTools.jsx'
import {MeasureTools,MeasureOverlay,previewMeasurement} from './Measure.jsx'
import {FogControls,FogOverlay,rectangle} from './FogControls.jsx'

export function ImageView({base,image,dm}){
  const {t:tr}=useLanguage()
  const [url,set]=useState(null)
  useEffect(()=>{
    let stopped=false,link
    api(base+(image.background||'/assets/'+image.asset+'/file?revision='+image.revision),'GET',undefined,true)
      .then(blob=>{if(!stopped){link=URL.createObjectURL(blob);set(link)}})
      .catch(()=>{if(!stopped)set(false)})
    return ()=>{stopped=true;if(link)URL.revokeObjectURL(link)}
  },[base,image.asset,image.revision,image.background])
  return url?<img src={url} alt={dm?tr("Privatna karta"):tr("Prikaz za grupu")} style={{width:'100%',height:'100%',objectFit:'contain'}}/>:<span>{url===false?tr("Slika nije dostupna."):tr("Učitavanje slike…")}</span>
}
export function Visual({base,visual,dm=false,interactive=false,refreshMap,playerControls,initialMove=null,movement,modern=false}){
  const {t:tr}=useLanguage()
  const [tool,setTool]=useState('')
  const {lang}=useLanguage()
  const toolBar=React.useRef(null)
  const [plan,stage]=useState(initialMove)
  const tabbed=modern&&!!refreshMap
  const activeTool=plan?(plan.draw?'draw':plan.fog?'fog':plan.measure?'measure':plan.object?'object':'tokens'):tool
  React.useLayoutEffect(()=>{
    const bar=toolBar.current
    if(!bar)return
    const panel=bar.closest('[data-work=map]')
    if(!activeTool){if(panel)panel.scrollTop=0;return}
    const options=bar.nextElementSibling
    if(options)options.scrollTop=0
    if(panel&&panel.scrollHeight>panel.clientHeight)
      panel.scrollTop+=bar.getBoundingClientRect().top-panel.getBoundingClientRect().top-6
  },[activeTool,!!plan,tabbed])
  const [destination,aim]=useState(null)
  const [origin,anchor]=useState(null)
  const [trail,trace]=useState([])
  function begin(next){stage(next);aim(null);anchor(null);trace([])}
  const [selection,select]=useState(null)
  const id=useId().replace(/[^a-zA-Z0-9]/g,'')
  const map=visual?.map
  const mover=movement&&!movement.disabled&&map&&plan?.version===map.version&&map.tokens.find(t=>t.controlled&&t.character===movement.id&&t.id===plan.id)
  const range=React.useMemo(()=>movementRange(map,mover,movement?.remaining),[map,mover,movement?.remaining])
  if(!visual)return null
  const {image,map:m}=visual
  const picture=m?.background?<ImageView key={m.background} base={base} image={m}/>:
    image&&<ImageView dm={dm} key={image.asset+':'+image.revision} base={base} image={image}/>
  if(!m)return <div style={{maxHeight:'70vh',display:'grid',gridTemplateRows:'minmax(0,1fr)'}}>{picture}</div>
  const pendingCount=tabbed?Object.keys(m.editor?.pending||{}).length:0
  const points=[...m.objects,...m.tokens]
  const keys=points.map((p,i)=>JSON.stringify([i<m.objects.length,p.id,p.title,p.label,p.x,p.y,i]))
  const active=keys.indexOf(selection)
  const toggle=i=>select(active===i?null:keys[i])
  const point=points[active]
  const editing=(refreshMap||playerControls)&&plan&&!plan.interact&&plan.version===m.version
  const result=editing&&plan.measure?previewMeasurement(m,plan.shape,origin,destination,tr):null
  const draft=editing&&plan.draw&&origin&&destination?{...plan,points:plan.kind==='free'?trail:
    ['ping','text'].includes(plan.kind)?[destination]:[origin,destination]}:null
  function target(e){
    const matrix=e.currentTarget.ownerSVGElement.getScreenCTM()
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse())
    const cell=p.x>=0&&p.x<m.width&&p.y>=0&&p.y<m.height?{x:Math.floor(p.x),y:Math.floor(p.y)}:null
    if(e.type==='pointerdown')anchor(cell)
    if(plan?.kind==='free'&&cell){
      if(e.type==='pointerdown')trace([cell])
      else trace(old=>old.length>=129||old.at(-1)?.x===cell.x&&old.at(-1)?.y===cell.y?old:[...old,cell])
    }
    aim(cell)
  }
  return <>
    {tabbed&&<nav ref={toolBar} className="mapTools" aria-label={lang==='en'?'DM map tools':'DM alati karte'}>
      {Object.entries(lang==='en'?{tokens:'Tokens',object:'Objects',draw:'Drawing',measure:'Measure',fog:'Fog'}:
        {tokens:'Tokeni',object:'Objekti',draw:'Crtanje',measure:'Mjerenje',fog:'Magla'}).map(([key,label])=>
        <button key={key} className="alt" aria-pressed={activeTool===key} disabled={!!plan}
          onClick={()=>setTool(tool===key?'':key)}>{label}{key==='tokens'&&pendingCount>0?' · '+pendingCount:''}</button>)}
    </nav>}
    <div className={tabbed?'mapOptions':undefined} hidden={tabbed&&!activeTool} style={tabbed?undefined:{display:'contents'}}>
    {(!tabbed||activeTool==='draw')&&(refreshMap||playerControls)&&(!plan||plan.draw)&&<DrawTools base={base} map={m} dm={dm} plan={plan} begin={begin} draft={draft}/>}
    {!plan?.draw&&playerControls?.({plan,begin,destination,range})}
    {(!tabbed||activeTool==='fog')&&refreshMap&&(!plan||plan.fog)&&<FogControls base={base} map={m} refresh={refreshMap} plan={plan} begin={begin} box={rectangle(origin,destination)}/>}
    {(!tabbed||activeTool==='measure')&&refreshMap&&(!plan||plan.measure)&&<MeasureTools map={m} plan={plan} begin={begin}/>}
    {(!tabbed||activeTool==='tokens')&&refreshMap&&!plan?.draw&&!plan?.measure&&!plan?.fog&&!plan?.object&&<TokenControls base={base} map={m} refresh={refreshMap} plan={plan} destination={destination} begin={begin}/>}
    {(!tabbed||activeTool==='object')&&refreshMap&&(!plan||plan.object)&&<ObjectControls base={base} map={m} selected={m.objects[active]} plan={plan} destination={destination} begin={begin} refresh={refreshMap}/>}
    </div>
    <MapViewport interactive={interactive} style={{position:'relative',aspectRatio:m.width+'/'+m.height,background:'#080d19',maxHeight:'75vh',margin:'auto'}}>
      {picture}
      <svg aria-label={dm?tr("Karta DM-a"):tr("Karta grupe")} role="img" viewBox={'0 0 '+m.width+' '+m.height} style={{position:'absolute',inset:0,width:'100%',height:'100%'}}>
        <defs><pattern id={id} width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="#9ab4d6" strokeOpacity=".45" strokeWidth=".04"/></pattern></defs>
        {m.fog&&Object.entries(m.cells).map(([k,v])=>{const [x,y]=k.split(',');return <rect key={k} x={x} y={y} width="1" height="1" fillOpacity={m.background?.12:1} fill={v==='visible'?'#30556b':'#1b2b42'}/>})}
        {m.grid==='square'&&<rect width="100%" height="100%" fill={'url(#'+id+')'}/>}
        {mover&&<MovementOverlay token={mover} range={range} destination={destination}/>}
        {points.map((p,i)=><g key={i} onClick={interactive?()=>toggle(i):undefined} style={interactive?{cursor:"pointer"}:undefined} transform={'translate('+(p.x+.5)+' '+(p.y+.5)+')'}>
          <circle r=".42" fill={p.dead?'#242433':i<m.objects.length?'#ffd080':'#59ead6'} stroke={p.dead?'#ff9b9b':'none'} strokeWidth=".04"/>
          <text y={p.dead?'.21':'.16'} fontSize={p.dead?'.65':'.48'} textAnchor="middle" fill={p.dead?'#fff':'#101426'}>{p.dead?'☠':i+1}</text>
        </g>)}
        {point&&<circle cx={point.x+.5} cy={point.y+.5} r=".46" fill="none" stroke="white" strokeWidth=".08" pointerEvents="none"/>}
        {m.marks?.map((mark,i)=><Mark key={mark.id||i} mark={mark}/>)}
        {editing&&<>
          {plan.draw?draft&&<Mark mark={draft}/>:plan.measure?<MeasureOverlay result={result} shape={plan.shape} a={origin} b={destination}/>:
            plan.fog?<FogOverlay editor={m.editor} viewer={plan.viewer} box={rectangle(origin,destination)}/>:
            !mover&&destination&&<rect {...destination} width="1" height="1" fill="#42faff55" stroke="white" strokeWidth=".08"/>}
          <rect width={m.width} height={m.height} fill="transparent" style={{cursor:'crosshair'}}
            onPointerDown={e=>{e.stopPropagation();if(e.isPrimary&&e.button===0){e.currentTarget.setPointerCapture(e.pointerId);target(e)}}}
            onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)&&e.isPrimary)target(e)}}
            onPointerUp={e=>{if(e.isPrimary&&e.button===0)target(e)}}
            onPointerCancel={()=>aim(null)}/>
        </>}
      </svg>
    </MapViewport>
    {result&&<p role="status">{result.text}</p>}
    {interactive&&points.length>0&&<p role="status">{point?
      (active+1)+'. '+(point.title||point.label||tr("Oznaka"))+' - Stupac '+(point.x+1)+(tr(", redak")+" ")+(point.y+1):
      tr("Odaberi oznaku na karti ili u popisu. Ponovni odabir uklanja isticanje.")}</p>}
    <ol>{points.map((p,i)=><li key={i}>{p.dead&&<span>☠ {tr('Mrtav')} · </span>}{interactive?
      <button className={active===i?'':'alt'} aria-pressed={active===i} onClick={()=>toggle(i)}>{p.title||p.label||tr("Oznaka")}</button>:
      p.title||p.label||tr("Oznaka")}</li>)}</ol>
    {m.fog&&<small>{tr("Svijetla polja su vidljiva, tamnija istražena.")} {!m.background&&tr("Pozadina je skrivena.")}</small>}
  </>
}
export function VisualPicker({base,draft,set}){
  const {t:tr}=useLanguage()
  const [options,list]=useState([]),[status,say]=useState('')
  const [source,choose]=useState('')
  async function load(){
    say("Učitavanje…")
    try{
      const [assets,maps]=await Promise.all([api(base+'/assets'),api(base+'/maps')])
      const items=[...assets.filter(a=>a.kind==='image'&&a.audience==='all').map(a=>['image:'+a.asset,(tr("Slika ·")+" ")+a.name]),...maps.map(m=>['map:'+m.id,(tr("Karta ·")+" ")+m.title])]
      list(items);choose(items[0]?.[0]||'');say(items.length?'':tr("Nema slika podijeljenih sa svima ni karata."))
    }catch{say("Popis nije dostupan.")}
  }
  async function preview(){
    say("Učitavanje…")
    try{
      const visual=await api(base+'/story/screen/preview','POST',{source})
      set(d=>({...d,source,visual}));say('')
    }catch{say("Pregled nije dostupan. Provjeri prava dijeljenja i maglu karte.")}
  }
  return <fieldset disabled={status==="Učitavanje…"}>
    <legend>{tr("Slike i karte")}</legend>
    <button className="alt" onClick={load}>{tr("Učitaj slike i karte")}</button>
    {!!options.length&&<><select aria-label={tr("Izvor prikaza")} value={source} onChange={e=>choose(e.target.value)}>{options.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      <button onClick={preview}>{tr("Dodaj u pregled")}</button></>}
    {draft.visual&&<button onClick={()=>set(({title,text})=>({title,text}))}>{tr("Ukloni prilog")}</button>}
    <p role="status">{tr(status)}</p>
  </fieldset>
}
