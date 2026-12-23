import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {openDatabase} from '../apps/server/src/storage/database.ts'
import {createBackup,inspectBackup,restoreBackup,listBackups} from '../apps/server/src/storage/backup.mjs'

function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'dnd-copies-'))

 for(const d of ['data','assets','backups'])mkdirSync(join(dir,d))
 const db=openDatabase(dir)
 t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})})
 const bytes=Buffer.from('test-image')
 const hash=createHash('sha256').update(bytes).digest('hex')
 writeFileSync(join(dir,'assets',hash),bytes)
 db.prepare('INSERT INTO media_files VALUES(?,?,?)').run(hash,'image/png',bytes.length)
 return {dir,db,repo:join(dir,'archive'),mirror:join(dir,'second'),hash,bytes}
}
test('verified full, incremental and independently restorable second disk',async t=>{
 const {dir,repo,db,mirror,hash,bytes}=setup(t)
 const full=await createBackup(dir,repo,{mirror})
 assert.equal(full.id,full.mirror.id)
 const same=await createBackup(dir,repo,{base:full.id})
 assert.equal(same.written,0)
 db.prepare('INSERT INTO rolls(id,value) VALUES(?,?)').run('changed',13)
 const inc=await createBackup(dir,repo,{base:full.id,mirror})
 assert.ok(inc.written>0&&inc.written<full.written)
 assert.equal(listBackups(repo).copies.length,3)
 assert.equal(inspectBackup(repo,inc.id).files.length,2)
 const out=join(dir,'recovered')
 const restored=await restoreBackup(mirror,inc.id,out,{dir})
 assert.ok(restored.safety)
 const isolated=openDatabase(out)
 try{assert.equal(isolated.prepare('SELECT value FROM rolls WHERE id=?').get('changed').value,13)}
 finally{isolated.close()}
 assert.deepEqual(readFileSync(join(out,'assets',hash)),bytes)
 await assert.rejects(()=>restoreBackup(repo,full.id,out))
 const asset=join(dir,'single')
 await restoreBackup(repo,inc.id,asset,{selection:hash})
 assert.deepEqual(readdirSync(join(asset,'data')),[])
 assert.deepEqual(readFileSync(join(asset,'assets',hash)),bytes)
})
test('corrupted block, bad id, damaged source and missing mirror fail closed',async t=>{
 const {dir,repo,hash}=setup(t)
 const {id}=await createBackup(dir,repo)
 const m=JSON.parse(readFileSync(join(repo,id+'.json')))
 writeFileSync(join(repo,m.set,m.files[0].chunks[0]+'.gz'),Buffer.from('corrupt'))
 assert.throws(()=>inspectBackup(repo,id))
 await assert.rejects(()=>restoreBackup(repo,id,join(dir,'out')))
 assert.ok(!readdirSync(dir).includes('out'))
 assert.throws(()=>inspectBackup(repo,'../outside'))
 await assert.rejects(()=>createBackup(dir,repo,{mirror:join(dir,'assets',hash)}),/Glavna kopija/)
 writeFileSync(join(dir,'assets',hash),'damaged')
 await assert.rejects(()=>createBackup(dir,repo))
 const sql=await createBackup(dir,repo,{scope:'database'})
 assert.equal(inspectBackup(repo,sql.id).files.length,1)
})
test('safety copy uses committed state under the restore writer lock',async t=>{
 const {dir,repo,db}=setup(t)
 db.exec('BEGIN IMMEDIATE')
 try{
   const result=await createBackup(dir,repo)
   assert.ok(inspectBackup(repo,result.id))
 }finally{db.exec('ROLLBACK')}
})

test('campaign package contains the chosen game, linked media and no account tables',async t=>{
 const {dir,repo,db,hash,bytes}=setup(t)
 db.exec(`INSERT INTO accounts(id,username,login_key,salt,password_hash,display_name,language)
 VALUES('u','Alice','alice',x'00',x'00','Alice','hr');
 INSERT INTO assets(id,owner,kind,name,folder,tags,categories,touched)
 VALUES('image','u','image','Map','','[]','[]',1);`)
 db.prepare('INSERT INTO asset_versions VALUES(?,?,?,?)').run('image',1,hash,1)
 db.exec("INSERT INTO game_assets(game_id,asset,revision) VALUES('preview','image',1)")
 const {id}=await createBackup(dir,repo,{scope:'campaign',game:'preview'})
 const dest=join(dir,'campaign')
 await restoreBackup(repo,id,dest)
 assert.deepEqual(readdirSync(join(dest,'data')),['campaign.json'])
 const saved=JSON.parse(readFileSync(join(dest,'data','campaign.json')))
 assert.equal(saved.game,'preview')
 assert.equal(saved.rows.accounts,undefined)
 assert.equal(saved.materials[0].name,'Map')
 assert.deepEqual(readFileSync(join(dest,'assets',hash)),bytes)
})

