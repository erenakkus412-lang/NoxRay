// NEXORA Host - genisletilmis eylemler, PARCA A: yardimcilar + ekran + girdi + pano + dosya.
// Bu dosya handlers.cpp icine #include edilir (ayni derleme birimi; static yardimcilara erisir).
// Kurallar: her dize PowerShell'e SADECE PsQ() ile girer, sayilar ParseInt ile dogrulanir.
// Gizli calisma yok: kamera/mikrofon/kayit islemleri ekranda uyari/toast gosterir.

// ============================================================ ortak yardimcilar
using AR = ActionResult;
static AR OkR(const std::string& t) { return {ActionStatus::Ok, t}; }
static AR BadR(const std::string& t) { return {ActionStatus::BadArgs, "[hata] " + t}; }
static AR FailR(const std::string& t) { return {ActionStatus::Failed, "[hata] " + t}; }
static AR DenyR(const std::string& t) { return {ActionStatus::Denied, t}; }

static std::vector<std::string> Lines(const std::string& a) {
    std::vector<std::string> v;
    std::string cur;
    for (char c : a) {
        if (c == '\n') { while (!cur.empty() && cur.back() == '\r') cur.pop_back(); v.push_back(cur); cur.clear(); }
        else cur.push_back(c);
    }
    while (!cur.empty() && cur.back() == '\r') cur.pop_back();
    v.push_back(cur);
    return v;
}
static std::string LnAt(const std::vector<std::string>& v, size_t i) { return i < v.size() ? v[i] : std::string(); }
static std::string TrimS(std::string s) {
    size_t b = 0;
    while (b < s.size() && isspace((unsigned char)s[b])) ++b;
    size_t e = s.size();
    while (e > b && isspace((unsigned char)s[e - 1])) --e;
    return s.substr(b, e - b);
}
static std::vector<std::string> Words(const std::string& s) {
    std::vector<std::string> v;
    std::istringstream is(s);
    std::string w;
    while (is >> w) v.push_back(w);
    return v;
}
static bool ParseInt(const std::string& s, long long lo, long long hi, long long& out) {
    std::string t = TrimS(s);
    if (t.empty() || t.size() > 18) return false;
    size_t i = 0;
    if (t[0] == '-') i = 1;
    if (i >= t.size()) return false;
    for (size_t k = i; k < t.size(); ++k) if (!isdigit((unsigned char)t[k])) return false;
    long long v = atoll(t.c_str());
    if (v < lo || v > hi) return false;
    out = v;
    return true;
}
static bool ParseOnOff(const std::string& s, bool& v) {
    std::string t = Upper(TrimS(s));
    if (t == "ON" || t == "1" || t == "TRUE" || t == "AC" || t == "ACIK") { v = true; return true; }
    if (t == "OFF" || t == "0" || t == "FALSE" || t == "KAPAT" || t == "KAPALI") { v = false; return true; }
    return false;
}
// PowerShell tek tirnakli dize: kontrol karakterleri ve akilli tirnaklar atilir, ' -> ''
static std::string PsQ(const std::string& s) {
    std::wstring w = W(s), o;
    for (wchar_t c : w) {
        if (c < 32 || c == 0x2018 || c == 0x2019 || c == 0x201A || c == 0x201B) continue;
        if (c == L'\'') o += L"''";
        else o.push_back(c);
    }
    return "'" + U8(o) + "'";
}
static bool HasCtl(const std::string& s) { for (unsigned char c : s) if (c < 32) return true; return false; }

static const char* kB64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
static std::string B64Enc(const uint8_t* d, size_t n) {
    std::string o;
    o.reserve((n + 2) / 3 * 4);
    for (size_t i = 0; i < n; i += 3) {
        uint32_t v = d[i] << 16;
        if (i + 1 < n) v |= d[i + 1] << 8;
        if (i + 2 < n) v |= d[i + 2];
        o.push_back(kB64[(v >> 18) & 63]);
        o.push_back(kB64[(v >> 12) & 63]);
        o.push_back(i + 1 < n ? kB64[(v >> 6) & 63] : '=');
        o.push_back(i + 2 < n ? kB64[v & 63] : '=');
    }
    return o;
}
static bool B64Dec(const std::string& s, std::vector<uint8_t>& out) {
    out.clear();
    uint32_t acc = 0;
    int bits = 0;
    for (unsigned char c : s) {
        if (c == '=' || c == '\r' || c == '\n' || c == ' ') continue;
        const char* p = strchr(kB64, c);
        if (!p || !c) return false;
        acc = (acc << 6) | (uint32_t)(p - kB64);
        bits += 6;
        if (bits >= 8) { bits -= 8; out.push_back((uint8_t)((acc >> bits) & 0xFF)); }
    }
    return true;
}

static bool LocalConfirm(const std::string& text) {
    int r = MessageBoxW(nullptr, W(text + "\n\nBu işlemi onaylıyor musunuz?").c_str(), L"NEXORA - Yerel onayınız gerekiyor",
                        MB_YESNO | MB_ICONWARNING | MB_TOPMOST | MB_SETFOREGROUND | MB_DEFBUTTON2);
    return r == IDYES;
}

// Komut calistirma: NEXORA'nin en riskli yetkisi - daha ciddi/goze carpici onay penceresi.
static bool LocalConfirmCmd(const std::string& text) {
    MessageBeep(MB_ICONHAND);
    int r = MessageBoxW(nullptr,
                        W("\xE2\x9A\xA0 YÖNETİCİ BU BİLGİSAYARDA KOMUT ÇALIŞTIRMAK İSTİYOR \xE2\x9A\xA0\n\n" + text +
                          "\n\nBu, NEXORA'nın EN RİSKLİ yetkisidir. Karşıdaki kişiyi ve komutu TANIMIYORSANIZ HAYIR deyin.\n\nOnaylıyor musunuz?")
                            .c_str(),
                        L"\xE2\x9A\xA0 NEXORA — KRİTİK: KOMUT ONAYI GEREKİYOR", MB_YESNO | MB_ICONHAND | MB_TOPMOST | MB_SETFOREGROUND | MB_DEFBUTTON2);
    return r == IDYES;
}

static std::string NowStamp() {
    SYSTEMTIME t;
    GetLocalTime(&t);
    char b[32];
    snprintf(b, sizeof b, "%04d%02d%02d_%02d%02d%02d", t.wYear, t.wMonth, t.wDay, t.wHour, t.wMinute, t.wSecond);
    return b;
}
static std::wstring OutDir(int csidl, const wchar_t* sub) {
    std::wstring d = CsidlPath(csidl) + L"\\" + sub;
    CreateDirectoryW(d.c_str(), nullptr);
    return d;
}
static bool WriteAll(const std::wstring& path, const void* d, size_t n) {
    HANDLE h = CreateFileW(path.c_str(), GENERIC_WRITE, 0, nullptr, CREATE_NEW, FILE_ATTRIBUTE_NORMAL, nullptr);
    if (h == INVALID_HANDLE_VALUE) return false;
    DWORD w = 0;
    BOOL ok = WriteFile(h, d, (DWORD)n, &w, nullptr);
    CloseHandle(h);
    return ok && w == n;
}
// PowerShell'i GECICI .ps1 DOSYASINA yazip -File ile calistirir.
// (Eskiden -EncodedCommand tek satir olarak cmd.exe'ye veriliyordu; cmd.exe'nin ic komut satiri siniri ~8191
//  karakter oldugundan orta boy betiklerde bile "The command line is too long." hatasi veriyordu. Dosya
//  tabanli calistirmada boyle bir sinir yok.)
static std::string RunPS(const std::string& script, int timeoutMs = 60000) {
    std::string full = "$ProgressPreference='SilentlyContinue';$ErrorActionPreference='Continue';" + script;
    wchar_t tmp[MAX_PATH];
    GetTempPathW(MAX_PATH, tmp);
    std::wstring p = std::wstring(tmp) + L"nexora_ps_" + W(NowStamp()) + L".ps1";
    std::string withBom;  // UTF-8 BOM: PowerShell Turkce/unicode karakterleri dogru okusun
    withBom.reserve(full.size() + 3);
    withBom += '\xEF'; withBom += '\xBB'; withBom += '\xBF';
    withBom += full;
    if (!WriteAll(p, withBom.data(), withBom.size())) return "[hata] gecici betik yazilamadi";
    std::string out = RunCapture("powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File \"" + U8(p) + "\"", timeoutMs);
    DeleteFileW(p.c_str());
    return out;
}
static AR PsResult(const std::string& script, int timeoutMs = 60000) {
    std::string o = RunPS(script, timeoutMs);
    if (TrimS(o).empty()) o = "Tamamlandi (cikti yok)";
    return OkR(o);
}

// Yerel ikinci onay: bilgisayarin basindaki kisi Evet demeden yikici islem yapilmaz.
// (Uzaktan enjekte edilen tiklar NEXORA'nin kendi pencerelerine ulasamaz.)
static bool IsAdminToken() {
    BOOL r = FALSE;
    HANDLE tok = nullptr;
    if (OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &tok)) {
        TOKEN_ELEVATION e{};
        DWORD n = 0;
        if (GetTokenInformation(tok, TokenElevation, &e, sizeof e, &n)) r = e.TokenIsElevated;
        CloseHandle(tok);
    }
    return r != FALSE;
}

