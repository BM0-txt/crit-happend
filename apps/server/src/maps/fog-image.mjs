import {promisify} from 'node:util'
import {crc32,deflate} from 'node:zlib'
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

// Loaded on first use: most requests never draw a fog image.
let library
const sharp=()=>library??=import('sharp').then(module=>module.default)
// Decodes the picture and says where it sits when fitted inside w by h without
// stretching, centred. across and down map an output column or row to the
// source pixel under its centre, so nothing is smoothed.
async function fitted(path,w,h){
  const {data,info}=await (await sharp())(path).toColourspace('srgb').ensureAlpha().raw({depth:'uchar'}).toBuffer({resolveWithObject:true})
  const {width,height}=info
  if(!width||!height||info.channels!==4||data.length!==width*height*4)throw Error('Invalid raster')
  const fit=Math.min(w/width,h/height)
  const iw=Math.max(1,Math.min(w,Math.round(width*fit))),ih=Math.max(1,Math.min(h,Math.round(height*fit)))
  const nearest=(count,size)=>Int32Array.from({length:count},(_,i)=>Math.min(size-1,Math.floor((i+.5)*size/count)))
  return {data,width,iw,ih,left:Math.round((w-iw)/2),top:Math.round((h-ih)/2),across:nearest(iw,width),down:nearest(ih,height)}
}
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
  const picture=await fitted(filePath(dir,hash),w,h)
  // PNG scanlines start with a zero filter byte. All hidden pixels stay zero, including RGB.
  const stride=1+w*4,raw=Buffer.alloc(h*stride)
  for(const [key,state] of Object.entries(cells)){
    if(state!=='visible'&&state!=='explored')continue
    const [x,y]=key.split(',').map(Number)
    const left=Math.max(picture.left,Math.round(x*w/width)),top=Math.max(picture.top,Math.round(y*h/height))
    const right=Math.min(w,picture.left+picture.iw,Math.round((x+1)*w/width))
    const bottom=Math.min(h,picture.top+picture.ih,Math.round((y+1)*h/height))
    for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
      const src=4*(picture.down[j-picture.top]*picture.width+picture.across[i-picture.left]),dst=j*stride+1+i*4
      raw[dst]=picture.data[src]
      raw[dst+1]=picture.data[src+1]
      raw[dst+2]=picture.data[src+2]
      raw[dst+3]=Math.round(picture.data[src+3]*(state==='visible'?1:0.42))
    }
  }
  const header=Buffer.concat([integer(w),integer(h),Buffer.from([8,6,0,0,0])])
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',await compress(raw)),chunk('IEND',Buffer.alloc(0))])
}
