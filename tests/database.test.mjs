import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,mkdtempSync,mkdirSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openDatabase,preview,schemaVersion} from '../apps/server/src/storage/database.ts'

function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'dnd-migration-'))
  for(const name of ['data','backups'])mkdirSync(join(dir,name))
  const path=join(dir,'data','preview.sqlite')
  const old=new DatabaseSync(path)
  old.exec(`CREATE TABLE rolls(version INTEGER PRIMARY KEY,id TEXT UNIQUE,value INTEGER,created TEXT DEFAULT CURRENT_TIMESTAMP);
    INSERT INTO rolls(id,value) VALUES ('old',18)`)
  old.close()
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return {dir,path}
}
test('legacy backup, roll history, atomic event and restart',t=>{
  const {dir}=fixture(t)
  const db=openDatabase(dir)
  try {
    assert.deepEqual(preview(db).characters,['DOC','HEX','REX-09','RIOT'])
    assert.equal(preview(db).previewScene,'Posljednja stanica')
    const backup=join(dir,'backups',readdirSync(join(dir,'backups'))[0])
    const copy=new DatabaseSync(backup,{readOnly:true})
    try{
      assert.equal(copy.prepare('SELECT value FROM rolls').get().value,18)
      assert.equal(copy.prepare('PRAGMA user_version').get().user_version,0)
    }finally{copy.close()}
    db.exec("INSERT INTO rolls(id,value) VALUES ('next',7)")
    db.exec("CREATE TEMP TRIGGER fail BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT,'stop'); END")
    assert.throws(()=>db.exec("INSERT INTO rolls(id,value) VALUES ('fail',1)"),/stop/)
    assert.equal(db.prepare('SELECT count(*) n FROM rolls').get().n,2)
  }finally{db.close()}
  const reopened=openDatabase(dir)
  try{
    assert.deepEqual(reopened.prepare('SELECT payload FROM events ORDER BY seq').all().map(r=>JSON.parse(r.payload).value),[18,7])
    assert.equal(readdirSync(join(dir,'backups')).length,1)
  }finally{reopened.close()}
})
test('failed migration preserves legacy data and schema',t=>{
  const {dir,path}=fixture(t)
  const old=new DatabaseSync(path)
  old.exec('CREATE TABLE sessions(x)')
  old.close()
  assert.throws(()=>openDatabase(dir),/already exists/)
  const db=new DatabaseSync(path)
  try{
    assert.equal(db.prepare('PRAGMA user_version').get().user_version,0)
    assert.equal(db.prepare('SELECT value FROM rolls').get().value,18)
    assert.throws(()=>db.prepare('SELECT * FROM games'),/no such table/)
  }finally{db.close()}
})
test('LAN is ephemeral and references cannot cross games',()=>{
  const db=openDatabase('',true)
  try{
    db.exec("INSERT INTO games VALUES ('other','neon-saints','start',0)")
    assert.throws(()=>db.exec("INSERT INTO events(game_id,session_id,action_id,kind,payload) VALUES ('other','preview','id','test','{}')"),/FOREIGN KEY/)
    assert.equal(db.prepare('SELECT count(*) n FROM rolls').get().n,0)
  }finally{db.close()}
})

test('v1 upgrade preserves existing game and backs up v1',t=>{
  const {dir,path}=fixture(t)
  const db=new DatabaseSync(path)
  db.exec(readFileSync(new URL('../database/migrations/001.sql',import.meta.url),'utf8'))
  db.exec("INSERT INTO campaigns VALUES ('custom','Existing'); PRAGMA user_version=1")
  db.close()
  const upgraded=openDatabase(dir)
  try{
    assert.equal(upgraded.prepare('PRAGMA user_version').get().user_version,schemaVersion)
    assert.equal(upgraded.prepare('SELECT title FROM campaigns').get().title,'Existing')
    assert.equal(upgraded.prepare('SELECT count(*) n FROM accounts').get().n,0)
    const backup=new DatabaseSync(join(dir,'backups',readdirSync(join(dir,'backups'))[0]),{readOnly:true})
    try{assert.equal(backup.prepare('PRAGMA user_version').get().user_version,1)}
    finally{backup.close()}
  }finally{upgraded.close()}
})

