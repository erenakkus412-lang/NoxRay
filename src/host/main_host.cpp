// NEXORA Host ("Yonetilen" taraf) - ana program
// Her baglanti: eslesme kodu + ekranda onay + sabit seffaf panel + PANIK. Gizli mod YOK.
#include <windows.h>
#include <commctrl.h>
#include <shellapi.h>
#include <uxtheme.h>

#include <atomic>
#include <chrono>
#include <cwctype>
#include <cstring>
#include <map>
#include <sstream>
#include <memory>
#include <mutex>
#include <thread>

#include "../common/consent.h"
#include "../common/permissions.h"
#include "../common/protocol.h"
#include "../common/securechannel.h"
#include "../common/uiutil.h"
#include "consent_dialog.h"
#include "handlers.h"
#include "overlay.h"
#include "settings.h"

#pragma comment(lib, "comctl32.lib")
#pragma comment(lib, "uxtheme.lib")

using namespace nx;

// ----------------------------------------------------------------- global durum
static const UINT WM_NX_CONSENT = WM_APP + 110;  // lParam: ConsentReq*
static const UINT WM_NX_GODREQ  = WM_APP + 111;  // lParam: GodReq*
static const UINT WM_NX_REFRESH = WM_APP + 112;
static const UINT WM_NX_KEY123  = WM_APP + 113;
static const UINT WM_NX_HOOK    = WM_APP + 114;  // wParam: 1 ac, 0 kapat
static const UINT WM_TRAYICON   = WM_APP + 115;

struct ConsentReq { std::string admin, ip, reason; std::vector<int> ids; ConsentResult res; };
struct GodReq { std::string admin, ip, reason; int minutes; GodResult res; };

static std::atomic<bool> g_cmdAskEach{true};  // komut calistirma izinlerinde: her komut icin ayrica Evet/Hayir sorulsun mu
static bool HasCmdPerm(const std::vector<int>& ids) {
    for (int id : ids) { const PermInfo* p = PermById(id); if (p && strncmp(p->key, "TRM.", 4) == 0) return true; }
    return false;
}

static HINSTANCE g_inst;
static HWND g_main;
static HostSettings S;
static ConsentManager CM;
static Overlay OV;
static std::atomic<bool> g_run{true}, g_listening{false};
static std::mutex g_sessMu;
static std::shared_ptr<Session> g_sess;
static std::string g_code, g_adminName, g_adminIp;
static std::mutex g_codeMu;
static std::atomic<bool> g_inSession{false};
static std::atomic<bool> g_streaming{false};
static std::atomic<int> g_fps{15}, g_quality{60}, g_scale{70}, g_monitor{1};
static DWORD g_sessionStart = 0;
static std::atomic<ULONGLONG> g_sessEnd{0};          // SES.SCHEDULE/EXTEND: oturumun otomatik bitis zamani (0 = yok)
static std::atomic<int> g_reconnectMin{0};           // SES.RECONNECT: kopmada kodun korunacagi dakika
static std::atomic<ULONGLONG> g_codeKeepUntil{0};
static std::atomic<bool> g_panicEnd{false};
static std::atomic<unsigned long long> g_actions{0}; // oturumdaki islem sayisi (SES.STATS)
static std::atomic<int> g_failCount{0};
static std::atomic<DWORD> g_lockUntil{0};
static HHOOK g_hook = nullptr;
static bool g_prevGod = false;
static int g_page = 0;
static float g_tabPos = 0.f;
static HFONT fBig, fMid, fSm, fBtn, fMono;
static HBITMAP g_logo, g_bg;
static std::vector<HWND> g_pageCtl[4];
static HWND g_listPerm, g_editLog, g_cbPos, g_trackOp, g_edPort, g_edMax, g_edIps, g_cbCat, g_edFind;
static HWND g_chk[6], g_btnListen, g_btnPanic, g_btnNew, g_btnKick, g_btnSaveSet, g_btnSavePerm;
static NOTIFYICONDATAW g_nid;
enum { ID_LISTEN = 200, ID_NEWCODE, ID_KICK, ID_PANICBTN, ID_SAVESET, ID_SAVEPERM, ID_BLOCKCRIT, ID_CLEARBLK, ID_FILTER, ID_FIND, ID_REFLOG, ID_SAVELOG, ID_FWADD, ID_FWDEL, ID_CHK0 = 300 };

static int PID(const char* key) { const PermInfo* p = PermByKey(key); return p ? p->id : -1; }
static std::string Trunc(const std::string& s, size_t n) { return s.size() > n ? s.substr(0, n) : s; }

static std::string CodePretty() {
    std::lock_guard<std::mutex> lk(g_codeMu);
    if (g_code.size() != 12) return g_code;
    return g_code.substr(0, 4) + "-" + g_code.substr(4, 4) + "-" + g_code.substr(8, 4);
}
static void NewCode() { std::lock_guard<std::mutex> lk(g_codeMu); g_code = NewPairingCode(); }

static bool IpAllowed(const std::string& ip) {
    if (S.allowedIps.empty()) return true;
    std::string list = "," + S.allowedIps + ",";
    return list.find("," + ip + ",") != std::string::npos;
}

// ----------------------------------------------------------------- 1-2-3 koruma kancasi
// Yalnizca God Mode acikken kurulur. Hicbir tus KAYDEDILMEZ; sadece 1-2-3 sirasi aranir.
// Enjekte (uzaktan) tuslar yok sayilir: sadece fiziksel klavye God Mode'u kapatabilir.
// Güvenlik duvarı kuralı: kullanıcı kendi isteğiyle basar, Windows'un YÖNETİCİ ONAYI (UAC) penceresi çıkar.
// Kural yalnızca bu program + dinleme portu + YEREL AĞ (remoteip=localsubnet) içindir; internete açmaz.
static void FirewallRule(HWND owner, bool add) {
    wchar_t exe[MAX_PATH] = L"";
    GetModuleFileNameW(nullptr, exe, MAX_PATH);
    std::wstring port = std::to_wstring(S.port);
    std::wstring del = L"netsh advfirewall firewall delete rule name=\"NEXORA Host\" >nul 2>&1";
    std::wstring cmd = del;
    if (add) {
        if (MessageBoxW(owner,
                (L"Windows güvenlik duvarına TEK BİR kural eklenecek:\r\n\r\n• Program: " + std::wstring(exe) + L"\r\n• Port: " + port +
                 L" (TCP, gelen)\r\n• Yalnızca YEREL AĞDAN gelen bağlantılar (internetten değil)\r\n\r\n"
                 L"Bu, güvenlik duvarını kapatmaz. Windows yönetici onayı soracak. Devam edilsin mi?").c_str(),
                L"NEXORA — Güvenlik duvarı izni", MB_YESNO | MB_ICONQUESTION) != IDYES) return;
        cmd += L" & netsh advfirewall firewall add rule name=\"NEXORA Host\" dir=in action=allow protocol=TCP localport=" + port +
               L" program=\"" + exe + L"\" profile=any remoteip=localsubnet";
    }
    std::wstring args = L"/c " + cmd;
    SHELLEXECUTEINFOW sei{sizeof sei};
    sei.fMask = SEE_MASK_NOCLOSEPROCESS | SEE_MASK_NOASYNC;
    sei.hwnd = owner; sei.lpVerb = L"runas"; sei.lpFile = L"cmd.exe"; sei.lpParameters = args.c_str(); sei.nShow = SW_HIDE;
    if (!ShellExecuteExW(&sei)) { MessageBoxW(owner, L"Yönetici onayı verilmedi, hiçbir şey değişmedi.", L"NEXORA", MB_OK | MB_ICONINFORMATION); return; }
    DWORD code = 1;
    if (sei.hProcess) { WaitForSingleObject(sei.hProcess, 15000); GetExitCodeProcess(sei.hProcess, &code); CloseHandle(sei.hProcess); }
    if (add) MessageBoxW(owner, code == 0 ? L"Güvenlik duvarı izni eklendi. Yönetici tarafı artık yerel ağdan bağlanabilir." : L"Kural eklenemedi.", L"NEXORA", MB_OK | MB_ICONINFORMATION);
    else MessageBoxW(owner, L"Güvenlik duvarı izni kaldırıldı.", L"NEXORA", MB_OK | MB_ICONINFORMATION);
}

