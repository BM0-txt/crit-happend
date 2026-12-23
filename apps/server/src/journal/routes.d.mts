import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { DatabaseSync } from 'node:sqlite'
export function journalRoutes(api:FastifyInstance,db:DatabaseSync,ctx:{
 member:(req:FastifyRequest,dm?:boolean)=>{id:string,game:string,role:string}
 atomic:<T>(db:DatabaseSync,fn:()=>T)=>T
 body:(req:FastifyRequest)=>Record<string,unknown>
 load:ReturnType<typeof import('../story/routes.ts').storyRoutes>['load']
 settleQuest:ReturnType<typeof import('../story/routes.ts').storyRoutes>['settleQuest']
 assetDir?:string
 readable:ReturnType<typeof import('../assets/routes.ts').assetRoutes>|undefined
 fail:(statusCode:number)=>never
}):void
