// Applies the migrations to the hosted database. Runs in the build, before the new code serves requests.
import {createClient} from '@libsql/client'
import {migrateRemote} from '../apps/server/src/storage/remote-schema.ts'

const url=process.env.TURSO_DATABASE_URL
if(!url){
  console.log('migrate-remote: TURSO_DATABASE_URL is not set, nothing to do')
  process.exit(0)
}
const client=createClient({url,authToken:process.env.TURSO_AUTH_TOKEN})
try{
  const version=await migrateRemote(client,line=>console.log('migrate-remote: '+line))
  console.log('migrate-remote: schema version '+version)
}finally{client.close()}
