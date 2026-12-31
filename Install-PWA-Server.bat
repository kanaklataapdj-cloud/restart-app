@echo off
title LockIn Pro — Installable PC App Server
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo Python not found. Launching standalone window instead...
  call "%~dp0Launch-LockIn-App.bat"
  exit /b 0
)
echo Starting LockIn Pro server on http://localhost:8765 ...
echo Keep this black window open while using/installing the app.
start "LockIn Pro Server" /min python -m http.server 8765
timeout /t 2 /nobreak >nul
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "http://localhost:8765"
) else (
  start "" "http://localhost:8765"
)
echo.
echo Opened http://localhost:8765 in Chrome!
echo Click the Install icon on the right side of Chrome's address bar.
pause
