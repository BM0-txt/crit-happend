import {useEffect,useState} from 'react'
import {api} from './api.js'

export function useGameSync(game,isDM,setBoard){
  const [status,setStatus]=useState('')
  useEffect(()=>{
    if(!game)return
    let stopped=false,socket,retry,timer,mapTimer,sceneTimer,attempt=0,sequence=0
    const base='/games/'+game
    async function combat(){
      const seq=++sequence
      try{
        const next=await api(base+'/combat')
        if(!stopped&&seq===sequence)setBoard(old=>old?.base===base&&next.version>old.combat.version?{...old,combat:next}:old)
      }catch{/* The authenticated dashboard polls also check membership. */}
    }
    function refresh(){
      if(timer||stopped)return
      timer=setTimeout(()=>{
        timer=null
        window.dispatchEvent(new Event('game-refresh'))
        if(isDM)combat()
      },100)
    }
    function disconnect(){
      clearTimeout(retry)
      if(socket){
        socket.onopen=socket.onmessage=socket.onclose=null
        socket.close()
        socket=null
      }
    }
    function offline(){
      disconnect()
      setStatus('offline')
    }
    function online(){
      disconnect()
      attempt=0
      connect()
      refresh()
    }
    function connect(){
      if(!navigator.onLine)return offline()
      if(stopped)return
      setStatus('connecting')
      socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/game-sync')
      socket.onopen=()=>socket.send(JSON.stringify({game,token:sessionStorage.dmToken}))
      socket.onmessage=e=>{
        if(stopped)return
        if(e.data==='scene-refresh'){
          clearTimeout(mapTimer)
          mapTimer=null
          window.dispatchEvent(new Event('map-refresh'))
          // Give the map request a head start before downloading scene tracks.
          clearTimeout(sceneTimer)
          sceneTimer=setTimeout(()=>window.dispatchEvent(new Event('audio-refresh')),100)
          return
        }
        if(e.data==='audio-refresh'){
          clearTimeout(sceneTimer)
          window.dispatchEvent(new Event('audio-refresh'))
          return
        }
        if(e.data==='map-refresh'){
          if(!mapTimer)mapTimer=setTimeout(()=>{
            mapTimer=null
            window.dispatchEvent(new Event('map-refresh'))
          },50)
          return
        }
        if(e.data==='ready'){attempt=0;setStatus('live')}
        refresh()
      }
      socket.onclose=()=>{
        if(stopped)return
        setStatus('polling')
        retry=setTimeout(connect,Math.min(15000,1000*2**attempt++))
      }
    }
    window.addEventListener('offline',offline)
    window.addEventListener('online',online)
    connect()
    const fallback=isDM?setInterval(combat,5000):null
    window.addEventListener('focus',refresh)
    return ()=>{stopped=true;clearTimeout(timer);clearTimeout(mapTimer);clearTimeout(sceneTimer);clearInterval(fallback);disconnect();window.removeEventListener('offline',offline);window.removeEventListener('online',online);window.removeEventListener('focus',refresh)}
  },[game,isDM,setBoard])
  return game?status:''
}
