#include "handlers.h"

#include <shlobj.h>
#include <objbase.h>
#include <ole2.h>
#include <shellapi.h>
#include <tlhelp32.h>
#include <shlwapi.h>
#include <mmsystem.h>
#include <mmdeviceapi.h>
#include <audioclient.h>
#include <endpointvolume.h>
#include <mfapi.h>
#include <mfidl.h>
#include <mfreadwrite.h>
#include <bcrypt.h>

#include <algorithm>
#include <atomic>
#include <cctype>
#include <cstdio>
#include <cstring>
#include <cmath>
#include <cstdlib>
#include <fstream>
#include <functional>
#include <map>
#include <mutex>
#include <sstream>
#include <thread>

#include <algorithm>
using std::min;
using std::max;
#include <gdiplus.h>

#include "../common/uiutil.h"

namespace nx {

static std::atomic<bool> g_inputPaused{false};
static ULONG_PTR g_gdiToken = 0;

void SetInputPaused(bool p) { g_inputPaused = p; }

void ScreenInit() {
    if (!g_gdiToken) {
        Gdiplus::GdiplusStartupInput in;
        Gdiplus::GdiplusStartup(&g_gdiToken, &in, nullptr);
    }
    SetProcessDPIAware();
}

// ------------------------------------------------------------------ monitorler
struct MonList { std::vector<RECT> r; };
static BOOL CALLBACK MonProc(HMONITOR, HDC, LPRECT rc, LPARAM lp) {
    ((MonList*)lp)->r.push_back(*rc);
    return TRUE;
}
static RECT MonitorRect(int idx) {  // idx: 1 tabanli
    MonList ml;
    EnumDisplayMonitors(nullptr, nullptr, MonProc, (LPARAM)&ml);
    if (ml.r.empty()) return RECT{0, 0, GetSystemMetrics(SM_CXSCREEN), GetSystemMetrics(SM_CYSCREEN)};
    // birincil monitor basa
    std::stable_sort(ml.r.begin(), ml.r.end(), [](const RECT& a, const RECT& b) {
        bool pa = a.left == 0 && a.top == 0, pb = b.left == 0 && b.top == 0;
        return pa > pb;
    });
    if (idx < 1 || idx > (int)ml.r.size()) idx = 1;
    return ml.r[idx - 1];
}
int MonitorCount() {
    MonList ml;
    EnumDisplayMonitors(nullptr, nullptr, MonProc, (LPARAM)&ml);
    return (int)ml.r.size();
}
void ScreenSize(int& w, int& h) {
    RECT r = MonitorRect(1);
    w = r.right - r.left;
    h = r.bottom - r.top;
}

static bool GetJpegClsid(CLSID* clsid) {
    UINT n = 0, sz = 0;
    Gdiplus::GetImageEncodersSize(&n, &sz);
    if (!sz) return false;
    std::vector<uint8_t> buf(sz);
    auto* ci = (Gdiplus::ImageCodecInfo*)buf.data();
    Gdiplus::GetImageEncoders(n, sz, ci);
    for (UINT i = 0; i < n; ++i)
        if (wcscmp(ci[i].MimeType, L"image/jpeg") == 0) { *clsid = ci[i].Clsid; return true; }
    return false;
}

static RECT CaptureRect(int monitor);  // ext_a.inc: tek pencere modu varsa o pencere, yoksa monitor
bool CaptureJpeg(int monitor, int scalePct, int quality, std::vector<uint8_t>& jpeg, int& outW, int& outH) {
    RECT mr = CaptureRect(monitor);
    int sw = mr.right - mr.left, sh = mr.bottom - mr.top;
    scalePct = max(20, min(100, scalePct));
    int dw = sw * scalePct / 100, dh = sh * scalePct / 100;
    HDC scr = GetDC(nullptr);
    HDC mem = CreateCompatibleDC(scr);
    HBITMAP bmp = CreateCompatibleBitmap(scr, dw, dh);
    HGDIOBJ old = SelectObject(mem, bmp);
    SetStretchBltMode(mem, HALFTONE);
    StretchBlt(mem, 0, 0, dw, dh, scr, mr.left, mr.top, sw, sh, SRCCOPY | CAPTUREBLT);
    // imleci ciz
    CURSORINFO ci{sizeof(ci)};
    if (GetCursorInfo(&ci) && (ci.flags & CURSOR_SHOWING)) {
        int cx = (ci.ptScreenPos.x - mr.left) * scalePct / 100, cy = (ci.ptScreenPos.y - mr.top) * scalePct / 100;
        DrawIconEx(mem, cx, cy, ci.hCursor, 0, 0, 0, nullptr, DI_NORMAL);
    }
    SelectObject(mem, old);
    bool ok = false;
    {
        Gdiplus::Bitmap gb(bmp, nullptr);
        CLSID jc;
        if (GetJpegClsid(&jc)) {
            ULONG q = (ULONG)max(10, min(95, quality));
            Gdiplus::EncoderParameters ep;
            ep.Count = 1;
            ep.Parameter[0].Guid = Gdiplus::EncoderQuality;
            ep.Parameter[0].Type = Gdiplus::EncoderParameterValueTypeLong;
            ep.Parameter[0].NumberOfValues = 1;
            ep.Parameter[0].Value = &q;
            IStream* st = nullptr;
            if (CreateStreamOnHGlobal(nullptr, TRUE, &st) == S_OK) {
                if (gb.Save(st, &jc, &ep) == Gdiplus::Ok) {
                    HGLOBAL hg = nullptr;
                    GetHGlobalFromStream(st, &hg);
                    SIZE_T n = GlobalSize(hg);
                    STATSTG ss{};
                    if (st->Stat(&ss, STATFLAG_NONAME) == S_OK) n = (SIZE_T)ss.cbSize.QuadPart;
                    void* p = GlobalLock(hg);
                    jpeg.assign((uint8_t*)p, (uint8_t*)p + n);
                    GlobalUnlock(hg);
                    ok = true;
                }
                st->Release();
            }
        }
    }
    DeleteObject(bmp);
    DeleteDC(mem);
    ReleaseDC(nullptr, scr);
    outW = dw;
    outH = dh;
    return ok;
}

// ------------------------------------------------------------------ girdi
static bool IsOurWindow(HWND h) {
    if (!h) return false;
    DWORD pid = 0;
    GetWindowThreadProcessId(GetAncestor(h, GA_ROOT), &pid);
    return pid == GetCurrentProcessId();
}

// Temel paket: tek "fare" ve tek "klavye" yetkisi (ayri ayri tus/dugme yetkisi yoktur)
const char* PermKeyForMouse(uint8_t) { return "INP.MOUSE"; }

std::string PermKeyForVk(uint16_t, bool) { return "INP.KEYBOARD"; }

bool InjectMouse(uint16_t nxp, uint16_t nyp, uint8_t kind, int16_t wheel, int monitor) {
    if (g_inputPaused) return false;
    RECT mr = CaptureRect(monitor);
    int sw = mr.right - mr.left, sh = mr.bottom - mr.top;
    POINT pt{mr.left + (int)((long long)nxp * (sw - 1) / 65535), mr.top + (int)((long long)nyp * (sh - 1) / 65535)};
    if (IsOurWindow(WindowFromPoint(pt))) return false;  // NEXORA'nin kendi penceresine asla
    int vx = GetSystemMetrics(SM_XVIRTUALSCREEN), vy = GetSystemMetrics(SM_YVIRTUALSCREEN);
    int vw = GetSystemMetrics(SM_CXVIRTUALSCREEN), vh = GetSystemMetrics(SM_CYVIRTUALSCREEN);
    INPUT in{};
    in.type = INPUT_MOUSE;
    in.mi.dx = (LONG)((long long)(pt.x - vx) * 65535 / max(1, vw - 1));
    in.mi.dy = (LONG)((long long)(pt.y - vy) * 65535 / max(1, vh - 1));
    in.mi.dwFlags = MOUSEEVENTF_ABSOLUTE | MOUSEEVENTF_VIRTUALDESK | MOUSEEVENTF_MOVE;
    auto send1 = [&](DWORD extra, DWORD data = 0) {
        INPUT i2 = in;
        i2.mi.dwFlags |= extra;
        i2.mi.mouseData = data;
        SendInput(1, &i2, sizeof i2);
    };
    switch (kind) {
        case MK_MOVE: send1(0); break;
        case MK_LDOWN: send1(MOUSEEVENTF_LEFTDOWN); break;
        case MK_LUP: send1(MOUSEEVENTF_LEFTUP); break;
        case MK_RDOWN: send1(MOUSEEVENTF_RIGHTDOWN); break;
        case MK_RUP: send1(MOUSEEVENTF_RIGHTUP); break;
        case MK_MDOWN: send1(MOUSEEVENTF_MIDDLEDOWN); break;
        case MK_MUP: send1(MOUSEEVENTF_MIDDLEUP); break;
        case MK_WHEEL: send1(MOUSEEVENTF_WHEEL, (DWORD)(int)wheel); break;
        case MK_LDBL: send1(MOUSEEVENTF_LEFTDOWN); send1(MOUSEEVENTF_LEFTUP); send1(MOUSEEVENTF_LEFTDOWN); send1(MOUSEEVENTF_LEFTUP); break;
        default: return false;
    }
    return true;
}

bool InjectKey(uint16_t vk, uint8_t flags) {
    if (g_inputPaused) return false;
    if (IsOurWindow(GetForegroundWindow())) return false;
    INPUT in{};
    in.type = INPUT_KEYBOARD;
    in.ki.wVk = vk;
    in.ki.wScan = (WORD)MapVirtualKeyW(vk, MAPVK_VK_TO_VSC);
    if (flags & 1) in.ki.dwFlags |= KEYEVENTF_KEYUP;
    if (flags & 2) in.ki.dwFlags |= KEYEVENTF_EXTENDEDKEY;
    SendInput(1, &in, sizeof in);
    return true;
}

// ------------------------------------------------------------------ komut calistirma
static std::string OemToUtf8(const std::string& s) {
    if (s.empty()) return s;
    int n = MultiByteToWideChar(CP_OEMCP, 0, s.data(), (int)s.size(), nullptr, 0);
    std::wstring w(n, 0);
    MultiByteToWideChar(CP_OEMCP, 0, s.data(), (int)s.size(), &w[0], n);
    return U8(w);
}

std::string RunCapture(const std::string& cmdline, int timeoutMs) {
    SECURITY_ATTRIBUTES sa{sizeof sa, nullptr, TRUE};
    HANDLE rd = nullptr, wr = nullptr;
    if (!CreatePipe(&rd, &wr, &sa, 0)) return "[hata] pipe";
    SetHandleInformation(rd, HANDLE_FLAG_INHERIT, 0);
    STARTUPINFOW si{};
    si.cb = sizeof si;
    si.dwFlags = STARTF_USESTDHANDLES | STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    si.hStdOutput = wr;
    si.hStdError = wr;
    si.hStdInput = GetStdHandle(STD_INPUT_HANDLE);
    PROCESS_INFORMATION pi{};
    std::wstring cl = L"cmd.exe /c " + W(cmdline);
    BOOL ok = CreateProcessW(nullptr, &cl[0], nullptr, nullptr, TRUE, CREATE_NO_WINDOW, nullptr, nullptr, &si, &pi);
    CloseHandle(wr);
    if (!ok) { CloseHandle(rd); return "[hata] komut baslatilamadi"; }
    std::string out;
    DWORD start = GetTickCount();
    char buf[4096];
    for (;;) {
        DWORD avail = 0;
        if (!PeekNamedPipe(rd, nullptr, 0, nullptr, &avail, nullptr)) break;
        if (avail) {
            DWORD n = 0;
            if (ReadFile(rd, buf, min<DWORD>(avail, sizeof buf), &n, nullptr) && n) out.append(buf, n);
            if (out.size() > 512 * 1024) { out += "\n[... cikti kesildi ...]"; break; }
            continue;
        }
        if (WaitForSingleObject(pi.hProcess, 50) == WAIT_OBJECT_0) {
            // kalan veriyi bosalt
            while (PeekNamedPipe(rd, nullptr, 0, nullptr, &avail, nullptr) && avail) {
                DWORD n = 0;
                if (!ReadFile(rd, buf, min<DWORD>(avail, sizeof buf), &n, nullptr) || !n) break;
                out.append(buf, n);
            }
            break;
        }
        if (GetTickCount() - start > (DWORD)timeoutMs) {
            TerminateProcess(pi.hProcess, 1);
            out += "\n[zaman asimi]";
            break;
        }
    }
    CloseHandle(pi.hProcess);
    CloseHandle(pi.hThread);
    CloseHandle(rd);
    return OemToUtf8(out);
}

std::string OsInfoString() {
    char name[MAX_COMPUTERNAME_LENGTH + 1] = {0};
    DWORD n = sizeof name;
    GetComputerNameA(name, &n);
    OSVERSIONINFOW v{sizeof v};
    std::string s = name;
    s += " | Windows";
    return s;
}

// ------------------------------------------------------------------ dosya yetki konumlari
static bool EqNoCase(const std::wstring& a, const std::wstring& b) { return _wcsicmp(a.c_str(), b.c_str()) == 0; }

static std::wstring CsidlPath(int csidl) {
    wchar_t p[MAX_PATH] = {0};
    if (SHGetFolderPathW(nullptr, csidl, nullptr, SHGFP_TYPE_CURRENT, p) == S_OK) return p;
    return L"";
}

static std::wstring LocationRoot(const std::string& loc) {
    if (loc == "DESKTOP") return CsidlPath(CSIDL_DESKTOPDIRECTORY);
    if (loc == "DOCUMENTS") return CsidlPath(CSIDL_PERSONAL);
    if (loc == "DOWNLOADS") return CsidlPath(CSIDL_PROFILE) + L"\\Downloads";
    if (loc == "PICTURES") return CsidlPath(CSIDL_MYPICTURES);
    if (loc == "VIDEOS") return CsidlPath(CSIDL_MYVIDEO);
    if (loc == "MUSIC") return CsidlPath(CSIDL_MYMUSIC);
    if (loc == "APPDATA") return CsidlPath(CSIDL_APPDATA);
    if (loc == "USERPROFILE") return CsidlPath(CSIDL_PROFILE);
    if (loc == "PUBLIC") return CsidlPath(CSIDL_COMMON_DOCUMENTS) + L"\\..";
    if (loc == "PROGRAMFILES") return CsidlPath(CSIDL_PROGRAM_FILES);
    if (loc == "WINDOWS") return CsidlPath(CSIDL_WINDOWS);
    if (loc == "SYSTEM32") return CsidlPath(CSIDL_SYSTEM);
    if (loc == "DRIVE_C") return L"C:\\";
    if (loc == "TEMP") { wchar_t t[MAX_PATH]; GetTempPathW(MAX_PATH, t); return t; }
    if (loc == "ONEDRIVE") { wchar_t t[MAX_PATH]; return GetEnvironmentVariableW(L"OneDrive", t, MAX_PATH) ? std::wstring(t) : L""; }
    return L"";  // REMOVABLE / NETWORK: mutlak yol, surucu turu kontrol edilir
}

// Guvenli yol cozumu: kok disina cikma (.., baska surucu, ADS) engellenir.
static bool ResolveSafe(const std::string& loc, const std::string& rel, std::wstring& out, std::string& err) {
    std::wstring r = W(rel);
    if (r.find(L':') != std::wstring::npos && loc != "REMOVABLE" && loc != "NETWORK") { err = "yol ':' iceremez"; return false; }
    std::wstring full;
    std::wstring root;
    if (loc == "REMOVABLE" || loc == "NETWORK") {
        wchar_t fp[MAX_PATH * 2];
        if (!GetFullPathNameW(r.c_str(), MAX_PATH * 2, fp, nullptr)) { err = "gecersiz yol"; return false; }
        full = fp;
        if (full.size() >= 3 && full[1] == L':') {
            std::wstring dr = full.substr(0, 3);
            UINT t = GetDriveTypeW(dr.c_str());
            if (loc == "REMOVABLE" && t != DRIVE_REMOVABLE) { err = "bu surucu cikarilabilir degil"; return false; }
            if (loc == "NETWORK" && t != DRIVE_REMOTE) { err = "bu surucu ag surucusu degil"; return false; }
        } else if (loc == "NETWORK" && full.rfind(L"\\\\", 0) == 0) {
        } else { err = "mutlak yol gerekli"; return false; }
        out = full;
        return true;
    }
    root = LocationRoot(loc);
    if (root.empty()) { err = "konum bulunamadi"; return false; }
    wchar_t rp[MAX_PATH * 2];
    if (!GetFullPathNameW(root.c_str(), MAX_PATH * 2, rp, nullptr)) { err = "kok cozulemedi"; return false; }
    root = rp;
    while (root.size() > 3 && (root.back() == L'\\')) root.pop_back();
    std::wstring joined = root + L"\\" + r;
    wchar_t fp[MAX_PATH * 2];
    if (!GetFullPathNameW(joined.c_str(), MAX_PATH * 2, fp, nullptr)) { err = "gecersiz yol"; return false; }
    full = fp;
    if (full.size() < root.size() || !EqNoCase(full.substr(0, root.size()), root) ||
        (full.size() > root.size() && full[root.size()] != L'\\' && root.back() != L'\\')) {
        err = "konum disina cikilamaz";
        return false;
    }
    out = full;
    return true;
}

// arg bicimi: "KONUM\nGORECELI/YOL\nicerik(yalniz WRITE)"
static std::string Upper(std::string s) { for (auto& c : s) c = (char)toupper((unsigned char)c); return s; }
static std::string FirstLine(const std::string& s) {
    size_t n = s.find('\n');
    std::string r = n == std::string::npos ? s : s.substr(0, n);
    while (!r.empty() && (r.back() == '\r' || r.back() == ' ')) r.pop_back();
    return r;
}

static ActionResult FileAction(const std::string& op, const std::string& arg) {
    std::string loc, rel, content;
    {
        size_t n1 = arg.find('\n');
        loc = Upper(FirstLine(arg));
        if (n1 != std::string::npos) {
            std::string rest = arg.substr(n1 + 1);
            size_t n2 = rest.find('\n');
            rel = n2 == std::string::npos ? rest : rest.substr(0, n2);
            while (!rel.empty() && rel.back() == '\r') rel.pop_back();
            if (n2 != std::string::npos) content = rest.substr(n2 + 1);
        }
    }
    std::wstring path;
    std::string err;
    if (!ResolveSafe(loc, rel, path, err)) return {ActionStatus::BadArgs, "[hata] " + err};

    if (op == "LIST") {
        WIN32_FIND_DATAW fd;
        HANDLE h = FindFirstFileW((path + L"\\*").c_str(), &fd);
        if (h == INVALID_HANDLE_VALUE) return {ActionStatus::Failed, "[hata] klasor acilamadi"};
        std::ostringstream os;
        int n = 0;
        do {
            std::wstring nm = fd.cFileName;
            if (nm == L"." || nm == L"..") continue;
            bool dir = fd.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY;
            unsigned long long sz = ((unsigned long long)fd.nFileSizeHigh << 32) | fd.nFileSizeLow;
            os << (dir ? "[KLASOR] " : "[dosya]  ") << U8(nm);
            if (!dir) os << "  (" << sz << " bayt)";
            os << "\n";
            if (++n >= 2000) { os << "[... 2000 ogeden fazlasi gosterilmedi ...]\n"; break; }
        } while (FindNextFileW(h, &fd));
        FindClose(h);
        return {ActionStatus::Ok, os.str()};
    }
    if (op == "PROPS") {
        WIN32_FILE_ATTRIBUTE_DATA d;
        if (!GetFileAttributesExW(path.c_str(), GetFileExInfoStandard, &d)) return {ActionStatus::Failed, "[hata] bulunamadi"};
        unsigned long long sz = ((unsigned long long)d.nFileSizeHigh << 32) | d.nFileSizeLow;
        return {ActionStatus::Ok, U8(path) + "\nBoyut: " + std::to_string(sz) + " bayt\nOzellikler: 0x" + [&] { char b[16]; snprintf(b, sizeof b, "%lX", d.dwFileAttributes); return std::string(b); }()};
    }
    if (op == "READ") {
        std::ifstream f(path, std::ios::binary);
        if (!f) return {ActionStatus::Failed, "[hata] dosya acilamadi"};
        std::string buf(256 * 1024, '\0');
        f.read(&buf[0], (std::streamsize)buf.size());
        buf.resize((size_t)f.gcount());
        return {ActionStatus::Ok, buf};
    }
    if (op == "WRITE") {
        if (content.size() > 1024 * 1024) return {ActionStatus::BadArgs, "[hata] en fazla 1 MB"};
        std::ofstream f(path, std::ios::binary | std::ios::trunc);
        if (!f) return {ActionStatus::Failed, "[hata] dosya yazilamadi"};
        f.write(content.data(), (std::streamsize)content.size());
        return {ActionStatus::Ok, "Yazildi: " + U8(path) + " (" + std::to_string(content.size()) + " bayt)"};
    }
    if (op == "CREATE") {
        if (!rel.empty() && (rel.back() == '\\' || rel.back() == '/')) {
            return CreateDirectoryW(path.c_str(), nullptr) ? ActionResult{ActionStatus::Ok, "Klasor olusturuldu"} : ActionResult{ActionStatus::Failed, "[hata] klasor olusturulamadi"};
        }
        HANDLE h = CreateFileW(path.c_str(), GENERIC_WRITE, 0, nullptr, CREATE_NEW, FILE_ATTRIBUTE_NORMAL, nullptr);
        if (h == INVALID_HANDLE_VALUE) return {ActionStatus::Failed, "[hata] dosya olusturulamadi (var olabilir)"};
        CloseHandle(h);
        return {ActionStatus::Ok, "Dosya olusturuldu"};
    }
    if (op == "DELETE") {
        // Geri donusum kutusuna gonder (kalici silme degil)
        std::wstring from = path;
        from.push_back(L'\0');
        from.push_back(L'\0');
        SHFILEOPSTRUCTW op2{};
        op2.wFunc = FO_DELETE;
        op2.pFrom = from.c_str();
        op2.fFlags = FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_SILENT | FOF_NOERRORUI;
        int rc = SHFileOperationW(&op2);
        return rc == 0 ? ActionResult{ActionStatus::Ok, "Geri donusum kutusuna tasindi"} : ActionResult{ActionStatus::Failed, "[hata] silinemedi"};
    }
    return {ActionStatus::NotImplemented, "Bu dosya islemi henuz kodlanmadi"};
}

// ------------------------------------------------------------------ dogrulayicilar
static bool SafeToken(const std::string& s, const char* extra = "") {
    if (s.empty() || s.size() > 128) return false;
    for (unsigned char c : s)
        if (!(std::isalnum(c) || c == '_' || c == '-' || c == '.' || strchr(extra, c))) return false;
    return true;
}
static bool SafeRegPath(const std::string& s) {
    if (s.empty() || s.size() > 300) return false;
    for (unsigned char c : s)
        if (c < 32 || strchr("\"&|<>^%`;", c)) return false;
    return true;
}

static void ClipSet(const std::string& utf8) {
    std::wstring w = W(utf8);
    if (!OpenClipboard(nullptr)) return;
    EmptyClipboard();
    HGLOBAL h = GlobalAlloc(GMEM_MOVEABLE, (w.size() + 1) * 2);
    memcpy(GlobalLock(h), w.c_str(), (w.size() + 1) * 2);
    GlobalUnlock(h);
    SetClipboardData(CF_UNICODETEXT, h);
    CloseClipboard();
}
static std::string ClipGet() {
    if (!OpenClipboard(nullptr)) return "";
    std::string r;
    if (HANDLE h = GetClipboardData(CF_UNICODETEXT)) {
        if (auto* p = (const wchar_t*)GlobalLock(h)) { r = U8(p); GlobalUnlock(h); }
    }
    CloseClipboard();
    return r;
}

// ------------------------------------------------------------------ kapsam (konum / kovan)
std::string RegHiveOf(const std::string& path) {
    size_t n = path.find('\\');
    std::string h = Upper(n == std::string::npos ? path : path.substr(0, n));
    if (h == "HKCU" || h == "HKLM" || h == "HKCR" || h == "HKU" || h == "HKCC") return h;
    if (h == "HKEY_CURRENT_USER") return "HKCU";
    if (h == "HKEY_LOCAL_MACHINE") return "HKLM";
    return "";
}

// Bir islem yetkisi icin ikinci (kapsam) yetkinin anahtari. Bos = kapsam gerekmez. "?" = gecersiz arguman.
std::string ScopeKeyFor(const PermInfo& p, const std::string& arg) {
    std::string key = p.key;
    static const char* kFileScoped[] = {"FIL.HASH", "FIL.WATCH", "FIL.DUPLICATES", "LOG.EXPORT", "UIX.WALLPAPER", "UIX.LOCKSCREEN", "DSK.MOUNT_ISO", "DSK.UNMOUNT", "SFT.MSI_INSTALL", "SFT.PORTABLE_RUN"};
    bool fileScoped = key.rfind("FIL.OP.", 0) == 0;
    for (auto k : kFileScoped) if (key == k) fileScoped = true;
    if (fileScoped) {
        std::string loc = Upper(FirstLine(arg));
        if (loc.empty()) return "?";
        for (unsigned char c : loc) if (!(isalnum(c) || c == '_')) return "?";
        return "FIL.LOC." + loc;
    }
    if (key.rfind("REG.OP.", 0) == 0) {
        std::string h = RegHiveOf(FirstLine(arg));
        return h.empty() ? "?" : "REG.HIVE." + h;
    }
    return "";
}

// ------------------------------------------------------------------ genisletilmis eylemler (ayni derleme birimi)
#include "ext/ext_a.inc"
#include "ext/ext_b.inc"
#include "ext/ext_c.inc"
#include "ext/ext_d.inc"

// ------------------------------------------------------------------ ana eylem
ActionResult ExecuteAction(const PermInfo& p, const std::string& arg, const ActionCtx& ctx) {
    std::string key = p.key;

    if (key.rfind("FIL.LOC.", 0) == 0) return {ActionStatus::BadArgs, "Konum yetkisi tek basina islem degildir; once bir dosya islemi secin."};
    if (key.rfind("REG.HIVE.", 0) == 0) return {ActionStatus::BadArgs, "Kovan yetkisi tek basina islem degildir; once bir kayit islemi secin."};
    if (key.rfind("TRM.", 0) == 0) {  // komut yetkileri: en riskli yetki - onay penceresinde kullanicinin sectigi moda gore davran
        std::string shown = arg.size() > 700 ? arg.substr(0, 700) + "\n[...kisaltildi]" : arg;
        bool askEach = !ctx.askCmdEach || ctx.askCmdEach();  // varsayilan: sor (fonksiyon baglanmadiysa da guvenli taraf)
        if (askEach) {
            if (!LocalConfirmCmd(std::string(p.title) + ":\n\n" + shown))
                return {ActionStatus::Denied, "Bilgisayarin basindaki kisi komutu reddetti."};
        } else if (ctx.alertToast) {
            std::string brief = shown.size() > 90 ? shown.substr(0, 90) + "..." : shown;
            ctx.alertToast("\xE2\x9A\xA0 KOMUT ÇALIŞTIRILIYOR: " + brief);
        }
    }
    {
        ActionResult er;
        if (ExecExt(p, arg, ctx, er)) return er;  // 191 genisletilmis yetkinin islem kodu: ext/*.inc
    }
    if (key.rfind("FIL.OP.", 0) == 0) return FileAction(key.substr(7), arg);
    if (p.launch) {
        HINSTANCE h = ShellExecuteW(nullptr, L"open", W(p.launch).c_str(), nullptr, nullptr, SW_SHOWNORMAL);
        if ((INT_PTR)h <= 32) return {ActionStatus::Failed, "[hata] baslatilamadi"};
        return {ActionStatus::Ok, std::string(p.title) + " acildi (sizin ekraninizda)"};
    }
    if (key == "CLP.READ_TEXT") return {ActionStatus::Ok, ClipGet()};
    if (key == "CLP.WRITE_TEXT") { ClipSet(arg); return {ActionStatus::Ok, "Panoya yazildi"}; }
    if (key == "CHT.MESSAGEBOX") {
        std::string t = arg.substr(0, 500);
        std::thread([t] {
            MessageBoxW(nullptr, W(t).c_str(), L"NEXORA - Yoneticiden mesaj", MB_OK | MB_ICONINFORMATION | MB_TOPMOST | MB_SETFOREGROUND);
        }).detach();
        return {ActionStatus::Ok, "Mesaj gosterildi"};
    }
    if (key == "CHT.TOAST") { if (ctx.toast) ctx.toast(arg.substr(0, 200)); return {ActionStatus::Ok, "Bildirim gosterildi"}; }
    if (key == "AUD.PLAYSOUND") { MessageBeep(MB_ICONASTERISK); return {ActionStatus::Ok, "Ses calindi"}; }
    if (key == "SCR.SNAPSHOT") {
        std::vector<uint8_t> j; int w, h;
        if (!CaptureJpeg(1, 60, 70, j, w, h)) return {ActionStatus::Failed, "yakalanamadi"};
        return {ActionStatus::Ok, "Ekran goruntusu: " + std::to_string(w) + "x" + std::to_string(h) + ", " + std::to_string(j.size()) + " bayt (canli goruntu icin SCR.VIEW kullanin)"};
    }
    if (key == "SCR.RESOLUTION_GET") { int w, h; ScreenSize(w, h); return {ActionStatus::Ok, std::to_string(w) + "x" + std::to_string(h) + "  (monitor sayisi: " + std::to_string(MonitorCount()) + ")"}; }
    if (key == "LOG.NEXORA_AUDIT") return {ActionStatus::Ok, ctx.auditText ? ctx.auditText() : ""};
    if (key == "PRC.KILL") {
        if (!SafeToken(arg)) return {ActionStatus::BadArgs, "PID gerekli"};
        DWORD pid = (DWORD)strtoul(arg.c_str(), nullptr, 10);
        { std::string cp = CriticalProc(pid); if (!cp.empty()) return {ActionStatus::Denied, cp}; }
        HANDLE h = OpenProcess(PROCESS_TERMINATE, FALSE, pid);
        if (!h) return {ActionStatus::Failed, "[hata] surece erisilemedi"};
        BOOL ok = TerminateProcess(h, 1);
        CloseHandle(h);
        return ok ? ActionResult{ActionStatus::Ok, "Surec sonlandirildi: " + arg} : ActionResult{ActionStatus::Failed, "[hata] sonlandirilamadi"};
    }
    if (key == "SVC.START") { if (!SafeToken(arg)) return {ActionStatus::BadArgs, "servis adi gecersiz"}; return {ActionStatus::Ok, RunCapture("sc start " + arg, 20000)}; }
    if ((key == "SVC.STOP" || key == "SVC.RESTART") && SafeToken(arg) && ServiceProtected(arg)) return {ActionStatus::Denied, "Bu servis sistem/guvenlik icin korunuyor: " + arg};
    if (key == "SVC.STOP") { if (!SafeToken(arg)) return {ActionStatus::BadArgs, "servis adi gecersiz"}; return {ActionStatus::Ok, RunCapture("sc stop " + arg, 20000)}; }
    if (key == "SVC.RESTART") {
        if (!SafeToken(arg)) return {ActionStatus::BadArgs, "servis adi gecersiz"};
        return {ActionStatus::Ok, RunCapture("sc stop " + arg + " & timeout /t 3 /nobreak >nul & sc start " + arg, 40000)};
    }
    if (key == "NET.PING") { if (!SafeToken(arg, ":")) return {ActionStatus::BadArgs, "adres gecersiz"}; return {ActionStatus::Ok, RunCapture("ping -n 4 " + arg, 20000)}; }
    if (key == "NET.NSLOOKUP") { if (!SafeToken(arg, ":")) return {ActionStatus::BadArgs, "alan adi gecersiz"}; return {ActionStatus::Ok, RunCapture("nslookup " + arg, 20000)}; }
    if (key == "BRW.OPEN_URL") {
        std::string u = FirstLine(arg);
        if (u.size() > 1000 || (u.rfind("http://", 0) != 0 && u.rfind("https://", 0) != 0) || u.find_first_of("\"<>^ \t") != std::string::npos)
            return {ActionStatus::BadArgs, "yalnizca bosluksuz http:// veya https:// adresi"};
        HINSTANCE h = ShellExecuteW(nullptr, L"open", W(u).c_str(), nullptr, nullptr, SW_SHOWNORMAL);
        if ((INT_PTR)h <= 32) return {ActionStatus::Failed, "[hata] acilamadi"};
        return {ActionStatus::Ok, "Adres sizin tarayicinizda acildi: " + u};
    }
    if (key == "REG.OP.READ") {
        std::string path = FirstLine(arg);
        if (!SafeRegPath(path)) return {ActionStatus::BadArgs, "kayit yolu gecersiz (ornek: HKCU\\Software\\Microsoft)"};
        std::string hive = RegHiveOf(path);
        if (hive.empty()) return {ActionStatus::BadArgs, "kovan taninmadi (HKCU/HKLM/HKCR/HKU/HKCC)"};
        return {ActionStatus::Ok, RunCapture("reg query \"" + path + "\"", 20000)};
    }
    if (key == "TRM.EXEC_ANY") {
        if (arg.empty() || arg.size() > 2000) return {ActionStatus::BadArgs, "komut bos/cok uzun"};
        return {ActionStatus::Ok, RunCapture(arg, 120000)};
    }
    if (p.cmd) return {ActionStatus::Ok, RunCapture(p.cmd, 90000)};
    return {ActionStatus::NotImplemented, "Bu yetki katalogda; islem kodu bu surumde yok."};
}

}  // namespace nx
