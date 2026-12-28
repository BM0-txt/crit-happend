import {createContext,useContext} from 'react'
import {createPortal} from 'react-dom'

// Reuse the data and controls owned by the mounted panels.
export const StatusBar=createContext(null)
export function StatusItem({children}){
  const host=useContext(StatusBar)
  return host?createPortal(children,host):null
}
