import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { Db } from '../storage/db.ts'
import type { Files } from '../assets/store.ts'
export function journalRoutes(api:FastifyInstance,db:Db,ctx:{
 member:(req:FastifyRequest,dm?:boolean)=>Promise<{id:string,game:string,role:string}>
 atomic:<T>(db:Db,fn:()=>T|Promise<T>)=>Promise<T>
 body:(req:FastifyRequest)=>Record<string,unknown>
 load:ReturnType<typeof import('../story/routes.ts').storyRoutes>['load']
 settleQuest:ReturnType<typeof import('../story/routes.ts').storyRoutes>['settleQuest']
 files?:Files
 readable:ReturnType<typeof import('../assets/routes.ts').assetRoutes>|undefined
 fail:(statusCode:number)=>never
}):void
