import {randomUUID} from 'node:crypto'
import {renderExport} from './export.mjs'
const base='/games/:game/journal'
const levels=['low','normal','high']
const defaults={quiet:false,sound:true,popup:true,priority:'low',muted:[]}
const actions=new Map(Object.entries({
 prepare:'Priprema susreta',start:'Početak borbe',pause:'Pauza',resume:'Nastavak',next:'Sljedeći potez',
 damage:'Šteta',heal:'Liječenje',temp:'Privremeni HP',death:'Provjera smrti',effect:'Efekt',add:'Novi sudionik',
 end:'Kraj borbe',order:'Redoslijed',spend:'Radnja',configure:'Promjena sudionika',move:'Pomak',
 resolve:'Odluka o pomaku',trade:'Razmjena',approve:'Odobrenje',award:'Dodjela plijena',grant:'Dodjela',
 ask:'Zahtjev za provjeru',cancelCheck:'Povlačenje zahtjeva',define:'Uređivanje priče',advance:'Protok vremena'
}))

export function chronicleRoutes(api,db,ctx){
 const {member,body,atomic,one,all,run,text,list,choice,fail,feed}=ctx
 async function audience(m,target='self'){
   if(target==='self')return m
   if(m.role!=='dm')fail(403)
   if(target==='group')return {game:m.game,id:'',role:'group'}
   const id=text(target)
   if(!await one("SELECT 1 FROM memberships WHERE game_id=? AND identity_id=? AND role!='dm'",m.game,id))fail(404)
   return {game:m.game,id,role:'player'}
 }
 function recaps(m){
   return all(`SELECT id,author,target,session_id,text,intro,revision,published,created FROM journal_recaps WHERE game_id=? AND
    ((author=? AND ?='dm') OR (published=1 AND target IN ('group',?)))`,m.game,m.id,m.role,m.id)
 }
 async function timeline(m,q={},viewer=m){
   const dm=viewer.role==='dm',group=viewer.role==='group'
   const records=await feed(viewer)
   const mine=viewer!==m&&!group?new Set((await feed(m)).map(r=>r.id)):null
   const rows=[]
   const tracks=new Map((await all('SELECT * FROM journal_tracks WHERE game_id=?',m.game)).map(t=>[t.id,JSON.parse(t.state)]))
   for(const r of records){
     if(group&&r.audience!=='all'||mine&&!mine.has(r.id))continue
     const d=r.data??{},fired=Array.isArray(d.fired)?d.fired:[]
     const decisions=fired.filter(n=>n?.kind==='decision').map(n=>n.id)
     const changes=fired.flatMap(n=>n?.def?.effects??[]).concat(d.changes??[],d.command?.effects??[])
     const consequences=[...(r.consequences??[]),...changes.map(x=>Array.isArray(x)?x[0]:x?.key).filter(Boolean)]
     let label=r.text??(r.category+' · '+(d.action??d.command?.action??d.outcome??d.character??r.track??r.id))
     if(fired.length)label=fired.map(n=>n?.def?.title??n?.id).join(' → ')
     if(r.kind==='history'&&!fired.length){
       const c=d.command??d
       if(c.action)label=[actions.get(c.action)??c.action,c.target,c.name,c.amount,c.outcome].filter(v=>v!=null).join(' · ')
       if(r.category==='sheet')label='Izmjena lista · '+d.character
       if(r.category==='roll')label=['Bacanje',d.result?.character,d.result?.label,d.result?.rolls?.map(x=>x.formula+' = '+x.total).join(', ')??JSON.stringify(d.result)].filter(Boolean).join(' · ')
     }
     if(r.category==='story'&&d.command?.action==='improvise')label=d.command.text
     if(r.category==='combat'&&d.command?.title)label='Borba · '+d.command.title
     if(r.track){
       const track=tracks.get(r.track)
       const stage=track?.stages?.[d.stage]
       label=(track?.title??r.track)+' · '+(stage?.text??d.after??d.action)
     }
     rows.push({...r,text:label,minute:r.minute??d.minute??null,decisions,consequences,
       scene:r.scene??(r.category==='story'&&typeof d.before==='string'?d.before:undefined),
       quest:d.quest??(r.category==='quest'?r.track:undefined),location:r.location??d.after?.location??d.map,
       importance:r.importance??'normal'})
   }
   for(const r of await recaps(viewer)){
     if(!r.published)continue
     rows.push({id:'recap:'+r.id,kind:'recap',category:'recap',author:r.author,created:r.created,
       session_id:r.session_id,text:r.text+'\n'+r.intro,importance:'normal',audience:r.target==='group'?'all':'selected'})
   }
   if(dm){
     for(const p of await all(`SELECT p.*,s.ended FROM polls p JOIN sessions s ON p.game_id=s.game_id AND p.session_id=s.id WHERE p.game_id=?`,m.game)){
       const end=Math.min(...[p.closed,p.deadline,p.ended].filter(t=>typeof t==='number'))
       if(end>Date.now())continue
       const counts=JSON.parse(p.counts)
       const result=JSON.parse(p.options).map((option,i)=>option+' ('+counts[i]+')').join(', ')
       rows.push({id:'poll:'+p.id,session_id:p.session_id,kind:'history',category:'poll',audience:'dm',
         created:new Date(end).toISOString().slice(0,19).replace('T',' '),text:p.question+' · '+result,importance:'normal'})
     }
     for(const r of rows){
       const quest=tracks.get(r.quest)
       if(quest?.npcs){r.npcs=quest.npcs;r.locations=quest.locations}
     }
     for(const branch of await all(`SELECT b.* FROM journal_branches b WHERE (game_id=? OR parent=?) AND
       EXISTS(SELECT 1 FROM memberships WHERE game_id=b.game_id AND identity_id=? AND role='dm') AND
       EXISTS(SELECT 1 FROM memberships WHERE game_id=b.parent AND identity_id=? AND role='dm')`,m.game,m.game,m.id,m.id)){
       rows.push({id:'branch:'+branch.game_id,kind:'history',category:'branch',created:branch.created,
         text:branch.parent+' → '+branch.game_id,importance:'normal'})
     }
   }else{
     // Require both past and present publication. Never return the raw story log.
     const published=new Set((await all(`SELECT id FROM story_nodes WHERE game_id=? AND kind='decision'
       AND json_extract(definition,'$.public')=1`,m.game)).map(n=>n.id))
     for(const log of await all('SELECT version,created,session_id,entry FROM story_log WHERE game_id=?',m.game)){
       const data=JSON.parse(log.entry)
       for(const n of data.fired??[]){
         if(n?.kind!=='decision'||!n.def?.public||!published.has(n.id))continue
         rows.push({id:'story:'+log.version+':'+n.id,kind:'history',category:'decision',decisions:[n.id],
           created:log.created,session_id:log.session_id,minute:data.minute??null,text:n.def.title,importance:'normal'})
       }
     }
     // Reconstruct only releases visible at that point, never the entire current definition.
     const seen=new Set()
     for(const log of await all('SELECT * FROM track_log WHERE game_id=? ORDER BY track,version',m.game)){
       const s=tracks.get(log.track),d=JSON.parse(log.detail)
       const allowed=ids=>ids?.includes('all')||(!group&&ids?.includes(viewer.id))
       let label
       if(s.stages){
         if(d.action!=='reveal'||!allowed(d.readers))continue
         const stage=s.stages[d.stage]
         // A group edition always uses the common text.
         label=s.title+' · '+(group?stage.text:stage.variants[viewer.id]??stage.text)
       }else{
         if(d.action==='create'&&s.type!=='hidden'&&allowed(s.readers))seen.add(log.track)
         if(d.action==='reveal'){
           if(!allowed(d.readers))continue
           seen.add(log.track)
         }
         if(!seen.has(log.track))continue
         label=s.title+' · '+(d.after??d.action)
       }
       rows.push({id:'track:'+log.track+':'+log.version,category:s.stages?'discovery':'quest',kind:'history',
         quest:s.stages?undefined:log.track,created:log.created,session_id:log.session_id,minute:log.minute,
         text:label,importance:'normal'})
     }
   }
   const sessions=list(q.sessions??(q.session?[q.session]:[])),categories=list(q.categories??(q.category?[q.category]:[]))
   return rows.filter(r=>(!sessions.length||sessions.includes(r.session_id))&&(!categories.length||categories.includes(r.category))&&
     (!q.player||r.author===q.player||r.readers?.includes(q.player)||r.data?.readers?.includes(q.player))&&
     (!q.kind||r.kind===q.kind)&&(!q.scene||r.scene===q.scene)&&(!q.tag||r.tags?.includes(q.tag))&&
     (!q.search||[r.text,r.location,...(r.tags||[]),...(r.consequences||[])].join(' ').toLowerCase().includes(text(q.search,200).toLowerCase()))&&
     (!q.npc||r.npcs?.includes(q.npc)||r.characters?.includes(q.npc)||r.data?.character===q.npc||r.data?.command?.target===q.npc||r.data?.result?.character===q.npc)&&
     (!q.location||r.location===q.location||r.locations?.includes(q.location)||r.data?.after===q.location)&&
     (!q.quest||r.quest===q.quest)&&(!q.decision||r.decisions?.includes(q.decision))&&
     (!q.consequence||r.consequences?.includes(q.consequence))&&(!q.importance||r.importance===q.importance))
     .sort((a,b)=>(a.created??'').localeCompare(b.created??''))
 }
 api.get(base+'/timeline',async req=>timeline(await member(req),req.query))
 async function draft(m,q){
   const viewer=await audience(m,q.target)
   if(q.session&&!await one('SELECT 1 FROM sessions WHERE game_id=? AND id=?',m.game,text(q.session)))fail(404)
   const rows=(await timeline(m,{session:q.session},viewer)).filter(r=>(r.kind==='history'&&r.data?.command?.action!=='define')||r.kind==='event'&&r.summary)
   const lines=rows.map(r=>'• '+r.text+(r.consequences?.length?' → '+r.consequences.join(', '):''))
   const intro=rows.length?'Prošli put — '+rows.slice(-3).map(r=>r.text.slice(0,200)).join(' · '):'Početak nove pustolovine.'
   return {sources:rows.map(r=>r.id),target:q.target??'self',session:q.session??null,text:lines.join('\n')||'Nema događaja za sažetak.',intro}
 }
 api.get(base+'/recaps',async req=>recaps(await member(req)))
 api.get(base+'/recaps/preview',async req=>draft(await member(req,true),req.query))
 api.post(base+'/recaps',async req=>atomic(db,async()=>{
   const m=await member(req,true),b=body(req),id=randomUUID(),d=await draft(m,b)
   await run('INSERT INTO journal_recaps(game_id,id,author,target,session_id,text,intro,revision,sources) VALUES(?,?,?,?,?,?,?,0,?)',
     m.game,id,m.id,d.target,d.session,d.text,d.intro,JSON.stringify(d.sources))
   return {...d,id,revision:0}
 }))
 api.patch(base+'/recaps/:id',async req=>atomic(db,async()=>{
   const m=await member(req,true),b=body(req),id=text(req.params.id)
   const r=await one('SELECT * FROM journal_recaps WHERE game_id=? AND id=? AND author=?',m.game,id,m.id)
   if(!r)fail(404)
   if(r.revision!==b.revision||r.published)fail(409)
   await audience(m,r.target)
   const publish=choice(b.publish??false,[false,true])
   if(publish&&r.target==='self')fail(403)
   if(publish){
     const current=new Set((await draft(m,{target:r.target,session:r.session_id})).sources)
     if(JSON.parse(r.sources).some(source=>!current.has(source)))fail(409)
   }
   if(b.target!==undefined&&b.target!==r.target)fail(409)
   await run('UPDATE journal_recaps SET text=?,intro=?,revision=revision+1,published=? WHERE game_id=? AND id=?',
     b.text===undefined?r.text:text(b.text,64000),b.intro===undefined?r.intro:text(b.intro,2000),Number(publish),m.game,id)
   return {id,revision:r.revision+1,published:publish}
 }))
 async function settings(m){
   const row=await one('SELECT settings FROM journal_preferences WHERE game_id=? AND actor=?',m.game,m.id)
   return row?JSON.parse(row.settings):defaults
 }
 api.put(base+'/notifications/settings',async req=>atomic(db,async()=>{
   const m=await member(req),b=body(req),s=await settings(m)
   const value={priority:choice(b.priority??s.priority,levels),muted:list(b.muted??s.muted)}
   for(const k of ['quiet','sound','popup'])value[k]=choice(b[k]??s[k],[true,false])
   await run('INSERT INTO journal_preferences VALUES(?,?,?) ON CONFLICT DO UPDATE SET settings=excluded.settings',m.game,m.id,JSON.stringify(value))
   return value
 }))
 async function notices(m){
   const prefs=await settings(m),now=Date.now()
   const receipts=new Map((await all('SELECT * FROM journal_receipts WHERE game_id=? AND actor=?',m.game,m.id)).map(r=>[r.source,r]))
   const items=(await timeline(m)).filter(r=>r.author!==m.id).reverse().map(r=>{
     const receipt=receipts.get(r.id),priority=r.mentions?.includes(m.id)?'high':r.importance
     const unread=!receipt?.acknowledged,until=receipt?.snooze??null
     const alert=unread&&(!until||until<=now)&&!prefs.quiet&&!prefs.muted.includes(r.category)&&levels.indexOf(priority)>=levels.indexOf(prefs.priority)
     return {id:r.id,category:r.category,priority,created:r.created,text:r.text,unread,until,
       acknowledged:receipt?.acknowledged??null,sound:alert&&prefs.sound,popup:alert&&prefs.popup}
   })
   return {settings:prefs,items,unread:items.filter(i=>i.unread).length}
 }
 api.get(base+'/notifications',async req=>notices(await member(req)))
 api.put(base+'/notifications',async req=>atomic(db,async()=>{
   const m=await member(req),b=body(req),source=text(b.id,300)
   if(!(await notices(m)).items.some(i=>i.id===source))fail(404)
   const action=choice(b.action,['ack','snooze','unread'])
   if(action==='snooze'&&(!Number.isSafeInteger(b.minutes)||b.minutes<1||b.minutes>525600))fail(400)
   const now=Date.now()
   await run(`INSERT INTO journal_receipts VALUES(?,?,?,?,?) ON CONFLICT DO UPDATE SET
     acknowledged=excluded.acknowledged,snooze=excluded.snooze`,m.game,m.id,source,
     action==='ack'?now:null,action==='snooze'?now+b.minutes*60000:null)
   return {id:source,action}
 }))
 api.post(base+'/export',async(req,reply)=>{
   const m=await member(req),b=body(req),viewer=await audience(m,b.target)
   const rows=await timeline(m,b,viewer)
   const output=await renderExport(rows,viewer,b,ctx)
   return reply.type(output.mime).header('Content-Disposition','attachment; filename="kronika.'+output.ext+'"')
     .header('X-Content-Type-Options','nosniff').send(output.data)
 })
}
