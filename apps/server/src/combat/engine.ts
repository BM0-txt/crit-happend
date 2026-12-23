import {fail,key,num,roll} from './dice.ts'
import {nextIndex} from '../../../../packages/shared/initiative.js'

export type Data=Record<string,unknown>
type Mode='manual'|'assisted'|'automatic'
export type Effect={name:string,source:string,turns:number,concentration:boolean,ac:number,speed:number,block:boolean,expiresAtStart?:boolean}
export type Unit={
 deathRolls?:{face:number,round:number,turn:number}[],
 id:string,initiative:number,group:string,hidden:boolean,show:string[],hpView:string,
 action:boolean,bonus:boolean,reaction:boolean,moved:number,prepared:string,
 resist:string[],immune:string[],weak:string[],effects:Effect[],
 successes:number,failures:number,stable:boolean,check:number,phase:number,morale:number,
 resources:Record<string,{max:number,left:number,rest:string}>,stance:string
}
export type Fight={
 pendingDamage?:{roll:number,source:string,target:string,amount:number,type:string,session:string}[],
 status:'idle'|'ready'|'active'|'paused'|'ended',title:string,round:number,current:string,
 units:Unit[],modes:Record<string,Mode>,thresholds:number[],undo?:Fight,redo?:Fight,
 stats:{damage:number,healed:number,turns:number},outcome?:string
}
export const initial=():Fight=>({status:'idle',title:'',round:0,current:'',units:[],
 modes:{initiative:'automatic',damage:'assisted',effects:'automatic',death:'automatic',rest:'automatic'},
 thresholds:[25,50,75],stats:{damage:0,healed:0,turns:0}})
