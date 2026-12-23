// A full lap includes the current combatant when nobody else is alive.
export function nextIndex(units,current,life=u=>u.life){
  for(let step=1;step<=units.length;step++){
    const index=(current+step)%units.length
    if(life(units[index])!=='dead')return index
  }
  return -1
}