static LRESULT CALLBACK KbHook(int code, WPARAM w, LPARAM l) {
    if (code == HC_ACTION && (w == WM_KEYDOWN || w == WM_SYSKEYDOWN)) {
        auto* kb = (KBDLLHOOKSTRUCT*)l;
        if (!(kb->flags & (LLKHF_INJECTED | LLKHF_LOWER_IL_INJECTED))) {
            static int seq = 0;
            static DWORD last = 0;
            DWORD now = GetTickCount();
            if (now - last > 3000) seq = 0;
            last = now;
            int d = -1;
            if (kb->vkCode >= '1' && kb->vkCode <= '3') d = kb->vkCode - '0';
            else if (kb->vkCode >= VK_NUMPAD1 && kb->vkCode <= VK_NUMPAD3) d = kb->vkCode - VK_NUMPAD0;
            if (d == seq + 1) {
                if (++seq == 3) { seq = 0; PostMessageW(g_main, WM_NX_KEY123, 0, 0); }
            } else {
                seq = (d == 1) ? 1 : 0;
            }
        }
    }
    return CallNextHookEx(nullptr, code, w, l);
}

// ----------------------------------------------------------------- oturum yardimcilari
static std::shared_ptr<Session> CurSess() { std::lock_guard<std::mutex> lk(g_sessMu); return g_sess; }

static void EndSession(const std::string& note, bool tellPeer = true) {
    auto s = CurSess();
    if (s && tellPeer) {
        Writer w; w.str(note);
        s->send(Msg::Bye, w.b);
    }
    if (s) s->close();
}

static void DoPanic() {
    g_panicEnd = true;
    g_reconnectMin = 0;
    CM.panic();
    EndSession("PANİK: yönetilen taraf bağlantıyı acil olarak kesti.");
    NewCode();
    OV.toast("PANİK uygulandı", 2);
    if (S.stopListenAfterPanic) g_listening = false;
    PostMessageW(g_main, WM_NX_REFRESH, 0, 0);
}

// ----------------------------------------------------------------- ekran akisi
static void ScreenThread(std::shared_ptr<Session> s) {
    int viewId = PID("SCR.VIEW");
    while (s->alive() && g_inSession) {
        ULONGLONG endAt = g_sessEnd.load();
        if (endAt && GetTickCount64() >= endAt) {
            g_sessEnd = 0;
            OV.toast("Zamanlı oturum süresi doldu: bağlantı kapatılıyor", 1);
            EndSession("Zamanlı oturum süresi doldu.");
            break;
        }
        int fps = std::max(1, std::min(30, g_fps.load()));
        if (g_streaming && CM.has(viewId)) {
            std::vector<uint8_t> jpg;
            int w = 0, h = 0;
            if (CaptureJpeg(g_monitor, g_scale, g_quality, jpg, w, h)) {
                Writer wr;
                wr.u16((uint16_t)w); wr.u16((uint16_t)h); wr.bytes(jpg.data(), jpg.size());
                if (!s->send(Msg::ScreenFrame, wr.b)) break;
            }
        } else if (g_streaming) {
            // yetki gitti: akis durur
            g_streaming = false;
            Writer w; w.str("Ekran yetkisi kaldırıldı");
            s->send(Msg::Chat, w.b);
        }
        Sleep(1000 / fps);
    }
}

// ----------------------------------------------------------------- istemci isleme
static std::vector<int> ReadIds(Reader& r) {
    uint16_t n = r.u16();
    std::vector<int> v;
    for (int i = 0; i < n && i < 1000; ++i) { int id = r.u16(); if (PermById(id)) v.push_back(id); }
    return v;
}

