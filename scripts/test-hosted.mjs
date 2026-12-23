// Runs the Node tests with the server on the hosted database driver (a libSQL file, no network).
import {spawnSync} from 'node:child_process'
const run=spawnSync(process.execPath,['--test','tests/*.test.mjs'],{stdio:'inherit',env:{...process.env,DND_TEST_DRIVER:'libsql'}})
process.exit(run.status??1)
