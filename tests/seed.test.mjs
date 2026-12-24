import test from 'node:test'
import assert from 'node:assert/strict'
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {seedFile,manifestPath} from '../apps/server/src/campaign/seedFiles.ts'
import {seedPaths,describe} from '../scripts/seed-manifest.mjs'

const manifest=JSON.parse(readFileSync(manifestPath,'utf8'))

test('seed manifest lists exactly the files a new game attaches and matches them',()=>{
  assert.deepEqual(Object.keys(manifest).sort(),seedPaths)
  // The sound folders are optional on another installation; what is here must match.
  const present=seedPaths.filter(path=>existsSync(path))
  assert.ok(present.some(path=>path.startsWith('campaigns/')))
  for(const path of present)assert.deepEqual(describe(path),manifest[path],path)
})

test('without the file a game takes the manifest entry only when the store has those bytes',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'seed-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  mkdirSync(join(dir,'campaigns','neon-saints'),{recursive:true})
  copyFileSync(manifestPath,join(dir,manifestPath))
  const base=pathToFileURL(dir+'/'),path=seedPaths.find(name=>name.startsWith('Music/')),entry=manifest[path]
  const store=sizes=>({put(){throw Error('nothing to upload')},size:async hash=>sizes[hash]??null})
  assert.deepEqual(await seedFile(store({[entry.hash]:entry.bytes}),path,[],base),entry)
  assert.equal(await seedFile(store({}),path,[],base),null)
  assert.equal(await seedFile(store({[entry.hash]:entry.bytes-1}),path,[],base),null)
  assert.equal(await seedFile(store({[entry.hash]:entry.bytes}),'Music/unknown.mp3',[],base),null)
})
