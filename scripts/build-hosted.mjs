// The hosted build: web client, database migrations, then the server in one file.
// Vercel runs it as the build command; it also runs locally to check the bundle.
import {spawnSync} from 'node:child_process'
import {build} from 'esbuild'

function step(name,args,extra={}){
  console.log('build-hosted: '+name)
  const run=spawnSync(process.execPath,args,{stdio:'inherit',env:{...process.env,...extra}})
  if(run.status!==0)process.exit(run.status??1)
}
// VITE_HOSTED tells the client there is no local prototype page to show.
step('web client',['node_modules/vite/bin/vite.js','build','apps/web'],{VITE_HOSTED:'1'})
step('database migrations',['scripts/migrate-remote.mjs'])
step('campaign files',['scripts/seed-blob.mjs'])
console.log('build-hosted: server bundle')
await build({
  entryPoints:['apps/server/hosted.ts'],bundle:true,platform:'node',format:'esm',target:'node24',outfile:'build/server.mjs',
  // sharp is native and playwright is not installed on the host, so both stay outside.
  external:['sharp','playwright'],
  // Bundled CommonJS packages still call require(), and the project root is the
  // working folder once the source tree is gone.
  banner:{js:"import {createRequire as __createRequire} from 'node:module';const require=__createRequire(import.meta.url);process.env.DND_ROOT??=process.cwd();"},
  logLevel:'warning'
})
console.log('build-hosted: done')