// ---- kayit defteri yardimcilari (yerel, dogrudan API)
static bool RegSetDw(HKEY root, const wchar_t* sub, const wchar_t* name, DWORD v) {
    HKEY k;
    if (RegCreateKeyExW(root, sub, 0, nullptr, 0, KEY_SET_VALUE, nullptr, &k, nullptr) != ERROR_SUCCESS) return false;
    LONG r = RegSetValueExW(k, name, 0, REG_DWORD, (const BYTE*)&v, sizeof v);
    RegCloseKey(k);
    return r == ERROR_SUCCESS;
}
static bool RegSetSz(HKEY root, const wchar_t* sub, const wchar_t* name, const std::wstring& v) {
    HKEY k;
    if (RegCreateKeyExW(root, sub, 0, nullptr, 0, KEY_SET_VALUE, nullptr, &k, nullptr) != ERROR_SUCCESS) return false;
    LONG r = RegSetValueExW(k, name, 0, REG_SZ, (const BYTE*)v.c_str(), (DWORD)((v.size() + 1) * 2));
    RegCloseKey(k);
    return r == ERROR_SUCCESS;
}
static bool RegGetDw(HKEY root, const wchar_t* sub, const wchar_t* name, DWORD& out) {
    HKEY k;
    if (RegOpenKeyExW(root, sub, 0, KEY_QUERY_VALUE, &k) != ERROR_SUCCESS) return false;
    DWORD sz = sizeof out, type = 0;
    LONG r = RegQueryValueExW(k, name, nullptr, &type, (BYTE*)&out, &sz);
    RegCloseKey(k);
    return r == ERROR_SUCCESS && type == REG_DWORD;
}
static void BroadcastSetting(const wchar_t* area) {
    DWORD_PTR res = 0;
    SendMessageTimeoutW(HWND_BROADCAST, WM_SETTINGCHANGE, 0, (LPARAM)area, SMTO_ABORTIFHUNG, 2000, &res);
}
static std::string RandomPassword(int n) {
    static const char* al = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    std::string p;
    for (int i = 0; i < n; ++i) {
        uint32_t v = 0;
        BCryptGenRandom(nullptr, (PUCHAR)&v, sizeof v, BCRYPT_USE_SYSTEM_PREFERRED_RNG);
        p.push_back(al[v % strlen(al)]);
    }
    return p;
}

// ---- JPEG yardimcilari (GDI+)
static bool GdiJpeg(Gdiplus::Bitmap& bm, int q, std::vector<uint8_t>& out) {
    CLSID jc;
    if (!GetJpegClsid(&jc)) return false;
    ULONG qq = (ULONG)max(10, min(95, q));
    Gdiplus::EncoderParameters ep;
    ep.Count = 1;
    ep.Parameter[0].Guid = Gdiplus::EncoderQuality;
    ep.Parameter[0].Type = Gdiplus::EncoderParameterValueTypeLong;
    ep.Parameter[0].NumberOfValues = 1;
    ep.Parameter[0].Value = &qq;
    IStream* st = nullptr;
    if (CreateStreamOnHGlobal(nullptr, TRUE, &st) != S_OK) return false;
    bool ok = false;
    if (bm.Save(st, &jc, &ep) == Gdiplus::Ok) {
        HGLOBAL hg = nullptr;
        GetHGlobalFromStream(st, &hg);
        SIZE_T n = GlobalSize(hg);
        STATSTG ss{};
        if (st->Stat(&ss, STATFLAG_NONAME) == S_OK) n = (SIZE_T)ss.cbSize.QuadPart;
        void* p = GlobalLock(hg);
        out.assign((uint8_t*)p, (uint8_t*)p + n);
        GlobalUnlock(hg);
        ok = true;
    }
    st->Release();
    return ok;
}
// maxBytes'a sigana kadar kucultur
static bool JpegLimited(Gdiplus::Bitmap& src, size_t maxBytes, std::vector<uint8_t>& out, int& ow, int& oh) {
    int sw = (int)src.GetWidth(), sh = (int)src.GetHeight();
    const int steps[] = {100, 70, 50, 35, 25, 15};
    for (int s : steps) {
        int dw = max(16, sw * s / 100), dh = max(16, sh * s / 100);
        Gdiplus::Bitmap t(dw, dh, PixelFormat24bppRGB);
        {
            Gdiplus::Graphics g(&t);
            g.SetInterpolationMode(Gdiplus::InterpolationModeHighQualityBilinear);
            g.DrawImage(&src, 0, 0, dw, dh);
        }
        if (GdiJpeg(t, 65, out) && out.size() <= maxBytes) { ow = dw; oh = dh; return true; }
    }
    return false;
}

// ---- Basit MJPEG-AVI yazici (ek kutuphane gerekmez; cogu oynatici acar)
struct AviWriter {
    FILE* f = nullptr;
    int w = 0, h = 0, fps = 1;
    uint32_t frames = 0, maxChunk = 0, moviBytes = 4;
    std::vector<std::pair<uint32_t, uint32_t>> idx;  // offset, size
    static void P32(std::vector<uint8_t>& b, uint32_t v) { for (int i = 0; i < 4; ++i) b.push_back((uint8_t)(v >> (8 * i))); }
    static void P16(std::vector<uint8_t>& b, uint16_t v) { b.push_back((uint8_t)v); b.push_back((uint8_t)(v >> 8)); }
    static void PF(std::vector<uint8_t>& b, const char* c) { for (int i = 0; i < 4; ++i) b.push_back((uint8_t)c[i]); }
    std::vector<uint8_t> Header(uint32_t fileSize) const {
        std::vector<uint8_t> b;
        PF(b, "RIFF"); P32(b, fileSize >= 8 ? fileSize - 8 : 0); PF(b, "AVI ");
        PF(b, "LIST"); P32(b, 192); PF(b, "hdrl");
        PF(b, "avih"); P32(b, 56);
        P32(b, 1000000u / (uint32_t)fps); P32(b, 0); P32(b, 0); P32(b, 0x10); P32(b, frames); P32(b, 0); P32(b, 1);
        P32(b, maxChunk); P32(b, (uint32_t)w); P32(b, (uint32_t)h);
        for (int i = 0; i < 4; ++i) P32(b, 0);
        PF(b, "LIST"); P32(b, 116); PF(b, "strl");
        PF(b, "strh"); P32(b, 56);
        PF(b, "vids"); PF(b, "MJPG"); P32(b, 0); P16(b, 0); P16(b, 0); P32(b, 0);
        P32(b, 1); P32(b, (uint32_t)fps); P32(b, 0); P32(b, frames); P32(b, maxChunk); P32(b, 0xFFFFFFFFu); P32(b, 0);
        P16(b, 0); P16(b, 0); P16(b, (uint16_t)w); P16(b, (uint16_t)h);
        PF(b, "strf"); P32(b, 40);
        P32(b, 40); P32(b, (uint32_t)w); P32(b, (uint32_t)h); P16(b, 1); P16(b, 24); PF(b, "MJPG");
        P32(b, (uint32_t)(w * h * 3)); P32(b, 0); P32(b, 0); P32(b, 0); P32(b, 0);
        PF(b, "LIST"); P32(b, moviBytes); PF(b, "movi");
        return b;  // 224 bayt
    }
    bool open(const std::wstring& path, int W_, int H_, int FPS) {
        w = W_; h = H_; fps = max(1, FPS);
        f = _wfopen(path.c_str(), L"wb");
        if (!f) return false;
        auto hd = Header(0);
        fwrite(hd.data(), 1, hd.size(), f);
        return true;
    }
    bool add(const std::vector<uint8_t>& jpg) {
        if (!f) return false;
        uint32_t off = (uint32_t)(ftell(f) - 220);
        std::vector<uint8_t> hd;
        PF(hd, "00dc"); P32(hd, (uint32_t)jpg.size());
        fwrite(hd.data(), 1, 8, f);
        fwrite(jpg.data(), 1, jpg.size(), f);
        uint32_t pad = jpg.size() & 1;
        if (pad) fputc(0, f);
        idx.push_back({off, (uint32_t)jpg.size()});
        moviBytes += 8 + (uint32_t)jpg.size() + pad;
        maxChunk = max(maxChunk, (uint32_t)jpg.size());
        ++frames;
        return true;
    }
    bool finish() {
        if (!f) return false;
        std::vector<uint8_t> ix;
        PF(ix, "idx1"); P32(ix, (uint32_t)idx.size() * 16);
        for (auto& e : idx) { PF(ix, "00dc"); P32(ix, 0x10); P32(ix, e.first); P32(ix, e.second); }
        fwrite(ix.data(), 1, ix.size(), f);
        uint32_t total = (uint32_t)ftell(f);
        auto hd = Header(total);
        fseek(f, 0, SEEK_SET);
        fwrite(hd.data(), 1, hd.size(), f);
        fclose(f);
        f = nullptr;
        return frames > 0;
    }
};

