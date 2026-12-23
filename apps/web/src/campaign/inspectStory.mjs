const location=n=>n&&['scene','ending'].includes(n.kind)

function conflict(rules){
  const equal=rules.filter(r=>r.op==='eq')
  if(rules.some(r=>r.op==='missing'))return rules.some(r=>r.op!=='missing')
  const min=Math.max(-Infinity,...rules.filter(r=>r.op==='gte').map(r=>r.value))
  const max=Math.min(Infinity,...rules.filter(r=>r.op==='lte').map(r=>r.value))
  if(min>max||equal.some(r=>r.value!==equal[0].value))return true
  if(!equal.length||min===-Infinity&&max===Infinity)return false
  const x=equal[0].value
  return typeof x!=='number'||x<min||x>max
}

function walk(graph,seeds){
  const visited=new Set(seeds)
  for(const id of visited)for(const next of graph.get(id)||[])visited.add(next)
  return visited
}

export function inspectStory(story,cast=[]){
  const all=new Map(story.nodes.map(n=>[n.id,n]))
  const scenes=story.nodes.filter(location)
  const actors=new Set(cast.map(c=>c.id))
  const issues=[]
  const warn=(n,code,text)=>issues.push({id:n?.id,title:n?.def.title||'Kampanja',code,text})
  const graph=()=>new Map(scenes.map(n=>[n.id,new Set()]))
  const forward=graph(),back=graph()
  const impossible=new Set()
  for(const n of story.nodes){
    const d=n.def
    for(const field of ['from','to','parent']){
      if(d[field]&&!forward.has(d[field]))warn(n,'link','Nedostaje scena · '+d[field])
    }
    if(d.speaker&&!actors.has(d.speaker))warn(n,'speaker','Nedostaje govornik · '+d.speaker)
    const groups=new Map()
    for(const r of d.when||[]){
      if(!groups.has(r.key))groups.set(r.key,[])
      groups.get(r.key).push(r)
      const [type,...parts]=r.key.split('.'),id=parts.join('.')
      if(type==='decision'&&(!all.has(id)||location(all.get(id)))||
         type==='visited'&&!forward.has(id)||type==='npc'&&!actors.has(id)||
         r.key==='scene'&&r.op==='eq'&&!forward.has(r.value))
        warn(n,'reference','Provjeri referencu · '+(r.key==='scene'?r.value:r.key))
    }
    for(const [key,rules] of groups){
      if(conflict(rules)||rules.some(r=>
        key.startsWith('decision.')&&(r.op!=='eq'||typeof r.value!=='boolean'||key==='decision.'+n.id&&r.value)||
        key==='scene'&&(r.op!=='eq'||!forward.has(r.value)||d.from&&d.from!==r.value)||
        key.startsWith('visited.')&&(r.op==='missing'||r.op==='eq'&&typeof r.value!=='number'||r.op!=='gte'&&r.value<0))){
        impossible.add(n.id)
        warn(n,'condition','Neostvariv uvjet · '+key)
      }
    }
  }
  for(const n of story.nodes){
    const {from,to}=n.def
    if(location(n)||!forward.has(to)||impossible.has(n.id)||impossible.has(to))continue
    const target=all.get(to).def
    // Destination rules are evaluated before leaving the source scene.
    const sources=[from,target.from,...[n.def,target].map(d=>d.when?.find(r=>r.key==='scene')?.value)].filter(Boolean)
    if(new Set(sources).size>1){warn(n,'source','Polazište nije dopušteno za odredište · '+target.title);continue}
    for(const id of sources.length?[sources[0]]:forward.keys()){
      if(!forward.has(id)||id===to)continue
      forward.get(id).add(to)
      back.get(to).add(id)
    }
  }
  const start=forward.has('start')?'start':story.current
  const reachable=walk(forward,[start])
  const ends=scenes.filter(n=>n.kind==='ending').map(n=>n.id)
  const finish=walk(back,ends)
  if(!ends.length)warn(null,'ending','Nema označenog završetka.')
  for(const n of scenes){
    if(n.def.surprise)continue
    if(!reachable.has(n.id))warn(n,'unreachable','Nema puta od početka preko definiranih radnji.')
    if(n.kind==='ending')continue
    if(!forward.get(n.id).size)warn(n,'dead','Nema prijelaza u drugu scenu.')
    else if(ends.length&&!finish.has(n.id))warn(n,'trapped','Iz ove grane nema puta do završetka.')
  }
  return issues
}
