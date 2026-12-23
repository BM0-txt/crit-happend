import type {IncomingMessage} from 'node:http'
// Typed helper imported with a .ts extension, as the real server does.
export type Seen={url:string|undefined,headers:Record<string,string>}
export function seen(req:IncomingMessage):Seen{
  const keep=['host','origin','upgrade','x-forwarded-host','x-forwarded-proto','x-matched-path','x-vercel-id',
    'x-vercel-deployment-url','x-vercel-forwarded-for','x-invoke-path','x-original-url','x-vercel-original-url']
  const headers:Record<string,string>={}
  for(const key of keep)if(req.headers[key]!==undefined)headers[key]=String(req.headers[key])
  return {url:req.url,headers}
}
