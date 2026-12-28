@echo off
setlocal
call "%~dp0find-node.bat"
if errorlevel 1 exit /b 1
if "%2"=="--wifi-rehearsal" (
  "%NODE%" node_modules\vite\bin\vite.js build apps/web
  if errorlevel 1 exit /b 1
)
set "DND_PORT=%1"
"%NODE%" apps\server\main.ts %2 --open
exit /b %errorlevel%
