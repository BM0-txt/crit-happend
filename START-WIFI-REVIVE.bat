@echo off
setlocal
cd /d "%~dp0"
echo Neon Saints - QA 09-F.117 - samo za privatni Wi-Fi
echo DOC je mrtav, HEX je na potezu. Ostavite prozor otvoren.
set "DND_QA_DEATH=dead"
call scripts\start.bat 4178 --wifi-rehearsal
if errorlevel 1 pause
