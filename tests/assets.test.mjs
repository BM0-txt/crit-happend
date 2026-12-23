import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fixture} from './api-fixture.mjs'
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const image={name:'Map.png',folder:'World/City',tags:['night'],categories:['map','scene'],data:png}
function wav(value=0){
 const data=Buffer.alloc(8044,value)
 data.write('RIFF',0);data.writeUInt32LE(8036,4);data.write('WAVEfmt ',8)
 data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(1,22)
 data.writeUInt32LE(8000,24);data.writeUInt32LE(8000,28)
 data.writeUInt16LE(1,32);data.writeUInt16LE(8,34);data.write('data',36);data.writeUInt32LE(8000,40)
 return data.toString('base64')
}
const audio={name:'Bar.wav',data:wav()}
async function setup(t){
 const dir=mkdtempSync(join(tmpdir(),'dnd-media-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const {call,db,app}=fixture(t,dir)
 const dm=await call('POST','/register',null,{username:'DM',password:'only-for-tests'})
 const make=async(user=dm)=>'/games/'+(await call('POST','/games',user,{title:'Test'})).game
 const game=await make(),base=game+'/assets'
 const guest=()=>call('POST',game+'/guests',dm)
 const a=await guest(),b=await guest()
 const patch=(asset,payload,status=200)=>call('PATCH',base+'/'+asset,dm,payload,status)
 const upload=(files,commit=true,status=200)=>call('POST',base+'/import',dm,{files,commit},status)
 const get=(url=base,who=dm,status=200)=>call('GET',url,who,undefined,status)
 const read=(asset,user,range)=>app.inject({method:'GET',url:'/api'+base+'/'+asset+'/file',
   headers:{host:'127.0.0.1:4174',authorization:'Bearer '+user.token,...(range?{range}:{})}})
 return {dir,db,dm,call,make,game,base,a,b,patch,upload,get,read}
}
test('batch preview, file identity, filters, range reads and revocation',async t=>{
 const {call,dm,dir,base,a,b,read,get,patch,upload}=await setup(t)
 const files=[image,audio,{...audio,name:'Another.wav'}]
 const preview=await upload(files,false)
 assert.equal(preview[2].duplicate,true)
 assert.equal(readdirSync(dir).length,0)
 const [{asset:i},{asset:s}]=await upload(files)
 assert.equal((await upload([image]))[0].asset,i)
 assert.equal(readdirSync(dir).length,2)
 assert.equal((await get(base+'/library')).bytes,Buffer.from(png,'base64').length+8044)
 await call('PUT',base+'/filters',dm,{name:'maps',criteria:{tag:'night',category:'map'}})
 assert.equal((await get(base+'/library?filter=maps')).entries.length,1)
 await patch(i,{action:'image',rotation:90,crop:{x:0,y:0,width:1,height:1}})
 await call('POST',base+'/import',a,{files,commit:true},403)
 await get(base+'/library',a,403)
 assert.deepEqual(await get(base,a),[])
 assert.equal((await read(i,a)).statusCode,404)
 await patch(i,{action:'share',audience:'selected',readers:[a.id]})
 assert.equal((await read(i,a)).rawPayload.toString('base64'),png)
 assert.equal((await read(i,b)).statusCode,404)
 await patch(i,{action:'share',audience:'dm'})
 assert.equal((await read(i,a)).statusCode,404)
 await patch(s,{action:'share',audience:'all'})
 const part=await read(s,a,'bytes=0-3')
 assert.equal(part.statusCode,206);assert.equal(part.rawPayload.toString(),'RIFF')
 assert.equal((await read(s,a,'bytes=9000-')).statusCode,416)
})
test('global library isolation, replacement scope, trash, restore and branch privacy',async t=>{
 const {call,dm,base,game,a,get,make,read,patch,upload}=await setup(t)
 const [{asset}]=await upload([audio])
 const other=await make()
 const outsider=await call('POST','/register',null,{username:'Other',password:'only-for-tests'})
 const foreign=await make(outsider)
 await call('PATCH',foreign+'/assets/'+asset,outsider,{action:'attach'},404)
 await call('PATCH',other+'/assets/'+asset,dm,{action:'attach'})
 await patch(asset,{action:'share',audience:'all'})
 const branch='/games/'+(await call('POST',game+'/branch',dm,{title:'Copy'})).game
 assert.equal((await get(branch+'/assets'))[0].audience,'dm')
 await call('POST',base+'/'+asset+'/replace',dm,{latest:1,scope:'game',data:wav(4)})
 assert.equal((await get(other+'/assets'))[0].revision,1)
 assert.equal((await get(base+'/library')).entries[0].library_revision,1)
 await call('PATCH',other,dm,{archived:true})
 await call('POST',base+'/'+asset+'/replace',dm,{latest:2,scope:'all',data:wav(5)},409)
 await call('PATCH',other,dm,{archived:false})
 assert.equal((await read(asset,a)).statusCode,404)
 await call('POST',base+'/'+asset+'/replace',dm,{latest:2,scope:'all',data:wav(5)})
 assert.equal((await get(other+'/assets'))[0].revision,3)
 await patch(asset,{action:'revision',revision:1})
 assert.equal((await read(asset,dm)).rawPayload.toString('base64'),audio.data)
 await patch(asset,{action:'trash'},409)
 await patch(asset,{action:'detach'})
 for(const g of [other,branch])await call('PATCH',g+'/assets/'+asset,dm,{action:'detach'})
 await patch(asset,{action:'trash'})
 assert.equal((await get(base+'/library?trash=true')).entries.length,1)
 await patch(asset,{action:'restore'})
 await patch(asset,{action:'attach'})
 assert.equal((await get())[0].revision,3)
})
test('soundscape playback, scene changes, listener levels, version conflicts and privacy',async t=>{
 const {call,dm,game,a,b,get,patch,upload}=await setup(t)
 const [{asset}]=await upload([audio])
 const url=game+'/audio'
 await patch(asset,{action:'share',audience:'selected',readers:[a.id]})
 const story=(action,data,version)=>call('POST',game+'/story',dm,{action,...data,actionId:crypto.randomUUID(),version})
 await story('define',{id:'bar',kind:'scene',definition:{title:'Bar'}},0)
 const track={asset,channel:'music',start:0,end:500,loop:true,volume:55}
 await call('PUT',url+'/mixes/night',dm,{name:'Night',scene:'bar',autoplay:true,tracks:[track,{...track,start:500,end:900}]})
 await patch(asset,{action:'detach'},409)
 await call('PUT',url+'/levels',a,{music:25})
 const {session}=await call('POST',game+'/sessions',dm,{title:'Session'})
 await call('PATCH',game+'/sessions/'+session,dm,{action:'start'})
 await story('fire',{id:'bar'},1)
 const playing=await get(url,a)
 assert.equal(playing.active.length,2)
 assert.equal(playing.levels.music,25)
 assert.equal(playing.mixes,undefined)
 assert.deepEqual((await get(url,b)).active,[])
 await call('POST',url,a,{action:'stop',version:1},403)
 await call('POST',url,dm,{action:'stop',version:0},409)
 await call('POST',url,dm,{action:'stop',version:1})
 await call('POST',url,dm,{action:'play',mix:'night',version:2,mode:'tabletop'})
 assert.equal((await get(url,dm)).active.length,2)
 assert.deepEqual((await get(url,a)).active,[])
 await story('fire',{id:'start'},2)
 assert.deepEqual((await get(url)).active,[])
})
test('invalid file, unsafe folder and DB failure leave no partial import',async t=>{
 const {db,dir,upload,get}=await setup(t)
 await upload([image,{...audio,data:'YWJj'}],true,415)
 await upload([{...image,folder:'../outside'}],true,400)
 db.exec("CREATE TEMP TRIGGER fail_upload BEFORE INSERT ON game_assets BEGIN SELECT RAISE(ABORT,'stop'); END")
 await upload([image],true,500)
 assert.equal(readdirSync(dir).length,0)
 assert.deepEqual(await get(),[])
})

test('fog revokes direct image reads and maps protect attached assets',async t=>{
 const {call,game,dm,a,upload,patch,read}=await setup(t)
 const [{asset}]=await upload([image])
 await patch(asset,{action:'share',audience:'all'})
 const {id}=await call('POST',game+'/maps',dm,{title:'City',asset,width:20,height:20})
 assert.equal((await read(asset,a)).statusCode,200)
 await call('POST',game+'/maps/'+id,dm,{action:'fog',enabled:true,version:0,actionId:crypto.randomUUID()})
 assert.equal((await read(asset,a)).statusCode,404)
 assert.equal((await read(asset,dm)).statusCode,200)
 await patch(asset,{action:'detach'},409)
})

test('journal image references follow revocation',async t=>{
 const {call,game,dm,a,upload,patch}=await setup(t)
 const [{asset}]=await upload([image])
 const path=game+'/journal'
 await patch(asset,{action:'share',audience:'all'})
 await call('POST',path,dm,{kind:'note',text:'City',images:[asset],audience:'all'})
 const images=async()=> (await call('GET',path+'?kind=note',a))[0].images
 assert.deepEqual(await images(),[asset])
 await patch(asset,{action:'share',audience:'dm'})
 assert.deepEqual(await images(),[])
})

test('group export embeds only images still available to everyone',async t=>{
 const {call,game,dm,upload,patch}=await setup(t)
 const [{asset}]=await upload([image])
 const path=game+'/journal'
 await patch(asset,{action:'share',audience:'all'})
 await call('POST',path,dm,{kind:'note',text:'City',images:[asset],audience:'all'})
 const download=()=>call('POST',path+'/export',dm,{target:'group',images:true})
 assert.equal((await download()).pictures[asset],'data:image/png;base64,'+png)
 await patch(asset,{action:'share',audience:'dm'})
 assert.deepEqual((await download()).pictures,{})
})

test('checkpoint rechecks file contents before creating a branch',async t=>{
 const {writeFileSync}=await import('node:fs')
 const {dir,db,dm,call,game,upload,get}=await setup(t)
 const [{asset}]=await upload([image])
 const path=game+'/checkpoints'
 const {id}=await call('POST',path,dm,{title:'Image'})
 const url=path+'/'+id
 const {token,unavailable}=await get(url)
 assert.deepEqual(unavailable,[])
 const file=join(dir,readdirSync(dir)[0])
 const bytes=Buffer.from(png,'base64')
 bytes[bytes.length-1]^=1
 writeFileSync(file,bytes)
 assert.deepEqual((await get(url)).unavailable,[asset])
 await call('POST',url+'/branch',dm,{title:'Copy',token},409)
 assert.equal(db.prepare("SELECT count(*) AS n FROM checkpoints WHERE kind='safety'").get().n,0)
 writeFileSync(file,Buffer.from(png,'base64'))
 const copy=await call('POST',url+'/branch',dm,{title:'Copy',token})
 assert.equal((await get('/games/'+copy.game+'/assets'))[0].asset,asset)
})

test('mix trash permits DM only and rolls back a batch on broken dependencies',async t=>{
 const {call,game,dm,a,upload,patch,get}=await setup(t)
 const [{asset}]=await upload([audio])
 const base=game+'/audio'
 const path=base+'/trash'
 for(const mix of ['bar','street']){
   await call('PUT',base+'/mixes/'+mix,dm,{name:mix,tracks:[{asset,channel:'music',start:0,end:500}]})
   await call('DELETE',base+'/mixes/'+mix,dm)
 }
 const restore=(ids,status)=>call('POST',path+'/restore',dm,{ids},status)
 await get(path,a,403)
 await call('POST',path+'/restore',a,{ids:['bar']},403)
 await restore(['bar','missing'],404)
 assert.equal((await get(path)).length,2)
 await patch(asset,{action:'detach'})
 await restore(['bar'],409)
 await patch(asset,{action:'attach'})
 await restore(['bar','street'])
 assert.deepEqual(await get(path),[])
 assert.equal((await get(base)).mixes.length,2)
})
