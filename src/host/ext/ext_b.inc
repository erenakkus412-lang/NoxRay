// NEXORA Host - genisletilmis eylemler, PARCA B: surec, servis, guc, kayit defteri, ag, ses/kamera.
// (handlers.cpp icine #include edilir)

// ============================================================ surec yardimcilari
static std::string ProcNameByPid(DWORD pid) {
    std::string r;
    HANDLE s = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (s == INVALID_HANDLE_VALUE) return r;
    PROCESSENTRY32W pe{sizeof pe};
    if (Process32FirstW(s, &pe)) do { if (pe.th32ProcessID == pid) { r = U8(pe.szExeFile); break; } } while (Process32NextW(s, &pe));
    CloseHandle(s);
    return r;
}
static std::string Lower(std::string s) { for (auto& c : s) c = (char)tolower((unsigned char)c); return s; }
// Sistemin cokmesine veya guvenlik yazilimlarinin kapanmasina yol acacak surecler korunur
static std::string CriticalProc(DWORD pid) {
    if (pid <= 4) return "Sistem sureci korunuyor";
    if (pid == GetCurrentProcessId()) return "NEXORA kendini kapatamaz";
    std::string n = Lower(ProcNameByPid(pid));
    static const char* prot[] = {"csrss.exe", "wininit.exe", "winlogon.exe", "lsass.exe", "services.exe", "smss.exe", "system", "registry", "dwm.exe", "fontdrvhost.exe",
                                 "msmpeng.exe", "nissrv.exe", "securityhealthservice.exe", "mssense.exe", "sgrmbroker.exe", "nexorahost.exe", "nexoraadmin.exe"};
    for (auto p : prot) if (n == p) return "Korunan surec: " + n + " (sistem veya guvenlik yazilimi)";
    return "";
}
static bool ParsePid(const std::string& s, DWORD& pid) {
    long long v;
    if (!ParseInt(s, 5, 4000000, v)) return false;
    pid = (DWORD)v;
    return true;
}
typedef LONG(NTAPI* NtProcFn)(HANDLE);
static AR SuspendResume(DWORD pid, bool suspend) {
    std::string cp = CriticalProc(pid);
    if (!cp.empty()) return DenyR(cp);
    static NtProcFn fs = (NtProcFn)GetProcAddress(GetModuleHandleW(L"ntdll.dll"), "NtSuspendProcess");
    static NtProcFn fr = (NtProcFn)GetProcAddress(GetModuleHandleW(L"ntdll.dll"), "NtResumeProcess");
    NtProcFn fn = suspend ? fs : fr;
    if (!fn) return FailR("sistem islevi yok");
    HANDLE h = OpenProcess(PROCESS_SUSPEND_RESUME, FALSE, pid);
    if (!h) return FailR("surece erisilemedi");
    LONG st = fn(h);
    CloseHandle(h);
    return st >= 0 ? OkR(std::string(suspend ? "Donduruldu" : "Surdurulde") + ": " + ProcNameByPid(pid) + " (" + std::to_string(pid) + ")") : FailR("islem basarisiz");
}

static void Reg_PRC(ExtMap& m) {
    EXT("PRC.KILLTREE") {
        DWORD pid;
        if (!ParsePid(TrimS(a), pid)) return BadR("PID gerekli");
        std::string cp = CriticalProc(pid);
        if (!cp.empty()) return DenyR(cp);
        return OkR(RunCapture("taskkill /PID " + std::to_string(pid) + " /T /F", 20000));
    };
    EXT("PRC.SUSPEND") {
        auto w = Words(a);
        DWORD pid;
        long long sec = 0;
        if (w.empty() || !ParsePid(w[0], pid)) return BadR("bicim: PID [otomatik_surdurme_sn]");
        if (w.size() > 1 && !ParseInt(w[1], 1, 3600, sec)) return BadR("sure 1-3600 sn");
        AR r = SuspendResume(pid, true);
        if (r.status == ActionStatus::Ok && sec > 0) {
            std::thread([pid, sec] { Sleep((DWORD)sec * 1000); SuspendResume(pid, false); }).detach();
            r.text += "\n" + std::to_string(sec) + " sn sonra otomatik surdurulecek.";
        }
        return r;
    };
    EXT("PRC.RESUME") {
        DWORD pid;
        if (!ParsePid(TrimS(a), pid)) return BadR("PID gerekli");
        return SuspendResume(pid, false);
    };
    EXT("PRC.PRIORITY") {
        auto w = Words(a);
        DWORD pid;
        if (w.size() < 2 || !ParsePid(w[0], pid)) return BadR("bicim: PID IDLE|BELOW|NORMAL|ABOVE|HIGH");
        std::string cp = CriticalProc(pid);
        if (!cp.empty()) return DenyR(cp);
        std::string l = Upper(w[1]);
        DWORD cls = l == "IDLE" ? IDLE_PRIORITY_CLASS : l == "BELOW" ? BELOW_NORMAL_PRIORITY_CLASS : l == "NORMAL" ? NORMAL_PRIORITY_CLASS : l == "ABOVE" ? ABOVE_NORMAL_PRIORITY_CLASS : l == "HIGH" ? HIGH_PRIORITY_CLASS : 0;
        if (!cls) return BadR("seviye: IDLE, BELOW, NORMAL, ABOVE, HIGH (REALTIME verilmez)");
        HANDLE h = OpenProcess(PROCESS_SET_INFORMATION, FALSE, pid);
        if (!h) return FailR("surece erisilemedi");
        BOOL ok = SetPriorityClass(h, cls);
        CloseHandle(h);
        return ok ? OkR("Oncelik " + l + " yapildi: " + ProcNameByPid(pid)) : FailR("ayarlanamadi");
    };
    EXT("PRC.AFFINITY") {
        auto w = Words(a);
        DWORD pid;
        if (w.size() < 2 || !ParsePid(w[0], pid)) return BadR("bicim: PID 0,1,2,3   veya   PID ALL");
        std::string cp = CriticalProc(pid);
        if (!cp.empty()) return DenyR(cp);
        HANDLE h = OpenProcess(PROCESS_SET_INFORMATION | PROCESS_QUERY_INFORMATION, FALSE, pid);
        if (!h) return FailR("surece erisilemedi");
        DWORD_PTR pm = 0, sm = 0;
        GetProcessAffinityMask(h, &pm, &sm);
        DWORD_PTR mask = 0;
        if (Upper(w[1]) == "ALL") mask = sm;
        else {
            std::string s = w[1];
            size_t p = 0;
            while (p <= s.size()) {
                size_t q = s.find(',', p);
                if (q == std::string::npos) q = s.size();
                long long core;
                if (!ParseInt(s.substr(p, q - p), 0, 63, core)) { CloseHandle(h); return BadR("cekirdek listesi: 0,1,2"); }
                mask |= ((DWORD_PTR)1 << core);
                p = q + 1;
            }
        }
        mask &= sm;
        if (!mask) { CloseHandle(h); return BadR("secilen cekirdekler bu bilgisayarda yok"); }
        BOOL ok = SetProcessAffinityMask(h, mask);
        CloseHandle(h);
        return ok ? OkR("Cekirdek maskesi uygulandi: 0x" + [&] { char b[24]; snprintf(b, sizeof b, "%llX", (unsigned long long)mask); return std::string(b); }()) : FailR("ayarlanamadi");
    };
    EXT("PRC.MODULES") {
        DWORD pid;
        if (!ParsePid(TrimS(a), pid)) return BadR("PID gerekli");
        HANDLE s = CreateToolhelp32Snapshot(TH32CS_SNAPMODULE | TH32CS_SNAPMODULE32, pid);
        if (s == INVALID_HANDLE_VALUE) return FailR("moduller okunamadi (yetki/surec)");
        MODULEENTRY32W me{sizeof me};
        std::ostringstream os;
        int n = 0;
        if (Module32FirstW(s, &me)) do { os << U8(me.szModule) << "   " << U8(me.szExePath) << "\n"; if (++n >= 1500) break; } while (Module32NextW(s, &me));
        CloseHandle(s);
        return OkR(os.str());
    };
    EXT("PRC.HANDLES") {
        DWORD pid;
        if (!ParsePid(TrimS(a), pid)) return BadR("PID gerekli");
        HANDLE h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid);
        if (!h) return FailR("surece erisilemedi");
        std::ostringstream os;
        DWORD hc = 0;
        GetProcessHandleCount(h, &hc);
        wchar_t path[MAX_PATH * 2] = {0};
        DWORD pl = MAX_PATH * 2;
        QueryFullProcessImageNameW(h, 0, path, &pl);
        os << "Surec: " << ProcNameByPid(pid) << " (" << pid << ")\nCalistirilan dosya: " << U8(path) << "\nAcik tutamac sayisi: " << hc << "\n";
        IO_COUNTERS io{};
        if (GetProcessIoCounters(h, &io)) os << "Okuma: " << io.ReadTransferCount / 1024 << " KB, Yazma: " << io.WriteTransferCount / 1024 << " KB\n";
        CloseHandle(h);
        os << "Dosya olarak eslenmis (yuklu) modul dosyalari:\n";
        HANDLE s = CreateToolhelp32Snapshot(TH32CS_SNAPMODULE | TH32CS_SNAPMODULE32, pid);
        if (s != INVALID_HANDLE_VALUE) {
            MODULEENTRY32W me{sizeof me};
            int n = 0;
            if (Module32FirstW(s, &me)) do { os << "  " << U8(me.szExePath) << "\n"; if (++n >= 60) { os << "  ...\n"; break; } } while (Module32NextW(s, &me));
            CloseHandle(s);
        }
        os << "(Not: tum acik dosya tutamaclarinin tek tek adini okumak Windows'ta kararsiz oldugundan bu yetki sayi + eslenmis dosyalari verir.)";
        return OkR(os.str());
    };
    EXT("PRC.FIND") {
        std::string needle = Lower(TrimS(a));
        if (needle.empty() || needle.size() > 60) return BadR("aranacak ad gerekli");
        HANDLE s = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if (s == INVALID_HANDLE_VALUE) return FailR("liste alinamadi");
        PROCESSENTRY32W pe{sizeof pe};
        std::ostringstream os;
        int n = 0;
        if (Process32FirstW(s, &pe)) do { std::string nm = U8(pe.szExeFile); if (Lower(nm).find(needle) != std::string::npos) { os << pe.th32ProcessID << "   " << nm << "   (is parcacigi: " << pe.cntThreads << ")\n"; ++n; } } while (Process32NextW(s, &pe));
        CloseHandle(s);
        return OkR(n ? os.str() : "Eslesen program yok.");
    };
}

