import {randomUUID} from 'node:crypto'
import type {Db} from '../storage/db.ts'
import {track} from '../assets/media.ts'
import {seedFile} from './seedFiles.ts'
import type {Files} from '../assets/store.ts'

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

const effectPath=(scene:string,effect:string)=>'Sounds/Sci-Fi sounds/'+effect+'_'+(['free','deal'].includes(scene)?'001':'000')+'.ogg'
// Every sound file a new game can attach, for the manifest and the hosted upload.
export const audioFiles=[...new Set([...Object.values(sources),...scenes.map(([scene,,,,effect])=>effectPath(scene,effect))])]

export async function seedAudio(db:Db,game:string,actor:string,files:Files,created:string[]){
  const cache=new Map<string,string>()
  async function attach(path:string,name:string,cue?:string){
    if(cache.has(path))return cache.get(path)
    // The sound collection is optional: without the file the scene simply has no such sound.
    const file=await seedFile(files,path,created)
    if(!file)return
    const folder=cue?'Neon Saints/Efekti':'Neon Saints/Glazba'
    const old=await db.prepare(`SELECT a.id FROM assets a JOIN asset_versions v ON v.asset=a.id AND v.revision=1
      WHERE a.owner=? AND a.folder=? AND a.name=? AND a.trashed IS NULL AND v.hash=?`).get(actor,folder,name,file.hash)
    const id=old?String(old.id):randomUUID()
    if(!old){
      await db.prepare('INSERT OR IGNORE INTO media_files VALUES(?,?,?)').run(file.hash,file.mime,file.bytes)
      await db.prepare(`INSERT INTO assets(id,owner,kind,name,folder,tags,categories,touched)
        VALUES(?,?,'audio',?,?,'[]','[]',?)`).run(id,actor,name,folder,Date.now())
      await db.prepare('INSERT INTO asset_versions VALUES(?,1,?,?)').run(id,file.hash,Date.now())
    }
    await db.prepare('INSERT INTO game_assets(game_id,asset,revision,audience,links) VALUES(?,?,1,?,?)')
      .run(game,id,cue?'dm':'all',JSON.stringify(cue?[{type:'scene',target:cue}]:[]))
    cache.set(path,id)
    return id
  }
  for(const [scene,title,music,ambience,effect,label] of scenes){
    const mix='mix-ns-'+scene
    let index=0
    for(const key of [music,ambience].filter(Boolean)){
      const path=sources[key]
      const asset=await attach(path,path.split('/').pop()!)
      if(!asset)continue
      if(!index)await db.prepare('INSERT INTO soundscapes VALUES(?,?,?,?,1)').run(game,mix,title,scene)
      const settings=track({channel:key===music?'music':'ambience',volume:key===music?35:22,
        loop:true,fadeIn:1200,fadeOut:1200,crossfade:2000})
      await db.prepare('INSERT INTO sound_tracks VALUES(?,?,?,?,?)').run(game,mix,index++,asset,JSON.stringify(settings))
    }
    await attach(effectPath(scene,effect),label,scene)
  }
  await db.prepare("INSERT OR IGNORE INTO playback VALUES(?,NULL,'tabletop',NULL,1)").run(game)
}
