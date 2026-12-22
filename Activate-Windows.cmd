@echo off
setlocal
set "CHARA_FILE=%~dp0wallpaper\project.json"
if not exist "%~dp0wallpaper\chara.png" goto missing
if not exist "%CHARA_FILE%" goto missing
if not exist "%~dp0wallpaper\index.html" goto missing
set "CHARA_DISPLAY=0"
if "%~1"=="1" set "CHARA_DISPLAY=1"
powershell.exe -NoLogo -NoProfile -NonInteractive -Command "$we = Get-Process -Name wallpaper64,wallpaper32 -ErrorAction SilentlyContinue | Where-Object { $_.Path } | Select-Object -First 1; if (!$we) { Write-Host 'Start Wallpaper Engine from Steam and try again.'; exit 1 }; $folder=Split-Path -LiteralPath $we.Path; $params='-control openWallpaper -file '+[char]34+$env:CHARA_FILE+[char]34+' -monitor '+$env:CHARA_DISPLAY; Start-Process -FilePath $we.Path -WorkingDirectory $folder -ArgumentList $params -WindowStyle Hidden -ErrorAction Stop"
if errorlevel 1 goto failed
exit /b 0
:missing
echo Extract the entire ZIP archive before starting the wallpaper.
:failed
echo You can also open wallpaper\index.html in Wallpaper Engine.
pause
exit /b 1
