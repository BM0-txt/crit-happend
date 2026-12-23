export type Sheet=Record<string,unknown>
export type Access='dm'|'owner'|'all'
export function object(v:unknown):v is Sheet{
  return !!v && typeof v==='object' && !Array.isArray(v)
}
const text=(v:unknown)=>typeof v==='string' && v.length<=4000
const integer=(v:unknown,min:number,max=1000000)=>typeof v==='number' && Number.isInteger(v) && v>=min && v<=max
const words=(v:unknown)=>Array.isArray(v)&&v.length<=200&&v.every(text)
const choice=(...values:string[])=>(v:unknown)=>typeof v==='string'&&values.includes(v)
const map=(v:unknown,valid:(value:unknown)=>boolean)=>object(v)&&Object.keys(v).length<=200&&Object.values(v).every(valid)

const fields:Record<string,(v:unknown)=>boolean>={
  nickname:v=>typeof v==='string'&&!!v.trim()&&v.length<=60,
  name:text,portrait:text,description:text,className:text,species:text,background:text,
  rules:choice('2014','2024','homebrew'),level:v=>integer(v,1,1000),xp:v=>integer(v,0,1e9),
  hp:v=>integer(v,0),maxHp:v=>integer(v,1),tempHp:v=>integer(v,0),
  ac:v=>integer(v,0),speed:v=>integer(v,0),initiative:v=>integer(v,-10000),
  stats:v=>object(v)&&Object.keys(v).length===6&&['str','dex','con','int','wis','cha'].every(k=>integer(v[k],0,1000)),
  skills:v=>map(v,n=>integer(n,-1000,1000)),abilities:words,spells:words,proficiencies:words,
  injuries:words,decisions:words,goals:words,items:words,conditions:words,
  life:choice('alive','unconscious','dead','archived'),
  personality:text,motivation:text,secrets:words,dialogue:words,factions:words,knowledge:words,
  encounters:words,schedule:words,relationships:v=>map(v,text),
  difficulty:text,group:text,phases:words,behavior:text,side:choice('ally','neutral','hostile'),
  roundsRemaining:v=>integer(v,0),dmNotes:text
}
const hidden=new Set(['dmNotes','secrets','motivation','behavior','relationships','schedule','knowledge','dialogue','phases'])
export function visibility(sheet:Sheet,key:string):Access{
  if(key==='dmNotes'||key==='visibility'||!Object.hasOwn(fields,key))return 'dm'
  const config=sheet.visibility
  if(object(config)&&Object.hasOwn(config,key))return config[key] as Access
  return hidden.has(key)?'dm':'owner'
}
export function validate(sheet:Sheet,fail:(status:number)=>never,limit?:number){
  for(const [key,value] of Object.entries(sheet)){
    if(key==='visibility'){
      if(!object(value)||Object.entries(value).some(([field,access])=>
        !Object.hasOwn(fields,field)||field==='dmNotes'||!choice('all','owner','dm')(access)))fail(400)
    }else if(!Object.hasOwn(fields,key)||!fields[key](value))fail(400)
  }
  if(typeof sheet.hp==='number'&&typeof sheet.maxHp==='number'&&sheet.hp>(limit??sheet.maxHp))fail(400)
  if(JSON.stringify(sheet).length>100000)fail(400)
}
export function project(sheet:Sheet,dm:boolean,privateAccess:boolean){
  if(dm)return sheet
  return Object.fromEntries(Object.entries(sheet).filter(([key])=>{
    const access=visibility(sheet,key)
    return access==='all'||(access==='owner'&&privateAccess)
  }))
}
