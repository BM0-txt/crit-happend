import type {FastifyInstance,FastifyRequest} from 'fastify'
import type {SQLInputValue} from 'node:sqlite'
import type {Db} from '../storage/db.ts'
import {randomUUID} from 'node:crypto'
import {channels,decode,fail,folder,imageSettings,inspect,integer,label,labels,obj,track,type Data} from './media.ts'
import type {Files} from './store.ts'

interface Context{
 member:(req:FastifyRequest,dm?:boolean)=>Promise<{id:string,game:string,role:string}>
 atomic:<T>(db:Db,fn:()=>T|Promise<T>)=>Promise<T>
 body:(req:FastifyRequest)=>Data
 audit:(actor:string,subject:string,action:string,changes:unknown,game:string)=>Promise<void>
}
const base='/games/:game/assets'
const params=(req:FastifyRequest)=>req.params as Record<string,string>
const parse=(s:unknown)=>JSON.parse(String(s))
const routeFile='/:asset/file'
export function assetRoutes(api:FastifyInstance,db:Db,store:Files,ctx:Context){
 // one/all/run and linked return promises: every use is awaited.
 const one=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).get(...args)
 const all=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).all(...args)
 const run=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).run(...args)
 const owned=async(actor:string,asset:string)=>(await one('SELECT * FROM assets WHERE id=? AND owner=?',asset,actor))??fail(404)
 function linked(game:string,asset:string){
   return one(`SELECT a.name,a.owner,a.kind,g.*,v.hash,f.mime,f.bytes FROM game_assets g
     JOIN assets a ON a.id=g.asset JOIN asset_versions v ON v.asset=g.asset AND v.revision=g.revision
     JOIN media_files f ON f.hash=v.hash WHERE g.game_id=? AND g.asset=? AND a.trashed IS NULL`,game,asset)
 }
 async function readable(game:string,asset:string,id:string,dm:boolean){
   const row=await linked(game,asset)
   if(!row)return
   if(!dm&&row.kind==='image'&&await one(`SELECT 1 FROM maps WHERE game_id=? AND asset=?
     AND json_extract(state,'$.assignedOnly')=1 AND id IS NOT (
       SELECT map_id FROM map_views WHERE game_id=? AND viewer IN (?, 'all')
       ORDER BY viewer=? DESC LIMIT 1)`,game,asset,game,id,id))return
   if(!dm&&await one("SELECT 1 FROM maps WHERE game_id=? AND asset=? AND json_extract(state,'$.fog')=1",game,asset))return
   if(dm||row.audience==='all'||(row.audience==='selected'&&await one(
     'SELECT 1 FROM asset_readers WHERE game_id=? AND asset=? AND reader=?',game,asset,id)))return row
 }
 async function usage(asset:string){
   return (await all(`SELECT g.game_id,g.revision,g.links,(SELECT count(*) FROM maps m WHERE m.game_id=g.game_id AND m.asset=g.asset) AS maps, (SELECT count(*) FROM sound_tracks t
     WHERE t.game_id=g.game_id AND t.asset=g.asset) AS tracks FROM game_assets g WHERE asset=?`,asset))
     .map(r=>({...r,links:parse(r.links)}))
 }
 async function transaction<T>(fn:(created:string[])=>T|Promise<T>){
   const created:string[]=[]
   // The await keeps a failed transaction inside this try, so its new files are removed.
   try{return await ctx.atomic(db,()=>fn(created))}
   catch(e){await store.remove(created);throw e}
 }
 async function version(asset:string,revision:number,file:ReturnType<typeof decode>,created:string[]){
   await store.put(file,created)
   await run('INSERT OR IGNORE INTO media_files VALUES(?,?,?)',file.hash,file.mime,file.bytes)
   await run('INSERT INTO asset_versions VALUES(?,?,?,?)',asset,revision,file.hash,Date.now())
 }
 async function attach(game:string,asset:string,rev:number){
   await run('INSERT OR IGNORE INTO game_assets(game_id,asset,revision) VALUES(?,?,?)',game,asset,rev)
 }
 const upload={bodyLimit:50*1024*1024,preParsing:async(req:FastifyRequest)=>{await ctx.member(req,true)}}
 // A file named by hash and size instead of carried in the request: its bytes
 // went, or will go, straight from the browser to object storage.
 const maxUpload=48*1024*1024
 function reference(x:Data){
   if(typeof x.hash!=='string'||!/^[a-f0-9]{64}$/.test(x.hash))fail()
   return {hash:x.hash,bytes:integer(x.bytes,12,maxUpload)}
 }
 type Reference=ReturnType<typeof reference>
 // Reads back what the browser stored and accepts it only if the bytes are the
 // announced ones and a supported type. A wrong upload is removed again, unless
 // the hash already belongs to a checked file: that one is in use and stays.
 async function received({hash,bytes}:Reference){
   if(!store.grant||await store.size(hash)!==bytes)fail(409)
   const buf=await store.read(hash)
   let file
   try{
     file=inspect(buf)
     if(file.hash!==hash)fail(409)
   }catch(error){
     if(!await one('SELECT 1 FROM media_files WHERE hash=?',hash))await store.discard?.(hash)
     throw error
   }
   return file
 }
 api.post(base+'/uploads',async req=>{
   await ctx.member(req,true)
   const grant=store.grant??fail(404),b=ctx.body(req)
   if(!Array.isArray(b.files)||!b.files.length||b.files.length>100)fail()
   const answers=[]
   for(const raw of b.files){
     const {hash,bytes}=reference(obj(raw)),size=await store.size(hash)
     if(size!==null&&size!==bytes)fail(409)
     answers.push(size===null?{hash,present:false,...await grant(hash,bytes)}:{hash,present:true})
   }
   return answers
 })
 api.post(base+'/import',upload,async req=>{
   const {game,id}=await ctx.member(req,true),b=ctx.body(req)
   if(!Array.isArray(b.files)||!b.files.length||b.files.length>100)fail()
   const files=b.files.map(raw=>{
     const x=obj(raw),name=label(x.name)
     if(/[\\/]/.test(name)||name==='.'||name==='..')fail()
     return {name,folder:folder(x.folder??''),tags:labels(x.tags??[]),categories:labels(x.categories??[]),
       file:(x.data===undefined?{...reference(x),kind:null,mime:null}:decode(x.data)) as ReturnType<typeof decode>}
   })
   const commit=b.commit===true
   // A preview needs only hashes. A commit checks each referenced file first, outside the transaction.
   if(commit)for(const entry of files)if(!entry.file.buf)entry.file=await received(entry.file)
   return transaction(async created=>{
     const seen=new Set<string>(),report=[]
     for(const {file,name,folder,tags,categories} of files){
       const {hash,kind,mime,bytes}=file
       const existing=await one(`SELECT a.id FROM assets a JOIN asset_versions v ON a.id=v.asset AND a.library_revision=v.revision
         WHERE a.owner=? AND v.hash=? AND a.name=? AND a.folder=? AND a.trashed IS NULL`,id,hash,name,folder)
       const duplicate=seen.has(hash)||!!await one('SELECT 1 FROM asset_versions v JOIN assets a ON a.id=v.asset WHERE a.owner=? AND v.hash=?',id,hash)
       seen.add(hash)
       const summary={name,folder,kind,mime,bytes,duplicate}
       if(!commit){
         report.push({...summary,hash,attached:!!await one(
           'SELECT 1 FROM game_assets g JOIN asset_versions v ON v.asset=g.asset AND v.revision=g.revision WHERE g.game_id=? AND v.hash=?',game,hash)})
         continue
       }
       const asset=existing?String(existing.id):randomUUID()
       if(!existing){
         await run('INSERT INTO assets(id,owner,kind,name,folder,tags,categories,touched) VALUES(?,?,?,?,?,?,?,?)',
           asset,id,kind,name,folder,JSON.stringify(tags),JSON.stringify(categories),Date.now())
         await version(asset,1,file,created)
       }else await store.put(file,created)
       await attach(game,asset,Number((await owned(id,asset)).library_revision))
       await ctx.audit(id,id,'asset.import',{asset,duplicate},game)
       report.push({...summary,asset})
     }
     return report
   })
 })
 api.get(base+'/library',async req=>{
   const {id}=await ctx.member(req,true),q=req.query as Data
   const filters=(await all('SELECT name,criteria FROM library_filters WHERE owner=?',id)).map(r=>({name:r.name,criteria:parse(r.criteria)}))
   const query=q.filter?filters.find(f=>f.name===q.filter)?.criteria??fail(404):q
   const rows:Data[]=[]
   for(const r of await all(`SELECT a.*,v.hash,f.mime,f.bytes FROM assets a JOIN asset_versions v ON a.id=v.asset AND v.revision=a.library_revision
     JOIN media_files f ON f.hash=v.hash WHERE a.owner=? ORDER BY a.touched DESC`,id))
     rows.push({...r,tags:parse(r.tags),categories:parse(r.categories),usage:await usage(String(r.id))})
   const entries=rows.filter(r=>(!!r.trashed===(query.trash==='true'))&&(!query.kind||query.kind===r.kind)&&
       (!query.q||String(r.name).toLowerCase().includes(label(query.q).toLowerCase()))&&
       (!query.folder||r.folder===query.folder||String(r.folder).startsWith(query.folder+'/'))&&
       (!query.tag||(r.tags as string[]).includes(query.tag))&&(!query.category||(r.categories as string[]).includes(query.category))&&
       (query.favorite!=='true'||!!r.favorite)&&(query.unused!=='true'||!(r.usage as unknown[]).length))
   const bytes=(await one(`SELECT coalesce(sum(bytes),0) AS bytes FROM media_files WHERE hash IN
     (SELECT v.hash FROM asset_versions v JOIN assets a ON a.id=v.asset WHERE a.owner=?)`,id))?.bytes
   return {entries,filters,bytes}
 })
 api.put(base+'/filters',async req=>ctx.atomic(db,async()=>{
   const {id}=await ctx.member(req,true),b=ctx.body(req),criteria=obj(b.criteria)
   for(const [k,v] of Object.entries(criteria)){
     if(!['kind','q','folder','tag','category','favorite','unused','trash'].includes(k))fail()
     label(v,600)
   }
   await run('INSERT INTO library_filters VALUES(?,?,?) ON CONFLICT DO UPDATE SET criteria=excluded.criteria',id,label(b.name),JSON.stringify(criteria))
   return {ok:true}
 }))
 api.get(base,async req=>{
   const {game,id,role}=await ctx.member(req),dm=role==='dm',list=[]
   for(const {asset} of await all('SELECT asset FROM game_assets WHERE game_id=?',game)){
     const r=await readable(game,String(asset),id,dm)
     if(!r)continue
     list.push({asset,name:r.name,kind:r.kind,revision:r.revision,mime:r.mime,bytes:r.bytes,image:parse(r.image_settings),
       audience:dm?r.audience:undefined,links:dm?parse(r.links):undefined})
   }
   return list
 })
 api.get(base+'/:asset/versions',async req=>{
   const {id}=await ctx.member(req,true),{asset}=params(req)
   await owned(id,asset)
   return {usage:await usage(asset),versions:await all('SELECT * FROM asset_versions JOIN media_files USING(hash) WHERE asset=? ORDER BY revision DESC',asset)}
 })
 api.post(base+'/:asset/replace',upload,async req=>transaction(async created=>{
   const {game,id}=await ctx.member(req,true),{asset}=params(req),b=ctx.body(req)
   const a=await owned(id,asset),file=decode(b.data)
   if(!await linked(game,asset)||a.kind!==file.kind||a.latest!==b.latest)fail(409)
   if(b.scope!=='game'&&b.scope!=='all')fail()
   if(b.scope==='all'&&await one('SELECT 1 FROM game_assets g JOIN games ON games.id=g.game_id WHERE g.asset=? AND games.archived',asset))fail(409)
   const revision=Number(a.latest)+1
   await version(asset,revision,file,created)
   await run('UPDATE assets SET latest=?,library_revision=?,touched=? WHERE id=?',revision,b.scope==='all'?revision:Number(a.library_revision),Date.now(),asset)
   await run("UPDATE game_assets SET revision=?,audience='dm' WHERE asset=? AND (game_id=? OR ?='all')",revision,asset,game,b.scope)
   await run("DELETE FROM asset_readers WHERE asset=? AND (game_id=? OR ?='all')",asset,game,b.scope)
   await ctx.audit(id,id,'asset.replace',{asset,revision,scope:b.scope},game)
   return {revision}
 }))
 api.patch(base+'/:asset',async req=>ctx.atomic(db,async()=>{
   const {game,id}=await ctx.member(req,true),{asset}=params(req),a=await owned(id,asset),b=ctx.body(req)
   if(a.trashed&&b.action!=='restore')fail(409)
   if(b.action==='attach')await attach(game,asset,Number(a.library_revision))
   else if(b.action==='metadata'){
     await run('UPDATE assets SET name=?,folder=?,tags=?,categories=?,favorite=?,touched=? WHERE id=?',
       label(b.name??a.name),folder(b.folder??a.folder),JSON.stringify(labels(b.tags??parse(a.tags))),
       JSON.stringify(labels(b.categories??parse(a.categories))),Number(b.favorite??a.favorite)===1?1:0,Date.now(),asset)
   }else if(b.action==='trash'){
     if((await usage(asset)).length)fail(409)
     await run('UPDATE assets SET trashed=? WHERE id=?',Date.now(),asset)
   }else if(b.action==='restore'){
     await run('UPDATE assets SET trashed=NULL WHERE id=?',asset)
   }else{
     const r=await linked(game,asset)
     if(!r)fail(404)
     if(b.action==='detach'){
       if(await one('SELECT 1 FROM maps WHERE game_id=? AND asset=?',game,asset))fail(409)
       if(await one('SELECT 1 FROM sound_tracks WHERE game_id=? AND asset=?',game,asset)||parse(r.links).length)fail(409)
       await run('DELETE FROM game_assets WHERE game_id=? AND asset=?',game,asset)
     }else if(b.action==='share'||b.action==='revision'){
       await run('DELETE FROM asset_readers WHERE game_id=? AND asset=?',game,asset)
       if(b.action==='revision'){
         if(!await one('SELECT 1 FROM asset_versions WHERE asset=? AND revision=?',asset,integer(b.revision,1)))fail(404)
         await run("UPDATE game_assets SET revision=?,audience='dm' WHERE game_id=? AND asset=?",integer(b.revision),game,asset)
       }else{
         const audience=label(b.audience)
         if(!['dm','screen','all','selected'].includes(audience))fail()
         if(audience==='selected')for(const reader of labels(b.readers)){
           if(!await one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,reader))fail(400)
           await run('INSERT INTO asset_readers VALUES(?,?,?)',game,asset,reader)
         }
         await run('UPDATE game_assets SET audience=? WHERE game_id=? AND asset=?',audience,game,asset)
       }
     }else if(b.action==='image'&&a.kind==='image'){
       await run('UPDATE game_assets SET image_settings=? WHERE game_id=? AND asset=?',JSON.stringify(imageSettings(b)),game,asset)
     }else if(b.action==='links'){
       if(!Array.isArray(b.links)||b.links.length>100)fail()
       const links=b.links.map(v=>{
         const link=obj(v),type=label(link.type),target=label(link.target)
         if(!['scene','location','npc','item','event','decision','combat'].includes(type))fail()
         return {type,target}
       })
       await run('UPDATE game_assets SET links=? WHERE game_id=? AND asset=?',JSON.stringify(links),game,asset)
     }else fail()
   }
   await ctx.audit(id,id,'asset.'+b.action,{asset},game)
   return {ok:true}
 }))
 api.get(base+routeFile,async(req,reply)=>{
   const {game,id,role}=await ctx.member(req),{asset}=params(req)
   const r=await readable(game,asset,id,role==='dm')
   const revision=(req.query as {revision?:string}).revision
   if(revision!==undefined&&String(r?.revision)!==revision)fail(409)
   if(!r)fail(404)
   const hash=String(r.hash),size=Number(r.bytes)
   if(await store.size(hash)!==size)fail(410)
   let start=0,end=size-1
   const range=req.headers.range
   reply.header('Accept-Ranges','bytes').header('X-Content-Type-Options','nosniff')
   if(range){
     const m=/^bytes=(\d*)-(\d*)$/.exec(range)
     if(!m||(!m[1]&&!m[2]))return reply.code(416).header('Content-Range','bytes */'+size).send()
     if(!m[1])start=Math.max(0,size-Number(m[2]))
     else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}
     if(start>end)return reply.code(416).header('Content-Range','bytes */'+size).send()
     reply.code(206).header('Content-Range','bytes '+start+'-'+end+'/'+size)
   }
   if(role==='dm')await run('UPDATE assets SET touched=? WHERE id=?',Date.now(),asset)
   return reply.type(String(r.mime)).header('Content-Length',end-start+1).send(await store.stream(hash,start,end))
 })
 // Give remote listeners time to poll and decode, including scene-triggered playback.
 const scheduled=(start:unknown,mode:unknown)=>start==null?null:Number(start)+(mode==='tabletop'?0:450)
 const sound='/games/:game/audio'
 api.patch(sound+'/mixes/:mix/scene',async req=>ctx.atomic(db,async()=>{
   const {game,id}=await ctx.member(req,true),mix=params(req).mix,b=ctx.body(req)
   const scene=b.scene===null?null:label(b.scene)
   const old=await one('SELECT scene FROM soundscapes WHERE game_id=? AND id=?',game,mix)
   if(!old)fail(404)
   if(old.scene!==b.previous)fail(409)
   if(scene){
     if(!await one("SELECT 1 FROM story_nodes WHERE game_id=? AND id=? AND kind IN ('scene','ending')",game,scene))fail()
     if(await one('SELECT 1 FROM soundscapes WHERE game_id=? AND scene=? AND autoplay=1 AND id<>?',game,scene,mix))fail(409)
   }
   await run('UPDATE soundscapes SET scene=?,autoplay=? WHERE game_id=? AND id=?',scene,Number(!!scene),game,mix)
   if(scene)await run("INSERT OR IGNORE INTO playback VALUES(?,NULL,'tabletop',NULL,1)",game)
   await ctx.audit(id,id,'mix.scene',{mix,scene},game)
   return {ok:true}
 }))
 api.put(sound+'/mixes/:mix',async req=>ctx.atomic(db,async()=>{
   const {game,id}=await ctx.member(req,true),mix=label(params(req).mix),b=ctx.body(req)
   if(!Array.isArray(b.tracks)||!b.tracks.length||b.tracks.length>100)fail()
   const scene=b.scene?label(b.scene):null
   if(scene&&!await one("SELECT 1 FROM story_nodes WHERE game_id=? AND id=? AND kind IN ('scene','ending')",game,scene))fail()
   if(b.autoplay===true&&!scene)fail()
   if(await one('SELECT 1 FROM mix_bin WHERE game_id=? AND id=?',game,mix))fail(409)
   if(await one('SELECT 1 FROM playback WHERE game_id=? AND mix=?',game,mix))fail(409)
   if(b.autoplay===true&&await one('SELECT 1 FROM soundscapes WHERE game_id=? AND scene=? AND autoplay=1 AND id<>?',game,scene,mix))fail(409)
   await run(`INSERT INTO soundscapes VALUES(?,?,?,?,?) ON CONFLICT DO UPDATE SET
     name=excluded.name,scene=excluded.scene,autoplay=excluded.autoplay`,game,mix,label(b.name),scene,Number(b.autoplay===true))
   await run('DELETE FROM sound_tracks WHERE game_id=? AND mix=?',game,mix)
   for(const [i,v] of b.tracks.entries()){
     const asset=label(obj(v).asset)
     if((await linked(game,asset))?.kind!=='audio')fail()
     await run('INSERT INTO sound_tracks VALUES(?,?,?,?,?)',game,mix,i,asset,JSON.stringify(track(v)))
   }
   await ctx.audit(id,id,'mix.save',{mix},game)
   return {ok:true}
 }))
 api.delete(sound+'/mixes/:mix',async req=>ctx.atomic(db,async()=>{
   const {game,id}=await ctx.member(req,true),mix=params(req).mix
   if(await one('SELECT 1 FROM playback WHERE game_id=? AND mix=?',game,mix))fail(409)
   const tracks=await all(`SELECT t.position,t.asset,t.settings,a.revision FROM sound_tracks t
     JOIN game_assets a ON a.game_id=t.game_id AND a.asset=t.asset
     WHERE t.game_id=? AND t.mix=? ORDER BY t.position`,game,mix)
   if(!(await run(`INSERT INTO mix_bin SELECT game_id,id,name,scene,autoplay,?,?,? FROM soundscapes
       WHERE game_id=? AND id=?`,JSON.stringify(tracks),id,Date.now(),game,mix)).changes)fail(404)
   await run('DELETE FROM soundscapes WHERE game_id=? AND id=?',game,mix)
   await ctx.audit(id,id,'mix.remove',{mix},game)
   return {ok:true}
 }))
 api.get(sound+'/trash',async req=>{
   const {game}=await ctx.member(req,true)
   return (await all('SELECT * FROM mix_bin WHERE game_id=? ORDER BY removed DESC',game)).map(r=>({...r,tracks:parse(r.tracks)}))
 })
 api.post(sound+'/trash/restore',async req=>ctx.atomic(db,async()=>{
   const {game,id}=await ctx.member(req,true),ids=ctx.body(req).ids
   if(!Array.isArray(ids)||!ids.length||ids.length>100)fail()
   for(const input of ids){
     const mix=label(input)
     const saved=await one('SELECT * FROM mix_bin WHERE game_id=? AND id=?',game,mix)
     if(!saved)fail(404)
     if(saved.autoplay&&await one('SELECT 1 FROM soundscapes WHERE game_id=? AND scene=? AND autoplay=1',game,saved.scene))fail(409)
     if(saved.scene&&!await one('SELECT 1 FROM story_nodes WHERE game_id=? AND id=?',game,saved.scene))fail(409)
     await run('INSERT INTO soundscapes VALUES(?,?,?,?,?)',game,mix,saved.name,saved.scene,saved.autoplay)
     for(const track of parse(saved.tracks)){
       const asset=await linked(game,track.asset)
       if(!asset||asset.kind!=='audio'||asset.revision!==track.revision)fail(409)
       await run('INSERT INTO sound_tracks VALUES(?,?,?,?,?)',game,mix,track.position,track.asset,track.settings)
     }
     await run('DELETE FROM mix_bin WHERE game_id=? AND id=?',game,mix)
     await ctx.audit(id,id,'mix.restore',{mix},game)
   }
   return {count:ids.length}
 }))
 api.put(sound+'/levels',async req=>{
   const {game,id}=await ctx.member(req),b=ctx.body(req)
   const levels:Data={}
   for(const name of ['master',...channels])levels[name]=integer(b[name]??100,0,100)
   await run('INSERT INTO channel_levels VALUES(?,?,?) ON CONFLICT DO UPDATE SET levels=excluded.levels',game,id,JSON.stringify(levels))
   return levels
 })
 api.post(sound,async req=>ctx.atomic(db,async()=>{
   const {game,id}=await ctx.member(req,true),b=ctx.body(req)
   const p=await one('SELECT * FROM playback WHERE game_id=?',game)
   if((p?.version??0)!==b.version)fail(409)
   if(b.action!=='play'&&b.action!=='stop')fail()
   const mix=b.action==='stop'?null:label(b.mix),mode=label(b.mode??p?.mode??'online')
   if(!['online','hybrid','tabletop'].includes(mode))fail()
   if(mix&&!await one('SELECT 1 FROM soundscapes WHERE game_id=? AND id=?',game,mix))fail(404)
   const started=mix?Date.now():null
   await run(`INSERT INTO playback VALUES(?,?,?,?,1) ON CONFLICT DO UPDATE SET mix=excluded.mix,mode=excluded.mode,
     started=excluded.started,version=version+1`,game,mix,mode,started)
   await ctx.audit(id,id,'audio.'+b.action,{mix,mode},game)
   return {version:Number(b.version)+1,started:scheduled(started,mode),serverTime:Date.now()}
 }))
 api.get(sound,async req=>{
   const {game,id,role}=await ctx.member(req),dm=role==='dm'
   const p=await one('SELECT * FROM playback WHERE game_id=?',game)
   const levels=parse((await one('SELECT levels FROM channel_levels WHERE game_id=? AND listener=?',game,id))?.levels??'{}')
   async function tracks(mix:string){
     const list=[]
     for(const t of await all('SELECT * FROM sound_tracks WHERE game_id=? AND mix=? ORDER BY position',game,mix)){
       const a=await readable(game,String(t.asset),id,dm)
       if(a)list.push({asset:t.asset,revision:a.revision,...parse(t.settings)})
     }
     return list
   }
   let mixes:Data[]|undefined
   if(dm){
     mixes=[]
     for(const m of await all('SELECT * FROM soundscapes WHERE game_id=?',game))mixes.push({...m,tracks:await tracks(String(m.id))})
   }
   const active=p?.mix&&(dm||p.mode!=='tabletop')?await tracks(String(p.mix)):[]
   return {mixes,levels,active,started:active.length?scheduled(p?.started,p?.mode):null,serverTime:Date.now(),mode:p?.mode??'online',version:p?.version??0}
 })
 return readable
}
