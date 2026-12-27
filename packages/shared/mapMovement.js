function axial(x,y){
 const z=-x-y
 let a=Math.round(x),b=Math.round(y),c=Math.round(z)
 if(Math.abs(x-a)>Math.max(Math.abs(y-b),Math.abs(z-c)))a=-b-c
 else if(Math.abs(y-b)>Math.abs(z-c))b=-a-c
 return {x:a,y:b}
}

// One straight segment, in map units. Null means a blocked sample.
export function segmentDistance(m,a,b,allowed){
  const dx=b.x-a.x,dy=b.y-a.y
  const d=m.grid==='hex'?Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dx+dy)):
    m.grid==='square'?Math.max(Math.abs(dx),Math.abs(dy)):Math.hypot(dx,dy)
  if(allowed){
    const n=Math.max(1,Math.ceil(d*4))
    for(let j=1;j<=n;j++){
      const x=a.x+dx*j/n,y=a.y+dy*j/n
      const p=m.grid==='hex'?axial(x,y):m.grid==='square'?{x:Math.round(x),y:Math.round(y)}:{x,y}
      if(!allowed(p))return null
    }
  }
  return d*m.scale
}
