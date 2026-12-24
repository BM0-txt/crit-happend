import {Readable} from 'node:stream'
import * as service from '@vercel/blob'
import {fail} from './media.ts'
import type {Files} from './store.ts'

// The few calls this store makes, so a test can stand in for the service.
export type BlobApi=Pick<typeof service,'put'|'head'|'del'|'get'>

// Asset bytes in a private Vercel Blob store, one object per SHA-256.
export function blobFiles(api:BlobApi=service,prefix='assets/'):Files{
  const path=(hash:string)=>{
    if(!/^[a-f0-9]{64}$/.test(hash))fail(500)
    return prefix+hash
  }
  // Bytes under a hash never change, so a size seen once holds for this
  // instance and repeated reads do not each cost a lookup.
  const sizes=new Map<string,number>()
  async function size(hash:string){
    const known=sizes.get(hash)
    if(known!==undefined)return known
    try{
      const found=await api.head(path(hash))
      sizes.set(hash,found.size)
      return found.size
    }catch(error){
      if(error instanceof service.BlobNotFoundError)return null
      throw error
    }
  }
  async function open(hash:string,range?:string){
    const found=await api.get(path(hash),{access:'private',...(range?{headers:{range}}:{})})
    if(!found?.stream)fail(410)
    return found.stream
  }
  return {
    async put(file,created){
      const existing=await size(file.hash)
      if(existing!==null){
        if(existing!==file.bytes)fail(409)
        return
      }
      const name=path(file.hash)
      created.push(name)
      // Overwriting is allowed because two uploads of one hash carry the same bytes.
      await api.put(name,file.buf,{access:'private',contentType:file.mime,addRandomSuffix:false,allowOverwrite:true,cacheControlMaxAge:31536000})
      sizes.set(file.hash,file.bytes)
    },
    async remove(created){
      if(!created.length)return
      for(const name of created)sizes.delete(name.slice(prefix.length))
      await api.del(created)
    },
    size,
    async read(hash){return Buffer.from(await new Response(await open(hash)).arrayBuffer())},
    async stream(hash,start,end){return Readable.fromWeb(await open(hash,'bytes='+start+'-'+end) as never)},
    // Re-hashing would download the file; the service keeps what it was given, so being there is enough.
    async intact(hash){return await size(hash)!==null}
  }
}
