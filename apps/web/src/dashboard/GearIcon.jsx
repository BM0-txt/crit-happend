import React from 'react'
import {searchKey} from './inventorySearch.js'

// Use only the visible name, never hidden item properties.
const shapes=[
  [/^glava$/, 'M4 20V15a12 12 0 0124 0v5H4z M7 20v7h5v-7m8 0v7h5v-7M16 4v9'],
  [/^obuca$/, 'M7 4h11v12l9 5v6H5v-8l2-4z M6 23h21'],
  [/^prsten$/, 'M11 9l-3-5h16l-3 5 M16 9a10 10 0 100 20 10 10 0 100-20'],
  [/^amulet$/, 'M4 3l12 15L28 3M16 17l6 6-6 6-6-6z'],
  [/^oruzje$/, 'M7 25L24 5l4-1-1 6L10 26M5 18l10 10'],

  [/oklop|jakna/, 'M11 5l5 5 5-5 7 4 2 9-6 2-1-5v13H9V15l-1 5-6-2 2-9z M12 14l4 3 4-3m-8 6 4 3 4-3'],
  [/stit/, 'M16 3 28 8v7q0 8-12 14Q4 23 4 15V8z M16 8v15 M10 14h12'],
  [/buzdovan/, 'M5 25 17 13l3 3L8 28z M12 10l5-1 1-5 4 3 5-2-1 5 3 4-5 1-1 5-5-4z'],
  [/samostrel|dalekometno/, 'M16 3v26 M13 7l3-4 3 4 M3 17Q16 3 29 17L16 25z M12 27h8'],
  [/ruksak/, 'M12 8V4h8v4 M6 13q0-5 5-5h10q5 0 5 5v15H6z M6 21h20 M16 11v7 M12.5 14.5h7 M10 24h4'],
  [/knjiga/, 'M3 7q7-3 13 2 6-5 13-2v18q-7-3-13 2-6-5-13-2z M16 9v18 M7 12l5 1m-5 4 5 1m8-5 5-1m-5 6 5-1'],
  [/rukavica/, 'M10 28v-4L4 14l3-2 4 5V6h4v8-11h4v11-9h4v10-6h4v11l-4 5v3z M11 24h12'],
  [/bodez|mac/, 'M10 18 22 6l7-3-3 8-12 11z M7 15l10 10 M12 20l-8 8 M3 25l4 4'],
  [/komunikator|radio/, 'M8 9h16v20H8z M11 9V2 M18 6h4v3 M12 13h8v5h-8z M12 22h8m-8 3h8'],
  [/slusalice/, 'M4 20v-4a12 12 0 0 1 24 0v4 M4 17h6v10H4z M22 17h6v10h-6z'],
  [/gitara/, 'M14 13l10-10 4 4-10 10q5 5-2 6-3 10-11 3-6-7 3-10 1-7 6-3z M10 22l13-13'],
  [/kaseta/, 'M3 6h26v20H3z M8 26l2-6h12l2 6 M8 11h16v5H8z M13 11v5m6-5v5'],
  [/sjekira/, 'M5 27 25 4 M13 6q10 3 13 14l4-9Q22 4 13 6z']
]
export function GearIcon({name}){
  const key=searchKey(name)
  const shape=shapes.find(([pattern])=>pattern.test(key))?.[1]??'M16 3 29 10v13l-13 7-13-7V10z M3 10l13 7 13-7 M16 17v13'
  return <svg className="gearIcon" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={shape}/></svg>
}