// ============================================================ pencere bulma (WIN.*, SCR.WINDOW_ONLY)
struct FindWinCtx { std::wstring needle; HWND found = nullptr; };
static BOOL CALLBACK FindWinProc(HWND h, LPARAM lp) {
    auto* c = (FindWinCtx*)lp;
    if (!IsWindowVisible(h) || IsOurWindow(h)) return TRUE;
    wchar_t t[256] = {0};
    GetWindowTextW(h, t, 256);
    if (!t[0]) return TRUE;
    std::wstring a = t;
    CharLowerBuffW(&a[0], (DWORD)a.size());
    if (a.find(c->needle) != std::wstring::npos) { c->found = h; return FALSE; }
    return TRUE;
}
static HWND FindWinByArg(const std::string& a0) {
    std::string a = TrimS(a0);
    if (a.empty()) return nullptr;
    bool digits = true;
    for (unsigned char c : a) if (!isdigit(c)) { digits = false; break; }
    if (digits && a.size() <= 18) {
        HWND h = (HWND)(UINT_PTR)strtoull(a.c_str(), nullptr, 10);
        if (IsWindow(h) && IsWindowVisible(h) && !IsOurWindow(h) && GetAncestor(h, GA_ROOT) == h) return h;
        return nullptr;
    }
    FindWinCtx c;
    c.needle = W(a);
    CharLowerBuffW(&c.needle[0], (DWORD)c.needle.size());
    EnumWindows(FindWinProc, (LPARAM)&c);
    return c.found;
}
static std::string WinTitle(HWND h) {
    wchar_t t[256] = {0};
    GetWindowTextW(h, t, 256);
    return U8(t);
}

// ============================================================ ekran
static std::atomic<HWND> g_capWnd{nullptr};
static RECT CaptureRect(int monitor) {
    HWND w = g_capWnd.load();
    if (w && IsWindow(w) && !IsIconic(w)) {
        RECT r;
        if (GetWindowRect(w, &r) && r.right - r.left > 40 && r.bottom - r.top > 40) {
            int vx = GetSystemMetrics(SM_XVIRTUALSCREEN), vy = GetSystemMetrics(SM_YVIRTUALSCREEN);
            int vw = GetSystemMetrics(SM_CXVIRTUALSCREEN), vh = GetSystemMetrics(SM_CYVIRTUALSCREEN);
            r.left = max(r.left, (LONG)vx); r.top = max(r.top, (LONG)vy);
            r.right = min(r.right, (LONG)(vx + vw)); r.bottom = min(r.bottom, (LONG)(vy + vh));
            if (r.right > r.left && r.bottom > r.top) return r;
        }
    }
    return MonitorRect(monitor);
}

static std::string MonitorListString() {
    std::ostringstream os;
    int n = MonitorCount();
    for (int i = 1; i <= n; ++i) {
        RECT r = MonitorRect(i);
        os << "Monitor " << i << ": " << (r.right - r.left) << "x" << (r.bottom - r.top) << " konum(" << r.left << "," << r.top << ")" << (i == 1 ? "  [ana]" : "") << "\n";
    }
    return os.str();
}

// Gecici ekran modu: 20 sn sonra otomatik geri alinir (KEEP yazilmazsa) -> kullanici ekransiz kalmaz
static AR ApplyDisplayMode(DEVMODEW dm, bool keep) {
    LONG r = ChangeDisplaySettingsExW(nullptr, &dm, nullptr, CDS_TEST, nullptr);
    if (r != DISP_CHANGE_SUCCESSFUL) return FailR("Bu ekran modu desteklenmiyor");
    r = ChangeDisplaySettingsExW(nullptr, &dm, nullptr, keep ? CDS_UPDATEREGISTRY : CDS_FULLSCREEN, nullptr);
    if (r != DISP_CHANGE_SUCCESSFUL) return FailR("Mod uygulanamadi (kod " + std::to_string(r) + ")");
    if (!keep) {
        std::thread([] { Sleep(20000); ChangeDisplaySettingsExW(nullptr, nullptr, nullptr, 0, nullptr); }).detach();
        return OkR("Uygulandi. 20 saniye sonra otomatik GERI ALINACAK. Kalici yapmak icin argumanin sonuna KEEP yazin.");
    }
    return OkR("Uygulandi ve kalici yapildi.");
}
static bool HasKeep(const std::string& a) { return Upper(a).find("KEEP") != std::string::npos; }

// ---- ekran uzerine cizim / isaretci / beyaz tahta
struct Shape { char k = 'L'; int a = 0, b = 0, c = 0, d = 0; COLORREF col = RGB(255, 40, 40); std::wstring t; };
static COLORREF ColorByName(const std::string& n, COLORREF def) {
    std::string u = Upper(n);
    if (u == "RED") return RGB(255, 40, 40);
    if (u == "GREEN") return RGB(40, 220, 90);
    if (u == "BLUE") return RGB(60, 130, 255);
    if (u == "YELLOW") return RGB(255, 230, 40);
    if (u == "ORANGE") return RGB(255, 150, 30);
    if (u == "WHITE") return RGB(255, 255, 255);
    if (u == "BLACK") return RGB(10, 10, 10);
    if (u == "PINK") return RGB(255, 90, 190);
    return def;
}
// Satirlar: "L x1 y1 x2 y2 [RENK]" | "R x1 y1 x2 y2 [RENK]" | "C x y r [RENK]" | "T x y metin" ; koordinat = yuzde 0..100
static bool ParseShapes(const std::string& arg, std::vector<Shape>& out, bool& clear, std::string& err) {
    clear = false;
    for (auto& ln : Lines(arg)) {
        std::string l = TrimS(ln);
        if (l.empty()) continue;
        if (Upper(l) == "CLEAR") { clear = true; continue; }
        char k = (char)toupper((unsigned char)l[0]);
        std::string rest = l.size() > 1 ? l.substr(1) : "";
        Shape s;
        s.k = k;
        if (k == 'T') {
            auto w = Words(rest);
            long long x, y;
            if (w.size() < 3 || !ParseInt(w[0], 0, 100, x) || !ParseInt(w[1], 0, 100, y)) { err = "T x y metin"; return false; }
            s.a = (int)x; s.b = (int)y;
            size_t p = 0;
            auto skipSp = [&] { while (p < rest.size() && isspace((unsigned char)rest[p])) ++p; };
            auto skipTok = [&] { while (p < rest.size() && !isspace((unsigned char)rest[p])) ++p; };
            skipSp(); skipTok(); skipSp(); skipTok(); skipSp();
            s.t = W(rest.substr(p).substr(0, 120));
            s.col = RGB(255, 230, 40);
        } else if (k == 'L' || k == 'R' || k == 'C') {
            auto w = Words(rest);
            size_t need = (k == 'C') ? 3 : 4;
            if (w.size() < need) { err = std::string(1, k) + ": eksik sayi"; return false; }
            long long v[4] = {0, 0, 0, 0};
            for (size_t i = 0; i < need; ++i) if (!ParseInt(w[i], 0, 100, v[i])) { err = "koordinat 0-100 olmali"; return false; }
            s.a = (int)v[0]; s.b = (int)v[1]; s.c = (int)v[2]; s.d = (int)v[3];
            if (w.size() > need) s.col = ColorByName(w[need], s.col);
        } else { err = "bilinmeyen komut: " + l.substr(0, 20); return false; }
        out.push_back(s);
        if (out.size() > 300) { err = "en fazla 300 sekil"; return false; }
    }
    return true;
}
static void DrawShapes(HDC dc, RECT rc, const std::vector<Shape>& shapes, int penW) {
    int W_ = rc.right - rc.left, H_ = rc.bottom - rc.top;
    auto px = [&](int p) { return rc.left + W_ * p / 100; };
    auto py = [&](int p) { return rc.top + H_ * p / 100; };
    SetBkMode(dc, TRANSPARENT);
    for (auto& s : shapes) {
        HPEN pen = CreatePen(PS_SOLID, penW, s.col);
        HGDIOBJ op = SelectObject(dc, pen);
        HGDIOBJ ob = SelectObject(dc, GetStockObject(NULL_BRUSH));
        if (s.k == 'L') { MoveToEx(dc, px(s.a), py(s.b), nullptr); LineTo(dc, px(s.c), py(s.d)); }
        else if (s.k == 'R') Rectangle(dc, px(s.a), py(s.b), px(s.c), py(s.d));
        else if (s.k == 'C') { int r = W_ * s.c / 100; Ellipse(dc, px(s.a) - r, py(s.b) - r, px(s.a) + r, py(s.b) + r); }
        else if (s.k == 'T') {
            HFONT f = MakeFont(26, true);
            HGDIOBJ of = SelectObject(dc, f);
            SetTextColor(dc, s.col);
            TextOutW(dc, px(s.a), py(s.b), s.t.c_str(), (int)s.t.size());
            SelectObject(dc, of);
            DeleteObject(f);
        }
        SelectObject(dc, ob);
        SelectObject(dc, op);
        DeleteObject(pen);
    }
}

