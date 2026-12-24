import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {BlobNotFoundError} from '@vercel/blob'
import {blobFiles} from '../apps/server/src/assets/blob.ts'

// An in-memory stand-in for the service, counting calls.
function fake(){
  const objects=new Map(),calls={put:0,head:0,del:0,get:0}
  return {objects,calls,api:{
    async put(name,body,options){calls.put++;assert.equal(options.access,'private');objects.set(name,{body:Buffer.from(body),type:options.contentType});return {pathname:name}},
    async head(name){calls.head++;const found=objects.get(name);if(!found)throw new BlobNotFoundError();return {pathname:name,size:found.body.length}},
    async del(names){calls.del++;for(const name of names)objects.delete(name)},
    async get(name,options){
      calls.get++
      const found=objects.get(name)
      if(!found)return null
      const range=/^bytes=(\d+)-(\d+)$/.exec(options.headers?.range??'')
      const bytes=range?found.body.subarray(Number(range[1]),Number(range[2])+1):found.body
      return {statusCode:200,stream:new Response(bytes).body,headers:new Headers(),blob:{pathname:name,size:found.body.length}}
    }
  }}
}
const stored=text=>{const buf=Buffer.from(text);return {buf,mime:'image/png',hash:createHash('sha256').update(buf).digest('hex'),bytes:buf.length,kind:'image'}}
const collect=async stream=>{const parts=[];for await(const part of stream)parts.push(part);return Buffer.concat(parts).toString()}

test('blob store keeps one object per hash, reads ranges and takes back what a failed change created',async()=>{
  const {objects,calls,api}=fake(),files=blobFiles(api),file=stored('0123456789')
  assert.equal(await files.size(file.hash),null)
  assert.equal(await files.intact(file.hash),false)
  const created=[]
  await files.put(file,created)
  assert.deepEqual(created,['assets/'+file.hash])
  assert.equal(objects.get('assets/'+file.hash).type,'image/png')
  // The same bytes again create nothing and are not uploaded twice.
  const again=[]
  await files.put(file,again)
  assert.deepEqual(again,[])
  assert.equal(calls.put,1)
  assert.equal(await files.size(file.hash),10)
  assert.equal(await files.intact(file.hash),true)
  assert.equal((await files.read(file.hash)).toString(),'0123456789')
  assert.equal(await collect(await files.stream(file.hash,2,4)),'234')
  // A present size is remembered: only the three lookups before the upload reached the service.
  assert.equal(calls.head,3)
  await files.remove(created)
  assert.equal(objects.size,0)
  assert.equal(await files.size(file.hash),null)
  await files.remove([])
  assert.equal(calls.del,1)
})

test('blob store refuses a bad hash, a size clash and a missing object',async()=>{
  const {objects,api}=fake(),files=blobFiles(api),file=stored('abcdef')
  await assert.rejects(files.size('../secret'),{statusCode:500})
  objects.set('assets/'+file.hash,{body:Buffer.from('other'),type:'image/png'})
  await assert.rejects(files.put(file,[]),{statusCode:409})
  await assert.rejects(files.read(stored('missing').hash),{statusCode:410})
})
