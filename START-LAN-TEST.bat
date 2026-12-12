@echo off
cd /d "%~dp0"
call scripts\start.bat 4175 --lan-test
if errorlevel 1 pause