test('v2 upgrade keeps game, session, member and sheet ownership',t=>{
  const {dir,path}=fixture(t)
  const db=new DatabaseSync(path)
  for(const file of ['001','002'])db.exec(readFileSync(new URL('../database/migrations/'+file+'.sql',import.meta.url),'utf8'))
  db.exec(`
    INSERT INTO campaigns VALUES ('c','Original');
    INSERT INTO scenes VALUES ('c','s','Scene');
    INSERT INTO games VALUES ('g','c','s',0);
    INSERT INTO sessions VALUES ('g','s','Legacy');
    INSERT INTO character_templates VALUES ('c','a','A');
    INSERT INTO game_characters VALUES ('g','c','a','{}',4);
    INSERT INTO identities VALUES ('guest',NULL);
    INSERT INTO memberships VALUES ('g','guest','guest',0,0);
    INSERT INTO character_owners VALUES ('g','a','guest');
  `)
  db.close()
  const next=openDatabase(dir)
  try{
    assert.equal(next.prepare('PRAGMA user_version').get().user_version,schemaVersion)
    assert.equal(next.prepare('SELECT title FROM game_settings').get().title,'Original')
    assert.equal(next.prepare('SELECT status FROM sessions').get().status,'ended')
    assert.equal(next.prepare('SELECT identity_id FROM character_owners').get().identity_id,'guest')
    assert.equal(next.prepare('PRAGMA foreign_key_check').get(),undefined)
  }finally{next.close()}
})

test('v3 upgrade preserves current sheet, its version, owner and initial history',t=>{
  const {dir,path}=fixture(t)
  const db=new DatabaseSync(path)
  for(const file of ['001','002','003'])db.exec(readFileSync(new URL('../database/migrations/'+file+'.sql',import.meta.url),'utf8'))
  db.exec(`
    INSERT INTO campaigns VALUES ('c','Original');
    INSERT INTO scenes VALUES ('c','s','Scene');
    INSERT INTO games VALUES ('g','c','s',0);
    INSERT INTO character_templates VALUES ('c','a','A');
    INSERT INTO game_characters VALUES ('g','c','a','{"nickname":"Legacy"}',7);
    INSERT INTO identities VALUES ('guest',NULL);
    INSERT INTO memberships VALUES ('g','guest','guest',0,0);
    INSERT INTO character_owners VALUES ('g','a','guest');
  `)
  db.close()
  const next=openDatabase(dir)
  try{
    assert.equal(next.prepare('PRAGMA user_version').get().user_version,schemaVersion)
    const snapshot=next.prepare('SELECT * FROM sheet_history').get()
    assert.equal(snapshot.version,7)
    assert.equal(JSON.parse(snapshot.sheet).nickname,'Legacy')
    assert.equal(next.prepare('SELECT identity_id FROM character_owners').get().identity_id,'guest')
    assert.equal(next.prepare('PRAGMA foreign_key_check').get(),undefined)
  }finally{next.close()}
})

test('v4 upgrade seeds current scene, keeps other scenes hidden and persists progress on restart',t=>{
  const {dir,path}=fixture(t)
  const db=new DatabaseSync(path)
  for(const file of ['001','002','003','004'])db.exec(readFileSync(new URL('../database/migrations/'+file+'.sql',import.meta.url),'utf8'))
  db.exec(`
    INSERT INTO campaigns VALUES ('c','Original');
    INSERT INTO scenes VALUES ('c','s','Current'),('c','other','Secret');
    INSERT INTO games VALUES ('g','c','s',0);
  `)
  db.close()
  const next=openDatabase(dir)
  try{
    assert.equal(next.prepare('PRAGMA user_version').get().user_version,schemaVersion)
    assert.equal(next.prepare('SELECT current_node FROM story_state').get().current_node,'s')
    assert.equal(JSON.parse(next.prepare("SELECT definition FROM story_nodes WHERE id='other'").get().definition).public,false)
    next.exec("UPDATE story_state SET current_node='other',version=1 WHERE game_id='g'")
    assert.equal(next.prepare('PRAGMA foreign_key_check').get(),undefined)
  }finally{next.close()}
  const reopened=openDatabase(dir)
  try{
    assert.equal(reopened.prepare('SELECT current_node FROM story_state').get().current_node,'other')
    assert.equal(readdirSync(join(dir,'backups')).length,1)
  }finally{reopened.close()}
})

