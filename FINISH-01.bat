@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "PATH=%ProgramFiles%\nodejs;%ProgramFiles%\Git\cmd;%PATH%"
node scripts/finish-01.mjs
if errorlevel 1 (
 echo Provjere nisu dovrsene. Pogledaj poruku iznad.
 pause
 exit /b 1
)
pause