static void HandleClient(SOCKET c, const std::string& ip) {
    auto s = std::make_shared<Session>(c, true);
    std::string code; { std::lock_guard<std::mutex> lk(g_codeMu); code = g_code; }
    if (!s->hostHandshake(code)) return;
    DWORD to = 8000;
    setsockopt(c, SOL_SOCKET, SO_RCVTIMEO, (const char*)&to, sizeof to);
    Msg t; std::vector<uint8_t> pl;
    if (!s->recv(t, pl) || t != Msg::Hello) {  // yanlis kod -> sifre cozulemez
        int f = ++g_failCount;
        if (f >= 3) { NewCode(); g_failCount = 0; g_lockUntil = GetTickCount() + 60000; OV.toast("3 hatalı kod denemesi: kod yenilendi, 60 sn kilit", 1); }
        PostMessageW(g_main, WM_NX_REFRESH, 0, 0);
        return;
    }
    g_failCount = 0;
    to = 0;
    setsockopt(c, SOL_SOCKET, SO_RCVTIMEO, (const char*)&to, sizeof to);
    std::string admin;
    try { Reader r(pl); admin = Trunc(r.str(), 40); r.u16(); } catch (...) { return; }
    if (admin.empty()) admin = "Bilinmeyen yönetici";

    // 1) bagi kuran kisiden once YEREL ONAY: temel yetkiler
    ConsentReq cr;
    cr.admin = admin; cr.ip = ip; cr.reason = "Bağlantı kurma isteği (temel yetkiler)";
    for (int i = 0; i < kPermCount; ++i) if (kPerms[i].flags & PF_BASIC) cr.ids.push_back(i);
    SendMessageW(g_main, WM_NX_CONSENT, 0, (LPARAM)&cr);
    if (!cr.res.accepted) {
        Writer w; w.str("Bağlantı yönetilen tarafça reddedildi.");
        s->send(Msg::Bye, w.b);
        return;
    }

    {   std::lock_guard<std::mutex> lk(g_sessMu); g_sess = s; }
    g_adminName = admin; g_adminIp = ip;
    g_inSession = true;
    g_codeKeepUntil = 0;
    g_actions = 0;
    g_sessionStart = GetTickCount();
    for (int id : cr.res.allowed) {
        GrantMode m = cr.res.mode;
        if (m == GrantMode::Once) m = GrantMode::Session;  // akis/girdi yetkileri tek kullanimlik olamaz
        CM.grant(id, m, cr.res.seconds);
    }
    OV.sessionStart(admin, ip);
    if (S.beep) MessageBeep(MB_ICONINFORMATION);
    PostMessageW(g_main, WM_NX_REFRESH, 0, 0);

    int sw, sh; ScreenSize(sw, sh);
    { Writer w; w.str(OsInfoString()); w.str(U8(L"NEXORA Host 1.0")); w.u16((uint16_t)sw); w.u16((uint16_t)sh);
      w.u8((uint8_t)MonitorCount());
      s->send(Msg::HelloOk, w.b); }
    // ilk verilen yetkileri admine bildir
    { Writer w; w.u16((uint16_t)cr.res.allowed.size()); for (int id : cr.res.allowed) { w.u16((uint16_t)id); w.u8((uint8_t)cr.res.mode); }
      s->send(Msg::PermResponse, w.b); }

    std::thread scr(ScreenThread, s);
    ActionCtx ctx;
    ctx.auditText = [] { std::string o; for (auto& l : CM.auditTail(400)) o += l + "\n"; return o; };
    ctx.toast = [](const std::string& t) { OV.toast(t, 0); };
    ctx.setMonitor = [](int n) { g_monitor = std::max(1, n); };
    ctx.stats = [admin, ip] {
        std::ostringstream os;
        DWORD sec = (GetTickCount() - g_sessionStart) / 1000;
        os << "Yonetici: " << admin << " (" << ip << ")\nOturum suresi: " << sec / 60 << " dk " << sec % 60 << " sn"
           << "\nAktif yetki sayisi: " << CM.activeCount() << "   Toplam risk: %" << CM.currentRisk()
           << "\nBu oturumdaki islem sayisi: " << g_actions.load()
           << "\nEkran akisi: " << (g_streaming ? "acik" : "kapali") << "  (" << g_fps.load() << " kare/sn, kalite " << g_quality.load() << ", olcek %" << g_scale.load() << ", monitor " << g_monitor.load() << ")"
           << "\nGod Mode: " << (CM.godActive() ? "ACIK" : "kapali");
        ULONGLONG e = g_sessEnd.load();
        if (e) os << "\nZamanli bitis: " << (e > GetTickCount64() ? (e - GetTickCount64()) / 60000 : 0) << " dk sonra";
        return os.str();
    };
    ctx.scheduleEnd = [](int minutes, bool extend) {
        if (minutes <= 0) { g_sessEnd = 0; return; }
        ULONGLONG now = GetTickCount64(), base = extend && g_sessEnd.load() > now ? g_sessEnd.load() : now;
        g_sessEnd = base + (ULONGLONG)minutes * 60000ULL;
    };
    ctx.reconnectGrace = [](int minutes) { g_reconnectMin = std::max(1, std::min(15, minutes)); };
    ctx.askCmdEach = [] { return g_cmdAskEach.load(); };
    ctx.alertToast = [](const std::string& t) { OV.toast(t, 2); };
    ctx.quit = [] { PostMessageW(g_main, WM_COMMAND, 1003, 0); };

    std::map<std::string, DWORD> lastUse;  // yuksek frekansli girdi icin denetim kaydi sinirlama

    while (s->alive()) {
        if (!s->recv(t, pl)) break;
        try {
            Reader r(pl);
            switch (t) {
                case Msg::PermRequest: {
                    ConsentReq q;
                    q.admin = admin; q.ip = ip; q.reason = Trunc(r.str(), 300);
                    uint32_t dur = r.u32(); (void)dur;
                    q.ids = ReadIds(r);
                    // yerel politika ile engellenenleri ve yalniz-God olanlari listeden ayikla
                    std::vector<int> ok;
                    for (int id : q.ids) {
                        const PermInfo* p = PermById(id);
                        if (!p || (p->flags & PF_GODONLY) || S.neverAllow.count(id)) continue;
                        ok.push_back(id);
                    }
                    if (ok.size() < q.ids.size()) OV.toast("Yönetici " + std::to_string(q.ids.size() - ok.size()) + " yetki istedi, otomatik reddedildi (yalnızca God Mode veya engel listesi)", 1);
                    q.ids = ok;
                    Writer w;
                    if (q.ids.empty()) { w.u16(0); s->send(Msg::PermResponse, w.b); break; }
                    SendMessageW(g_main, WM_NX_CONSENT, 0, (LPARAM)&q);
                    std::vector<std::pair<int, int>> out;
                    for (int id : q.ids) {
                        bool allowed = q.res.accepted && std::find(q.res.allowed.begin(), q.res.allowed.end(), id) != q.res.allowed.end();
                        if (allowed) {
                            GrantMode m = q.res.mode;
                            const PermInfo* p = PermById(id);
                            if (m == GrantMode::Once && p && (strncmp(p->key, "INP.", 4) == 0 || strncmp(p->key, "SCR.", 4) == 0)) m = GrantMode::Session;
                            if (CM.grant(id, m, q.res.seconds)) out.push_back({id, (int)m});
                            else out.push_back({id, 0});
                        } else out.push_back({id, 0});
                    }
                    w.u16((uint16_t)out.size());
                    for (auto& o : out) { w.u16((uint16_t)o.first); w.u8((uint8_t)o.second); }
                    s->send(Msg::PermResponse, w.b);
                    PostMessageW(g_main, WM_NX_REFRESH, 0, 0);
                    break;
                }
                case Msg::GodRequest: {
                    GodReq g;
                    g.admin = admin; g.ip = ip; g.minutes = std::max(1, std::min<int>(r.u16(), 240)); g.reason = Trunc(r.str(), 300);
                    Writer w;
                    if (!CM.godAllowed()) {
                        OV.toast("Yönetici God Mode istedi — Ayarlar'da KAPALI olduğu için reddedildi", 1);
                        w.u8(0); w.u16(0); w.str("God Mode bu bilgisayarda ayarlardan kapalı (yönetilen tarafta Ayarlar > God Mode'a izin ver)."); s->send(Msg::GodResponse, w.b); break; }
                    SendMessageW(g_main, WM_NX_GODREQ, 0, (LPARAM)&g);
                    if (g.res.accepted && CM.startGod(g.res.minutes)) {
                        w.u8(1); w.u16((uint16_t)g.res.minutes); w.str("");
                        OV.toast("GOD MODE AÇIK", 2);
                        PostMessageW(g_main, WM_NX_HOOK, 1, 0);
                    } else { w.u8(0); w.u16(0); w.str("Reddedildi."); }
                    s->send(Msg::GodResponse, w.b);
                    PostMessageW(g_main, WM_NX_REFRESH, 0, 0);
                    break;
                }
                case Msg::ScreenStart: {
                    int fps = r.u8(), q = r.u8(), sc = r.u8(), mon = r.u8();
                    g_fps = std::max(1, std::min(30, fps)); g_quality = std::max(10, std::min(95, q));
                    g_scale = std::max(20, std::min(100, sc)); g_monitor = std::max(1, mon);
                    if (CM.check(PID("SCR.VIEW"), "ekran akışı başlatıldı")) g_streaming = true;
                    else { Writer w; w.str("Ekran yetkisi yok"); s->send(Msg::Chat, w.b); }
                    break;
                }
                case Msg::ScreenStop: g_streaming = false; break;
                case Msg::InputMouse: {
                    uint16_t x = r.u16(), y = r.u16(); uint8_t kind = r.u8(); int16_t wh = r.i16();
                    const char* key = PermKeyForMouse(kind);
                    int id = PID(key);
                    bool ok = CM.has(id);
                    DWORD now = GetTickCount();
                    if (ok && now - lastUse[key] > 5000) { lastUse[key] = now; CM.check(id, "girdi"); }
                    else if (!ok && now - lastUse[key] > 5000) { lastUse[key] = now; CM.check(id, "girdi (yetki yok)"); }
                    if (ok) InjectMouse(x, y, kind, wh, g_monitor);
                    break;
                }
                case Msg::InputKey: {
                    uint16_t vk = r.u16(); uint8_t fl = r.u8();
                    bool mod = (GetAsyncKeyState(VK_CONTROL) | GetAsyncKeyState(VK_MENU)) & 0x8000;
                    std::string key = PermKeyForVk(vk, mod);
                    int id = PID(key.c_str());
                    bool ok = CM.has(id);
                    DWORD now = GetTickCount();
                    if (now - lastUse[key] > 5000) { lastUse[key] = now; CM.check(id, ok ? "girdi" : "girdi (yetki yok)"); }
                    if (ok) InjectKey(vk, fl);
                    break;
                }
                case Msg::Action: {
                    uint32_t req = r.u32(); uint16_t pid = r.u16(); std::string arg = Trunc(r.str(), 3u * 1024u * 1024u);
                    const PermInfo* p = PermById(pid);
                    Writer w; w.u32(req);
                    if (!p) { w.u8((uint8_t)ActionStatus::BadArgs); w.str("Geçersiz yetki"); s->send(Msg::ActionResult, w.b); break; }
                    // Kapsam: dosya/kayıt işlemleri için "konum/kovan" yetkisi de gerekir
                    std::string scopeKey = ScopeKeyFor(*p, arg);
                    int scopeId = -1;
                    if (scopeKey == "?") { w.u8((uint8_t)ActionStatus::BadArgs); w.str("Argüman hatalı: ilk satır konum/kovan olmalı (örn. DESKTOP veya HKCU\\Software\\...)"); s->send(Msg::ActionResult, w.b); break; }
                    if (!scopeKey.empty()) {
                        const PermInfo* sp = PermByKey(scopeKey);
                        if (!sp) { w.u8((uint8_t)ActionStatus::BadArgs); w.str("Bilinmeyen konum/kovan: " + scopeKey); s->send(Msg::ActionResult, w.b); break; }
                        scopeId = sp->id;
                    }
                    if (S.askEveryAction && !CM.godActive() && !S.neverAllow.count(pid) && !(p->flags & PF_GODONLY)) {
                        ConsentReq q; q.admin = admin; q.ip = ip; q.reason = "Tek seferlik işlem: " + Trunc(arg, 120); q.ids = {pid};
                        if (scopeId >= 0 && !CM.has(scopeId) && !S.neverAllow.count(scopeId)) q.ids.push_back(scopeId);
                        SendMessageW(g_main, WM_NX_CONSENT, 0, (LPARAM)&q);
                        if (q.res.accepted) for (int gid : q.ids) if (std::find(q.res.allowed.begin(), q.res.allowed.end(), gid) != q.res.allowed.end()) CM.grant(gid, GrantMode::Once, 0);
                    }
                    if (scopeId >= 0 && !CM.has(scopeId)) {
                        CM.check(scopeId, "kapsam yetkisi yok");
                        w.u8((uint8_t)ActionStatus::Denied);
                        w.str(std::string("Konum/kovan yetkisi yok: ") + PermById(scopeId)->title);
                        s->send(Msg::ActionResult, w.b);
                        break;
                    }
                    if (!CM.check(pid, Trunc(arg, 80)) || (scopeId >= 0 && !CM.check(scopeId, Trunc(arg, 80)))) {
                        w.u8((uint8_t)ActionStatus::Denied);
                        w.str(std::string("Yetki yok veya reddedildi: ") + p->title);
                        s->send(Msg::ActionResult, w.b);
                        break;
                    }
                    if (S.toastOnUse) OV.toast(std::string("Kullanıldı: ") + p->title, p->risk >= 80 ? 2 : p->risk >= 55 ? 1 : 0);
                    bool cm = strncmp(p->key, "AUD.CAM", 7) == 0 || strncmp(p->key, "AUD.MIC", 7) == 0;
                    if (cm) OV.setCamMicWarning(true);
                    ++g_actions;
                    ActionResult res = ExecuteAction(*p, arg, ctx);
                    if (cm) OV.setCamMicWarning(false);
                    if (res.text.size() > 3 * 1024 * 1024) res.text.resize(3 * 1024 * 1024);
                    w.u8((uint8_t)res.status); w.str(res.text);
                    s->send(Msg::ActionResult, w.b);
                    break;
                }
                case Msg::Chat: {
                    std::string txt = Trunc(r.str(), 500);
                    OV.toast("Sohbet: " + txt, 0);
                    if (S.beep) MessageBeep(MB_OK);
                    break;
                }
                case Msg::Bye: goto done;
                default: break;
            }
        } catch (...) { break; }
    }
done:
    g_inSession = false;
    g_streaming = false;
    s->close();
    if (scr.joinable()) scr.join();
    bool wasGod = CM.godActive();
    CM.revokeAll();
    if (wasGod) { CM.endGod(EndReason::Disconnect); PostMessageW(g_main, WM_NX_HOOK, 0, 0); }
    { std::lock_guard<std::mutex> lk(g_sessMu); g_sess.reset(); }
    g_sessEnd = 0;
    int keepMin = g_reconnectMin.exchange(0);
    if (keepMin > 0 && !g_panicEnd.exchange(false)) {
        g_codeKeepUntil = GetTickCount64() + (ULONGLONG)keepMin * 60000ULL;
        OV.sessionEnd("Tüm yetkiler geri alındı. Eşleşme kodu " + std::to_string(keepMin) + " dk korunuyor (yeniden bağlanabilirsiniz).");
    } else {
        g_panicEnd = false;
        g_codeKeepUntil = 0;
        OV.sessionEnd("Tüm yetkiler geri alındı. Eşleşme kodu yenilendi.");
        NewCode();
    }
    PostMessageW(g_main, WM_NX_REFRESH, 0, 0);
}