test('v5 migration preserves story, copies backup and reopens economy',t=>{
  const {dir,path}=fixture(t)
  const db=new DatabaseSync(path)
  for(const file of ['001','002','003','004','005'])db.exec(readFileSync(new URL('../database/migrations/'+file+'.sql',import.meta.url),'utf8'))
  db.exec(`
    INSERT INTO campaigns VALUES ('c','Original');
    INSERT INTO scenes VALUES ('c','s','Current');
    INSERT INTO games VALUES ('g','c','s',0);
    UPDATE story_state SET version=12;
  `)
  db.close()
  const next=openDatabase(dir)
  try{
    assert.equal(next.prepare('PRAGMA user_version').get().user_version,schemaVersion)
    assert.equal(next.prepare('SELECT version FROM story_state').get().version,12)
    assert.equal(next.prepare('SELECT game_id FROM economy').get().game_id,'g')
    next.exec("UPDATE economy SET version=7 WHERE game_id='g'")
    assert.equal(next.prepare('PRAGMA foreign_key_check').get(),undefined)
  }finally{next.close()}
  const reopened=openDatabase(dir)
  try{
    assert.equal(reopened.prepare('SELECT version FROM economy').get().version,7)
    assert.equal(readdirSync(join(dir,'backups')).length,1)
  }finally{reopened.close()}
})

test('v6 upgrade preserves economy and reopens combat state, without rerunning migration',t=>{
  const {dir,path}=fixture(t)
  const db=new DatabaseSync(path)
  for(const file of ['001','002','003','004','005','006'])db.exec(readFileSync(new URL('../database/migrations/'+file+'.sql',import.meta.url),'utf8'))
  db.exec(`
    INSERT INTO campaigns VALUES ('c','Original');
    INSERT INTO scenes VALUES ('c','s','Current');
    INSERT INTO games VALUES ('g','c','s',0);
    UPDATE economy SET version=12;
  `)
  db.close()
  const next=openDatabase(dir)
  try{
    assert.equal(next.prepare('PRAGMA user_version').get().user_version,schemaVersion)
    assert.equal(next.prepare('SELECT version FROM economy').get().version,12)
    assert.equal(next.prepare('SELECT game_id FROM combat_state').get().game_id,'g')
    next.prepare('UPDATE combat_state SET state=? WHERE game_id=?').run(JSON.stringify({status:'paused',round:4,current:'DOC'}),'g')
    assert.equal(next.prepare('PRAGMA foreign_key_check').get(),undefined)
  }finally{next.close()}
  const reopened=openDatabase(dir)
  try{
    assert.equal(JSON.parse(reopened.prepare('SELECT state FROM combat_state').get().state).round,4)
    assert.equal(readdirSync(join(dir,'backups')).length,1)
  }finally{reopened.close()}
})

test('v7 migration preserves paused combat and reopens media indexes',t=>{
  const {dir,path}=fixture(t)
  const db=new DatabaseSync(path)
  for(const file of ['001','002','003','004','005','006','007'])db.exec(readFileSync(new URL('../database/migrations/'+file+'.sql',import.meta.url),'utf8'))
  db.exec(`
    INSERT INTO campaigns VALUES ('c','Original');
    INSERT INTO scenes VALUES ('c','s','Current');
    INSERT INTO games VALUES ('g','c','s',0);
    UPDATE combat_state SET state='{"status":"paused","round":3}';
  `)
  db.close()
  const next=openDatabase(dir)
  try{
    assert.equal(next.prepare('PRAGMA user_version').get().user_version,schemaVersion)
    assert.equal(JSON.parse(next.prepare('SELECT state FROM combat_state').get().state).round,3)
    next.prepare('INSERT INTO media_files VALUES(?,?,?)').run('a'.repeat(64),'image/png',100)
    assert.equal(next.prepare('PRAGMA foreign_key_check').get(),undefined)
  }finally{next.close()}
  const reopened=openDatabase(dir)
  try{
    assert.equal(reopened.prepare('SELECT bytes FROM media_files').get().bytes,100)
    assert.equal(readdirSync(join(dir,'backups')).length,1)
  }finally{reopened.close()}
})

