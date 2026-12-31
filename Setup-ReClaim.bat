@echo off
title ReStart for Windows — Setup Installer
setlocal
set "SRC=%~dp0"
set "DEST=%LOCALAPPDATA%\ReStart"

echo ========================================================
echo   ReStart for Windows — Free Student Focus Installer
echo   100%% Free to Use  ^|  Zero Ads  ^|  Zero Lag
echo ========================================================
echo.
echo [1/3] Installing ReStart files to %DEST% ...
if not exist "%DEST%" mkdir "%DEST%"
xcopy "%SRC%*" "%DEST%\" /E /I /Y /Q >nul

echo [2/3] Creating Desktop and Start Menu shortcuts ...
powershell -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $desk = [Environment]::GetFolderPath('Desktop'); $s1 = $ws.CreateShortcut((Join-Path $desk 'ReStart.lnk')); $s1.TargetPath = '%DEST%\Launch-ReClaim-Native.bat'; $s1.WorkingDirectory = '%DEST%'; $s1.IconLocation = '%DEST%\icons\reclaim.ico'; $s1.Description = 'ReStart — 100%% Free Student Focus App'; $s1.Save(); $sm = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'; $s2 = $ws.CreateShortcut((Join-Path $sm 'ReStart.lnk')); $s2.TargetPath = '%DEST%\Launch-ReClaim-Native.bat'; $s2.WorkingDirectory = '%DEST%'; $s2.IconLocation = '%DEST%\icons\reclaim.ico'; $s2.Description = 'ReStart — 100%% Free Student Focus App'; $s2.Save()"

echo [3/3] Setup complete! Launching ReStart ...
start "" "%DEST%\Launch-ReClaim-Native.bat"
echo.
echo Installed successfully!
echo You can now open ReStart anytime from your Desktop or Start Menu.
echo.
echo Bonus: To block Reels/Shorts/Games inside Google Chrome, load:
echo   %DEST%\chrome-extension
echo in chrome://extensions (Developer Mode ^> Load unpacked).
timeout /t 4 >nul