test('campaign import rolls preview back and rejects stale confirmations and duplicates',async t=>{
 const {importCampaign}=await import('../apps/server/src/storage/backup.mjs')
 const {dir,repo,db}=setup(t)
 db.exec(`INSERT INTO accounts(id,username,login_key,salt,password_hash,display_name,language)
 VALUES('u','Alice','alice',x'00',x'00','Alice','hr');INSERT INTO identities VALUES('u','u')`)
 const {id}=await createBackup(dir,repo,{scope:'campaign',game:'preview'})
 const preview=await importCampaign(dir,repo,id,{dm:'Alice'})
 const count=()=>db.prepare('SELECT count(*) n FROM games').get().n
 assert.equal(count(),1)
 await assert.rejects(()=>importCampaign(dir,repo,id,{dm:'Alice',title:'Changed',token:preview.token}))
 db.exec("CREATE TRIGGER reject_import BEFORE INSERT ON imported_campaigns BEGIN SELECT RAISE(ABORT,'error'); END")
 const confirm=()=>importCampaign(dir,repo,id,{dm:'Alice',token:preview.token})
 await assert.rejects(confirm)
 assert.equal(count(),1)
 db.exec('DROP TRIGGER reject_import')
 const copy=await confirm()
 assert.ok(inspectBackup(repo,copy.safety))
 assert.equal(count(),2)
 assert.equal((await importCampaign(dir,repo,id,{dm:'Alice'})).duplicate,copy.game)
 await assert.rejects(confirm)
})

test('schema 13 campaign material imports to an independent schema 16 installation',async t=>{
 const {importCampaign}=await import('../apps/server/src/storage/backup.mjs')
 const {DatabaseSync}=await import('node:sqlite')
 const {dir,repo,db}=setup(t)
 const source=join(dir,'old')
 for(const d of ['data','assets'])mkdirSync(join(source,d),{recursive:true})
 const old=new DatabaseSync(join(source,'data','preview.sqlite'))
 const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
 const hash=createHash('sha256').update(bytes).digest('hex')
 const account=`INSERT INTO accounts(id,username,login_key,salt,password_hash,display_name,language)
 VALUES('u','Alice','alice',x'00',x'00','Alice','hr');INSERT INTO identities VALUES('u','u')`
 db.exec(account)
 try{
   for(let n=1;n<=13;n++)old.exec(readFileSync(new URL('../database/migrations/'+String(n).padStart(3,'0')+'.sql',import.meta.url),'utf8'))
   old.exec(account)
   old.exec(`INSERT INTO campaigns VALUES ('neon-saints','Original');
     INSERT INTO scenes VALUES ('neon-saints','start','City');
     INSERT INTO character_templates VALUES ('neon-saints','DOC','Doctor');
     INSERT INTO games VALUES ('old','neon-saints','start',0);
     INSERT INTO game_characters(game_id,campaign_id,template_id) VALUES('old','neon-saints','DOC');
     INSERT INTO assets(id,owner,kind,name,folder,tags,categories,touched)
       VALUES('picture','u','image','Map','','[]','[]',1);`)
   old.prepare('INSERT INTO media_files VALUES(?,?,?)').run(hash,'image/png',bytes.length)
   old.prepare('INSERT INTO asset_versions VALUES(?,?,?,?)').run('picture',1,hash,1)
   old.exec("INSERT INTO game_assets(game_id,asset,revision) VALUES('old','picture',1)")
   writeFileSync(join(source,'assets',hash),bytes)
 }finally{old.close()}
 const {id}=await createBackup(source,repo,{scope:'campaign',game:'old'})
 const preview=await importCampaign(dir,repo,id,{dm:'Alice'})
 assert.equal(preview.schema,13)
 assert.equal(preview.materials,1)
 assert.equal(readdirSync(join(dir,'assets')).includes(hash),false)
 const {game}=await importCampaign(dir,repo,id,{dm:'Alice',token:preview.token})
 assert.deepEqual(readFileSync(join(dir,'assets',hash)),bytes)
 assert.equal(db.prepare('SELECT audience FROM game_assets WHERE game_id=?').get(game).audience,'dm')
})
