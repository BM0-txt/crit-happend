@echo off
rem Sets NODE to the first Node.js 24 or newer found. Older installs on the PATH are skipped.
set "NODE="
call :try "node.exe"
call :try "%ProgramFiles%\nodejs\node.exe"
for /d %%P in ("%APPDATA%\nvm\v2*" "%APPDATA%\nvm\v3*") do call :try "%%~fP\node.exe"
for /d %%P in ("%ProgramFiles%\WindowsApps\OpenAI.CodexPrimaryRuntime*") do call :try "%%~fP\dependencies\node\bin\node.exe"
if defined NODE exit /b 0
echo Potreban je Node.js 24 ili noviji. Pokreni SETUP.bat.
exit /b 1
:try
if defined NODE exit /b 0
"%~1" -e "process.exit(Number(process.versions.node.split(String.fromCharCode(46))[0])>=24?0:1)" >nul 2>nul
if not errorlevel 1 set "NODE=%~1"
exit /b 0