// ============================================================ servisler
static bool ServiceProtected(const std::string& n0) {
    std::string n = Lower(n0);
    static const char* prot[] = {"windefend", "wdnissvc", "sense", "mpssvc", "bfe", "wscsvc", "securityhealthservice", "eventlog", "winmgmt", "rpcss", "dcomlaunch", "lsm",
                                 "samss", "brokerinfrastructure", "wuauserv", "usosvc", "cryptsvc", "trustedinstaller", "gpsvc", "profsvc", "schedule", "sysmain", "wdfilter", "wdboot"};
    for (auto p : prot) if (n == p) return true;
    return false;
}
static AR SvcStartup(const std::string& a, const char* mode, bool weakens) {
    std::string n = TrimS(a);
    if (!SafeToken(n)) return BadR("servis adi gecersiz");
    if (weakens && ServiceProtected(n)) return DenyR("Bu servis sistem/guvenlik icin korunuyor: " + n);
    return OkR(RunCapture("sc config " + n + " start= " + mode, 20000));
}
static void Reg_SVC(ExtMap& m) {
    EXT("SVC.STARTUP_AUTO") { return SvcStartup(a, "auto", false); };
    EXT("SVC.STARTUP_MANUAL") { return SvcStartup(a, "demand", true); };
    EXT("SVC.STARTUP_DISABLED") { return SvcStartup(a, "disabled", true); };
    EXT("SVC.RECOVERY") {
        auto w = Words(a);
        if (w.size() < 2 || !SafeToken(w[0])) return BadR("bicim: servis_adi RESTART|NONE");
        if (ServiceProtected(w[0])) return DenyR("Bu servis korunuyor");
        std::string act = Upper(w[1]);
        if (act == "RESTART") return OkR(RunCapture("sc failure " + w[0] + " reset= 86400 actions= restart/60000/restart/60000/restart/60000", 20000));
        if (act == "NONE") return OkR(RunCapture("sc failure " + w[0] + " reset= 0 actions= \"\"/0/\"\"/0/\"\"/0", 20000));
        return BadR("RESTART veya NONE");
    };
}

// ============================================================ guc
static void Reg_PWR(ExtMap& m) {
    EXT("PWR.PLAN_SET") {
        std::string t = Upper(TrimS(a));
        if (t == "LIST") return OkR(RunCapture("powercfg /list", 15000));
        std::string id;
        if (t == "BALANCED") id = "SCHEME_BALANCED";
        else if (t == "PERFORMANCE") id = "SCHEME_MIN";
        else if (t == "SAVER") id = "SCHEME_MAX";
        else {
            bool ok = t.size() == 36;
            for (size_t i = 0; ok && i < t.size(); ++i) ok = (i == 8 || i == 13 || i == 18 || i == 23) ? t[i] == '-' : isxdigit((unsigned char)t[i]) != 0;
            if (!ok) return BadR("LIST | BALANCED | PERFORMANCE | SAVER | plan GUID'i");
            id = t;
        }
        return OkR(RunCapture("powercfg /setactive " + id, 15000));
    };
    EXT("PWR.BATTERY_REPORT") {
        return PsResult(R"PS(
$b=Get-CimInstance Win32_Battery
if(-not $b){'Bu bilgisayarda pil yok (masaustu).';exit}
$s=Get-CimInstance -Namespace root\wmi -ClassName BatteryStaticData -ErrorAction SilentlyContinue
$f=Get-CimInstance -Namespace root\wmi -ClassName BatteryFullChargedCapacity -ErrorAction SilentlyContinue
'Sarj: %'+$b.EstimatedChargeRemaining+'   Durum kodu: '+$b.BatteryStatus
if($s -and $f){$d=$s.DesignedCapacity;$c=$f.FullChargedCapacity;'Tasarim kapasitesi: '+$d+' mWh';'Su anki tam dolum: '+$c+' mWh';'Pil sagligi: %'+[math]::Round(100*$c/$d,1)}
if($b.EstimatedRunTime -and $b.EstimatedRunTime -lt 71582788){'Tahmini sure: '+$b.EstimatedRunTime+' dk'}
)PS", 30000);
    };
    EXT("PWR.SCHEDULE") {
        auto w = Words(a);
        if (w.empty()) return BadR("bicim: S 300 (kapat) | R 300 (yeniden baslat) | CANCEL    sn: 60-86400");
        std::string op = Upper(w[0]);
        if (op == "CANCEL") { std::string o = RunCapture("shutdown /a", 10000); if (c.toast) c.toast("Zamanli kapatma iptal edildi"); return OkR(o); }
        long long sec;
        if (w.size() < 2 || !ParseInt(w[1], 60, 86400, sec) || (op != "S" && op != "R")) return BadR("bicim: S 300 | R 300 | CANCEL (en az 60 sn)");
        std::string o = RunCapture("shutdown /" + std::string(op == "S" ? "s" : "r") + " /t " + std::to_string(sec) + " /c \"NEXORA: yoneticiniz zamanli islem planladi. Iptal: shutdown /a\"", 10000);
        if (c.toast) c.toast("ZAMANLI " + std::string(op == "S" ? "KAPATMA" : "YENIDEN BASLATMA") + ": " + std::to_string(sec) + " sn");
        return OkR(o + "\nWindows size geri sayimi gosterir. Iptal etmek icin: shutdown /a");
    };
}

