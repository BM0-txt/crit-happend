// The documented pattern: a bare http.Server with ws, no framework.
import {createServer} from 'node:http'
import {WebSocketServer} from 'ws'
const server=createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify({ok:true,plain:true,node:process.version,url:req.url}))
})
const sockets=new WebSocketServer({server,maxPayload:1024})
sockets.on('connection',(ws,req)=>{
  ws.send(JSON.stringify({type:'hello',plain:true,url:req.url}))
  ws.on('message',data=>ws.send(JSON.stringify({type:'echo',text:data.toString().slice(0,200)})))
})
export default server
