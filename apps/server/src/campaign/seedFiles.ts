import {existsSync,readFileSync} from 'node:fs'
import {root} from '../root.ts'
import {decode} from '../assets/media.ts'
import type {Files} from '../assets/store.ts'

export type SeedEntry={hash:string,mime:string,bytes:number,kind:string}
export const manifestPath='campaigns/neon-saints/seed.json'
const manifests=new Map<string,Record<string,SeedEntry>>()
function manifest(base:URL){
  let known=manifests.get(base.href)
  if(!known){
    const url=new URL(manifestPath,base)
    known=existsSync(url)?JSON.parse(readFileSync(url,'utf8')) as Record<string,SeedEntry>:{}
    manifests.set(base.href,known)
  }
  return known
}

// A campaign file for a new game. The local server reads it from the project
// folder and stores it. The hosted server does not carry the sound folders:
// its build uploads them once, so a game needs only what the manifest says
// about the file, provided the store really has it.
export async function seedFile(files:Files,path:string,created:string[],base:URL=root):Promise<SeedEntry|null>{
  const url=new URL(path,base)
  if(existsSync(url)){
    const file=decode(readFileSync(url).toString('base64'))
    await files.put(file,created)
    return file
  }
  const known=manifest(base)[path]
  return known&&await files.size(known.hash)===known.bytes?known:null
}
