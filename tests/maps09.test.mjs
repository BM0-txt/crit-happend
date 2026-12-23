import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {mapRoutes} from '../apps/server/src/maps/routes.mjs'
import {initial,area,measure} from '../apps/server/src/maps/geometry.mjs'
const sql=readFileSync(new URL('../database/migrations/009.sql',import.meta.url),'utf8')
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(`
 CREATE TABLE games(id TEXT PRIMARY KEY);
 CREATE TABLE game_assets(game_id TEXT,asset TEXT,revision INTEGER,audience TEXT,PRIMARY KEY(game_id,asset));
 CREATE TABLE assets(id TEXT PRIMARY KEY,kind TEXT,trashed INTEGER);
 CREATE TABLE asset_readers(game_id TEXT,asset TEXT,reader TEXT);
 CREATE TABLE identities(id TEXT PRIMARY KEY);
 CREATE TABLE memberships(game_id TEXT,identity_id TEXT,PRIMARY KEY(game_id,identity_id));
 CREATE TABLE sheets(game_id TEXT,id TEXT);
 CREATE TABLE sessions(game_id TEXT,id TEXT,status TEXT);
 CREATE TABLE combat_state(game_id TEXT,state TEXT,version INTEGER);
 CREATE TABLE combat_log(game_id TEXT,version INTEGER,action_id TEXT,actor TEXT,session_id TEXT,audience TEXT,entry TEXT);
 CREATE TABLE events(game_id TEXT,session_id TEXT,action_id TEXT,kind TEXT,payload TEXT);
 CREATE TABLE story_state(game_id TEXT,world TEXT);
 CREATE TABLE story_nodes(game_id TEXT,id TEXT,kind TEXT);
 INSERT INTO games VALUES('g');
 INSERT INTO identities VALUES('dm'),('p'),('q');
 INSERT INTO memberships VALUES('g','dm'),('g','p'),('g','q');
 INSERT INTO sheets VALUES('g','DOC'),('g','HEX');
 INSERT INTO story_state VALUES('g','{"facts":{"item.pass":true}}');
 INSERT INTO story_nodes VALUES('g','door','event');
 INSERT INTO sessions VALUES('g','s','active');
 INSERT INTO combat_state VALUES('g','{"status":"idle","units":[]}',0);
 INSERT INTO assets VALUES ('bg','image',NULL);
 INSERT INTO game_assets VALUES ('g','bg',1,'all');
 PRAGMA user_version=8;`)
 db.exec(sql)
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,9)
 db.exec(readFileSync(new URL('../database/migrations/015.sql',import.meta.url),'utf8'))
 const routes=new Map()
 const api={get:(p,fn)=>routes.set('GET '+p,fn),post:(p,...args)=>routes.set('POST '+p,args.at(-1))}
 const events=[]
 mapRoutes(api,db,{
  body:r=>r.body,
  member:r=>({game:'g',id:r.user,role:r.user==='dm'?'dm':'player'}),
  atomic:(d,fn)=>{d.exec('BEGIN');try{const out=fn();d.exec('COMMIT');return out}catch(e){d.exec('ROLLBACK');throw e}},
  fireMap:(g,id,event)=>events.push(event),
  combatContext:(r,viewer)=>{
    const row=db.prepare('SELECT * FROM combat_state').get(),f=JSON.parse(row.state),who=viewer??r.user
    return {f,version:row.version,view:()=>({units:f.units.filter(u=>who==='dm'||!u.hidden)}),
      controls:k=>who==='dm'||(who==='p'&&k==='DOC'),data:()=>({values:{hp:10,speed:30}})}
  }
 })
 const call=(method,suffix,user,body={},map,query={})=>routes.get(method+' /games/:game/maps'+suffix)({user,body,params:{map},query})
 const create=async data=>(await call('POST','','dm',{width:20,height:20,title:'Map',...data})).id
 const get=(map,user='dm',query)=>call('GET','/:map',user,{},map,query)
 const act=async(map,action,options={},user='dm')=>call('POST','/:map',user,{action,version:(await get(map)).version,actionId:randomUUID(),...options},map)
 const preview=(map,b,user='dm')=>call('POST','/:map/preview',user,b,map)
 const camera=(map,viewer='all')=>act(map,'camera',{x:0,y:0,viewer})
 return {db,create,get,act,preview,camera,events}
}
const status=code=>error=>error.statusCode===code
const a={x:1,y:1},b={x:2,y:1},c={x:3,y:1}
test('distance by grid type and six areas',()=>{
 const m=initial({width:20,height:20})
 for(const [grid,d] of [['square',20],['hex',35],['free',25]])assert.equal(measure({...m,grid},[a,{x:4,y:5}]),d)
 assert.equal(measure(m,[a,c,b]),15)
 for(const shape of ['circle','square','ring','line','cone','polygon']){
   const contains=area(m,{shape,origin:a,radius:8,points:[{x:0,y:0},{x:6,y:0},{x:0,y:6}]})
   assert.equal(contains(b),true)
   assert.equal(contains({x:10,y:11}),false)
 }
})
test('selected map, locked camera, hidden objects and individual fog',async t=>{
 const {create,get,act,camera,preview}=setup(t),m=await create({asset:'bg'}),other=await create()
 await assert.rejects(get(m,'p'),status(403))
 await camera(m)
 assert.equal((await get(m,'p')).asset,'bg')
 await act(m,'object',{...a,title:'Secret',layer:'dm'})
 await act(m,'object',{...b,title:'Door',notes:'private note'})
 await act(m,'token',{id:'h',character:'HEX',hidden:true,...b})
 await act(m,'fog',{enabled:true,points:[a,b],state:'dm'})
 await act(m,'fog',{points:[a,b],viewer:'p',state:'visible'})
 assert.deepEqual((await get(m,'p')).objects,[])
 await act(m,'fog',{points:[b],state:'explored'})
 const player=await get(m,'p')
 assert.equal(player.objects.length,1)
 assert.equal(player.asset,null)
 assert.doesNotMatch(JSON.stringify(player),/Secret|private note|HEX/)
 assert.deepEqual((await preview(m,{action:'area',origin:b,shape:'circle',radius:8},'p')).tokens,[])
 assert.deepEqual((await get(m,'q')).objects,[])
 assert.deepEqual((await get(m,'dm',{viewer:'p'})).objects,player.objects)
 await assert.rejects(get(m,'q',{viewer:'p'}),status(403))
 await act(m,'fog',{points:[b],viewer:'p',state:'inherit'})
 assert.deepEqual((await get(m,'p')).objects,[])
 await act(m,'fogUndo')
 assert.equal((await get(m,'p')).objects.length,1)
 await act(m,'fog',{points:[b],state:'dm'})
 assert.equal((await get(m,'p')).objects.length,0)
 await act(m,'fogUndo')
 assert.equal((await get(m,'p')).objects.length,1)
 await act(other,'camera',{viewer:'p',locked:true,...a})
 await assert.rejects(get(m,'p'),status(403))
 await assert.rejects(act(other,'camera',{...c},'p'),status(403))
 assert.equal((await get(m,'q')).id,m)
})
test('ownership, approval, blocked paths, stale writes and combat spending',async t=>{
 const {db,create,get,act,camera}=setup(t),m=await create()
 await camera(m)
 await act(m,'token',{id:'t',character:'DOC',policy:'approval',...a})
 await assert.rejects(act(m,'move',{id:'t',points:[b]},'q'),status(403))
 assert.equal((await act(m,'move',{id:'t',points:[b]},'p')).pending,true)
 assert.deepEqual((await get(m,'p')).tokens[0].pending,b)
 assert.equal((await get(m,'q')).tokens[0].pending,undefined)
 await assert.rejects(act(m,'move',{id:'t',points:[c]},'p'),status(409))
 assert.equal((await get(m)).tokens[0].x,1)
 await act(m,'resolve',{id:'t',approve:true})
 assert.equal((await get(m)).tokens[0].x,2)
 await act(m,'undo')
 await act(m,'token',{id:'t',character:'DOC',policy:'free',...a})
 await act(m,'object',{id:'wall',...b,blocked:true,title:'Wall'})
 await assert.rejects(act(m,'move',{id:'t',points:[c]},'p'),status(409))
 await act(m,'interact',{id:'wall',state:'open',blocked:false})
 await assert.rejects(act(m,'move',{id:'t',points:[c],version:0},'p'),status(409))
 db.prepare('UPDATE combat_state SET state=?').run(JSON.stringify({status:'active',current:'DOC',units:[{id:'DOC',moved:20,effects:[]}],modes:{}}))
 db.exec("CREATE TEMP TRIGGER fail_log BEFORE INSERT ON map_log BEGIN SELECT RAISE(ABORT,'rollback'); END")
 await assert.rejects(act(m,'move',{id:'t',points:[c]},'p'),/rollback/)
 assert.equal(db.prepare('SELECT version FROM combat_state').get().version,0)
 assert.equal((await get(m)).tokens[0].x,1)
 db.exec('DROP TRIGGER fail_log')
 await act(m,'move',{id:'t',points:[c]},'p')
 assert.equal((await get(m)).tokens[0].remaining,0)
 await assert.rejects(act(m,'move',{id:'t',points:[b]},'p'),status(409))
})
test('private drawings, expiry, layer lock, group move, restore and links',async t=>{
 const {db,create,get,act,camera,events}=setup(t),m=await create(),other=await create()
 await camera(m)
 await act(m,'draw',{points:[a],kind:'text',text:'private',private:true},'p')
 assert.equal((await get(m,'p')).marks.length,1)
 assert.equal((await get(m)).marks.length,0)
 assert.equal((await get(m,'dm',{viewer:'p'})).marks.length,0)
 assert.equal((await get(m,'q')).marks.length,0)
 await act(m,'draw',{points:[a,b],kind:'arrow'},'p')
 await act(m,'draw',{points:[b],kind:'ping'},'p')
 db.exec('UPDATE map_marks SET expires=1 WHERE expires IS NOT NULL')
 assert.equal((await get(m,'q')).marks.length,1)
 await act(m,'layer',{layer:'drawings',locked:true})
 await assert.rejects(act(m,'draw',{points:[b],kind:'ping'},'p'),status(409))
 await act(m,'token',{id:'a',character:'DOC',...a})
 await act(m,'token',{id:'b',character:'HEX',...b})
 await act(m,'save',{name:'before'})
 await act(m,'group',{ids:['a','b'],dx:3,dy:2})
 assert.equal((await get(m)).tokens[0].x,4)
 await act(m,'restore',{name:'before'})
 assert.equal((await get(m)).tokens[0].x,1)
 assert.equal((await get(m,'p')).marks.length,2)
 await act(m,'object',{id:'d',...c,title:'Door',event:'door',link:other,dc:10,requires:'item.pass'})
 await assert.rejects(act(m,'interact',{id:'d',state:'open',total:5}),status(409))
 await act(m,'interact',{id:'d',state:'open',total:12,travel:true,fire:true,viewer:'q'})
 assert.deepEqual(events,['door'])
 assert.equal((await get(other,'q')).id,other)
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
})
if(existsSync(new URL('./api-fixture.mjs',import.meta.url)))test('actual Fastify registration and branch',async t=>{
 const {fixture}=await import('./api-fixture.mjs')
 const {call}=fixture(t)
 const dm=await call('POST','/register',null,{username:'MapDM',password:'only-for-tests'})
 const root='/games/'+(await call('POST','/games',dm,{title:'Test'})).game
 const {id}=await call('POST',root+'/maps',dm,{title:'City',width:20,height:20})
 const copy=await call('POST',root+'/branch',dm,{title:'Other'})
 assert.equal((await call('GET','/games/'+copy.game+'/maps/'+id,dm)).title,'City')
})

