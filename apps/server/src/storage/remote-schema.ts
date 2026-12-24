import type {Client} from '@libsql/client'
import {initial,migrationFile,schemaVersion} from './schema.ts'

// A hosted libSQL database refuses PRAGMA user_version=N, so the applied version
// is kept in a table and that line is taken out of each migration file.
const withoutVersion=(sql:string)=>sql.replace(/^[ \t]*PRAGMA\s+user_version\s*=\s*\d+\s*;?[ \t]*$/gim,'')
const missing=(error:unknown)=>/no such table/i.test(String((error as Error)?.message??error))

export async function remoteVersion(client:Client){
  try{
    const result=await client.execute('SELECT coalesce(max(version),0) AS version FROM schema_migrations')
    return Number(result.rows[0]?.version??0)
  }catch(error){
    if(missing(error))return 0
    throw error
  }
}

// Brings the database up to the newest migration, one transaction per version,
// so a second build doing the same at the same time only repeats the check.
export async function migrateRemote(client:Client,log:(line:string)=>void=()=>{}){
  await client.execute('CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY,applied INTEGER NOT NULL) STRICT')
  for(;;){
    const tx=await client.transaction('write')
    try{
      const current=Number((await tx.execute('SELECT coalesce(max(version),0) AS version FROM schema_migrations')).rows[0]?.version??0)
      if(current>schemaVersion)throw Error('Baza je novija od koda: '+current+' > '+schemaVersion)
      if(current===schemaVersion){await tx.rollback();return current}
      const next=current+1
      if(next===1){
        const steps:{sql:string,args?:string[]}[]=[]
        initial({exec:sql=>{steps.push({sql})},run:(sql,...args)=>{steps.push({sql,args})}})
        for(const step of steps){
          if(step.args)await tx.execute({sql:step.sql,args:step.args})
          else await tx.executeMultiple(withoutVersion(step.sql))
        }
      }else await tx.executeMultiple(withoutVersion(migrationFile(next)))
      await tx.execute({sql:'INSERT INTO schema_migrations VALUES(?,?)',args:[next,Date.now()]})
      await tx.commit()
      log('migration '+next+' applied')
    }catch(error){
      await tx.rollback().catch(()=>{})
      throw error
    }finally{tx.close()}
  }
}
