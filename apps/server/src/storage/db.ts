import {AsyncLocalStorage} from 'node:async_hooks'
import type {DatabaseSync,SQLInputValue,SQLOutputValue} from 'node:sqlite'

export type Row=Record<string,SQLOutputValue>
export type Result={changes:number|bigint,lastInsertRowid:number|bigint}
export interface Statement{
  get(...args:SQLInputValue[]):Promise<Row|undefined>
  all(...args:SQLInputValue[]):Promise<Row[]>
  run(...args:SQLInputValue[]):Promise<Result>
}
// One interface for the local SQLite file and the hosted database. Every call
// returns a promise. Calls made inside tx() join that transaction on their own,
// so helpers do not need a transaction handle passed to them.
export interface Db{
  prepare(sql:string):Statement
  exec(sql:string):Promise<void>
  tx<T>(fn:()=>T|Promise<T>):Promise<T>
}

// Under node --test a call whose promise nobody awaits fails the run. A dropped
// promise would otherwise read as a truthy row and pass silently.
const strict=!!process.env.NODE_TEST_CONTEXT||process.env.DND_DB_STRICT==='1'
export function tracked<T>(promise:Promise<T>):Promise<T>{
  if(!strict)return promise
  let used=false
  const lost=Error('Database call was not awaited')
  setImmediate(()=>{if(!used)throw lost})
  promise.catch(()=>{})
  return {
    then:(done:any,failed:any)=>{used=true;return promise.then(done,failed)},
    catch:(failed:any)=>{used=true;return promise.catch(failed)},
    finally:(after:any)=>{used=true;return promise.finally(after)},
    [Symbol.toStringTag]:'Promise'
  } as Promise<T>
}

const wrappers=new WeakMap<object,Db>()
export function asDb(db:Db|DatabaseSync):Db{
  if('tx' in db)return db
  let wrapper=wrappers.get(db)
  if(!wrapper)wrappers.set(db,wrapper=local(db))
  return wrapper
}
export function atomic<T>(db:Db|DatabaseSync,fn:()=>T|Promise<T>){
  return asDb(db).tx(fn)
}

function local(raw:DatabaseSync):Db{
  const scope=new AsyncLocalStorage<object>()
  let owner:object|null=null
  let waiting:(()=>void)[]=[]
  const mine=()=>owner!==null&&scope.getStore()===owner
  const released=()=>new Promise<void>(resolve=>waiting.push(resolve))
  // A statement outside the open transaction waits for it to finish. Otherwise
  // it would run inside someone else's transaction on the shared connection.
  function call<T>(fn:()=>T):Promise<T>{
    if(owner===null||mine())return tracked(new Promise<T>(resolve=>resolve(fn())))
    return tracked((async()=>{
      while(owner!==null)await released()
      return fn()
    })())
  }
  return {
    prepare(sql){
      return {
        get:(...args)=>call(()=>raw.prepare(sql).get(...args) as Row|undefined),
        all:(...args)=>call(()=>raw.prepare(sql).all(...args) as Row[]),
        run:(...args)=>call(()=>raw.prepare(sql).run(...args))
      }
    },
    exec:sql=>call(()=>raw.exec(sql)),
    async tx(fn){
      if(mine())return fn()
      while(owner!==null)await released()
      const me={}
      owner=me
      try{
        raw.exec('BEGIN IMMEDIATE')
        const result=await scope.run(me,fn)
        raw.exec('COMMIT')
        return result
      }catch(error){
        if(raw.isTransaction)raw.exec('ROLLBACK')
        throw error
      }finally{
        owner=null
        const next=waiting
        waiting=[]
        for(const wake of next)wake()
      }
    }
  }
}
