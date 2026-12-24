import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {BlobNotFoundError} from '@vercel/blob'
import {fixture} from './api-fixture.mjs'
import {blobFiles} from '../apps/server/src/assets/blob.ts'

// An in-memory object store. A browser upload is a direct write to `objects`.
function service(){
  const objects=new Map(),permits=[]
  const api={
    async put(name,body){objects.set(name,Buffer.from(body));return {pathname:name}},
    async head(name){const found=objects.get(name);if(!found)throw new BlobNotFoundError();return {pathname:name,size:found.length}},
    async del(names){for(const name of names)objects.delete(name)},
    async get(name){const found=objects.get(name);return found?{statusCode:200,stream:new Response(found).body,headers:new Headers(),blob:{pathname:name,size:found.length}}:null}
  }
  return {objects,permits,files:blobFiles(api,'assets/',async options=>{permits.push(options);return 'permit-'+permits.length})}
}
// The smallest thing the server takes for a WAV file: the signature and a full-length header.
const wav=text=>Buffer.concat([Buffer.from('RIFF'),Buffer.alloc(4),Buffer.from('WAVE'),Buffer.alloc(32),Buffer.from(text)])
const sha=buf=>createHash('sha256').update(buf).digest('hex')
const named=(buf,name)=>({name,folder:'Music',categories:['music'],hash:sha(buf),bytes:buf.length})

async function setup(t,files){
  const f=fixture(t,files),{call}=f
  const dm=await call('POST','/register',null,{username:'dm',password:'password one'})
  const other=await call('POST','/register',null,{username:'other',password:'password two'})
  const {game}=await call('POST','/games',dm,{title:'Upload'})
  return {...f,dm,other,base:'/games/'+game+'/assets'}
}

test('browser sends bytes to the store and the server accepts only what it can verify',async t=>{
  const {objects,permits,files}=service(),{call,db,dm,other,base}=await setup(t,files)
  assert.equal((await call('GET','/config')).upload,'direct')
  const song=wav('song'),entry=named(song,'song.wav')
  // Only the DM of the game gets a permit, and only for a well-formed hash and a sane size.
  await call('POST',base+'/uploads',other,{files:[{hash:entry.hash,bytes:entry.bytes}]},403)
  await call('POST',base+'/uploads',dm,{files:[{hash:'../x',bytes:20}]},400)
  await call('POST',base+'/uploads',dm,{files:[{hash:entry.hash,bytes:49*1024*1024}]},400)
  const [grant]=await call('POST',base+'/uploads',dm,{files:[{hash:entry.hash,bytes:entry.bytes}]})
  assert.deepEqual(grant,{hash:entry.hash,present:false,pathname:'assets/'+entry.hash,token:'permit-1'})
  assert.equal(permits[0].pathname,'assets/'+entry.hash)
  assert.equal(permits[0].maximumSizeInBytes,entry.bytes)
  assert.equal(permits[0].allowOverwrite,false)
  assert.equal(permits[0].addRandomSuffix,false)
  assert.ok(permits[0].validUntil>Date.now()&&permits[0].validUntil<=Date.now()+15*60_000)
  // A preview needs no bytes anywhere.
  const [preview]=await call('POST',base+'/import',dm,{files:[entry],commit:false})
  assert.equal(preview.hash,entry.hash)
  assert.equal(preview.attached,false)
  // A commit before the upload is refused and writes nothing.
  await call('POST',base+'/import',dm,{files:[entry],commit:true},409)
  assert.equal(db.prepare('SELECT count(*) n FROM assets').get().n,0)
  objects.set(grant.pathname,song)
  const [done]=await call('POST',base+'/import',dm,{files:[entry],commit:true})
  assert.equal(done.kind,'audio')
  assert.equal(done.mime,'audio/wav')
  assert.equal(done.bytes,song.length)
  const listed=await call('GET',base,dm)
  assert.equal(listed.length,1)
  assert.equal(db.prepare('SELECT bytes FROM media_files WHERE hash=?').get(entry.hash).bytes,song.length)
  // The same bytes again need no second upload.
  const [again]=await call('POST',base+'/uploads',dm,{files:[{hash:entry.hash,bytes:entry.bytes}]})
  assert.deepEqual(again,{hash:entry.hash,present:true})
  await call('POST',base+'/uploads',dm,{files:[{hash:entry.hash,bytes:entry.bytes+1}]},409)
})

test('an upload that is not what it claimed is removed, a checked file is never removed',async t=>{
  const {objects,files}=service(),{call,db,dm,base}=await setup(t,files)
  // Other bytes under a claimed hash, with the claimed size.
  const real=wav('real'),forged=wav('fake'),claim=named(real,'real.wav')
  objects.set('assets/'+claim.hash,forged)
  await call('POST',base+'/import',dm,{files:[claim],commit:true},409)
  assert.equal(objects.has('assets/'+claim.hash),false)
  // A file of an unsupported type under its true hash.
  const text=Buffer.from('just some plain text'),note=named(text,'note.wav')
  objects.set('assets/'+note.hash,text)
  await call('POST',base+'/import',dm,{files:[note],commit:true},415)
  assert.equal(objects.has('assets/'+note.hash),false)
  assert.equal(db.prepare('SELECT count(*) n FROM assets').get().n,0)
  assert.equal(db.prepare('SELECT count(*) n FROM media_files').get().n,0)
  // One wrong file refuses the whole batch and leaves the good upload for a retry.
  objects.set('assets/'+claim.hash,real)
  objects.set('assets/'+note.hash,text)
  await call('POST',base+'/import',dm,{files:[claim,note],commit:true},415)
  assert.equal(db.prepare('SELECT count(*) n FROM assets').get().n,0)
  assert.equal(objects.has('assets/'+claim.hash),true)
  await call('POST',base+'/import',dm,{files:[claim],commit:true})
  // Damage to a file that is already in use must not delete it.
  objects.set('assets/'+claim.hash,forged)
  await call('POST',base+'/import',dm,{files:[{...claim,name:'copy.wav'}],commit:true},409)
  assert.equal(objects.has('assets/'+claim.hash),true)
})

test('the local disk store has no direct upload',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'upload-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const {call,dm,base}=await setup(t,dir)
  assert.equal((await call('GET','/config')).upload,'json')
  const song=wav('song')
  await call('POST',base+'/uploads',dm,{files:[{hash:sha(song),bytes:song.length}]},404)
  await call('POST',base+'/import',dm,{files:[named(song,'song.wav')],commit:true},409)
})