test('v8 migration preserves media and starts with empty maps',t=>{
 const {dir,path}=fixture(t)
 const old=new DatabaseSync(path)
 for(let n=1;n<=8;n++)old.exec(readFileSync(new URL('../database/migrations/00'+n+'.sql',import.meta.url),'utf8'))
 old.prepare('INSERT INTO media_files VALUES(?,?,?)').run('b'.repeat(64),'image/png',100)
 old.close()
 const next=openDatabase(dir)
 try{
   assert.equal(next.prepare('PRAGMA user_version').get().user_version,schemaVersion)
   assert.equal(next.prepare('SELECT bytes FROM media_files').get().bytes,100)
   assert.equal(next.prepare('SELECT count(*) AS n FROM maps').get().n,0)
   assert.equal(next.prepare('PRAGMA foreign_key_check').get(),undefined)
 }finally{next.close()}
})

test('v9 journal upgrade preserves maps and reopens without a second backup',t=>{
 const {dir,path}=fixture(t),old=new DatabaseSync(path)
 for(let n=1;n<=9;n++)old.exec(readFileSync(new URL('../database/migrations/00'+n+'.sql',import.meta.url),'utf8'))
 old.exec("INSERT INTO campaigns VALUES ('c','Original'); INSERT INTO scenes VALUES ('c','s','City'); INSERT INTO games VALUES ('g','c','s',0); INSERT INTO maps(game_id,id,title,state) VALUES ('g','city','City','{}')")
 old.close()
 for(let n=0;n<2;n++){
   const next=openDatabase(dir)
   try{
     assert.equal(next.prepare('PRAGMA user_version').get().user_version,schemaVersion)
     assert.equal(next.prepare('SELECT title FROM maps').get().title,'City')
     assert.equal(next.prepare('SELECT count(*) AS n FROM journal').get().n,0)
     assert.equal(next.prepare('PRAGMA foreign_key_check').get(),undefined)
   }finally{next.close()}
 }
 assert.equal(readdirSync(join(dir,'backups')).length,1)
})

test('v10 upgrade preserves private journal entries and makes a single backup',t=>{
 const {dir,path}=fixture(t),old=new DatabaseSync(path)
 for(let n=1;n<=10;n++){
   const file=String(n).padStart(3,'0')+'.sql'
   old.exec(readFileSync(new URL('../database/migrations/'+file,import.meta.url),'utf8'))
 }
 old.exec(`INSERT INTO campaigns VALUES ('c','Original');
 INSERT INTO scenes VALUES ('c','s','City');
 INSERT INTO games VALUES ('g','c','s',0);
 INSERT INTO identities VALUES('a',NULL);
 INSERT INTO journal(game_id,id,author,kind,audience,readers,scene,content)
 VALUES('g','memo','a','note','private','[]','s','{"text":"personal"}')`)
 old.close()
 for(let n=0;n<2;n++){
   const next=openDatabase(dir)
   try{
     assert.equal(next.prepare('PRAGMA user_version').get().user_version,schemaVersion)
     const note=next.prepare('SELECT * FROM journal').get()
     assert.equal(note.audience,'private')
     assert.equal(JSON.parse(note.content).text,'personal')
     assert.equal(next.prepare('SELECT count(*) AS n FROM journal_tracks').get().n,0)
     assert.equal(next.prepare('PRAGMA foreign_key_check').get(),undefined)
   }finally{next.close()}
 }
 assert.equal(readdirSync(join(dir,'backups')).length,1)
})

