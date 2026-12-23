import {startNeonSaints} from './neon.ts'
import {rollback} from '../assets/media.ts'
import {claimGuest} from './claim.ts'
import {pollRoutes} from './polls.ts'
import {approvalRoutes} from './approvals.ts'
import {checkpointRoutes,saveDue} from '../storage/checkpoints.ts'
import type {FastifyInstance,FastifyRequest} from 'fastify'
import type {DatabaseSync,SQLInputValue} from 'node:sqlite'
import {randomUUID,randomBytes,createHash} from 'node:crypto'
import {createRequire} from 'node:module'

// Local QRCode encoder from qrcode-terminal 0.12.0, licenses in qr/.
const QR=createRequire(import.meta.url)('./qr/index.js')
function qrSvg(value:string){
  const qr=new QR(-1,0)
  qr.addData(value)
  qr.make()
  const n=qr.getModuleCount()
  let path=''
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="'+path+'"/></svg>'
}
const hash=(value:string)=>createHash('sha256').update(value).digest('hex')
const params=(req:FastifyRequest)=>req.params as Record<string,string>
export interface GameContext {
  assetDir?:string
  beforeRestore?:()=>void
  current:(r:FastifyRequest)=>{id:string}
  member:(r:FastifyRequest,dm?:boolean)=>{id:string,game:string,role:string}
  audit:(actor:string,subject:string,action:string,changes:unknown,game:string)=>void
  body:(r:FastifyRequest)=>Record<string,unknown>
  name:(value:unknown)=>string
  fail:(status:number)=>never
  atomic:<T>(db:DatabaseSync,fn:()=>T)=>T
}

