import React from 'react'

const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0)
const scale=(v,s)=>v.map(n=>n*s)
const sub=(a,b)=>a.map((n,i)=>n-b[i])
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const unit=v=>scale(v,1/Math.hypot(...v))
const eps=1e-7
// Supporting planes of a convex solid. Coplanar vertices form one face.
function hull(points){
  const faces=new Map()
  for(let i=0;i<points.length;i++)for(let j=0;j<i;j++)for(let k=0;k<j;k++){
    const a=points[i],normal=cross(sub(points[j],a),sub(points[k],a))
    if(Math.hypot(...normal)<eps)continue
    const n=unit(scale(normal,Math.sign(dot(a,normal))))
    const h=dot(n,a)
    if(h<eps||points.some(p=>dot(p,n)>h+eps))continue
    const ids=points.map((_,m)=>m).filter(m=>Math.abs(dot(points[m],n)-h)<eps)
    const key=ids.join()
    if(faces.has(key))continue
    const u=unit(sub(a,scale(n,h))),v=cross(n,u)
    const angle=p=>Math.atan2(dot(p,v),dot(p,u))
    faces.set(key,{n,h,points:ids.map(m=>points[m]).sort((a,b)=>angle(a)-angle(b))})
  }
  return [...faces.values()]
}
const dual=points=>hull(points).map(({n,h})=>scale(n,1/h))
const phi=(1+Math.sqrt(5))/2
const cube=[],ico=[],oct=[]
for(const x of [-1,1]){
  oct.push([x,0,0],[0,x,0],[0,0,x])
  for(const y of [-1,1]){
    ico.push([0,x,y*phi],[x,y*phi,0],[y*phi,0,x])
    for(const z of [-1,1])cube.push([x,y,z])
  }
}
const prism=Array.from({length:10},(_,i)=>[Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5),i%2?.55:-.55])
const solids={4:cube.filter(([x,y,z])=>x*y*z>0),6:cube,8:oct,10:dual(prism),12:dual(ico),20:ico}
const cache=new Map()
function project(size){
  const points=solids[size],faces=hull(points),front=faces[0].n
  const x=unit(cross(front,Math.abs(front[1])>.9?[1,0,0]:[0,1,0])),y=cross(front,x)
  const radius=46/Math.max(...points.map(p=>Math.hypot(...p)))
  const map=p=>{
    const a=dot(x,p),b=dot(y,p),c=dot(front,p)
    return [.98*a+.199*c,.98*b-.199*(.98*c-.199*a),.98*(.98*c-.199*a)+.199*b]
  }
  const visible=faces.map(({points,n},i)=>({i,points:points.map(p=>{
    const [x,y]=map(p)
    return [50+x*radius,50+y*radius].join(',')
  }).join(' '),light:map(n)[2]})).filter(f=>f.light>0)
  const [a,b]=map(scale(front,faces[0].h))
  return {visible,x:50+a*radius,y:50+b*radius}
}
function Solid({size,value}){
  if(!cache.has(size))cache.set(size,project(size))
  const {visible,x,y}=cache.get(size)
  return <svg viewBox="0 0 100 100" width="72" height="72" aria-hidden="true">
    {visible.map(f=><polygon key={f.i} points={f.points} fill={'hsl(173 64% '+(13+f.light*34)+'%)'} stroke="#acfff2" strokeWidth="1.25"/>)}
    <text x={x} y={y+1} fontSize={size===20?16:19} fontWeight="bold" textAnchor="middle" dominantBaseline="central" fill="#061523">{value}</text>
  </svg>
}
export default function Die({sides,value}){
  if(sides===100)return <><Solid size={10} value={String(Math.floor(value%100/10))+'0'}/><Solid size={10} value={value%10}/></>
  return solids[sides]?<Solid size={sides} value={value}/>:null
}
