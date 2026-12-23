// Construct after authentication. Persist only this identity's permitted view, never a bearer token.
export function reconnect({game,user,request,characters=[],storage=localStorage,events=window,onChange=()=>{}}){
 const key='dnd.recovery.'+JSON.stringify([game,user])
 const root='/games/'+encodeURIComponent(game)
 const read=()=>JSON.parse(storage.getItem(key)??'{"queue":[],"notes":[],"sheets":{}}')
 let running,closed=false,retry,debounce
 function write(state){
   if(closed)return
   storage.setItem(key,JSON.stringify(state))
   onChange(state)
 }
 function queue(kind,id,version,value){
   if(closed||!['draft','note'].includes(kind)||typeof id!=='string'||!id||id==='.'||id==='..'||
     !Number.isSafeInteger(version)||version<0||typeof value!=='string')throw Error('Neispravna izmjena')
   const state=read()
   const previous=state.queue.find(x=>x.kind===kind&&x.id===id)
   if(previous?.conflict&&previous.version===version)throw Error('Potrebno je razriješiti sukob')
   state.queue=state.queue.filter(x=>x!==previous)
   state.queue.push({kind,id,version,value})
   write(state)
   clearTimeout(debounce)
   debounce=setTimeout(sync,600)
 }
 async function refresh(){
   const data=await request('GET',root+'/recovery')
   if(closed)return
   const state=read()
   state.notes=data.entries
   state.drafts=data.drafts
   state.run=data.run
   state.checkpoint=data.checkpoint
   state.sheets={}
   write(state)
   for(const id of characters){
     try{
       const sheet=await request('GET',root+'/characters/'+encodeURIComponent(id))
       if(closed)return
       const next=read()
       next.sheets[id]=sheet
       write(next)
     }catch(e){if(![403,404].includes(e.status))throw e}
   }
 }
 async function flush(){
   await refresh()
   let changed=false
   for(const item of read().queue){
     if(closed||item.conflict)continue
     const id=encodeURIComponent(item.id)
     let result
     try{
       result=item.kind==='draft'?
         await request('PUT',root+'/drafts/'+id,{version:item.version,content:item.value}):
         await request('POST',root+'/journal/'+id+'/reconcile',{action:'merge',version:item.version,changes:{text:item.value}})
     }catch(e){
       if(![400,403,404,409].includes(e.status))throw e
       result={saved:false,status:e.status}
     }
     if(closed)return
     const latest=read(),current=latest.queue.find(x=>x.kind===item.kind&&x.id===item.id)
     if(!current||current.version!==item.version)continue
     if(result.saved===false)current.conflict=result
     else{
       changed=true
       if(current.value===item.value)latest.queue=latest.queue.filter(x=>x!==current)
       else current.version=result.version
     }
     write(latest)
   }
   if(changed&&!closed)await refresh()
 }
 function sync(){
   if(closed)return
   if(running)return running
   clearTimeout(retry)
   running=flush().catch(e=>{
     if(closed)return
     if([401,403,404].includes(e.status)){
       const state=read()
       write({queue:state.queue,notes:[],sheets:{},accessDenied:true})
     }else retry=setTimeout(sync,5000)
   }).finally(()=>{
     running=null
     const state=read()
     if(!closed&&!retry&&!state.accessDenied&&state.queue.some(x=>!x.conflict))retry=setTimeout(sync,600)
   })
   retry=undefined
   return running
 }
 events.addEventListener('online',sync)
 function close(clear=false){
   closed=true
   clearTimeout(retry)
   clearTimeout(debounce)
   events.removeEventListener('online',sync)
   if(clear)storage.removeItem(key)
 }
 return {queue,sync,read,close}
}
