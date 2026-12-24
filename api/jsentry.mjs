// A plain JavaScript function that loads server code three ways, none of them through
// Vercel's TypeScript step: raw .ts shipped with includeFiles and run by Node itself,
// the .mjs helper that imports .ts, and a bundle that the build command produced.
import {readdirSync} from 'node:fs'
import {join} from 'node:path'
const list=folder=>{try{return readdirSync(join(process.cwd(),folder))}catch(error){return String(error?.code??error)}}
// Built at run time so the file tracer cannot see it: only includeFiles decides what ships.
const at=path=>new URL(path,import.meta.url).href
async function attempt(path){
  try{const module=await import(at(path));return {ok:true,exports:Object.keys(module),sample:module.seen?module.seen({url:'/x?key=secret',headers:{host:'h'}}):module.check?.()}}
  catch(error){return {ok:false,error:(String(error?.code??'')+' '+String(error?.message??error)).slice(0,300)}}
}
export default async function handler(req,res){
  const result={node:process.version,dirname:import.meta.dirname,cwd:process.cwd(),
    files:{root:list('.'),server:list('server'),build:list('build'),api:list('api')},
    rawTs:await attempt('../server/lib.ts'),mjsImportingTs:await attempt('../server/helper.mjs'),bundle:await attempt('../build/bundle.mjs')}
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify(result))
}
