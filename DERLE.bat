@echo off
setlocal
chcp 65001 >nul
title NoxRay - EXE builder
cd /d "%~dp0"
echo ================================================
echo    NoxRay - EXE builder
echo ================================================
echo.

rem ---- 1) Is Node.js installed? ----
where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js not found.
  where winget >nul 2>nul
  if not errorlevel 1 (
    echo     Installing Node.js LTS with winget...
    winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
    echo.
    echo     Done. Close this window and run DERLE.bat again.
  ) else (
    echo     Download and install Node.js LTS from nodejs.org, then run this again.
    start "" https://nodejs.org
  )
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo [OK] Node.js %%v

rem ---- 2) Is Electron installed? If yes, build right away ----
if exist "node_modules\electron\dist\electron.exe" if exist "node_modules\electron-builder\package.json" goto :build
echo [..] Installing Electron and electron-builder. The first time can take a few minutes...
call npm install
if errorlevel 1 goto :fail

:build
echo [OK] Electron is ready.

rem ---- 3) Merge the src folder into one file ----
echo [..] Merging code: src -^> build\index.html
call node tools\build.js
if errorlevel 1 goto :fail

rem ---- 4) Build the EXE ----
echo [..] Building the EXE...
call npx electron-builder --win portable nsis
if errorlevel 1 (
  echo [!] First attempt failed. Retrying with icon/signature editing turned off...
  call npx electron-builder --win portable nsis -c.win.signAndEditExecutable=false
  if errorlevel 1 goto :fail
)

echo.
echo ================================================
echo    DONE! In the dist folder:
echo      NoxRay-Portable.exe  = no install, just open it
echo      NoxRay-Setup.exe     = installer
echo ================================================
start "" explorer "%~dp0dist"
pause
exit /b 0

:fail
echo.
echo [X] Something went wrong. Send a screenshot of the message above.
pause
exit /b 1
