import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import Fastify from 'fastify'
import {registerAccounts} from '../apps/server/src/auth/accounts.ts'
import {openDatabase} from '../apps/server/src/storage/database.ts'
import {createBackup,restoreBackup} from '../apps/server/src/storage/backup.mjs'

test('phase 02: disk snapshot while playing, fresh login, permissions, resume and independent branch',async t=>{
 const root=mkdtempSync(join(tmpdir(),'dnd-phase02-'))
 const repo=join(root,'archives'),copy=join(root,'copy')
 const handles=[]
 t.after(async()=>{
   for(const {app,db} of handles){await app.close();db.close()}
   rmSync(root,{recursive:true,force:true})
 })
 function server(dir){
   for(const k of ['data','backups','assets'])mkdirSync(join(dir,k),{recursive:true})
   const db=openDatabase(dir),app=Fastify()
   handles.push({app,db})
   registerAccounts(app,db,randomUUID(),join(dir,'assets'),()=>createBackup(dir,repo))
   return async(method,url,user,payload,status=200)=>{
     const headers={host:'127.0.0.1:4174'}
     if(user)headers.authorization='Bearer '+user.token
     const res=await app.inject({method,url:'/api'+url,headers,payload})
     assert.equal(res.statusCode,status,method+' '+url+' '+res.statusCode)
     return res.json()
   }
 }
 const call=server(root)
 const credentials={username:'CampaignDM',password:'only-for-tests'}
 const player={username:'CampaignPlayer',password:'only-for-tests'}
 const dm=await call('POST','/register',null,credentials)
 const p=await call('POST','/register',null,player)
 const {game}=await call('POST','/games',dm,{title:'Integration'})
 const g='/games/'+game,doc=g+'/characters/DOC'
 await call('PUT',g+'/members/'+p.id,dm,{role:'player'})
 await call('PUT',doc+'/owner',dm,{target:p.id})
 await call('PATCH',doc,dm,{version:0,maxHp:12,hp:12,speed:30,ac:10,life:'alive',nickname:'DOC',dmNotes:'hidden'})
 const {session}=await call('POST',g+'/sessions',dm,{title:'Start'})
 await call('PATCH',g+'/sessions/'+session,dm,{action:'start'})
 const map=g+'/maps/'+(await call('POST',g+'/maps',dm,{title:'Club',width:10,height:10})).id
 async function act(url,action,data={},who=dm){
   const {version}=await call('GET',url,dm)
   return call('POST',url,who,{action,...data,actionId:randomUUID(),version})
 }
 await act(map,'camera',{x:0,y:0,viewer:'all'})
 await act(map,'token',{id:'doc',character:'DOC',x:0,y:0,policy:'free'})
 await act(g+'/combat','prepare',{title:'Fight',participants:[{id:'DOC',initiative:18,show:['name']}]})
 await act(g+'/combat','start')
 await act(map,'move',{id:'doc',points:[{x:2,y:0}]},p)
 await call('POST',g+'/journal',dm,{text:'Private story'})
 await call('POST',g+'/journal',p,{kind:'note',text:'Personal note'})
 const point=await call('POST',g+'/checkpoints',dm,{title:'Door'})
 const archive=await createBackup(root,repo)
 await act(map,'move',{id:'doc',points:[{x:3,y:0}]},p)
 await restoreBackup(repo,archive.id,copy)
 const restored=server(copy)
 await restored('GET',g,dm,undefined,401)
 const owner=await restored('POST','/login',null,credentials)
 const reader=await restored('POST','/login',null,player)
 assert.equal((await restored('GET',g+'/sessions',owner)).sessions[0].status,'paused')
 assert.equal((await restored('GET',g+'/combat',owner)).status,'paused')
 await restored('GET',g+'/checkpoints',reader,undefined,403)
 assert.doesNotMatch(JSON.stringify(await restored('GET',doc,reader)),/hidden/)
 assert.doesNotMatch(JSON.stringify(await restored('GET',g+'/journal',reader)),/Private story/)
 assert.doesNotMatch(JSON.stringify(await restored('GET',g+'/journal',owner)),/Personal note/)
 await restored('PATCH',g+'/sessions/'+session,owner,{action:'resume'})
 const {version}=await restored('GET',g+'/combat',owner)
 await restored('POST',g+'/combat',owner,{version,action:'resume',actionId:randomUUID()})
 assert.equal((await restored('GET',map,reader)).tokens[0].remaining,20)
 assert.equal((await call('GET',map,p)).tokens[0].remaining,15)
 const url=g+'/checkpoints/'+point.id
 const {token}=await restored('GET',url,owner)
 const branch=await restored('POST',url+'/branch',owner,{token,title:'Alternative'})
 await restored('GET','/games/'+branch.game,reader,undefined,403)
 for(const {db} of handles){
   assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
   assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
 }
})