// ============================================================ kayit defteri
static std::string NormHive(const std::string& path) {
    size_t n = path.find('\\');
    std::string h = Upper(n == std::string::npos ? path : path.substr(0, n));
    std::string rest = n == std::string::npos ? "" : path.substr(n);
    if (h == "HKCU" || h == "HKEY_CURRENT_USER") h = "HKEY_CURRENT_USER";
    else if (h == "HKLM" || h == "HKEY_LOCAL_MACHINE") h = "HKEY_LOCAL_MACHINE";
    else if (h == "HKCR" || h == "HKEY_CLASSES_ROOT") h = "HKEY_CLASSES_ROOT";
    else if (h == "HKU" || h == "HKEY_USERS") h = "HKEY_USERS";
    else if (h == "HKCC" || h == "HKEY_CURRENT_CONFIG") h = "HKEY_CURRENT_CONFIG";
    else return "";
    while (!rest.empty() && rest.back() == '\\') rest.pop_back();
    return h + rest;
}
// Kalicilik / guvenlik zayiflatma / kimlik bilgisi alanlari: hicbir kayit yetkisiyle degistirilemez
static std::string RegBlockedReason(const std::string& path, const std::string& valName) {
    std::string p = Lower(NormHive(path));
    if (p.empty()) return "kovan taninmadi";
    std::vector<std::string> seg;
    {
        size_t s = 0;
        while (s <= p.size()) { size_t q = p.find('\\', s); if (q == std::string::npos) q = p.size(); seg.push_back(p.substr(s, q - s)); s = q + 1; }
    }
    static const char* badSeg[] = {"run", "runonce", "runonceex", "runservices", "runservicesonce", "winlogon", "safeboot", "lsa", "image file execution options", "windows defender",
                                   "windows defender security center", "terminal server", "session manager", "security center", "appcertdlls", "silentprocessexit", "bootexecute"};
    for (size_t i = 1; i < seg.size(); ++i)
        for (auto b : badSeg) if (seg[i] == b) return "korunan kayit alani (kalici baslatma / guvenlik / kimlik): " + seg[i];
    if (seg[0] == "hkey_local_machine" && seg.size() > 1 && (seg[1] == "sam" || seg[1] == "security")) return "kimlik bilgisi kovanlari korunuyor";
    std::string v = Lower(valName);
    static const char* badVal[] = {"enablelua", "consentpromptbehavioradmin", "promptonsecuredesktop", "disableantispyware", "disablerealtimemonitoring", "fdenytsconnections",
                                   "userinit", "debugger", "appinit_dlls", "loadappinit_dlls", "filterAdministratorToken", "localaccounttokenfilterpolicy", "disablecad"};
    for (auto b : badVal) if (v == Lower(b)) return "korunan deger: " + v;
    if (seg[0] == "hkey_local_machine" && p.find("\\currentcontrolset\\services\\") != std::string::npos && v == "imagepath") return "servis yolu degistirilemez";
    return "";
}
static bool RegPathArg(const std::string& raw, std::string& norm, std::string& err) {
    if (!SafeRegPath(raw)) { err = "kayit yolu gecersiz"; return false; }
    norm = NormHive(raw);
    if (norm.empty()) { err = "kovan taninmadi"; return false; }
    return true;
}
static int RegDepth(const std::string& norm) { int n = 1; for (char c : norm) if (c == '\\') ++n; return n; }

