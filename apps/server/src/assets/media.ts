import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,unlinkSync,lstatSync} from 'node:fs'
import {join} from 'node:path'

export type Data=Record<string,unknown>
export function fail(statusCode=400):never{throw Object.assign(Error('Invalid media request'),{statusCode})}
export function obj(v:unknown):Data{
 if(!v||typeof v!=='object'||Array.isArray(v))fail()
 return v as Data
}
export function label(v:unknown,max=120){
 if(typeof v!=='string'||!v.trim()||v.length>max||/[\x00-\x1f]/.test(v))fail()
 return v.trim().normalize('NFC')
}
export function labels(v:unknown){
 if(!Array.isArray(v)||v.length>100)fail()
 return [...new Set(v.map(x=>label(x)))]
}
export function folder(v:unknown){
 if(v==='')return ''
 const parts=label(v,600).replaceAll('\\','/').split('/')
 if(parts.some(p=>!p.trim()||/^\.{1,2}$/.test(p.trim())||p.includes(':')))fail()
 return parts.map(p=>label(p)).join('/')
}
export function integer(v:unknown,min=0,max=86400000){
 if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)fail()
 return v
}
const digest=(buf:Buffer)=>createHash('sha256').update(buf).digest('hex')
function detect(buf:Buffer){
 const at=(s:string,n=0)=>buf.toString('latin1',n,n+s.length)===s
 if(buf.length<12)fail(415)
 if(at('\x89PNG\r\n\x1a\n')&&at('IHDR',12)&&buf.length>=45)return 'image/png'
 if(at('\xff\xd8\xff')&&at('\xff\xd9',buf.length-2))return 'image/jpeg'
 if(at('RIFF')&&at('WEBP',8))return 'image/webp'
 if(at('GIF87a')||at('GIF89a'))return 'image/gif'
 if(at('RIFF')&&at('WAVE',8)&&buf.length>=44)return 'audio/wav'
 if(at('fLaC'))return 'audio/flac'
 if(at('OggS')&&(buf.includes('OpusHead')||buf.includes('vorbis')))return 'audio/ogg'
 if(at('ID3')||(buf[0]===255&&(buf[1]&0xe0)===0xe0&&(buf[1]&6)===2))return 'audio/mpeg'
 if(at('ftyp',4)&&at('M4A ',8))return 'audio/mp4'
 fail(415)
}
export function decode(v:unknown){
 if(typeof v!=='string'||!v.length||v.length>48*1024*1024)fail()
 const buf=Buffer.from(v,'base64')
 if(buf.toString('base64')!==v)fail()
 return inspect(buf)
}
// What a file is, judged by its bytes alone.
export function inspect(buf:Buffer){
 const mime=detect(buf)
 return {buf,mime,hash:digest(buf),bytes:buf.length,kind:mime.split('/')[0]}
}
export function filePath(dir:string,hash:string){
 if(!/^[a-f0-9]{64}$/.test(hash))fail(500)
 return join(dir,hash)
}
export function storeFile(dir:string,file:ReturnType<typeof decode>,created:string[]){
 const path=filePath(dir,file.hash)
 if(existsSync(path)){
   if(!lstatSync(path).isFile()||digest(readFileSync(path))!==file.hash)fail(409)
   return
 }
 created.push(path)
 try{writeFileSync(path,file.buf,{flag:'wx',mode:0o600})}
 catch(e){
   if((e as NodeJS.ErrnoException).code==='EEXIST')created.pop()
   throw e
 }
}
export function rollback(created:string[]){
 for(const path of created)if(existsSync(path))unlinkSync(path)
}
export const channels=['music','ambience','effects','voice']
export function track(v:unknown){
 const b=obj(v),channel=label(b.channel)
 if(!channels.includes(channel))fail()
 const start=integer(b.start??0),end=b.end==null?null:integer(b.end,start+1)
 const minDelay=integer(b.minDelay??0),maxDelay=integer(b.maxDelay??minDelay,minDelay)
 const loopStart=integer(b.loopStart??start,start,end??86400000)
 const loopEnd=b.loopEnd==null?end:integer(b.loopEnd,loopStart+1,end??86400000)
 if(loopEnd!==null&&loopEnd<=loopStart)fail()
 return {channel,start,end,loopStart,loopEnd,loop:b.loop===true,normalize:b.normalize===true,
   volume:integer(b.volume??100,0,100),fadeIn:integer(b.fadeIn??0),fadeOut:integer(b.fadeOut??0),
   crossfade:integer(b.crossfade??0),minDelay,maxDelay,offset:integer(b.offset??0)}
}
export function imageSettings(b:Data){
 const crop=b.crop?obj(b.crop):null
 return {rotation:integer(b.rotation??0,0,359),opacity:integer(b.opacity??100,0,100),
   zoom:integer(b.zoom??100,1,1000),width:b.width?integer(b.width,1,16384):null,
   crop:crop?{x:integer(crop.x),y:integer(crop.y),width:integer(crop.width,1),height:integer(crop.height,1)}:null}
}
