import {randomBytes,randomInt} from 'node:crypto'

// Registered only on a fresh rehearsal server, before it begins listening.
export function rehearsal(app,host){
  const preview=host==='127.0.0.1'&&process.argv.includes('--sheet-preview')
  const docCombat=preview&&process.env.DND_DOC_COMBAT==='1'
  const characters=preview&&!docCombat?['DOC','HEX','RIOT','REX-09']:['DOC','HEX']
  const seats=new Map(),tokens=new Set()
  const attempts=new Map()
  let preparing=true
  let renew
  app.addHook('onRequest',async(req,reply)=>{
    if(preparing)return
    const authority=host+':'+app.server.address().port
    if(req.headers.host!==authority||req.headers.origin&&req.headers.origin!=='http://'+authority)
      return reply.code(403).send()
    if(req.url.startsWith('/api/')&&!tokens.has(req.headers.authorization))
      return reply.code(401).send()
  })
  const links={}
  if(preview)for(const id of characters)app.get('/sheet/'+id,async(req,reply)=>reply.header('Cache-Control','no-store').redirect(links[id]))
  app.get('/seat/:code',async(req,reply)=>{
    reply.header('Cache-Control','no-store').header('Referrer-Policy','no-referrer')
    const code=req.params.code
    const seat=seats.get(code)
    if(/^\d{6}$/.test(code)){
      const now=Date.now()
      const recent=(attempts.get(req.ip)||[]).filter(time=>now-time<60000)
      if(recent.length>=8)return reply.code(429).send()
      if(!seat)attempts.set(req.ip,[...recent,now])
    }
    if(!seat||!seat.room&&req.ip!==host)return reply.code(404).send()
    if(req.method==='HEAD')return reply.code(200).send()
    const token=await renew(seat.id,seat.token)
    if(token!==seat.token){
      tokens.delete('Bearer '+seat.token)
      seat.token=token
      tokens.add('Bearer '+token)
    }
    return reply.type('text/html').send(`<!doctype html><meta charset="utf-8"><script>
      sessionStorage.dmToken=${JSON.stringify(seat.token)}
      sessionStorage.removeItem('waitingRoom')
      const room=${JSON.stringify(seat.room)}
      if(room)sessionStorage.waitingRoom=JSON.stringify(room)
      location.replace(${JSON.stringify(preview&&code===links.DOC.slice(6)?(docCombat?'/?dm#doc-combat':'/?dm#doc-sheet'):'/?dm')})
    </script>`)
  })
  return async (renewSeat,showCodes=()=>{})=>{
    renew=renewSeat
    async function call(method,path,token,body){
      const result=await app.inject({method,url:'/api'+path,payload:body,
        headers:{host:'127.0.0.1',...(token?{authorization:'Bearer '+token}:{})}})
      if(result.statusCode>=300)throw Error(method+' '+path+' '+result.statusCode)
      return result.body?result.json():null
    }
    const register=username=>call('POST','/register',null,{username,password:randomBytes(18).toString('hex')})
    const dm=await register('TrialDM')
    const {game}=await call('POST','/games',dm.token,{title:preview?'Neon Saints':'Neon Saints · Wi-Fi proba',roster:'neon-saints'})
    const api=(method,path,data)=>call(method,'/games/'+game+path,dm.token,data)
    function seat({id,token},room=null){
      const code=randomBytes(room?6:16).toString('hex')
      seats.set(code,{id,token,room})
      tokens.add('Bearer '+token)
      return '/seat/'+code
    }
    links.DM=seat(dm)
    const codes={}
    for(const character of characters){
      const player=await register(character)
      await api('PUT','/members/'+player.id,{role:'player'})
      await api('PUT','/characters/'+character+'/owner',{target:player.id})
      links[character]=seat(player,{user:player.id,game,state:'accepted'})
      let short
      do{short=String(randomInt(100000,1000000))}while(seats.has(short))
      seats.set(short,seats.get(links[character].slice('/seat/'.length)))
      codes[character]=short
    }
    const {session}=await api('POST','/sessions',{title:'Proba'})
    await api('PATCH','/sessions/'+session,{action:'start'})
    await api('POST','/story',{action:'followSceneMap',enabled:true,version:(await api('GET','/story')).version,actionId:crypto.randomUUID()})
    if(docCombat){
      const {map}=await call('GET','/games/'+game+'/maps?current=1',seats.get(links.DOC.slice(6)).token)
      const token=map?.tokens.find(t=>t.character==='DOC'&&t.controlled)
      if(token)await api('POST','/maps/'+map.id,{...token,action:'token',version:map.version,policy:'free',actionId:crypto.randomUUID()})
    }
    const audio=await api('GET','/audio')
    if(!preview&&audio.mixes.some(m=>m.id==='mix-ns-start'))
      await api('POST','/audio',{action:'play',mode:'online',version:audio.version,mix:'mix-ns-start'})
    const recovery=process.env.DND_QA_DEATH==='recovery'
    const deadTest=process.env.DND_QA_DEATH==='dead'
    const deathTest=deadTest||recovery||process.env.DND_QA_DEATH==='1'
    if(docCombat||deathTest||process.env.DND_QA_RESISTANCE==='1'){
      const {version}=await api('GET','/combat')
      const ready=await api('POST','/combat',{action:'prepare',version,actionId:crypto.randomUUID(),
        title:docCombat?'DOC · Proba borbe':deathTest?'QA 09-F.105':'QA 09-F.97',participants:[
          {id:'HEX',initiative:18,show:['name']},
          {id:'DOC',initiative:docCombat?20:10,show:deadTest?['name','life']:['name'],resist:docCombat?[]:['fire']}
        ]})
      let state=await api('POST','/combat',{action:'start',version:ready.version,confirm:true,actionId:crypto.randomUUID()})
      if(deathTest){
        for(const command of [
          {action:'configure',target:'DOC',immune:['cold'],weak:['lightning']},
          {action:'damage',target:'DOC',amount:19,type:'normal'},
          {action:'next'},
          {action:'death',target:'DOC',face:deadTest?1:10},
          ...(deadTest?[{action:'next'},{action:'next'},{action:'death',target:'DOC',face:9},{action:'next'}]:[]),
          ...(recovery?[{action:'next'},{action:'next'},{action:'death',target:'DOC',face:20}]:[])
        ])state=await api('POST','/combat',{...command,version:state.version,confirm:true,actionId:crypto.randomUUID()})
      }
    }
    preparing=false
    showCodes(codes)
    return links
  }
}