static void Reg_REG(ExtMap& m) {
    EXT("REG.OP.WRITE") {
        auto v = Lines(a);
        std::string path, err;
        if (!RegPathArg(TrimS(LnAt(v, 0)), path, err)) return BadR(err);
        std::string name = TrimS(LnAt(v, 1)), type = Upper(TrimS(LnAt(v, 2))), data = LnAt(v, 3);
        if (name.empty() || HasCtl(name) || name.size() > 200) return BadR("2. satir: deger adi");
        std::string br = RegBlockedReason(path, name);
        if (!br.empty()) return DenyR(br);
        std::string psType, val;
        if (type == "SZ") { psType = "String"; val = PsQ(data); }
        else if (type == "EXPAND") { psType = "ExpandString"; val = PsQ(data); }
        else if (type == "DWORD") { long long n; if (!ParseInt(data, 0, 4294967295LL, n)) return BadR("DWORD 0-4294967295"); psType = "DWord"; val = "([uint32]" + std::to_string(n) + ")"; }
        else if (type == "QWORD") { long long n; if (!ParseInt(data, 0, 9000000000000000000LL, n)) return BadR("QWORD sayi"); psType = "QWord"; val = "([uint64]" + std::to_string(n) + ")"; }
        else if (type == "MULTI") {
            std::string arr = "@(";
            size_t s = 0;
            while (s <= data.size()) { size_t q = data.find('|', s); if (q == std::string::npos) q = data.size(); arr += PsQ(data.substr(s, q - s)) + ","; s = q + 1; }
            arr.pop_back();
            arr += ")";
            psType = "MultiString"; val = arr;
        } else return BadR("3. satir tur: SZ | EXPAND | DWORD | QWORD | MULTI    (4. satir: veri)");
        std::string pq = PsQ("Registry::" + path);
        return PsResult("if(-not(Test-Path -LiteralPath " + pq + ")){New-Item -Path " + pq + " -Force|Out-Null};Set-ItemProperty -LiteralPath " + pq + " -Name " + PsQ(name) + " -Value " + val + " -Type " + psType + " -ErrorAction Stop;'Yazildi: '+" + PsQ(path + "  [" + name + "]"), 30000);
    };
    EXT("REG.OP.CREATE") {
        std::string path, err;
        if (!RegPathArg(TrimS(LnAt(Lines(a), 0)), path, err)) return BadR(err);
        if (RegDepth(path) < 3) return DenyR("Kovan duzeyinde anahtar olusturulmaz (en az iki alt duzey)");
        std::string br = RegBlockedReason(path, "");
        if (!br.empty()) return DenyR(br);
        return PsResult("New-Item -Path " + PsQ("Registry::" + path) + " -Force -ErrorAction Stop|Out-Null;'Anahtar olusturuldu: '+" + PsQ(path), 30000);
    };
    EXT("REG.OP.DELETE") {
        auto v = Lines(a);
        std::string path, err;
        if (!RegPathArg(TrimS(LnAt(v, 0)), path, err)) return BadR(err);
        std::string name = TrimS(LnAt(v, 1));
        bool confirm = false;
        for (auto& l : v) if (TrimS(l) == "CONFIRM") confirm = true;
        if (!confirm) return BadR("silme icin son satira CONFIRM yazin (satir 2: deger adi; bos birakirsaniz TUM ANAHTAR silinir)");
        std::string br = RegBlockedReason(path, name == "CONFIRM" ? "" : name);
        if (!br.empty()) return DenyR(br);
        bool wholeKey = name.empty() || name == "CONFIRM";
        if (wholeKey && RegDepth(path) < 3) return DenyR("Kovan/ust duzey anahtar silinemez");
        if (!LocalConfirm(std::string("Yonetici kayit defterinden SILMEK istiyor:\n") + (wholeKey ? "TUM ANAHTAR: " : "Deger: ") + path + (wholeKey ? "" : "  [" + name + "]") + "\nBu islem geri alinamaz.")) return DenyR("Bilgisayarin basindaki kisi reddetti");
        std::string pq = PsQ("Registry::" + path);
        if (wholeKey) return PsResult("Remove-Item -LiteralPath " + pq + " -Recurse -Force -ErrorAction Stop;'Anahtar silindi'", 30000);
        return PsResult("Remove-ItemProperty -LiteralPath " + pq + " -Name " + PsQ(name) + " -ErrorAction Stop;'Deger silindi'", 30000);
    };
    EXT("REG.OP.EXPORT") {
        auto v = Lines(a);
        std::string path, err;
        if (!RegPathArg(TrimS(LnAt(v, 0)), path, err)) return BadR(err);
        std::string br = RegBlockedReason(path, "");
        if (!br.empty()) return DenyR(br);
        std::wstring dst;
        std::string loc = Upper(TrimS(LnAt(v, 1))), rel = TrimS(LnAt(v, 2));
        if (rel.size() < 5 || Upper(rel.substr(rel.size() - 4)) != ".REG") return BadR("3. satir: hedef .reg dosyasi");
        if (!ResolveSafe(loc, rel, dst, err)) return BadR("hedef: " + err);
        if (GetFileAttributesW(dst.c_str()) != INVALID_FILE_ATTRIBUTES) return FailR("hedef dosya zaten var");
        return OkR(RunCapture("reg export \"" + path + "\" \"" + U8(dst) + "\"", 60000));
    };
    EXT("REG.OP.IMPORT") {
        auto v = Lines(a);
        std::string scope, err;
        if (!RegPathArg(TrimS(LnAt(v, 0)), scope, err)) return BadR(err);
        if (RegDepth(scope) < 3) return DenyR("Iceri aktarma kapsami en az iki alt duzey olmali");
        std::wstring src;
        std::string loc = Upper(TrimS(LnAt(v, 1))), rel = TrimS(LnAt(v, 2));
        if (rel.size() < 5 || Upper(rel.substr(rel.size() - 4)) != ".REG") return BadR("3. satir: .reg dosyasi");
        if (!ResolveSafe(loc, rel, src, err)) return BadR("dosya: " + err);
        std::ifstream f(src, std::ios::binary);
        if (!f) return FailR("dosya acilamadi");
        std::string raw((std::istreambuf_iterator<char>(f)), std::istreambuf_iterator<char>());
        if (raw.size() > 512 * 1024) return BadR(".reg dosyasi en fazla 512 KB");
        std::string txt;
        if (raw.size() >= 2 && (uint8_t)raw[0] == 0xFF && (uint8_t)raw[1] == 0xFE) {
            std::wstring w((const wchar_t*)(raw.data() + 2), (raw.size() - 2) / 2);
            txt = U8(w);
        } else txt = raw;
        std::string scopeU = Upper(scope);
        int keys = 0;
        for (auto& l0 : Lines(txt)) {
            std::string l = TrimS(l0);
            if (l.empty()) continue;
            if (l[0] == '[') {
                std::string k = l.substr(1);
                if (!k.empty() && k[0] == '-') return DenyR(".reg icinde anahtar silme komutu var: reddedildi");
                size_t e = k.find(']');
                if (e == std::string::npos) return BadR("bozuk .reg dosyasi");
                k = NormHive(k.substr(0, e));
                if (k.empty() || Upper(k).rfind(scopeU, 0) != 0 || (k.size() > scope.size() && k[scope.size()] != '\\')) return DenyR("Dosya kapsam disi anahtar iceriyor: " + k);
                std::string br = RegBlockedReason(k, "");
                if (!br.empty()) return DenyR(br);
                ++keys;
            } else if (l[0] == '"') {
                size_t e = l.find('"', 1);
                if (e != std::string::npos) { std::string br = RegBlockedReason(scope, l.substr(1, e - 1)); if (!br.empty()) return DenyR(br); }
                if (l.find("=-") != std::string::npos && l.find("=-") == l.find('=')) return DenyR(".reg icinde deger silme komutu var: reddedildi");
            }
        }
        if (!keys) return BadR("dosyada anahtar yok");
        if (!LocalConfirm("Yonetici bir .reg dosyasini kayit defterine ICERI AKTARMAK istiyor.\nDosya: " + U8(src) + "\nKapsam: " + scope + "\nAnahtar sayisi: " + std::to_string(keys))) return DenyR("Bilgisayarin basindaki kisi reddetti");
        return OkR(RunCapture("reg import \"" + U8(src) + "\"", 60000));
    };
    EXT("REG.OP.SEARCH") {
        auto v = Lines(a);
        std::string path, err;
        if (!RegPathArg(TrimS(LnAt(v, 0)), path, err)) return BadR(err);
        std::string br = RegBlockedReason(path, "");
        if (!br.empty()) return DenyR(br);
        std::string q = TrimS(LnAt(v, 1));
        if (q.empty() || q.size() > 80 || q.find_first_of("\"&|<>^%`;'") != std::string::npos || HasCtl(q)) return BadR("2. satir: aranacak metin");
        return OkR(RunCapture("reg query \"" + path + "\" /s /f \"" + q + "\"", 60000));
    };
}

// ============================================================ ag
static bool SafeFree(const std::string& s, size_t maxLen) {
    if (s.empty() || s.size() > maxLen || HasCtl(s)) return false;
    return s.find_first_of("\"&|<>^%`;'\\/") == std::string::npos;
}
static bool PrivateIp(const std::string& h) {
    unsigned a1 = 0, b1 = 0, c1 = 0, d1 = 0;
    if (sscanf(h.c_str(), "%u.%u.%u.%u", &a1, &b1, &c1, &d1) != 4 || a1 > 255 || b1 > 255 || c1 > 255 || d1 > 255) return false;
    return a1 == 10 || a1 == 127 || (a1 == 192 && b1 == 168) || (a1 == 172 && b1 >= 16 && b1 <= 31);
}
static std::wstring HostsPath() { return CsidlPath(CSIDL_SYSTEM) + L"\\drivers\\etc\\hosts"; }

