@echo off
chcp 65001 >nul
cd /d "%~dp0"
set "EK="
:bas
python steam_tema.py %EK%
if errorlevel 42 (
  set "EK=--devam"
  goto bas
)
echo.
pause
