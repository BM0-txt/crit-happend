export const isSaint=id=>['DOC','HEX','RIOT','REX-09'].includes(id)
export function docSave(proficiencies,stat,base){
  // The Neon Saints sheet lists absolute saves on a dedicated line.
  for(const line of proficiencies||[]){
    if(!/^(?:(?:STR|DEX|CON|INT|WIS|CHA) [+-]\d{1,3})(?:, (?:STR|DEX|CON|INT|WIS|CHA) [+-]\d{1,3})*$/.test(line))continue
    const entry=line.split(', ').find(pair=>pair.startsWith(stat.toUpperCase()+' '))
    if(entry)return Number(entry.split(' ')[1])
  }
  return base
}