static void Reg_NET(ExtMap& m) {
    EXT("NET.TRACERT") {
        std::string h = TrimS(a);
        if (!SafeToken(h, ":")) return BadR("adres gecersiz");
        return OkR(RunCapture("tracert -d -h 20 -w 800 " + h, 120000));
    };
    EXT("NET.WIFI_CONNECT") {
        std::string n = TrimS(a);
        if (n.empty()) return OkR(RunCapture("netsh wlan show profiles", 15000));
        if (!SafeFree(n, 64)) return BadR("profil adi gecersiz (bos birakirsaniz kayitli profiller listelenir)");
        return OkR(RunCapture("netsh wlan connect name=\"" + n + "\"", 30000));
    };
    EXT("NET.WIFI_DISCONNECT") { return OkR(RunCapture("netsh wlan disconnect", 15000)); };
    EXT("NET.FIREWALL_ADD") {
        auto v = Lines(a);
        std::string name = TrimS(LnAt(v, 0)), dir = Upper(TrimS(LnAt(v, 1))), act = Upper(TrimS(LnAt(v, 2))), proto = Upper(TrimS(LnAt(v, 3)));
        long long port;
        if (!SafeFree(name, 40)) return BadR("1. satir: kural adi");
        if (dir != "IN" && dir != "OUT") return BadR("2. satir: IN veya OUT");
        if (act != "ALLOW" && act != "BLOCK") return BadR("3. satir: ALLOW veya BLOCK");
        if (proto != "TCP" && proto != "UDP") return BadR("4. satir: TCP veya UDP");
        if (!ParseInt(LnAt(v, 4), 1, 65535, port)) return BadR("5. satir: tek bir port (1-65535); 'tum portlar' kurali yapilamaz");
        if (dir == "IN" && act == "ALLOW" && !LocalConfirm("Yonetici gelen baglantilara PORT ACMAK istiyor:\nKural: NEXORA: " + name + "\nPort: " + proto + " " + std::to_string(port))) return DenyR("Bilgisayarin basindaki kisi reddetti");
        std::string cmd = "netsh advfirewall firewall add rule name=\"NEXORA: " + name + "\" dir=" + (dir == "IN" ? "in" : "out") + " action=" + (act == "ALLOW" ? "allow" : "block") + " protocol=" + proto + (dir == "IN" ? " localport=" : " remoteport=") + std::to_string(port);
        return OkR(RunCapture(cmd, 30000));
    };
    EXT("NET.FIREWALL_DEL") {
        std::string n = TrimS(a);
        if (Upper(n) == "LIST") return PsResult("$r=Get-NetFirewallRule -DisplayName 'NEXORA:*' -ErrorAction SilentlyContinue;if($r){$r|ForEach-Object{$_.DisplayName+'  ['+$_.Direction+' '+$_.Action+']'}}else{'NEXORA kurali yok.'}");
        if (n.rfind("NEXORA: ", 0) == 0) n = n.substr(8);
        if (!SafeFree(n, 40)) return BadR("kural adi (yalnizca 'NEXORA: ...' ile baslayan kurallar silinebilir; LIST yazarak gorebilirsiniz)");
        return OkR(RunCapture("netsh advfirewall firewall delete rule name=\"NEXORA: " + n + "\"", 30000));
    };
    EXT("NET.HOSTS_WRITE") {
        auto w = Words(a);
        if (w.empty()) return BadR("ADD 0.0.0.0 alanadi.com | REMOVE alanadi.com | LIST");
        std::string op = Upper(w[0]);
        std::wstring hp = HostsPath();
        std::ifstream fi(hp, std::ios::binary);
        std::string cur((std::istreambuf_iterator<char>(fi)), std::istreambuf_iterator<char>());
        fi.close();
        if (op == "LIST") {
            std::ostringstream os;
            for (auto& l : Lines(cur)) if (l.find("# NEXORA") != std::string::npos) os << l << "\n";
            return OkR(os.str().empty() ? "NEXORA girdisi yok." : os.str());
        }
        auto validHost = [](const std::string& h) {
            if (h.size() < 3 || h.size() > 120) return false;
            for (unsigned char c : h) if (!(isalnum(c) || c == '.' || c == '-')) return false;
            std::string l = Lower(h);
            static const char* prot[] = {"microsoft.com", "windowsupdate.com", "windows.com", "windows.net", "msftncsi.com", "msedge.net", "live.com", "office.com", "office365.com", "defender", "smartscreen", "digicert.com", "localhost"};
            for (auto p : prot) if (l.find(p) != std::string::npos) return false;
            return true;
        };
        std::string out;
        if (op == "ADD") {
            if (w.size() < 3 || (w[1] != "0.0.0.0" && w[1] != "127.0.0.1")) return BadR("yalnizca ENGELLEME icin: ADD 0.0.0.0 alanadi.com (baska IP'ye yonlendirme yapilamaz)");
            if (!validHost(w[2])) return DenyR("Bu alan adi korunuyor veya gecersiz (Microsoft/guncelleme/guvenlik adresleri engellenemez)");
            if (cur.find("# NEXORA") == std::string::npos) { std::wstring bak = hp + L".nexora.bak"; CopyFileW(hp.c_str(), bak.c_str(), TRUE); }
            out = cur;
            if (!out.empty() && out.back() != '\n') out += "\r\n";
            out += w[1] + " " + w[2] + " # NEXORA\r\n";
        } else if (op == "REMOVE") {
            if (w.size() < 2) return BadR("REMOVE alanadi.com");
            for (auto& l : Lines(cur)) {
                bool mine = l.find("# NEXORA") != std::string::npos && l.find(w[1]) != std::string::npos;
                if (!mine) out += l + "\r\n";
            }
        } else return BadR("ADD | REMOVE | LIST");
        std::ofstream fo(hp, std::ios::binary | std::ios::trunc);
        if (!fo) return FailR("hosts dosyasi yazilamadi (yonetici hakki gerekir)");
        fo.write(out.data(), (std::streamsize)out.size());
        return OkR("hosts dosyasi guncellendi. (Yedek: hosts.nexora.bak; NEXORA satirlari '# NEXORA' ile isaretlidir)");
    };
    EXT("NET.PROXY_SET") {
        std::string t = TrimS(a);
        const wchar_t* k = L"Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings";
        if (Upper(t) == "OFF") { RegSetDw(HKEY_CURRENT_USER, k, L"ProxyEnable", 0); BroadcastSetting(L"Internet Settings"); return OkR("Proxy kapatildi."); }
        size_t c1 = t.rfind(':');
        long long port;
        if (c1 == std::string::npos || !ParseInt(t.substr(c1 + 1), 1, 65535, port) || !PrivateIp(t.substr(0, c1))) return BadR("OFF   veya   ozel_ag_IP:port  (ornek 192.168.1.5:8080). Internet'teki proxy'ler kabul edilmez.");
        RegSetSz(HKEY_CURRENT_USER, k, L"ProxyServer", W(t));
        RegSetDw(HKEY_CURRENT_USER, k, L"ProxyEnable", 1);
        BroadcastSetting(L"Internet Settings");
        return OkR("Proxy ayarlandi: " + t + "   (kapatmak icin OFF)");
    };
    EXT("NET.ADAPTER_TOGGLE") {
        auto w = Words(a);
        if (w.empty() || Upper(w[0]) == "LIST") return PsResult("Get-NetAdapter|ForEach-Object{$_.Name+'  ['+$_.Status+']  '+$_.InterfaceDescription}");
        std::string op = Upper(w[0]);
        std::string name;
        for (size_t i = 1; i < w.size(); ++i) { long long dummy; if (i == w.size() - 1 && w.size() > 2 && ParseInt(w[i], 5, 600, dummy)) break; name += (name.empty() ? "" : " ") + w[i]; }
        long long sec = 30;
        if (w.size() > 2) ParseInt(w.back(), 5, 600, sec);
        if (!SafeFree(name, 60)) return BadR("bicim: LIST | OFF adaptor_adi [sn] | ON adaptor_adi");
        if (op == "ON") return PsResult("Enable-NetAdapter -Name " + PsQ(name) + " -Confirm:$false -ErrorAction Stop;'Acildi'");
        if (op != "OFF") return BadR("LIST | OFF | ON");
        AR r = PsResult("Disable-NetAdapter -Name " + PsQ(name) + " -Confirm:$false -ErrorAction Stop;'Kapatildi'");
        if (r.text.find("Kapatildi") != std::string::npos) {
            std::thread([name, sec] { Sleep((DWORD)sec * 1000); RunPS("Enable-NetAdapter -Name " + PsQ(name) + " -Confirm:$false -ErrorAction SilentlyContinue"); }).detach();
            r.text += "\nGUVENLIK: " + std::to_string(sec) + " sn sonra otomatik YENIDEN ACILACAK (baglantiniz kesilirse tekrar baglanabilirsiniz).";
        }
        return r;
    };
    EXT("NET.SPEEDTEST") {
        return PsResult(R"PS(
$sw=[Diagnostics.Stopwatch]::StartNew()
try{$wc=New-Object Net.WebClient;$d=$wc.DownloadData('https://speed.cloudflare.com/__down?bytes=10000000')}catch{'Hiz testi sunucusuna ulasilamadi: '+$_.Exception.Message;exit}
$sw.Stop();$s=$sw.Elapsed.TotalSeconds
'Indirilen: '+[math]::Round($d.Length/1MB,1)+' MB, sure: '+[math]::Round($s,2)+' sn'
'Indirme hizi: '+[math]::Round(($d.Length*8/1e6)/$s,1)+' Mbit/sn'
)PS", 60000);
    };
}

