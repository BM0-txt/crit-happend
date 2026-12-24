import {createHash} from 'node:crypto'
import {createReadStream,lstatSync,mkdirSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import type {Readable} from 'node:stream'
import {decode,filePath,rollback,storeFile} from './media.ts'

export type Stored=ReturnType<typeof decode>
// Where asset bytes live, addressed by their SHA-256. The local server keeps
// them in a folder; the hosted one keeps them in object storage.
export interface Files{
  // Stores the bytes unless they are already there. What this call created is
  // added to `created`, so a failed transaction can take it back with remove().
  put(file:Stored,created:string[]):Promise<void>
  remove(created:string[]):Promise<void>
  // Size in bytes, or null when the file is missing.
  size(hash:string):Promise<number|null>
  read(hash:string):Promise<Buffer>
  // Bytes start to end, both inclusive.
  stream(hash:string,start:number,end:number):Promise<Readable>
  // Whether the stored bytes still match the hash.
  intact(hash:string):Promise<boolean>
  // Object storage only: a permit for a browser to send these bytes straight to
  // the store, and a way to drop an upload that was not what it claimed to be.
  grant?(hash:string,bytes:number):Promise<{pathname:string,token:string}>
  discard?(hash:string):Promise<void>
}

export function diskFiles(dir:string):Files{
  mkdirSync(dir,{recursive:true})
  const size=async(hash:string)=>{
    const stat=lstatSync(filePath(dir,hash),{throwIfNoEntry:false})
    return stat?.isFile()?stat.size:null
  }
  const read=(hash:string)=>readFile(filePath(dir,hash))
  return {
    async put(file,created){storeFile(dir,file,created)},
    async remove(created){rollback(created)},
    size,read,
    async stream(hash,start,end){return createReadStream(filePath(dir,hash),{start,end})},
    async intact(hash){
      return await size(hash)!==null&&createHash('sha256').update(await read(hash)).digest('hex')===hash
    }
  }
}