struct OvlData { std::vector<Shape> shapes; int mode = 0; DWORD endTick = 0; };  // mode 1: cizim, 2: isaretci
static LRESULT CALLBACK OvlProc(HWND h, UINT m, WPARAM w, LPARAM l) {
    auto* d = (OvlData*)GetWindowLongPtrW(h, GWLP_USERDATA);
    switch (m) {
        case WM_NCCREATE: {
            d = (OvlData*)((CREATESTRUCTW*)l)->lpCreateParams;
            SetWindowLongPtrW(h, GWLP_USERDATA, (LONG_PTR)d);
            return TRUE;
        }
        case WM_CREATE: SetTimer(h, 1, 16, nullptr); return 0;
        case WM_TIMER:
            if (!d || GetTickCount() > d->endTick) { DestroyWindow(h); return 0; }
            if (d->mode == 2) {
                POINT p;
                GetCursorPos(&p);
                SetWindowPos(h, HWND_TOPMOST, p.x - 45, p.y - 45, 0, 0, SWP_NOSIZE | SWP_NOACTIVATE);
                InvalidateRect(h, nullptr, FALSE);
            }
            return 0;
        case WM_ERASEBKGND: return 1;
        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC dc = BeginPaint(h, &ps);
            RECT rc;
            GetClientRect(h, &rc);
            HBRUSH bk = CreateSolidBrush(RGB(0, 0, 0));
            FillRect(dc, &rc, bk);
            DeleteObject(bk);
            if (d && d->mode == 1) DrawShapes(dc, rc, d->shapes, 4);
            else if (d && d->mode == 2) {
                float ph = (float)((GetTickCount() / 8) % 100) / 100.f;
                int grow = (int)(6 * ph);
                HPEN p1 = CreatePen(PS_SOLID, 6, RGB(255, 220, 40));
                HGDIOBJ op = SelectObject(dc, p1);
                HGDIOBJ ob = SelectObject(dc, GetStockObject(NULL_BRUSH));
                Ellipse(dc, 6 - grow, 6 - grow, rc.right - 6 + grow, rc.bottom - 6 + grow);
                SelectObject(dc, ob);
                SelectObject(dc, op);
                DeleteObject(p1);
            }
            EndPaint(h, &ps);
            return 0;
        }
        case WM_NCDESTROY: delete d; SetWindowLongPtrW(h, GWLP_USERDATA, 0); PostQuitMessage(0); return DefWindowProcW(h, m, w, l);
    }
    return DefWindowProcW(h, m, w, l);
}
static void RunOverlay(OvlData* d) {
    static std::once_flag once;
    std::call_once(once, [] {
        WNDCLASSEXW wc{sizeof wc};
        wc.lpfnWndProc = OvlProc;
        wc.hInstance = GetModuleHandleW(nullptr);
        wc.lpszClassName = L"NexoraOverlayFx";
        wc.hCursor = LoadCursorW(nullptr, IDC_ARROW);
        RegisterClassExW(&wc);
    });
    int vx = GetSystemMetrics(SM_XVIRTUALSCREEN), vy = GetSystemMetrics(SM_YVIRTUALSCREEN);
    int vw = GetSystemMetrics(SM_CXVIRTUALSCREEN), vh = GetSystemMetrics(SM_CYVIRTUALSCREEN);
    int x = vx, y = vy, w = vw, h = vh;
    if (d->mode == 2) { x = 0; y = 0; w = 90; h = 90; }
    HWND wnd = CreateWindowExW(WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_TOPMOST | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE, L"NexoraOverlayFx", L"NEXORA cizim",
                               WS_POPUP, x, y, w, h, nullptr, nullptr, GetModuleHandleW(nullptr), d);
    if (!wnd) { delete d; return; }
    SetLayeredWindowAttributes(wnd, RGB(0, 0, 0), 0, LWA_COLORKEY);
    ShowWindow(wnd, SW_SHOWNOACTIVATE);
    MSG msg;
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) { TranslateMessage(&msg); DispatchMessageW(&msg); }
}

// ---- Beyaz tahta (ortak, normal pencere; yonetilen taraf da fareyle cizebilir, kapatabilir)
static std::mutex g_wbMu;
static std::vector<Shape> g_wbShapes;
static std::atomic<HWND> g_wbWnd{nullptr};
static LRESULT CALLBACK WbProc(HWND h, UINT m, WPARAM w, LPARAM l) {
    static bool down = false;
    static POINT last{0, 0};
    switch (m) {
        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC dc = BeginPaint(h, &ps);
            RECT rc;
            GetClientRect(h, &rc);
            HBRUSH bk = CreateSolidBrush(RGB(250, 250, 252));
            FillRect(dc, &rc, bk);
            DeleteObject(bk);
            std::lock_guard<std::mutex> lk(g_wbMu);
            DrawShapes(dc, rc, g_wbShapes, 3);
            EndPaint(h, &ps);
            return 0;
        }
        case WM_ERASEBKGND: return 1;
        case WM_APP + 1: InvalidateRect(h, nullptr, FALSE); return 0;
        case WM_LBUTTONDOWN: down = true; last = {(short)LOWORD(l), (short)HIWORD(l)}; SetCapture(h); return 0;
        case WM_LBUTTONUP: down = false; ReleaseCapture(); return 0;
        case WM_MOUSEMOVE:
            if (down) {
                RECT rc;
                GetClientRect(h, &rc);
                POINT p{(short)LOWORD(l), (short)HIWORD(l)};
                int cw = max(1L, rc.right), ch = max(1L, rc.bottom);
                Shape s;
                s.k = 'L'; s.col = RGB(30, 90, 220);
                s.a = last.x * 100 / cw; s.b = last.y * 100 / ch; s.c = p.x * 100 / cw; s.d = p.y * 100 / ch;
                { std::lock_guard<std::mutex> lk(g_wbMu); if (g_wbShapes.size() < 4000) g_wbShapes.push_back(s); }
                last = p;
                InvalidateRect(h, nullptr, FALSE);
            }
            return 0;
        case WM_CLOSE: DestroyWindow(h); return 0;
        case WM_DESTROY: g_wbWnd = nullptr; PostQuitMessage(0); return 0;
    }
    return DefWindowProcW(h, m, w, l);
}
static void WbThread() {
    WNDCLASSEXW wc{sizeof wc};
    wc.lpfnWndProc = WbProc;
    wc.hInstance = GetModuleHandleW(nullptr);
    wc.lpszClassName = L"NexoraWhiteboard";
    wc.hCursor = LoadCursorW(nullptr, IDC_CROSS);
    RegisterClassExW(&wc);
    HWND w = CreateWindowExW(WS_EX_TOPMOST, L"NexoraWhiteboard", L"NEXORA - Ortak beyaz tahta (kapatmak için X)", WS_OVERLAPPEDWINDOW | WS_VISIBLE, 120, 120, 900, 600,
                             nullptr, nullptr, GetModuleHandleW(nullptr), nullptr);
    g_wbWnd = w;
    MSG msg;
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) { TranslateMessage(&msg); DispatchMessageW(&msg); }
}

// ============================================================ girdi yardimcilari
static bool InputOk() { return !g_inputPaused && !IsOurWindow(GetForegroundWindow()); }
static bool IsExtKey(WORD k) { return (k >= VK_PRIOR && k <= VK_DOWN) || k == VK_INSERT || k == VK_DELETE || k == VK_RWIN || k == VK_LWIN; }
static void KeyTap(WORD vk, bool ext = false) {
    if (IsExtKey(vk)) ext = true;
    INPUT in[2]{};
    for (int i = 0; i < 2; ++i) {
        in[i].type = INPUT_KEYBOARD;
        in[i].ki.wVk = vk;
        in[i].ki.wScan = (WORD)MapVirtualKeyW(vk, MAPVK_VK_TO_VSC);
        in[i].ki.dwFlags = (i ? KEYEVENTF_KEYUP : 0) | (ext ? KEYEVENTF_EXTENDEDKEY : 0);
    }
    SendInput(2, in, sizeof(INPUT));
}
static void Chord(std::initializer_list<WORD> keys) {
    std::vector<INPUT> v;
    for (WORD k : keys) { INPUT i{}; i.type = INPUT_KEYBOARD; i.ki.wVk = k; i.ki.wScan = (WORD)MapVirtualKeyW(k, MAPVK_VK_TO_VSC); if (IsExtKey(k)) i.ki.dwFlags |= KEYEVENTF_EXTENDEDKEY; v.push_back(i); }
    std::vector<WORD> ks(keys);
    for (size_t i = ks.size(); i-- > 0;) { INPUT u{}; u.type = INPUT_KEYBOARD; u.ki.wVk = ks[i]; u.ki.wScan = (WORD)MapVirtualKeyW(ks[i], MAPVK_VK_TO_VSC); u.ki.dwFlags = KEYEVENTF_KEYUP | (IsExtKey(ks[i]) ? KEYEVENTF_EXTENDEDKEY : 0); v.push_back(u); }
    SendInput((UINT)v.size(), v.data(), sizeof(INPUT));
}
static void TypeUnicode(const std::wstring& s) {
    for (wchar_t c : s) {
        INPUT in[2]{};
        for (int i = 0; i < 2; ++i) { in[i].type = INPUT_KEYBOARD; in[i].ki.wScan = c; in[i].ki.dwFlags = KEYEVENTF_UNICODE | (i ? KEYEVENTF_KEYUP : 0); }
        SendInput(2, in, sizeof(INPUT));
        Sleep(8);
    }
}

