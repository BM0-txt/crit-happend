@echo off
setlocal
cd /d "%~dp0"
echo Neon Saints - QA 09-F.108 - samo za privatni Wi-Fi
echo DOC 1 HP, probni rezultati 10 i 20. Ostavite prozor otvoren.
set "DND_QA_DEATH=recovery"
call scripts\start.bat 4177 --wifi-rehearsal
if errorlevel 1 pause
