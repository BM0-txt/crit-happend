@echo off
setlocal
echo NEON SAINTS - Character Sheets
echo 1. DOC
echo 2. HEX
echo 3. RIOT
echo 4. REX-09
choice /c 1234 /n /m "Odaberi lika (1-4): "
if errorlevel 4 (set "DND_PREVIEW_CHARACTER=REX-09") else if errorlevel 3 (set "DND_PREVIEW_CHARACTER=RIOT") else if errorlevel 2 (set "DND_PREVIEW_CHARACTER=HEX") else (set "DND_PREVIEW_CHARACTER=DOC")
call "%~dp0START-DOC.bat"
