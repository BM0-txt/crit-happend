@echo off
setlocal
cd /d "%~dp0" || exit /b 1
node -e "fetch('http://127.0.0.1:4174/?dm').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 goto ready
set "DND_PORT=4174"
start "Neon Saints DM" node apps\server\main.ts --dev
node -e "let n=0;async function check(){try{if((await fetch('http://127.0.0.1:4174/?dm')).ok)return}catch{}if(++n>40)process.exit(1);setTimeout(check,250)}check()"
if errorlevel 1 (
 echo Server nije dostupan.
 pause
 exit /b 1
)
:ready
start "" "http://127.0.0.1:4174/?dm#dashboard"
