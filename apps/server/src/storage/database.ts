import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {join} from 'node:path'

const root=new URL('../../../../', import.meta.url)
// The newest schema is whatever the last migration file says, so adding a file is the whole upgrade.
export const schemaVersion=Math.max(...readdirSync(new URL('database/migrations/',root))
  .map(name=>/^(\d{3})\.sql$/.exec(name)).filter(match=>match!==null).map(match=>Number(match[1])))
function verify(db:DatabaseSync){
  if(db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok' ||
     db.prepare('PRAGMA foreign_key_check').get()) throw Error('Neispravna baza')
}

function migrate(db:DatabaseSync){
  const c=JSON.parse(readFileSync(new URL('campaigns/neon-saints/campaign.json',root),'utf8'))
  db.exec(readFileSync(new URL('database/migrations/001.sql',root),'utf8'))
  db.prepare('INSERT INTO campaigns VALUES (?,?)').run(c.id,c.title)
  db.prepare("INSERT INTO scenes VALUES (?,'start',?)").run(c.id,c.previewScene)
  const add=db.prepare('INSERT INTO character_templates VALUES (?,?,?)')
  for(const name of c.characters)add.run(c.id,name,name)
  db.prepare("INSERT INTO games(id,campaign_id,scene_id) VALUES ('preview',?,'start')").run(c.id)
  db.prepare("INSERT INTO game_characters(game_id,campaign_id,template_id) SELECT 'preview',campaign_id,id FROM character_templates WHERE campaign_id=?").run(c.id)
  db.exec(`
    INSERT INTO sessions VALUES ('preview','preview','Prototip');
    INSERT INTO events(game_id,session_id,action_id,kind,payload,created)
      SELECT 'preview','preview',id,'d20',json_object('version',version,'value',value),created
      FROM rolls ORDER BY version;
    PRAGMA user_version=1;
  `)
}

export function openDatabase(dir:string,temporary=false){
  const path=temporary?':memory:':join(dir,'data','preview.sqlite')
  const existing=!temporary && existsSync(path)
  const db=new DatabaseSync(path)
  try {
    db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000')
    const version=()=>db.prepare('PRAGMA user_version').get()?.user_version
    const initial=version()
    if(initial===schemaVersion){verify(db);return db}
    if(typeof initial!=='number'||initial<0||initial>schemaVersion)throw Error('Nepodržana verzija baze')
    if(existing){
      const path=join(dir,'backups','before-v'+schemaVersion+'-'+randomUUID()+'.sqlite')
      db.prepare('VACUUM INTO ?').run(path)
      const copy=new DatabaseSync(path,{readOnly:true})
      try{verify(copy)}finally{copy.close()}
    }
    db.exec('BEGIN IMMEDIATE')
    if(version()!==initial)throw Error('Verzija baze je promijenjena')
    if(initial===0)migrate(db)
    for(let n=Math.max(2,initial+1);n<=schemaVersion;n++){
      const file='database/migrations/'+String(n).padStart(3,'0')+'.sql'
      db.exec(readFileSync(new URL(file,root),'utf8'))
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
