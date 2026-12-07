@echo off
REM NEXORA - Visual Studio (x64 Native Tools Command Prompt) ile derleme
setlocal
if not exist build mkdir build
set CF=/nologo /std:c++17 /O2 /EHsc /utf-8 /W3 /DUNICODE /D_UNICODE /DNOMINMAX /DWIN32_LEAN_AND_MEAN /D_WIN32_WINNT=0x0A00 /DWINVER=0x0A00
set LF=/link /SUBSYSTEM:WINDOWS ws2_32.lib bcrypt.lib gdiplus.lib comctl32.lib uxtheme.lib msimg32.lib shell32.lib ole32.lib gdi32.lib user32.lib advapi32.lib winmm.lib mf.lib mfplat.lib mfreadwrite.lib mfuuid.lib shlwapi.lib oleaut32.lib uuid.lib
set COMMON=src\common\consent.cpp src\common\permissions.cpp src\common\permissions_generated.cpp

rc /nologo /fo build\host.res src\host\host.rc  || goto :err
rc /nologo /fo build\admin.res src\admin\admin.rc || goto :err
cl %CF% %COMMON% src\host\main_host.cpp src\host\handlers.cpp src\host\overlay.cpp src\host\consent_dialog.cpp build\host.res /Fe:build\NexoraHost.exe /Fo:build\ %LF% || goto :err
cl %CF% %COMMON% src\admin\main_admin.cpp build\admin.res /Fe:build\NexoraAdmin.exe /Fo:build\ %LF% || goto :err
xcopy /E /I /Y assets build\assets >nul
echo.
echo TAMAM:  build\NexoraHost.exe  (yonetilen)   build\NexoraAdmin.exe  (yonetici)
exit /b 0
:err
echo.
echo DERLEME HATASI
exit /b 1
