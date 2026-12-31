@echo off
title LockIn Pro — PC App Launcher
setlocal
set "APP_HTML=%~dp0index.html"
set "CHROME64=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
set "CHROME32=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
set "EDGE32=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
set "EDGE64=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"

for /f "usebackq delims=" %%U in (`powershell -NoProfile -Command "[System.Uri]::new('%APP_HTML%').AbsoluteUri"`) do set "APP_URL=%%U"

if exist "%CHROME64%" (
  start "" "%CHROME64%" --app="%APP_URL%" --window-size=1280,820
  exit /b 0
)
if exist "%CHROME32%" (
  start "" "%CHROME32%" --app="%APP_URL%" --window-size=1280,820
  exit /b 0
)
if exist "%EDGE32%" (
  start "" "%EDGE32%" --app="%APP_URL%" --window-size=1280,820
  exit /b 0
)
if exist "%EDGE64%" (
  start "" "%EDGE64%" --app="%APP_URL%" --window-size=1280,820
  exit /b 0
)

start "" "%APP_HTML%"
