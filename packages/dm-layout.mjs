export const panels={approvals:'Odobrenja',polls:'Glasanja',combat:'Borba',dice:'Kockice',screen:'Prikaz za igrače',journal:'Dnevnik',party:'Povezani igrači',sessions:'Sesije',script:'Scenarij',prep:'Priprema',group:'Grupa',cast:'Likovi i NPC',map:'Karta'}
export const actions={note:'Zapiši bilješku',npc:'Dodaj NPC',reputation:'Uredi ugled',flag:'Uredi oznaku'}
export const labels={...actions,...panels}
export const ids=Object.keys(panels)
export const defaults={order:ids,hidden:[],stars:['script','dice','note'],keys:{},column:false,compact:['sessions','prep','screen'],scale:100}
const valid=(xs,obj)=>Array.isArray(xs)&&xs.every(x=>typeof x==='string'&&Object.hasOwn(obj,x))&&new Set(xs).size===xs.length
function clean(p){
  if(!p||!valid(p.order,panels)||!valid(p.hidden,panels)||!valid(p.stars,labels))return defaults
  const keys={}
  const groups=Object.fromEntries(Object.entries(p.groups||{}).filter(([id,g])=>Object.hasOwn(panels,id)&&['A','B','C'].includes(g)))
  for(const [id,n] of Object.entries(p.keys||{}))if(Object.hasOwn(labels,id)&&/^[1-9]$/.test(n)&&!Object.values(keys).includes(String(n)))keys[id]=String(n)
  return {keys,...(Object.keys(groups).length?{groups}:{}),column:p.column===true,order:[...new Set([...p.order,...ids])],hidden:p.hidden,stars:p.stars,
    compact:valid(p.compact,panels)?p.compact:defaults.compact,scale:[85,100,115,130].includes(p.scale)?p.scale:100}
}
export function restore(raw){
  const fresh={active:0,spaces:[{name:'Glavni',prefs:clean(raw),past:[],future:[]}]}
  if(!Array.isArray(raw?.spaces)||!raw.spaces.length)return fresh
  const history=xs=>Array.isArray(xs)?xs.slice(-20).map(clean):[]
  const spaces=raw.spaces.filter(s=>typeof s?.name==='string'&&s.name.trim()).map(s=>({
    name:s.name.trim().slice(0,40),prefs:clean(s.prefs),past:history(s.past),future:history(s.future)
  }))
  return spaces.length?{spaces,active:Number.isInteger(raw.active)&&spaces[raw.active]?raw.active:0}:fresh
}
export function revise(space,changes){
  const {past,future,prefs}=space
  if(changes==='undo')return !past.length?space:{...space,prefs:past.at(-1),past:past.slice(0,-1),future:[...future,prefs].slice(-20)}
  if(changes==='redo')return !future.length?space:{...space,prefs:future.at(-1),future:future.slice(0,-1),past:[...past,prefs].slice(-20)}
  return {...space,prefs:{...prefs,...changes},past:[...past,prefs].slice(-20),future:[]}
}

// The transfer format deliberately excludes undo history and browser state.
function same(a,b){
  if(a===b)return true
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
  return Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&same(a[k],b[k]))
}
export function portable(book){
  return {format:'dm-layout-1',active:book.active,spaces:book.spaces.map(s=>({name:s.name,prefs:clean(s.prefs)}))}
}
export function checkedLayout(raw){
  const book=restore(raw)
  if(book.spaces.length>64||!same(raw,portable(book))||new Set(book.spaces.map(s=>s.name.toLocaleLowerCase('hr'))).size!==book.spaces.length)throw Error('Invalid layout')
  return book
}
