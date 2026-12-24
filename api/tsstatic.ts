// A TypeScript function that imports another TypeScript module with a .ts specifier,
// the way almost every server module in the real project does.
import type {IncomingMessage,ServerResponse} from 'node:http'
import {readdirSync} from 'node:fs'
import {join} from 'node:path'
import {seen} from '../server/lib.ts'
const list=(folder:string)=>{try{return readdirSync(join(process.cwd(),folder))}catch(error:any){return String(error?.code??error)}}
export default function handler(req:IncomingMessage,res:ServerResponse){
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify({ok:true,tsImportsTs:true,seen:seen(req),files:{root:list('.'),server:list('server'),api:list('api')},dirname:import.meta.dirname}))
}
