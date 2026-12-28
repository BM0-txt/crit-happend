import {measure} from '../../../server/src/maps/geometry.mjs'

const fallback={width:20,height:12,unit:'ft',scale:5,grid:'square',objects:{}}
export function practiceRange(map,source,target,reach){
  const m=map?.editor||fallback
  const {width,height,grid,unit,scale}=m
  const cell=n=>grid==='free'?n:Math.floor(n)
  const point=([x,y])=>({x:cell(x*width/100),y:cell(y*height/100)})
  const a=point(source),b=point(target)
  const distance=measure(m,[a,b])
  const limit=Math.round(reach*scale*1e6)/1e6
  const result={width,height,unit,limit,distance,inside:distance<=limit,scale,estimated:!map?.editor}
  if(grid==='free')return {...result,circle:{cx:a.x,cy:a.y,r:reach}}
  const left=[],right=[]
  for(let dy=-reach;dy<=reach;dy++){
    const y=a.y+dy
    const x0=a.x-reach+(grid==='hex'?Math.max(0,-dy):0)
    const x1=a.x+reach+1-(grid==='hex'?Math.max(0,dy):0)
    left.push([x0,y],[x0,y+1])
    right.push([x1,y],[x1,y+1])
  }
  return {...result,area:left.concat(right.reverse()).join(' ')}
}

export function provokes(map,from,to,enemy,actor,opponent){
  return actor.tactic!=='Disengage'&&opponent.hp>0&&opponent.reaction&&
    practiceRange(map,enemy,from,1).inside&&!practiceRange(map,enemy,to,1).inside
}
