@echo off
cd /d "%~dp0"
call scripts\start.bat 4173
if errorlevel 1 pause
