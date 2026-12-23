import type {FastifyInstance,FastifyRequest} from 'fastify'
import type {DatabaseSync,SQLInputValue} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {createReadStream,lstatSync,mkdirSync} from 'node:fs'
import {channels,decode,fail,filePath,folder,imageSettings,integer,label,labels,obj,rollback,storeFile,track,type Data} from './media.ts'

interface Context{
 member:(req:FastifyRequest,dm?:boolean)=>{id:string,game:string,role:string}
 atomic:<T>(db:DatabaseSync,fn:()=>T)=>T
 body:(req:FastifyRequest)=>Data
 audit:(actor:string,subject:string,action:string,changes:unknown,game:string)=>void
}
const base='/games/:game/assets'
const params=(req:FastifyRequest)=>req.params as Record<string,string>
const parse=(s:unknown)=>JSON.parse(String(s))
const routeFile='/:asset/file'
export function assetRoutes(api:FastifyInstance,db:DatabaseSync,dir:string,ctx:Context){
 mkdirSync(dir,{recursive:true})
 const one=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).get(...args)
 const all=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).all(...args)
 const run=(sql:string,...args:SQLInputValue[])=>db.prepare(sql).run(...args)
 const owned=(actor:string,asset:string)=>one('SELECT * FROM assets WHERE id=? AND owner=?',asset,actor)??fail(404)
 function linked(game:string,asset:string){
   return one(`SELECT a.name,a.owner,a.kind,g.*,v.hash,f.mime,f.bytes FROM game_assets g
     JOIN assets a ON a.id=g.asset JOIN asset_versions v ON v.asset=g.asset AND v.revision=g.revision
     JOIN media_files f ON f.hash=v.hash WHERE g.game_id=? AND g.asset=? AND a.trashed IS NULL`,game,asset)
 }
 function readable(game:string,asset:string,id:string,dm:boolean){
   const row=linked(game,asset)
   if(!row)return
   if(!dm&&row.kind==='image'&&one(`SELECT 1 FROM maps WHERE game_id=? AND asset=?
     AND json_extract(state,'$.assignedOnly')=1 AND id IS NOT (
       SELECT map_id FROM map_views WHERE game_id=? AND viewer IN (?, 'all')
       ORDER BY viewer=? DESC LIMIT 1)`,game,asset,game,id,id))return
   if(!dm&&one("SELECT 1 FROM maps WHERE game_id=? AND asset=? AND json_extract(state,'$.fog')=1",game,asset))return
   if(dm||row.audience==='all'||(row.audience==='selected'&&one(
     'SELECT 1 FROM asset_readers WHERE game_id=? AND asset=? AND reader=?',game,asset,id)))return row
 }
 function usage(asset:string){
   return all(`SELECT g.game_id,g.revision,g.links,(SELECT count(*) FROM maps m WHERE m.game_id=g.game_id AND m.asset=g.asset) AS maps, (SELECT count(*) FROM sound_tracks t
     WHERE t.game_id=g.game_id AND t.asset=g.asset) AS tracks FROM game_assets g WHERE asset=?`,asset)
     .map(r=>({...r,links:parse(r.links)}))
 }
 function transaction<T>(fn:(created:string[])=>T){
   const created:string[]=[]
   try{return ctx.atomic(db,()=>fn(created))}
   catch(e){rollback(created);throw e}
 }
 function version(asset:string,revision:number,file:ReturnType<typeof decode>,created:string[]){
   storeFile(dir,file,created)
   run('INSERT OR IGNORE INTO media_files VALUES(?,?,?)',file.hash,file.mime,file.bytes)
   run('INSERT INTO asset_versions VALUES(?,?,?,?)',asset,revision,file.hash,Date.now())
 }
 function attach(game:string,asset:string,rev:number){
   run('INSERT OR IGNORE INTO game_assets(game_id,asset,revision) VALUES(?,?,?)',game,asset,rev)
 }
 const upload={bodyLimit:50*1024*1024,preParsing:async(req:FastifyRequest)=>{ctx.member(req,true)}}
 api.post(base+'/import',upload,async req=>{
   const {game,id}=ctx.member(req,true),b=ctx.body(req)
   if(!Array.isArray(b.files)||!b.files.length||b.files.length>100)fail()
   const files=b.files.map(raw=>{
     const x=obj(raw),name=label(x.name)
     if(/[\\/]/.test(name)||name==='.'||name==='..')fail()
     return {name,folder:folder(x.folder??''),tags:labels(x.tags??[]),categories:labels(x.categories??[]),file:decode(x.data)}
   })
   const commit=b.commit===true
   return transaction(created=>{
     const seen=new Set<string>()
     return files.map(({file,name,folder,tags,categories})=>{
       const {hash,kind,mime,bytes}=file
       const existing=one(`SELECT a.id FROM assets a JOIN asset_versions v ON a.id=v.asset AND a.library_revision=v.revision
         WHERE a.owner=? AND v.hash=? AND a.name=? AND a.folder=? AND a.trashed IS NULL`,id,hash,name,folder)
       const duplicate=seen.has(hash)||!!one('SELECT 1 FROM asset_versions v JOIN assets a ON a.id=v.asset WHERE a.owner=? AND v.hash=?',id,hash)
       seen.add(hash)
       const summary={name,folder,kind,mime,bytes,duplicate}
       if(!commit)return {...summary,hash,attached:!!one(
         'SELECT 1 FROM game_assets g JOIN asset_versions v ON v.asset=g.asset AND v.revision=g.revision WHERE g.game_id=? AND v.hash=?',game,hash)}
       const asset=existing?String(existing.id):randomUUID()
       if(!existing){
         run('INSERT INTO assets(id,owner,kind,name,folder,tags,categories,touched) VALUES(?,?,?,?,?,?,?,?)',
           asset,id,kind,name,folder,JSON.stringify(tags),JSON.stringify(categories),Date.now())
         version(asset,1,file,created)
       }else storeFile(dir,file,created)
       attach(game,asset,Number(owned(id,asset).library_revision))
       ctx.audit(id,id,'asset.import',{asset,duplicate},game)
       return {...summary,asset}
     })
   })
 })
 api.get(base+'/library',async req=>{
   const {id}=ctx.member(req,true),q=req.query as Data
   const filters=all('SELECT name,criteria FROM library_filters WHERE owner=?',id).map(r=>({name:r.name,criteria:parse(r.criteria)}))
   const query=q.filter?filters.find(f=>f.name===q.filter)?.criteria??fail(404):q
   const entries=all(`SELECT a.*,v.hash,f.mime,f.bytes FROM assets a JOIN asset_versions v ON a.id=v.asset AND v.revision=a.library_revision
     JOIN media_files f ON f.hash=v.hash WHERE a.owner=? ORDER BY a.touched DESC`,id)
     .map(r=>({...r,tags:parse(r.tags),categories:parse(r.categories),usage:usage(String(r.id))} as Data))
     .filter(r=>(!!r.trashed===(query.trash==='true'))&&(!query.kind||query.kind===r.kind)&&
       (!query.q||String(r.name).toLowerCase().includes(label(query.q).toLowerCase()))&&
       (!query.folder||r.folder===query.folder||String(r.folder).startsWith(query.folder+'/'))&&
       (!query.tag||(r.tags as string[]).includes(query.tag))&&(!query.category||(r.categories as string[]).includes(query.category))&&
       (query.favorite!=='true'||!!r.favorite)&&(query.unused!=='true'||!(r.usage as unknown[]).length))
   const bytes=one(`SELECT coalesce(sum(bytes),0) AS bytes FROM media_files WHERE hash IN
     (SELECT v.hash FROM asset_versions v JOIN assets a ON a.id=v.asset WHERE a.owner=?)`,id)?.bytes
   return {entries,filters,bytes}
 })
 api.put(base+'/filters',async req=>ctx.atomic(db,()=>{
   const {id}=ctx.member(req,true),b=ctx.body(req),criteria=obj(b.criteria)
   for(const [k,v] of Object.entries(criteria)){
     if(!['kind','q','folder','tag','category','favorite','unused','trash'].includes(k))fail()
     label(v,600)
   }
   run('INSERT INTO library_filters VALUES(?,?,?) ON CONFLICT DO UPDATE SET criteria=excluded.criteria',id,label(b.name),JSON.stringify(criteria))
   return {ok:true}
 }))
 api.get(base,async req=>{
   const {game,id,role}=ctx.member(req),dm=role==='dm'
   return all('SELECT asset FROM game_assets WHERE game_id=?',game).flatMap(({asset})=>{
     const r=readable(game,String(asset),id,dm)
     if(!r)return []
     return [{asset,name:r.name,kind:r.kind,revision:r.revision,mime:r.mime,bytes:r.bytes,image:parse(r.image_settings),
       audience:dm?r.audience:undefined,links:dm?parse(r.links):undefined}]
   })
 })
 api.get(base+'/:asset/versions',async req=>{
   const {id}=ctx.member(req,true),{asset}=params(req)
   owned(id,asset)
   return {usage:usage(asset),versions:all('SELECT * FROM asset_versions JOIN media_files USING(hash) WHERE asset=? ORDER BY revision DESC',asset)}
 })
 api.post(base+'/:asset/replace',upload,async req=>transaction(created=>{
   const {game,id}=ctx.member(req,true),{asset}=params(req),b=ctx.body(req)
   const a=owned(id,asset),file=decode(b.data)
   if(!linked(game,asset)||a.kind!==file.kind||a.latest!==b.latest)fail(409)
   if(b.scope!=='game'&&b.scope!=='all')fail()
   if(b.scope==='all'&&one('SELECT 1 FROM game_assets g JOIN games ON games.id=g.game_id WHERE g.asset=? AND games.archived',asset))fail(409)
   const revision=Number(a.latest)+1
   version(asset,revision,file,created)
   run('UPDATE assets SET latest=?,library_revision=?,touched=? WHERE id=?',revision,b.scope==='all'?revision:Number(a.library_revision),Date.now(),asset)
   run("UPDATE game_assets SET revision=?,audience='dm' WHERE asset=? AND (game_id=? OR ?='all')",revision,asset,game,b.scope)
   run("DELETE FROM asset_readers WHERE asset=? AND (game_id=? OR ?='all')",asset,game,b.scope)
   ctx.audit(id,id,'asset.replace',{asset,revision,scope:b.scope},game)
   return {revision}
 }))
 api.patch(base+'/:asset',async req=>ctx.atomic(db,()=>{
   const {game,id}=ctx.member(req,true),{asset}=params(req),a=owned(id,asset),b=ctx.body(req)
   if(a.trashed&&b.action!=='restore')fail(409)
   if(b.action==='attach')attach(game,asset,Number(a.library_revision))
   else if(b.action==='metadata'){
     run('UPDATE assets SET name=?,folder=?,tags=?,categories=?,favorite=?,touched=? WHERE id=?',
       label(b.name??a.name),folder(b.folder??a.folder),JSON.stringify(labels(b.tags??parse(a.tags))),
       JSON.stringify(labels(b.categories??parse(a.categories))),Number(b.favorite??a.favorite)===1?1:0,Date.now(),asset)
   }else if(b.action==='trash'){
     if(usage(asset).length)fail(409)
     run('UPDATE assets SET trashed=? WHERE id=?',Date.now(),asset)
   }else if(b.action==='restore'){
     run('UPDATE assets SET trashed=NULL WHERE id=?',asset)
   }else{
     const r=linked(game,asset)
     if(!r)fail(404)
     if(b.action==='detach'){
       if(one('SELECT 1 FROM maps WHERE game_id=? AND asset=?',game,asset))fail(409)
       if(one('SELECT 1 FROM sound_tracks WHERE game_id=? AND asset=?',game,asset)||parse(r.links).length)fail(409)
       run('DELETE FROM game_assets WHERE game_id=? AND asset=?',game,asset)
     }else if(b.action==='share'||b.action==='revision'){
       run('DELETE FROM asset_readers WHERE game_id=? AND asset=?',game,asset)
       if(b.action==='revision'){
         if(!one('SELECT 1 FROM asset_versions WHERE asset=? AND revision=?',asset,integer(b.revision,1)))fail(404)
         run("UPDATE game_assets SET revision=?,audience='dm' WHERE game_id=? AND asset=?",integer(b.revision),game,asset)
       }else{
         const audience=label(b.audience)
         if(!['dm','screen','all','selected'].includes(audience))fail()
         if(audience==='selected')for(const reader of labels(b.readers)){
           if(!one('SELECT 1 FROM memberships WHERE game_id=? AND identity_id=?',game,reader))fail(400)
           run('INSERT INTO asset_readers VALUES(?,?,?)',game,asset,reader)
         }
         run('UPDATE game_assets SET audience=? WHERE game_id=? AND asset=?',audience,game,asset)
       }
     }else if(b.action==='image'&&a.kind==='image'){
       run('UPDATE game_assets SET image_settings=? WHERE game_id=? AND asset=?',JSON.stringify(imageSettings(b)),game,asset)
     }else if(b.action==='links'){
       if(!Array.isArray(b.links)||b.links.length>100)fail()
       const links=b.links.map(v=>{
         const link=obj(v),type=label(link.type),target=label(link.target)
         if(!['scene','location','npc','item','event','decision','combat'].includes(type))fail()
         return {type,target}
       })
       run('UPDATE game_assets SET links=? WHERE game_id=? AND asset=?',JSON.stringify(links),game,asset)
     }else fail()
   }
   ctx.audit(id,id,'asset.'+b.action,{asset},game)
   return {ok:true}
 }))
 api.get(base+routeFile,async(req,reply)=>{
   const {game,id,role}=ctx.member(req),{asset}=params(req)
   const r=readable(game,asset,id,role==='dm')
   const revision=(req.query as {revision?:string}).revision
   if(revision!==undefined&&String(r?.revision)!==revision)fail(409)
   if(!r)fail(404)
   const path=filePath(dir,String(r.hash)),size=Number(r.bytes)
   const stat=lstatSync(path,{throwIfNoEntry:false})
   if(!stat?.isFile()||stat.size!==size)fail(410)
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
   if(role==='dm')run('UPDATE assets SET touched=? WHERE id=?',Date.now(),asset)
   return reply.type(String(r.mime)).header('Content-Length',end-start+1).send(createReadStream(path,{start,end}))
 })
 // Give remote listeners time to poll and decode, including scene-triggered playback.
 const scheduled=(start:unknown,mode:unknown)=>start==null?null:Number(start)+(mode==='tabletop'?0:450)
 const sound='/games/:game/audio'
 api.patch(sound+'/mixes/:mix/scene',async req=>ctx.atomic(db,()=>{
   const {game,id}=ctx.member(req,true),mix=params(req).mix,b=ctx.body(req)
   const scene=b.scene===null?null:label(b.scene)
   const old=one('SELECT scene FROM soundscapes WHERE game_id=? AND id=?',game,mix)
   if(!old)fail(404)
   if(old.scene!==b.previous)fail(409)
   if(scene){
     if(!one("SELECT 1 FROM story_nodes WHERE game_id=? AND id=? AND kind IN ('scene','ending')",game,scene))fail()
     if(one('SELECT 1 FROM soundscapes WHERE game_id=? AND scene=? AND autoplay=1 AND id<>?',game,scene,mix))fail(409)
   }
   run('UPDATE soundscapes SET scene=?,autoplay=? WHERE game_id=? AND id=?',scene,Number(!!scene),game,mix)
   if(scene)run("INSERT OR IGNORE INTO playback VALUES(?,NULL,'tabletop',NULL,1)",game)
   ctx.audit(id,id,'mix.scene',{mix,scene},game)
   return {ok:true}
 }))
 api.put(sound+'/mixes/:mix',async req=>ctx.atomic(db,()=>{
   const {game,id}=ctx.member(req,true),mix=label(params(req).mix),b=ctx.body(req)
   if(!Array.isArray(b.tracks)||!b.tracks.length||b.tracks.length>100)fail()
   const scene=b.scene?label(b.scene):null
   if(scene&&!one("SELECT 1 FROM story_nodes WHERE game_id=? AND id=? AND kind IN ('scene','ending')",game,scene))fail()
   if(b.autoplay===true&&!scene)fail()
   if(one('SELECT 1 FROM mix_bin WHERE game_id=? AND id=?',game,mix))fail(409)
   if(one('SELECT 1 FROM playback WHERE game_id=? AND mix=?',game,mix))fail(409)
   if(b.autoplay===true&&one('SELECT 1 FROM soundscapes WHERE game_id=? AND scene=? AND autoplay=1 AND id<>?',game,scene,mix))fail(409)
   run(`INSERT INTO soundscapes VALUES(?,?,?,?,?) ON CONFLICT DO UPDATE SET
     name=excluded.name,scene=excluded.scene,autoplay=excluded.autoplay`,game,mix,label(b.name),scene,Number(b.autoplay===true))
   run('DELETE FROM sound_tracks WHERE game_id=? AND mix=?',game,mix)
   b.tracks.forEach((v,i)=>{
     const asset=label(obj(v).asset)
     if(linked(game,asset)?.kind!=='audio')fail()
     run('INSERT INTO sound_tracks VALUES(?,?,?,?,?)',game,mix,i,asset,JSON.stringify(track(v)))
   })
   ctx.audit(id,id,'mix.save',{mix},game)
   return {ok:true}
 }))
 api.delete(sound+'/mixes/:mix',async req=>ctx.atomic(db,()=>{
   const {game,id}=ctx.member(req,true),mix=params(req).mix
   if(one('SELECT 1 FROM playback WHERE game_id=? AND mix=?',game,mix))fail(409)
   const tracks=all(`SELECT t.position,t.asset,t.settings,a.revision FROM sound_tracks t
     JOIN game_assets a ON a.game_id=t.game_id AND a.asset=t.asset
     WHERE t.game_id=? AND t.mix=? ORDER BY t.position`,game,mix)
   if(!run(`INSERT INTO mix_bin SELECT game_id,id,name,scene,autoplay,?,?,? FROM soundscapes
       WHERE game_id=? AND id=?`,JSON.stringify(tracks),id,Date.now(),game,mix).changes)fail(404)
   run('DELETE FROM soundscapes WHERE game_id=? AND id=?',game,mix)
   ctx.audit(id,id,'mix.remove',{mix},game)
   return {ok:true}
 }))
 api.get(sound+'/trash',async req=>{
   const {game}=ctx.member(req,true)
   return all('SELECT * FROM mix_bin WHERE game_id=? ORDER BY removed DESC',game).map(r=>({...r,tracks:parse(r.tracks)}))
 })
 api.post(sound+'/trash/restore',async req=>ctx.atomic(db,()=>{
   const {game,id}=ctx.member(req,true),ids=ctx.body(req).ids
   if(!Array.isArray(ids)||!ids.length||ids.length>100)fail()
   for(const input of ids){
     const mix=label(input)
     const saved=one('SELECT * FROM mix_bin WHERE game_id=? AND id=?',game,mix)
     if(!saved)fail(404)
     if(saved.autoplay&&one('SELECT 1 FROM soundscapes WHERE game_id=? AND scene=? AND autoplay=1',game,saved.scene))fail(409)
     if(saved.scene&&!one('SELECT 1 FROM story_nodes WHERE game_id=? AND id=?',game,saved.scene))fail(409)
     run('INSERT INTO soundscapes VALUES(?,?,?,?,?)',game,mix,saved.name,saved.scene,saved.autoplay)
     for(const track of parse(saved.tracks)){
       const asset=linked(game,track.asset)
       if(!asset||asset.kind!=='audio'||asset.revision!==track.revision)fail(409)
       run('INSERT INTO sound_tracks VALUES(?,?,?,?,?)',game,mix,track.position,track.asset,track.settings)
     }
     run('DELETE FROM mix_bin WHERE game_id=? AND id=?',game,mix)
     ctx.audit(id,id,'mix.restore',{mix},game)
   }
   return {count:ids.length}
 }))
 api.put(sound+'/levels',async req=>{
   const {game,id}=ctx.member(req),b=ctx.body(req)
   const levels:Data={}
   for(const name of ['master',...channels])levels[name]=integer(b[name]??100,0,100)
   run('INSERT INTO channel_levels VALUES(?,?,?) ON CONFLICT DO UPDATE SET levels=excluded.levels',game,id,JSON.stringify(levels))
   return levels
 })
 api.post(sound,async req=>ctx.atomic(db,()=>{
   const {game,id}=ctx.member(req,true),b=ctx.body(req)
   const p=one('SELECT * FROM playback WHERE game_id=?',game)
   if((p?.version??0)!==b.version)fail(409)
   if(b.action!=='play'&&b.action!=='stop')fail()
   const mix=b.action==='stop'?null:label(b.mix),mode=label(b.mode??p?.mode??'online')
   if(!['online','hybrid','tabletop'].includes(mode))fail()
   if(mix&&!one('SELECT 1 FROM soundscapes WHERE game_id=? AND id=?',game,mix))fail(404)
   const started=mix?Date.now():null
   run(`INSERT INTO playback VALUES(?,?,?,?,1) ON CONFLICT DO UPDATE SET mix=excluded.mix,mode=excluded.mode,
     started=excluded.started,version=version+1`,game,mix,mode,started)
   ctx.audit(id,id,'audio.'+b.action,{mix,mode},game)
   return {version:Number(b.version)+1,started:scheduled(started,mode),serverTime:Date.now()}
 }))
 api.get(sound,async req=>{
   const {game,id,role}=ctx.member(req),dm=role==='dm'
   const p=one('SELECT * FROM playback WHERE game_id=?',game)
   const levels=parse(one('SELECT levels FROM channel_levels WHERE game_id=? AND listener=?',game,id)?.levels??'{}')
   function tracks(mix:string){
     return all('SELECT * FROM sound_tracks WHERE game_id=? AND mix=? ORDER BY position',game,mix).flatMap(t=>{
       const a=readable(game,String(t.asset),id,dm)
       return a?[{asset:t.asset,revision:a.revision,...parse(t.settings)}]:[]
     })
   }
   const mixes=dm?all('SELECT * FROM soundscapes WHERE game_id=?',game).map(m=>({...m,tracks:tracks(String(m.id))})):undefined
   const active=p?.mix&&(dm||p.mode!=='tabletop')?tracks(String(p.mix)):[]
   return {mixes,levels,active,started:active.length?scheduled(p?.started,p?.mode):null,serverTime:Date.now(),mode:p?.mode??'online',version:p?.version??0}
 })
 return readable
}