export function gameRoutes(api:FastifyInstance,db:DatabaseSync,ctx:GameContext){
  pollRoutes(api,db,ctx)
  approvalRoutes(api,db,ctx)
  const {current,member,audit,body,name,atomic}=ctx
  function fail(code:number):never{return ctx.fail(code)}
  const one=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).get(...args)
  const all=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).all(...args)
  const run=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).run(...args)
  const registered=(req:FastifyRequest)=>{
    const {id}=current(req)
    if(!one('SELECT id FROM accounts WHERE id=?',id))fail(403)
    return id
  }
  function available(game:string,id:string){
    if(!one('SELECT 1 FROM games JOIN game_settings ON game_id=id WHERE id=? AND NOT locked AND NOT archived',game)
      ||one('SELECT 1 FROM bans WHERE game_id=? AND identity_id=?',game,id))fail(403)
    if(one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,id))fail(409)
  }
  function live(game:string){
    return one("SELECT * FROM sessions WHERE game_id=? AND status IN ('active','paused')",game)
  }
  api.post('/games',async req=>{
    const created:string[]=[]
    try{return atomic(db,()=>{
    const id=registered(req),title=name(body(req).title),game=randomUUID()
    run("INSERT INTO games VALUES(?,'neon-saints','start',0)",game)
    run('INSERT INTO game_settings(game_id,title) VALUES(?,?)',game,title)
    run("INSERT INTO memberships(game_id,identity_id,role) VALUES(?,?,'dm')",game,id)
    if(body(req).roster==='neon-saints')startNeonSaints(db,game,id,ctx.assetDir,created)
    else run("INSERT INTO game_characters(game_id,campaign_id,template_id) SELECT ?,campaign_id,id FROM character_templates WHERE campaign_id='neon-saints'",game)
    audit(id,id,'game.create',{title},game)
    return {game}
    })}catch(error){rollback(created);throw error}
  })
  const base='/games/:game'
  // Connection signals are transient and never change session attendance.
  const signals=new Map<string,number>()
  api.post(base+'/presence',async req=>{
    const {game,id,role}=member(req)
    const now=Date.now()
    for(const [key,until] of signals)if(until<=now)signals.delete(key)
    signals.set(game+'/'+id,now+30000)
    const session=live(game)
    const status=session?.status??null
    if(role!=='dm')return {status,role,title:one('SELECT title FROM game_settings WHERE game_id=?',game)?.title}
    const members=all(`SELECT m.identity_id,m.role,m.read_all,m.edit_all,a.display_name,a.username,t.present
      FROM memberships m LEFT JOIN accounts a ON a.id=m.identity_id
      LEFT JOIN attendance t ON t.game_id=m.game_id AND t.session_id=? AND t.participant=m.identity_id
      WHERE m.game_id=? AND m.role!='dm' ORDER BY a.display_name,m.identity_id`,session?.id??null,game)
    return {status,session:session?.id??null,members:members.map(m=>({...m,recent:signals.has(game+'/'+m.identity_id)})),
      pending:all(`SELECT r.id,r.guest,a.username,a.display_name FROM requests r JOIN accounts a ON a.id=r.applicant
        WHERE r.game_id=? AND r.state='pending'`,game)}
  })
  api.get('/join/:request',async req=>{
    const row=one('SELECT state FROM requests WHERE id=? AND applicant=?',params(req).request,registered(req))
    return row??fail(404)
  })
  api.get(base,async req=>{
    const {game,role}=member(req)
    const details=one('SELECT g.*,s.title,s.locked FROM games g JOIN game_settings s ON g.id=s.game_id WHERE g.id=?',game)
    const current=one('SELECT current_node,definition FROM story_state JOIN story_nodes ON story_nodes.game_id=story_state.game_id AND id=current_node WHERE story_state.game_id=?',game)
    if(details&&current)details.scene_id=role==='dm'||JSON.parse(String(current.definition)).public?current.current_node:null
    const members=role==='dm'?all(`SELECT m.identity_id,m.role,a.display_name FROM memberships m
      LEFT JOIN accounts a ON a.id=m.identity_id WHERE m.game_id=?`,game):undefined
    const statistics=role==='dm'?one(`SELECT count(*) AS sessions,coalesce(sum(elapsed),0) AS elapsed,
      (SELECT count(*) FROM events WHERE game_id=?) AS events FROM sessions WHERE game_id=? AND status='ended'`,game,game):undefined
    return {details,members,role,statistics}
  })
  const checkpoints=checkpointRoutes(api,db,ctx)
  api.patch(base,async req=>atomic(db,()=>{
    const {game,id}=member(req,true),b=body(req)
    if(typeof b.archived==='boolean'){
      if(game==='preview'||live(game))fail(409)
      run('UPDATE games SET archived=? WHERE id=?',Number(b.archived),game)
    }else if(typeof b.locked==='boolean'){
      run('UPDATE game_settings SET locked=? WHERE game_id=?',Number(b.locked),game)
    }else fail(400)
    audit(id,id,'game.settings',{archived:b.archived,locked:b.locked},game)
    return {ok:true}
  }))
  api.delete(base+'/members/:target',async req=>atomic(db,()=>{
    const {id,game}=member(req,true),{target}=params(req)
    const ban=(req.query as {ban?:string}).ban==='true'
    if(id===target)fail(403)
    if(!run('DELETE FROM memberships WHERE game_id=? AND identity_id=?',game,target).changes)fail(404)
    if(ban)run('INSERT INTO bans VALUES(?,?)',game,target)
    run("UPDATE requests SET state='rejected' WHERE game_id=? AND (applicant=? OR guest=?) AND state='pending'",game,target,target)
    audit(id,target,'member.remove',{ban},game)
    return {ok:true}
  }))
  api.delete(base+'/bans/:target',async req=>atomic(db,()=>{
    const {id,game}=member(req,true),{target}=params(req)
    if(!run('DELETE FROM bans WHERE game_id=? AND identity_id=?',game,target).changes)fail(404)
    audit(id,target,'member.unban',{},game)
    return {ok:true}
  }))
  api.post(base+'/invites',async req=>atomic(db,()=>{
    const {id,game}=member(req,true),b=body(req)
    const target=b.target??null,expires=b.expires,max=b.maxUses??1
    if(typeof expires!=='number'||!Number.isSafeInteger(expires)||expires<=Date.now()
      ||typeof max!=='number'||!Number.isSafeInteger(max)||max<1||typeof b.approval!=='boolean')fail(400)
    if(target!==null&&(typeof target!=='string'||!one('SELECT id FROM accounts WHERE id=?',target)))fail(400)
    const code=randomBytes(16).toString('base64url'),invite=randomUUID()
    run('INSERT INTO invites(id,game_id,digest,target,expires,max_uses,approval) VALUES(?,?,?,?,?,?,?)',
      invite,game,hash(code),target,expires,max,Number(b.approval))
    audit(id,id,'invite.create',{invite,target,expires,max},game)
    const link='http://'+req.headers.host+'/#join='+code
    return {invite,code,link,qr:qrSvg(link)}
  }))
  api.get(base+'/invites',async req=>{
    const {game}=member(req,true)
    return all(`SELECT id,target,expires,max_uses,uses,approval,revoked,
      (NOT revoked AND expires>? AND uses<max_uses) AS active FROM invites WHERE game_id=?`,Date.now(),game)
  })
  api.delete(base+'/invites/:invite',async req=>atomic(db,()=>{
    const {id,game}=member(req,true),{invite}=params(req)
    if(!run('UPDATE invites SET revoked=1 WHERE game_id=? AND id=?',game,invite).changes)fail(404)
    run("UPDATE requests SET state='rejected' WHERE invite=? AND state='pending'",invite)
    audit(id,id,'invite.revoke',{invite},game)
    return {ok:true}
  }))
  function accept(game:string,applicant:string,invite:string|null,guest:string|null){
    available(game,applicant)
    if(invite&&!run(`UPDATE invites SET uses=uses+1 WHERE id=? AND game_id=? AND NOT revoked AND expires>?
      AND uses<max_uses AND (target IS NULL OR target=?)`,invite,game,Date.now(),applicant).changes)fail(409)
    run("INSERT INTO memberships(game_id,identity_id,role) VALUES(?,?,'player')",game,applicant)
    if(guest){
      if(!one("SELECT 1 FROM memberships WHERE game_id=? AND identity_id=? AND role='guest'",game,guest))fail(409)
      if(!one('SELECT 1 FROM auth_sessions WHERE identity_id=? AND expires>?',guest,Date.now()))fail(409)
      claimGuest(db,game,guest,applicant)
      run('UPDATE character_owners SET identity_id=? WHERE game_id=? AND identity_id=?',applicant,game,guest)
      run('DELETE FROM memberships WHERE game_id=? AND identity_id=?',game,guest)
      run('DELETE FROM auth_sessions WHERE identity_id=?',guest)
      run("UPDATE requests SET state='rejected' WHERE guest=? AND state='pending'",guest)
    }
  }
  api.post('/join',async req=>atomic(db,()=>{
    const id=registered(req),b=body(req),request=randomUUID()
    let invite:string|null=null,guest:string|null=null,game:string,pending=true
    if(typeof b.code==='string'){
      const row=one(`SELECT * FROM invites WHERE digest=? AND NOT revoked AND expires>? AND uses<max_uses
        AND (target IS NULL OR target=?)`,hash(b.code),Date.now(),id)
      if(!row)fail(403)
      invite=String(row.id);game=String(row.game_id);pending=!!row.approval
      if(one("SELECT 1 FROM requests WHERE applicant=? AND invite=? AND state='accepted'",id,invite))fail(409)
    }else if(typeof b.guestToken==='string'){
      const row=one(`SELECT game_id,identity_id FROM auth_sessions JOIN memberships USING(identity_id)
        WHERE digest=? AND expires>? AND role='guest'`,hash(b.guestToken),Date.now())
      if(!row)fail(403)
      guest=String(row.identity_id);game=String(row.game_id)
    }else fail(400)
    available(game,id)
    run(`UPDATE requests SET state='rejected' WHERE state='pending' AND game_id=? AND applicant=?
      AND invite IN (SELECT id FROM invites WHERE revoked OR expires<=? OR uses>=max_uses)`,game,id,Date.now())
    if(one("SELECT 1 FROM requests WHERE game_id=? AND applicant=? AND state='pending'",game,id))fail(409)
    if(!pending)accept(game,id,invite,null)
    const state=pending?'pending':'accepted'
    run('INSERT INTO requests VALUES(?,?,?,?,?,?)',request,game,id,invite,guest,state)
    audit(id,id,'join.'+state,{request,guest},game)
    return {request,game,state}
  }))
  api.get(base+'/requests',async req=>{
    const {game}=member(req,true)
    return all('SELECT r.*,a.display_name FROM requests r JOIN accounts a ON r.applicant=a.id WHERE game_id=?',game)
  })
  api.post(base+'/requests/:request',async req=>atomic(db,()=>{
    const {id,game}=member(req,true),{request}=params(req),{approve}=body(req)
    if(typeof approve!=='boolean')fail(400)
    const row=one("SELECT * FROM requests WHERE game_id=? AND id=? AND state='pending'",game,request)
    if(!row)fail(409)
    const applicant=String(row.applicant)
    if(approve)accept(game,applicant,row.invite as string|null,row.guest as string|null)
    const state=approve?'accepted':'rejected'
    run('UPDATE requests SET state=? WHERE id=?',state,request)
    audit(id,applicant,'join.'+state,{request,guest:row.guest},game)
    return {state}
  }))

  const sessions=base+'/sessions'
  api.post(sessions,async req=>atomic(db,()=>{
    const {id,game}=member(req,true),b=body(req),session=randomUUID()
    const title=name(b.title),when=b.scheduled??null
    if(when!==null&&(typeof when!=='number'||!Number.isSafeInteger(when)||when<0))fail(400)
    run("INSERT INTO sessions(game_id,id,title,status,scheduled) VALUES(?,?,?,'scheduled',?)",game,session,title,when)
    audit(id,id,'session.schedule',{session,title,when},game)
    return {session}
  }))
  api.get(sessions,async req=>{
    const {game,role}=member(req)
    const rows=all(`SELECT id,title,status,scheduled,started,ended,elapsed+max(0,?-coalesce(running_since,?)) AS duration,
      CASE WHEN ?='dm' THEN summary END AS summary FROM sessions WHERE game_id=?`,Date.now(),Date.now(),role,game)
    return {sessions:rows,attendance:role==='dm'?all('SELECT * FROM attendance WHERE game_id=?',game):undefined}
  })
  api.patch(sessions+'/:session',async req=>atomic(db,()=>{
    const {id,game}=member(req,true),{session}=params(req),b=body(req),now=Date.now()
    const row=one('SELECT * FROM sessions WHERE game_id=? AND id=?',game,session)
    if(!row)fail(404)
    const action=b.action
    if(action==='summary'){
      if(row.status!=='ended'||typeof b.summary!=='string'||b.summary.length>20000)fail(400)
      run('UPDATE sessions SET summary=? WHERE game_id=? AND id=?',b.summary,game,session)
    }else{
      const valid=action==='start'?row.status==='scheduled'&&!live(game):
        action==='pause'?row.status==='active':action==='resume'?row.status==='paused':
        action==='end'&&['active','paused'].includes(String(row.status))
      if(!valid)fail(409)
      if(action==='start')checkpoints.save(game,id,session,'before',now)
      if(row.status==='active')saveDue(db,now,game)
      const status=action==='end'?'ended':action==='pause'?'paused':'active'
      const elapsed=Number(row.elapsed)+(row.running_since===null?0:Math.max(0,now-Number(row.running_since)))
      run(`UPDATE sessions SET status=?,started=coalesce(started,?),running_since=?,elapsed=?,ended=?
        WHERE game_id=? AND id=?`,status,now,status==='active'?now:null,elapsed,status==='ended'?now:null,game,session)
      run('INSERT INTO events(game_id,session_id,action_id,kind,payload) VALUES(?,?,?,?,?)',
        game,session,randomUUID(),'session.'+action,JSON.stringify({actor:id}))
      if(status==='ended'){
        run(`UPDATE combat_state SET state=json_set(json_remove(state,'$.undo','$.redo'),'$.status','paused'),version=version+1
             WHERE game_id=? AND json_extract(state,'$.status')='active'`,game)
        run('DELETE FROM delegation WHERE game_id=? AND session_id=?',game,session)
        const summary=all('SELECT created,kind FROM events WHERE game_id=? AND session_id=? ORDER BY seq',game,session)
          .map(e=>e.created+' '+e.kind).join('\n')
        run('UPDATE sessions SET summary=? WHERE game_id=? AND id=?',summary,game,session)
        checkpoints.save(game,id,session,'after',now)
      }
    }
    audit(id,id,'session.'+action,{session},game)
    return {ok:true}
  }))
  api.put(sessions+'/:session/attendance/:target',async req=>atomic(db,()=>{
    const {id,game}=member(req,true),{session,target}=params(req),{present,controller}=body(req)
    if(typeof present!=='boolean'||live(game)?.id!==session)fail(409)
    if(!one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,target))fail(404)
    if(controller!=null&&typeof controller!=='string')fail(400)
    if(!present&&controller!=null&&(typeof controller!=='string'||controller===target||
      !one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,controller)||
      one('SELECT 1 FROM attendance WHERE game_id=? AND session_id=? AND participant=? AND NOT present',game,session,controller)))fail(400)
    run('INSERT INTO attendance VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET present=excluded.present',game,session,target,Number(present))
    run('DELETE FROM delegation WHERE game_id=? AND session_id=? AND character IN (SELECT template_id FROM character_owners WHERE game_id=? AND identity_id=?)',game,session,game,target)
    if(!present){
      run('UPDATE delegation SET controller=NULL WHERE game_id=? AND session_id=? AND controller=?',game,session,target)
      run('INSERT INTO delegation SELECT game_id,?,template_id,? FROM character_owners WHERE game_id=? AND identity_id=?',
        session,typeof controller==='string'?controller:null,game,target)
    }
    audit(id,target,'attendance',{session,present,controller:present?null:controller},game)
    return {ok:true}
  }))
}
