@echo off
setlocal
cd /d "%~dp0" || goto failed
set "DND_PORT=0"
echo Pripremam list lika...
node node_modules/vite/bin/vite.js build apps/web || goto failed
node apps/server/main.ts --local-rehearsal --sheet-preview --open || goto failed
exit /b 0
:failed
echo Pokretanje lista nije uspjelo. Provjeri poruku iznad.
pause
exit /b 1