static void ServerThread() {
    SOCKET ls = INVALID_SOCKET;
    while (g_run) {
        if (g_listening && ls == INVALID_SOCKET) {
            ls = NetListen((uint16_t)S.port);
            if (ls == INVALID_SOCKET) { g_listening = false; PostMessageW(g_main, WM_NX_REFRESH, 0, 0); }
        }
        if (!g_listening && ls != INVALID_SOCKET) { closesocket(ls); ls = INVALID_SOCKET; }
        if (ls == INVALID_SOCKET) { Sleep(200); continue; }
        { ULONGLONG k = g_codeKeepUntil.load(); if (k && GetTickCount64() > k) { g_codeKeepUntil = 0; NewCode(); PostMessageW(g_main, WM_NX_REFRESH, 0, 0); } }
        std::string ip;
        SOCKET c = NetAccept(ls, ip, 500);
        if (c == INVALID_SOCKET) continue;
        if (g_inSession || !IpAllowed(ip) || GetTickCount() < g_lockUntil) { closesocket(c); continue; }
        HandleClient(c, ip);
    }
    if (ls != INVALID_SOCKET) closesocket(ls);
}

// ----------------------------------------------------------------- arayuz
static void ShowPage(int p) {
    g_page = p;
    for (int i = 0; i < 4; ++i) for (HWND h : g_pageCtl[i]) ShowWindow(h, i == p ? SW_SHOW : SW_HIDE);
    InvalidateRect(g_main, nullptr, TRUE);
}

static void FillPermList() {
    ListView_DeleteAllItems(g_listPerm);
    int cat = (int)SendMessageW(g_cbCat, CB_GETCURSEL, 0, 0) - 1;  // 0 = tumu
    std::wstring q = GetText(g_edFind);
    for (auto& ch : q) ch = (wchar_t)towlower(ch);
    int row = 0;
    for (int i = 0; i < kPermCount; ++i) {
        const PermInfo& p = kPerms[i];
        if (cat >= 0 && p.category != cat) continue;
        std::wstring t = W(p.title), k = W(p.key), lo = t + L" " + k;
        for (auto& ch : lo) ch = (wchar_t)towlower(ch);
        if (!q.empty() && lo.find(q) == std::wstring::npos) continue;
        LVITEMW it{LVIF_TEXT | LVIF_PARAM | LVIF_IMAGE};
        it.iItem = row; it.pszText = (LPWSTR)t.c_str(); it.lParam = i; it.iImage = p.category;
        ListView_InsertItem(g_listPerm, &it);
        std::wstring c = W(kCategories[p.category].name);
        ListView_SetItemText(g_listPerm, row, 1, (LPWSTR)c.c_str());
        wchar_t rb[16]; swprintf(rb, 16, L"%%%d", p.risk);
        ListView_SetItemText(g_listPerm, row, 2, rb);
        ListView_SetItemText(g_listPerm, row, 3, (LPWSTR)((p.flags & PF_IMPL) ? L"Hazır" : L"Katalog"));
        ListView_SetCheckState(g_listPerm, row, S.neverAllow.count(i) ? TRUE : FALSE);
        ++row;
    }
}

