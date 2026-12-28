import React from 'react'

const paths={
  "settings":"M10 2h4l.6 2.6 2.2 1.3 2.6-.7 2 3.5-2 1.9v2.8l2 1.9-2 3.5-2.6-.7-2.2 1.3L14 22h-4l-.6-2.6-2.2-1.3-2.6.7-2-3.5 2-1.9v-2.8l-2-1.9 2-3.5 2.6.7 2.2-1.3Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0",
  "script": "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  "map": "M3 5 9 2 15 5 21 2V19L15 22 9 19 3 22Z M9 2V19 M15 5V22",
  "combat": "M3 3 8 4 19 15 15 19 4 8Z M14 20 20 14 M17 17 22 22 M14 8 17 4 21 3 20 7 16 11 M8 14 3 20 M4 14 10 20",
  "group": "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M1 21v-2a7 5 0 0 1 14 0v2 M16 4a4 4 0 0 1 0 8 M17 15q5 0 5 6",
  "dice": "M12 2 22 8 20 18 12 22 4 18 2 8Z M12 2 6 16H18L12 2 M2 8 6 16 12 22 18 16 22 8 M2 8H22",
  "sound": "M2 10v4 M6 6v12 M10 3v18 M14 8v8 M18 5v14 M22 10v4",
  "party": "M2 9Q12 0 22 9 M5 13Q12 6 19 13 M8 17Q12 13 16 17 M12 20v1",
  "cast": "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a8 5 0 0 1 16 0v2Z",
  "journal": "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  "screen": "M2 4H22V17H2Z M12 17V21 M7 21H17",
  "approvals": "M3 6 5 8 9 4 M12 6H21 M3 16 5 18 9 14 M12 16H21",
  "polls": "M3 3V21H22 M8 16V11 M13 16V5 M18 16V8",
  "prep": "M3 6h3m4 0h11M3 12h11m4 0h3M3 18h4m4 0h10 M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  "sessions": "M3 5H21V21H3Z M7 3V7 M17 3V7 M3 10H21 M8 15H11 M14 15H16",
  "note": "M4 3H20V15L14 21H4Z M14 21V15H20 M8 8H16 M8 12H13",
  "npc": "M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M2 21V19Q2 14 9 14Q12 14 13 15 M18 12V20 M14 16H22",
  "reputation": "M12 2 21 6V12Q20 19 12 22 4 19 3 12V6Z",
  "flag": "M5 22V3Q9 1 13 4T21 4V14Q17 16 13 13T5 13"
}

export default function PanelIcon({id}){
  return <svg className="dmIcon" aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[id]}/>
  </svg>
}
