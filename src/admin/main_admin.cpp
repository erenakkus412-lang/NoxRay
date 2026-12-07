// NEXORA Admin ("Yonetici") - uzaktan yardim konsolu
// Bu program yalnizca yonetilen tarafin EKRANDA onayladigi yetkilerle calisir.
#include <windows.h>
#include <commctrl.h>
#include <objbase.h>
#include <shellapi.h>
#include <ole2.h>
#include <uxtheme.h>

#include <algorithm>
#include <set>
#include <atomic>
#include <cwctype>
#include <cstring>
#include <map>
#include <memory>
#include <mutex>
#include <thread>

using std::min;
using std::max;
#include <gdiplus.h>

#include "../common/consent.h"
#include "../common/permissions.h"
#include "../common/protocol.h"
#include "../common/securechannel.h"
#include "../common/uiutil.h"

#pragma comment(lib, "comctl32.lib")
#pragma comment(lib, "uxtheme.lib")
#pragma comment(lib, "gdiplus.lib")

using namespace nx;

static const UINT WM_A_UI = WM_APP + 1;     // genel yenileme
static const UINT WM_A_LOG = WM_APP + 2;    // lParam: std::wstring*
static const UINT WM_A_OUT = WM_APP + 3;    // lParam: std::wstring* (arac ciktisi)
static const UINT WM_A_FRAME = WM_APP + 4;  // yeni ekran karesi

enum { ID_CONNECT = 200, ID_DISCONNECT, ID_SCREEN, ID_CONTROL, ID_GOD, ID_SEND, ID_REQ_SEL, ID_REQ_VIS, ID_REQ_BASIC, ID_FILTER, ID_FIND,
       ID_RUN, ID_Q1, ID_Q2, ID_Q3, ID_Q4, ID_APPLYQ, ID_ACTSEL, ID_ASEARCH };

static HINSTANCE g_inst;
static HWND g_main, g_view;
static std::shared_ptr<Session> g_s;
static std::mutex g_sm;
static std::atomic<bool> g_conn{false}, g_ctrl{false}, g_streamOn{false};
static std::atomic<uint32_t> g_req{1};
static uint8_t g_grant[2048];  // 0 yok, 1 bir kez, 2 oturum, 3 sureli
static std::atomic<bool> g_god{false};
static std::atomic<int> g_hostRisk{0}, g_hostCount{0}, g_godLeft{0};
static std::string g_hostInfo;
static int g_hostW = 1920, g_hostH = 1080, g_hostMon = 1;
static HBITMAP g_frame = nullptr;
static std::mutex g_fm;
static int g_page = 0;
static float g_tabPos = 0.f;
static std::vector<HWND> g_pg[5];
static HFONT fBig, fMid, fSm, fBtn, fMono;
static HBITMAP g_logo, g_hdr;
static ULONG_PTR g_gdi;
static HWND eHost, ePort, eCode, eName, eChat, eReason, eArg, eOut, eLog, eFind, eFps, eQual, eScale, eMon;
static HWND cDur, cCat, cAct, cGodMin, lvPerm, chkCtrl;
static std::wstring g_statusText;
static std::vector<int> g_actIds;
static std::wstring g_logText;

static void Log(const std::wstring& s) {
    SYSTEMTIME t; GetLocalTime(&t);
    wchar_t b[32]; swprintf(b, 32, L"%02d:%02d:%02d  ", t.wHour, t.wMinute, t.wSecond);
    auto* p = new std::wstring(std::wstring(b) + s + L"\r\n");
    PostMessageW(g_main, WM_A_LOG, 0, (LPARAM)p);
}
static std::shared_ptr<Session> Cur() { std::lock_guard<std::mutex> lk(g_sm); return g_s; }
static bool SendMsg(Msg t, const Writer& w) {
    auto s = Cur();
    return s && s->send(t, w.b);
}

// ------------------------------------------------------------------ alma dongusu
static void SetFrame(const std::vector<uint8_t>& jpg) {
    HGLOBAL hg = GlobalAlloc(GMEM_MOVEABLE, jpg.size());
    memcpy(GlobalLock(hg), jpg.data(), jpg.size());
    GlobalUnlock(hg);
    IStream* st = nullptr;
    if (CreateStreamOnHGlobal(hg, TRUE, &st) != S_OK) { GlobalFree(hg); return; }
    HBITMAP hb = nullptr;
    {
        Gdiplus::Bitmap bm(st);
        if (bm.GetLastStatus() == Gdiplus::Ok) bm.GetHBITMAP(Gdiplus::Color(0, 0, 0), &hb);
    }
    st->Release();
    if (!hb) return;
    std::lock_guard<std::mutex> lk(g_fm);
    if (g_frame) DeleteObject(g_frame);
    g_frame = hb;
    PostMessageW(g_view, WM_A_FRAME, 0, 0);
}

static void Disconnected(const std::wstring& why) {
    g_conn = false; g_streamOn = false; g_god = false;
    memset(g_grant, 0, sizeof g_grant);
    { std::lock_guard<std::mutex> lk(g_sm); if (g_s) g_s->close(); g_s.reset(); }
    Log(L"Bağlantı kapandı: " + why);
    PostMessageW(g_main, WM_A_UI, 0, 0);
}

// ---- Karşıdan gelen resim/ses (base64) -> dosyaya kaydet, uzun metni kısalt, aç ----
static std::vector<uint8_t> B64Decode(const std::string& in) {
    std::vector<uint8_t> out;
    int val = 0, bits = -8;
    for (unsigned char c : in) {
        int d;
        if (c >= 'A' && c <= 'Z') d = c - 'A'; else if (c >= 'a' && c <= 'z') d = c - 'a' + 26; else if (c >= '0' && c <= '9') d = c - '0' + 52;
        else if (c == '+') d = 62; else if (c == '/') d = 63; else continue;
        val = (val << 6) | d; bits += 6;
        if (bits >= 0) { out.push_back((uint8_t)((val >> bits) & 0xFF)); bits -= 8; }
    }
    return out;
}

// txt içindeki JPEG_BASE64:/WAV_BASE64: bloklarını "alinan" klasörüne yazar, yerine dosya yolunu koyar. Kaydedilen dosyaları döndürür.
static std::vector<std::wstring> SaveMedia(std::string& txt) {
    std::vector<std::wstring> files;
    static int counter = 0;
    const char* tags[2] = {"JPEG_BASE64:", "WAV_BASE64:"};
    const wchar_t* exts[2] = {L".jpg", L".wav"};
    for (int k = 0; k < 2; ++k) {
        size_t pos;
        while ((pos = txt.find(tags[k])) != std::string::npos) {
            size_t b = pos + strlen(tags[k]), e = b;
            while (e < txt.size() && !isspace((unsigned char)txt[e])) ++e;
            std::vector<uint8_t> data = B64Decode(txt.substr(b, e - b));
            std::string repl = "[çözülemedi]";
            if (!data.empty()) {
                std::wstring dir = ExeDir() + L"alinan";
                CreateDirectoryW(dir.c_str(), nullptr);
                SYSTEMTIME st; GetLocalTime(&st);
                wchar_t nm[96];
                swprintf(nm, 96, L"\\nexora_%04d%02d%02d_%02d%02d%02d_%d", st.wYear, st.wMonth, st.wDay, st.wHour, st.wMinute, st.wSecond, ++counter);
                std::wstring path = dir + nm + exts[k];
                HANDLE f = CreateFileW(path.c_str(), GENERIC_WRITE, 0, nullptr, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, nullptr);
                if (f != INVALID_HANDLE_VALUE) {
                    DWORD wr = 0; WriteFile(f, data.data(), (DWORD)data.size(), &wr, nullptr); CloseHandle(f);
                    files.push_back(path);
                    repl = "[Kaydedildi: " + U8(path) + "]";
                }
            }
            txt.replace(pos, e - pos, repl);
        }
    }
    return files;
}