static void CollectPermChecks() {
    // gorunen satirlardaki durumu S.neverAllow'a isle (gorunmeyenler korunur)
    int n = ListView_GetItemCount(g_listPerm);
    for (int r = 0; r < n; ++r) {
        LVITEMW it{LVIF_PARAM}; it.iItem = r;
        ListView_GetItem(g_listPerm, &it);
        if (ListView_GetCheckState(g_listPerm, r)) S.neverAllow.insert((int)it.lParam);
        else S.neverAllow.erase((int)it.lParam);
    }
}

static void ApplySettingsToUi() {
    SetWindowTextW(g_edPort, std::to_wstring(S.port).c_str());
    SetWindowTextW(g_edMax, std::to_wstring(S.maxSessionMin).c_str());
    SetWindowTextW(g_edIps, W(S.allowedIps).c_str());
    SendMessageW(g_cbPos, CB_SETCURSEL, S.overlayPos, 0);
    SendMessageW(g_trackOp, TBM_SETPOS, TRUE, S.overlayOpacity);
    bool v[6] = {S.allowGod, S.askEveryAction, S.toastOnUse, S.beep, S.stopListenAfterPanic, S.autoListen};
    for (int i = 0; i < 6; ++i) SendMessageW(g_chk[i], BM_SETCHECK, v[i] ? BST_CHECKED : BST_UNCHECKED, 0);
}

static void ReadSettingsFromUi() {
    S.port = std::max(1024, std::min(65535, _wtoi(GetText(g_edPort).c_str())));
    S.maxSessionMin = std::max(0, std::min(1440, _wtoi(GetText(g_edMax).c_str())));
    S.allowedIps = U8(GetText(g_edIps));
    S.overlayPos = std::max(0, (int)SendMessageW(g_cbPos, CB_GETCURSEL, 0, 0));
    S.overlayOpacity = (int)SendMessageW(g_trackOp, TBM_GETPOS, 0, 0);
    S.allowGod = SendMessageW(g_chk[0], BM_GETCHECK, 0, 0) == BST_CHECKED;
    S.askEveryAction = SendMessageW(g_chk[1], BM_GETCHECK, 0, 0) == BST_CHECKED;
    S.toastOnUse = SendMessageW(g_chk[2], BM_GETCHECK, 0, 0) == BST_CHECKED;
    S.beep = SendMessageW(g_chk[3], BM_GETCHECK, 0, 0) == BST_CHECKED;
    S.stopListenAfterPanic = SendMessageW(g_chk[4], BM_GETCHECK, 0, 0) == BST_CHECKED;
    S.autoListen = SendMessageW(g_chk[5], BM_GETCHECK, 0, 0) == BST_CHECKED;
}

static void ApplyRuntimeSettings() {
    CM.setGodAllowed(S.allowGod);
    CM.setNeverAllow(S.neverAllow);
    OV.setStyle(S.overlayPos, S.overlayOpacity);
}

static void RefreshLog() {
    std::string o;
    for (auto& l : CM.auditTail(1500)) o += l + "\r\n";
    std::wstring w = W(o);
    SetWindowTextW(g_editLog, w.c_str());
    SendMessageW(g_editLog, EM_LINESCROLL, 0, 100000);
}

static void UpdateButtons() {
    bool sess = g_inSession;
    EnableWindow(g_btnKick, sess);
    SetWindowTextW(g_btnListen, g_listening ? L"Dinlemeyi durdur" : L"Dinlemeyi başlat");
    // oturum varken ayarlar/yetki politikasi degistirilemez (uzaktan oynanmasin)
    for (HWND h : g_pageCtl[3]) if (h != g_btnSaveSet || true) EnableWindow(h, !sess);
    for (HWND h : g_pageCtl[1]) EnableWindow(h, !sess);
}

static void DrawStatus(HDC dc, const RECT& rc) {
    // sol ust: esleme kodu karti
    RECT card{24, 150, rc.right - 24, 270};
    FillRectColor(dc, card, kPanel);
    DrawTextW2(dc, L"EŞLEŞME KODU  (bağlanacak kişiye telefonla/yüz yüze söyleyin)", RECT{40, 158, rc.right - 40, 182}, kDim, fSm);
    DrawTextW2(dc, W(CodePretty()), RECT{40, 184, rc.right - 40, 250}, kAccent, fBig, DT_LEFT | DT_VCENTER | DT_SINGLELINE);
    // durum
    RECT st{24, 284, rc.right - 24, 360};
    FillRectColor(dc, st, kPanel);
    std::wstring a = g_listening ? L"● Dinleniyor (port " + std::to_wstring(S.port) + L")" : L"○ Dinleme kapalı — kimse bağlanamaz";
    DrawTextW2(dc, a, RECT{40, 290, rc.right - 40, 314}, g_listening ? kGood : kDim, fMid);
    std::wstring ips = L"Bu bilgisayarın adresleri:  ";
    for (auto& ip : LocalIPs()) ips += W(ip) + L"   ";
    DrawTextW2(dc, ips, RECT{40, 316, rc.right - 40, 338}, kDim, fSm);
    std::wstring b = g_inSession ? L"Bağlı yönetici: " + W(g_adminName) + L"  (" + W(g_adminIp) + L")  ·  aktif yetki " + std::to_wstring(CM.activeCount()) + L"  ·  risk %" + std::to_wstring(CM.currentRisk())
                                 : L"Şu an bağlı kimse yok.";
    DrawTextW2(dc, b, RECT{40, 338, rc.right - 40, 358}, g_inSession ? kWarn : kDim, fSm);
    DrawRiskBar(dc, RECT{24, 366, rc.right - 24, 374}, g_inSession ? CM.currentRisk() : 0);
    DrawTextW2(dc, L"Güvenlik ilkeleri:  gizli mod yok · her bağlantı ekranda onay ister · panel kapatılamaz · PANİK her zaman çalışır · God Mode varsayılan KAPALI",
               RECT{24, 384, rc.right - 24, 428}, kDim, fSm, DT_LEFT | DT_WORDBREAK);
}

