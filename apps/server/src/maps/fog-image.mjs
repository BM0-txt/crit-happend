import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {crc32,deflate} from 'node:zlib'
import {readFile} from 'node:fs/promises'
import {filePath} from '../assets/media.ts'

// Keep only masked PNGs. Coalesce simultaneous requests from the same table.
const cache=new Map(),pending=new Map()
let bytes=0
export async function renderFog(dir,source,view,key){
  if(cache.has(key))return cache.get(key)
  if(pending.has(key))return pending.get(key)
  if(pending.size>=3){
    await Promise.race(pending.values()).catch(()=>{})
    return renderFog(dir,source,view,key)
  }
  const task=render(dir,source,view).then(png=>{
    cache.set(key,png)
    bytes+=png.length
    while(bytes>24*1024*1024||cache.size>16){
      const first=cache.keys().next().value
      bytes-=cache.get(first).length
      cache.delete(first)
    }
    return png
  }).finally(()=>pending.delete(key))
  pending.set(key,task)
  return task
}

const execute=promisify(execFile)
const compress=promisify(deflate)
function integer(n){
  const buf=Buffer.alloc(4)
  buf.writeUInt32BE(n)
  return buf
}
function chunk(type,data){
  const body=Buffer.concat([Buffer.from(type),data])
  return Buffer.concat([integer(data.length),body,integer(crc32(body))])
}
async function render(dir,{hash},{width,height,cells}){
  const scale=2048/Math.max(width,height)
  const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale))
  const script=await readFile(new URL('./decode-image.ps1',import.meta.url),'utf8')
  const {stdout}=await execute('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{
    env:{...process.env,FOG_SOURCE:filePath(dir,hash),FOG_W:String(w),FOG_H:String(h)},
    encoding:'buffer',windowsHide:true,timeout:15000,maxBuffer:18*1024*1024
  })
  if(stdout.length!==w*h*4)throw Error('Invalid raster')
  // PNG scanlines start with a zero filter byte. All hidden pixels stay zero, including RGB.
  const stride=1+w*4,raw=Buffer.alloc(h*stride)
  for(const [key,state] of Object.entries(cells)){
    if(state!=='visible'&&state!=='explored')continue
    const [x,y]=key.split(',').map(Number)
    const left=Math.round(x*w/width),top=Math.round(y*h/height)
    const right=Math.min(w,Math.round((x+1)*w/width)),bottom=Math.min(h,Math.round((y+1)*h/height))
    for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
      const src=4*(j*w+i),dst=j*stride+1+i*4
      raw[dst]=stdout[src+2]
      raw[dst+1]=stdout[src+1]
      raw[dst+2]=stdout[src]
      raw[dst+3]=Math.round(stdout[src+3]*(state==='visible'?1:0.42))
    }
  }
  const header=Buffer.concat([integer(w),integer(h),Buffer.from([8,6,0,0,0])])
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',await compress(raw)),chunk('IEND',Buffer.alloc(0))])
}