// ============================================================ ses / mikrofon / kamera
static const GUID NX_CLSID_MMDevEnum = {0xBCDE0395, 0xE52F, 0x467C, {0x8E, 0x3D, 0xC4, 0x57, 0x92, 0x91, 0x69, 0x2E}};
static const GUID NX_IID_IMMDevEnum = {0xA95664D2, 0x9614, 0x4F35, {0xA7, 0x46, 0xDE, 0x8D, 0xB6, 0x36, 0x17, 0xE6}};
static const GUID NX_IID_IEndpointVol = {0x5CDF2C82, 0x841E, 0x4546, {0x97, 0x22, 0x0C, 0xF7, 0x40, 0x78, 0x22, 0x9A}};
static const GUID NX_IID_IAudioClient = {0x1CB9AD4C, 0xDBFA, 0x4C32, {0xB1, 0x78, 0xC2, 0xF5, 0x68, 0xA7, 0x03, 0xB2}};
static const GUID NX_IID_ICaptureClient = {0xC8ADBD64, 0xE71E, 0x48A0, {0xA4, 0xDE, 0x18, 0x5C, 0x39, 0x5C, 0xD3, 0x17}};
struct ComInit {
    bool ok;
    ComInit() { ok = SUCCEEDED(CoInitializeEx(nullptr, COINIT_MULTITHREADED)); }
    ~ComInit() { if (ok) CoUninitialize(); }
};
static IMMDevice* DefaultRenderDevice() {
    IMMDeviceEnumerator* en = nullptr;
    if (FAILED(CoCreateInstance(NX_CLSID_MMDevEnum, nullptr, CLSCTX_ALL, NX_IID_IMMDevEnum, (void**)&en)) || !en) return nullptr;
    IMMDevice* dev = nullptr;
    en->GetDefaultAudioEndpoint(eRender, eConsole, &dev);
    en->Release();
    return dev;
}
static IAudioEndpointVolume* EndpointVol() {
    IMMDevice* dev = DefaultRenderDevice();
    if (!dev) return nullptr;
    IAudioEndpointVolume* v = nullptr;
    dev->Activate(NX_IID_IEndpointVol, CLSCTX_ALL, nullptr, (void**)&v);
    dev->Release();
    return v;
}
static bool WriteWav(const std::wstring& path, const std::vector<int16_t>& pcm, int rate) {
    std::vector<uint8_t> b;
    uint32_t dataLen = (uint32_t)pcm.size() * 2;
    auto p32 = [&](uint32_t v) { for (int i = 0; i < 4; ++i) b.push_back((uint8_t)(v >> (8 * i))); };
    auto p16 = [&](uint16_t v) { b.push_back((uint8_t)v); b.push_back((uint8_t)(v >> 8)); };
    auto pf = [&](const char* c) { for (int i = 0; i < 4; ++i) b.push_back((uint8_t)c[i]); };
    pf("RIFF"); p32(36 + dataLen); pf("WAVE"); pf("fmt "); p32(16); p16(1); p16(1); p32((uint32_t)rate); p32((uint32_t)rate * 2); p16(2); p16(16); pf("data"); p32(dataLen);
    b.insert(b.end(), (const uint8_t*)pcm.data(), (const uint8_t*)pcm.data() + dataLen);
    return WriteAll(path, b.data(), b.size());
}
static std::string PcmStats(const std::vector<int16_t>& pcm) {
    if (pcm.empty()) return "ses verisi yok";
    int peak = 0;
    double sq = 0;
    for (int16_t s : pcm) { peak = max(peak, (int)abs((int)s)); sq += (double)s * s; }
    double rms = sqrt(sq / pcm.size());
    char b[96];
    snprintf(b, sizeof b, "tepe seviye: %%%d, ortalama seviye: %%%d", peak * 100 / 32768, (int)(rms * 100 / 32768));
    return b;
}
static bool RecordMic(int seconds, std::vector<int16_t>& pcm, std::string& err) {
    WAVEFORMATEX wf{};
    wf.wFormatTag = WAVE_FORMAT_PCM; wf.nChannels = 1; wf.nSamplesPerSec = 16000; wf.wBitsPerSample = 16;
    wf.nBlockAlign = 2; wf.nAvgBytesPerSec = 32000;
    HWAVEIN hw = nullptr;
    if (waveInOpen(&hw, WAVE_MAPPER, &wf, 0, 0, CALLBACK_NULL) != MMSYSERR_NOERROR) { err = "mikrofon acilamadi (yok veya Windows gizlilik ayari engelliyor)"; return false; }
    const int nb = 4, bs = 3200;
    std::vector<std::vector<char>> bufs(nb, std::vector<char>(bs));
    WAVEHDR hdr[nb]{};
    for (int i = 0; i < nb; ++i) {
        hdr[i].lpData = bufs[i].data(); hdr[i].dwBufferLength = bs;
        waveInPrepareHeader(hw, &hdr[i], sizeof(WAVEHDR));
        waveInAddBuffer(hw, &hdr[i], sizeof(WAVEHDR));
    }
    waveInStart(hw);
    DWORD t0 = GetTickCount();
    while (GetTickCount() - t0 < (DWORD)seconds * 1000) {
        for (int i = 0; i < nb; ++i) {
            if (hdr[i].dwFlags & WHDR_DONE) {
                const int16_t* s = (const int16_t*)hdr[i].lpData;
                pcm.insert(pcm.end(), s, s + hdr[i].dwBytesRecorded / 2);
                hdr[i].dwFlags &= ~WHDR_DONE;
                waveInAddBuffer(hw, &hdr[i], sizeof(WAVEHDR));
            }
        }
        Sleep(20);
    }
    waveInStop(hw);
    waveInReset(hw);
    for (int i = 0; i < nb; ++i) waveInUnprepareHeader(hw, &hdr[i], sizeof(WAVEHDR));
    waveInClose(hw);
    return true;
}
static bool RecordLoopback(int seconds, std::vector<int16_t>& pcm, int& rate, std::string& err) {
    ComInit ci;
    IMMDevice* dev = DefaultRenderDevice();
    if (!dev) { err = "ses cikis aygiti bulunamadi"; return false; }
    IAudioClient* ac = nullptr;
    dev->Activate(NX_IID_IAudioClient, CLSCTX_ALL, nullptr, (void**)&ac);
    dev->Release();
    if (!ac) { err = "ses istemcisi acilamadi"; return false; }
    WAVEFORMATEX* mf = nullptr;
    ac->GetMixFormat(&mf);
    if (!mf || FAILED(ac->Initialize(AUDCLNT_SHAREMODE_SHARED, AUDCLNT_STREAMFLAGS_LOOPBACK, 10000000, 0, mf, nullptr))) { if (mf) CoTaskMemFree(mf); ac->Release(); err = "hoparlor yakalama baslatilamadi"; return false; }
    IAudioCaptureClient* cap = nullptr;
    ac->GetService(NX_IID_ICaptureClient, (void**)&cap);
    if (!cap) { CoTaskMemFree(mf); ac->Release(); err = "yakalama servisi yok"; return false; }
    rate = (int)mf->nSamplesPerSec;
    int ch = mf->nChannels, bits = mf->wBitsPerSample;
    ac->Start();
    DWORD t0 = GetTickCount();
    while (GetTickCount() - t0 < (DWORD)seconds * 1000) {
        UINT32 n = 0;
        cap->GetNextPacketSize(&n);
        while (n) {
            BYTE* d = nullptr;
            UINT32 fr = 0;
            DWORD fl = 0;
            cap->GetBuffer(&d, &fr, &fl, nullptr, nullptr);
            for (UINT32 i = 0; i < fr; ++i) {
                float acc = 0;
                for (int c2 = 0; c2 < ch; ++c2) {
                    float s = 0;
                    if (!(fl & AUDCLNT_BUFFERFLAGS_SILENT)) {
                        if (bits == 32) s = ((const float*)d)[i * ch + c2];
                        else if (bits == 16) s = ((const int16_t*)d)[i * ch + c2] / 32768.f;
                    }
                    acc += s;
                }
                acc /= (float)max(1, ch);
                pcm.push_back((int16_t)(max(-1.f, min(1.f, acc)) * 32767));
            }
            cap->ReleaseBuffer(fr);
            cap->GetNextPacketSize(&n);
        }
        Sleep(10);
        if (pcm.size() > (size_t)rate * 60) break;
    }
    ac->Stop();
    cap->Release();
    CoTaskMemFree(mf);
    ac->Release();
    return true;
}
static std::string SaveAudioResult(const char* prefix, const std::vector<int16_t>& pcm, int rate, int inlineLimit = 200 * 1024) {
    std::wstring path = OutDir(CSIDL_MYMUSIC, L"NEXORA_Kayit") + L"\\" + W(prefix) + L"_" + W(NowStamp()) + L".wav";
    WriteWav(path, pcm, rate);
    std::string r = "Kayit: " + std::to_string(pcm.size() / (size_t)rate) + " sn, " + PcmStats(pcm) + "\nDosya (sizin bilgisayarinizda): " + U8(path);
    if (pcm.size() * 2 + 44 <= (size_t)inlineLimit) {
        std::vector<uint8_t> b;
        auto p32 = [&](uint32_t v) { for (int i = 0; i < 4; ++i) b.push_back((uint8_t)(v >> (8 * i))); };
        auto p16 = [&](uint16_t v) { b.push_back((uint8_t)v); b.push_back((uint8_t)(v >> 8)); };
        auto pf = [&](const char* c) { for (int i = 0; i < 4; ++i) b.push_back((uint8_t)c[i]); };
        uint32_t dl = (uint32_t)pcm.size() * 2;
        pf("RIFF"); p32(36 + dl); pf("WAVE"); pf("fmt "); p32(16); p16(1); p16(1); p32((uint32_t)rate); p32((uint32_t)rate * 2); p16(2); p16(16); pf("data"); p32(dl);
        b.insert(b.end(), (const uint8_t*)pcm.data(), (const uint8_t*)pcm.data() + dl);
        r += "\nWAV_BASE64:" + B64Enc(b.data(), b.size());
    }
    return r;
}

