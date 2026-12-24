// Vercel serves this file as the function behind /api and /game-sync. The server
// itself is bundled into build/server.mjs by scripts/build-hosted.mjs, because the
// platform's own TypeScript step does not resolve this project's .ts import paths.
export {default} from '../build/server.mjs'
