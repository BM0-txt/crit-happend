import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {createClient} from '@libsql/client'
import {migrateRemote,remoteVersion} from '../apps/server/src/storage/remote-schema.ts'
import {openDatabase,schemaVersion} from '../apps/server/src/storage/database.ts'

const schema=db=>db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name<>'schema_migrations' ORDER BY type,name").all()
const counts=db=>Object.fromEntries(db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name<>'schema_migrations' ORDER BY name").all()
  .map(({name})=>[name,db.prepare('SELECT count(*) AS n FROM "'+name+'"').get().n]))

test('remote migration builds the same schema and rows as the local one, and is repeatable',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'remote-schema-'))
  const file=join(dir,'remote.db')
  const client=createClient({url:pathToFileURL(file).href.replace('file:///','file:'),timeout:5000})
  try{
    assert.equal(await remoteVersion(client),0)
    const lines=[]
    assert.equal(await migrateRemote(client,line=>lines.push(line)),schemaVersion)
    assert.equal(lines.length,schemaVersion)
    assert.equal(await remoteVersion(client),schemaVersion)
    // A second run changes nothing. Two at once cannot be tried here: the file driver is
    // synchronous, so a waiting transaction would stop the one it waits for.
    assert.equal(await migrateRemote(client,line=>lines.push(line)),schemaVersion)
    assert.equal(lines.length,schemaVersion)
    assert.equal((await client.execute('SELECT count(*) AS n FROM schema_migrations')).rows[0].n,schemaVersion)
  }finally{client.close()}
  const remote=new DatabaseSync(file,{readOnly:true}),local=openDatabase(dir,true)
  try{
    assert.deepEqual(schema(remote),schema(local))
    assert.deepEqual(counts(remote),counts(local))
    // The version line is the one thing a hosted database refuses, so it must never be sent.
    assert.equal(remote.prepare('PRAGMA user_version').get().user_version,0)
  }finally{
    remote.close();local.close()
    try{rmSync(dir,{recursive:true,force:true})}catch{}
  }
})
