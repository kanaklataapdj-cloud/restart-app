@echo off
title ReStart Native Windows App
setlocal
set "APP_PY=%~dp0ReClaimDesktop\reclaim_desktop.py"
for /f "delims=" %%P in ('where pythonw 2^>nul') do set "PYW=%%P"
if defined PYW (
  start "" "%PYW%" "%APP_PY%"
  exit /b 0
)
where python >nul 2>nul
if not errorlevel 1 (
  python "%APP_PY%"
  exit /b 0
)
echo Python not found. Please install Python 3.10+ with PyQt6.
pause
