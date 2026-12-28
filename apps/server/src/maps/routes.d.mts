import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { DatabaseSync } from 'node:sqlite'
import type { Db } from '../storage/db.ts'
import type { Files } from '../assets/store.ts'
import type { combatRoutes } from '../combat/routes.ts'
type Wait<T>=T|Promise<T>
export function mapRoutes(api:FastifyInstance,db:Db|DatabaseSync,ctx:{
 member:(req:FastifyRequest,dm?:boolean)=>Wait<{id:string,game:string,role:string}>
 atomic:<T>(db:Db,fn:()=>T|Promise<T>)=>Promise<T>
 body:(req:FastifyRequest)=>Record<string,unknown>
 combatContext:ReturnType<typeof combatRoutes>
 fireMap:(game:string,id:string,event:string,action:string,override:boolean)=>Wait<void>
 files?:Files
 publishedMap?:(req:FastifyRequest,game:string,id:string)=>Wait<unknown>
}):(req:FastifyRequest,map:string)=>Promise<{asset:string|null}>
