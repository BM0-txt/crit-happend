import type {DatabaseSync} from 'node:sqlite'

export type Data=Record<string,unknown>
export type Dict<T>=Record<string,T>
export type Bundle={items:Dict<number>,money:Dict<number>}
export type Box=Bundle & {
 name:string,kind:'personal'|'shared'|'merchant'|'bag'|'bank',owner?:string,parent?:string,
 allowed:string[],capacity:number,mode:'off'|'warn'|'apply',penalty:number,
 equipped:string[],bound:string[],favorites:string[],debt:Dict<number>
}
export type Item={
 name:string,description:string,category:string,image:string,rarity:string,
 weight:number,value:number,identified:boolean,secret:string,attune:boolean,
 bonus:Dict<number>,durability?:number,charges?:number,requiredLevel:number
}
export type Offer={a:string,b:string,left:Bundle,right:Bundle,confirmed:Dict<string>,approved:boolean}
export type State={
 boxes:Dict<Box>,items:Dict<Item>,currencies:Dict<{name:string,symbol:string,icon:string,rate:number}>,
 offers:Dict<Offer>,approval:boolean,crafting:boolean,
 prices:Dict<{shop:string,item:string,currency:string,buy:number,sell:number,hidden:boolean,faction:string,discount:number}>,
 recipes:Dict<{name:string,inputs:Dict<number>,outputs:Dict<number>,tools:string[],skill:string,dc:number,minutes:number}>,
 votes:Dict<Dict<string>>,requests:Dict<string[]>
}
export function fail(statusCode=400):never{throw Object.assign(Error('Invalid inventory action'),{statusCode})}
export function id(v:unknown){
 if(typeof v!=='string'||!/^[-_a-zA-Z0-9]{1,60}$/.test(v)||Object.hasOwn(Object.prototype,v))fail()
 return v
}
export function text(v:unknown,required=false){
 if(v===undefined&&!required)return ''
 if(typeof v!=='string'||v.length>3000||(required&&!v.trim()))fail()
 return v
}
export function int(v:unknown,min=0,max=1000000000){
 if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)fail()
 return v
}
export function object(v:unknown):Data{
 if(!v||typeof v!=='object'||Array.isArray(v))fail()
 return v as Data
}
export function ids(v:unknown){
 if(!Array.isArray(v)||v.length>200)fail()
 return [...new Set(v.map(id))]
}
export function amounts(v:unknown,catalog:Dict<unknown>){
 const result:Dict<number>={}
 for(const [k,q] of Object.entries(object(v))){
   if(!catalog[id(k)])fail()
   result[k]=int(q,1)
 }
 return result
}
export function bundle(v:unknown,s:State){
 const b=object(v)
 return {items:amounts(b.items??{},s.items),money:amounts(b.money??{},s.currencies)}
}
export function load(db:DatabaseSync,game:string){
 const row=db.prepare('SELECT * FROM economy WHERE game_id=?').get(game)
 if(!row)fail(404)
 const s:State={boxes:{},items:{},currencies:{},offers:{},approval:false,crafting:false,
   prices:{},recipes:{},votes:{},requests:{},...JSON.parse(String(row.state))}
 return {s,version:Number(row.version)}
}
export function root(s:State,box:string){
 let k=box
 for(let depth=0;depth<=20;depth++){
   const b=s.boxes[k]
   if(!b)fail(404)
   if(!b.parent)return k
   k=b.parent
 }
 return fail(409)
}
export function weight(s:State,k:string,depth=0):number{
 if(depth>20)fail(409)
 let total=0
 for(const [item,q] of Object.entries(s.boxes[k].items))total+=s.items[item].weight*q
 for(const [child,box] of Object.entries(s.boxes))if(box.parent===k)total+=weight(s,child,depth+1)
 return int(total,0,Number.MAX_SAFE_INTEGER)
}
export function adjust(map:Dict<number>,k:string,delta:number){
 const next=(map[k]??0)+delta
 if(next<0||next>1e9||!Number.isSafeInteger(next))fail(409)
 if(next===0)delete map[k]
 else map[k]=next
}
export function transfer(from:Box,to:Box|undefined,b:Bundle){
 for(const [item,q] of Object.entries(b.items)){
   if(from.bound.includes(item)||from.equipped.includes(item))fail(409)
   if(to?.kind==='bank')fail()
   adjust(from.items,item,-q)
   if(!from.items[item])from.favorites=from.favorites.filter(k=>k!==item)
   if(to)adjust(to.items,item,q)
 }
 for(const [currency,q] of Object.entries(b.money)){
   adjust(from.money,currency,-q)
   if(to)adjust(to.money,currency,q)
 }
}
export function bonuses(s:State,owner:string){
 const result:Dict<number>={}
 for(const [k,b] of Object.entries(s.boxes)){
   if(b.owner!==owner||b.kind!=='personal')continue
   for(const item of b.equipped){
     const def=s.items[item]
     if(def.durability===0||!def.identified)continue
     for(const [stat,n] of Object.entries(def.bonus))result[stat]=(result[stat]??0)+n
   }
   if(b.mode==='apply'&&weight(s,k)>b.capacity)result.speed=(result.speed??0)-b.penalty
 }
 return result
}
export function effective(s:State,owner:string,sheet:Data){
 const result:Data={}
 for(const [stat,n] of Object.entries(bonuses(s,owner))){
   if(typeof sheet[stat]==='number')result[stat]=Math.max(0,sheet[stat]+n)
 }
 return result
}
export function itemFacts(s:State){
 const facts:Dict<boolean>={}
 for(const item of Object.keys(s.items))facts['item.'+item]=false
 for(const [k,b] of Object.entries(s.boxes)){
   const top=s.boxes[root(s,k)]
   if(top.kind!=='personal'&&top.kind!=='shared')continue
   for(const item of Object.keys(b.items)){
     facts['item.'+item]=true
     if(top.owner)facts['item.'+top.owner+'.'+item]=true
   }
 }
 return facts
}
