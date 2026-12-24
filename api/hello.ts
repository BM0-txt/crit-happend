// The plainest possible function: shows that functions run at all on this project.
import type {IncomingMessage,ServerResponse} from 'node:http'
export default function handler(req:IncomingMessage,res:ServerResponse){
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify({ok:true,node:process.version,region:process.env.VERCEL_REGION,url:String(req.url).replace(/([?&]key=)[^&]*/g,'$1…')}))
}