// Dokunmatik enjeksiyon (Windows 8+): dinamik yuklenir
typedef BOOL(WINAPI* PFN_InitTouch)(UINT32, DWORD);
typedef BOOL(WINAPI* PFN_InjectTouch)(UINT32, const POINTER_TOUCH_INFO*);
static bool TouchSend(PFN_InjectTouch fn, const POINT* pts, int n, DWORD flags) {
    POINTER_TOUCH_INFO ti[2]{};
    for (int i = 0; i < n && i < 2; ++i) {
        ti[i].pointerInfo.pointerType = PT_TOUCH;
        ti[i].pointerInfo.pointerId = (UINT32)i;
        ti[i].pointerInfo.pointerFlags = flags;
        ti[i].pointerInfo.ptPixelLocation = pts[i];
        ti[i].touchFlags = TOUCH_FLAG_NONE;
        ti[i].touchMask = TOUCH_MASK_CONTACTAREA | TOUCH_MASK_ORIENTATION | TOUCH_MASK_PRESSURE;
        ti[i].orientation = 90;
        ti[i].pressure = 32000;
        ti[i].rcContact = RECT{pts[i].x - 2, pts[i].y - 2, pts[i].x + 2, pts[i].y + 2};
    }
    return fn((UINT32)n, ti) != FALSE;
}

// ============================================================ pano yardimcilari
static HBITMAP ScreenToBitmap(int monitor) {
    RECT mr = CaptureRect(monitor);
    int sw = mr.right - mr.left, sh = mr.bottom - mr.top;
    HDC scr = GetDC(nullptr);
    HDC mem = CreateCompatibleDC(scr);
    HBITMAP bmp = CreateCompatibleBitmap(scr, sw, sh);
    HGDIOBJ old = SelectObject(mem, bmp);
    BitBlt(mem, 0, 0, sw, sh, scr, mr.left, mr.top, SRCCOPY | CAPTUREBLT);
    SelectObject(mem, old);
    DeleteDC(mem);
    ReleaseDC(nullptr, scr);
    return bmp;
}

// ============================================================ tablo
using ExtFn = std::function<AR(const std::string&, const ActionCtx&)>;
using ExtMap = std::map<std::string, ExtFn>;
#define EXT(KEY) m[KEY] = [](const std::string& a, const ActionCtx& c) -> AR

static std::atomic<bool> g_recBusy{false};

static void Reg_SCR(ExtMap& m) {
    EXT("SCR.RECORD") {
        auto w = Words(a);
        long long sec = 10, fps = 2;
        if (w.size() > 0 && !ParseInt(w[0], 1, 300, sec)) return BadR("sure 1-300 sn");
        if (w.size() > 1 && !ParseInt(w[1], 1, 5, fps)) return BadR("fps 1-5");
        if (g_recBusy.exchange(true)) return DenyR("Zaten bir kayit suruyor");
        std::wstring path = OutDir(CSIDL_MYVIDEO, L"NEXORA_Kayit") + L"\\ekran_" + W(NowStamp()) + L".avi";
        auto toast = c.toast;
        int mon = 1;
        std::thread([=] {
            if (toast) toast("EKRAN KAYDI BASLADI (" + std::to_string(sec) + " sn)");
            AviWriter av;
            bool open = false;
            DWORD t0 = GetTickCount();
            while (GetTickCount() - t0 < (DWORD)sec * 1000) {
                std::vector<uint8_t> j;
                int fw, fh;
                if (CaptureJpeg(mon, 50, 60, j, fw, fh)) {
                    if (!open) { if (!av.open(path, fw, fh, (int)fps)) break; open = true; }
                    if (fw == av.w && fh == av.h) av.add(j);
                }
                Sleep((DWORD)(1000 / fps));
            }
            if (open) av.finish();
            if (toast) toast("Ekran kaydi bitti");
            g_recBusy = false;
        }).detach();
        return OkR("Kayit basladi (" + std::to_string(sec) + " sn, " + std::to_string(fps) + " kare/sn). Dosya, sizin bilgisayarinizda: " + U8(path));
    };
    EXT("SCR.MONITOR_PICK") {
        std::string t = TrimS(a);
        if (t.empty()) return OkR(MonitorListString());
        long long n;
        if (!ParseInt(t, 1, MonitorCount(), n)) return BadR("monitor numarasi 1-" + std::to_string(MonitorCount()));
        if (!c.setMonitor) return FailR("bu oturum monitor degistirmeyi desteklemiyor");
        c.setMonitor((int)n);
        return OkR("Izlenen monitor: " + std::to_string(n) + "\n" + MonitorListString());
    };
    EXT("SCR.WINDOW_ONLY") {
        std::string t = TrimS(a);
        if (t.empty() || Upper(t) == "OFF") { g_capWnd = nullptr; return OkR("Tek pencere modu kapali: tum ekran paylasiliyor."); }
        HWND h = FindWinByArg(t);
        if (!h) return FailR("pencere bulunamadi (baslik parcasi veya pencere no yazin)");
        g_capWnd = h;
        return OkR("Yalnizca bu pencere paylasiliyor: " + WinTitle(h) + "  (kapatmak icin OFF)");
    };
    EXT("SCR.RESOLUTION_SET") {
        long long w, h;
        auto t = Words(a);
        std::string wh = t.empty() ? "" : t[0];
        size_t x = wh.find_first_of("xX");
        if (x == std::string::npos || !ParseInt(wh.substr(0, x), 640, 15360, w) || !ParseInt(wh.substr(x + 1), 480, 8640, h)) return BadR("bicim: 1920x1080 [KEEP]");
        DEVMODEW dm{};
        dm.dmSize = sizeof dm;
        EnumDisplaySettingsW(nullptr, ENUM_CURRENT_SETTINGS, &dm);
        dm.dmPelsWidth = (DWORD)w; dm.dmPelsHeight = (DWORD)h;
        dm.dmFields = DM_PELSWIDTH | DM_PELSHEIGHT;
        return ApplyDisplayMode(dm, HasKeep(a));
    };
    EXT("SCR.REFRESH_RATE") {
        long long hz;
        auto t = Words(a);
        if (t.empty() || !ParseInt(t[0], 24, 540, hz)) return BadR("bicim: 144 [KEEP]");
        DEVMODEW dm{};
        dm.dmSize = sizeof dm;
        EnumDisplaySettingsW(nullptr, ENUM_CURRENT_SETTINGS, &dm);
        dm.dmDisplayFrequency = (DWORD)hz;
        dm.dmFields = DM_DISPLAYFREQUENCY;
        return ApplyDisplayMode(dm, HasKeep(a));
    };
    EXT("SCR.ORIENTATION") {
        long long deg;
        auto t = Words(a);
        if (t.empty() || !ParseInt(t[0], 0, 270, deg) || deg % 90) return BadR("0, 90, 180 veya 270 [KEEP]");
        DEVMODEW dm{};
        dm.dmSize = sizeof dm;
        EnumDisplaySettingsW(nullptr, ENUM_CURRENT_SETTINGS, &dm);
        DWORD cur = dm.dmDisplayOrientation;
        DWORD want = deg == 0 ? DMDO_DEFAULT : deg == 90 ? DMDO_90 : deg == 180 ? DMDO_180 : DMDO_270;
        if ((cur % 2) != (want % 2)) std::swap(dm.dmPelsWidth, dm.dmPelsHeight);
        dm.dmDisplayOrientation = want;
        dm.dmFields = DM_DISPLAYORIENTATION | DM_PELSWIDTH | DM_PELSHEIGHT;
        return ApplyDisplayMode(dm, HasKeep(a));
    };
    EXT("SCR.BRIGHTNESS") {
        long long v;
        if (!ParseInt(a, 0, 100, v)) return BadR("0-100 arasi bir sayi");
        return PsResult("$m=Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods -ErrorAction SilentlyContinue; if($m){$m|Invoke-CimMethod -MethodName WmiSetBrightness -Arguments @{Timeout=1;Brightness=" + std::to_string(v) + "}|Out-Null;'Parlaklik %" + std::to_string(v) + " yapildi'}else{'Bu ekranin parlakligi yazilimla ayarlanamiyor (masaustu monitoru olabilir)'}");
    };
    EXT("SCR.NIGHTLIGHT") {
        // Gece isigi ayari Windows'ta imzali/ic kayit verisidir; guvenli yol: ayar sayfasini sizin ekraninizda acmak
        ShellExecuteW(nullptr, L"open", L"ms-settings:nightlight", nullptr, nullptr, SW_SHOWNORMAL);
        return OkR("Gece isigi ayar sayfasi sizin ekraninizda acildi (fare kontroluyle acip kapatilabilir).");
    };
    EXT("SCR.HDR") {
        ShellExecuteW(nullptr, L"open", L"ms-settings:display", nullptr, nullptr, SW_SHOWNORMAL);
        return OkR("Ekran ayarlari sayfasi acildi (HDR anahtari orada; Windows tus kisayolu: Win+Alt+B).");
    };
    EXT("SCR.DPI") {
        long long pct;
        if (!ParseInt(a, 100, 300, pct)) return BadR("yuzde: 100,125,150,175,200");
        int logpix = (int)(96 * pct / 100);
        RegSetDw(HKEY_CURRENT_USER, L"Control Panel\\Desktop", L"LogPixels", (DWORD)logpix);
        RegSetDw(HKEY_CURRENT_USER, L"Control Panel\\Desktop", L"Win8DpiScaling", 1);
        return OkR("Olcek %" + std::to_string(pct) + " olarak kaydedildi. Gecerli olmasi icin oturumu kapatip acmak gerekir.");
    };
    EXT("SCR.ANNOTATE") {
        auto* d = new OvlData();
        bool clr;
        std::string err;
        if (!ParseShapes(a, d->shapes, clr, err)) { delete d; return BadR(err + "   (ornek: L 10 10 90 90 RED)"); }
        if (d->shapes.empty()) { delete d; return BadR("en az bir sekil yazin: L/R/C/T"); }
        d->mode = 1;
        d->endTick = GetTickCount() + 20000;
        std::thread([d] { RunOverlay(d); }).detach();
        return OkR("Ekraninizda 20 saniye boyunca cizim gosteriliyor (tiklamalari engellemez).");
    };
    EXT("SCR.POINTER") {
        long long sec = 10;
        if (!TrimS(a).empty() && !ParseInt(a, 1, 60, sec)) return BadR("sure 1-60 sn");
        auto* d = new OvlData();
        d->mode = 2;
        d->endTick = GetTickCount() + (DWORD)sec * 1000;
        std::thread([d] { RunOverlay(d); }).detach();
        return OkR("Fare isaretcisi " + std::to_string(sec) + " saniye vurgulaniyor.");
    };
    EXT("SCR.CLIPBOARD_IMG") {
        HBITMAP bmp = ScreenToBitmap(1);
        if (!bmp) return FailR("ekran alinamadi");
        if (!OpenClipboard(nullptr)) { DeleteObject(bmp); return FailR("pano acilamadi"); }
        EmptyClipboard();
        if (!SetClipboardData(CF_BITMAP, bmp)) { CloseClipboard(); DeleteObject(bmp); return FailR("panoya konamadi"); }
        CloseClipboard();
        return OkR("Ekran goruntusu panoya kopyalandi (Ctrl+V ile yapistirilabilir).");
    };
}

