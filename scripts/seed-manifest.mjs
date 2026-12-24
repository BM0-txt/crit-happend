// Writes campaigns/neon-saints/seed.json: hash, type and size of every file a new
// Neon Saints game attaches. Run it after changing those files or the seeders.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {decode} from '../apps/server/src/assets/media.ts'
import {audioFiles} from '../apps/server/src/campaign/neonAudio.ts'
import {mapFiles} from '../apps/server/src/campaign/neonMaps.ts'
import {manifestPath} from '../apps/server/src/campaign/seedFiles.ts'

export const seedPaths=[...audioFiles,...mapFiles].sort()
export function describe(path){
  const {hash,mime,bytes,kind}=decode(readFileSync(path).toString('base64'))
  return {hash,mime,bytes,kind}
}
if(import.meta.main){
  const missing=seedPaths.filter(path=>!existsSync(path))
  if(missing.length){console.error('Missing files:\n'+missing.join('\n'));process.exit(1)}
  const manifest=Object.fromEntries(seedPaths.map(path=>[path,describe(path)]))
  writeFileSync(manifestPath,JSON.stringify(manifest,null,1)+'\n')
  const total=Object.values(manifest).reduce((sum,entry)=>sum+entry.bytes,0)
  console.log(seedPaths.length+' files, '+(total/1048576).toFixed(1)+' MiB written to '+manifestPath)
}
