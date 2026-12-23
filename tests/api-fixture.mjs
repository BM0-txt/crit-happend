import assert from 'node:assert/strict'
import Fastify from 'fastify'
import {randomBytes} from 'node:crypto'
import {mkdirSync,mkdtempSync,readdirSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openDatabase} from '../apps/server/src/storage/database.ts'
import {registerAccounts} from '../apps/server/src/auth/accounts.ts'

// DND_TEST_DRIVER=libsql runs the same tests through the hosted database driver:
// the server talks to a libSQL file while the test keeps a plain SQLite handle
// on that file for its own direct queries.
const hosted=process.env.DND_TEST_DRIVER==='libsql'
const libsql=hosted?await import('@libsql/client'):null
const {remoteDb}=hosted?await import('../apps/server/src/storage/turso.ts'):{}
// The libSQL client keeps its file open until the process ends, so a test cannot
// remove its own folder on Windows. Each run clears what earlier runs left behind.
const remove=dir=>{try{rmSync(dir,{recursive:true,force:true})}catch{}}
if(hosted)for(const name of readdirSync(tmpdir())){
  if(!name.startsWith('hosted-'))continue
  try{if(Date.now()-statSync(join(tmpdir(),name)).mtimeMs>600000)remove(join(tmpdir(),name))}catch{}
}
export function fixture(t,assetDir){
  const app=Fastify(),key=randomBytes(32).toString('hex')
  let db,close=()=>{}
  if(hosted){
    const dir=mkdtempSync(join(tmpdir(),'hosted-'))
    mkdirSync(join(dir,'data'))
    db=openDatabase(dir)
    // Tests break a write with a temporary trigger. Those exist only on the connection
    // that made them, and the server has its own, so here they become ordinary triggers.
    const exec=db.exec.bind(db)
    db.exec=sql=>exec(sql.replace(/CREATE TEMP TRIGGER/g,'CREATE TRIGGER'))
    const client=libsql.createClient({url:'file:'+join(dir,'data','preview.sqlite'),timeout:5000})
    registerAccounts(app,remoteDb(client),key,assetDir)
    close=()=>{client.close();remove(dir)}
  }else{
    db=openDatabase('',true)
    registerAccounts(app,db,key,assetDir)
  }
  t.after(async()=>{await app.close();db.close();close()})
  async function call(method,url,who,payload,status=200){
    const headers={host:'127.0.0.1:4174'}
    if(who)headers.authorization='Bearer '+who.token
    const response=await app.inject({method,url:'/api'+url,headers,payload})
    assert.equal(response.statusCode,status,method+' '+url+' '+response.statusCode)
    return response.json()
  }
  return {db,call,key,app}
}
