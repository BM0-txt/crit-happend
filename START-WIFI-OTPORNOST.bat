@echo off
setlocal
cd /d "%~dp0"
echo Neon Saints - QA 09-F.97 - samo za privatni Wi-Fi
echo Ostavite ovaj prozor otvoren. Na mobitelima otvorite DOC i HEX adrese ispod.
set "DND_QA_RESISTANCE=1"
call scripts\start.bat 4175 --wifi-rehearsal
if errorlevel 1 pause
