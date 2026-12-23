export function fail(statusCode=400){throw Object.assign(Error('Invalid map command'),{statusCode})}
export function obj(v){if(!v||typeof v!=='object'||Array.isArray(v))fail();return v}
export function text(v,n=120){if(typeof v!=='string'||!v.trim()||v.length>n)fail();return v.trim()}
export function key(v){
 const s=text(v)
 if(!/^[-_\p{L}\p{N}]+$/u.test(s)||Object.hasOwn(Object.prototype,s))fail()
 return s
}
export function num(v,min=0,max=10000){
 if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail()
 return v
}
export function choice(v,options){if(!options.includes(v))fail();return v}
export function initial(b){
 const layers={}
 for(const [order,k] of ['background','grid','environment','objects','tokens','effects','fog','drawings','dm'].entries())
   layers[k]={visible:true,locked:false,opacity:100,order}
 return {kind:choice(b.kind??'location',['world','city','district','location','battle','submap']),
   width:num(b.width,1,1000),height:num(b.height,1,1000),grid:choice(b.grid??'square',['square','hex','free']),
   scale:num(b.scale??5,0.01),pixels:num(b.pixels??50,1),unit:text(b.unit??'ft',20),fog:b.fog===true,cells:{},personal:{},
   layers,objects:{},tokens:{},drawing:true,pending:{}}
}
export function point(m,v){
 const p=obj(v),x=num(p.x),y=num(p.y)
 if(x>=m.width||y>=m.height||(m.grid!=='free'&&(!Number.isInteger(x)||!Number.isInteger(y))))fail()
 return {x,y}
}
export function points(m,v,max=128){
 if(!Array.isArray(v)||!v.length||v.length>max)fail()
 return v.map(p=>point(m,p))
}
export function cell(p){return Math.floor(p.x)+','+Math.floor(p.y)}
export function fogFor(m,user){
 const fog={...m.cells,...m.personal[user]}
 for(const [k,v] of Object.entries(m.cells))if(v==='dm')delete fog[k]
 for(const k of Object.keys(fog))if(!['visible','explored'].includes(fog[k]))delete fog[k]
 return fog
}
function axial(x,y){
 const z=-x-y
 let a=Math.round(x),b=Math.round(y),c=Math.round(z)
 if(Math.abs(x-a)>Math.max(Math.abs(y-b),Math.abs(z-c)))a=-b-c
 else if(Math.abs(y-b)>Math.abs(z-c))b=-a-c
 return {x:a,y:b}
}
export function measure(m,path,allowed){
 if(path.length<2)fail()
 let distance=0
 const obstacles=new Set(Object.values(m.objects).filter(o=>o.blocked).map(cell))
 for(let i=1;i<path.length;i++){
   const a=path[i-1],dx=path[i].x-a.x,dy=path[i].y-a.y
   const d=m.grid==='hex'?Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dx+dy)):
     m.grid==='square'?Math.max(Math.abs(dx),Math.abs(dy)):Math.hypot(dx,dy)
   distance+=d*m.scale
   if(allowed){
     const n=Math.max(1,Math.ceil(d*4))
     for(let j=1;j<=n;j++){
       const x=a.x+dx*j/n,y=a.y+dy*j/n
       const p=m.grid==='hex'?axial(x,y):m.grid==='square'?{x:Math.round(x),y:Math.round(y)}:{x,y}
       if(!allowed(p)||obstacles.has(cell(p)))fail(409)
     }
   }
 }
 return Math.round(distance*1e6)/1e6
}
export function area(m,b){
 const shape=choice(b.shape,['circle','square','ring','line','cone','polygon'])
 const flat=p=>m.grid==='hex'?{x:p.x+p.y/2,y:p.y*Math.sqrt(3)/2}:p
 const origin=flat(point(m,b.origin)),r=num(b.radius??0)/m.scale,inner=num(b.inner??0)/m.scale
 const polygon=shape==='polygon'?points(m,b.points).map(flat):[]
 if((shape==='polygon'&&polygon.length<3)||(shape==='ring'&&inner>r))fail()
 const angle=num(b.angle??0,0,360)*Math.PI/180,width=num(b.width??m.scale)/m.scale
 const half=num(b.aperture??90,1,360)*Math.PI/360
 return p=>{
   const q=flat(p),x=q.x-origin.x,y=q.y-origin.y,d=Math.hypot(x,y)
   const forward=x*Math.cos(angle)+y*Math.sin(angle)
   if(shape==='square')return Math.max(Math.abs(x),Math.abs(y))<=r
   if(shape==='circle')return d<=r
   if(shape==='ring')return d>=inner&&d<=r
   if(shape==='line')return forward>=0&&forward<=r&&Math.abs(y*Math.cos(angle)-x*Math.sin(angle))<=width/2
   if(shape==='cone')return d<=r&&forward+1e-9>=d*Math.cos(half)
   let inside=false
   for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
     const a=polygon[i],c=polygon[j]
     if((a.y>q.y)!==(c.y>q.y)&&q.x<(c.x-a.x)*(q.y-a.y)/(c.y-a.y)+a.x)inside=!inside
   }
   return inside
 }
}
