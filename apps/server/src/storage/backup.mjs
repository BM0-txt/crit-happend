import {decode,storeFile,rollback} from '../assets/media.ts'
import {capture,insertBranch} from './checkpoints.ts'
import {atomic} from './db.ts'
import {schemaVersion} from './database.ts'
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomUUID} from 'node:crypto'
import {closeSync,existsSync,fsyncSync,lstatSync,mkdirSync,mkdtempSync,openSync,readFileSync,
 readSync,readdirSync,renameSync,rmSync,statfsSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import {parseArgs} from 'node:util'

const block=256*1024
const sha=data=>createHash('sha256').update(data).digest('hex')
function check(ok,message='Neispravna kopija'){if(!ok)throw Error(message)}
function hash(value){
 check(typeof value==='string'&&/^[a-f0-9]{64}$/.test(value))
 return value
}
function folder(path){
 mkdirSync(path,{recursive:true,mode:0o700})
 check(lstatSync(path).isDirectory(),'Neispravna mapa')
 return path
}
function regular(path){
 const stat=lstatSync(path)
 check(stat.isFile(),'Očekivana je obična datoteka')
 return stat
}
function publish(path,data){
 const stage=path+'.'+randomUUID()+'.tmp'
 try{
   writeFileSync(stage,data,{flag:'wx',mode:0o600,flush:true})
   renameSync(stage,path)
 }finally{rmSync(stage,{force:true})}
}
function verifySql(path){
 const db=new DatabaseSync(path,{readOnly:true})
 try{
   db.exec('PRAGMA trusted_schema=OFF')
   check(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok'&&!db.prepare('PRAGMA foreign_key_check').get(),'Neispravna SQLite baza')
   const version=db.prepare('PRAGMA user_version').get().user_version
   check(Number.isInteger(version)&&version>=13&&version<=schemaVersion,'Nepodržana verzija baze')
   return {version,media:db.prepare('SELECT hash,bytes FROM media_files ORDER BY hash').all()}
 }finally{db.close()}
}
function readManifest(repo,id){
 const path=join(repo,hash(id)+'.json')
 regular(path)
 const data=readFileSync(path)
 check(sha(data)===id,'Neispravan potpis sadržaja popisa')
 const m=JSON.parse(data)
 check(Number.isFinite(Date.parse(m.created))&&m.format===1&&Number.isInteger(m.version)&&m.version>=13&&m.version<=schemaVersion&&['database','storage','campaign'].includes(m.scope)&&Array.isArray(m.files))
 hash(m.set)
 return m
}
function unpack(repo,set,key){
 const p=join(repo,hash(set),hash(key)+'.gz')
 check(regular(p).size<=block+1024)
 const bytes=gunzipSync(readFileSync(p),{maxOutputLength:block})
 check(sha(bytes)===key,'Neispravan blok')
 return bytes
}
function pack(path,repo,set){
 const fd=openSync(path,'r'),buf=Buffer.alloc(block),chunks=[],sum=createHash('sha256')
 let size=0,written=0
 try{
   for(;;){
     const n=readSync(fd,buf,0,block,null)
     if(!n)break
     const bytes=buf.subarray(0,n),key=sha(bytes),dest=join(repo,set,key+'.gz')
     if(existsSync(dest))unpack(repo,set,key)
     else{
       const gzip=gzipSync(bytes)
       publish(dest,gzip)
       written+=gzip.length
     }
     chunks.push(key)
     sum.update(bytes)
     size+=n
   }
 }finally{closeSync(fd)}
 return {size,written,chunks,hash:sum.digest('hex')}
}
function checkFiles(repo,m,output,selection){
 const seen=new Set()
 const main=m.scope==='campaign'?'campaign':'database'
 let sql
 check(lstatSync(join(repo,m.set)).isDirectory())
 for(const file of m.files){
   const db=file.name===main
   if(!db)check(m.scope!=='database'&&hash(file.name)===file.hash)
   check(!seen.has(file.name)&&Array.isArray(file.chunks)&&file.chunks.length===Math.ceil(file.size/block))
   seen.add(file.name)
   const keep=!selection||file.name===selection
   const dest=db?join(output,'data',main==='campaign'?'campaign.json':'preview.sqlite'):join(output,'assets',file.name)
   const fd=db||keep?openSync(dest,'wx',0o600):null
   const sum=createHash('sha256')
   let size=0
   try{
     for(const key of file.chunks){
       const data=unpack(repo,m.set,key)
       sum.update(data)
       size+=data.length
       if(fd!==null)writeFileSync(fd,data)
     }
     check(size===file.size&&sum.digest('hex')===file.hash,'Sadržaj datoteke nije ispravan')
     if(fd!==null)fsyncSync(fd)
   }finally{if(fd!==null)closeSync(fd)}
   if(db&&main==='database')sql=verifySql(dest)
   if(db&&main==='campaign'){
     const game=JSON.parse(readFileSync(dest,'utf8'))
     check(game.format===1&&game.game===m.game&&Array.isArray(game.materials))
     sql={media:game.materials}
   }
 }
 check(sql&&(!selection||seen.has(selection)))
 if(m.scope!=='database'){
   const files=new Map(m.files.map(f=>[f.name,f.size]))
   check(sql.media.every(r=>files.get(r.hash)===r.bytes),'Nedostaju materijali')
 }
}
function staging(dir){
 folder(join(dir,'data'))
 folder(join(dir,'assets'))
 return dir
}
function checkDetached(repo,m){
 const temp=mkdtempSync(join(tmpdir(),'dnd-check-'))
 try{checkFiles(repo,m,staging(temp),m.scope==='campaign'?'campaign':'database')}finally{rmSync(temp,{recursive:true,force:true})}
}
export function inspectBackup(repo,id){
 const m=readManifest(repo,id)
 checkDetached(repo,m)
 return {id,created:m.created,scope:m.scope,game:m.game,base:m.base,version:m.version,
   files:m.files.map(({name,size,hash})=>({name,size,hash})),bytes:m.files.reduce((n,f)=>n+f.size,0)}
}

// A new full backup starts an independent block set. Incrementals share only verified blocks.
/** @param {string} dir @param {string} repo @param {{scope?:string,base?:string,mirror?:string,game?:string}} [options] */
export async function createBackup(dir,repo,{scope='storage',base,mirror,game}={}){
 check(['storage','database','campaign'].includes(scope),'Nepoznat opseg')
 check(scope==='campaign'?typeof game==='string'&&game.length>0:game===undefined,'Provjeri odabir igre')
 if(mirror)check(resolve(mirror).toLowerCase()!==resolve(repo).toLowerCase(),'Dodatna mapa mora biti različita od glavne')
 const source=join(dir,'data','preview.sqlite')
 regular(source)
 const temp=mkdtempSync(join(tmpdir(),'dnd-copy-'))
 try{
   const snapshot=join(temp,'copy.sqlite')
   const db=new DatabaseSync(source,{readOnly:true})
   try{db.exec('PRAGMA busy_timeout=5000');db.prepare('VACUUM INTO ?').run(snapshot)}finally{db.close()}
   const {version,media}=verifySql(snapshot)
   const previous=base?readManifest(repo,base):null
   if(previous)check(previous.scope===scope&&previous.game===game,'Opseg se ne podudara')
   const set=previous?.set??sha(randomUUID())
   const paths=[]
   let selected=media
   if(scope==='campaign'){
     const gameDb=new DatabaseSync(snapshot,{readOnly:true})
     try{
       check(gameDb.prepare('SELECT 1 FROM games WHERE id=?').get(game),'Igra nije pronađena')
       const saved=await capture(gameDb,game,Date.now())
       const materials=gameDb.prepare(`SELECT a.id,a.kind,a.name,g.revision,v.hash,f.mime,f.bytes
         FROM game_assets g JOIN assets a ON a.id=g.asset
         JOIN asset_versions v ON v.asset=g.asset AND v.revision=g.revision
         JOIN media_files f ON f.hash=v.hash WHERE g.game_id=? ORDER BY a.id`).all(game)
       selected=[...new Map(materials.map(r=>[r.hash,r])).values()]
       const file=join(temp,'campaign.json')
       writeFileSync(file,JSON.stringify({...saved,materials}),{mode:0o600})
       paths.push(['campaign',file])
     }finally{gameDb.close()}
   }else paths.push(['database',snapshot])
   if(scope!=='database'){
     for(const r of selected){
       const file=join(dir,'assets',hash(r.hash))
       check(regular(file).size===r.bytes,'Neispravna veličina materijala')
       paths.push([r.hash,file])
     }
   }
   const created=new Date().toISOString()
   function save(target){
     folder(target)
     folder(join(target,set))
     let written=0
     const files=paths.map(([name,path])=>{
       const {written:n,...file}=pack(path,target,set)
       written+=n
       check(name==='database'||name==='campaign'||file.hash===name,'Oštećen materijal')
       return {name,...file}
     })
     const m={format:1,version,set,created,scope,game,base:base??null,files}
     checkDetached(target,m)
     const data=JSON.stringify(m),id=sha(data)
     publish(join(target,id+'.json'),data)
     return {id,written,files:files.length,bytes:files.reduce((n,f)=>n+f.size,0)}
   }
   const result=save(repo)
   if(mirror){
     try{
       const other=save(mirror)
       check(other.id===result.id)
       result.mirror=other
     }catch(e){throw Error('Glavna kopija '+result.id+' je spremljena. Dodatna nije potvrđena. '+e.message)}
   }
   return result
 }finally{rmSync(temp,{recursive:true,force:true})}
}

// Restore into a fresh sibling directory. Never replace a live database or existing files.
export async function restoreBackup(repo,id,destination,{dir,selection}={}){
 const m=readManifest(repo,id),dest=resolve(destination)
 check(!existsSync(dest),'Odredište već postoji')
 if(selection)hash(selection)
 const temp=mkdtempSync(join(folder(dirname(dest)),'.dnd-restore-'))
 try{
   checkFiles(repo,m,staging(temp),selection)
   if(selection)rmSync(join(temp,'data',m.scope==='campaign'?'campaign.json':'preview.sqlite'))
   else if(m.scope!=='campaign'){
     const db=new DatabaseSync(join(temp,'data','preview.sqlite'))
     try{
       db.exec('PRAGMA trusted_schema=OFF; PRAGMA foreign_keys=ON; BEGIN; DELETE FROM auth_sessions')
       const at=Date.parse(m.created)
       db.prepare(`UPDATE sessions SET status='paused',elapsed=elapsed+max(0,?-coalesce(running_since,?)),
         running_since=NULL WHERE status='active'`).run(at,at)
       db.exec("UPDATE combat_state SET state=json_set(json_remove(state,'$.undo','$.redo'),'$.status','paused'),version=version+1 WHERE json_extract(state,'$.status')='active'; COMMIT")
     }finally{db.close()}
     verifySql(join(temp,'data','preview.sqlite'))
   }
   const safety=dir&&existsSync(join(dir,'data','preview.sqlite'))?
     await createBackup(dir,repo,{scope:'database'}):null
   check(!existsSync(dest),'Odredište već postoji')
   renameSync(temp,dest)
   return {id,destination:dest,safety:safety?.id,scope:selection?'asset':m.scope}
 }finally{if(existsSync(temp))rmSync(temp,{recursive:true,force:true})}
}
export function listBackups(repo){
 const info=statfsSync(repo)
 const copies=readdirSync(repo).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).map(n=>{
   const id=n.slice(0,-5)
   try{
     const m=readManifest(repo,id)
     return {id,created:m.created,scope:m.scope,game:m.game,base:m.base,bytes:m.files.reduce((n,f)=>n+f.size,0)}
   }catch{return {id,invalid:true}}
 })
 return {free:info.bavail*info.bsize,copies}
}
// Only local operators can import a verified campaign archive. No HTTP path accepts file names.
export async function importCampaign(dir,repo,id,{dm,title='Uvezena igra',token}={}){
 const m=readManifest(repo,id)
 check(m.scope==='campaign','Potrebna je kopija kampanje')
 check(typeof title==='string'&&title.trim()&&title.length<=60&&typeof dm==='string','Provjeri naslov i DM račun')
 const target=join(dir,'data','preview.sqlite')
 regular(target)
 const temp=mkdtempSync(join(tmpdir(),'dnd-import-')),created=[]
 try{
   checkFiles(repo,m,staging(temp))
   const data=readFileSync(join(temp,'data','campaign.json')),digest=sha(data)
   const s=JSON.parse(data),r=s.rows
   check(r&&r.story_state?.length===1&&r.combat_state?.length===1&&r.economy?.length===1&&r.game_characters?.length,'Nepotpuna igra')
   const db=new DatabaseSync(target)
   // A preview leaves the transaction by throwing this marker, so all it wrote is rolled back.
   const dry={}
   try{
     db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000')
     return await atomic(db,async()=>{
     const one=(sql,...args)=>db.prepare(sql).get(...args)
     const run=(sql,...args)=>db.prepare(sql).run(...args)
     check(one('PRAGMA user_version').user_version===schemaVersion,'Prvo nadogradi ciljnu bazu')
     const owner=one('SELECT id FROM accounts WHERE id=? OR username=? ORDER BY id=? DESC',dm,dm,dm)?.id
     check(owner,'DM račun nije pronađen')
     const existing=one('SELECT game_id FROM imported_campaigns WHERE digest=?',digest)
     const preview={digest,schema:m.version,dm:owner,title,duplicate:existing?.game_id??null,
       sessions:r.sessions.length,characters:r.game_characters.length,maps:r.maps.length,materials:s.materials.length}
     if(existing){check(!token,'Kampanja je već uvezena');return preview}
     const expected=sha(JSON.stringify([id,preview]))
     if(token!==undefined)check(token===expected,'Pregled nije važeći')
     const commit=token!==undefined
     const safety=commit?await createBackup(dir,repo):null
     const parent=one("SELECT game_id FROM memberships WHERE game_id=? AND identity_id=? AND role='dm'",s.game,owner)?.game_id??null
     const people=new Map()
     function actor(source){
       if(!source)return null
       if(parent&&one('SELECT id FROM identities WHERE id=?',source))return source
       if(!people.has(source)){
         const replacement=randomUUID()
         run('INSERT INTO identities VALUES(?,NULL)',replacement)
         people.set(source,replacement)
       }
       return people.get(source)
     }
     for(const table of ['sheet_history','story_log','inventory_log','combat_log','track_log']){
       for(const row of r[table])row.actor=actor(row.actor)
     }
     for(const row of r.attendance)row.participant=actor(row.participant)
     for(const row of r.journal){
       check(row.kind!=='message'&&['all','dm'].includes(row.audience))
       row.author=actor(row.author)
       row.readers='[]'
     }
     check(r.combat_log.every(x=>x.audience!=='private'))
     if(!parent)for(const track of r.journal_tracks){
       const state=JSON.parse(track.state)
       if(state.readers)state.readers=state.readers.filter(x=>x==='all')
       for(const stage of state.stages??[]){
         stage.variants={}
         stage.seen=stage.seen.filter(x=>x==='all')
       }
       track.state=JSON.stringify(state)
     }
     check(r.game_assets.length===s.materials.length)
     for(const material of s.materials){
       const link=r.game_assets.find(x=>x.asset===material.id&&x.revision===material.revision)
       check(link,'Nepoznata veza materijala')
       link.audience='dm'
       const file=decode(readFileSync(join(temp,'assets',hash(material.hash))).toString('base64'))
       check(file.hash===material.hash&&file.kind===material.kind&&file.mime===material.mime)
       const prior=one(`SELECT a.owner,a.trashed,v.hash FROM assets a LEFT JOIN asset_versions v
         ON v.asset=a.id AND v.revision=? WHERE a.id=?`,material.revision,material.id)
       if(prior)check(prior.owner===owner&&!prior.trashed&&prior.hash===file.hash,'Sukob verzije ili vlasnika materijala')
       else{
         run('INSERT OR IGNORE INTO media_files VALUES(?,?,?)',file.hash,file.mime,file.bytes)
         run("INSERT INTO assets(id,owner,kind,name,folder,tags,categories,latest,touched) VALUES(?,?,?,?,'','[]','[]',?,?)",
           material.id,owner,file.kind,material.name,material.revision,Date.now())
         run('INSERT INTO asset_versions VALUES(?,?,?,?)',material.id,material.revision,file.hash,Date.now())
       }
       if(commit)storeFile(folder(join(dir,'assets')),file,created)
     }
     const {game}=await insertBranch(db,s,owner,title,parent)
     check(!one('PRAGMA foreign_key_check'),'Neispravne veze')
     if(!commit){dry.result={...preview,token:expected};throw dry}
     run('INSERT INTO imported_campaigns(digest,game_id) VALUES(?,?)',digest,game)
     run("INSERT INTO account_history(actor,subject,game_id,action,changes) VALUES(?,?,?,'game.import',?)",owner,owner,game,JSON.stringify({digest}))
     return {game,safety:safety.id}
     })
   }catch(e){
     rollback(created)
     if(e!==dry)throw e
     return dry.result
   }finally{db.close()}
 }finally{rmSync(temp,{recursive:true,force:true})}
}
if(import.meta.main){
 const options=Object.fromEntries(['dir','repo','scope','base','mirror','id','out','asset','game','dm','title','token'].map(k=>[k,{type:'string'}]))
 const {values:v,positionals:[cmd]}=parseArgs({options,allowPositionals:true})
 const dir=resolve(v.dir??process.env.DND_DATA_DIR??join(process.env.LOCALAPPDATA||process.env.HOME||process.cwd(),'DnDOnline'))
 const repo=resolve(v.repo??process.env.DND_BACKUP_DIR??join(dir,'backups','archive'))
 // No top-level await: the server imports this module too.
 async function command(){
   try{
     let result
     if(cmd==='create')result=await createBackup(dir,repo,{...v,mirror:v.mirror??process.env.DND_BACKUP_MIRROR})
     else if(cmd==='preview-import')result=await importCampaign(dir,repo,v.id,{dm:v.dm,title:v.title})
     else if(cmd==='import'&&v.token)result=await importCampaign(dir,repo,v.id,v)
     else if(cmd==='list')result=listBackups(repo)
     else if(cmd==='verify')result=inspectBackup(repo,v.id)
     else if(cmd==='restore'&&v.out)result=await restoreBackup(repo,v.id,v.out,{dir,selection:v.asset})
     else throw Error('create | list | verify --id ID | restore --id ID --out DIRECTORY | preview-import --id ID --dm USER | import --id ID --dm USER --token TOKEN')
     console.log(JSON.stringify(result,null,2))
   }catch(e){console.error(e.message);process.exitCode=1}
 }
 command()
}
