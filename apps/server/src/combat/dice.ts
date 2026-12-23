import {randomInt} from 'node:crypto'

export function fail(statusCode=400):never{throw Object.assign(Error('Invalid combat command'),{statusCode})}
export function num(v:unknown,min=0,max=1000000){
 if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)fail()
 return v
}
export function key(v:unknown){
 if(typeof v!=='string'||!/^[-_\p{L}\p{N}]{1,60}$/u.test(v)||Object.hasOwn(Object.prototype,v))fail()
 return v
}
export function parse(formula:unknown,mode:unknown='normal'){
 if(typeof formula!=='string'||formula.length>100)fail()
 const clean=formula.replace(/\s/g,'').toLowerCase()
 const terms=clean.match(/[+-]?[^+-]+/g)
 if(!terms||terms.join('')!==clean||terms.length>12)fail()
 let count=0
 const parsed=terms.map(raw=>{
   const sign=raw.startsWith('-')?-1:1,term=raw.replace(/^[+-]/,'')
   if(/^\d+$/.test(term))return {constant:sign*num(Number(term))}
   const m=/^(\d*)d(\d+)(?:k([hl])(\d+))?$/.exec(term)
   if(!m)fail()
   let n=num(Number(m[1]||1),1,100),high=m[3]!=='l'
   const sides=num(Number(m[2]),2,10000),keep=num(Number(m[4]??n),1,n)
   if(mode!=='normal'){
     if((mode!=='advantage'&&mode!=='disadvantage')||count||n!==1||sides!==20||m[3])fail()
     n=2;high=mode==='advantage'
   }
   count+=n
   return {sign,n,sides,keep,high}
 })
 if(!count||count>100)fail()
 return {parsed,count,formula:clean}
}
export function roll(formula:unknown,mode:unknown='normal',physical?:unknown){
 const {parsed,count,formula:normalized}=parse(formula,mode)
 if(physical!==undefined&&(!Array.isArray(physical)||physical.length!==count))fail()
 let index=0,total=0
 const terms=parsed.map(t=>{
   if(t.constant!==undefined){total+=t.constant;return t}
   const dice=Array.from({length:t.n},()=>Array.isArray(physical)?num(physical[index++],1,t.sides):randomInt(1,t.sides+1))
   const kept=[...dice].sort((a,b)=>t.high?b-a:a-b).slice(0,t.keep)
   total+=t.sign*kept.reduce((a,b)=>a+b,0)
   return {dice,kept,sign:t.sign}
 })
 return {formula:normalized,mode,physical:physical!==undefined,terms,total}
}
