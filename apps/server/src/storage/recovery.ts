import type {DatabaseSync} from 'node:sqlite'
import {asDb,type Db} from './db.ts'

// heartbeat and startRun belong to the long-running local server and stay
// synchronous: the exit handler that closes a run cannot wait for a promise.

export function heartbeat(db:DatabaseSync,now=Date.now()){
 db.prepare('UPDATE recovery_run SET heartbeat=? WHERE singleton=1 AND ended IS NULL').run(now)
}
export function startRun(db:DatabaseSync,now=Date.now()){
 db.exec('BEGIN IMMEDIATE')
 try{
   const previous=db.prepare('SELECT * FROM recovery_run WHERE singleton=1').get()
   const interrupted=previous?.ended===null?previous.started:null
   if(previous){
     // Never charge players for the interval while the local server was offline.
     const last=Math.min(now,Number(previous.ended??previous.heartbeat))
     db.prepare("UPDATE sessions SET status='paused',elapsed=elapsed+max(0,?-coalesce(running_since,?)),running_since=NULL WHERE status='active'").run(last,last)
     db.exec("UPDATE combat_state SET state=json_set(json_remove(state,'$.undo','$.redo'),'$.status','paused'),version=version+1 WHERE json_extract(state,'$.status')='active'")
   }
   db.prepare('INSERT OR REPLACE INTO recovery_run VALUES(1,?,NULL,?,?)').run(now,interrupted,now)
   db.exec('COMMIT')
 }catch(error){
   if(db.isTransaction)db.exec('ROLLBACK')
   throw error
 }
 return ()=>db.prepare('UPDATE recovery_run SET ended=? WHERE singleton=1 AND started=?').run(Date.now(),now)
}
export async function purgeExpired(source:Db|DatabaseSync,now=Date.now()){
 const db=asDb(source)
 for(const table of ['mix_bin','mark_bin']){
   await db.prepare(`DELETE FROM ${table} WHERE rowid IN (SELECT b.rowid FROM ${table} b LEFT JOIN bin_policy p ON p.game_id=b.game_id
     WHERE coalesce(p.days,30)>0 AND b.removed<=?-coalesce(p.days,30)*86400000)`).run(now)
 }
 await db.prepare('DELETE FROM presence WHERE until<=?').run(now)
 await db.prepare('DELETE FROM login_attempts WHERE started<=?').run(now-86400000)
 return (await db.prepare(`DELETE FROM journal WHERE kind='note' AND (game_id,id) IN
   (SELECT b.game_id,b.note FROM note_bin b LEFT JOIN bin_policy p ON p.game_id=b.game_id
    WHERE coalesce(p.days,30)>0 AND b.removed<=?-coalesce(p.days,30)*86400000)`).run(now)).changes
}