// ---- Kamera (Media Foundation)
static bool CamGrab(int count, int intervalMs, std::vector<std::vector<uint8_t>>& jpgs, int& ow, int& oh, std::string& err) {
    ComInit ci;
    if (FAILED(MFStartup(MF_VERSION))) { err = "Media Foundation baslatilamadi"; return false; }
    bool ok = false;
    IMFAttributes* at = nullptr;
    IMFActivate** devs = nullptr;
    UINT32 nd = 0;
    IMFMediaSource* src = nullptr;
    IMFAttributes* ra = nullptr;
    IMFSourceReader* rd = nullptr;
    IMFMediaType *mt = nullptr, *cur = nullptr;
    do {
        MFCreateAttributes(&at, 1);
        at->SetGUID(MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE, MF_DEVSOURCE_ATTRIBUTE_SOURCE_TYPE_VIDCAP_GUID);
        if (FAILED(MFEnumDeviceSources(at, &devs, &nd)) || nd == 0) { err = "kamera bulunamadi"; break; }
        if (FAILED(devs[0]->ActivateObject(IID_PPV_ARGS(&src))) || !src) { err = "kamera acilamadi (baska program kullaniyor veya gizlilik ayari kapali)"; break; }
        MFCreateAttributes(&ra, 1);
        ra->SetUINT32(MF_SOURCE_READER_ENABLE_VIDEO_PROCESSING, TRUE);
        if (FAILED(MFCreateSourceReaderFromMediaSource(src, ra, &rd)) || !rd) { err = "kamera okuyucusu acilamadi"; break; }
        MFCreateMediaType(&mt);
        mt->SetGUID(MF_MT_MAJOR_TYPE, MFMediaType_Video);
        mt->SetGUID(MF_MT_SUBTYPE, MFVideoFormat_RGB32);
        if (FAILED(rd->SetCurrentMediaType((DWORD)MF_SOURCE_READER_FIRST_VIDEO_STREAM, nullptr, mt))) { err = "kamera goruntu bicimi desteklenmiyor"; break; }
        if (FAILED(rd->GetCurrentMediaType((DWORD)MF_SOURCE_READER_FIRST_VIDEO_STREAM, &cur))) { err = "kamera bicimi okunamadi"; break; }
        UINT64 fs = 0;
        cur->GetUINT64(MF_MT_FRAME_SIZE, &fs);
        UINT32 w = (UINT32)(fs >> 32), h = (UINT32)(fs & 0xFFFFFFFF);
        UINT32 sv = 0;
        LONG stride = (LONG)(w * 4);
        bool bottomUp = true;
        if (SUCCEEDED(cur->GetUINT32(MF_MT_DEFAULT_STRIDE, &sv))) { stride = (LONG)sv; bottomUp = stride < 0; }
        if (stride < 0) stride = -stride;
        if (!w || !h) { err = "kamera boyutu okunamadi"; break; }
        ow = (int)w; oh = (int)h;
        int warm = 8, got = 0, tries = 0;
        DWORD lastShot = 0;
        while (got < count && tries < 200) {
            ++tries;
            DWORD si = 0, fl = 0;
            LONGLONG ts = 0;
            IMFSample* smp = nullptr;
            HRESULT hr = rd->ReadSample((DWORD)MF_SOURCE_READER_FIRST_VIDEO_STREAM, 0, &si, &fl, &ts, &smp);
            if (FAILED(hr)) { err = "kameradan goruntu alinamadi"; break; }
            if (!smp) continue;
            if (warm > 0) { --warm; smp->Release(); continue; }
            if (got > 0 && GetTickCount() - lastShot < (DWORD)intervalMs) { smp->Release(); continue; }
            IMFMediaBuffer* buf = nullptr;
            if (SUCCEEDED(smp->ConvertToContiguousBuffer(&buf)) && buf) {
                BYTE* p = nullptr;
                DWORD mx = 0, cl = 0;
                if (SUCCEEDED(buf->Lock(&p, &mx, &cl))) {
                    std::vector<uint8_t> top((size_t)w * h * 4);
                    for (UINT32 y = 0; y < h; ++y) {
                        UINT32 sy = bottomUp ? (h - 1 - y) : y;
                        if ((size_t)(sy + 1) * stride > cl) break;
                        memcpy(&top[(size_t)y * w * 4], p + (size_t)sy * stride, (size_t)w * 4);
                    }
                    buf->Unlock();
                    Gdiplus::Bitmap bm((INT)w, (INT)h, (INT)(w * 4), PixelFormat32bppRGB, top.data());
                    std::vector<uint8_t> j;
                    if (GdiJpeg(bm, 70, j)) { jpgs.push_back(std::move(j)); ++got; lastShot = GetTickCount(); }
                }
                buf->Release();
            }
            smp->Release();
        }
        ok = !jpgs.empty();
        if (!ok && err.empty()) err = "goruntu alinamadi";
    } while (false);
    if (cur) cur->Release();
    if (mt) mt->Release();
    if (rd) rd->Release();
    if (ra) ra->Release();
    if (src) { src->Shutdown(); src->Release(); }
    if (devs) { for (UINT32 i = 0; i < nd; ++i) devs[i]->Release(); CoTaskMemFree(devs); }
    if (at) at->Release();
    MFShutdown();
    return ok;
}
static std::string CamResultText(const std::vector<std::vector<uint8_t>>& jpgs, int w, int h, const std::wstring& base) {
    std::string r;
    if (jpgs.size() == 1) {
        std::wstring p = base + L".jpg";
        WriteAll(p, jpgs[0].data(), jpgs[0].size());
        r = "Fotograf " + std::to_string(w) + "x" + std::to_string(h) + " (" + std::to_string(jpgs[0].size()) + " bayt)\nDosya (sizin bilgisayarinizda): " + U8(p);
    } else {
        std::wstring p = base + L".avi";
        AviWriter av;
        if (av.open(p, w, h, 1)) { for (auto& j : jpgs) av.add(j); av.finish(); }
        r = "Video: " + std::to_string(jpgs.size()) + " kare (" + std::to_string(w) + "x" + std::to_string(h) + ")\nDosya (sizin bilgisayarinizda): " + U8(p);
    }
    const auto& last = jpgs.back();
    if (last.size() <= 250 * 1024) r += "\nJPEG_BASE64:" + B64Enc(last.data(), last.size());
    return r;
}

