@echo off
setlocal
set "NODE=node.exe"
if exist "%ProgramFiles%\nodejs\node.exe" set "NODE=%ProgramFiles%\nodejs\node.exe"
if exist "node_modules\ws\package.json" goto run
if exist "C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe" set "NODE=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
for /d %%P in ("%ProgramFiles%\WindowsApps\OpenAI.CodexPrimaryRuntime*") do if exist "%%~fP\dependencies\node\bin\node.exe" set "NODE=%%~fP\dependencies\node\bin\node.exe"
:run
if "%2"=="--wifi-rehearsal" (
  "%NODE%" node_modules\vite\bin\vite.js build apps/web
  if errorlevel 1 exit /b 1
)
set "DND_PORT=%1"
"%NODE%" apps\server\main.ts %2 --open
exit /b %errorlevel%
