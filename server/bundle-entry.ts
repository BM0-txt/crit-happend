// Entry for the bundle test: TypeScript, a .mjs module that imports TypeScript, and a package.
import {WebSocketServer} from 'ws'
import {seen} from './lib.ts'
import {describe} from './helper.mjs'
export {seen,describe}
export const check=()=>({bundled:true,ws:typeof WebSocketServer,seen:seen({url:'/x?key=secret',headers:{host:'h'}} as any).url})
