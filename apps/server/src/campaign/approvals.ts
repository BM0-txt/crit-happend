import type {FastifyInstance} from 'fastify'
import type {Db} from '../storage/db.ts'
import type {GameContext} from './games.ts'
import {load,type Bundle} from '../inventory/model.ts'

export function approvalRoutes(api:FastifyInstance,db:Db,ctx:GameContext){
  api.get('/games/:game/approvals',async req=>{
    const {game}=await ctx.member(req,true)
    const rows=(sql:string)=>db.prepare(sql).all(game)
    const joins=await rows(`SELECT r.id,r.guest,a.username,a.display_name FROM requests r JOIN accounts a ON r.applicant=a.id
      WHERE r.game_id=? AND r.state='pending'`)
    const sheets=(await rows(`SELECT r.id,r.character,r.applicant,r.changes,s.sheet,a.username FROM sheet_requests r
      JOIN sheets s ON s.game_id=r.game_id AND s.id=r.character LEFT JOIN accounts a ON a.id=r.applicant
      WHERE r.game_id=? AND r.status='pending'`)).map(({changes,sheet,...r})=>{
        const current=JSON.parse(String(sheet))
        return {...r,name:current.nickname||current.name||r.character,
          changes:Object.entries(JSON.parse(String(changes))).map(([key,value])=>({key,value,before:current[key]}))}
      })
    const moves=(await rows("SELECT id,title,version,state FROM maps WHERE game_id=? AND EXISTS(SELECT 1 FROM json_each(state,'$.pending'))"))
      .flatMap(({state,...row})=>{
        const map=JSON.parse(String(state))
        return Object.keys(map.pending).map(token=>({...row,token,label:map.tokens[token]?.label||token,...map.pending[token]}))
      })
    const {s,version}=await load(db,game)
    const box=(id:string)=>[s.boxes[id]?.owner,s.boxes[id]?.name||id].filter(Boolean).join(' · ')
    const describe=(b:Bundle)=>[
      ...Object.entries(b.items).map(([k,n])=>n+' × '+(s.items[k]?.name||k)),
      ...Object.entries(b.money).map(([k,n])=>n+' '+(s.currencies[k]?.name||k))
    ].join(', ')||'—'
    const offers=s.approval?Object.entries(s.offers).filter(([,o])=>!o.approved).map(([id,o])=>({
      id,a:box(o.a),b:box(o.b),left:describe(o.left),right:describe(o.right),confirmed:Object.keys(o.confirmed).length
    })):[]
    const items=Object.entries(s.requests).flatMap(([key,targets])=>{
      const [from,item]=key.split(':')
      return targets.map(to=>({from,item,to,name:s.items[item]?.name||item,source:box(from),target:box(to),stock:s.boxes[from]?.items[item]||0}))
    })
    const history=await rows(`SELECT h.created,h.action,h.subject,a.username FROM account_history h LEFT JOIN accounts a ON a.id=h.subject
      WHERE h.game_id=? AND h.action IN ('sheet.approved','sheet.rejected','join.accepted','join.rejected') ORDER BY h.seq DESC LIMIT 30`)
    const choices=await rows('SELECT c.request,c.character,c.applicant,a.username FROM character_choices c LEFT JOIN accounts a ON a.id=c.applicant WHERE c.game_id=?')
    return {choices,joins,sheets,moves,version,offers,items,history}
  })
}
