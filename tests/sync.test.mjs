import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('two clients, stale and duplicate actions, restart',{timeout:15000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'dnd-'))
 let child,url
 async function start(){
 child=spawn(process.execPath,['apps/server/main.ts'],{env:{...process.env,DND_PORT:'0',DND_TEST_DIR:dir},stdio:['ignore','pipe','inherit']})
 url=String((await once(child.stdout,'data'))[0]).trim()
 }
 async function stop(){if(child.exitCode===null){child.kill();await once(child,'exit')}}
 t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true})})
 await start()
 assert.equal((await fetch(url)).status,200)
 assert.equal((await fetch(url+'/EVIDENCIJA.md')).status,404)
 const read=async s=>JSON.parse((await once(s,'message'))[0])
 let WS;try{WS=(await import('ws')).default}catch{WS=(await import('node:module')).createRequire(import.meta.url)((await import('node:path')).resolve(process.execPath,'../../node_modules/playwright-core/lib/utilsBundle.js')).ws}
 const connect=()=>new WS(url.replace('http','ws')+'/live',{origin:url})
 const a=connect(),b=connect()
 const [x,y]=await Promise.all([read(a),read(b)])
 assert.equal(x.version,0);assert.deepEqual(x,y)
 const m={type:'roll',version:0,id:crypto.randomUUID()}
 a.send(JSON.stringify(m))
 const [u,v]=await Promise.all([read(a),read(b)])
 assert.deepEqual(u,v);assert.equal(u.version,1);assert.ok(u.value>=1&&u.value<=20)
 b.send(JSON.stringify({...m,id:crypto.randomUUID()}));assert.deepEqual(await read(b),u)
 a.send(JSON.stringify({...m,version:1}));assert.deepEqual(await read(a),u)
 a.close();b.close();await stop();await start()
 const c=connect();assert.deepEqual(await read(c),u);c.close()
})
