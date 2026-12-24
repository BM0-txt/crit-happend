import {readFileSync} from 'node:fs'
import {root} from '../root.ts'
import {randomUUID} from 'node:crypto'
import type {Db} from '../storage/db.ts'
import {initial} from '../maps/geometry.mjs'
import {decode} from '../assets/media.ts'
import type {Files} from '../assets/store.ts'

type Plan=[string,string,number,number,string[],[number,number,string][]]
const entrances:Record<string,[number,number]>={
  bar:[16,15],street:[5,13],club:[16,19],station:[15,14]
}
const plans:Plan[]=[
  ['bar','Posljednja stanica',36,24,['start','static'],[
    [16,17,'Glavni ulaz'],[15,5,'Šank Tete Static'],[23,10,'Pozornica'],[30,6,'Stražnja prostorija']]],
  ['street','Ulica ispred Crnog Orhideja',32,18,['street'],[
    [5,10,'Razbijeni sanduk'],[10,12,'Trag Mirtha'],[21,5,'Ulaz u klub']]],
  ['club','Crni Orhidej',36,24,['club'],[
    [16,21,'Glavni ulaz'],[5,10,'Šank'],[16,10,'Plesni podij'],[16,4,'DJ pult'],[25,10,'VIP prostor'],[29,4,'Servisni prolaz']]],
  ['station','Podzemna postaja',32,18,['tunnel','core'],[
    [15,16,'Ulaz u postaju'],[4,5,'Kontrolna soba'],[15,8,'Jezgra'],[27,4,'Laboratorij']]]
]

export async function seedMaps(db:Db,game:string,actor:string,files:Files|undefined,created:string[]){
  const links=new Map<string,string>()
  for(const [id,title,width,height,scenes,points] of plans){
    const state=initial({width,height,kind:'battle',fog:false})
    const [x,y]=entrances[id]
    const tokens=Object.fromEntries(['DOC','HEX','REX-09','RIOT'].map((character,i)=>[
      'pc-'+character,{character,label:character,x:x-1+2*(i%2),y:y-2*Math.floor(i/2),
        size:1,rotation:0,policy:'approval',hidden:false,assignedOnly:true}
    ]))
    const objects=Object.fromEntries(points.map(([x,y,title],i)=>['poi'+i,{
      x,y,title,description:'',notes:'',state:'idle',layer:'dm',hidden:true,blocked:false,
      requires:null,link:null,event:null,dc:null
    }]))
    let asset=null
    if(files){
      const source=new URL('campaigns/neon-saints/maps/'+id+'.png',root)
      const file=decode(readFileSync(source).toString('base64'))
      await files.put(file,created)
      asset=randomUUID()
      await db.prepare('INSERT OR IGNORE INTO media_files VALUES(?,?,?)').run(file.hash,file.mime,file.bytes)
      await db.prepare(`INSERT INTO assets(id,owner,kind,name,folder,tags,categories,touched)
        VALUES(?,?,'image',?,'Neon Saints/Maps','[]','[]',?)`).run(asset,actor,title,Date.now())
      await db.prepare('INSERT INTO asset_versions VALUES(?,1,?,?)').run(asset,file.hash,Date.now())
      await db.prepare("INSERT INTO game_assets(game_id,asset,revision,audience) VALUES(?,?,1,'all')").run(game,asset)
    }
    await db.prepare('INSERT INTO maps(game_id,id,title,asset,state) VALUES(?,?,?,?,?)')
      .run(game,id,title,asset,JSON.stringify({...state,objects,tokens,assignedOnly:true}))
    for(const scene of scenes)links.set(scene,id)
  }
  return links
}
