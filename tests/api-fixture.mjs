import assert from 'node:assert/strict'
import Fastify from 'fastify'
import {randomBytes} from 'node:crypto'
import {openDatabase} from '../apps/server/src/storage/database.ts'
import {registerAccounts} from '../apps/server/src/auth/accounts.ts'

export function fixture(t,assetDir){
  const db=openDatabase('',true),app=Fastify()
  const key=randomBytes(32).toString('hex')
  registerAccounts(app,db,key,assetDir)
  t.after(async()=>{await app.close();db.close()})
  async function call(method,url,who,payload,status=200){
    const headers={host:'127.0.0.1:4174'}
    if(who)headers.authorization='Bearer '+who.token
    const response=await app.inject({method,url:'/api'+url,headers,payload})
    assert.equal(response.statusCode,status,method+' '+url+' '+response.statusCode)
    return response.json()
  }
  return {db,call,key,app}
}
