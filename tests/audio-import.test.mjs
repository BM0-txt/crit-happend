import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fixture} from './api-fixture.mjs'
import {metadata,batches} from '../apps/web/src/dashboard/audioImport.mjs'

test('local audio collection preview, import and repeat',{skip:!process.env.DND_TEST_AUDIO},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'audio-test-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const {call}=fixture(t,dir)
 const dm=await call('POST','/register',null,{username:'DM',password:'only-for-tests'})
 const base='/games/'+(await call('POST','/games',dm,{title:'Test'})).game+'/assets'
 const files=['Music','Sounds'].flatMap(root=>fs.readdirSync(root,{recursive:true})
   .filter(p=>/\.(mp3|wav|ogg|flac|m4a)$/i.test(p))
   .map(p=>({webkitRelativePath:root+'/'+p.replaceAll('\\','/'),size:fs.statSync(path.join(root,p)).size})))
 const seen=new Set()
 for(const group of batches(files)){
   const payload=group.map(f=>({...metadata(f),data:fs.readFileSync(f.webkitRelativePath).toString('base64')}))
   const preview=()=>call('POST',base+'/import',dm,{files:payload})
   const rows=await preview()
   const fresh=payload.filter((_,i)=>{
     const {hash,attached}=rows[i]
     if(seen.has(hash))return false
     assert.equal(attached,false)
     seen.add(hash)
     return true
   })
   if(fresh.length)await call('POST',base+'/import',dm,{files:fresh,commit:true})
   assert.ok((await preview()).every(r=>r.attached))
 }
 assert.equal((await call('GET',base,dm)).length,seen.size)
 console.log(files.length,seen.size)
})
