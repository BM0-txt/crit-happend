@echo off
cd /d "%~dp0"
echo Samo za privatni Wi-Fi. HTTP promet nije sifriran. Ne dijeli linkove izvan grupe.
call scripts\start.bat 4175 --wifi-rehearsal
if errorlevel 1 pause