test('v11 chronicle migration preserves discovery stages and reopens cleanly',t=>{
 const {dir,path}=fixture(t),old=new DatabaseSync(path)
 for(let n=1;n<=11;n++){
   const file=String(n).padStart(3,'0')+'.sql'
   old.exec(readFileSync(new URL('../database/migrations/'+file,import.meta.url),'utf8'))
 }
 old.exec(`INSERT INTO campaigns VALUES ('c','Original');
 INSERT INTO scenes VALUES ('c','s','City');
 INSERT INTO games VALUES ('g','c','s',0);
 INSERT INTO journal_tracks VALUES('g','door','discovery',1,'{"stages":[{"text":"City","seen":["all"]}]}')`)
 old.close()
 for(let n=0;n<2;n++){
   const db=openDatabase(dir)
   try{
     assert.equal(db.prepare('PRAGMA user_version').get().user_version,schemaVersion)
     assert.equal(JSON.parse(db.prepare('SELECT state FROM journal_tracks').get().state).stages[0].text,'City')
     assert.equal(db.prepare('SELECT count(*) AS n FROM journal_recaps').get().n,0)
     assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
   }finally{db.close()}
 }
 assert.equal(readdirSync(join(dir,'backups')).length,1)
})

test('v12 upgrade keeps published recaps and reopens without a second migration',t=>{
 const {dir,path}=fixture(t),old=new DatabaseSync(path)
 for(let n=1;n<=12;n++){
   const file=String(n).padStart(3,'0')+'.sql'
   old.exec(readFileSync(new URL('../database/migrations/'+file,import.meta.url),'utf8'))
 }
 old.exec(`INSERT INTO campaigns VALUES ('c','Original');
 INSERT INTO scenes VALUES ('c','s','City');
 INSERT INTO games VALUES ('g','c','s',0);
 INSERT INTO identities VALUES('a',NULL);
 INSERT INTO journal_recaps(game_id,id,author,target,text,intro,revision,sources,published)
 VALUES('g','recap','a','group','Story','Start',1,'[]',1)`)
 old.close()
 for(let n=0;n<2;n++){
   const db=openDatabase(dir)
   try{
     assert.equal(db.prepare('PRAGMA user_version').get().user_version,schemaVersion)
     assert.equal(db.prepare('SELECT text FROM journal_recaps WHERE published=1').get().text,'Story')
     assert.equal(db.prepare('SELECT count(*) AS n FROM checkpoints').get().n,0)
     assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
   }finally{db.close()}
 }
 assert.equal(readdirSync(join(dir,'backups')).length,1)
})

test('v13 migration captures existing notes and distinguishes crashes from normal exits',async t=>{
 const {startRun}=await import('../apps/server/src/storage/recovery.ts')
 const {dir,path}=fixture(t),old=new DatabaseSync(path)
 for(let n=1;n<=13;n++)old.exec(readFileSync(new URL('../database/migrations/'+String(n).padStart(3,'0')+'.sql',import.meta.url),'utf8'))
 old.exec(`INSERT INTO campaigns VALUES ('c','Original');
 INSERT INTO scenes VALUES ('c','s','City');
 INSERT INTO games VALUES ('g','c','s',0);
 INSERT INTO identities VALUES('a',NULL);
 INSERT INTO journal(game_id,id,author,kind,audience,readers,scene,content,version)
 VALUES('g','memo','a','note','private','[]','s','{"text":"personal"}',3)`)
 old.close()
 const first=openDatabase(dir)
 assert.equal(first.prepare('SELECT version FROM note_versions').get().version,3)
 startRun(first,100)
 first.close()
 const second=openDatabase(dir)
 try{
   const finish=startRun(second,200)
   assert.equal(second.prepare('SELECT interrupted FROM recovery_run').get().interrupted,100)
   finish()
   startRun(second,300)()
   assert.equal(second.prepare('SELECT interrupted FROM recovery_run').get().interrupted,null)
 }finally{second.close()}
})

