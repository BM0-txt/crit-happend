@echo off
setlocal
cd /d "%~dp0"
where npm.cmd >nul 2>nul
if errorlevel 1 (
 winget install --id OpenJS.NodeJS.LTS -e --source winget
 if errorlevel 1 goto failed
)
set "PATH=%ProgramFiles%\nodejs;%PATH%"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" || goto failed
if not exist .git (
 where git.exe >nul 2>nul || winget install --id Git.Git -e --source winget
)
set "PATH=%ProgramFiles%\Git\cmd;%PATH%"
if not exist .git git init
call npm.cmd install || goto failed
call npm.cmd run build || goto failed
call npm.cmd test || goto failed
call npm.cmd run unit || goto failed
echo OK
pause
exit /b 0
:failed
echo Instalacija nije dovrsena. Provjerite poruku iznad.
pause
exit /b 1
