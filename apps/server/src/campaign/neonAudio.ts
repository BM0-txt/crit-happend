import {existsSync,readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import type {DatabaseSync} from 'node:sqlite'
import {decode,storeFile,track} from '../assets/media.ts'

const sources:Record<string,string>={
  moon:'Music/Cyberpunk/Cyberpunk Moonlight Sonata v2.mp3',
  rain:'Music/Ambiance/Dark_Rainy_Night(ambience).ogg',
  code:'Music/Cyberpunk/Lines of Code.mp3',
  forest:'Music/Forest/GameMusic_ForestTheme_24.mp3',
  factory:'Music/Ambiance/Factory.ogg',
  lab:'Music/Cyberpunk/high tech lab.flac',
  orbit:'Music/Fight/Orbital Colossus.mp3'
}
// Scene, DM title, music, ambience, single-use sound and its button label.
const scenes:string[][]=[
  ['start','Kiša nad barom','moon','rain','doorOpen','Vrata bara'],
  ['street','Mokri asfalt','code','rain','impactMetal','Pad sanduka'],
  ['club','Podij Crnog Orhideja','orbit','','doorClose','Vrata VIP prostora'],
  ['dream','Šuma u snu','forest','','forceField','Ulazak u viziju'],
  ['static','Povratak Teti Static','moon','','computerNoise','Čitanje čipa'],
  ['tunnel','Servisni tunel','code','factory','engineCircular','Pokretanje strojeva'],
  ['core','Puls jezgre','','lab','spaceEngineLow','Puls Vrtlara'],
  ['destroy','Gašenje jezgre','moon','factory','explosionCrunch','Slom jezgre'],
  ['free','Prvo jutro','forest','rain','forceField','Oslobađanje'],
  ['deal','Helixov potpis','code','lab','computerNoise','Potvrda ugovora']
]

export function seedAudio(db:DatabaseSync,game:string,actor:string,dir:string,created:string[]){
  const cache=new Map<string,string>()
  function attach(path:string,name:string,cue?:string){
    if(cache.has(path))return cache.get(path)
    const url=new URL('../../../../'+path,import.meta.url)
    // The local sound collection is optional on another installation.
    if(!existsSync(url))return
    const file=decode(readFileSync(url).toString('base64'))
    const folder=cue?'Neon Saints/Efekti':'Neon Saints/Glazba'
    const old=db.prepare(`SELECT a.id FROM assets a JOIN asset_versions v ON v.asset=a.id AND v.revision=1
      WHERE a.owner=? AND a.folder=? AND a.name=? AND a.trashed IS NULL AND v.hash=?`).get(actor,folder,name,file.hash)
    const id=old?String(old.id):randomUUID()
    storeFile(dir,file,created)
    if(!old){
      db.prepare('INSERT OR IGNORE INTO media_files VALUES(?,?,?)').run(file.hash,file.mime,file.bytes)
      db.prepare(`INSERT INTO assets(id,owner,kind,name,folder,tags,categories,touched)
        VALUES(?,?,'audio',?,?,'[]','[]',?)`).run(id,actor,name,folder,Date.now())
      db.prepare('INSERT INTO asset_versions VALUES(?,1,?,?)').run(id,file.hash,Date.now())
    }
    db.prepare('INSERT INTO game_assets(game_id,asset,revision,audience,links) VALUES(?,?,1,?,?)')
      .run(game,id,cue?'dm':'all',JSON.stringify(cue?[{type:'scene',target:cue}]:[]))
    cache.set(path,id)
    return id
  }
  for(const [scene,title,music,ambience,effect,label] of scenes){
    const mix='mix-ns-'+scene
    let index=0
    for(const key of [music,ambience].filter(Boolean)){
      const path=sources[key]
      const asset=attach(path,path.split('/').pop()!)
      if(!asset)continue
      if(!index)db.prepare('INSERT INTO soundscapes VALUES(?,?,?,?,1)').run(game,mix,title,scene)
      const settings=track({channel:key===music?'music':'ambience',volume:key===music?35:22,
        loop:true,fadeIn:1200,fadeOut:1200,crossfade:2000})
      db.prepare('INSERT INTO sound_tracks VALUES(?,?,?,?,?)').run(game,mix,index++,asset,JSON.stringify(settings))
    }
    const variant=['free','deal'].includes(scene)?'001':'000'
    attach('Sounds/Sci-Fi sounds/'+effect+'_'+variant+'.ogg',label,scene)
  }
  db.prepare("INSERT OR IGNORE INTO playback VALUES(?,NULL,'tabletop',NULL,1)").run(game)
}
