import {DatabaseSync} from 'node:sqlite'
import {existsSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {initial,migrationFile,schemaVersion} from './schema.ts'

export {schemaVersion}

function verify(db:DatabaseSync){
  if(db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok' ||
     db.prepare('PRAGMA foreign_key_check').get()) throw Error('Neispravna baza')
}

export function openDatabase(dir:string,temporary=false){
  const path=temporary?':memory:':join(dir,'data','preview.sqlite')
  const existing=!temporary && existsSync(path)
  const db=new DatabaseSync(path)
  try {
    db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000')
    const version=()=>db.prepare('PRAGMA user_version').get()?.user_version
    const before=version()
    if(before===schemaVersion){verify(db);return db}
    if(typeof before!=='number'||before<0||before>schemaVersion)throw Error('Nepodržana verzija baze')
    if(existing){
      const path=join(dir,'backups','before-v'+schemaVersion+'-'+randomUUID()+'.sqlite')
      db.prepare('VACUUM INTO ?').run(path)
      const copy=new DatabaseSync(path,{readOnly:true})
      try{verify(copy)}finally{copy.close()}
    }
    db.exec('BEGIN IMMEDIATE')
    if(version()!==before)throw Error('Verzija baze je promijenjena')
    if(before===0)initial({exec:sql=>db.exec(sql),run:(sql,...args)=>{db.prepare(sql).run(...args)}})
    for(let n=Math.max(2,before+1);n<=schemaVersion;n++){
      db.exec(migrationFile(n))
      if(version()!==n)throw Error('Migration version mismatch')
    }
    verify(db)
    db.exec('COMMIT')
    return db
  }catch(error){
    if(db.isTransaction)db.exec('ROLLBACK')
    db.close()
    throw error
  }
}

export function preview(db:DatabaseSync){
  const campaign=db.prepare(`SELECT c.id,c.title,s.title AS previewScene FROM games g
    JOIN campaigns c ON c.id=g.campaign_id JOIN scenes s ON s.campaign_id=c.id AND s.id=g.scene_id
    WHERE g.id='preview'`).get()
  const characters=db.prepare(`SELECT t.name FROM game_characters p JOIN character_templates t
    ON t.campaign_id=p.campaign_id AND t.id=p.template_id WHERE p.game_id='preview' ORDER BY t.rowid`).all()
  return {...campaign,characters:characters.map(row=>row.name)}
}