static void Reg_INP(ExtMap& m) {
    EXT("INP.TOUCH") {
        if (!InputOk()) return DenyR("Girdi su an duraklatildi (onay penceresi acik olabilir)");
        static HMODULE u = GetModuleHandleW(L"user32.dll");
        auto init = (PFN_InitTouch)GetProcAddress(u, "InitializeTouchInjection");
        auto inj = (PFN_InjectTouch)GetProcAddress(u, "InjectTouchInput");
        if (!init || !inj) return FailR("bu Windows surumu dokunmatik enjeksiyonu desteklemiyor");
        static bool inited = false;
        if (!inited) { if (!init(2, TOUCH_FEEDBACK_DEFAULT)) return FailR("dokunmatik baslatilamadi (yonetici hakki gerekebilir)"); inited = true; }
        auto w = Words(a);
        if (w.empty()) return BadR("TAP x y | SWIPE x1 y1 x2 y2 [ms] | PINCH x y r1 r2 [ms]   (yuzde 0-100)");
        RECT mr = CaptureRect(1);
        int sw = mr.right - mr.left, sh = mr.bottom - mr.top;
        auto P = [&](long long px, long long py) { return POINT{mr.left + (LONG)(sw * px / 100), mr.top + (LONG)(sh * py / 100)}; };
        std::string op = Upper(w[0]);
        long long v[5] = {0, 0, 0, 0, 400};
        auto num = [&](size_t i, long long lo, long long hi, long long def) { long long r = def; if (i < w.size()) ParseInt(w[i], lo, hi, r); return r; };
        const DWORD DN = POINTER_FLAG_DOWN | POINTER_FLAG_INRANGE | POINTER_FLAG_INCONTACT;
        const DWORD UPD = POINTER_FLAG_UPDATE | POINTER_FLAG_INRANGE | POINTER_FLAG_INCONTACT;
        const DWORD UP = POINTER_FLAG_UP;
        if (op == "TAP") {
            if (w.size() < 3) return BadR("TAP x y");
            v[0] = num(1, 0, 100, 50); v[1] = num(2, 0, 100, 50);
            POINT p = P(v[0], v[1]);
            if (IsOurWindow(WindowFromPoint(p))) return DenyR("NEXORA pencerelerine dokunulamaz");
            TouchSend(inj, &p, 1, DN); Sleep(60); TouchSend(inj, &p, 1, UP);
            return OkR("Dokunma gonderildi");
        }
        if (op == "SWIPE") {
            if (w.size() < 5) return BadR("SWIPE x1 y1 x2 y2 [ms]");
            for (int i = 0; i < 4; ++i) v[i] = num(i + 1, 0, 100, 50);
            long long ms = num(5, 100, 3000, 400);
            POINT a1 = P(v[0], v[1]), b1 = P(v[2], v[3]);
            if (IsOurWindow(WindowFromPoint(a1))) return DenyR("NEXORA pencerelerine dokunulamaz");
            TouchSend(inj, &a1, 1, DN);
            const int steps = 12;
            for (int i = 1; i <= steps; ++i) { POINT p{a1.x + (b1.x - a1.x) * i / steps, a1.y + (b1.y - a1.y) * i / steps}; Sleep((DWORD)(ms / steps)); TouchSend(inj, &p, 1, UPD); }
            TouchSend(inj, &b1, 1, UP);
            return OkR("Kaydirma gonderildi");
        }
        if (op == "PINCH") {
            if (w.size() < 5) return BadR("PINCH x y r1 r2 [ms]  (r: yuzde yaricap)");
            long long cx = num(1, 0, 100, 50), cy = num(2, 0, 100, 50), r1 = num(3, 1, 50, 5), r2 = num(4, 1, 50, 20), ms = num(5, 100, 3000, 500);
            POINT c0 = P(cx, cy);
            if (IsOurWindow(WindowFromPoint(c0))) return DenyR("NEXORA pencerelerine dokunulamaz");
            auto two = [&](long long r) { long long d = sw * r / 100; return std::pair<POINT, POINT>{POINT{c0.x - (LONG)d, c0.y}, POINT{c0.x + (LONG)d, c0.y}}; };
            auto s0 = two(r1);
            POINT pp[2] = {s0.first, s0.second};
            TouchSend(inj, pp, 2, DN);
            const int steps = 12;
            for (int i = 1; i <= steps; ++i) { auto s = two(r1 + (r2 - r1) * i / steps); POINT q[2] = {s.first, s.second}; Sleep((DWORD)(ms / steps)); TouchSend(inj, q, 2, UPD); }
            auto e = two(r2);
            POINT qq[2] = {e.first, e.second};
            TouchSend(inj, qq, 2, UP);
            return OkR("Iki parmak hareketi gonderildi");
        }
        return BadR("bilinmeyen hareket: " + op);
    };
    EXT("INP.MACRO") {
        if (!InputOk()) return DenyR("Girdi su an duraklatildi (onay penceresi acik olabilir)");
        std::string t = TrimS(a);
        if (t.rfind("TYPE ", 0) == 0 || t.rfind("type ", 0) == 0) {
            std::string txt = t.substr(5);
            if (txt.size() > 300 || HasCtl(txt)) return BadR("metin en fazla 300 karakter, tek satir");
            TypeUnicode(W(txt));
            return OkR("Yazildi (" + std::to_string(txt.size()) + " karakter)");
        }
        std::string n = Upper(t);
        if (n == "COPY") Chord({VK_CONTROL, 'C'});
        else if (n == "CUT") Chord({VK_CONTROL, 'X'});
        else if (n == "PASTE") Chord({VK_CONTROL, 'V'});
        else if (n == "SELECT_ALL") Chord({VK_CONTROL, 'A'});
        else if (n == "UNDO") Chord({VK_CONTROL, 'Z'});
        else if (n == "REDO") Chord({VK_CONTROL, 'Y'});
        else if (n == "SAVE") Chord({VK_CONTROL, 'S'});
        else if (n == "FIND") Chord({VK_CONTROL, 'F'});
        else if (n == "NEW_TAB") Chord({VK_CONTROL, 'T'});
        else if (n == "CLOSE_TAB") Chord({VK_CONTROL, 'W'});
        else if (n == "REFRESH") KeyTap(VK_F5);
        else if (n == "FULLSCREEN") KeyTap(VK_F11);
        else if (n == "SHOW_DESKTOP") Chord({VK_LWIN, 'D'});
        else if (n == "TASK_VIEW") Chord({VK_LWIN, VK_TAB});
        else if (n == "ALT_TAB") Chord({VK_MENU, VK_TAB});
        else if (n == "SNIP") Chord({VK_LWIN, VK_SHIFT, 'S'});
        else if (n == "EMOJI_PANEL") Chord({VK_LWIN, VK_OEM_PERIOD});
        else return BadR("makrolar: COPY CUT PASTE SELECT_ALL UNDO REDO SAVE FIND NEW_TAB CLOSE_TAB REFRESH FULLSCREEN SHOW_DESKTOP TASK_VIEW ALT_TAB SNIP EMOJI_PANEL  veya  TYPE metin");
        return OkR("Makro calistirildi: " + n);
    };
    EXT("INP.GAMEPAD") {
        if (!InputOk()) return DenyR("Girdi su an duraklatildi");
        auto w = Words(a);
        if (w.empty()) return BadR("dugme: UP DOWN LEFT RIGHT A B X Y START SELECT LB RB   [ms]");
        std::string b = Upper(w[0]);
        long long ms = 80;
        if (w.size() > 1 && !ParseInt(w[1], 10, 2000, ms)) return BadR("sure 10-2000 ms");
        WORD vk = 0;
        bool ext = false;
        if (b == "UP") { vk = VK_UP; ext = true; } else if (b == "DOWN") { vk = VK_DOWN; ext = true; }
        else if (b == "LEFT") { vk = VK_LEFT; ext = true; } else if (b == "RIGHT") { vk = VK_RIGHT; ext = true; }
        else if (b == "A") vk = 'X'; else if (b == "B") vk = 'Z'; else if (b == "X") vk = 'S'; else if (b == "Y") vk = 'A';
        else if (b == "START") vk = VK_RETURN; else if (b == "SELECT") vk = VK_RSHIFT;
        else if (b == "LB") vk = 'Q'; else if (b == "RB") vk = 'W';
        else return BadR("bilinmeyen dugme");
        INPUT in{};
        in.type = INPUT_KEYBOARD; in.ki.wVk = vk; in.ki.wScan = (WORD)MapVirtualKeyW(vk, MAPVK_VK_TO_VSC);
        if (ext) in.ki.dwFlags |= KEYEVENTF_EXTENDEDKEY;
        SendInput(1, &in, sizeof in);
        Sleep((DWORD)ms);
        in.ki.dwFlags |= KEYEVENTF_KEYUP;
        SendInput(1, &in, sizeof in);
        return OkR("Sanal oyun kolu dugmesi: " + b + "  (surucu gerektirmeyen klavye eslemeli kol: oklar, X=A, Z=B, S=X, A=Y, Enter=START)");
    };
}

