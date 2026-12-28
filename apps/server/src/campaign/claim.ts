import type {Db} from '../storage/db.ts'

// Run only inside the approved membership transaction, before removing the guest.
// Preserve historical audit actors. Transfer current access, not roles or login sessions.
export async function claimGuest(db:Db,game:string,guest:string,account:string){
 await db.prepare('UPDATE poll_voters SET voter=? WHERE game_id=? AND voter=? AND NOT EXISTS (SELECT 1 FROM poll_voters v WHERE v.game_id=poll_voters.game_id AND v.poll=poll_voters.poll AND v.voter=?)')
   .run(account,game,guest,account)
 const refs=[
   ['draft_versions','owner'],['journal_preferences','actor'],['journal_receipts','actor'],
   ['map_marks','author'],['mark_bin','author'],['map_views','viewer'],
   ['asset_readers','reader'],['channel_levels','listener'],['delegation','controller'],
   ['journal_recaps','target'],['note_bin','actor']
 ]
 for(const [table,column] of refs){
   await db.prepare(`UPDATE ${table} SET ${column}=? WHERE game_id=? AND ${column}=?`).run(account,game,guest)
 }
 await db.prepare("UPDATE sheet_requests SET applicant=? WHERE game_id=? AND applicant=? AND status='pending'").run(account,game,guest)
 await db.prepare("UPDATE combat_log SET actor=? WHERE game_id=? AND actor=? AND audience='private'").run(account,game,guest)
 function recipients(ids:string[]){return [...new Set(ids.map(x=>x===guest?account:x))].sort()}
 for(const r of await db.prepare('SELECT * FROM journal WHERE game_id=? AND (author=? OR instr(readers,?) OR instr(content,?))').all(game,guest,guest,guest)){
   const content=JSON.parse(String(r.content)),readers:string[]=JSON.parse(String(r.readers))
   if(r.author!==guest&&!readers.includes(guest)&&!content.mentions?.includes(guest))continue
   if(content.mentions)content.mentions=recipients(content.mentions)
   const author=r.author===guest?account:r.author
   await db.prepare('UPDATE journal SET author=?,readers=?,content=?,version=version+1 WHERE game_id=? AND id=?')
     .run(author,JSON.stringify(recipients(readers).filter(x=>x!==author)),JSON.stringify(content),game,r.id)
 }
 function moveKey(dictionary:Record<string,unknown>|undefined){
   if(dictionary&&Object.hasOwn(dictionary,guest)){
     dictionary[account]=dictionary[guest]
     delete dictionary[guest]
   }
 }
 for(const row of await db.prepare('SELECT id,state FROM maps WHERE game_id=? AND instr(state,?)').all(game,guest)){
   const s=JSON.parse(String(row.state))
   for(const state of [s,s.fogUndo,s.fogRedo])moveKey(state?.personal)
   for(const request of Object.values(s.pending??{}) as {actor:string}[])if(request.actor===guest)request.actor=account
   await db.prepare('UPDATE maps SET state=?,version=version+1 WHERE game_id=? AND id=?').run(JSON.stringify(s),game,row.id)
 }
 for(const row of await db.prepare('SELECT track,version,detail FROM track_log WHERE game_id=? AND instr(detail,?)').all(game,guest)){
   const detail=JSON.parse(String(row.detail))
   if(!Array.isArray(detail.readers)||!detail.readers.includes(guest))continue
   detail.readers=recipients(detail.readers)
   await db.prepare('UPDATE track_log SET detail=? WHERE game_id=? AND track=? AND version=?').run(JSON.stringify(detail),game,row.track,row.version)
 }
 for(const row of await db.prepare('SELECT id,state FROM journal_tracks WHERE game_id=? AND instr(state,?)').all(game,guest)){
   const s=JSON.parse(String(row.state))
   if(s.readers)s.readers=recipients(s.readers)
   for(const stage of s.stages??[]){
     stage.seen=recipients(stage.seen)
     moveKey(stage.variants)
   }
   await db.prepare('UPDATE journal_tracks SET state=?,version=version+1 WHERE game_id=? AND id=?').run(JSON.stringify(s),game,row.id)
 }
}