static void RecvLoop(std::shared_ptr<Session> s) {
    Msg t; std::vector<uint8_t> pl;
    while (s->alive() && s->recv(t, pl)) {
        try {
            Reader r(pl);
            switch (t) {
                case Msg::HelloOk: {
                    g_hostInfo = r.str(); std::string ver = r.str(); g_hostW = r.u16(); g_hostH = r.u16(); g_hostMon = r.u8();
                    g_conn = true;
                    Log(L"Bağlandı (onaylandı): " + W(g_hostInfo) + L"  [" + W(ver) + L"]");
                    PostMessageW(g_main, WM_A_UI, 0, 0);
                    break;
                }
                case Msg::PermResponse: {
                    int n = r.u16(), yes = 0;
                    for (int i = 0; i < n; ++i) { int id = r.u16(); int md = r.u8(); if (id < 2048) g_grant[id] = (uint8_t)md; if (md) ++yes; }
                    Log(L"Yetki cevabı: " + std::to_wstring(yes) + L" verildi / " + std::to_wstring(n - yes) + L" verilmedi");
                    {   // temel paket varsayılan: ekran izleme + tam fare + tam klavye -> bağlanır bağlanmaz otomatik başlat
                        const PermInfo* pv = PermByKey("SCR.VIEW");
                        const PermInfo* pm = PermByKey("INP.MOUSE");
                        const PermInfo* pk = PermByKey("INP.KEYBOARD");
                        if (pm && pk && g_grant[pm->id] && g_grant[pk->id]) {
                            g_ctrl = true;
                            if (chkCtrl) PostMessageW(chkCtrl, BM_SETCHECK, BST_CHECKED, 0);
                            Log(L"Tam fare ve klavye kontrolü açık.");
                        }
                        if (pv && g_grant[pv->id] && !g_streamOn) {
                            PostMessageW(g_main, WM_COMMAND, MAKEWPARAM(ID_SCREEN, BN_CLICKED), 0);
                            Log(L"Ekran izleme otomatik başlatıldı.");
                        }
                    }
                    PostMessageW(g_main, WM_A_UI, 0, 0);
                    break;
                }
                case Msg::GodResponse: {
                    int ok = r.u8(), mins = r.u16(); std::string msg = r.str();
                    g_god = ok != 0;
                    if (ok) { g_godLeft = mins * 60; Log(L"GOD MODE AÇILDI (" + std::to_wstring(mins) + L" dk)"); }
                    else { Log(L"God Mode verilmedi. " + W(msg)); MessageBoxW(g_main, (L"God Mode verilmedi.\r\n\r\n" + W(msg)).c_str(), L"NEXORA", MB_OK | MB_ICONINFORMATION); }
                    PostMessageW(g_main, WM_A_UI, 0, 0);
                    break;
                }
                case Msg::GodEnded: { g_god = false; memset(g_grant, 0, sizeof g_grant); Log(L"GOD MODE bitti: " + W(r.str())); PostMessageW(g_main, WM_A_UI, 0, 0); break; }
                case Msg::ScreenFrame: { r.u16(); r.u16(); auto j = r.bytes(); SetFrame(j); break; }
                case Msg::ActionResult: {
                    uint32_t id = r.u32(); int st = r.u8(); std::string txt = r.str();
                    static const wchar_t* sn[] = {L"TAMAM", L"REDDEDİLDİ", L"KODLANMADI", L"HATA", L"GEÇERSİZ ARGÜMAN"};
                    std::vector<std::wstring> saved = SaveMedia(txt);
                    { std::string fixed; fixed.reserve(txt.size() + 64);
                      for (size_t i = 0; i < txt.size(); ++i) { if (txt[i] == '\n' && (i == 0 || txt[i - 1] != '\r')) fixed.push_back('\r'); fixed.push_back(txt[i]); }
                      txt.swap(fixed); }
                    auto* o = new std::wstring(L"[#" + std::to_wstring(id) + L"] " + sn[st < 5 ? st : 3] + L"\r\n" + W(txt) + L"\r\n");
                    PostMessageW(g_main, WM_A_OUT, 0, (LPARAM)o);
                    if (!saved.empty()) {  // alınan resmi/sesi varsayılan programla aç
                        CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
                        ShellExecuteW(nullptr, L"open", saved.back().c_str(), nullptr, nullptr, SW_SHOWNORMAL);
                        CoUninitialize();
                    }
                    break;
                }
                case Msg::Chat: Log(L"Yönetilen: " + W(r.str())); break;
                case Msg::Status: g_hostCount = r.u16(); g_hostRisk = r.u8(); g_godLeft = r.u16(); PostMessageW(g_main, WM_A_UI, 0, 0); break;
                case Msg::Bye: Disconnected(W(r.str())); return;
                default: break;
            }
        } catch (...) { break; }
    }
    if (g_conn || Cur()) Disconnected(L"bağlantı koptu veya reddedildi (kod yanlış olabilir)");
    else PostMessageW(g_main, WM_A_UI, 0, 0);
}

static void DoConnect() {
    std::string host = U8(GetText(eHost)), code = NormalizeCode(U8(GetText(eCode))), name = U8(GetText(eName));
    int port = _wtoi(GetText(ePort).c_str());
    if (host.empty() || code.size() != 12) { MessageBoxW(g_main, L"Adres ve 12 haneli eşleşme kodu gerekli.", L"NEXORA", MB_ICONWARNING); return; }
    if (name.empty()) name = "Yönetici";
    Log(L"Bağlanılıyor: " + W(host) + L":" + std::to_wstring(port) + L"  (karşı tarafta onay bekleniyor…)");
    std::thread([=] {
        SOCKET c = NetConnect(host, (uint16_t)port);
        if (c == INVALID_SOCKET) { Log(L"Sunucuya ulaşılamadı."); return; }
        auto s = std::make_shared<Session>(c, false);
        if (!s->adminHandshake(code)) { Log(L"El sıkışma başarısız."); return; }
        { std::lock_guard<std::mutex> lk(g_sm); g_s = s; }
        Writer w; w.str(name); w.u16(1);
        if (!s->send(Msg::Hello, w.b)) { Disconnected(L"gönderilemedi"); return; }
        RecvLoop(s);
    }).detach();
}