test('movement charges the active character atomically and respects fog',async t=>{
 const {fixture}=await import('./api-fixture.mjs')
 const {call,db}=fixture(t)
 const dm=await call('POST','/register',null,{username:'DM',password:'only-for-tests'})
 const root='/games/'+(await call('POST','/games',dm,{title:'Test'})).game
 const p=await call('POST',root+'/guests',dm)
 const doc=root+'/characters/DOC'
 await call('PUT',doc+'/owner',dm,{target:p.id})
 await call('PATCH',doc,dm,{version:0,maxHp:12,hp:12,speed:30,ac:10,life:'alive',nickname:'DOC',dmNotes:'secret'})
 const {session}=await call('POST',root+'/sessions',dm,{title:'Session'})
 await call('PATCH',root+'/sessions/'+session,dm,{action:'start'})
 const base=root+'/maps',fight=root+'/combat'
 const path=base+'/'+(await call('POST',base,dm,{title:'City',width:20,height:20})).id
 const get=(url,user=dm)=>call('GET',url,user)
 const post=async(url,action,data={},who=dm,status=200)=>call('POST',url,who,
   {version:(await get(url)).version,actionId:randomUUID(),action,...data},status)
 await post(path,'camera',{viewer:'all',x:0,y:0})
 await post(path,'token',{id:'t',character:'DOC',policy:'free',x:0,y:0})
 await post(fight,'prepare',{title:'Example',participants:[{id:'DOC',initiative:18,show:['name']}]})
 await post(fight,'start')
 const move=(x,status)=>post(path,'move',{id:'t',points:[{x,y:0}]},p,status)
 await move(3,200)
 assert.equal((await get(path,p)).tokens[0].remaining,15)
 await move(7,409)
 const before=await get(fight)
 db.exec("CREATE TEMP TRIGGER reject_move BEFORE INSERT ON map_log BEGIN SELECT RAISE(ABORT,'error'); END")
 await move(4,500)
 db.exec('DROP TRIGGER reject_move')
 assert.equal((await get(fight)).version,before.version)
 assert.equal((await get(path,p)).tokens[0].x,3)
 await post(root+'/story','define',{id:'door',kind:'event',definition:{title:'Door',effects:[{key:'flag.open',set:true}]}})
 await post(path,'object',{id:'door',title:'Door',x:1,y:1,event:'door'})
 await post(path,'interact',{id:'door',state:'open',fire:true})
 assert.equal((await get(root+'/story')).world.facts['flag.open'],true)
 await post(path,'fog',{enabled:true})
 assert.deepEqual((await get(path,p)).tokens,[])
 assert.equal((await get(path,p)).editor,undefined)
})