static void Reg_CLP(ExtMap& m) {
    EXT("CLP.READ_IMAGE") {
        if (!OpenClipboard(nullptr)) return FailR("pano acilamadi");
        HBITMAP hb = (HBITMAP)GetClipboardData(CF_BITMAP);
        if (!hb) { CloseClipboard(); return OkR("Panoda resim yok."); }
        std::vector<uint8_t> j;
        int w = 0, h = 0;
        bool ok;
        {
            Gdiplus::Bitmap bm(hb, nullptr);
            ok = JpegLimited(bm, 300 * 1024, j, w, h);
        }
        CloseClipboard();
        if (!ok) return FailR("resim kodlanamadi");
        return OkR("Panodaki resim " + std::to_string(w) + "x" + std::to_string(h) + " (" + std::to_string(j.size()) + " bayt)\nJPEG_BASE64:" + B64Enc(j.data(), j.size()));
    };
    EXT("CLP.WRITE_IMAGE") {
        std::vector<uint8_t> raw;
        if (!B64Dec(TrimS(a), raw) || raw.size() < 16 || raw.size() > 3 * 1024 * 1024) return BadR("arguman: base64 PNG/JPEG (en fazla 3 MB)");
        HGLOBAL hg = GlobalAlloc(GMEM_MOVEABLE, raw.size());
        memcpy(GlobalLock(hg), raw.data(), raw.size());
        GlobalUnlock(hg);
        IStream* st = nullptr;
        if (CreateStreamOnHGlobal(hg, TRUE, &st) != S_OK) { GlobalFree(hg); return FailR("bellek"); }
        HBITMAP hb = nullptr;
        {
            Gdiplus::Bitmap bm(st);
            if (bm.GetLastStatus() == Gdiplus::Ok) bm.GetHBITMAP(Gdiplus::Color(255, 255, 255), &hb);
        }
        st->Release();
        if (!hb) return BadR("resim cozulemedi");
        if (!OpenClipboard(nullptr)) { DeleteObject(hb); return FailR("pano acilamadi"); }
        EmptyClipboard();
        SetClipboardData(CF_BITMAP, hb);
        CloseClipboard();
        return OkR("Resim panoya konuldu.");
    };
    EXT("CLP.READ_FILES") {
        if (!OpenClipboard(nullptr)) return FailR("pano acilamadi");
        std::ostringstream os;
        if (HANDLE h = GetClipboardData(CF_HDROP)) {
            HDROP hd = (HDROP)h;
            UINT n = DragQueryFileW(hd, 0xFFFFFFFF, nullptr, 0);
            for (UINT i = 0; i < n && i < 500; ++i) {
                wchar_t p[MAX_PATH * 2];
                DragQueryFileW(hd, i, p, MAX_PATH * 2);
                os << U8(p) << "\n";
            }
        } else os << "Panoda kopyalanmis dosya yok.";
        CloseClipboard();
        return OkR(os.str());
    };
    EXT("CLP.HISTORY") {
        std::string s = R"PS(
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.ApplicationModel.DataTransfer.Clipboard,Windows.ApplicationModel.DataTransfer,ContentType=WindowsRuntime]
$null=[Windows.ApplicationModel.DataTransfer.ClipboardHistoryItemsResult,Windows.ApplicationModel.DataTransfer,ContentType=WindowsRuntime]
$ast=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
function Aw($op,$t){$x=$ast.MakeGenericMethod($t).Invoke($null,@($op));$x.Wait(-1)|Out-Null;$x.Result}
$r=Aw ([Windows.ApplicationModel.DataTransfer.Clipboard]::GetHistoryItemsAsync()) ([Windows.ApplicationModel.DataTransfer.ClipboardHistoryItemsResult])
if($r.Status -ne 'Success'){'Pano gecmisi kapali veya okunamadi (Ayarlar > Sistem > Pano). Durum: '+$r.Status;exit}
$i=0
foreach($it in $r.Items){ if($it.Content.Contains('Text')){ $t=Aw ($it.Content.GetTextAsync()) ([string]); $i++; "[$i] "+($t.Substring(0,[Math]::Min(300,$t.Length))) } else {$i++;"[$i] (metin olmayan oge)"} if($i -ge 30){break} }
if($i -eq 0){'Pano gecmisi bos.'}
)PS";
        return PsResult(s, 40000);
    };
    EXT("CLP.CLEAR") {
        if (!OpenClipboard(nullptr)) return FailR("pano acilamadi");
        EmptyClipboard();
        CloseClipboard();
        return OkR("Pano temizlendi.");
    };
    EXT("CLP.SYNC") {
        std::string prev = ClipGet();
        std::string out = "Sizin panonuzdaki metin:\n" + prev.substr(0, 4000);
        if (!a.empty()) { ClipSet(a.substr(0, 100000)); out += "\n---\nYoneticinin metni panonuza yazildi (" + std::to_string(a.size()) + " karakter)."; }
        return OkR(out);
    };
}

// ============================================================ dosya (FIL.OP.* ek islemler, FIL.HASH/WATCH/DUPLICATES)
struct FileArg { std::string loc, rel, extra; std::wstring path; };
static bool ParseFileArg(const std::string& arg, FileArg& f, std::string& err) {
    auto v = Lines(arg);
    f.loc = Upper(TrimS(LnAt(v, 0)));
    f.rel = TrimS(LnAt(v, 1));
    f.extra = TrimS(LnAt(v, 2));
    return ResolveSafe(f.loc, f.rel, f.path, err);
}
static bool IsExecExt(const std::wstring& p) {
    size_t d = p.find_last_of(L'.');
    if (d == std::wstring::npos) return false;
    std::wstring e = p.substr(d);
    CharLowerBuffW(&e[0], (DWORD)e.size());
    static const wchar_t* bad[] = {L".exe", L".bat", L".cmd", L".com", L".scr", L".pif", L".msi", L".msp", L".ps1", L".psm1", L".vbs", L".vbe", L".js", L".jse", L".wsf", L".wsh",
                                   L".hta", L".lnk", L".reg", L".dll", L".jar", L".cpl", L".msc", L".appx", L".msix", L".application", L".gadget", L".url", L".chm"};
    for (auto b : bad) if (e == b) return true;
    return false;
}
static std::wstring ToDoubleNull(const std::wstring& p) { std::wstring s = p; s.push_back(L'\0'); s.push_back(L'\0'); return s; }