// ------------------------------------------------------------------ eylemler
static void RequestPerms(const std::vector<int>& ids0, int durSel) {
    if (!g_conn) { MessageBoxW(g_main, L"Önce bağlanın.", L"NEXORA", MB_OK); return; }
    if (ids0.empty()) return;
    std::vector<int> ids;  // yalnızca-God yetkileri normal istekle verilmez: ayıkla ve nedenini söyle
    std::wstring godOnly;
    int nGod = 0;
    for (int id : ids0) {
        const PermInfo* p = PermById(id);
        if (p && (p->flags & PF_GODONLY) && !g_god) { if (nGod++ < 6) godOnly += L"\r\n• " + W(p->title); }
        else ids.push_back(id);
    }
    if (nGod) {
        std::wstring m = L"Şu yetkiler yalnızca GOD MODE'da verilir, normal istekle istenemez (" + std::to_wstring(nGod) + L" adet):" + godOnly +
                         (nGod > 6 ? L"\r\n• …" : L"") + L"\r\n\r\nBunun için önce God Mode istemelisiniz.";
        MessageBoxW(g_main, m.c_str(), L"NEXORA", MB_OK | MB_ICONINFORMATION);
    }
    if (ids.empty()) return;
    static const int secs[] = {0, 0, 900, 3600};
    Writer w;
    w.str(U8(GetText(eReason)));
    w.u32(secs[durSel < 0 ? 1 : durSel]);
    w.u16((uint16_t)ids.size());
    for (int id : ids) w.u16((uint16_t)id);
    SendMsg(Msg::PermRequest, w);
    Log(std::to_wstring(ids.size()) + L" yetki istendi; karşı tarafın onayı bekleniyor…");
}

static void RunAction(int permId, const std::string& arg) {
    if (!g_conn) { MessageBoxW(g_main, L"Önce bağlanın.", L"NEXORA", MB_OK); return; }
    Writer w; w.u32(g_req++); w.u16((uint16_t)permId); w.str(arg);
    SendMsg(Msg::Action, w);
}

static std::set<int> g_ticked;  // işaretli yetkiler — liste yenilense de (durum mesajı, yetki cevabı) işaretler kaybolmasın

static void FillList(bool keepScroll = false) {
    {   // mevcut satırların işaret durumunu hatırla
        int n0 = ListView_GetItemCount(lvPerm);
        for (int r = 0; r < n0; ++r) {
            LVITEMW q{LVIF_PARAM}; q.iItem = r; ListView_GetItem(lvPerm, &q);
            if (ListView_GetCheckState(lvPerm, r)) g_ticked.insert((int)q.lParam); else g_ticked.erase((int)q.lParam);
        }
    }
    int topIdx = keepScroll ? ListView_GetTopIndex(lvPerm) : 0;
    SendMessageW(lvPerm, WM_SETREDRAW, FALSE, 0);
    ListView_DeleteAllItems(lvPerm);
    int cat = (int)SendMessageW(cCat, CB_GETCURSEL, 0, 0) - 1;
    std::wstring q = GetText(eFind);
    for (auto& ch : q) ch = (wchar_t)towlower(ch);
    int row = 0;
    for (int i = 0; i < kPermCount; ++i) {
        const PermInfo& p = kPerms[i];
        if (cat >= 0 && p.category != cat) continue;
        std::wstring t = W(p.title), lo = t + L" " + W(p.key);
        for (auto& ch : lo) ch = (wchar_t)towlower(ch);
        if (!q.empty() && lo.find(q) == std::wstring::npos) continue;
        LVITEMW it{LVIF_TEXT | LVIF_PARAM | LVIF_IMAGE};
        it.iItem = row; it.pszText = (LPWSTR)t.c_str(); it.lParam = i; it.iImage = p.category;
        ListView_InsertItem(lvPerm, &it);
        std::wstring c = W(kCategories[p.category].name);
        ListView_SetItemText(lvPerm, row, 1, (LPWSTR)c.c_str());
        wchar_t rb[16]; swprintf(rb, 16, L"%%%d", p.risk);
        ListView_SetItemText(lvPerm, row, 2, rb);
        ListView_SetItemText(lvPerm, row, 3, (LPWSTR)(g_god ? L"GOD" : g_grant[i] ? L"Verildi" : L"—"));
        ListView_SetItemText(lvPerm, row, 4, (LPWSTR)((p.flags & PF_IMPL) ? L"Hazır" : L"Katalog"));
        if (g_ticked.count(i)) ListView_SetCheckState(lvPerm, row, TRUE);
        ++row;
    }
    if (keepScroll && row > 0) {
        int last = std::min(row - 1, topIdx + ListView_GetCountPerPage(lvPerm) - 1);
        ListView_EnsureVisible(lvPerm, last, FALSE);
    }
    SendMessageW(lvPerm, WM_SETREDRAW, TRUE, 0);
    InvalidateRect(lvPerm, nullptr, TRUE);
}

static std::vector<int> CheckedPerms(bool allVisible) {
    std::vector<int> v;
    int n = ListView_GetItemCount(lvPerm);
    for (int r = 0; r < n; ++r) {
        if (!allVisible && !ListView_GetCheckState(lvPerm, r)) continue;
        LVITEMW it{LVIF_PARAM}; it.iItem = r; ListView_GetItem(lvPerm, &it);
        v.push_back((int)it.lParam);
    }
    return v;
}

// Araçlar listesi: yalnızca VERİLMİŞ yetkiler (God Mode'da hepsi) + arama kutusuna göre süzülür.
static HWND eASearch;
static void FillActionCombo() {
    std::wstring q = eASearch ? GetText(eASearch) : L"";
    for (auto& ch : q) ch = (wchar_t)towlower(ch);
    int prevId = -1;
    { int sel = (int)SendMessageW(cAct, CB_GETCURSEL, 0, 0); if (sel >= 0 && sel < (int)g_actIds.size()) prevId = g_actIds[sel]; }
    std::vector<int> ids; std::vector<std::wstring> names;
    int granted = 0;
    for (int i = 0; i < kPermCount; ++i) {
        if (!(kPerms[i].flags & PF_IMPL)) continue;
        if (strncmp(kPerms[i].key, "INP.", 4) == 0 || strncmp(kPerms[i].key, "SCR.VIEW", 8) == 0 || strncmp(kPerms[i].key, "SES.", 4) == 0) continue;
        if (strncmp(kPerms[i].key, "FIL.LOC.", 8) == 0 || strncmp(kPerms[i].key, "REG.HIVE.", 9) == 0) continue;  // kapsam yetkileri tek başına çalıştırılmaz
        if (!g_god && !g_grant[i]) continue;  // yalnızca verilmiş yetkiler
        ++granted;
        std::wstring t = W(kPerms[i].key) + L" — " + W(kPerms[i].title);
        if (!q.empty()) { std::wstring lo = t; for (auto& ch : lo) ch = (wchar_t)towlower(ch); if (lo.find(q) == std::wstring::npos) continue; }
        ids.push_back(i); names.push_back(t);
    }
    if (ids != g_actIds) {  // yalnızca liste gerçekten değiştiyse yeniden doldur (açık liste kapanmasın)
        SendMessageW(cAct, CB_RESETCONTENT, 0, 0);
        for (auto& t : names) SendMessageW(cAct, CB_ADDSTRING, 0, (LPARAM)t.c_str());
        g_actIds = ids;
        int pos = 0;
        for (size_t k = 0; k < g_actIds.size(); ++k) if (g_actIds[k] == prevId) { pos = (int)k; break; }
        SendMessageW(cAct, CB_SETCURSEL, g_actIds.empty() ? -1 : pos, 0);
        HWND par = GetParent(cAct);
        if (par) SendMessageW(par, WM_COMMAND, MAKEWPARAM(ID_ACTSEL, CBN_SELCHANGE), 0);
    }
    if (HWND par = GetParent(cAct)) {
        std::wstring c = L"Verilmiş yetki: " + std::to_wstring(granted) + (g_god ? L" (God Mode)" : L"") + L"  ·  listelenen: " + std::to_wstring(g_actIds.size());
        SetWindowTextW(GetDlgItem(par, 9002), c.c_str());
    }
}

