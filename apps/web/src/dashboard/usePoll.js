import {useEffect,useState} from 'react'
export function usePoll(read,key,delay=5000,keepOnDisconnect=false,extraEvent=null){
  const [data,setData]=useState(null)
  const [failure,setFailure]=useState(null)
  const [revision,setRevision]=useState(0)
  useEffect(()=>{
    const update=()=>setRevision(v=>v+1)
    const offline=()=>setFailure(503)
    window.addEventListener('game-refresh',update)
    if(extraEvent)window.addEventListener(extraEvent,update)
    window.addEventListener('online',update)
    if(keepOnDisconnect)window.addEventListener('offline',offline)
    return ()=>{
      window.removeEventListener('game-refresh',update)
      if(extraEvent)window.removeEventListener(extraEvent,update)
      window.removeEventListener('online',update)
      window.removeEventListener('offline',offline)
    }
  },[keepOnDisconnect,extraEvent])
  useEffect(()=>{setData(null);setFailure(null)},[key])
  useEffect(()=>{
    let stopped=false,timer
    async function tick(){
      try{
        const result=await read()
        if(!stopped){setFailure(null);setData(result)}
      }catch(err){
        if(!stopped){
          const disconnected=err instanceof TypeError||err?.name==='TimeoutError'
          if(!keepOnDisconnect||!disconnected)setData(null)
          setFailure(Number(err)||500)
        }
      }finally{
        if(!stopped)timer=setTimeout(tick,delay)
      }
    }
    tick()
    return ()=>{stopped=true;clearTimeout(timer)}
  },[key,revision,delay,keepOnDisconnect])
  return [data,failure,()=>setRevision(v=>v+1)]
}
