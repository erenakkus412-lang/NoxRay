@echo off
REM NEXORA - MinGW-w64 ile derleme (MSYS2 UCRT64 / winlibs, POSIX thread modeli gerekli)
setlocal
if not exist build mkdir build
set FLAGS=-std=c++17 -O2 -Wall -finput-charset=UTF-8 -DUNICODE -D_UNICODE -DNOMINMAX -DWIN32_LEAN_AND_MEAN -D_WIN32_WINNT=0x0A00 -DWINVER=0x0A00 -municode -mwindows -static-libgcc -static-libstdc++
set LIBS=-lws2_32 -lbcrypt -lgdiplus -lcomctl32 -luxtheme -lmsimg32 -lshell32 -lole32 -lgdi32 -luser32 -ladvapi32 -luuid -lwinmm -lmf -lmfplat -lmfreadwrite -lmfuuid -lshlwapi -loleaut32
set COMMON=src\common\consent.cpp src\common\permissions.cpp src\common\permissions_generated.cpp

windres src\host\host.rc -O coff -o build\host_res.o  || goto :err
windres src\admin\admin.rc -O coff -o build\admin_res.o || goto :err

g++ %FLAGS% %COMMON% src\host\main_host.cpp src\host\handlers.cpp src\host\overlay.cpp src\host\consent_dialog.cpp build\host_res.o -o build\NexoraHost.exe %LIBS% || goto :err
g++ %FLAGS% %COMMON% src\admin\main_admin.cpp build\admin_res.o -o build\NexoraAdmin.exe %LIBS% || goto :err

xcopy /E /I /Y assets build\assets >nul
echo.
echo TAMAM:  build\NexoraHost.exe  (yonetilen)   build\NexoraAdmin.exe  (yonetici)
exit /b 0
:err
echo.
echo DERLEME HATASI
exit /b 1
