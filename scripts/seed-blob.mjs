// Uploads the campaign files from the manifest to the hosted store. Runs in the
// hosted build, where the sound folders exist; the function itself never carries them.
import {readFileSync,existsSync} from 'node:fs'
import {decode} from '../apps/server/src/assets/media.ts'
import {blobFiles} from '../apps/server/src/assets/blob.ts'
import {manifestPath} from '../apps/server/src/campaign/seedFiles.ts'

if(!process.env.BLOB_READ_WRITE_TOKEN){
  console.log('seed-blob: BLOB_READ_WRITE_TOKEN is not set, nothing to do')
  process.exit(0)
}
const manifest=JSON.parse(readFileSync(manifestPath,'utf8')),files=blobFiles()
let uploaded=0,present=0,absent=0
for(const [path,entry] of Object.entries(manifest)){
  const size=await files.size(entry.hash)
  if(size===entry.bytes){present++;continue}
  if(!existsSync(path)){absent++;console.log('seed-blob: not in this checkout: '+path);continue}
  const file=decode(readFileSync(path).toString('base64'))
  if(file.hash!==entry.hash)throw Error('seed-blob: '+path+' differs from the manifest, run scripts/seed-manifest.mjs')
  await files.put(file,[])
  uploaded++
}
console.log('seed-blob: '+uploaded+' uploaded, '+present+' already stored, '+absent+' missing')
