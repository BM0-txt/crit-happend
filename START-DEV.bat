@echo off
cd /d "%~dp0"
call scripts\start.bat 4174 --dev
if errorlevel 1 pause