static void ShowPage(int p) {
    g_page = p;
    for (int i = 0; i < 5; ++i) for (HWND h : g_pg[i]) ShowWindow(h, i == p ? SW_SHOW : SW_HIDE);
    InvalidateRect(g_main, nullptr, TRUE);
}

static void Refresh() {
    bool c = g_conn;
    std::wstring s = c ? (g_god ? L"● BAĞLI — GOD MODE" : L"● Bağlı") : L"○ Bağlı değil";
    s += c ? L"  ·  " + W(g_hostInfo) + L"  ·  karşı tarafta aktif yetki " + std::to_wstring(g_hostCount.load()) + L"  ·  risk %" + std::to_wstring(g_hostRisk.load()) : L"";
    g_statusText = s;
    EnableWindow(GetDlgItem(g_main, ID_GOD), c);
    if (g_page == 1) FillList(true);
    if (cAct) FillActionCombo();
    InvalidateRect(g_main, nullptr, FALSE);
}

// ------------------------------------------------------------------ ekran gorunumu
static RECT ImageRect(HWND h) {
    RECT rc; GetClientRect(h, &rc);
    int cw = rc.right, ch = rc.bottom;
    double ar = (double)g_hostW / std::max(1, g_hostH);
    int w = cw, hh = (int)(cw / ar);
    if (hh > ch) { hh = ch; w = (int)(ch * ar); }
    int x = (cw - w) / 2, y = (ch - hh) / 2;
    return RECT{x, y, x + w, y + hh};
}
static bool ToNorm(HWND h, int px, int py, uint16_t& nx, uint16_t& ny) {
    RECT ir = ImageRect(h);
    if (px < ir.left || px > ir.right || py < ir.top || py > ir.bottom) return false;
    nx = (uint16_t)((long long)(px - ir.left) * 65535 / std::max<LONG>(1, ir.right - ir.left));
    ny = (uint16_t)((long long)(py - ir.top) * 65535 / std::max<LONG>(1, ir.bottom - ir.top));
    return true;
}
static void SendMouse(HWND h, int px, int py, uint8_t kind, int16_t wheel = 0) {
    if (!g_ctrl || !g_conn) return;
    uint16_t x, y;
    if (!ToNorm(h, px, py, x, y)) return;
    Writer w; w.u16(x); w.u16(y); w.u8(kind); w.i16(wheel);
    SendMsg(Msg::InputMouse, w);
}
static void SendKey(WPARAM vk, LPARAM l, bool up) {
    if (!g_ctrl || !g_conn) return;
    Writer w; w.u16((uint16_t)vk); w.u8((uint8_t)((up ? 1 : 0) | ((l & (1 << 24)) ? 2 : 0)));
    SendMsg(Msg::InputKey, w);
}

static LRESULT CALLBACK ViewProc(HWND h, UINT m, WPARAM w, LPARAM l) {
    static DWORD lastMove = 0;
    switch (m) {
        case WM_ERASEBKGND: return 1;
        case WM_A_FRAME: InvalidateRect(h, nullptr, FALSE); return 0;
        case WM_PAINT: {
            PAINTSTRUCT ps; HDC dc = BeginPaint(h, &ps);
            RECT rc; GetClientRect(h, &rc);
            HDC mem = CreateCompatibleDC(dc);
            HBITMAP bb = CreateCompatibleBitmap(dc, rc.right, rc.bottom);
            HGDIOBJ old = SelectObject(mem, bb);
            FillRectColor(mem, rc, RGB(8, 10, 14));
            HBITMAP fr = nullptr;
            { std::lock_guard<std::mutex> lk(g_fm); fr = g_frame; }
            if (fr) {
                std::lock_guard<std::mutex> lk(g_fm);
                RECT ir = ImageRect(h);
                DrawBitmap(mem, g_frame, ir.left, ir.top, ir.right - ir.left, ir.bottom - ir.top);
            } else {
                DrawBitmap(mem, g_logo, rc.right / 2 - 40, rc.bottom / 2 - 70, 80, 80);
                DrawTextW2(mem, g_conn ? L"“Ekranı başlat” ile görüntüyü isteyin" : L"Bağlanmak için adres ve eşleşme kodunu girin",
                           RECT{0, rc.bottom / 2 + 20, rc.right, rc.bottom / 2 + 50}, kDim, fMid, DT_CENTER | DT_SINGLELINE);
            }
            if (g_ctrl && g_conn) DrawTextW2(mem, L"KONTROL AÇIK", RECT{10, 8, 200, 28}, kWarn, fSm);
            BitBlt(dc, 0, 0, rc.right, rc.bottom, mem, 0, 0, SRCCOPY);
            SelectObject(mem, old); DeleteObject(bb); DeleteDC(mem);
            EndPaint(h, &ps);
            return 0;
        }
        case WM_LBUTTONDOWN: SetFocus(h); SetCapture(h); SendMouse(h, (short)LOWORD(l), (short)HIWORD(l), MK_LDOWN); return 0;
        case WM_LBUTTONUP: ReleaseCapture(); SendMouse(h, (short)LOWORD(l), (short)HIWORD(l), MK_LUP); return 0;
        case WM_RBUTTONDOWN: SetFocus(h); SendMouse(h, (short)LOWORD(l), (short)HIWORD(l), MK_RDOWN); return 0;
        case WM_RBUTTONUP: SendMouse(h, (short)LOWORD(l), (short)HIWORD(l), MK_RUP); return 0;
        case WM_MBUTTONDOWN: SendMouse(h, (short)LOWORD(l), (short)HIWORD(l), MK_MDOWN); return 0;
        case WM_MBUTTONUP: SendMouse(h, (short)LOWORD(l), (short)HIWORD(l), MK_MUP); return 0;
        case WM_LBUTTONDBLCLK: return 0;
        case WM_MOUSEMOVE: {
            DWORD now = GetTickCount();
            if (now - lastMove >= 16) { lastMove = now; SendMouse(h, (short)LOWORD(l), (short)HIWORD(l), MK_MOVE); }
            return 0;
        }
        case WM_MOUSEWHEEL: {
            POINT p{(short)LOWORD(l), (short)HIWORD(l)};
            ScreenToClient(h, &p);
            SendMouse(h, p.x, p.y, MK_WHEEL, (int16_t)(short)HIWORD(w));
            return 0;
        }
        case WM_GETDLGCODE: return DLGC_WANTALLKEYS;
        case WM_KEYDOWN: case WM_SYSKEYDOWN: SendKey(w, l, false); return 0;
        case WM_KEYUP: case WM_SYSKEYUP: SendKey(w, l, true); return 0;
        case WM_SYSCHAR: case WM_CHAR: return 0;
    }
    return DefWindowProcW(h, m, w, l);
}

// ------------------------------------------------------------------ ana pencere
static void Dark(HWND h) { SetWindowTheme(h, L"DarkMode_Explorer", nullptr); }

