// Match only the prepared spell descriptions, never a partial name.
const spells=new Map(Object.entries({
  "Fire Bolt: +5, 1d10 fire, 120 ft": {
    name:"FireBolt",slot:"action",attack:"1d20+5",damage:"1d10"
  },
  "Shield (reakcija, +5 AC do početka sljedećeg poteza)": {
    "name": "Shield",
    "slot": "reaction"
  },
  "Mage Armor (AC 15, 8 sati)": {
    "name": "MageArmor",
    "slot": "action"
  },
  "Bless: 3 mete +1d4 na napade i saves, koncentracija 1 min.": {
    "name": "Bless",
    "slot": "action"
  },
  "Healing Word: bonus akcija, 60 ft, 2d4+3 HP.": {
    "name": "HealingWord",
    "slot": "bonus",
    "formula": "2d4+3"
  },
  "Cure Wounds: dodir, 2d8+3 HP.": {
    "name": "CureWounds",
    "slot": "action",
    "formula": "2d8+3"
  }
}))
export const spellRule=text=>spells.get(text)
