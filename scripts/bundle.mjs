// Bundles server code into one file during the build, as the real project may have to.
import {build} from 'esbuild'
await build({entryPoints:['server/bundle-entry.ts'],bundle:true,platform:'node',format:'esm',target:'node24',outfile:'build/bundle.mjs',
  banner:{js:"import {createRequire as __createRequire} from 'node:module';const require=__createRequire(import.meta.url);"}})
console.log('bundle written')