test('v14 upgrade preserves notes and retention while adding both new bins',t=>{
 const {dir,path}=fixture(t),old=new DatabaseSync(path)
 for(let n=1;n<=14;n++)old.exec(readFileSync(new URL('../database/migrations/'+String(n).padStart(3,'0')+'.sql',import.meta.url),'utf8'))
 old.exec(`INSERT INTO campaigns VALUES ('c','Original');
 INSERT INTO scenes VALUES ('c','s','City');
 INSERT INTO games VALUES ('g','c','s',0);
 INSERT INTO identities VALUES('a',NULL);
 INSERT INTO journal(game_id,id,author,kind,audience,readers,scene,content)
 VALUES('g','memo','a','note','private','[]','s','{"text":"personal"}');
 INSERT INTO note_bin VALUES ('g','memo','a',100);
 INSERT INTO bin_policy VALUES ('g',0);`)
 old.close()
 const db=openDatabase(dir)
 try{
   assert.equal(db.prepare('PRAGMA user_version').get().user_version,schemaVersion)
   assert.equal(db.prepare('SELECT note FROM note_bin').get().note,'memo')
   assert.equal(db.prepare('SELECT days FROM bin_policy').get().days,0)
   for(const table of ['mark_bin','mix_bin'])assert.equal(db.prepare('SELECT count(*) n FROM '+table).get().n,0)
   assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
 }finally{db.close()}
 assert.equal(readdirSync(join(dir,'backups')).length,1)
})

test('v15 upgrade adds voting without changing the existing session',t=>{
 const {dir,path}=fixture(t),old=new DatabaseSync(path)
 for(let n=1;n<=15;n++)old.exec(readFileSync(new URL('../database/migrations/'+String(n).padStart(3,'0')+'.sql',import.meta.url),'utf8'))
 old.exec("INSERT INTO campaigns VALUES('c','Test'); INSERT INTO scenes VALUES('c','s','City'); INSERT INTO games VALUES('g','c','s',0); INSERT INTO sessions(game_id,id,title,status) VALUES('g','one','Original','paused')")
 old.close()
 const db=openDatabase(dir)
 try{
   assert.equal(db.prepare('PRAGMA user_version').get().user_version,schemaVersion)
   assert.equal(db.prepare('SELECT title FROM sessions').get().title,'Original')
   assert.equal(db.prepare('SELECT count(*) n FROM polls').get().n,0)
   assert.equal(db.prepare('SELECT count(*) n FROM poll_voters').get().n,0)
   assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
 }finally{db.close()}
 assert.equal(readdirSync(join(dir,'backups')).length,1)
})

test('v16 upgrade preserves existing games and creates an empty layout store',t=>{
 const {dir,path}=fixture(t),old=new DatabaseSync(path)
 for(let n=1;n<=16;n++)old.exec(readFileSync(new URL('../database/migrations/'+String(n).padStart(3,'0')+'.sql',import.meta.url),'utf8'))
 old.exec("INSERT INTO campaigns VALUES('c','Test'); INSERT INTO scenes VALUES('c','s','City'); INSERT INTO games VALUES('g','c','s',0)")
 old.close()
 const db=openDatabase(dir)
 try{
   assert.equal(db.prepare('PRAGMA user_version').get().user_version,schemaVersion)
   assert.equal(db.prepare('SELECT id FROM games').get().id,'g')
   assert.equal(db.prepare('SELECT count(*) n FROM dm_layouts').get().n,0)
   assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
 }finally{db.close()}
 assert.equal(readdirSync(join(dir,'backups')).length,1)
})
test('v17 upgrade preserves games and creates an empty character choice queue',t=>{
 const {dir,path}=fixture(t),old=new DatabaseSync(path)
 for(let n=1;n<=17;n++)old.exec(readFileSync(new URL('../database/migrations/'+String(n).padStart(3,'0')+'.sql',import.meta.url),'utf8'))
 old.exec("INSERT INTO campaigns VALUES('c','Test'); INSERT INTO scenes VALUES('c','s','City'); INSERT INTO games VALUES('g','c','s',0)")
 old.close()
 const db=openDatabase(dir)
 try{
   assert.equal(db.prepare('PRAGMA user_version').get().user_version,schemaVersion)
   assert.equal(db.prepare('SELECT id FROM games').get().id,'g')
   assert.equal(db.prepare('SELECT count(*) n FROM character_choices').get().n,0)
 }finally{db.close()}
 assert.equal(readdirSync(join(dir,'backups')).length,1)
})
