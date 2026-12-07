@echo off
setlocal
chcp 65001 >nul
title NoxRay
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js not found. Once DERLE.bat dosyasini calistir, Node.js kurulumunu o yapar.
  pause
  exit /b 1
)
if exist "node_modules\electron\dist\electron.exe" goto :run
echo [..] Installing Electron. The first time can take a few minutes...
call npm install
if errorlevel 1 goto :fail
:run
call node tools\build.js
if errorlevel 1 goto :fail
echo [OK] Opening NoxRay...
start "" "node_modules\electron\dist\electron.exe" .
exit /b 0
:fail
echo [X] Something went wrong. Send a screenshot of the message above.
pause
exit /b 1
