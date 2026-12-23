export function inspectGame({sessions,story,group,approvals,maps,assets}){
  const checks=[]
  const add=(id,label,panel,status,detail)=>checks.push({id,label,panel,status,detail})
  const session=sessions.find(s=>['active','paused'].includes(s.status))||sessions.find(s=>s.status==='scheduled')
  add('session','Sesija','sessions',session?'ok':'warn',session?({active:'U tijeku',paused:'Pauzirana',scheduled:'Planirana'})[session.status]:'Dodaj sesiju prije početka igre.')
  const scenes=story.nodes.filter(n=>['scene','ending'].includes(n.kind))
  const current=scenes.find(n=>n.id===story.current)
  const blank=scenes.filter(n=>!n.def.text?.trim())
  add('script','Tekst aktivne scene','script',current?.def.text?.trim()?'ok':'warn',
    !current?'Aktivna scena nije pronađena.':!current.def.text?.trim()?'Dodaj tekst za čitanje ili pripremi improvizaciju.':'Tekst je unesen.')
  const dangling=story.nodes.filter(n=>[n.def.from,n.def.to].some(id=>id&&!scenes.some(s=>s.id===id)))
  const links=story.nodes.filter(n=>n.def.to&&(!n.def.from||n.def.from===story.current)&&n.def.to!==story.current)
  const other=blank.filter(n=>n!==current)
  const gaps=[]
  if(dangling.length)gaps.push('Nepostojeće polazište ili odredište · '+dangling.map(n=>n.def.title).join(', '))
  if(other.length)gaps.push('Bez teksta · '+other.map(n=>n.def.title).join(', '))
  if(current?.kind==='scene'&&!links.length)gaps.push('Nema definiranog prijelaza iz aktivne scene. Provjeri ručni nastavak.')
  add('routes','Ostale scene i prijelazi','script',dangling.length?'warn':gaps.length?'info':'ok',gaps.join(' · ')||'Nema pronađenih praznina u tekstu i vezama.')
  const players=group.players.filter(p=>p.sheet.life!=='archived')
  const assigned=players.filter(p=>p.owner)
  add('owners','Dodjela likova','group',assigned.length?'ok':'warn',assigned.length?'Dodijeljeno · '+assigned.length+' od '+players.length:'Nijedan igrač nema dodijeljenog lika.')
  const missing=players.flatMap(p=>{
    const fields=['hp','maxHp','ac'].filter(k=>p.sheet[k]==null).map(k=>({hp:'HP',maxHp:'maks. HP',ac:'AC'})[k])
    return fields.length?[{owner:p.owner,text:(p.sheet.nickname||p.sheet.name||p.id)+' ('+fields.join(', ')+')'}]:[]
  })
  add('stats','Početne statistike','group',!players.length||missing.some(p=>p.owner)?'warn':missing.length?'info':'ok',
    !players.length?'Nema raspoloživih likova.':missing.length?'Nedostaje · '+missing.map(p=>p.text).join(', '):'HP, maksimalni HP i AC uneseni su za sve likove.')
  const pending=['joins','sheets','offers','items','moves'].reduce((sum,k)=>sum+approvals[k].length,0)
  add('pending','Zahtjevi','approvals',pending?'warn':'ok',pending?'Čeka odluku · '+pending:'Nema otvorenih zahtjeva.')
  const sounds=assets.filter(a=>a.mime?.startsWith('audio/')).length
  add('media','Neobavezni materijali',null,maps.length&&sounds?'ok':'info','Mape · '+maps.length+' / Materijali · '+assets.length+' / Zvukovi · '+sounds)
  return checks
}