export function obj(v:unknown):Data{
 if(!v||typeof v!=='object'||Array.isArray(v))fail()
 return v as Data
}
function list(v:unknown){
 if(!Array.isArray(v)||v.length>100)fail()
 return v.map(key)
}
export function settings(f:Fight,b:Data){
 const modes=b.modes===undefined?{}:obj(b.modes)
 for(const k of Object.keys(modes))if(!Object.hasOwn(f.modes,k))fail()
 for(const k of Object.keys(f.modes)){
   const mode=modes[k]??b.preset??f.modes[k]
   if(mode!=='manual'&&mode!=='automatic'&&mode!=='assisted')fail()
   f.modes[k]=mode
 }
 if(b.thresholds!==undefined){
   if(!Array.isArray(b.thresholds)||b.thresholds.length!==3)fail()
   const [a,c,d]=b.thresholds.map(v=>num(v,1,99))
   if(a>=c||c>=d)fail()
   f.thresholds=[a,c,d]
 }
}
export function configure(u:Unit,b:Data){
 if(b.hidden!==undefined){
   if(typeof b.hidden!=='boolean')fail()
   u.hidden=b.hidden
 }
 if(b.hpView!==undefined){
   if(!['none','exact','band'].includes(String(b.hpView)))fail()
   u.hpView=String(b.hpView)
 }
 if(b.show!==undefined)u.show=list(b.show)
 if(b.initiative!==undefined)u.initiative=num(b.initiative,-10000)
 if(b.morale!==undefined)u.morale=num(b.morale,0,100)
 if(b.phase!==undefined)u.phase=num(b.phase,0,200)
 if(b.stance!==undefined)u.stance=key(b.stance)
 for(const k of ['resist','immune','weak'] as const)if(b[k]!==undefined)u[k]=list(b[k])
 if(b.resources!==undefined){
   u.resources={}
   for(const [name,value] of Object.entries(obj(b.resources))){
     const v=obj(value),max=num(v.max,1)
     if(v.rest!=='short'&&v.rest!=='long')fail()
     u.resources[key(name)]={max,left:num(v.left??max,0,max),rest:v.rest}
   }
 }
}
export function add(f:Fight,b:Data,modifier:number){
 const id=key(b.id),group=b.group===undefined?'':key(b.group)
 if(f.units.some(u=>u.id===id)||f.units.length>=100)fail(409)
 const existing=group?f.units.find(u=>u.group===group):undefined
 if(!existing&&b.initiative===undefined&&f.modes.initiative==='manual')fail(409)
 const initiative=existing?.initiative??(b.initiative===undefined?roll('d20').total+modifier:num(b.initiative,-10000))
 const u:Unit={id,group,initiative,hidden:false,show:[],hpView:'none',action:true,bonus:true,reaction:true,moved:0,
 prepared:'',resist:[],immune:[],weak:[],effects:[],successes:0,failures:0,stable:false,check:0,phase:0,morale:25,
 resources:{},stance:'active'}
 configure(u,{...b,initiative})
 f.units.push(u)
 f.units.sort((a,b)=>b.initiative-a.initiative)
}
export function unit(f:Fight,id:unknown){
 return f.units.find(u=>u.id===key(id))??fail(404)
}
export function release(f:Fight,id:string){
 for(const u of f.units)u.effects=u.effects.filter(e=>!e.concentration||e.source!==id)
 unit(f,id).check=0
}
export function effect(f:Fight,u:Unit,b:Data){
 const source=unit(f,b.source).id,name=key(b.name)
 const original=u.effects.find(e=>e.source===source&&e.name===name)
 u.effects=u.effects.filter(e=>e.source!==source||e.name!==name)
 if(b.remove===true)return
 const concentration=b.concentration===true
 if(concentration&&f.units.some(t=>t.effects.some(e=>e.source===source&&e.concentration&&e.name!==name)))release(f,source)
 u.effects.push({source,name,turns:num(b.turns,1,10000),concentration,...(original?.expiresAtStart?{expiresAtStart:true}:{}),
   ac:num(b.ac??0,-100,100),speed:num(b.speed??0,-1000,1000),block:b.block===true})
}
export function next(f:Fight,life:(u:Unit)=>unknown){
 const i=f.units.findIndex(u=>u.id===f.current)
 if(i<0)fail(409)
 const index=nextIndex(f.units,i,life)
 if(index<0)fail(409)
 const previous=f.units[i]
 if(f.modes.effects!=='manual')previous.effects=previous.effects.filter(e=>e.expiresAtStart||--e.turns>0)
 if(index<=i)f.round++
 const u=f.units[index]
 f.current=u.id
 if(f.modes.effects!=='manual'){
   for(const target of f.units)target.effects=target.effects.filter(e=>!e.expiresAtStart||e.source!==u.id||--e.turns>0)
 }
 f.stats.turns++
 Object.assign(u,{action:true,bonus:true,reaction:true,moved:0,prepared:''})
}
export function damage(u:Unit,b:Data,manual:boolean){
 const type=key(b.type??'normal')
 let amount=num(b.amount)
 if(!manual){
   // Critical dice are supplied separately so flat bonuses are never doubled.
   if(b.critical===true)amount+=num(b.extraDice)
   if(u.immune.includes(type))amount=0
   else{
     if(u.resist.includes(type))amount=Math.floor(amount/2)
     if(u.weak.includes(type))amount*=2
   }
 }
 return amount
}
export function vitals(f:Fight,u:Unit,s:Data,b:Data):Data{
 const action=b.action,hp=num(s.hp),max=num(s.maxHp,1),temp=num(s.tempHp??0)
 if(s.life==='archived'||(s.life==='dead'&&action!=='revive'))fail(409)
 if(action==='damage'){
   const amount=damage(u,b,f.modes.damage==='manual')
   const lost=Math.max(0,amount-temp),left=Math.max(0,hp-lost)
   if(!amount)return {hp}
   f.stats.damage+=Math.min(hp,lost)+Math.min(temp,amount)
   if(f.units.some(t=>t.effects.some(e=>e.source===u.id&&e.concentration)))u.check=Math.max(u.check,10,Math.floor(amount/2))
   if(!left){
     if(hp>0)u.deathRolls=[]
     release(f,u.id)
     u.stable=false
     if(!hp)u.failures+=b.critical===true?2:1
   }
   return {hp:left,tempHp:Math.max(0,temp-amount),life:left?'alive':lost-hp>=max||u.failures>=3?'dead':'unconscious'}
 }
 if(action==='temp')return {tempHp:Math.max(temp,num(b.amount))}
 if(action==='heal'||action==='revive'){
   if(action==='revive'&&s.life!=='dead')fail(409)
   const left=Math.min(max,hp+num(b.amount,1))
   f.stats.healed+=left-hp
   Object.assign(u,{stable:false,successes:0,failures:0})
   return {hp:left,life:'alive'}
 }
 if(hp||u.stable)fail(409)
 if(action==='stabilize')u.stable=true
 else{
   const face=num(b.face,1,20)
   if(face===20)return vitals(f,u,s,{action:'heal',amount:1})
   if(face>=10)u.successes++
   else u.failures+=face===1?2:1
   if(u.successes>=3)u.stable=true
 }
 if(u.stable){u.successes=0;u.failures=0}
 return {life:u.failures>=3?'dead':'unconscious'}
}