static void Reg_AUD(ExtMap& m) {
    EXT("AUD.VOLUME_GET") {
        ComInit ci;
        IAudioEndpointVolume* v = EndpointVol();
        if (!v) return FailR("ses aygiti bulunamadi");
        float lv = 0;
        BOOL mu = FALSE;
        v->GetMasterVolumeLevelScalar(&lv);
        v->GetMute(&mu);
        v->Release();
        return OkR("Ses seviyesi: %" + std::to_string((int)(lv * 100 + 0.5f)) + (mu ? "  (SESSIZDE)" : ""));
    };
    EXT("AUD.VOLUME_SET") {
        long long p;
        if (!ParseInt(a, 0, 100, p)) return BadR("0-100 arasi bir sayi");
        ComInit ci;
        IAudioEndpointVolume* v = EndpointVol();
        if (!v) return FailR("ses aygiti bulunamadi");
        HRESULT hr = v->SetMasterVolumeLevelScalar((float)p / 100.f, nullptr);
        v->Release();
        return SUCCEEDED(hr) ? OkR("Ses seviyesi %" + std::to_string(p) + " yapildi") : FailR("ayarlanamadi");
    };
    EXT("AUD.MUTE") {
        ComInit ci;
        IAudioEndpointVolume* v = EndpointVol();
        if (!v) return FailR("ses aygiti bulunamadi");
        BOOL cur = FALSE;
        v->GetMute(&cur);
        bool want;
        std::string t = Upper(TrimS(a));
        if (t.empty() || t == "TOGGLE") want = !cur;
        else if (!ParseOnOff(t, want)) { v->Release(); return BadR("ON (sustur) | OFF (ac) | TOGGLE"); }
        v->SetMute(want, nullptr);
        v->Release();
        return OkR(want ? "Ses susturuldu" : "Ses acildi");
    };
    EXT("AUD.TTS") {
        std::string t = TrimS(a);
        if (t.empty() || t.size() > 300) return BadR("okunacak metin (en fazla 300 karakter)");
        return PsResult("Add-Type -AssemblyName System.Speech;$s=New-Object System.Speech.Synthesis.SpeechSynthesizer;$s.Speak(" + PsQ(t) + ");'Okundu'", 90000);
    };
    EXT("AUD.MIC_STREAM") {
        long long sec = 5;
        if (!TrimS(a).empty() && !ParseInt(a, 1, 30, sec)) return BadR("sure 1-30 sn");
        if (c.toast) c.toast("MIKROFON KAYDEDILIYOR (" + std::to_string(sec) + " sn)");
        std::vector<int16_t> pcm;
        std::string err;
        if (!RecordMic((int)sec, pcm, err)) return FailR(err);
        return OkR(SaveAudioResult("mikrofon", pcm, 16000));
    };
    EXT("AUD.SPEAKER_STREAM") {
        long long sec = 5;
        if (!TrimS(a).empty() && !ParseInt(a, 1, 30, sec)) return BadR("sure 1-30 sn");
        if (c.toast) c.toast("HOPARLOR SESI YAKALANIYOR (" + std::to_string(sec) + " sn)");
        std::vector<int16_t> pcm;
        std::string err;
        int rate = 48000;
        if (!RecordLoopback((int)sec, pcm, rate, err)) return FailR(err);
        if (pcm.empty()) return OkR("Bu sure icinde hoparlorden ses cikmadi.");
        return OkR(SaveAudioResult("hoparlor", pcm, rate));
    };
    EXT("AUD.CAM_SNAPSHOT") {
        if (c.toast) c.toast("KAMERA FOTOGRAF CEKIYOR");
        std::vector<std::vector<uint8_t>> j;
        int w = 0, h = 0;
        std::string err;
        if (!CamGrab(1, 0, j, w, h, err)) return FailR(err);
        return OkR(CamResultText(j, w, h, OutDir(CSIDL_MYPICTURES, L"NEXORA_Kayit") + L"\\kamera_" + W(NowStamp())));
    };
    EXT("AUD.CAM_STREAM") {
        long long sec = 5;
        if (!TrimS(a).empty() && !ParseInt(a, 1, 20, sec)) return BadR("sure 1-20 sn");
        if (c.toast) c.toast("KAMERA ACIK (" + std::to_string(sec) + " sn)");
        std::vector<std::vector<uint8_t>> j;
        int w = 0, h = 0;
        std::string err;
        if (!CamGrab((int)sec, 1000, j, w, h, err)) return FailR(err);
        return OkR(CamResultText(j, w, h, OutDir(CSIDL_MYVIDEO, L"NEXORA_Kayit") + L"\\kamera_" + W(NowStamp())));
    };
    EXT("AUD.VOICE_CALL") {
        long long sec = 10;
        if (!TrimS(a).empty() && !ParseInt(a, 3, 30, sec)) return BadR("gorusme suresi 3-30 sn");
        MessageBeep(MB_ICONQUESTION);
        if (!LocalConfirm("Yonetici sizinle SESLI GORUSME baslatmak istiyor.\nKabul ederseniz mikrofonunuz " + std::to_string(sec) + " saniye kaydedilir ve yoneticiye iletilir.\nSes cevabini yonetici ekranda okunan metinle (sesli okuma) verir.")) return DenyR("Gorusme istegi reddedildi");
        if (c.toast) c.toast("SESLI GORUSME: MIKROFON ACIK (" + std::to_string(sec) + " sn)");
        std::vector<int16_t> pcm;
        std::string err;
        if (!RecordMic((int)sec, pcm, err)) return FailR(err);
        return OkR("Gorusme kabul edildi.\n" + SaveAudioResult("gorusme", pcm, 16000));
    };
    EXT("AUD.VIDEO_CALL") {
        long long sec = 8;
        if (!TrimS(a).empty() && !ParseInt(a, 3, 20, sec)) return BadR("gorusme suresi 3-20 sn");
        MessageBeep(MB_ICONQUESTION);
        if (!LocalConfirm("Yonetici sizinle GORUNTULU GORUSME baslatmak istiyor.\nKabul ederseniz kameraniz ve mikrofonunuz " + std::to_string(sec) + " saniye acilir.")) return DenyR("Gorusme istegi reddedildi");
        if (c.toast) c.toast("GORUNTULU GORUSME: KAMERA + MIKROFON ACIK (" + std::to_string(sec) + " sn)");
        std::vector<int16_t> pcm;
        std::string aerr, cerr;
        std::vector<std::vector<uint8_t>> j;
        int w = 0, h = 0;
        std::thread mic([&] { RecordMic((int)sec, pcm, aerr); });
        bool camOk = CamGrab((int)sec / 2 + 1, 1500, j, w, h, cerr);
        mic.join();
        std::string r = "Gorusme kabul edildi.\n";
        r += camOk ? CamResultText(j, w, h, OutDir(CSIDL_MYVIDEO, L"NEXORA_Kayit") + L"\\gorusme_" + W(NowStamp())) : "Kamera: " + cerr;
        if (!pcm.empty()) r += "\n" + SaveAudioResult("gorusme", pcm, 16000, 100 * 1024);
        return OkR(r);
    };
    EXT("AUD.DEVICE_SELECT") {
        std::string t = Upper(TrimS(a));
        if (t == "OPEN") { ShellExecuteW(nullptr, L"open", L"ms-settings:sound", nullptr, nullptr, SW_SHOWNORMAL); return OkR("Ses ayarlari sizin ekraninizda acildi (aygit secimi orada, fare kontroluyle yapilir)."); }
        return PsResult("Get-CimInstance Win32_SoundDevice|ForEach-Object{$_.Name+'  ['+$_.Status+']'}; 'Varsayilan aygiti degistirmek icin OPEN yazin.'");
    };
}
