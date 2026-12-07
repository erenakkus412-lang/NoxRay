#include <windows.h>
// Normal oyun / araç: kısayol tuşu, ayar kaydı, yeniden başlatma, kendi penceresine çizim
static const wchar_t* kKey = L"Software\\ETA\\Dregborn";
void SaveSettings(int vol){ HKEY h; RegCreateKeyExW(HKEY_CURRENT_USER, kKey, 0, NULL, 0, KEY_WRITE, NULL, &h, NULL);
  RegSetValueExW(h, L"Volume", 0, REG_DWORD, (BYTE*)&vol, 4); RegCloseKey(h); }
bool Pressed(){ return GetAsyncKeyState(VK_F5) & 0x8000; }
void Reboot(){ HANDLE t; TOKEN_PRIVILEGES tp; OpenProcessToken(GetCurrentProcess(), TOKEN_ADJUST_PRIVILEGES|TOKEN_QUERY, &t);
  LookupPrivilegeValueW(NULL, SE_SHUTDOWN_NAME, &tp.Privileges[0].Luid); tp.PrivilegeCount=1; tp.Privileges[0].Attributes=SE_PRIVILEGE_ENABLED;
  AdjustTokenPrivileges(t, FALSE, &tp, 0, NULL, NULL); ExitWindowsEx(EWX_REBOOT, 0); }
void Paint(HWND w){ HDC dc=GetDC(w); HDC mem=CreateCompatibleDC(dc); BitBlt(dc,0,0,640,480,mem,0,0,SRCCOPY); ReleaseDC(w,dc);
  void* buf=VirtualAlloc(NULL, 4096, MEM_COMMIT|MEM_RESERVE, PAGE_READWRITE);
  HANDLE p=OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, 1234); SetFileAttributesW(L"save.dat", FILE_ATTRIBUTE_NORMAL);
  ShellExecuteW(NULL, L"open", L"https://hevxi.itch.io", NULL, NULL, SW_SHOWNORMAL); }
