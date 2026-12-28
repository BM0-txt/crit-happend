import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {spawnSync} from 'node:child_process'
import {asDb,atomic} from '../apps/server/src/storage/db.ts'

function open(){
 const raw=new DatabaseSync(':memory:')
 raw.exec('CREATE TABLE notes(id INTEGER PRIMARY KEY,text TEXT NOT NULL)')
 return {raw,db:asDb(raw)}
}
const pause=()=>new Promise(done=>setTimeout(done,5))
const texts=async db=>(await db.prepare('SELECT text FROM notes ORDER BY id').all()).map(row=>row.text)

test('statements return rows and a wrapper is reused for the same handle',async()=>{
 const {raw,db}=open()
 assert.equal(asDb(raw),db)
 assert.equal(asDb(db),db)
 const result=await db.prepare('INSERT INTO notes(text) VALUES(?)').run('one')
 assert.equal(result.changes,1)
 assert.equal((await db.prepare('SELECT text FROM notes WHERE id=?').get(1)).text,'one')
 assert.equal(await db.prepare('SELECT 1 FROM notes WHERE id=?').get(2),undefined)
 await db.exec("INSERT INTO notes(text) VALUES('two')")
 assert.deepEqual(await texts(db),['one','two'])
})

test('a failed transaction rolls back, including work done by helpers that open their own',async()=>{
 const {db}=open()
 const helper=text=>atomic(db,()=>db.prepare('INSERT INTO notes(text) VALUES(?)').run(text))
 await assert.rejects(atomic(db,async()=>{
   await helper('inner')
   await pause()
   throw Error('stop')
 }),/stop/)
 assert.deepEqual(await texts(db),[])
 assert.equal(await atomic(db,async()=>{await helper('kept');return 7}),7)
 assert.deepEqual(await texts(db),['kept'])
})

test('transactions that wait on other work do not interleave',async()=>{
 const {db}=open()
 const order=[]
 const job=name=>atomic(db,async()=>{
   order.push(name+' start')
   await db.prepare('INSERT INTO notes(text) VALUES(?)').run(name)
   await pause()
   order.push(name+' end')
   if(name==='b')throw Error('b fails')
 })
 const results=await Promise.allSettled([job('a'),job('b'),job('c')])
 assert.deepEqual(results.map(r=>r.status),['fulfilled','rejected','fulfilled'])
 assert.deepEqual(order,['a start','a end','b start','b end','c start','c end'])
 assert.deepEqual(await texts(db),['a','c'])
})

test('a statement outside an open transaction waits and never lands inside it',async()=>{
 const {db}=open()
 let release
 const gate=new Promise(done=>release=done)
 const inside=atomic(db,async()=>{
   await db.prepare('INSERT INTO notes(text) VALUES(?)').run('doomed')
   await gate
   throw Error('rollback')
 })
 const outside=db.prepare('INSERT INTO notes(text) VALUES(?)').run('outside').then(result=>result)
 const read=texts(db).then(rows=>rows)
 await pause()
 release()
 await assert.rejects(inside,/rollback/)
 await outside
 assert.deepEqual(await read,['outside'])
 assert.deepEqual(await texts(db),['outside'])
})

test('a database call that nobody awaits fails the test run',()=>{
 const script=`import {DatabaseSync} from 'node:sqlite'
import {asDb} from './apps/server/src/storage/db.ts'
const db=asDb(new DatabaseSync(':memory:'))
db.prepare('SELECT 1').get()
setTimeout(()=>console.log('survived'),50)`
 const run=env=>spawnSync(process.execPath,['--input-type=module','-e',script],{cwd:new URL('..',import.meta.url),encoding:'utf8',env:{...process.env,...env}})
 const strict=run({DND_DB_STRICT:'1'})
 assert.notEqual(strict.status,0)
 assert.match(strict.stderr,/Database call was not awaited/)
 const relaxed=run({DND_DB_STRICT:'',NODE_TEST_CONTEXT:''})
 assert.equal(relaxed.status,0,relaxed.stderr)
 assert.match(relaxed.stdout,/survived/)
})
