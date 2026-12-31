@echo off
title Build ReStart.exe (Public Windows Release)
cd /d "%~dp0"
echo ===================================================
echo   ReStart.exe One-Click Windows Builder
echo   Built by a Student, For Students (100%% Free)
echo ===================================================
echo.
python -m pip show pyinstaller >nul 2>nul
if errorlevel 1 (
  echo Installing PyInstaller...
  python -m pip install pyinstaller
  if errorlevel 1 (
    echo Failed to install PyInstaller. Check your internet connection.
    pause
    exit /b 1
  )
)
echo.
echo Building single-file ReStart.exe with custom icon...
python -m PyInstaller --noconfirm --onefile --windowed --name "ReStart" --icon "icons\reclaim.ico" --add-data "icons;icons" "ReClaimDesktop\reclaim_desktop.py"
if errorlevel 1 (
  echo Build failed! Check the error above.
  pause
  exit /b 1
)
echo.
echo SUCCESS! Your shareable Windows app is ready at:
echo   %~dp0dist\ReStart.exe
echo.
echo Upload dist\ReStart.exe to GitHub Releases so any student can download & run it!
pause