static LRESULT CALLBACK MainProc(HWND h, UINT m, WPARAM w, LPARAM l) {
    switch (m) {
        case WM_CTLCOLORSTATIC: case WM_CTLCOLOREDIT: case WM_CTLCOLORLISTBOX: case WM_CTLCOLORBTN: {
            HDC dc = (HDC)w;
            SetTextColor(dc, kText);
            SetBkColor(dc, kPanel2);
            static HBRUSH b = CreateSolidBrush(kPanel2);
            return (LRESULT)b;
        }
        case WM_ERASEBKGND: return 1;
        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC dc = BeginPaint(h, &ps);
            RECT rc; GetClientRect(h, &rc);
            HDC mem = CreateCompatibleDC(dc);
            int bh = (ps.rcPaint.bottom <= 130) ? 130 : rc.bottom;  // sadece başlık değiştiyse küçük arabellek (kasmayı önler)
            HBITMAP bmp = CreateCompatibleBitmap(dc, rc.right, bh);
            HGDIOBJ old = SelectObject(mem, bmp);
            { RECT fr_{0, 0, rc.right, bh}; FillRectColor(mem, fr_, kBg); }
            RECT hr{0, 0, rc.right, 76};
            FillRectColor(mem, hr, kPanel);
            TileBitmap(mem, g_bg, hr);
            DrawHeaderFx(mem, rc.right, 76, 48, 38, g_inSession ? kWarn : kAccent, g_inSession);
            DrawBitmap(mem, g_logo, 20, 10, 56, 56);
            DrawTextW2(mem, L"NEXORA", RECT{88, 8, 400, 44}, kText, fBig);
            DrawTextW2(mem, L"Onaylı ve şeffaf uzaktan yardım — Yönetilen taraf  ·  Eren Taha Akkuş tarafından yapılmıştır", RECT{90, 44, rc.right - 20, 68}, kDim, fSm);
            static const wchar_t* tabs[] = {L"Durum", L"Yetki yönetimi", L"Günlük", L"Ayarlar"};
            for (int i = 0; i < 4; ++i) {
                RECT tr{24 + i * 150, 88, 24 + i * 150 + 144, 124};
                float near_ = std::max(0.f, 1.f - std::fabs(g_tabPos - (float)i));  // kayan secimin bu sekmeye yakinligi
                FillRectColor(mem, tr, LerpColor(kPanel, LerpColor(kPanel2, PaletteColor(i), 0.10f), near_));
                DrawTextW2(mem, tabs[i], tr, LerpColor(kDim, LerpColor(kText, PaletteColor(i), 0.35f), near_), fMid, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
            }
            {   // kayan alt cizgi
                NxGdipEnsure();
                Gdiplus::Graphics g(mem);
                g.SetSmoothingMode(Gdiplus::SmoothingModeAntiAlias);
                float ix = 24.f + g_tabPos * 150.f;
                COLORREF tc = PalettePos(g_tabPos);
                FillRounded(g, tc, 70, ix + 6, 119.f, 132.f, 5.f, 2.f);
                FillRounded(g, tc, 255, ix + 10, 121.f, 124.f, 3.f, 1.5f);
            }
            if (g_page == 0 && bh > 130) DrawStatus(mem, rc);
            { int pw_ = ps.rcPaint.right - ps.rcPaint.left, ph_ = std::min<int>(ps.rcPaint.bottom, bh) - ps.rcPaint.top; if (pw_ > 0 && ph_ > 0) BitBlt(dc, ps.rcPaint.left, ps.rcPaint.top, pw_, ph_, mem, ps.rcPaint.left, ps.rcPaint.top, SRCCOPY); }
            SelectObject(mem, old); DeleteObject(bmp); DeleteDC(mem);
            EndPaint(h, &ps);
            return 0;
        }
        case WM_LBUTTONDOWN: {
            int x = (short)LOWORD(l), y = (short)HIWORD(l);
            if (y >= 88 && y < 124) {
                int i = (x - 24) / 150;
                if (i >= 0 && i < 4 && x >= 24) { ShowPage(i); if (i == 2) RefreshLog(); }
            }
            return 0;
        }
        case WM_COMMAND: {
            int id = LOWORD(w);
            if (id == ID_FWADD) FirewallRule(h, true);
            else if (id == ID_FWDEL) FirewallRule(h, false);
            else if (id == ID_LISTEN) { g_listening = !g_listening; UpdateButtons(); InvalidateRect(h, nullptr, FALSE); }
            else if (id == ID_NEWCODE) { if (!g_inSession) { NewCode(); InvalidateRect(h, nullptr, FALSE); } }
            else if (id == ID_KICK) { CM.revokeAll(); EndSession("Yönetilen taraf bağlantıyı sonlandırdı."); }
            else if (id == ID_PANICBTN) DoPanic();
            else if (id == ID_SAVESET) {
                ReadSettingsFromUi(); SaveSettings(S); ApplyRuntimeSettings();
                MessageBoxW(h, L"Ayarlar kaydedildi.\r\n(Port değişikliği için dinlemeyi durdurup başlatın.)", L"NEXORA", MB_OK | MB_ICONINFORMATION);
            } else if (id == ID_SAVEPERM) {
                CollectPermChecks(); SaveSettings(S); ApplyRuntimeSettings();
                MessageBoxW(h, L"Yetki politikası kaydedildi. İşaretli yetkiler hiçbir koşulda verilmez (God Mode dahil).", L"NEXORA", MB_OK | MB_ICONINFORMATION);
            } else if (id == ID_BLOCKCRIT) {
                for (int i = 0; i < kPermCount; ++i) if (kPerms[i].risk >= 80) S.neverAllow.insert(i);
                FillPermList();
            } else if (id == ID_CLEARBLK) { S.neverAllow.clear(); FillPermList(); }
            else if ((id == ID_FILTER && HIWORD(w) == CBN_SELCHANGE) || (id == ID_FIND && HIWORD(w) == EN_CHANGE)) { CollectPermChecks(); FillPermList(); }
            else if (id == ID_REFLOG) RefreshLog();
            else if (id == ID_SAVELOG) {
                std::wstring p = ExeDir() + L"nexora_audit.txt";
                std::string o; for (auto& l : CM.auditTail(5000)) o += l + "\r\n";
                HANDLE f = CreateFileW(p.c_str(), GENERIC_WRITE, 0, nullptr, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, nullptr);
                if (f != INVALID_HANDLE_VALUE) { DWORD n; WriteFile(f, o.data(), (DWORD)o.size(), &n, nullptr); CloseHandle(f); }
                MessageBoxW(h, (L"Kaydedildi: " + p).c_str(), L"NEXORA", MB_OK);
            } else if (id == 1001) ShowWindow(h, SW_SHOWNORMAL);
            else if (id == 1002) DoPanic();
            else if (id == 1003) DestroyWindow(h);
            return 0;
        }
        case WM_NX_CONSENT: {
            auto* q = (ConsentReq*)l;
            q->res = ShowConsentDialog(h, q->admin, q->ip, q->reason, q->ids);
            if (q->res.accepted && HasCmdPerm(q->ids)) g_cmdAskEach = q->res.askCmdConfirm;
            return 0;
        }
        case WM_NX_GODREQ: {
            auto* g = (GodReq*)l;
            g->res = ShowGodDialog(h, g->admin, g->ip, g->reason, g->minutes);
            if (g->res.accepted) g_cmdAskEach = g->res.askCmdConfirm;
            return 0;
        }
        case WM_NX_HOOK:
            if (w && !g_hook) g_hook = SetWindowsHookExW(WH_KEYBOARD_LL, KbHook, g_inst, 0);
            if (!w && g_hook) { UnhookWindowsHookEx(g_hook); g_hook = nullptr; }
            return 0;
        case WM_NX_KEY123:
            if (CM.godActive()) {
                CM.endGod(EndReason::GodKeys);
                g_prevGod = false;
                OV.toast("God Mode kapatıldı (1-2-3)", 1);
                if (auto s = CurSess()) { Writer wr; wr.str("Yönetilen taraf God Mode'u kapattı (klavye 1-2-3)."); s->send(Msg::GodEnded, wr.b); }
                SendMessageW(h, WM_NX_HOOK, 0, 0);
            }
            return 0;
        case WM_NX_PANIC: DoPanic(); return 0;
        case WM_NX_REFRESH:
            UpdateButtons();
            InvalidateRect(h, nullptr, FALSE);
            return 0;
        case WM_HOTKEY: if (w == 1) DoPanic(); return 0;  // Ctrl+Alt+Shift+F12
        case WM_TIMER: {
            if (w == 2) {  // animasyon (baslik isigi, kayan sekme)
                AnimStep(g_tabPos, (float)g_page);
                if (!IsIconic(h)) { RECT ar{0, 0, 4000, 130}; InvalidateRect(h, &ar, FALSE); }
                return 0;
            }
            bool god = CM.godActive();
            if (g_prevGod && !god) {  // sure doldu / bitti
                if (auto s = CurSess()) { Writer wr; wr.str("God Mode süresi doldu."); s->send(Msg::GodEnded, wr.b); }
                SendMessageW(h, WM_NX_HOOK, 0, 0);
            }
            g_prevGod = god;
            if (g_inSession) {
                OV.update(CM.activeCount(), CM.currentRisk(), god, CM.godSecondsLeft());
                if (S.maxSessionMin > 0 && (GetTickCount() - g_sessionStart) > (DWORD)S.maxSessionMin * 60000) {
                    EndSession("Azami oturum süresi doldu.");
                }
                if (auto s = CurSess()) { Writer wr; wr.u16((uint16_t)CM.activeCount()); wr.u8((uint8_t)CM.currentRisk()); wr.u16((uint16_t)CM.godSecondsLeft()); s->send(Msg::Status, wr.b); }
            }
            if (g_page == 0 || g_page == 2) InvalidateRect(h, nullptr, FALSE);
            return 0;
        }
        case WM_TRAYICON:
            if (LOWORD(l) == WM_LBUTTONUP) ShowWindow(h, SW_SHOWNORMAL), SetForegroundWindow(h);
            if (LOWORD(l) == WM_RBUTTONUP) {
                HMENU mn = CreatePopupMenu();
                AppendMenuW(mn, MF_STRING, 1001, L"Göster");
                AppendMenuW(mn, MF_STRING, 1002, L"PANİK — her şeyi kes");
                AppendMenuW(mn, MF_SEPARATOR, 0, nullptr);
                AppendMenuW(mn, MF_STRING, 1003, L"Çıkış");
                POINT p; GetCursorPos(&p);
                SetForegroundWindow(h);
                TrackPopupMenu(mn, TPM_RIGHTBUTTON, p.x, p.y, 0, h, nullptr);
                DestroyMenu(mn);
            }
            return 0;
        case WM_CLOSE: ShowWindow(h, SW_HIDE); return 0;  // tepsiye kucul (simge hep gorunur)
        case WM_DESTROY:
            CM.panic();
            EndSession("Yönetilen taraf programı kapattı.");
            g_run = false; g_listening = false;
            Shell_NotifyIconW(NIM_DELETE, &g_nid);
            UnregisterHotKey(h, 1);
            if (g_hook) UnhookWindowsHookEx(g_hook);
            OV.destroy();
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(h, m, w, l);
}

static void Dark(HWND h) { SetWindowTheme(h, L"DarkMode_Explorer", nullptr); }

static void BuildUi(HWND h) {
    RECT rc; GetClientRect(h, &rc);
    int cw = rc.right, ch = rc.bottom;
    auto add = [&](int page, HWND c) { g_pageCtl[page].push_back(c); return c; };
    // --- Sayfa 0: Durum
    g_btnListen = add(0, MakeCtl(h, L"BUTTON", L"Dinlemeyi başlat", BS_PUSHBUTTON, 24, 450, 180, 40, ID_LISTEN, fBtn));
    g_btnNew = add(0, MakeCtl(h, L"BUTTON", L"Yeni kod üret", BS_PUSHBUTTON, 214, 450, 150, 40, ID_NEWCODE, fBtn));
    g_btnKick = add(0, MakeCtl(h, L"BUTTON", L"Bağlantıyı kes", BS_PUSHBUTTON, 374, 450, 160, 40, ID_KICK, fBtn));
    add(0, MakeCtl(h, L"BUTTON", L"Güvenlik duvarına izin ver (bir kez)", BS_PUSHBUTTON, 24, 500, 300, 36, ID_FWADD, fBtn));
    add(0, MakeCtl(h, L"BUTTON", L"İzni kaldır", BS_PUSHBUTTON, 334, 500, 150, 36, ID_FWDEL, fBtn));
    g_btnPanic = add(0, MakeCtl(h, L"BUTTON", L"PANİK", BS_PUSHBUTTON, cw - 200, 450, 176, 40, ID_PANICBTN, fBtn));
    // --- Sayfa 1: Yetki yonetimi
    add(1, MakeCtl(h, L"STATIC", L"Kategori:", SS_LEFT, 24, 138, 70, 22, 0, fSm));
    g_cbCat = add(1, MakeCtl(h, L"COMBOBOX", L"", CBS_DROPDOWNLIST | WS_VSCROLL, 96, 134, 220, 300, ID_FILTER, fSm));
    SendMessageW(g_cbCat, CB_ADDSTRING, 0, (LPARAM)L"(Tümü)");
    for (int i = 0; i < kCategoryCount; ++i) SendMessageW(g_cbCat, CB_ADDSTRING, 0, (LPARAM)W(kCategories[i].name).c_str());
    SendMessageW(g_cbCat, CB_SETCURSEL, 0, 0);
    add(1, MakeCtl(h, L"STATIC", L"Ara:", SS_LEFT, 336, 138, 40, 22, 0, fSm));
    g_edFind = add(1, MakeCtl(h, L"EDIT", L"", ES_AUTOHSCROLL | WS_BORDER, 376, 134, 220, 26, ID_FIND, fSm));
    add(1, MakeCtl(h, L"STATIC", L"İşaretli = ASLA izin verme (kimse isteyemez)", SS_LEFT, 616, 138, cw - 640, 22, 0, fSm));
    g_listPerm = CreateWindowExW(0, WC_LISTVIEWW, L"", WS_CHILD | WS_VISIBLE | LVS_REPORT | LVS_SINGLESEL | LVS_SHOWSELALWAYS | WS_BORDER,
                                 24, 170, cw - 48, ch - 170 - 70, h, nullptr, g_inst, nullptr);
    SendMessageW(g_listPerm, WM_SETFONT, (WPARAM)fSm, TRUE);
    ListView_SetExtendedListViewStyle(g_listPerm, LVS_EX_CHECKBOXES | LVS_EX_FULLROWSELECT | LVS_EX_DOUBLEBUFFER | LVS_EX_GRIDLINES);
    if (HIMAGELIST il = LoadCategoryImages()) ListView_SetImageList(g_listPerm, il, LVSIL_SMALL);
    ListView_SetBkColor(g_listPerm, kPanel); ListView_SetTextBkColor(g_listPerm, kPanel); ListView_SetTextColor(g_listPerm, kText);
    Dark(g_listPerm);
    LVCOLUMNW col{LVCF_TEXT | LVCF_WIDTH};
    col.pszText = (LPWSTR)L"Yetki"; col.cx = 360; ListView_InsertColumn(g_listPerm, 0, &col);
    col.pszText = (LPWSTR)L"Kategori"; col.cx = 180; ListView_InsertColumn(g_listPerm, 1, &col);
    col.pszText = (LPWSTR)L"Risk"; col.cx = 70; ListView_InsertColumn(g_listPerm, 2, &col);
    col.pszText = (LPWSTR)L"Durum"; col.cx = 90; ListView_InsertColumn(g_listPerm, 3, &col);
    add(1, g_listPerm);
    g_btnSavePerm = add(1, MakeCtl(h, L"BUTTON", L"Politikayı kaydet", BS_PUSHBUTTON, 24, ch - 56, 170, 36, ID_SAVEPERM, fBtn));
    add(1, MakeCtl(h, L"BUTTON", L"Kritikleri (≥%80) engelle", BS_PUSHBUTTON, 204, ch - 56, 210, 36, ID_BLOCKCRIT, fBtn));
    add(1, MakeCtl(h, L"BUTTON", L"Engelleri temizle", BS_PUSHBUTTON, 424, ch - 56, 160, 36, ID_CLEARBLK, fBtn));
    // --- Sayfa 2: Gunluk
    g_editLog = add(2, MakeCtl(h, L"EDIT", L"", ES_MULTILINE | ES_READONLY | ES_AUTOVSCROLL | WS_VSCROLL | WS_BORDER, 24, 138, cw - 48, ch - 138 - 64, 0, fMono));
    add(2, MakeCtl(h, L"BUTTON", L"Yenile", BS_PUSHBUTTON, 24, ch - 52, 120, 34, ID_REFLOG, fBtn));
    add(2, MakeCtl(h, L"BUTTON", L"Dosyaya kaydet", BS_PUSHBUTTON, 154, ch - 52, 160, 34, ID_SAVELOG, fBtn));
    // --- Sayfa 3: Ayarlar
    int y = 140;
    add(3, MakeCtl(h, L"STATIC", L"Dinleme portu:", SS_LEFT, 24, y + 4, 140, 22, 0, fSm));
    g_edPort = add(3, MakeCtl(h, L"EDIT", L"", ES_NUMBER | WS_BORDER, 170, y, 90, 26, 0, fSm));
    add(3, MakeCtl(h, L"STATIC", L"Azami oturum (dk, 0=sınırsız):", SS_LEFT, 290, y + 4, 230, 22, 0, fSm));
    g_edMax = add(3, MakeCtl(h, L"EDIT", L"", ES_NUMBER | WS_BORDER, 524, y, 70, 26, 0, fSm));
    y += 40;
    add(3, MakeCtl(h, L"STATIC", L"Bilgi paneli konumu:", SS_LEFT, 24, y + 4, 150, 22, 0, fSm));
    g_cbPos = add(3, MakeCtl(h, L"COMBOBOX", L"", CBS_DROPDOWNLIST | WS_VSCROLL, 180, y, 180, 220, 0, fSm));
    for (const wchar_t* s : {L"Sağ üst", L"Sol üst", L"Sağ alt", L"Sol alt", L"Üst orta", L"Alt orta", L"Sağ orta", L"Sol orta"}) SendMessageW(g_cbPos, CB_ADDSTRING, 0, (LPARAM)s);
    add(3, MakeCtl(h, L"STATIC", L"Şeffaflık (sol=şeffaf, sağ=belirgin):", SS_LEFT, 380, y + 4, 260, 22, 0, fSm));
    g_trackOp = add(3, MakeCtl(h, TRACKBAR_CLASSW, L"", TBS_HORZ | TBS_NOTICKS, 640, y, 180, 28, 0, nullptr));
    SendMessageW(g_trackOp, TBM_SETRANGE, TRUE, MAKELONG(120, 255));
    y += 44;
    add(3, MakeCtl(h, L"STATIC", L"İzinli IP adresleri (virgülle; boş = herkes, kod yine gerekir):", SS_LEFT, 24, y, 460, 22, 0, fSm));
    g_edIps = add(3, MakeCtl(h, L"EDIT", L"", ES_AUTOHSCROLL | WS_BORDER, 24, y + 24, 500, 26, 0, fSm));
    y += 64;
    const wchar_t* chk[6] = {L"God Mode'a izin ver (varsayılan KAPALI — çok tehlikeli)", L"Her işlem için ayrıca onay iste (paranoyak mod)",
                             L"Her yetki kullanımında ekranda bildirim göster", L"Sesli uyarılar", L"PANİK sonrası dinlemeyi durdur", L"Program açılınca dinlemeye başla"};
    for (int i = 0; i < 6; ++i) {
        g_chk[i] = add(3, MakeCtl(h, L"BUTTON", chk[i], BS_AUTOCHECKBOX, 24, y + i * 30, 560, 26, ID_CHK0 + i, fSm));
    }
    y += 6 * 30 + 10;
    g_btnSaveSet = add(3, MakeCtl(h, L"BUTTON", L"Ayarları kaydet", BS_PUSHBUTTON, 24, y, 180, 38, ID_SAVESET, fBtn));
    add(3, MakeCtl(h, L"STATIC", L"Not: Bilgi paneli şeffaflığı en fazla belli bir düzeye kadar azaltılabilir; panel hiçbir ayarla gizlenemez. Bağlantı varken ayarlar kilitlidir.",
                   SS_LEFT, 224, y, cw - 250, 44, 0, fSm));
    for (int i = 0; i < 4; ++i) for (HWND c : g_pageCtl[i]) if (c != g_listPerm) Dark(c);
    ApplyRuntimeSettings();
    ApplySettingsToUi();
    FillPermList();
    ShowPage(0);
    UpdateButtons();
}

int WINAPI wWinMain(HINSTANCE hi, HINSTANCE, LPWSTR, int) {
    g_inst = hi;
    INITCOMMONCONTROLSEX ic{sizeof ic, ICC_LISTVIEW_CLASSES | ICC_BAR_CLASSES | ICC_STANDARD_CLASSES};
    InitCommonControlsEx(&ic);
    NetInit();
    ScreenInit();
    LoadSettings(S);
    fBig = MakeFont(34, true, L"Consolas"); fMid = MakeFont(16, true); fSm = MakeFont(14); fBtn = MakeFont(15, true); fMono = MakeFont(13, false, L"Consolas");
    g_logo = LoadAsset(L"logo_64.bmp"); g_bg = LoadAsset(L"tex_header.bmp");
    NewCode();

    WNDCLASSW wc{};
    wc.lpfnWndProc = MainProc; wc.hInstance = hi; wc.lpszClassName = L"NexoraHost";
    wc.hCursor = LoadCursor(nullptr, IDC_ARROW);
    HICON ico = LoadAssetIcon(L"nexora.ico", 32);
    wc.hIcon = ico ? ico : LoadIcon(nullptr, IDI_APPLICATION);
    RegisterClassW(&wc);
    g_main = CreateWindowExW(0, L"NexoraHost", L"NEXORA Host — Yönetilen taraf  ·  Eren Taha Akkuş", WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX | WS_CLIPCHILDREN,
                             CW_USEDEFAULT, CW_USEDEFAULT, 900, 640, nullptr, nullptr, hi, nullptr);
    OV.create(hi, g_main);
    BuildUi(g_main);
    CM.setListener([](const ConsentManager::Event& e) {
        if (e.type == ConsentManager::Event::Denied) OV.toast("Reddedildi: " + e.text, 1);
        if (e.type == ConsentManager::Event::GodStarted && S.beep) MessageBeep(MB_ICONHAND);
    });
    memset(&g_nid, 0, sizeof g_nid);
    g_nid.cbSize = sizeof g_nid; g_nid.hWnd = g_main; g_nid.uID = 1;
    g_nid.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP; g_nid.uCallbackMessage = WM_TRAYICON;
    g_nid.hIcon = ico ? ico : LoadIcon(nullptr, IDI_APPLICATION);
    wcsncpy(g_nid.szTip, L"NEXORA Host", 63);
    Shell_NotifyIconW(NIM_ADD, &g_nid);
    RegisterHotKey(g_main, 1, MOD_CONTROL | MOD_ALT | MOD_SHIFT, VK_F12);  // acil PANIK kisayolu
    SetTimer(g_main, 1, 1000, nullptr);
    SetTimer(g_main, 2, 33, nullptr);  // animasyon
    ShowWindow(g_main, SW_SHOWNORMAL);
    UpdateWindow(g_main);
    g_listening = S.autoListen;
    UpdateButtons();
    std::thread srv(ServerThread);
    MSG msg;
    while (GetMessageW(&msg, nullptr, 0, 0)) { TranslateMessage(&msg); DispatchMessageW(&msg); }
    g_run = false;
    if (srv.joinable()) srv.join();
    return 0;
}