static LRESULT CALLBACK MainProc(HWND h, UINT m, WPARAM w, LPARAM l) {
    switch (m) {
        case WM_CTLCOLORSTATIC: case WM_CTLCOLOREDIT: case WM_CTLCOLORLISTBOX: case WM_CTLCOLORBTN: {
            HDC dc = (HDC)w; SetTextColor(dc, kText); SetBkColor(dc, kPanel2);
            static HBRUSH b = CreateSolidBrush(kPanel2);
            return (LRESULT)b;
        }
        case WM_ERASEBKGND: return 1;
        case WM_PAINT: {
            PAINTSTRUCT ps; HDC dc = BeginPaint(h, &ps);
            RECT rc; GetClientRect(h, &rc);
            HDC mem = CreateCompatibleDC(dc);
            int bh = (ps.rcPaint.bottom <= 130) ? 130 : rc.bottom;  // sadece başlık değiştiyse küçük arabellek (kasmayı önler)
            HBITMAP bmp = CreateCompatibleBitmap(dc, rc.right, bh);
            HGDIOBJ old = SelectObject(mem, bmp);
            { RECT fr_{0, 0, rc.right, bh}; FillRectColor(mem, fr_, kBg); }
            RECT hr{0, 0, rc.right, 76};
            FillRectColor(mem, hr, kPanel);
            TileBitmap(mem, g_hdr, hr);
            DrawHeaderFx(mem, rc.right, 76, 48, 38, g_god ? kGod : kAccent, g_conn || g_god);
            DrawBitmap(mem, g_logo, 20, 10, 56, 56);
            DrawTextW2(mem, L"NEXORA", RECT{88, 8, 400, 44}, kText, fBig);
            DrawTextW2(mem, L"Onaylı ve şeffaf uzaktan yardım — Yönetici konsolu  ·  Eren Taha Akkuş tarafından yapılmıştır", RECT{90, 44, rc.right - 20, 68}, kDim, fSm);
            static std::wstring permTab = L"Yetkiler (" + std::to_wstring(kPermCount) + L")";
            const wchar_t* tabs[] = {L"Bağlantı ve Ekran", permTab.c_str(), L"Araçlar", L"Günlük", L"Ayarlar"};
            for (int i = 0; i < 5; ++i) {
                RECT tr{24 + i * 170, 88, 24 + i * 170 + 164, 124};
                float near_ = std::max(0.f, 1.f - std::fabs(g_tabPos - (float)i));
                FillRectColor(mem, tr, LerpColor(kPanel, LerpColor(kPanel2, PaletteColor(i), 0.10f), near_));
                DrawTextW2(mem, tabs[i], tr, LerpColor(kDim, LerpColor(kText, PaletteColor(i), 0.35f), near_), fMid, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
            }
            {   // kayan alt çizgi
                NxGdipEnsure();
                Gdiplus::Graphics g(mem);
                g.SetSmoothingMode(Gdiplus::SmoothingModeAntiAlias);
                float ix = 24.f + g_tabPos * 170.f;
                COLORREF ac = g_god ? kGod : PalettePos(g_tabPos);
                FillRounded(g, ac, 70, ix + 6, 119.f, 152.f, 5.f, 2.f);
                FillRounded(g, ac, 255, ix + 10, 121.f, 144.f, 3.f, 1.5f);
            }
            DrawTextW2(mem, g_statusText, RECT{420, 16, rc.right - 24, 40}, g_god ? RGB(255, 140, 140) : (g_conn ? kGood : kDim), fSm, DT_RIGHT | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS);
            if (g_god) { RECT gr{rc.right - 220, 90, rc.right - 24, 122}; FillRectColor(mem, gr, kGod); DrawTextW2(mem, L"GOD MODE AKTİF", gr, RGB(255, 255, 255), fMid, DT_CENTER | DT_VCENTER | DT_SINGLELINE); }
            { int pw_ = ps.rcPaint.right - ps.rcPaint.left, ph_ = std::min<int>(ps.rcPaint.bottom, bh) - ps.rcPaint.top; if (pw_ > 0 && ph_ > 0) BitBlt(dc, ps.rcPaint.left, ps.rcPaint.top, pw_, ph_, mem, ps.rcPaint.left, ps.rcPaint.top, SRCCOPY); }
            SelectObject(mem, old); DeleteObject(bmp); DeleteDC(mem);
            EndPaint(h, &ps);
            return 0;
        }
        case WM_LBUTTONDOWN: {
            int x = (short)LOWORD(l), y = (short)HIWORD(l);
            if (y >= 88 && y < 124 && x >= 24) { int i = (x - 24) / 170; if (i < 5) { ShowPage(i); if (i == 1) FillList(); } }
            return 0;
        }
        case WM_COMMAND: {
            int id = LOWORD(w);
            switch (id) {
                case ID_CONNECT: DoConnect(); break;
                case ID_DISCONNECT: { Writer wr; wr.str("Yönetici bağlantıyı kapattı."); SendMsg(Msg::Bye, wr); Disconnected(L"yönetici kapattı"); break; }
                case ID_SCREEN: {
                    if (!g_conn) break;
                    if (!g_streamOn) {
                        Writer wr; wr.u8((uint8_t)_wtoi(GetText(eFps).c_str())); wr.u8((uint8_t)_wtoi(GetText(eQual).c_str()));
                        wr.u8((uint8_t)_wtoi(GetText(eScale).c_str())); wr.u8((uint8_t)std::max(1, _wtoi(GetText(eMon).c_str())));
                        SendMsg(Msg::ScreenStart, wr); g_streamOn = true;
                        SetWindowTextW(GetDlgItem(h, ID_SCREEN), L"Ekranı durdur");
                    } else {
                        Writer wr; SendMsg(Msg::ScreenStop, wr); g_streamOn = false;
                        SetWindowTextW(GetDlgItem(h, ID_SCREEN), L"Ekranı başlat");
                    }
                    break;
                }
                case ID_CONTROL: g_ctrl = SendMessageW(chkCtrl, BM_GETCHECK, 0, 0) == BST_CHECKED; InvalidateRect(g_view, nullptr, FALSE); break;
                case ID_GOD: {
                    if (!g_conn) break;
                    if (MessageBoxW(h, L"God Mode: karşı tarafa TAM ERİŞİM isteği gider.\r\nKarşı taraf ekranında KABUL yazarak onaylamalıdır.\r\nDevam edilsin mi?", L"God Mode isteği", MB_YESNO | MB_ICONWARNING) != IDYES) break;
                    static const int mins[] = {10, 30, 60, 120};
                    int sel = (int)SendMessageW(cGodMin, CB_GETCURSEL, 0, 0);
                    Writer wr; wr.u16((uint16_t)mins[sel < 0 ? 1 : sel]); wr.str(U8(GetText(eReason)));
                    SendMsg(Msg::GodRequest, wr);
                    Log(L"God Mode istendi; karşı tarafın onayı bekleniyor…");
                    break;
                }
                case ID_SEND: {
                    std::string t = U8(GetText(eChat));
                    if (t.empty() || !g_conn) break;
                    Writer wr; wr.str(t); SendMsg(Msg::Chat, wr);
                    Log(L"Siz: " + W(t)); SetWindowTextW(eChat, L"");
                    break;
                }
                case ID_REQ_SEL: RequestPerms(CheckedPerms(false), (int)SendMessageW(cDur, CB_GETCURSEL, 0, 0)); break;
                case ID_REQ_VIS: {
                    auto v = CheckedPerms(true);
                    if (v.size() > 80 && MessageBoxW(h, L"Çok sayıda yetki isteniyor. Karşı taraf tek tek işaretleyebilir. Devam?", L"NEXORA", MB_YESNO) != IDYES) break;
                    RequestPerms(v, (int)SendMessageW(cDur, CB_GETCURSEL, 0, 0)); break;
                }
                case ID_REQ_BASIC: {
                    std::vector<int> v; for (int i = 0; i < kPermCount; ++i) if (kPerms[i].flags & PF_BASIC) v.push_back(i);
                    RequestPerms(v, 1); break;
                }
                case ID_FILTER: if (HIWORD(w) == CBN_SELCHANGE) FillList(); break;
                case ID_FIND: if (HIWORD(w) == EN_CHANGE) FillList(); break;
                case ID_ASEARCH: if (HIWORD(w) == EN_CHANGE) FillActionCombo(); break;
                case ID_RUN: {
                    int sel = (int)SendMessageW(cAct, CB_GETCURSEL, 0, 0);
                    if (sel >= 0 && sel < (int)g_actIds.size()) RunAction(g_actIds[sel], U8(GetText(eArg)));
                    break;
                }
                case ID_ACTSEL:
                    if (HIWORD(w) == CBN_SELCHANGE) {
                        int sel = (int)SendMessageW(cAct, CB_GETCURSEL, 0, 0);
                        if (sel >= 0 && sel < (int)g_actIds.size()) {
                            const PermInfo* p = PermById(g_actIds[sel]);
                            std::wstring tip = W(p->desc) + L"  [Risk %" + std::to_wstring(p->risk) + L"]";
                            if (strncmp(p->key, "FIL.OP.", 7) == 0) tip += L"  Argüman (satır satır): 1) KONUM (örn. DESKTOP, DOCUMENTS)  2) konuma göre yol (liste için boş)  3) yazma için içerik.  Konum yetkisi de istenmelidir.";
                            else if (strcmp(p->key, "PRC.KILL") == 0) tip += L"  Argüman: PID";
                            else if (strncmp(p->key, "SVC.", 4) == 0) tip += L"  Argüman: servis adı";
                            else if (strcmp(p->key, "NET.PING") == 0 || strcmp(p->key, "NET.NSLOOKUP") == 0) tip += L"  Argüman: adres / alan adı";
                            else if (strcmp(p->key, "BRW.OPEN_URL") == 0) tip += L"  Argüman: https://... adresi";
                            else if (strncmp(p->key, "REG.OP.", 7) == 0) tip += L"  Argüman: HKCU\\Software\\Microsoft gibi tam yol. Kovan yetkisi de gerekir.";
                            else if (strncmp(p->key, "CHT.", 4) == 0 || strcmp(p->key, "CLP.WRITE_TEXT") == 0) tip += L"  Argüman: metin";
                            else if (strcmp(p->key, "TRM.EXEC_ANY") == 0) tip += L"  Argüman: komut. Karşı taraf, yetki isteğinde işaretlediyse her komut için ayrıca Evet/Hayır sorulur; işaretlemediyse yalnızca ekranda bildirilir.";
                            else if (strncmp(p->key, "FIL.", 4) == 0) tip += L"  Argüman: 1. satır KONUM (örn. DOCUMENTS), 2. satır yol; ayrıca FIL.LOC yetkisi gerekir.";
                            else if (strncmp(p->key, "REG.", 4) == 0) tip += L"  Argüman: HKCU\\... tam yol; kovan yetkisi de gerekir. Kalıcılık/güvenlik anahtarları reddedilir.";
                            else tip += L"  Argüman gerekiyorsa, boş gönderince karşı taraf doğru biçimi hata mesajında söyler. Yıkıcı işlemlerde karşı tarafta ayrıca Evet/Hayır sorulur.";
                            SetWindowTextW(GetDlgItem(h, 9001), tip.c_str());
                        } else SetWindowTextW(GetDlgItem(h, 9001), g_actIds.empty() ? L"Listede yetki yok. Yetki verilmemiş olabilir (Yetkiler sekmesinden isteyin) ya da aramaya uyan yok." : L"");
                    }
                    break;
                case ID_Q1: case ID_Q2: case ID_Q3: case ID_Q4: {
                    const char* k = id == ID_Q1 ? "SYS.SYSTEMINFO" : id == ID_Q2 ? "PRC.LIST" : id == ID_Q3 ? "NET.IPCONFIG" : "FIL.OP.LIST";
                    if (const PermInfo* p = PermByKey(k)) RunAction(p->id, id == ID_Q4 ? "DESKTOP\n" : "");
                    break;
                }
            }
            return 0;
        }
        case WM_TIMER:
            if (w == 2) {
                AnimStep(g_tabPos, (float)g_page);
                if (!IsIconic(h)) { RECT ar{0, 0, 4000, 130}; InvalidateRect(h, &ar, FALSE); }
            }
            return 0;
        case WM_A_UI: Refresh(); return 0;
        case WM_A_LOG: {
            auto* p = (std::wstring*)l;
            g_logText += *p; delete p;
            if (g_logText.size() > 200000) g_logText.erase(0, 50000);
            SetWindowTextW(eLog, g_logText.c_str());
            SendMessageW(eLog, EM_LINESCROLL, 0, 100000);
            return 0;
        }
        case WM_A_OUT: {
            auto* p = (std::wstring*)l;
            std::wstring cur = GetText(eOut);
            cur = *p + L"\r\n" + cur;
            if (cur.size() > 400000) cur.resize(400000);
            SetWindowTextW(eOut, cur.c_str());
            delete p;
            if (g_page != 2) ShowPage(2);
            return 0;
        }
        case WM_SIZE: if (g_view) { RECT rc; GetClientRect(h, &rc); SetWindowPos(g_view, nullptr, 300, 136, rc.right - 316, rc.bottom - 150, SWP_NOZORDER); } return 0;
        case WM_DESTROY:
            if (auto s = Cur()) { Writer wr; wr.str("Yönetici programı kapattı."); s->send(Msg::Bye, wr.b); s->close(); }
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(h, m, w, l);
}

static void BuildUi(HWND h) {
    RECT rc; GetClientRect(h, &rc);
    int cw = rc.right, ch = rc.bottom;
    auto add = [&](int page, HWND c) { g_pg[page].push_back(c); return c; };
    // --- Sayfa 0
    int y = 138, x = 24, lw = 255;
    (void)y;
    y = 158;
    add(0, MakeCtl(h, L"STATIC", L"Adres (IP):", SS_LEFT, x, y, lw, 18, 0, fSm));
    eHost = add(0, MakeCtl(h, L"EDIT", L"127.0.0.1", ES_AUTOHSCROLL | WS_BORDER, x, y + 20, 170, 26, 0, fSm));
    ePort = add(0, MakeCtl(h, L"EDIT", L"47731", ES_NUMBER | WS_BORDER, x + 180, y + 20, 75, 26, 0, fSm));
    y += 54;
    add(0, MakeCtl(h, L"STATIC", L"Eşleşme kodu (karşı taraftaki 12 hane):", SS_LEFT, x, y, lw, 18, 0, fSm));
    eCode = add(0, MakeCtl(h, L"EDIT", L"", ES_AUTOHSCROLL | WS_BORDER, x, y + 20, lw, 26, 0, fMono));
    y += 54;
    add(0, MakeCtl(h, L"STATIC", L"Adınız (karşı tarafta görünür):", SS_LEFT, x, y, lw, 18, 0, fSm));
    eName = add(0, MakeCtl(h, L"EDIT", L"Yönetici", ES_AUTOHSCROLL | WS_BORDER, x, y + 20, lw, 26, 0, fSm));
    y += 56;
    add(0, MakeCtl(h, L"BUTTON", L"Bağlan", BS_PUSHBUTTON, x, y, 124, 34, ID_CONNECT, fBtn));
    add(0, MakeCtl(h, L"BUTTON", L"Bağlantıyı kes", BS_PUSHBUTTON, x + 131, y, 124, 34, ID_DISCONNECT, fBtn));
    y += 44;
    add(0, MakeCtl(h, L"BUTTON", L"Ekranı başlat", BS_PUSHBUTTON, x, y, lw, 34, ID_SCREEN, fBtn));
    y += 40;
    chkCtrl = add(0, MakeCtl(h, L"BUTTON", L"Fare/klavye kontrolü (yetki gerekir)", BS_AUTOCHECKBOX, x, y, lw, 24, ID_CONTROL, fSm));
    y += 30;
    add(0, MakeCtl(h, L"BUTTON", L"Temel yetkileri iste", BS_PUSHBUTTON, x, y, lw, 30, ID_REQ_BASIC, fBtn));
    y += 38;
    add(0, MakeCtl(h, L"STATIC", L"Sebep (karşı tarafa gösterilir):", SS_LEFT, x, y, lw, 18, 0, fSm));
    eReason = add(0, MakeCtl(h, L"EDIT", L"Uzaktan destek", ES_AUTOHSCROLL | WS_BORDER, x, y + 20, lw, 26, 0, fSm));
    y += 54;
    cGodMin = add(0, MakeCtl(h, L"COMBOBOX", L"", CBS_DROPDOWNLIST, x, y, 110, 120, 0, fSm));
    for (const wchar_t* s : {L"10 dk", L"30 dk", L"1 saat", L"2 saat"}) SendMessageW(cGodMin, CB_ADDSTRING, 0, (LPARAM)s);
    SendMessageW(cGodMin, CB_SETCURSEL, 1, 0);
    HWND god = add(0, MakeCtl(h, L"BUTTON", L"GOD MODE iste", BS_PUSHBUTTON, x + 118, y - 4, 137, 32, ID_GOD, fBtn));
    (void)god;
    g_view = CreateWindowExW(WS_EX_CLIENTEDGE, L"NexoraScreen", L"", WS_CHILD | WS_VISIBLE | WS_TABSTOP, 300, 136, cw - 316, ch - 150, h, nullptr, g_inst, nullptr);
    add(0, g_view);
    // sohbet (sayfa 0 alt)
    // --- Sayfa 1 : yetkiler
    add(1, MakeCtl(h, L"STATIC", L"Kategori:", SS_LEFT, 24, 140, 70, 22, 0, fSm));
    cCat = add(1, MakeCtl(h, L"COMBOBOX", L"", CBS_DROPDOWNLIST | WS_VSCROLL, 96, 136, 220, 320, ID_FILTER, fSm));
    SendMessageW(cCat, CB_ADDSTRING, 0, (LPARAM)L"(Tümü)");
    for (int i = 0; i < kCategoryCount; ++i) SendMessageW(cCat, CB_ADDSTRING, 0, (LPARAM)W(kCategories[i].name).c_str());
    SendMessageW(cCat, CB_SETCURSEL, 0, 0);
    add(1, MakeCtl(h, L"STATIC", L"Ara:", SS_LEFT, 336, 140, 40, 22, 0, fSm));
    eFind = add(1, MakeCtl(h, L"EDIT", L"", ES_AUTOHSCROLL | WS_BORDER, 376, 136, 220, 26, ID_FIND, fSm));
    add(1, MakeCtl(h, L"STATIC", L"Süre:", SS_LEFT, 620, 140, 40, 22, 0, fSm));
    cDur = add(1, MakeCtl(h, L"COMBOBOX", L"", CBS_DROPDOWNLIST, 664, 136, 170, 120, 0, fSm));
    for (const wchar_t* s : {L"Bir kez", L"Oturum boyunca", L"15 dakika", L"1 saat"}) SendMessageW(cDur, CB_ADDSTRING, 0, (LPARAM)s);
    SendMessageW(cDur, CB_SETCURSEL, 1, 0);
    lvPerm = CreateWindowExW(0, WC_LISTVIEWW, L"", WS_CHILD | WS_VISIBLE | LVS_REPORT | LVS_SHOWSELALWAYS | WS_BORDER, 24, 172, cw - 48, ch - 172 - 64, h, nullptr, g_inst, nullptr);
    SendMessageW(lvPerm, WM_SETFONT, (WPARAM)fSm, TRUE);
    ListView_SetExtendedListViewStyle(lvPerm, LVS_EX_CHECKBOXES | LVS_EX_FULLROWSELECT | LVS_EX_DOUBLEBUFFER | LVS_EX_GRIDLINES);
    if (HIMAGELIST il = LoadCategoryImages()) ListView_SetImageList(lvPerm, il, LVSIL_SMALL);
    ListView_SetBkColor(lvPerm, kPanel); ListView_SetTextBkColor(lvPerm, kPanel); ListView_SetTextColor(lvPerm, kText);
    Dark(lvPerm);
    LVCOLUMNW col{LVCF_TEXT | LVCF_WIDTH};
    col.pszText = (LPWSTR)L"Yetki"; col.cx = 380; ListView_InsertColumn(lvPerm, 0, &col);
    col.pszText = (LPWSTR)L"Kategori"; col.cx = 190; ListView_InsertColumn(lvPerm, 1, &col);
    col.pszText = (LPWSTR)L"Risk"; col.cx = 70; ListView_InsertColumn(lvPerm, 2, &col);
    col.pszText = (LPWSTR)L"Durum"; col.cx = 100; ListView_InsertColumn(lvPerm, 3, &col);
    col.pszText = (LPWSTR)L"Kod"; col.cx = 90; ListView_InsertColumn(lvPerm, 4, &col);
    add(1, lvPerm);
    add(1, MakeCtl(h, L"BUTTON", L"İşaretlileri iste", BS_PUSHBUTTON, 24, ch - 52, 170, 36, ID_REQ_SEL, fBtn));
    add(1, MakeCtl(h, L"BUTTON", L"Listelenenlerin hepsini iste", BS_PUSHBUTTON, 204, ch - 52, 240, 36, ID_REQ_VIS, fBtn));
    add(1, MakeCtl(h, L"STATIC", L"Verilen yetkiyi “Araçlar” sekmesinden kullanın.", SS_LEFT, 460, ch - 44, 500, 22, 0, fSm));
    // --- Sayfa 2 : araclar
    add(2, MakeCtl(h, L"STATIC", L"Ara:", SS_LEFT, 24, 140, 60, 22, 0, fSm));
    eASearch = add(2, MakeCtl(h, L"EDIT", L"", ES_AUTOHSCROLL | WS_BORDER, 84, 136, 360, 26, ID_ASEARCH, fSm));
    add(2, MakeCtl(h, L"STATIC", L"", SS_LEFT, 460, 140, cw - 460 - 24, 22, 9002, fSm));
    add(2, MakeCtl(h, L"STATIC", L"Eylem:", SS_LEFT, 24, 180, 60, 22, 0, fSm));
    cAct = add(2, MakeCtl(h, L"COMBOBOX", L"", CBS_DROPDOWNLIST | WS_VSCROLL, 84, 176, cw - 24 - 84 - 150, 400, ID_ACTSEL, fSm));
    add(2, MakeCtl(h, L"BUTTON", L"Çalıştır", BS_DEFPUSHBUTTON, cw - 24 - 130, 174, 130, 30, ID_RUN, fBtn));
    add(2, MakeCtl(h, L"STATIC", L"Argüman:", SS_LEFT, 24, 216, 60, 22, 0, fSm));
    eArg = add(2, MakeCtl(h, L"EDIT", L"", ES_AUTOHSCROLL | WS_BORDER, 84, 212, cw - 24 - 84, 26, 0, fSm));
    HWND tip = MakeCtl(h, L"STATIC", L"", SS_LEFT, 24, 244, cw - 48, 36, 9001, fSm);
    add(2, tip);
    add(2, MakeCtl(h, L"BUTTON", L"Sistem özeti", BS_PUSHBUTTON, 24, 284, 150, 28, ID_Q1, fSm));
    add(2, MakeCtl(h, L"BUTTON", L"Süreçler", BS_PUSHBUTTON, 184, 284, 150, 28, ID_Q2, fSm));
    add(2, MakeCtl(h, L"BUTTON", L"IP yapılandırması", BS_PUSHBUTTON, 344, 284, 150, 28, ID_Q3, fSm));
    add(2, MakeCtl(h, L"BUTTON", L"Masaüstü dosyaları", BS_PUSHBUTTON, 504, 284, 160, 28, ID_Q4, fSm));
    eOut = add(2, MakeCtl(h, L"EDIT", L"", ES_MULTILINE | ES_READONLY | ES_AUTOVSCROLL | WS_VSCROLL | WS_BORDER, 24, 322, cw - 48, ch - 322 - 16, 0, fMono));
    SendMessageW(eOut, EM_SETLIMITTEXT, 2000000, 0);
    // --- Sayfa 3 : gunluk + sohbet
    eLog = add(3, MakeCtl(h, L"EDIT", L"", ES_MULTILINE | ES_READONLY | ES_AUTOVSCROLL | WS_VSCROLL | WS_BORDER, 24, 138, cw - 48, ch - 138 - 64, 0, fMono));
    SendMessageW(eLog, EM_SETLIMITTEXT, 2000000, 0);
    eChat = add(3, MakeCtl(h, L"EDIT", L"", ES_AUTOHSCROLL | WS_BORDER, 24, ch - 48, cw - 48 - 130, 30, 0, fSm));
    add(3, MakeCtl(h, L"BUTTON", L"Sohbete gönder", BS_PUSHBUTTON, cw - 24 - 120, ch - 50, 120, 32, ID_SEND, fBtn));
    // --- Sayfa 4 : ayarlar
    int sy = 146;
    auto lab = [&](const wchar_t* t, int yy) { add(4, MakeCtl(h, L"STATIC", t, SS_LEFT, 24, yy + 4, 300, 22, 0, fSm)); };
    lab(L"Ekran FPS (1-30):", sy); eFps = add(4, MakeCtl(h, L"EDIT", L"15", ES_NUMBER | WS_BORDER, 330, sy, 70, 26, 0, fSm)); sy += 38;
    lab(L"JPEG kalitesi (10-95):", sy); eQual = add(4, MakeCtl(h, L"EDIT", L"60", ES_NUMBER | WS_BORDER, 330, sy, 70, 26, 0, fSm)); sy += 38;
    lab(L"Ölçek % (20-100):", sy); eScale = add(4, MakeCtl(h, L"EDIT", L"70", ES_NUMBER | WS_BORDER, 330, sy, 70, 26, 0, fSm)); sy += 38;
    lab(L"Monitör no (1=ana):", sy); eMon = add(4, MakeCtl(h, L"EDIT", L"1", ES_NUMBER | WS_BORDER, 330, sy, 70, 26, 0, fSm)); sy += 50;
    add(4, MakeCtl(h, L"STATIC", L"Bu ayarlar bir sonraki “Ekranı başlat” ile uygulanır.\r\nSabit çözünürlük: karşı tarafın 1. monitörü. Klavye, fiziksel tuşları iletir (karşı tarafın klavye düzeni geçerlidir).",
                   SS_LEFT, 24, sy, cw - 48, 60, 0, fSm));
    for (int i = 0; i < 5; ++i) for (HWND c : g_pg[i]) if (c != g_view && c != lvPerm) Dark(c);
    FillActionCombo();
    SendMessage(h, WM_COMMAND, MAKEWPARAM(ID_ACTSEL, CBN_SELCHANGE), 0);
    ShowPage(0);
}

int WINAPI wWinMain(HINSTANCE hi, HINSTANCE, LPWSTR, int) {
    g_inst = hi;
    INITCOMMONCONTROLSEX ic{sizeof ic, ICC_LISTVIEW_CLASSES | ICC_BAR_CLASSES | ICC_STANDARD_CLASSES};
    InitCommonControlsEx(&ic);
    NetInit();
    Gdiplus::GdiplusStartupInput gi;
    Gdiplus::GdiplusStartup(&g_gdi, &gi, nullptr);
    fBig = MakeFont(34, true); fMid = MakeFont(16, true); fSm = MakeFont(14); fBtn = MakeFont(15, true); fMono = MakeFont(13, false, L"Consolas");
    g_logo = LoadAsset(L"logo_64.bmp"); g_hdr = LoadAsset(L"tex_header.bmp");

    WNDCLASSW vw{};
    vw.lpfnWndProc = ViewProc; vw.hInstance = hi; vw.lpszClassName = L"NexoraScreen"; vw.hCursor = LoadCursor(nullptr, IDC_CROSS);
    RegisterClassW(&vw);
    WNDCLASSW wc{};
    wc.lpfnWndProc = MainProc; wc.hInstance = hi; wc.lpszClassName = L"NexoraAdmin"; wc.hCursor = LoadCursor(nullptr, IDC_ARROW);
    HICON ico = LoadAssetIcon(L"nexora.ico", 32);
    wc.hIcon = ico ? ico : LoadIcon(nullptr, IDI_APPLICATION);
    RegisterClassW(&wc);
    g_main = CreateWindowExW(0, L"NexoraAdmin", L"NEXORA Admin — Yönetici konsolu  ·  Eren Taha Akkuş", WS_OVERLAPPEDWINDOW | WS_CLIPCHILDREN, CW_USEDEFAULT, CW_USEDEFAULT, 1280, 800, nullptr, nullptr, hi, nullptr);
    BuildUi(g_main);
    SetTimer(g_main, 2, 33, nullptr);  // baslik isigi + kayan sekme animasyonu
    ShowWindow(g_main, SW_SHOWNORMAL);
    UpdateWindow(g_main);
    Log(L"NEXORA Admin hazır. Karşı taraftaki Host programının gösterdiği 12 haneli kodu girin.");
    MSG msg;
    while (GetMessageW(&msg, nullptr, 0, 0)) { TranslateMessage(&msg); DispatchMessageW(&msg); }
    Gdiplus::GdiplusShutdown(g_gdi);
    return 0;
}