test('drawing trash respects privacy, lock, and atomic recovery',async t=>{
 const {create,get,act,camera}=setup(t),m=await create()
 await camera(m)
 const {mark}=await act(m,'draw',{kind:'text',text:'Mine',points:[a],private:true},'p')
 await act(m,'erase',{id:mark},'p')
 const restore=(user,ids=[mark])=>act(m,'restoreMarks',{ids},user)
 await assert.rejects(restore('dm'),status(404))
 await assert.rejects(restore('q'),status(404))
 await assert.rejects(restore('p',[mark,'missing']),status(404))
 assert.equal((await get(m,'p')).marks.length,0)
 await act(m,'layer',{layer:'drawings',locked:true})
 await assert.rejects(restore('p'),status(409))
 await act(m,'layer',{layer:'drawings',locked:false})
 await restore('p')
 assert.equal((await get(m,'p')).marks[0].text,'Mine')
 assert.deepEqual((await get(m,'q')).marks,[])
})
test('redo movement respects later obstacles and fog history is independent',async t=>{
 const {create,get,act,camera}=setup(t),m=await create()
 await camera(m)
 await act(m,'token',{id:'doc',character:'DOC',policy:'free',...a})
 await act(m,'move',{id:'doc',points:[b]},'p')
 await act(m,'undo')
 await act(m,'fog',{enabled:true})
 await act(m,'fogUndo')
 await act(m,'redo')
 assert.equal((await get(m,'p')).tokens[0].x,b.x)
 await act(m,'fogRedo')
 assert.deepEqual((await get(m,'p')).tokens,[])
 await act(m,'undo')
 await act(m,'object',{...b,title:'Blocked',blocked:true})
 await assert.rejects(act(m,'redo'),status(409))
})
