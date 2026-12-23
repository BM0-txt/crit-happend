type Data=Record<string,unknown>
type Fields=Record<string,string|number|boolean>
type Rule={key:string,op:'eq'|'gte'|'lte'|'missing',value?:string|number|boolean}
type Effect={key:string,set?:string|number|boolean,add?:number}
type Node={
 surprise?:boolean,mapId?:string,itemIds?:string[],speaker?:string,title:string,public?:boolean,text?:string,notes?:string,chapter?:string,parent?:string,from?:string,
 to?:string,mode?:'auto'|'notify'|'manual',when?:Rule[],effects?:Effect[],deadline?:number
}
export type Entry={id:string,kind:string,def:Node}
export type World={
 followSceneMap?:boolean,
 returnScene?:string,facts:Fields,visits:Record<string,number>,done:string[],clock:{
 enabled:boolean,paused:boolean,minute:number,speed:number,dayLength:number,sunrise:number,sunset:number,
 months:number[]
 }}
export const init=():World=>({facts:{},visits:{},done:[],clock:{enabled:false,paused:false,minute:0,
 speed:1,dayLength:1440,sunrise:360,sunset:1080,months:[31,28,31,30,31,30,31,31,30,31,30,31]}})
export function reject(statusCode=400):never{throw Object.assign(Error('Invalid story action'),{statusCode})}
export function key(v:unknown):string{
 if(typeof v!=='string'||!/^[-\p{L}\p{N}_:.]{1,120}$/u.test(v)||Object.hasOwn(Object.prototype,v))reject()
 return v
}
function obj(v:unknown):v is Data{return !!v&&typeof v==='object'&&!Array.isArray(v)}
function only(v:Data,names:string[]){
 if(Object.keys(v).some(k=>!names.includes(k)))reject()
}
function int(v:unknown,min=0,max=1e9):v is number{
 return typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max
}
function scalar(v:unknown){
 return typeof v==='boolean'||int(v,-1e9)||typeof v==='string'&&v.length<=1000
}
function fact(v:unknown,write=false){
 const k=key(v)
 if(!/^(flag|location|reputation|relationship|item|roll|quest)\..+/.test(k)
    &&(write||!(/^(scene|time|daylight|npc\..+|decision\..+|visited\..+)$/.test(k))))reject()
 return k
}
export function effects(v:unknown):Effect[]{
 if(!Array.isArray(v)||v.length>100)reject()
 for(const e of v){
   if(!obj(e))reject()
   only(e,['key','set','add'])
   const k=fact(e.key,true)
   if(('set'in e)===('add'in e))reject()
   if('add'in e?!int(e.add,-1e9):!scalar(e.set))reject()
   if(/^(reputation|relationship|roll)\./.test(k)&&'set'in e&&!int(e.set,-1e9))reject()
 }
 return v
}
export function definition(v:unknown):Node{
 if(!obj(v))reject()
 if('speaker'in v)key(v.speaker)
 if('mapId'in v)key(v.mapId)
 if('itemIds'in v){
   if(!Array.isArray(v.itemIds)||v.itemIds.length>100||new Set(v.itemIds).size!==v.itemIds.length)reject()
   v.itemIds.forEach(key)
 }
 if('surprise'in v&&typeof v.surprise!=='boolean')reject()
 only(v,['surprise','mapId','itemIds','speaker','title','text','public','notes','chapter','parent','from','to','mode','when','effects','deadline'])
 if(typeof v.title!=='string'||!v.title.trim()||v.title.length>200)reject()
 for(const k of ['text','notes','chapter'])if(k in v&&(typeof v[k]!=='string'||v[k].length>16000))reject()
 for(const k of ['from','to','parent'])if(k in v)key(v[k])
 if('public'in v&&typeof v.public!=='boolean')reject()
 if('mode'in v&&v.mode!=='manual'&&v.mode!=='notify'&&v.mode!=='auto')reject()
 if('deadline'in v&&!int(v.deadline))reject()
 if('effects'in v)effects(v.effects)
 if('when'in v){
   if(!Array.isArray(v.when)||v.when.length>100)reject()
   for(const r of v.when){
     if(!obj(r))reject()
     only(r,['key','op','value'])
     fact(r.key)
     if(r.op==='missing'){if('value'in r)reject()}
     else if(r.op==='eq'){if(!scalar(r.value))reject()}
     else if((r.op!=='lte'&&r.op!=='gte')||!int(r.value,-1e9))reject()
   }
 }
 return v as Node
}
export function changeClock(w:World,v:unknown){
 if(!obj(v))reject()
 only(v,['enabled','paused','minute','speed','dayLength','sunrise','sunset','months'])
 const c={...w.clock,...v}
 if(typeof c.enabled!=='boolean'||typeof c.paused!=='boolean'||!int(c.minute)||!int(c.speed,1,1000)||
    !int(c.dayLength,2,100000)||!int(c.sunrise,0,c.dayLength-1)||!int(c.sunset,c.sunrise+1,c.dayLength)||
    !Array.isArray(c.months)||!c.months.length||c.months.length>100||!c.months.every(m=>int(m,1,1000)))reject()
 w.clock=c
}
export function calendar(c:World['clock']){
 if(!c.enabled)return null
 const days=Math.floor(c.minute/c.dayLength),yearLength=c.months.reduce((a,b)=>a+b,0)
 let month=0,day=days%yearLength
 while(day>=c.months[month])day-=c.months[month++]
 const minute=c.minute%c.dayLength
 return {year:Math.floor(days/yearLength)+1,month:month+1,day:day+1,minute,daylight:minute>=c.sunrise&&minute<c.sunset}
}
export const isScene=(node:Entry)=>node.kind==='scene'||node.kind==='ending'
export function engine(world:World,start:string,nodes:Map<string,Entry>,life:Map<string,string>){
 let scene=start
 const fired:string[]=[]
 function value(k:string){
   if(k==='scene')return scene
   if(k==='time')return world.clock.enabled?world.clock.minute:undefined
   if(k==='daylight')return calendar(world.clock)?.daylight
   if(k.startsWith('decision.'))return world.done.includes(k.slice(9))
   if(k.startsWith('visited.'))return world.visits[k.slice(8)]??0
   if(k.startsWith('npc.'))return life.get(k.slice(4))
   return world.facts[k]
 }
 function ready(n:Entry){
   if(!isScene(n)&&world.done.includes(n.id))return false
   if(n.def.from&&scene!==n.def.from)return false
   if(n.def.deadline!==undefined&&world.clock.enabled&&world.clock.minute>=n.def.deadline)return false
   return matches(n.def.when)
 }
 function matches(rules:Rule[]=[]){
   return rules.every(r=>{
     const x=value(r.key)
     if(r.op==='missing')return x===undefined
     if(r.op==='eq')return x===r.value
     return typeof x==='number'&&(r.op==='gte'?x>=Number(r.value):x<=Number(r.value))
   })
 }
 function apply(changes:Effect[]){
   for(const e of changes){
     if(e.add!==undefined){
       const old=world.facts[e.key]??0
       if(typeof old!=='number'||!int(old+e.add,-1e9))reject(409)
       world.facts[e.key]=old+e.add
     }else world.facts[e.key]=e.set!
   }
 }
 function fire(n:Entry,override=false){
   if(!override&&!ready(n))reject(409)
   if(isScene(n)){
     if(n.def.surprise){
       if(!world.returnScene&&scene!==n.id)world.returnScene=scene
     }else delete world.returnScene
     scene=n.id
     world.visits[scene]=(world.visits[scene]??0)+1
   }else{
     if(world.done.includes(n.id))reject(409)
     world.done.push(n.id)
   }
   apply(n.def.effects??[])
   fired.push(n.id)
   if(n.def.to){
     const target=nodes.get(n.def.to)
     if(!target||!isScene(target)||isScene(n))reject(409)
     fire(target,override)
   }
 }
 function advance(minutes:unknown){
   const c=world.clock
   if(!c.enabled||c.paused)reject(409)
   if(!int(minutes,1)||!int(c.minute+c.speed*minutes))reject()
   c.minute+=c.speed*minutes
 }
 function resume(){
   const origin=world.returnScene
   if(!origin||!nodes.has(origin)||!nodes.get(scene)?.def.surprise)reject(409)
   // Resume a suspended scene without replaying entry effects or counting another visit.
   scene=origin
   delete world.returnScene
 }
 function automatic(){
   // Every automatic event is single-use, even when effects form a cycle.
   const pending=[...nodes.values()].filter(n=>n.kind==='event'&&n.def.mode==='auto')
   for(;;){
     const next=pending.find(ready)
     if(!next)return
     fire(next)
   }
 }
 return {resume,ready,matches,advance,automatic,apply,fire,fired,current:()=>scene}
}
