@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "DND_QA_DEATH="
set "DND_QA_RESISTANCE="
set "port=4175"
echo Neon Saints - lokalna Wi-Fi proba
echo Samo za privatni Wi-Fi. HTTP promet nije sifriran. Ne dijeli linkove izvan grupe.
echo.
echo  1  Standardna proba
echo  2  Otpornost na stetu
echo  3  Provjere smrti - DOC ima 0 HP
echo  4  Oporavak - DOC ima 1 HP
echo  5  Ozivljavanje - DOC je mrtav, HEX je na potezu
echo  0  Izlaz
echo.
choice /c 123450 /n /m "Odaberi scenarij [1-5, 0]: "
if errorlevel 6 exit /b 0
if errorlevel 5 goto revive
if errorlevel 4 goto recovery
if errorlevel 3 goto death
if errorlevel 2 set "DND_QA_RESISTANCE=1"
if errorlevel 1 goto run
exit /b 0
:death
set "DND_QA_DEATH=1"
set "port=4176"
goto run
:recovery
set "DND_QA_DEATH=recovery"
set "port=4177"
goto run
:revive
set "DND_QA_DEATH=dead"
set "port=4178"
:run
echo Port %port% - ostavi ovaj prozor otvoren tijekom testiranja.
call scripts\start.bat %port% --wifi-rehearsal
if errorlevel 1 (
  pause
  exit /b 1
)
exit /b 0