static void SearchRec(const std::wstring& dir, const std::wstring& pat, int depth, DWORD t0, std::ostringstream& os, int& n) {
    if (depth > 8 || n >= 500 || GetTickCount() - t0 > 15000) return;
    WIN32_FIND_DATAW fd;
    HANDLE h = FindFirstFileW((dir + L"\\*").c_str(), &fd);
    if (h == INVALID_HANDLE_VALUE) return;
    do {
        std::wstring nm = fd.cFileName;
        if (nm == L"." || nm == L"..") continue;
        bool isDir = fd.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY;
        if (PathMatchSpecW(nm.c_str(), pat.c_str())) { os << (isDir ? "[KLASOR] " : "[dosya]  ") << U8(dir + L"\\" + nm) << "\n"; if (++n >= 500) break; }
        if (isDir && !(fd.dwFileAttributes & FILE_ATTRIBUTE_REPARSE_POINT)) SearchRec(dir + L"\\" + nm, pat, depth + 1, t0, os, n);
    } while (FindNextFileW(h, &fd));
    FindClose(h);
}

static void Reg_FIL(ExtMap& m) {
    EXT("FIL.OP.RENAME") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        if (f.extra.empty() || f.extra.find_first_of("\\/:*?\"<>|") != std::string::npos || f.extra == "." || f.extra == "..") return BadR("3. satir: yeni ad (yol karakteri olmadan)");
        std::wstring dst = f.path.substr(0, f.path.find_last_of(L'\\') + 1) + W(f.extra);
        if (GetFileAttributesW(dst.c_str()) != INVALID_FILE_ATTRIBUTES) return FailR("ayni adli oge zaten var");
        return MoveFileW(f.path.c_str(), dst.c_str()) ? OkR("Yeniden adlandirildi: " + f.extra) : FailR("yeniden adlandirilamadi");
    };
    auto copyMove = [](const std::string& a, bool move) -> AR {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        std::wstring dst;
        if (!ResolveSafe(f.loc, f.extra, dst, err)) return BadR("hedef: " + err);
        std::wstring from = ToDoubleNull(f.path), to = ToDoubleNull(dst);
        SHFILEOPSTRUCTW op{};
        op.wFunc = move ? FO_MOVE : FO_COPY;
        op.pFrom = from.c_str();
        op.pTo = to.c_str();
        op.fFlags = FOF_NOCONFIRMATION | FOF_NOCONFIRMMKDIR | FOF_SILENT | FOF_NOERRORUI | FOF_RENAMEONCOLLISION;
        int rc = SHFileOperationW(&op);
        if (rc != 0 || op.fAnyOperationsAborted) return FailR("islem basarisiz (kod " + std::to_string(rc) + ")");
        return OkR(std::string(move ? "Tasindi: " : "Kopyalandi: ") + U8(f.path) + "  ->  " + U8(dst) + "  (ayni ad varsa yeni ad verilir, ustune yazilmaz)");
    };
    m["FIL.OP.COPY"] = [copyMove](const std::string& a, const ActionCtx&) { return copyMove(a, false); };
    m["FIL.OP.MOVE"] = [copyMove](const std::string& a, const ActionCtx&) { return copyMove(a, true); };
    EXT("FIL.OP.SEARCH") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        std::string pat = f.extra.empty() ? "*" : f.extra;
        if (pat.size() > 64 || pat.find_first_of("\\/:\"<>|") != std::string::npos) return BadR("3. satir: ad kalibi, ornek *.pdf");
        std::ostringstream os;
        int n = 0;
        SearchRec(f.path, W(pat), 0, GetTickCount(), os, n);
        if (!n) return OkR("Eslesen bulunamadi.");
        return OkR(os.str() + (n >= 500 ? "[... ilk 500 sonuc ...]\n" : ""));
    };
    EXT("FIL.OP.OPEN") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        if (GetFileAttributesW(f.path.c_str()) == INVALID_FILE_ATTRIBUTES) return FailR("bulunamadi");
        if (IsExecExt(f.path)) return DenyR("Calistirilabilir/betik dosyalari bu yetkiyle acilmaz (belge, resim, medya gibi dosyalar acilir).");
        HINSTANCE h = ShellExecuteW(nullptr, L"open", f.path.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
        if ((INT_PTR)h <= 32) return FailR("acilamadi");
        return OkR("Sizin ekraninizda varsayilan uygulamayla acildi: " + U8(f.path));
    };
    EXT("FIL.OP.ZIP") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        std::wstring dst;
        std::string d = f.extra;
        if (d.size() < 5 || Upper(d.substr(d.size() - 4)) != ".ZIP") return BadR("3. satir: hedef .zip dosyasi");
        if (!ResolveSafe(f.loc, d, dst, err)) return BadR("hedef: " + err);
        if (GetFileAttributesW(dst.c_str()) != INVALID_FILE_ATTRIBUTES) return FailR("hedef zip zaten var");
        return PsResult("Compress-Archive -LiteralPath " + PsQ(U8(f.path)) + " -DestinationPath " + PsQ(U8(dst)) + " -ErrorAction Stop; 'Zip olusturuldu: '+" + PsQ(U8(dst)), 120000);
    };
    EXT("FIL.HASH") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        std::string alg = Upper(f.extra.empty() ? "SHA256" : f.extra);
        if (alg != "SHA1" && alg != "SHA256" && alg != "SHA384" && alg != "SHA512" && alg != "MD5") return BadR("3. satir: SHA256, SHA1, SHA384, SHA512 veya MD5");
        return PsResult("(Get-FileHash -LiteralPath " + PsQ(U8(f.path)) + " -Algorithm " + alg + " -ErrorAction Stop)|ForEach-Object{$_.Algorithm+'  '+$_.Hash}");
    };
    EXT("FIL.WATCH") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        long long sec = 15;
        if (!f.extra.empty() && !ParseInt(f.extra, 1, 30, sec)) return BadR("3. satir: sure 1-30 sn");
        HANDLE d = CreateFileW(f.path.c_str(), FILE_LIST_DIRECTORY, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE, nullptr, OPEN_EXISTING,
                               FILE_FLAG_BACKUP_SEMANTICS | FILE_FLAG_OVERLAPPED, nullptr);
        if (d == INVALID_HANDLE_VALUE) return FailR("klasor acilamadi");
        std::ostringstream os;
        os << U8(f.path) << " klasoru " << sec << " sn izlendi:\n";
        DWORD t0 = GetTickCount();
        int n = 0;
        alignas(DWORD) char buf[16384];
        while (GetTickCount() - t0 < (DWORD)sec * 1000 && n < 200) {
            OVERLAPPED ov{};
            ov.hEvent = CreateEventW(nullptr, TRUE, FALSE, nullptr);
            DWORD got = 0;
            ReadDirectoryChangesW(d, buf, sizeof buf, TRUE, FILE_NOTIFY_CHANGE_FILE_NAME | FILE_NOTIFY_CHANGE_DIR_NAME | FILE_NOTIFY_CHANGE_SIZE | FILE_NOTIFY_CHANGE_LAST_WRITE, nullptr, &ov, nullptr);
            DWORD left = (DWORD)sec * 1000 - (GetTickCount() - t0);
            DWORD wr = WaitForSingleObject(ov.hEvent, left);
            if (wr != WAIT_OBJECT_0) { CancelIo(d); WaitForSingleObject(ov.hEvent, 200); CloseHandle(ov.hEvent); break; }
            GetOverlappedResult(d, &ov, &got, FALSE);
            CloseHandle(ov.hEvent);
            for (char* p = buf; got;) {
                auto* fi = (FILE_NOTIFY_INFORMATION*)p;
                std::wstring nm(fi->FileName, fi->FileNameLength / 2);
                const char* what = fi->Action == FILE_ACTION_ADDED ? "eklendi" : fi->Action == FILE_ACTION_REMOVED ? "silindi" : fi->Action == FILE_ACTION_MODIFIED ? "degisti" : "adi degisti";
                os << "  " << what << ": " << U8(nm) << "\n";
                ++n;
                if (!fi->NextEntryOffset) break;
                p += fi->NextEntryOffset;
            }
        }
        CloseHandle(d);
        if (!n) os << "  (degisiklik olmadi)\n";
        return OkR(os.str());
    };
    EXT("FIL.DUPLICATES") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        return PsResult("$f=Get-ChildItem -LiteralPath " + PsQ(U8(f.path)) + " -Recurse -File -ErrorAction SilentlyContinue|Where-Object{$_.Length -gt 1024 -and $_.Length -lt 300MB}|Select-Object -First 3000;"
                        "$g=$f|Group-Object Length|Where-Object{$_.Count -gt 1};$h=foreach($x in $g){$x.Group|Get-FileHash -Algorithm SHA1 -ErrorAction SilentlyContinue};"
                        "$d=$h|Group-Object Hash|Where-Object{$_.Count -gt 1};if(-not $d){'Kopya dosya bulunamadi.'}else{foreach($k in $d){'--- kopya grubu ('+$k.Count+' dosya)';$k.Group|ForEach-Object{'  '+$_.Path}}}", 100000);
    };
}
