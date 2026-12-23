import type {FastifyInstance,FastifyRequest} from 'fastify'
import type {Db} from '../storage/db.ts'
import {randomInt} from 'node:crypto'
import {effective,adjust,amounts,bundle,fail,id,ids,int,itemFacts,load,object,root,text,transfer,weight,
 type Box,type Data,type Dict,type State} from './model.ts'

interface Context{
 member:(req:FastifyRequest,dm?:boolean)=>Promise<{id:string,game:string,role:string}>
 atomic:<T>(db:Db,fn:()=>T|Promise<T>)=>Promise<T>
 body:(req:FastifyRequest)=>Data
 syncItems:(game:string,actor:string,version:number,before:Dict<boolean>,after:Dict<boolean>,minutes:number)=>Promise<void>
}
const base='/games/:game/inventory'
// s and version are plain data. view and act read the database, so both are async.
export async function inventory(db:Db,game:string,actor:string,dm:boolean){
 const {s,version}=await load(db,game)
 const one=(sql:string,...args:string[])=>db.prepare(sql).get(...args)
 const sheet=(owner:string)=>one('SELECT * FROM sheets WHERE game_id=? AND id=?',game,owner)
 const dead=async(owner?:string)=>!!owner&&JSON.parse(String((await sheet(owner))?.sheet??'{}')).life==='dead'
 async function controller(owner:string){
   const parent=(await sheet(owner))?.parent_character
   if(!parent)return null
   const d=await one('SELECT controller FROM delegation WHERE game_id=? AND character=?',game,String(parent))
   if(d)return d.controller
   return (await one('SELECT identity_id FROM character_owners WHERE game_id=? AND template_id=?',game,String(parent)))?.identity_id
 }
 async function allowed(k:string){
   const b=s.boxes[root(s,k)]
   if(b.kind==='shared'){
     if(!b.allowed.length)return true
     for(const x of b.allowed)if((await controller(x))===actor)return true
     return false
   }
   return !!b.owner&&(await controller(b.owner))===actor
 }
 function box(v:unknown,kind?:Box['kind']){
   const b=s.boxes[id(v)]
   if(!b)fail(404)
   if(kind&&kind!==b.kind)fail()
   return b
 }
 async function mine(v:unknown,kind?:Box['kind']){
   const b=box(v,kind)
   if(!dm&&(!await allowed(id(v))||await dead(s.boxes[root(s,id(v))].owner)))fail(403)
   return b
 }
 const admin=()=>{if(!dm)fail(403)}
 async function quote(p:State['prices'][string]){
   const world=JSON.parse(String((await one('SELECT world FROM story_state WHERE game_id=?',game))?.world))
   const rep=Number(world.facts?.['reputation.'+p.faction]??0)
   const discount=p.faction&&rep>0?p.discount:0
   return {shop:p.shop,item:p.item,currency:p.currency,buy:Math.max(p.sell,Math.ceil(p.buy*(100-discount)/100)),sell:p.sell}
 }
 async function view(query:Data={}){
   const boxes:Data={},catalog:Data={},offers:Data={},prices:Data={}
   const known=new Set<string>()
   for(const [k,b] of Object.entries(s.boxes)){
     if(!dm&&!await allowed(k))continue
     const {allowed:acl,...rest}=b
     const grams=weight(s,k)
     boxes[k]={...rest,deadOwner:dm&&await dead(b.owner)||undefined,allowed:dm?acl:undefined,grams,overloaded:b.mode!=='off'&&grams>b.capacity}
     for(const i of Object.keys(b.items))known.add(i)
   }
   for(const [k,p] of Object.entries(s.prices)){
     if(!dm&&p.hidden)continue
     known.add(p.item)
     prices[k]=dm?{...p,quote:await quote(p)}:{...(await quote(p)),shopName:box(p.shop).name,stock:box(p.shop).items[p.item]??0}
   }
   for(const [k,o] of Object.entries(s.offers)){
     if(!dm&&!await allowed(o.a)&&!await allowed(o.b))continue
     // Only disclose locks on items the owner has agreed to give.
     const blockedItems=[o.a,o.b].flatMap(side=>{
       if(!o.confirmed[side])return []
       const bag=box(side)
       return Object.keys((side===o.a?o.left:o.right).items)
         .filter(item=>bag.equipped.includes(item)||bag.bound.includes(item))
     })
     offers[k]={...o,confirmed:Object.keys(o.confirmed),blockedItems,unavailable:await dead(box(o.a).owner)||await dead(box(o.b).owner)||undefined}
     for(const i of [...Object.keys(o.left.items),...Object.keys(o.right.items)])known.add(i)
   }
   for(const [k,item] of Object.entries(s.items)){
     if(!dm&&!known.has(k))continue
     if(query.q&&!item.name.toLowerCase().includes(text(query.q).toLowerCase()))continue
     if(query.category&&item.category!==query.category)continue
     const {secret,...shown}=item
     catalog[k]=dm?item:item.identified?shown:{name:item.name,image:item.image,weight:item.weight,identified:false}
   }
   const partners:Dict<string>={}
   for(const [k,b] of Object.entries(s.boxes)){
     if(b.kind==='personal'&&b.owner&&!await dead(b.owner)&&(await sheet(b.owner))?.kind==='pc'&&await controller(b.owner))partners[k]=b.owner
   }
   const claims:Data={}
   for(const [key,targets] of Object.entries(s.requests)){
     if(Object.hasOwn(boxes,key.split(':')[0]))claims[key]={targets,mine:s.votes[key]?.[actor]}
   }
   return {version,claims,partners,boxes,items:catalog,currencies:s.currencies,offers,prices,approval:s.approval,
     crafting:s.crafting,recipes:s.crafting||dm?s.recipes:{},requests:dm?s.requests:undefined,votes:dm?s.votes:undefined}
 }
 async function act(b:Data){
   const action=id(b.action)
   let result:Data={}
   if(action==='settings'){
     admin()
     if(typeof b.approval==='boolean'&&b.approval!==s.approval){
       s.approval=b.approval
       for(const offer of Object.values(s.offers)){offer.confirmed={};offer.approved=false}
     }
     if(typeof b.crafting==='boolean')s.crafting=b.crafting
   }else if(action==='currency'){
     admin()
     s.currencies[id(b.id)]={name:text(b.name,true),symbol:text(b.symbol),icon:text(b.icon),rate:int(b.rate,1,1000000)}
   }else if(action==='item'){
     admin()
     const k=id(b.id),bonus:Dict<number>={}
     if(s.items[k])fail(409)
     for(const [stat,n] of Object.entries(object(b.bonus??{}))){
       if(!['ac','speed','initiative','maxHp'].includes(stat))fail()
       bonus[stat]=int(n,-1000,1000)
     }
     s.items[k]={name:text(b.name,true),description:text(b.description),category:text(b.category),image:text(b.image),
       rarity:text(b.rarity),weight:int(b.weight??0),value:int(b.value??0),identified:b.identified!==false,
       secret:text(b.secret),attune:b.attune===true,bonus,requiredLevel:int(b.requiredLevel??0),
       durability:b.durability===undefined?undefined:int(b.durability),charges:b.charges===undefined?undefined:int(b.charges)}
   }else if(action==='box'){
     admin()
     const k=id(b.id),kind=id(b.kind) as Box['kind']
     if(s.boxes[k]||!['personal','shared','merchant','bag','bank'].includes(kind))fail(409)
     const owner=['personal','merchant','bank'].includes(kind)?id(b.owner):undefined
     if(owner&&!await sheet(owner))fail(404)
     if(kind==='merchant'&&(await sheet(owner!))?.kind!=='npc')fail()
     if(kind==='personal'&&Object.values(s.boxes).some(x=>x.kind===kind&&x.owner===owner))fail(409)
     const parent=kind==='bag'?id(b.parent):undefined
     if(parent&&!['shared','personal'].includes(box(root(s,parent)).kind))fail()
     s.boxes[k]={name:text(b.name,true),kind,owner,parent,allowed:ids(b.allowed??[]),
       capacity:int(b.capacity??1000000000),mode:'off',penalty:0,items:{},money:{},debt:{},bound:[],equipped:[],favorites:[]}
   }else if(action==='limits'){
     admin()
     const target=box(b.box)
     if(b.allowed!==undefined)target.allowed=ids(b.allowed)
     if(b.capacity!==undefined)target.capacity=int(b.capacity)
     if(b.mode!==undefined){
       if(b.mode!=='off'&&b.mode!=='warn'&&b.mode!=='apply')fail()
       target.mode=b.mode
       target.penalty=int(b.penalty??0)
     }
   }else if(action==='grant'){
     admin()
     const target=box(b.box),gift=bundle(b,s)
     if(target.kind==='bank'&&Object.keys(gift.items).length)fail()
     for(const [k,q] of Object.entries(gift.items))adjust(target.items,k,q)
     for(const [k,q] of Object.entries(gift.money))adjust(target.money,k,q)
   }else if(action==='distribute'){
     admin()
     const from=box(b.from),to=box(b.to,'personal'),item=id(b.item),count=int(b.count,1)
     const owner=s.boxes[root(s,id(b.from))].owner
     if(!await dead(owner)||owner!==b.owner||!to.owner||await dead(to.owner)||!s.items[item]||!from.items[item]||count>from.items[item])fail(409)
     from.equipped=from.equipped.filter(k=>k!==item)
     from.bound=from.bound.filter(k=>k!==item)
     transfer(from,to,{items:{[item]:count},money:{}})
   }else if(action==='move'){
     const from=await mine(b.from),to=await mine(b.to)
     if(!dm&&[from,to].some(x=>x.kind==='merchant'))fail(403)
     const part=bundle(b,s)
     if(!dm&&from.kind==='shared'&&Object.keys(part.items).some(item=>s.requests[id(b.from)+':'+item]?.length))fail(409)
     transfer(from,to,part)
   }else if(['equip','bind','favorite','consume','identify','repair'].includes(action)){
     const target=await mine(b.box),k=id(b.item),item=s.items[k]
     if(action==='consume'&&target.kind==='shared'&&!dm)fail(403)
     if(!target.items[k])fail(409)
     if(action==='consume'){
       if(item.charges!==undefined){
         if(!item.charges)fail(409)
         item.charges--
       }else transfer(target,undefined,{items:{[k]:1},money:{}})
     }else if(action==='identify'){admin();item.identified=true}
     else if(action==='repair'){admin();item.durability=int(b.durability)}
     else{
       if(typeof b.on!=='boolean')fail()
       if(action!=='favorite'){
         if(target.kind!=='personal')fail()
         const data=JSON.parse(String((await sheet(target.owner!))?.sheet))
         if(b.on&&(item.requiredLevel>(data.level??0)||item.durability===0))fail(409)
         if(action==='equip'&&b.on&&item.attune&&!target.bound.includes(k))fail(409)
         if(action==='bind'&&(!item.attune||(!b.on&&target.equipped.includes(k))))fail(409)
       }
       const list=action==='equip'?target.equipped:action==='bind'?target.bound:target.favorites
       if(b.on&&!list.includes(k))list.push(k)
       if(!b.on&&list.includes(k))list.splice(list.indexOf(k),1)
     }
   }else if(action==='exchange'){
     const target=await mine(b.box),from=id(b.from),to=id(b.to),n=int(b.amount,1)
     if(!s.currencies[from]||!s.currencies[to]||from===to)fail()
     const value=n*s.currencies[from].rate/s.currencies[to].rate
     if(!Number.isSafeInteger(value))fail(409)
     adjust(target.money,from,-n)
     adjust(target.money,to,value)
   }else if(action==='debt'){
     admin()
     const k=id(b.currency)
     if(!s.currencies[k])fail()
     adjust(box(b.box,'bank').debt,k,int(b.delta,-1000000000))
   }else if(action==='price'){
     admin()
     const shop=id(b.shop),item=id(b.item),currency=id(b.currency)
     box(shop,'merchant')
     if(!s.items[item]||!s.currencies[currency])fail()
     const buy=int(b.buy)
     s.prices[id(b.id)]={shop,item,currency,buy,sell:int(b.sell??0,0,buy),hidden:b.hidden===true,
       faction:text(b.faction),discount:int(b.discount??0,0,100)}
   }else if(action==='buy'||action==='sell'){
     const p=s.prices[id(b.price)]
     if(!p||(!dm&&p.hidden))fail(403)
     const customer=await mine(b.box,'personal'),merchant=box(p.shop,'merchant'),q=int(b.quantity,1)
     const cost=int(q*(await quote(p))[action])
     if(b.total!==cost)fail(409)
     const [seller,buyer]=action==='buy'?[merchant,customer]:[customer,merchant]
     transfer(seller,buyer,{items:{[p.item]:q},money:{}})
     const missing=cost-(buyer.money[p.currency]??0)
     if(missing>0&&action==='buy'&&b.payWith!==undefined){
       const alt=id(b.payWith)
       if(!s.currencies[alt]||alt===p.currency)fail()
       const debit=missing*s.currencies[p.currency].rate/s.currencies[alt].rate
       if(!Number.isSafeInteger(debit)||debit!==b.exchangeCost)fail(409)
       adjust(buyer.money,alt,-debit)
       adjust(buyer.money,p.currency,missing)
     }
     transfer(buyer,seller,{items:{},money:{[p.currency]:cost}})
     result={cost}
   }else if(action==='offer'){
     const k=id(b.id),a=id(b.a),other=id(b.b),old=s.offers[k]
     box(a,'personal');box(other,'personal')
     if(await dead(box(a).owner)||await dead(box(other).owner))fail(409)
     if(a===other||(!dm&&!await allowed(a)&&!await allowed(other)))fail(403)
     if(old&&(old.a!==a||old.b!==other))fail(409)
     const left=bundle(b.left,s),right=bundle(b.right,s)
     if(!dm){
       const visible=new Set(Object.keys(object((await view()).items)))
       for(const item of [...Object.keys(left.items),...Object.keys(right.items)])if(!visible.has(item))fail(400)
     }
     if(![left,right].some(side=>Object.keys(side.items).length||Object.keys(side.money).length))fail()
     s.offers[k]={a,b:other,left,right,confirmed:{},approved:false}
   }else if(['cancel','confirm','approve'].includes(action)){
     const k=id(b.id),o=s.offers[k]
     if(!o)fail(404)
     if(action!=='cancel'&&(await dead(box(o.a).owner)||await dead(box(o.b).owner)))fail(409)
     if(action==='cancel'){
       if(!dm&&!await allowed(o.a)&&!await allowed(o.b))fail(403)
       delete s.offers[k]
     }else{
       if(action==='approve'){admin();o.approved=true}
       else{
         const side=id(b.box)
         if(![o.a,o.b].includes(side)||!await allowed(side))fail(403)
         o.confirmed[side]=actor
       }
       if(o.confirmed[o.a]&&o.confirmed[o.b]&&(!s.approval||o.approved)){
         const left=box(o.a),right=box(o.b)
         for(const side of [o.a,o.b])if((await controller(box(side).owner!))!==o.confirmed[side])fail(409)
         // Debit both sides before either party receives anything.
         transfer(left,undefined,o.left)
         transfer(right,undefined,o.right)
         for(const [target,part] of [[left,o.right],[right,o.left]] as const){
           for(const [i,n] of Object.entries(part.items))adjust(target.items,i,n)
           for(const [i,n] of Object.entries(part.money))adjust(target.money,i,n)
         }
         result={settled:o}
         delete s.offers[k]
       }
     }
   }else if(action==='split'){
     admin()
     const source=box(b.from,'shared'),currency=id(b.currency),targets=ids(b.targets)
     if(!targets.length||!s.currencies[currency])fail()
     const total=source.money[currency]??0,share=Math.floor(total/targets.length)
     for(const k of targets)transfer(source,box(k,'personal'),{items:{},money:{[currency]:share}})
     result={share,remainder:total%targets.length}
   }else if(['request','vote','award','denyRequest'].includes(action)){
     const from=id(b.from),source=box(from,'shared'),item=id(b.item),key=from+':'+item
     if(!dm&&!await allowed(from))fail(403)
     if(!source.items[item]&&action!=='denyRequest')fail(409)
     const requests=s.requests[key] ??= []
     const votes=s.votes[key] ??= {}
     if(action==='denyRequest'){
       admin()
       const target=id(b.to)
       if(!requests.includes(target))fail(409)
       s.requests[key]=requests.filter(k=>k!==target)
       for(const [voter,choice] of Object.entries(votes))if(choice===target)delete votes[voter]
       if(!s.requests[key].length){delete s.requests[key];delete s.votes[key]}
     }else if(action==='request'){
       const target=id(b.to)
       box(target,'personal')
       if(!await allowed(target))fail(403)
       if(!requests.includes(target))requests.push(target)
     }else if(action==='vote'){
       const target=id(b.to)
       if(!requests.includes(target))fail(400)
       votes[actor]=target
     }else{
       admin()
       let target:string
       if(b.method==='random'||b.method==='vote'){
         if(!requests.length)fail(409)
         // Each request is scored once, in order. Nothing is written in between, so a second count would match.
         const scores:number[]=[]
         for(const k of requests){
           let n=0
           for(const [user,v] of Object.entries(votes))if(v===k&&await one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,user))n++
           scores.push(n)
         }
         const best=Math.max(...scores)
         if(b.method==='vote'&&!best)fail(409)
         const candidates=b.method==='random'?requests:requests.filter((_,i)=>scores[i]===best)
         target=candidates[randomInt(candidates.length)]
       }else target=id(b.to)
       transfer(source,box(target,'personal'),{items:{[item]:1},money:{}})
       delete s.requests[key];delete s.votes[key]
       result={winner:target}
     }
   }else if(action==='recipe'){
     admin()
     const inputs=amounts(b.inputs,s.items),outputs=amounts(b.outputs,s.items),tools=ids(b.tools??[])
     if(!Object.keys(inputs).length||!Object.keys(outputs).length||tools.some(k=>!s.items[k]))fail()
     s.recipes[id(b.id)]={name:text(b.name,true),inputs,outputs,tools,skill:text(b.skill),dc:int(b.dc??0,0,100),minutes:int(b.minutes??0)}
   }else if(action==='craft'){
     const target=await mine(b.box,'personal'),recipe=s.recipes[id(b.recipe)]
     if(!s.crafting||!recipe||recipe.tools.some(k=>!target.items[k]||s.items[k].durability===0))fail(409)
     if(recipe.minutes&&!dm)fail(403)
     transfer(target,undefined,{items:recipe.inputs,money:{}})
     const skills=JSON.parse(String((await sheet(target.owner!))?.sheet)).skills??{}
     const modifier=recipe.skill&&Object.hasOwn(skills,recipe.skill)?int(skills[recipe.skill],-1000,1000):0
     const roll=randomInt(1,21),success=roll+modifier>=recipe.dc
     if(success)for(const [k,q] of Object.entries(recipe.outputs))adjust(target.items,k,q)
     result={success,roll,modifier,minutes:recipe.minutes}
   }else fail()
   // Removing a maximum-HP bonus must not leave the sheet above its new limit.
   for(const b of Object.values(s.boxes)){
     if(b.kind!=='personal'||!b.owner)continue
     const data=JSON.parse(String((await sheet(b.owner))?.sheet))
     const max=effective(s,b.owner,data).maxHp??data.maxHp
     if(typeof max==='number'&&(max<1||data.hp>max))fail(409)
   }
   const counts:Dict<number>={}
   for(const [k,target] of Object.entries(s.boxes)){
     root(s,k)
     if(target.kind==='bag'&&weight(s,k)>target.capacity)fail(409)
     for(const [i,n] of Object.entries(target.items)){
       counts[i]=(counts[i]??0)+n
       if(counts[i]>1&&(s.items[i].durability!==undefined||s.items[i].charges!==undefined))fail(409)
     }
   }
   return result
 }
 return {s,version,view,act}
}
export function inventoryRoutes(api:FastifyInstance,db:Db,ctx:Context){
 api.get(base,async req=>{
   const {game,id,role}=await ctx.member(req)
   return (await inventory(db,game,id,role==='dm')).view(req.query as Data)
 })
 api.get(base+'/history',async req=>{
   const {game}=await ctx.member(req,true)
   return (await db.prepare('SELECT * FROM inventory_log WHERE game_id=? ORDER BY version DESC').all(game))
     .map(r=>({...r,entry:JSON.parse(String(r.entry))}))
 })
 api.post(base,{bodyLimit:65536},async req=>ctx.atomic(db,async()=>{
   const {game,id:actor,role}=await ctx.member(req),command=ctx.body(req)
   const {version,s,act,view}=await inventory(db,game,actor,role==='dm')
   const actionId=id(command.actionId)
   if(await db.prepare('SELECT 1 FROM inventory_log WHERE game_id=? AND action_id=?').get(game,actionId))fail(409)
   if(command.version!==version){
     // Two players may confirm the same snapshot. Only the other side's
     // confirmation of this exact offer may have intervened.
     if(command.action!=='confirm'||command.version!==version-1)fail(409)
     const offer=s.offers[id(command.id)]
     const previous=await db.prepare('SELECT entry FROM inventory_log WHERE game_id=? AND version=?').get(game,version)
     if(!offer||!previous)fail(409)
     const last=JSON.parse(String(previous.entry)).command
     const other=command.box===offer.a?offer.b:offer.a
     if(last?.action!=='confirm'||last.id!==command.id||last.box!==other||
        !offer.confirmed[other]||offer.confirmed[id(command.box)])fail(409)
   }
   const before=itemFacts(s),result=await act(command),next=version+1
   const session=await db.prepare("SELECT id FROM sessions WHERE game_id=? AND status='active'").get(game)
   const sessionId=session?String(session.id):null
   if(!(await db.prepare('UPDATE economy SET version=?,state=? WHERE game_id=? AND version=?').run(next,JSON.stringify(s),game,version)).changes)fail(409)
   await db.prepare('INSERT INTO inventory_log(game_id,version,action_id,actor,session_id,entry) VALUES(?,?,?,?,?,?)')
     .run(game,next,actionId,actor,sessionId,JSON.stringify({command,result}))
   if(sessionId)await db.prepare('INSERT INTO events(game_id,session_id,action_id,kind,payload) VALUES(?,?,?,?,?)')
     .run(game,sessionId,'inventory:'+actionId,'inventory.'+command.action,JSON.stringify({actor,version:next}))
   await ctx.syncItems(game,actor,next,before,itemFacts(s),Number(result.minutes??0))
   return {...(await view()),version:next,result:role!=='dm'&&result.settled?{settled:true}:result}
 }))
}
