import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {crc32,deflateSync,inflateSync} from 'node:zlib'
import {renderFog} from '../apps/server/src/maps/fog-image.mjs'
import {diskFiles} from '../apps/server/src/assets/store.ts'

const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
const chunk=(type,data)=>{const body=Buffer.concat([Buffer.from(type),data]);return Buffer.concat([u32(data.length),body,u32(crc32(body))])}
// Minimal RGBA PNG writer and reader, so the test does not depend on the code it checks.
function png(width,height,pixels){
 const raw=Buffer.alloc(height*(1+width*4))
 pixels.forEach((p,i)=>raw.set(p,Math.floor(i/width)*(1+width*4)+1+(i%width)*4))
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([u32(width),u32(height),Buffer.from([8,6,0,0,0])])),
   chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
function read(buf){
 assert.equal(buf.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
 const width=buf.readUInt32BE(16),height=buf.readUInt32BE(20)
 assert.deepEqual([...buf.subarray(24,29)],[8,6,0,0,0])
 const parts=[]
 for(let at=8;at<buf.length;){
   const size=buf.readUInt32BE(at),type=buf.toString('latin1',at+4,at+8)
   if(type==='IDAT')parts.push(buf.subarray(at+8,at+8+size))
   at+=12+size
 }
 const raw=inflateSync(Buffer.concat(parts)),stride=1+width*4
 for(let y=0;y<height;y++)assert.equal(raw[y*stride],0)
 return {width,height,at:(x,y)=>[...raw.subarray(y*stride+1+x*4,y*stride+5+x*4)]}
}
function setup(t,width,height,pixels){
 const dir=mkdtempSync(join(tmpdir(),'fog-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=png(width,height,pixels),hash=createHash('sha256').update(file).digest('hex')
 writeFileSync(join(dir,hash),file)
 return {dir:diskFiles(dir),source:{hash}}
}
const near=(actual,expected,slack)=>actual.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<=slack,actual+' vs '+expected))
const red=[220,30,40,255],green=[20,200,60,255],blue=[10,40,230,255],grey=[90,90,90,255]
const glass=[200,100,50,128],white=[255,255,255,255],black=[0,0,0,255],gold=[240,200,20,255]

test('fog image keeps visible cells, dims explored ones and leaks nothing from hidden ones',async t=>{
 const {dir,source}=setup(t,4,2,[red,green,blue,grey,glass,white,black,gold])
 const cells={'0,0':'visible','1,0':'explored','2,0':'hidden','0,1':'visible','1,1':'explored','3,1':'visible'}
 const out=read(await renderFog(dir,source,{width:4,height:2,cells},'fog-test-a'))
 assert.deepEqual([out.width,out.height],[2048,1024])
 const cell=512,middle=(x,y)=>out.at(x*cell+cell/2,y*cell+cell/2)
 assert.deepEqual(middle(0,0),red)
 assert.deepEqual(middle(1,0),[20,200,60,107])
 assert.deepEqual(middle(2,0),[0,0,0,0])
 assert.deepEqual(middle(3,0),[0,0,0,0])
 assert.deepEqual(middle(3,1),gold)
 assert.deepEqual(middle(2,1),[0,0,0,0])
 assert.deepEqual(middle(1,1),[255,255,255,107])
 const half=middle(0,1)
 near(half.slice(0,3),glass.slice(0,3),2)
 assert.equal(half[3],128)
 // No interpolation: a cell is one flat colour right up to its edges.
 for(const [x,y] of [[0,0],[511,0],[0,511],[511,511],[300,17]])assert.deepEqual(out.at(x,y),red)
 for(const [x,y] of [[512,0],[1023,511]])assert.deepEqual(out.at(x,y),[20,200,60,107])
 for(const [x,y] of [[1024,0],[1535,511],[2047,0],[1024,1023],[1535,512]])assert.deepEqual(out.at(x,y),[0,0,0,0])
})

test('fog image fits the picture inside the grid without stretching it',async t=>{
 const {dir,source}=setup(t,4,2,[red,green,blue,grey,gold,white,black,red])
 const cells=Object.fromEntries(Array.from({length:16},(_,i)=>[(i%4)+','+Math.floor(i/4),'visible']))
 const out=read(await renderFog(dir,source,{width:4,height:4,cells},'fog-test-b'))
 assert.deepEqual([out.width,out.height],[2048,2048])
 // A 4 by 2 picture on a 4 by 4 grid covers the middle half; the bands above and below stay empty.
 for(const y of [0,255,511])assert.deepEqual(out.at(100,y),[0,0,0,0])
 for(const y of [1536,2047])assert.deepEqual(out.at(100,y),[0,0,0,0])
 assert.deepEqual(out.at(100,600),red)
 assert.deepEqual(out.at(2000,600),grey)
 assert.deepEqual(out.at(100,1400),gold)
 assert.deepEqual(out.at(2000,1400),red)
 assert.deepEqual(out.at(700,1400),white)
})

test('fog image is cached by key and a missing file is an error',async t=>{
 const {dir,source}=setup(t,1,1,[blue])
 const view={width:1,height:1,cells:{'0,0':'visible'}}
 const first=await renderFog(dir,source,view,'fog-test-c')
 assert.equal(await renderFog(dir,source,view,'fog-test-c'),first)
 await assert.rejects(renderFog(dir,{hash:'0'.repeat(64)},view,'fog-test-d'))
})
