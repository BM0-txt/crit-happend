import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { DatabaseSync } from 'node:sqlite'
import type { combatRoutes } from '../combat/routes.ts'
export function mapRoutes(api:FastifyInstance,db:DatabaseSync,ctx:{
 member:(req:FastifyRequest,dm?:boolean)=>{id:string,game:string,role:string}
 atomic:<T>(db:DatabaseSync,fn:()=>T)=>T
 body:(req:FastifyRequest)=>Record<string,unknown>
 combatContext:ReturnType<typeof combatRoutes>
 fireMap:(game:string,id:string,event:string,action:string,override:boolean)=>void
}):(req:FastifyRequest,map:string)=>{asset:string|null}
