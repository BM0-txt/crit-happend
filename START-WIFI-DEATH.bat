@echo off
setlocal
cd /d "%~dp0"
echo Neon Saints - QA 09-F.105 - samo za privatni Wi-Fi
echo DOC 0 HP, prva provjera smrti 10. Ostavite prozor otvoren.
set "DND_QA_DEATH=1"
call scripts\start.bat 4176 --wifi-rehearsal
if errorlevel 1 pause
