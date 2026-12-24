import {pathToFileURL} from 'node:url'

// The project folder, for reading campaigns and migrations. Bundled for hosting,
// this file no longer sits three folders below it, so the host names it instead.
export const root=process.env.DND_ROOT
  ?pathToFileURL(process.env.DND_ROOT.replace(/[\\/]*$/,'/'))
  :new URL('../../../',import.meta.url)
