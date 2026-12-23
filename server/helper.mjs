// A plain .mjs module importing a .ts module, as journal and maps routes do.
import {seen} from './lib.ts'
export const describe=req=>({...seen(req),dirname:import.meta.dirname,cwd:process.cwd()})
