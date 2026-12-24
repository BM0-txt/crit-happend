import {readFileSync,readdirSync} from 'node:fs'
import {root} from '../root.ts'

// The newest schema is whatever the last migration file says, so adding a file is the whole upgrade.
export const schemaVersion=Math.max(...readdirSync(new URL('database/migrations/',root))
  .map(name=>/^(\d{3})\.sql$/.exec(name)).filter(match=>match!==null).map(match=>Number(match[1])))
export const migrationFile=(version:number)=>
  readFileSync(new URL('database/migrations/'+String(version).padStart(3,'0')+'.sql',root),'utf8')

export type Target={exec(sql:string):void,run(sql:string,...args:string[]):void}
// Version 1: the first tables and the rows of the prototype game. It writes to a
// small target so the local file and a remote database take the same steps.
export function initial(target:Target){
  const c=JSON.parse(readFileSync(new URL('campaigns/neon-saints/campaign.json',root),'utf8'))
  target.exec(migrationFile(1))
  target.run('INSERT INTO campaigns VALUES (?,?)',c.id,c.title)
  target.run("INSERT INTO scenes VALUES (?,'start',?)",c.id,c.previewScene)
  for(const name of c.characters)target.run('INSERT INTO character_templates VALUES (?,?,?)',c.id,name,name)
  target.run("INSERT INTO games(id,campaign_id,scene_id) VALUES ('preview',?,'start')",c.id)
  target.run("INSERT INTO game_characters(game_id,campaign_id,template_id) SELECT 'preview',campaign_id,id FROM character_templates WHERE campaign_id=?",c.id)
  target.exec(`
    INSERT INTO sessions VALUES ('preview','preview','Prototip');
    INSERT INTO events(game_id,session_id,action_id,kind,payload,created)
      SELECT 'preview','preview',id,'d20',json_object('version',version,'value',value),created
      FROM rolls ORDER BY version;
    PRAGMA user_version=1;
  `)
}
