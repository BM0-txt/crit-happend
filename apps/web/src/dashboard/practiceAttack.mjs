// Standalone sample encounter, independent of campaign rolls and character sheets.
export function practiceAttack({bonus,die,modifier},{ac,hp,tactic},roll=sides=>1+Math.floor(Math.random()*sides)){
  const rolls=[roll(20)]
  if(tactic==='Dodge'&&hp>0)rolls.push(roll(20))
  const face=Math.min(...rolls),total=face+bonus
  const critical=face===20
  const hit=critical||(face!==1&&total>=ac)
  const dice=hit?Array.from({length:critical?2:1},()=>roll(die)):[]
  const damage=hit?dice.reduce((sum,n)=>sum+n,modifier):0
  return {rolls,face,total,critical,hit,dice,damage,remaining:Math.max(0,hp-damage)}
}
