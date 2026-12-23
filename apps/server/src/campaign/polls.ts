import {randomUUID} from 'node:crypto'
import type {FastifyInstance} from 'fastify'
import type {SQLInputValue} from 'node:sqlite'
import type {Db} from '../storage/db.ts'
import type {GameContext} from './games.ts'

export function pollRoutes(api:FastifyInstance,db:Db,ctx:GameContext){
  const base='/games/:game/polls'
  const all=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).all(...args)
  const one=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).get(...args)
  const run=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).run(...args)
  const roster=(game:string)=>all(`SELECT m.identity_id AS id,coalesce('@'||a.username,'Gost '||substr(m.identity_id,1,8)) AS label
    FROM memberships m LEFT JOIN accounts a ON m.identity_id=a.id WHERE game_id=? AND role!='dm' ORDER BY label`,game)
  function clean(value:unknown,max:number){
    if(typeof value!=='string'||!value.trim()||value.trim().length>max)return ctx.fail(400)
    return value.trim()
  }
  const lookup=`SELECT p.*,s.status,s.title,s.ended FROM polls p JOIN sessions s ON s.game_id=p.game_id AND s.id=p.session_id WHERE p.game_id=?`
  api.get(base,async req=>{
    const {game,id,role}=await ctx.member(req),dm=role==='dm',now=Date.now()
    const rows=await all(lookup+` AND (? OR EXISTS(SELECT 1 FROM poll_voters v WHERE v.game_id=p.game_id AND v.poll=p.id AND v.voter=?))
      ORDER BY p.created DESC,p.rowid DESC`,game,Number(dm),id)
    const polls=[]
    for(const p of rows){
      const voters=await all('SELECT voter,label,voted,public_choice FROM poll_voters WHERE game_id=? AND poll=? ORDER BY label',game,p.id)
      const me=voters.find(v=>v.voter===id)
      const closedAt=Math.min(...[p.closed,p.deadline,p.ended].filter(t=>typeof t==='number').map(Number))
      const closed=closedAt<=now||p.status==='ended'
      const anonymous=!!p.anonymous
      const totals:number[]=JSON.parse(String(p.counts))
      polls.push({id:p.id,session:p.session_id,title:p.title,question:p.question,options:JSON.parse(String(p.options)),
        created:p.created,deadline:p.deadline,anonymous,closed,closedAt:closed&&Number.isFinite(closedAt)?closedAt:null,
        paused:p.status==='paused',voted:!!me?.voted,total:voters.length,received:totals.reduce((a,b)=>a+b,0),
        counts:!anonymous||closed?totals:undefined,
        ballots:anonymous?undefined:voters.filter(v=>v.voted).map(v=>({label:v.label,choice:v.public_choice})),
        invited:dm?voters.map(v=>v.label):undefined})
    }
    return {now,polls,members:dm?await roster(game):undefined}
  })
  api.post(base,async req=>ctx.atomic(db,async()=>{
    const {game,id}=await ctx.member(req,true),b=ctx.body(req)
    const session=await one("SELECT id FROM sessions WHERE game_id=? AND status='active'",game)
    if(!session||session.id!==b.session)return ctx.fail(409)
    const question=clean(b.question,500)
    if(!Array.isArray(b.options)||b.options.length<2||b.options.length>12||typeof b.anonymous!=='boolean')return ctx.fail(400)
    const options=b.options.map(v=>clean(v,160))
    if(new Set(options.map(s=>s.toLowerCase())).size!==options.length)return ctx.fail(400)
    if(!Array.isArray(b.voters)||!b.voters.length||new Set(b.voters).size!==b.voters.length)return ctx.fail(400)
    const members=await roster(game),voters=b.voters.map(k=>members.find(m=>m.id===k)??ctx.fail(400))
    const seconds=b.seconds??0
    if(typeof seconds!=='number'||!Number.isInteger(seconds)||seconds<0||seconds>86400)return ctx.fail(400)
    const now=Date.now(),poll=randomUUID()
    await run('INSERT INTO polls VALUES(?,?,?,?,?,?,?,?,?,NULL)',game,session.id,poll,question,JSON.stringify(options),
      JSON.stringify(options.map(()=>0)),Number(b.anonymous),now,seconds?now+seconds*1000:null)
    for(const voter of voters)await run('INSERT INTO poll_voters(game_id,poll,voter,label) VALUES(?,?,?,?)',game,poll,voter.id,voter.label)
    await ctx.audit(id,id,'poll.open',{poll},game)
    return {poll}
  }))
  api.post(base+'/:poll',async req=>ctx.atomic(db,async()=>{
    const {game,id,role}=await ctx.member(req),{poll}=req.params as {poll:string},b=ctx.body(req),now=Date.now()
    const p=await one(lookup+' AND p.id=?',game,poll)
    const voter=await one('SELECT voted FROM poll_voters WHERE game_id=? AND poll=? AND voter=?',game,poll,id)
    if(!p||(!voter&&role!=='dm'))return ctx.fail(404)
    if(p.closed!==null||p.status==='ended'||(p.deadline!==null&&Number(p.deadline)<=now))return ctx.fail(409)
    if(b.action==='close'){
      if(role!=='dm')return ctx.fail(403)
      await run('UPDATE polls SET closed=? WHERE game_id=? AND id=?',now,game,poll)
      await ctx.audit(id,id,'poll.close',{poll},game)
    }else{
      if(!voter)return ctx.fail(403)
      if(voter.voted||p.status!=='active')return ctx.fail(409)
      const totals:number[]=JSON.parse(String(p.counts)),choice=b.choice
      if(b.action!=='vote'||typeof choice!=='number'||!Number.isInteger(choice)||choice<0||choice>=totals.length)return ctx.fail(400)
      // Anonymous votes increment only the aggregate. No individual choice in logs.
      await run('UPDATE poll_voters SET voted=1,public_choice=? WHERE game_id=? AND poll=? AND voter=?',p.anonymous?null:choice,game,poll,id)
      totals[choice]++
      const remaining=await one('SELECT 1 FROM poll_voters WHERE game_id=? AND poll=? AND voted=0',game,poll)
      await run('UPDATE polls SET counts=?,closed=? WHERE game_id=? AND id=?',JSON.stringify(totals),remaining?null:now,game,poll)
    }
    return {ok:true}
  }))
}
