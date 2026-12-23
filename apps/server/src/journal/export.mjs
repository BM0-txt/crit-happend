import {lstatSync,readFileSync} from 'node:fs'
import {filePath} from '../assets/media.ts'

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const markdown=s=>escape(s).replace(/([\\`*_{}[\]()#+.!|~-])/g,'\\$1')
let printing=false
async function pdf(html,fail){
 if(printing)fail(429)
 printing=true
 let browser
 try{
   const {chromium}=await import('playwright')
   for(const channel of ['chrome',undefined,'msedge']){
     try{browser=await chromium.launch({channel,headless:true,timeout:12000});break}catch{}
   }
   if(!browser)fail(503)
   const page=await browser.newPage({offline:true,javaScriptEnabled:false})
   await page.setContent(html)
   return await page.pdf({format:'A4',printBackground:true,margin:{top:'16mm',bottom:'16mm',left:'16mm',right:'16mm'}})
 }finally{
   printing=false
   await browser?.close()
 }
}
export async function renderExport(rows,m,b,{choice,readable,assetDir,fail}){
 const format=choice(b.format??'json',['json','html','md','txt','pdf'])
 const pictures={},counts=new Map()
 let bytes=0
 // readable() reads the database, so the rows are walked in a loop that can await it.
 const entries=[]
 for(const {images=[],...r} of rows){
   counts.set(r.category,(counts.get(r.category)??0)+1)
   if(b.images!==true){entries.push(r);continue}
   const ids=[]
   for(const id of images){
     if(!Object.hasOwn(pictures,id)){
       const info=await readable?.(m.game,id,m.id,m.role==='dm')
       if(!info||info.kind!=='image'||!['image/png','image/jpeg','image/webp','image/gif'].includes(info.mime))continue
       const path=filePath(assetDir,String(info.hash)),stat=lstatSync(path,{throwIfNoEntry:false})
       if(!stat?.isFile()||stat.size!==info.bytes)fail(410)
       bytes+=stat.size
       if(bytes>16*1024*1024)fail(413)
       pictures[id]='data:'+info.mime+';base64,'+readFileSync(path).toString('base64')
     }
     ids.push(id)
   }
   entries.push({...r,images:ids})
 }
 const stats=b.stats===true?{total:rows.length,categories:Object.fromEntries(counts)}:undefined
 const summary=stats?'Ukupno '+stats.total+' · '+[...counts].map(([k,v])=>k+' ('+v+')').join(' · '):''
 const heading=r=>[r.created,r.minute!=null?'min '+r.minute:null,r.category,r.session_id].filter(Boolean).join(' · ')
 const detail=r=>[r.text,...(r.consequences??[]).map(x=>'→ '+x)].join('\n')
 const result=(mime,data)=>({mime,data:Buffer.from(data),ext:format})
 if(format==='json')return result('application/json',JSON.stringify({entries,stats,pictures},null,2))
 if(format==='txt'||format==='md'){
   const md=format==='md',clean=md?markdown:String
   const blocks=entries.map(r=>[(md?'## ':'')+clean(heading(r)),clean(detail(r)),
     ...(r.images??[]).map(id=>md?'![Slika]('+pictures[id]+')':'[Slika '+id+']')].join('\n\n'))
   return result(md?'text/markdown; charset=utf-8':'text/plain; charset=utf-8',
     [(md?'# ':'')+'Kronika',clean(summary),...blocks].join('\n\n'))
 }
 const html=`<!doctype html><html lang="hr"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
 <title>Kronika</title><style>body{font:11pt/1.5 Arial;color:#17233b;max-width:48rem;margin:auto;padding:1em;overflow-wrap:anywhere}
 h1{font:32pt Georgia}h2{font-size:10pt;color:#14635a;border-top:1px solid #bbcaca;padding-top:1em;break-after:avoid}
 p{white-space:pre-wrap}img{max-width:100%;max-height:14cm}</style><h1>Kronika</h1><p>${escape(summary)}</p>
 ${entries.map(r=>'<h2>'+escape(heading(r))+'</h2><p>'+escape(detail(r))+'</p>'+
   (r.images??[]).map(id=>'<img alt="Slika" src="'+pictures[id]+'">').join('')).join('')}</html>`
 return format==='pdf'?result('application/pdf',await pdf(html,fail)):result('text/html; charset=utf-8',html)
}
