import {AsyncLocalStorage} from 'node:async_hooks'
import type {Client,InValue,ResultSet,Transaction} from '@libsql/client'
import {tracked,type Db,type Row} from './db.ts'

// The hosted database: libSQL over the network (Turso), or a libSQL file in tests.
// Results are shaped like node:sqlite's, so the rest of the server cannot tell.
export function remoteDb(client:Client):Db{
  const scope=new AsyncLocalStorage<{tx:Transaction,open:boolean}>()
  const inside=()=>{
    const store=scope.getStore()
    return store?.open?store.tx:null
  }
  const value=(v:unknown)=>v instanceof ArrayBuffer?new Uint8Array(v):v
  function rows(result:ResultSet){
    return result.rows.map(row=>{
      const out:Record<string,unknown>={}
      result.columns.forEach((name,i)=>{out[name]=value(row[i])})
      return out as Row
    })
  }
  // One write at a time for this server instance. A second write transaction on
  // another connection would be refused or would wait on the database's own lock.
  let last:Promise<unknown>=Promise.resolve()
  function queued<T>(work:()=>Promise<T>):Promise<T>{
    const result=last.then(work,work)
    last=result.catch(()=>{})
    return result
  }
  const writes=/^\s*(INSERT|UPDATE|DELETE|REPLACE|CREATE|DROP|ALTER|PRAGMA\s+\w+\s*=)/i
  function execute(sql:string,args:unknown[]){
    const tx=inside(),statement={sql,args:args as InValue[]}
    if(tx)return tx.execute(statement)
    return writes.test(sql)?queued(()=>client.execute(statement)):client.execute(statement)
  }
  return {
    prepare(sql){
      return {
        get:(...args)=>tracked(execute(sql,args).then(result=>rows(result)[0])),
        all:(...args)=>tracked(execute(sql,args).then(rows)),
        run:(...args)=>tracked(execute(sql,args).then(result=>({changes:result.rowsAffected,lastInsertRowid:result.lastInsertRowid??0})))
      }
    },
    exec(sql){
      const tx=inside()
      return tracked(tx?tx.executeMultiple(sql):queued(()=>client.executeMultiple(sql)))
    },
    async tx(fn){
      if(inside())return fn()
      return queued(async()=>{
        const tx=await client.transaction('write')
        const store={tx,open:true}
        try{
          const result=await scope.run(store,fn)
          store.open=false
          await tx.commit()
          return result
        }catch(error){
          store.open=false
          if(!tx.closed)await tx.rollback().catch(()=>{})
          throw error
        }finally{
          tx.close()
        }
      })
    }
  }
}
