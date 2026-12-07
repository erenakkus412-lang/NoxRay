// NEXORA Host - genisletilmis eylemler, PARCA C: pencere, kullanici, yazilim, guncelleme, gorev, ayarlar, erisilebilirlik, dil.
// (handlers.cpp icine #include edilir)

// ============================================================ pencere
static bool ShellWindow(HWND h) {
    wchar_t cls[64] = {0};
    GetClassNameW(h, cls, 64);
    return !wcscmp(cls, L"Progman") || !wcscmp(cls, L"Shell_TrayWnd") || !wcscmp(cls, L"WorkerW") || !wcscmp(cls, L"Shell_SecondaryTrayWnd");
}
using WinFn = std::function<AR(HWND, const std::vector<std::string>&)>;
static AR WinOp(const std::string& arg, const WinFn& fn) {
    auto v = Lines(arg);
    HWND h = FindWinByArg(LnAt(v, 0));
    if (!h) return FailR("pencere bulunamadi (1. satir: baslik parcasi veya pencere no)");
    if (ShellWindow(h)) return DenyR("Masaustu/gorev cubugu penceresi degistirilemez");
    return fn(h, v);
}
static void ForceForeground(HWND h) {
    if (IsIconic(h)) ShowWindow(h, SW_RESTORE);
    DWORD fgT = GetWindowThreadProcessId(GetForegroundWindow(), nullptr), me = GetCurrentThreadId();
    if (fgT && fgT != me) AttachThreadInput(me, fgT, TRUE);
    BringWindowToTop(h);
    SetForegroundWindow(h);
    if (fgT && fgT != me) AttachThreadInput(me, fgT, FALSE);
}
struct MinAllCtx { int n = 0; };
static BOOL CALLBACK MinAllProc(HWND h, LPARAM lp) {
    if (!IsWindowVisible(h) || IsIconic(h) || IsOurWindow(h) || ShellWindow(h)) return TRUE;
    if (GetWindow(h, GW_OWNER)) return TRUE;
    if (GetWindowLongW(h, GWL_EXSTYLE) & WS_EX_TOOLWINDOW) return TRUE;
    wchar_t t[8] = {0};
    if (!GetWindowTextW(h, t, 8)) return TRUE;
    PostMessageW(h, WM_SYSCOMMAND, SC_MINIMIZE, 0);
    ++((MinAllCtx*)lp)->n;
    return TRUE;
}

static void Reg_WIN(ExtMap& m) {
    EXT("WIN.FOCUS") { return WinOp(a, [](HWND h, const std::vector<std::string>&) { ForceForeground(h); return OkR("One getirildi: " + WinTitle(h)); }); };
    EXT("WIN.MINIMIZE") { return WinOp(a, [](HWND h, const std::vector<std::string>&) { PostMessageW(h, WM_SYSCOMMAND, SC_MINIMIZE, 0); return OkR("Kucultuldu: " + WinTitle(h)); }); };
    EXT("WIN.MAXIMIZE") { return WinOp(a, [](HWND h, const std::vector<std::string>&) { PostMessageW(h, WM_SYSCOMMAND, SC_MAXIMIZE, 0); return OkR("Buyutuldu: " + WinTitle(h)); }); };
    EXT("WIN.CLOSE") {
        return WinOp(a, [](HWND h, const std::vector<std::string>&) {
            std::string t = WinTitle(h);
            PostMessageW(h, WM_CLOSE, 0, 0);  // nazik kapatma: program kaydetme sorusu sorabilir
            return OkR("Kapatma istegi gonderildi: " + t + " (program kaydetme sorusu sorabilir)");
        });
    };
    EXT("WIN.MOVE") {
        return WinOp(a, [](HWND h, const std::vector<std::string>& v) {
            auto w = Words(LnAt(v, 1));
            long long x, y;
            if (w.size() < 2 || !ParseInt(w[0], -10000, 20000, x) || !ParseInt(w[1], -10000, 20000, y)) return BadR("2. satir: x y");
            if (IsZoomed(h)) ShowWindow(h, SW_RESTORE);
            SetWindowPos(h, nullptr, (int)x, (int)y, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE);
            return OkR("Tasindi: " + WinTitle(h));
        });
    };
    EXT("WIN.RESIZE") {
        return WinOp(a, [](HWND h, const std::vector<std::string>& v) {
            auto w = Words(LnAt(v, 1));
            long long cw, ch;
            if (w.size() < 2 || !ParseInt(w[0], 100, 20000, cw) || !ParseInt(w[1], 100, 20000, ch)) return BadR("2. satir: genislik yukseklik");
            if (IsZoomed(h)) ShowWindow(h, SW_RESTORE);
            SetWindowPos(h, nullptr, 0, 0, (int)cw, (int)ch, SWP_NOMOVE | SWP_NOZORDER | SWP_NOACTIVATE);
            return OkR("Boyutlandirildi: " + WinTitle(h));
        });
    };
    EXT("WIN.TOPMOST") {
        return WinOp(a, [](HWND h, const std::vector<std::string>& v) {
            bool on;
            if (!ParseOnOff(LnAt(v, 1), on)) return BadR("2. satir: ON veya OFF");
            SetWindowPos(h, on ? HWND_TOPMOST : HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
            return OkR(std::string(on ? "Hep ustte: " : "Normale dondu: ") + WinTitle(h));
        });
    };
    EXT("WIN.MINIMIZE_ALL") {
        MinAllCtx ctx2;
        EnumWindows(MinAllProc, (LPARAM)&ctx2);
        return OkR(std::to_string(ctx2.n) + " pencere kucultuldu.");
    };
    EXT("WIN.SNAP") {
        return WinOp(a, [](HWND h, const std::vector<std::string>& v) {
            std::string side = Upper(TrimS(LnAt(v, 1)));
            HMONITOR mon = MonitorFromWindow(h, MONITOR_DEFAULTTONEAREST);
            MONITORINFO mi{sizeof mi};
            GetMonitorInfoW(mon, &mi);
            RECT r = mi.rcWork;
            int W_ = r.right - r.left, H_ = r.bottom - r.top, x = r.left, y = r.top, w = W_, hh = H_;
            if (side == "LEFT") w = W_ / 2;
            else if (side == "RIGHT") { x = r.left + W_ / 2; w = W_ / 2; }
            else if (side == "TOP") hh = H_ / 2;
            else if (side == "BOTTOM") { y = r.top + H_ / 2; hh = H_ / 2; }
            else if (side != "FULL") return BadR("2. satir: LEFT | RIGHT | TOP | BOTTOM | FULL");
            if (IsZoomed(h) || IsIconic(h)) ShowWindow(h, SW_RESTORE);
            SetWindowPos(h, nullptr, x, y, w, hh, SWP_NOZORDER | SWP_NOACTIVATE);
            return OkR("Yaslandi (" + side + "): " + WinTitle(h));
        });
    };
    EXT("WIN.VDESK_LIST") {
        HKEY k;
        if (RegOpenKeyExW(HKEY_CURRENT_USER, L"SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Explorer\\VirtualDesktops", 0, KEY_QUERY_VALUE, &k) != ERROR_SUCCESS) return OkR("Tek masaustu (sanal masaustu kaydi yok).");
        BYTE ids[16 * 64] = {0}, curId[16] = {0};
        DWORD n = sizeof ids, n2 = sizeof curId;
        bool a1 = RegQueryValueExW(k, L"VirtualDesktopIDs", nullptr, nullptr, ids, &n) == ERROR_SUCCESS;
        bool a2 = RegQueryValueExW(k, L"CurrentVirtualDesktop", nullptr, nullptr, curId, &n2) == ERROR_SUCCESS;
        RegCloseKey(k);
        if (!a1) return OkR("Tek masaustu.");
        int cnt = (int)(n / 16), cur = 0;
        if (a2) for (int i = 0; i < cnt; ++i) if (!memcmp(ids + i * 16, curId, 16)) cur = i + 1;
        return OkR("Sanal masaustu sayisi: " + std::to_string(cnt) + (cur ? "\nSu an acik olan: " + std::to_string(cur) + ". masaustu" : ""));
    };
    EXT("WIN.VDESK_SWITCH") {
        if (!InputOk()) return DenyR("Girdi su an duraklatildi");
        std::string d = Upper(TrimS(a));
        if (d == "LEFT") Chord({VK_LWIN, VK_CONTROL, VK_LEFT});
        else if (d == "RIGHT") Chord({VK_LWIN, VK_CONTROL, VK_RIGHT});
        else return BadR("LEFT veya RIGHT");
        return OkR("Sanal masaustu degistirildi: " + d);
    };
}

// ============================================================ kullanici hesaplari
static std::string CurrentUserName() {
    wchar_t u[256];
    DWORD n = 256;
    return GetUserNameW(u, &n) ? U8(u) : std::string();
}
static bool ValidUserName(const std::string& n) {
    if (n.size() < 2 || n.size() > 20) return false;
    for (unsigned char c : n) if (!(isalnum(c) || c == '_' || c == '-' || c == '.')) return false;
    std::string l = Lower(n);
    static const char* res[] = {"administrator", "guest", "defaultaccount", "wdagutilityaccount", "system", "admin", "root", "nexora"};
    for (auto r : res) if (l == r) return false;
    return true;
}
static bool UserIsAdmin(const std::string& n) {
    std::string o = Lower(RunCapture("net localgroup Administrators", 15000));
    std::string ln = Lower(n);
    for (auto& l : Lines(o)) if (TrimS(l) == ln || TrimS(l).size() > ln.size() && TrimS(l).substr(TrimS(l).size() - ln.size() - 1) == "\\" + ln) return true;
    return false;
}
static void Reg_USR(ExtMap& m) {
    EXT("USR.CREATE") {
        std::string n = TrimS(a);
        if (!ValidUserName(n)) return BadR("hesap adi 2-20 karakter (harf, rakam, _ - .), ayrilmis adlar kullanilamaz");
        if (!LocalConfirm("Yonetici bu bilgisayarda YENI KULLANICI HESABI olusturmak istiyor:\nHesap adi: " + n + "\nHesap standart (yonetici olmayan) kullanici olur. Parolayi yalnizca siz gorursunuz.")) return DenyR("Bilgisayarin basindaki kisi reddetti");
        std::string pw = RandomPassword(16);
        std::string o = RunCapture("net user " + n + " " + pw + " /add /fullname:\"NEXORA tarafindan olusturuldu\" /comment:\"NEXORA\"", 30000);
        if (o.find("successfully") == std::string::npos && o.find("başarıyla") == std::string::npos && o.find("basariyla") == std::string::npos) return FailR("hesap olusturulamadi (yonetici hakki gerekir):\n" + o);
        std::string msg = "Yeni hesap olusturuldu.\n\nKullanici adi: " + n + "\nParola: " + pw + "\n\nBu parolayi not edin. Yonetici bu parolayi GORMEZ.";
        std::thread([msg] { MessageBoxW(nullptr, W(msg).c_str(), L"NEXORA - Yeni hesap parolasi (yalnizca size gosterilir)", MB_OK | MB_ICONINFORMATION | MB_TOPMOST | MB_SETFOREGROUND); }).detach();
        return OkR("Hesap olusturuldu: " + n + " (standart kullanici). Parola yalnizca bu bilgisayarin ekraninda gosterildi; yoneticiye iletilmez.");
    };
    EXT("USR.DELETE") {
        auto v = Lines(a);
        std::string n = TrimS(LnAt(v, 0));
        bool confirm = false;
        for (auto& l : v) if (TrimS(l) == "CONFIRM") confirm = true;
        if (!ValidUserName(n)) return BadR("gecersiz veya korunan hesap adi");
        if (!confirm) return BadR("silme icin 2. satira CONFIRM yazin");
        if (Lower(n) == Lower(CurrentUserName())) return DenyR("Oturum acik olan hesap silinemez");
        if (UserIsAdmin(n)) return DenyR("Yonetici (Administrators) hesaplari bu yetkiyle silinemez");
        if (!LocalConfirm("Yonetici su kullanici hesabini SILMEK istiyor: " + n + "\nHesabin oturum ayarlari silinir (kisisel dosya klasoru diskte kalir).")) return DenyR("Bilgisayarin basindaki kisi reddetti");
        return OkR(RunCapture("net user " + n + " /delete", 30000));
    };
    EXT("USR.GROUP_ADD") {
        auto v = Lines(a);
        std::string n = TrimS(LnAt(v, 0)), g = TrimS(LnAt(v, 1));
        if (!SafeToken(n)) return BadR("1. satir: hesap adi");
        static const char* groups[] = {"Users", "Power Users", "Performance Monitor Users", "Performance Log Users", "Event Log Readers", "Remote Desktop Users", "Administrators"};
        bool ok = false;
        for (auto x : groups) if (Lower(g) == Lower(x)) { g = x; ok = true; }
        if (!ok) return BadR("2. satir: grup (Users, Power Users, Performance Monitor Users, Performance Log Users, Event Log Readers, Remote Desktop Users, Administrators)");
        if ((g == "Administrators" || g == "Remote Desktop Users") && !LocalConfirm("Yonetici '" + n + "' hesabini '" + g + "' grubuna EKLEMEK istiyor.\n" + (g == "Administrators" ? "Bu hesap bilgisayarda TAM YETKI kazanir!" : "Bu hesap uzak masaustu ile baglanabilir.")))
            return DenyR("Bilgisayarin basindaki kisi reddetti");
        return OkR(RunCapture("net localgroup \"" + g + "\" " + n + " /add", 30000));
    };
    EXT("USR.LOCKOUT_SET") {
        auto w = Words(a);
        long long th, dur = 30, win = 30;
        if (w.empty() || !ParseInt(w[0], 3, 20, th)) return BadR("bicim: esik(3-20) [sure_dk(1-999)] [pencere_dk(1-999)]  (kilitlemeyi kapatmak/0 yapmak izinli degil)");
        if (w.size() > 1 && !ParseInt(w[1], 1, 999, dur)) return BadR("sure 1-999 dk");
        if (w.size() > 2 && !ParseInt(w[2], 1, 999, win)) return BadR("pencere 1-999 dk");
        if (win > dur) win = dur;
        return OkR(RunCapture("net accounts /lockoutthreshold:" + std::to_string(th) + " /lockoutduration:" + std::to_string(dur) + " /lockoutwindow:" + std::to_string(win), 20000));
    };
    EXT("USR.SWITCH") {
        if (!LocalConfirm("Yonetici KULLANICI DEGISTIRMEK (oturum kilit ekranina donmek) istiyor.\nEkraniniz kilit ekranina gececek; giris yaparak devam edebilirsiniz.")) return DenyR("Bilgisayarin basindaki kisi reddetti");
        LockWorkStation();
        return OkR("Kullanici degistirme ekranina gecildi.");
    };
    EXT("USR.PICTURE") {
        ShellExecuteW(nullptr, L"open", L"ms-settings:yourinfo", nullptr, nullptr, SW_SHOWNORMAL);
        return OkR("Hesap resmi ayarlari sizin ekraninizda acildi (Windows resmi yalnizca bu sayfadan degistirmeye izin verir).");
    };
}

// ============================================================ yazilim
static bool WingetOk() { return RunCapture("winget --version", 15000).find("v") != std::string::npos; }
static std::string SignatureOf(const std::wstring& path) {
    return TrimS(RunPS("$s=Get-AuthenticodeSignature -LiteralPath " + PsQ(U8(path)) + ";$s.Status.ToString()+'|'+$(if($s.SignerCertificate){$s.SignerCertificate.Subject}else{''})", 40000));
}
static void Reg_SFT(ExtMap& m) {
    EXT("SFT.WINGET_INSTALL") {
        std::string id = TrimS(a);
        if (!SafeToken(id, "+")) return BadR("paket kimligi (ornek: Mozilla.Firefox)");
        if (!WingetOk()) return FailR("winget bu bilgisayarda yok");
        if (c.toast) c.toast("PROGRAM KURULUYOR: " + id);
        return OkR(RunCapture("winget install --id " + id + " -e --source winget --silent --accept-package-agreements --accept-source-agreements --disable-interactivity", 900000));
    };
    EXT("SFT.WINGET_UPGRADE") {
        std::string id = TrimS(a);
        if (!WingetOk()) return FailR("winget bu bilgisayarda yok");
        if (Upper(id) == "LIST") return OkR(RunCapture("winget upgrade --source winget", 120000));
        if (Upper(id) == "ALL") { if (c.toast) c.toast("TUM PROGRAMLAR GUNCELLENIYOR"); return OkR(RunCapture("winget upgrade --all --source winget --silent --accept-package-agreements --accept-source-agreements --disable-interactivity", 1800000)); }
        if (!SafeToken(id, "+")) return BadR("LIST | ALL | paket kimligi");
        if (c.toast) c.toast("PROGRAM GUNCELLENIYOR: " + id);
        return OkR(RunCapture("winget upgrade --id " + id + " -e --source winget --silent --accept-package-agreements --accept-source-agreements --disable-interactivity", 900000));
    };
    EXT("SFT.UNINSTALL") {
        std::string id = TrimS(a);
        if (!SafeToken(id, "+")) return BadR("paket kimligi (winget list ile gorebilirsiniz)");
        if (!WingetOk()) return FailR("winget bu bilgisayarda yok");
        if (!LocalConfirm("Yonetici su programi KALDIRMAK istiyor: " + id)) return DenyR("Bilgisayarin basindaki kisi reddetti");
        return OkR(RunCapture("winget uninstall --id " + id + " -e --silent --disable-interactivity", 600000));
    };
    EXT("SFT.MSI_INSTALL") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        if (Upper(f.rel.size() > 4 ? f.rel.substr(f.rel.size() - 4) : "") != ".MSI") return BadR("2. satir: .msi dosyasi");
        if (GetFileAttributesW(f.path.c_str()) == INVALID_FILE_ATTRIBUTES) return FailR("dosya bulunamadi");
        std::string sig = SignatureOf(f.path);
        if (sig.rfind("Valid|", 0) != 0) return DenyR("Paket gecerli bir dijital imzaya sahip degil (" + sig.substr(0, sig.find('|')) + "); imzasiz paket kurulmaz.");
        if (!LocalConfirm("Yonetici bir MSI paketi KURMAK istiyor:\n" + U8(f.path) + "\nImzalayan: " + sig.substr(6))) return DenyR("Bilgisayarin basindaki kisi reddetti");
        return OkR(RunCapture("msiexec /i \"" + U8(f.path) + "\" /passive /norestart", 900000));
    };
    EXT("SFT.APPX_REMOVE") {
        std::string n = TrimS(a);
        if (!SafeToken(n)) return BadR("uygulama paket adi (ornek: Microsoft.BingWeather). Joker karakter yok.");
        std::string l = Lower(n);
        static const char* prot[] = {"microsoft.windows", "windows.", "microsoftwindows", "microsoft.securityhealth", "microsoft.ui.xaml", "microsoft.vclibs", "microsoft.net", "microsoft.windowsstore", "microsoft.desktopappinstaller"};
        for (auto p : prot) if (l.rfind(p, 0) == 0) return DenyR("Sistem uygulamalari kaldirilamaz: " + n);
        return PsResult("$p=Get-AppxPackage -Name " + PsQ(n) + ";if(-not $p){'Paket bulunamadi'}else{$p|Remove-AppxPackage -ErrorAction Stop;'Kaldirildi: '+" + PsQ(n) + "}", 120000);
    };
    EXT("SFT.DEFAULTS") {
        std::string e = TrimS(a);
        if (Upper(e) == "OPEN") { ShellExecuteW(nullptr, L"open", L"ms-settings:defaultapps", nullptr, nullptr, SW_SHOWNORMAL); return OkR("Varsayilan uygulamalar sayfasi acildi."); }
        if (e.size() < 2 || e.size() > 12 || e[0] != '.') return BadR("uzanti (ornek .pdf)  veya  OPEN");
        for (size_t i = 1; i < e.size(); ++i) if (!isalnum((unsigned char)e[i])) return BadR("uzanti gecersiz");
        return PsResult("$p='HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\FileExts\\" + e + "\\UserChoice';$u=(Get-ItemProperty $p -ErrorAction SilentlyContinue).ProgId;'Kullanici secimi: '+$(if($u){$u}else{'(yok, Windows varsayilani)'});cmd /c assoc " + e);
    };
    EXT("SFT.PORTABLE_RUN") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        if (Upper(f.rel.size() > 4 ? f.rel.substr(f.rel.size() - 4) : "") != ".EXE") return BadR("2. satir: .exe dosyasi");
        if (GetFileAttributesW(f.path.c_str()) == INVALID_FILE_ATTRIBUTES) return FailR("dosya bulunamadi");
        std::string sig = SignatureOf(f.path);
        bool valid = sig.rfind("Valid|", 0) == 0;
        if (!LocalConfirm("Yonetici bir programi BILGISAYARINIZDA CALISTIRMAK istiyor:\n" + U8(f.path) + "\nDijital imza: " + (valid ? "gecerli - " + sig.substr(6) : "YOK / gecersiz (" + sig.substr(0, sig.find('|')) + ")"))) return DenyR("Bilgisayarin basindaki kisi reddetti");
        std::wstring dir = f.path.substr(0, f.path.find_last_of(L'\\'));
        HINSTANCE h = ShellExecuteW(nullptr, L"open", f.path.c_str(), nullptr, dir.c_str(), SW_SHOWNORMAL);
        return (INT_PTR)h > 32 ? OkR("Program sizin ekraninizda baslatildi: " + U8(f.path)) : FailR("baslatilamadi");
    };
}

// ============================================================ guncelleme / yedek
static std::string WuScript(const std::string& crit, bool install) {
    std::string s = "$s=New-Object -ComObject Microsoft.Update.Session;$r=$s.CreateUpdateSearcher().Search(" + PsQ(crit) + ");"
                    "if($r.Updates.Count -eq 0){'Bekleyen guncelleme yok.';exit};";
    if (!install) return s + "$r.Updates|ForEach-Object{'- '+$_.Title}";
    return s + "$c=New-Object -ComObject Microsoft.Update.UpdateColl;foreach($u in $r.Updates){if(-not $u.InstallationBehavior.CanRequestUserInput){$null=$c.Add($u)}};"
               "if($c.Count -eq 0){'Kurulabilir guncelleme yok.';exit};$d=$s.CreateUpdateDownloader();$d.Updates=$c;$null=$d.Download();"
               "$i=$s.CreateUpdateInstaller();$i.Updates=$c;$res=$i.Install();'Sonuc kodu: '+$res.ResultCode+'  Yeniden baslatma gerekli: '+$res.RebootRequired;$c|ForEach-Object{'- '+$_.Title}";
}
static void Reg_UPD(ExtMap& m) {
    EXT("UPD.RESTORE_CREATE") {
        return PsResult("Checkpoint-Computer -Description 'NEXORA geri yukleme noktasi' -RestorePointType MODIFY_SETTINGS -ErrorAction Stop;'Geri yukleme noktasi olusturuldu (Windows 24 saatte bir nokta olusturmaya izin verir; sistem korumasi acik olmalidir).'", 180000);
    };
    EXT("UPD.CHECK") { return PsResult(WuScript("IsInstalled=0 and Type='Software' and IsHidden=0", false), 300000); };
    EXT("UPD.INSTALL") {
        auto toast = c.toast;
        if (toast) toast("WINDOWS GUNCELLEMELERI KURULUYOR (arka planda)");
        std::thread([toast] {
            std::string o = RunPS(WuScript("IsInstalled=0 and Type='Software' and IsHidden=0", true), 3600000);
            if (toast) toast("Guncelleme islemi bitti");
            (void)o;
        }).detach();
        return OkR("Guncelleme indirme/kurma ARKA PLANDA basladi (sizin ekraninizda bildirim gorunur). Bittiginde UPD.CHECK ile kontrol edilebilir. Yeniden baslatma otomatik YAPILMAZ.");
    };
    EXT("UPD.PAUSE") {
        std::string t = Upper(TrimS(a));
        const std::string base = "$p='HKLM:\\SOFTWARE\\Microsoft\\WindowsUpdate\\UX\\Settings';";
        if (t == "RESUME") return PsResult(base + "foreach($n in 'PauseUpdatesExpiryTime','PauseUpdatesStartTime','PauseFeatureUpdatesStartTime','PauseFeatureUpdatesEndTime','PauseQualityUpdatesStartTime','PauseQualityUpdatesEndTime'){Remove-ItemProperty -Path $p -Name $n -ErrorAction SilentlyContinue};'Guncellemeler yeniden etkin.'");
        long long d;
        if (!ParseInt(t, 1, 35, d)) return BadR("gun sayisi 1-35 (Windows'un kendi siniri)  veya  RESUME");
        return PsResult(base + "$s=(Get-Date).ToUniversalTime();$e=$s.AddDays(" + std::to_string(d) + ");$sf=$s.ToString('yyyy-MM-ddTHH:mm:ssZ');$ef=$e.ToString('yyyy-MM-ddTHH:mm:ssZ');"
                        "if(-not(Test-Path $p)){New-Item -Path $p -Force|Out-Null};foreach($n in 'PauseUpdatesStartTime','PauseFeatureUpdatesStartTime','PauseQualityUpdatesStartTime'){Set-ItemProperty -Path $p -Name $n -Value $sf};"
                        "foreach($n in 'PauseUpdatesExpiryTime','PauseFeatureUpdatesEndTime','PauseQualityUpdatesEndTime'){Set-ItemProperty -Path $p -Name $n -Value $ef};'Guncellemeler " + std::to_string(d) + " gun duraklatildi (bitis: '+$ef+')'");
    };
    EXT("UPD.FILE_HISTORY") {
        return PsResult("$s=Get-Service fhsvc -ErrorAction SilentlyContinue;if($s){'Dosya Gecmisi servisi: '+$s.Status}else{'Dosya Gecmisi servisi yok'};"
                        "$k='HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\FileHistory';if(Test-Path $k){Get-ItemProperty $k|Format-List|Out-String}else{'Dosya Gecmisi ayarlanmamis.'}");
    };
    EXT("UPD.BACKUP_RUN") { return OkR(RunCapture("schtasks /Run /TN \"\\Microsoft\\Windows\\FileHistory\\File History (maintenance mode)\"", 30000)); };
    EXT("UPD.ROLLBACK") {
        long long kb;
        if (!ParseInt(a, 1000, 99999999, kb)) return BadR("KB numarasi (yalnizca rakam, ornek 5034441)");
        if (!LocalConfirm("Yonetici Windows guncellemesini GERI ALMAK istiyor: KB" + std::to_string(kb))) return DenyR("Bilgisayarin basindaki kisi reddetti");
        HINSTANCE h = ShellExecuteW(nullptr, L"runas", L"wusa.exe", W("/uninstall /kb:" + std::to_string(kb) + " /norestart").c_str(), nullptr, SW_SHOWNORMAL);
        return (INT_PTR)h > 32 ? OkR("Geri alma penceresi sizin ekraninizda acildi (UAC onayi ve Windows'un kendi sorusu gelir).") : FailR("baslatilamadi (UAC reddedildi olabilir)");
    };
}

// ============================================================ gorev zamanlayici / gunluk / tanilama
static bool TaskNameOk(const std::string& n) { return SafeFree(n, 80) && n.find('\\') == std::string::npos; }
static void Reg_TSK(ExtMap& m) {
    EXT("TSK.DETAIL") {
        std::string n = TrimS(a);
        if (Upper(n) == "LIST") return PsResult("Get-ScheduledTask|Where-Object{$_.TaskPath -notlike '\\Microsoft\\*'}|ForEach-Object{$_.TaskName+'  ['+$_.State+']'}");
        if (!TaskNameOk(n)) return BadR("gorev adi (LIST yazarak listeleyin)");
        return OkR(RunCapture("schtasks /Query /TN \"" + n + "\" /V /FO LIST", 30000));
    };
    EXT("TSK.CREATE") {
        auto v = Lines(a);
        std::string name = TrimS(LnAt(v, 0)), sched = TrimS(LnAt(v, 1)), cmd = TrimS(LnAt(v, 2));
        if (!SafeFree(name, 60) || name.find(' ') != std::string::npos) return BadR("1. satir: gorev adi (bosluksuz); otomatik olarak NEXORA_ on eki eklenir");
        if (cmd.empty() || cmd.size() > 260 || HasCtl(cmd)) return BadR("3. satir: calistirilacak komut (tek satir, en fazla 260 karakter)");
        auto w = Words(sched);
        std::string kind = w.empty() ? "" : Upper(w[0]), at, day;
        std::string trig;
        auto okTime = [](const std::string& t) { return t.size() == 5 && t[2] == ':' && isdigit((unsigned char)t[0]) && isdigit((unsigned char)t[1]) && isdigit((unsigned char)t[3]) && isdigit((unsigned char)t[4]) && atoi(t.c_str()) < 24 && atoi(t.c_str() + 3) < 60; };
        if (kind == "ONCE" && w.size() == 2 && okTime(w[1])) trig = "New-ScheduledTaskTrigger -Once -At " + PsQ(w[1]);
        else if (kind == "DAILY" && w.size() == 2 && okTime(w[1])) trig = "New-ScheduledTaskTrigger -Daily -At " + PsQ(w[1]);
        else if (kind == "WEEKLY" && w.size() == 3 && okTime(w[2])) {
            static const char* days[] = {"MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"};
            bool ok = false;
            for (auto d : days) if (Upper(w[1]) == d) ok = true;
            if (!ok) return BadR("gun: MONDAY..SUNDAY");
            trig = "New-ScheduledTaskTrigger -Weekly -DaysOfWeek " + Upper(w[1]) + " -At " + PsQ(w[2]);
        } else return BadR("2. satir: ONCE 14:30 | DAILY 09:00 | WEEKLY MONDAY 09:00   (oturum acilisinda/sistem acilisinda calisan gorev KURULAMAZ)");
        std::string full = "NEXORA_" + name;
        if (!LocalConfirm("Yonetici zamanlanmis GOREV olusturmak istiyor:\nAd: " + full + "\nZaman: " + sched + "\nKomut: " + cmd + "\n(Gorev sizin hesabinizla, yukseltilmemis yetkiyle calisir.)")) return DenyR("Bilgisayarin basindaki kisi reddetti");
        return PsResult("$a=New-ScheduledTaskAction -Execute 'cmd.exe' -Argument ('/c '+" + PsQ(cmd) + ");$t=" + trig + ";Register-ScheduledTask -TaskName " + PsQ(full) + " -Action $a -Trigger $t -Description 'NEXORA tarafindan olusturuldu' -ErrorAction Stop|Out-Null;'Gorev olusturuldu: '+" + PsQ(full), 60000);
    };
    EXT("TSK.DELETE") {
        std::string n = TrimS(a);
        if (!TaskNameOk(n)) return BadR("gorev adi");
        if (n.rfind("NEXORA_", 0) != 0 && !LocalConfirm("Yonetici NEXORA'nin olusturmadigi bir gorevi SILMEK istiyor: " + n)) return DenyR("Bilgisayarin basindaki kisi reddetti");
        return OkR(RunCapture("schtasks /Delete /TN \"" + n + "\" /F", 30000));
    };
    EXT("TSK.RUN") {
        std::string n = TrimS(a);
        if (!TaskNameOk(n)) return BadR("gorev adi");
        return OkR(RunCapture("schtasks /Run /TN \"" + n + "\"", 30000));
    };
    EXT("TSK.ENABLE") {
        std::string n = TrimS(a);
        if (!TaskNameOk(n)) return BadR("gorev adi");
        return OkR(RunCapture("schtasks /Change /TN \"" + n + "\" /ENABLE", 30000));
    };
    EXT("TSK.DISABLE") {
        std::string n = TrimS(a);
        if (!TaskNameOk(n)) return BadR("gorev adi");
        return OkR(RunCapture("schtasks /Change /TN \"" + n + "\" /DISABLE", 30000));
    };
}
static void Reg_LOGDGN(ExtMap& m) {
    EXT("LOG.EXPORT") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        std::string ch = f.extra;
        std::string chU = Upper(ch);
        if (chU != "SYSTEM" && chU != "APPLICATION" && chU != "SETUP") return BadR("3. satir: System | Application | Setup");
        if (f.rel.size() < 6 || Upper(f.rel.substr(f.rel.size() - 5)) != ".EVTX") return BadR("2. satir: hedef .evtx dosyasi");
        if (GetFileAttributesW(f.path.c_str()) != INVALID_FILE_ATTRIBUTES) return FailR("hedef dosya zaten var");
        return OkR(RunCapture("wevtutil epl " + std::string(chU == "SYSTEM" ? "System" : chU == "APPLICATION" ? "Application" : "Setup") + " \"" + U8(f.path) + "\"", 120000) + "\nDisa aktarildi: " + U8(f.path));
    };
    EXT("DGN.MEMORY_TEST") {
        HINSTANCE h = ShellExecuteW(nullptr, L"open", L"mdsched.exe", nullptr, nullptr, SW_SHOWNORMAL);
        return (INT_PTR)h > 32 ? OkR("Windows Bellek Tanilama aracı sizin ekraninizda acildi: 'simdi yeniden baslat' veya 'sonra' secimini siz yaparsiniz.") : FailR("baslatilamadi");
    };
    EXT("DGN.HEALTH_REPORT") {
        return PsResult(R"PS(
$os=Get-CimInstance Win32_OperatingSystem
'Sistem: '+$os.Caption+' '+$os.Version
'Acik kalma suresi: '+[math]::Round(((Get-Date)-$os.LastBootUpTime).TotalHours,1)+' saat'
$cpu=(Get-CimInstance Win32_Processor|Measure-Object LoadPercentage -Average).Average
'Islemci yuku: %'+$cpu
'Bellek: '+[math]::Round(($os.TotalVisibleMemorySize-$os.FreePhysicalMemory)/1MB,1)+' / '+[math]::Round($os.TotalVisibleMemorySize/1MB,1)+' GB kullaniliyor'
Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3'|ForEach-Object{'Disk '+$_.DeviceID+' bos: '+[math]::Round($_.FreeSpace/1GB,1)+' / '+[math]::Round($_.Size/1GB,1)+' GB'}
$b=Get-CimInstance Win32_Battery;if($b){'Pil: %'+$b.EstimatedChargeRemaining}
$f=@(Get-CimInstance Win32_Service|Where-Object{$_.StartMode -eq 'Auto' -and $_.State -ne 'Running' -and $_.ExitCode -ne 0}).Count
'Beklenmedik durmus otomatik servis: '+$f
$rb=(Test-Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired')
'Yeniden baslatma bekliyor: '+$rb
)PS", 60000);
    };
}

// ============================================================ gorunum / ayarlar
static bool ParseHexColor(const std::string& s0, int& r, int& g, int& b) {
    std::string s = TrimS(s0);
    if (s.size() == 7 && s[0] == '#') s = s.substr(1);
    if (s.size() != 6) return false;
    for (char c : s) if (!isxdigit((unsigned char)c)) return false;
    unsigned v = (unsigned)strtoul(s.c_str(), nullptr, 16);
    r = (v >> 16) & 255; g = (v >> 8) & 255; b = v & 255;
    return true;
}
static const wchar_t* kAdv = L"Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced";
static BOOL CALLBACK FindDefView(HWND h, LPARAM lp) {
    HWND dv = FindWindowExW(h, nullptr, L"SHELLDLL_DefView", nullptr);
    if (dv) { *(HWND*)lp = dv; return FALSE; }
    return TRUE;
}
static void Reg_UIX(ExtMap& m) {
    EXT("UIX.WALLPAPER") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        std::string e = Upper(f.rel.size() > 4 ? f.rel.substr(f.rel.rfind('.') == std::string::npos ? 0 : f.rel.rfind('.')) : "");
        if (e != ".JPG" && e != ".JPEG" && e != ".PNG" && e != ".BMP") return BadR("2. satir: .jpg/.png/.bmp resim");
        if (GetFileAttributesW(f.path.c_str()) == INVALID_FILE_ATTRIBUTES) return FailR("dosya bulunamadi");
        std::wstring p = f.path;
        return SystemParametersInfoW(SPI_SETDESKWALLPAPER, 0, (PVOID)p.c_str(), SPIF_UPDATEINIFILE | SPIF_SENDCHANGE) ? OkR("Duvar kagidi degisti.") : FailR("degistirilemedi");
    };
    EXT("UIX.THEME_DARK") {
        const wchar_t* k = L"Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize";
        RegSetDw(HKEY_CURRENT_USER, k, L"AppsUseLightTheme", 0); RegSetDw(HKEY_CURRENT_USER, k, L"SystemUsesLightTheme", 0);
        BroadcastSetting(L"ImmersiveColorSet");
        return OkR("Koyu tema acildi.");
    };
    EXT("UIX.THEME_LIGHT") {
        const wchar_t* k = L"Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize";
        RegSetDw(HKEY_CURRENT_USER, k, L"AppsUseLightTheme", 1); RegSetDw(HKEY_CURRENT_USER, k, L"SystemUsesLightTheme", 1);
        BroadcastSetting(L"ImmersiveColorSet");
        return OkR("Acik tema acildi.");
    };
    EXT("UIX.ACCENT") {
        int r, g, b;
        if (!ParseHexColor(a, r, g, b)) return BadR("renk: #RRGGBB");
        DWORD abgr = 0xFF000000u | ((DWORD)b << 16) | ((DWORD)g << 8) | (DWORD)r;
        RegSetDw(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\DWM", L"AccentColor", abgr);
        RegSetDw(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\DWM", L"ColorizationColor", 0xC4000000u | ((DWORD)r << 16) | ((DWORD)g << 8) | (DWORD)b);
        RegSetDw(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Accent", L"AccentColorMenu", abgr);
        RegSetDw(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Accent", L"StartColorMenu", abgr);
        BroadcastSetting(L"ImmersiveColorSet");
        return OkR("Vurgu rengi ayarlandi (tam uygulanmasi icin oturum yeniden acilabilir).");
    };
    EXT("UIX.TASKBAR_ALIGN") {
        std::string t = Upper(TrimS(a));
        if (t != "LEFT" && t != "CENTER") return BadR("LEFT veya CENTER (Windows 11)");
        RegSetDw(HKEY_CURRENT_USER, kAdv, L"TaskbarAl", t == "LEFT" ? 0 : 1);
        BroadcastSetting(L"TraySettings");
        return OkR("Gorev cubugu hizasi: " + t);
    };
    EXT("UIX.TASKBAR_AUTOHIDE") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON veya OFF");
        APPBARDATA abd{sizeof abd};
        abd.hWnd = FindWindowW(L"Shell_TrayWnd", nullptr);
        if (!abd.hWnd) return FailR("gorev cubugu bulunamadi");
        abd.lParam = on ? ABS_AUTOHIDE : ABS_ALWAYSONTOP;
        SHAppBarMessage(ABM_SETSTATE, &abd);
        return OkR(on ? "Gorev cubugu otomatik gizleniyor." : "Gorev cubugu hep gorunur.");
    };
    EXT("UIX.DESKTOP_ICONS") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON (goster) veya OFF (gizle)");
        HWND dv = nullptr;
        HWND pm = FindWindowW(L"Progman", nullptr);
        if (pm) dv = FindWindowExW(pm, nullptr, L"SHELLDLL_DefView", nullptr);
        if (!dv) EnumWindows(FindDefView, (LPARAM)&dv);
        if (!dv) return FailR("masaustu bulunamadi");
        HWND lv = FindWindowExW(dv, nullptr, L"SysListView32", nullptr);
        bool visible = lv && IsWindowVisible(lv);
        if (visible != on) SendMessageW(dv, WM_COMMAND, 0x7402, 0);
        return OkR(on ? "Masaustu simgeleri gosteriliyor." : "Masaustu simgeleri gizlendi.");
    };
    EXT("UIX.SCREENSAVER") {
        auto w = Words(a);
        if (w.empty()) return BadR("NONE | BLANK dk | BUBBLES dk | MYSTIFY dk | RIBBONS dk");
        std::string s = Upper(w[0]);
        if (s == "NONE") { SystemParametersInfoW(SPI_SETSCREENSAVEACTIVE, FALSE, nullptr, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE); return OkR("Ekran koruyucu kapatildi."); }
        const wchar_t* file = s == "BLANK" ? L"scrnsave.scr" : s == "BUBBLES" ? L"Bubbles.scr" : s == "MYSTIFY" ? L"Mystify.scr" : s == "RIBBONS" ? L"Ribbons.scr" : nullptr;
        long long min = 5;
        if (!file || (w.size() > 1 && !ParseInt(w[1], 1, 120, min))) return BadR("NONE | BLANK dk | BUBBLES dk | MYSTIFY dk | RIBBONS dk (1-120)");
        RegSetSz(HKEY_CURRENT_USER, L"Control Panel\\Desktop", L"SCRNSAVE.EXE", CsidlPath(CSIDL_SYSTEM) + L"\\" + file);
        RegSetSz(HKEY_CURRENT_USER, L"Control Panel\\Desktop", L"ScreenSaverIsSecure", L"0");
        SystemParametersInfoW(SPI_SETSCREENSAVETIMEOUT, (UINT)(min * 60), nullptr, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE);
        SystemParametersInfoW(SPI_SETSCREENSAVEACTIVE, TRUE, nullptr, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE);
        return OkR("Ekran koruyucu: " + s + ", " + std::to_string(min) + " dk sonra (parola istemez).");
    };
    EXT("UIX.LOCKSCREEN") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        if (GetFileAttributesW(f.path.c_str()) == INVALID_FILE_ATTRIBUTES) return FailR("dosya bulunamadi");
        return PsResult("$k='HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\PersonalizationCSP';if(-not(Test-Path $k)){New-Item $k -Force|Out-Null};Set-ItemProperty $k -Name LockScreenImagePath -Value " + PsQ(U8(f.path)) + ";Set-ItemProperty $k -Name LockScreenImageUrl -Value " + PsQ(U8(f.path)) + ";Set-ItemProperty $k -Name LockScreenImageStatus -Value 1 -Type DWord;'Kilit ekrani resmi ayarlandi (yonetici hakki ve Pro/Enterprise surum gerekir).'");
    };
    EXT("UIX.NOTIFICATIONS") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON veya OFF");
        RegSetDw(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\PushNotifications", L"ToastEnabled", on ? 1 : 0);
        BroadcastSetting(L"WindowsNotification");
        return OkR(on ? "Uygulama bildirimleri acik." : "Uygulama bildirimleri kapali.");
    };
    EXT("UIX.FOCUS_ASSIST") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON (rahatsiz etme acik) veya OFF");
        RegSetDw(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Notifications\\Settings", L"NOC_GLOBAL_SETTING_TOASTS_ENABLED", on ? 0 : 1);
        BroadcastSetting(L"WindowsNotification");
        return OkR(on ? "Rahatsiz etme modu acik." : "Rahatsiz etme modu kapali.");
    };
    EXT("UIX.CURSOR_SIZE") {
        long long n;
        if (!ParseInt(a, 1, 15, n)) return BadR("boyut 1-15");
        RegSetDw(HKEY_CURRENT_USER, L"Software\\Microsoft\\Accessibility", L"CursorSize", (DWORD)n);
        SystemParametersInfoW(SPI_SETCURSORS, 0, nullptr, SPIF_SENDCHANGE);
        return OkR("Imlec boyutu: " + std::to_string(n));
    };
    EXT("UIX.SOUND_SCHEME") {
        std::string t = Upper(TrimS(a));
        if (t != "DEFAULT" && t != "NONE") return BadR("DEFAULT veya NONE");
        return PsResult("$r='HKCU:\\AppEvents\\Schemes\\Apps\\.Default';Get-ChildItem $r -ErrorAction SilentlyContinue|ForEach-Object{$cur=Join-Path $_.PSPath '.Current';if(Test-Path $cur){$v=''; " + std::string(t == "DEFAULT" ? "$d=Join-Path $_.PSPath '.Default';if(Test-Path $d){$v=(Get-Item $d).GetValue('')};" : "") + "Set-ItemProperty -Path $cur -Name '(default)' -Value $v}};Set-ItemProperty 'HKCU:\\AppEvents\\Schemes' -Name '(default)' -Value " + std::string(t == "DEFAULT" ? "'.Default'" : "'.None'") + ";'Ses semasi: " + t + "'");
    };
    EXT("UIX.MOUSE_SPEED") {
        long long n;
        if (!ParseInt(a, 1, 20, n)) return BadR("hiz 1-20 (varsayilan 10)");
        return SystemParametersInfoW(SPI_SETMOUSESPEED, 0, (PVOID)(INT_PTR)n, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE) ? OkR("Fare hizi: " + std::to_string(n)) : FailR("ayarlanamadi");
    };
    EXT("UIX.KEY_REPEAT") {
        auto w = Words(a);
        long long sp, dl = 1;
        if (w.empty() || !ParseInt(w[0], 0, 31, sp) || (w.size() > 1 && !ParseInt(w[1], 0, 3, dl))) return BadR("bicim: hiz(0-31) [gecikme(0-3)]");
        SystemParametersInfoW(SPI_SETKEYBOARDSPEED, (UINT)sp, nullptr, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE);
        SystemParametersInfoW(SPI_SETKEYBOARDDELAY, (UINT)dl, nullptr, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE);
        return OkR("Tus tekrar hizi " + std::to_string(sp) + ", gecikme " + std::to_string(dl));
    };
    EXT("UIX.EXPLORER_HIDDEN") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON veya OFF");
        RegSetDw(HKEY_CURRENT_USER, kAdv, L"Hidden", on ? 1 : 2);
        BroadcastSetting(L"ShellState");
        SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, nullptr, nullptr);
        return OkR(on ? "Gizli dosyalar gorunuyor (korumali sistem dosyalari gizli kalir)." : "Gizli dosyalar gizlendi.");
    };
    EXT("UIX.EXPLORER_EXT") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON (uzantilari goster) veya OFF");
        RegSetDw(HKEY_CURRENT_USER, kAdv, L"HideFileExt", on ? 0 : 1);
        SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, nullptr, nullptr);
        return OkR(on ? "Dosya uzantilari gorunuyor." : "Dosya uzantilari gizli.");
    };
    EXT("UIX.START_LAYOUT") {
        long long n;
        std::string t = Upper(TrimS(a));
        if (t == "DEFAULT") n = 0; else if (t == "PINS") n = 1; else if (t == "RECOMMENDATIONS") n = 2;
        else return BadR("DEFAULT | PINS (daha cok sabit) | RECOMMENDATIONS (daha cok oneri)  - Windows 11");
        RegSetDw(HKEY_CURRENT_USER, kAdv, L"Start_Layout", (DWORD)n);
        return OkR("Baslat menusu duzeni: " + t);
    };
    EXT("UIX.TIMEZONE_SET") {
        std::string t = TrimS(a);
        if (t.empty() || t == "?" ) return OkR("Su anki saat dilimi: " + TrimS(RunCapture("tzutil /g", 10000)));
        if (t.size() > 60) return BadR("saat dilimi adi cok uzun");
        for (unsigned char c : t) if (!(isalnum(c) || c == ' ' || c == '(' || c == ')' || c == '.' || c == ',' || c == '-' || c == '+')) return BadR("gecersiz karakter. Ornek: Turkey Standard Time  (liste: tzutil /l)");
        return OkR(RunCapture("tzutil /s \"" + t + "\"", 20000) + "Saat dilimi: " + TrimS(RunCapture("tzutil /g", 10000)));
    };
    EXT("UIX.DATETIME_SET") {
        std::string t = TrimS(a);
        if (Upper(t) == "SYNC") return OkR(RunCapture("w32tm /resync", 30000));
        // "yyyy-MM-dd HH:mm": yalnizca simdiki saatten en fazla 60 dk fark
        int Y, Mo, D, H, Mi;
        if (sscanf(t.c_str(), "%d-%d-%d %d:%d", &Y, &Mo, &D, &H, &Mi) != 5 || Mo < 1 || Mo > 12 || D < 1 || D > 31 || H < 0 || H > 23 || Mi < 0 || Mi > 59) return BadR("SYNC   veya   yyyy-MM-dd HH:mm");
        SYSTEMTIME st{};
        GetLocalTime(&st);
        FILETIME fnow, fwant;
        SystemTimeToFileTime(&st, &fnow);
        SYSTEMTIME w2 = st;
        w2.wYear = (WORD)Y; w2.wMonth = (WORD)Mo; w2.wDay = (WORD)D; w2.wHour = (WORD)H; w2.wMinute = (WORD)Mi; w2.wSecond = 0; w2.wMilliseconds = 0;
        if (!SystemTimeToFileTime(&w2, &fwant)) return BadR("gecersiz tarih");
        long long dn = (((long long)fnow.dwHighDateTime << 32) | fnow.dwLowDateTime), dw = (((long long)fwant.dwHighDateTime << 32) | fwant.dwLowDateTime);
        long long diffMin = (dw - dn) / 600000000LL;
        if (diffMin > 60 || diffMin < -60) return DenyR("Saat en fazla +-60 dk degistirilebilir (kayit/sertifika guvenligi icin). Buyuk farklar icin SYNC kullanin.");
        if (!LocalConfirm("Yonetici bilgisayarin SAATINI degistirmek istiyor:\nYeni: " + t + " (" + std::to_string(diffMin) + " dk fark)")) return DenyR("Bilgisayarin basindaki kisi reddetti");
        return SetLocalTime(&w2) ? OkR("Saat ayarlandi: " + t) : FailR("saat ayarlanamadi (yonetici hakki gerekir)");
    };
    EXT("UIX.DEFAULT_APPS") {
        ShellExecuteW(nullptr, L"open", L"ms-settings:defaultapps", nullptr, nullptr, SW_SHOWNORMAL);
        return OkR("Varsayilan uygulamalar sayfasi sizin ekraninizda acildi (Windows, secimi yalnizca kullanicinin kendi tiklamasiyla yapmaya izin verir).");
    };
    EXT("UIX.POWER_BUTTON") {
        std::string t = Upper(TrimS(a));
        int n = t == "NOTHING" ? 0 : t == "SLEEP" ? 1 : t == "HIBERNATE" ? 2 : t == "SHUTDOWN" ? 3 : -1;
        if (n < 0) return BadR("NOTHING | SLEEP | HIBERNATE | SHUTDOWN");
        std::string r = RunCapture("powercfg /setacvalueindex SCHEME_CURRENT SUB_BUTTONS PBUTTONACTION " + std::to_string(n) + " & powercfg /setdcvalueindex SCHEME_CURRENT SUB_BUTTONS PBUTTONACTION " + std::to_string(n) + " & powercfg /setactive SCHEME_CURRENT", 20000);
        return OkR("Guc dugmesi: " + t + "\n" + r);
    };
    EXT("UIX.MULTITASK") {
        auto w = Words(a);
        if (w.size() < 2) return BadR("SNAP ON|OFF   veya   ALTTAB 0-3");
        std::string k = Upper(w[0]);
        if (k == "SNAP") {
            bool on;
            if (!ParseOnOff(w[1], on)) return BadR("ON veya OFF");
            RegSetDw(HKEY_CURRENT_USER, kAdv, L"SnapAssist", on ? 1 : 0);
            RegSetDw(HKEY_CURRENT_USER, kAdv, L"EnableSnapAssistFlyout", on ? 1 : 0);
            return OkR(on ? "Pencere yaslama onerileri acik." : "Pencere yaslama onerileri kapali.");
        }
        long long n;
        if (k == "ALTTAB" && ParseInt(w[1], 0, 3, n)) { RegSetDw(HKEY_CURRENT_USER, kAdv, L"MultiTaskingAltTabFilter", (DWORD)n); return OkR("Alt+Tab gosterimi: " + std::to_string(n)); }
        return BadR("SNAP ON|OFF   veya   ALTTAB 0-3");
    };
    EXT("UIX.CLIPBOARD_HIST_SET") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON veya OFF");
        RegSetDw(HKEY_CURRENT_USER, L"Software\\Microsoft\\Clipboard", L"EnableClipboardHistory", on ? 1 : 0);
        return OkR(on ? "Pano gecmisi acik (Win+V)." : "Pano gecmisi kapali.");
    };
}

// ============================================================ erisilebilirlik / dil
static AR ToggleProgram(const std::string& a, const wchar_t* exe, const char* image, const wchar_t* fallbackPage, const char* label) {
    bool on;
    if (!ParseOnOff(a, on)) return BadR("ON veya OFF");
    if (on) {
        HINSTANCE h = ShellExecuteW(nullptr, L"open", exe, nullptr, nullptr, SW_SHOWNORMAL);
        if ((INT_PTR)h <= 32 && fallbackPage) { ShellExecuteW(nullptr, L"open", fallbackPage, nullptr, nullptr, SW_SHOWNORMAL); return OkR(std::string(label) + ": dogrudan baslatilamadi, ayar sayfasi acildi."); }
        return (INT_PTR)h > 32 ? OkR(std::string(label) + " acildi.") : FailR("baslatilamadi");
    }
    RunCapture(std::string("taskkill /IM ") + image + " /F", 15000);
    return OkR(std::string(label) + " kapatildi.");
}
static bool LangTagOk(const std::string& t) {
    if (t.size() < 2 || t.size() > 20) return false;
    for (unsigned char c : t) if (!(isalnum(c) || c == '-')) return false;
    return isalpha((unsigned char)t[0]) != 0;
}
static void Reg_ACCLAN(ExtMap& m) {
    EXT("ACC.NARRATOR") { return ToggleProgram(a, L"narrator.exe", "narrator.exe", nullptr, "Ekran okuyucu"); };
    EXT("ACC.MAGNIFIER") { return ToggleProgram(a, L"magnify.exe", "magnify.exe", nullptr, "Buyutec"); };
    EXT("ACC.CAPTIONS") { return ToggleProgram(a, L"LiveCaptions.exe", "LiveCaptions.exe", L"ms-settings:easeofaccess-closedcaptioning", "Canli altyazi"); };
    EXT("ACC.VOICE_ACCESS") { return ToggleProgram(a, L"VoiceAccess.exe", "VoiceAccess.exe", L"ms-settings:easeofaccess-voiceaccess", "Sesle erisim"); };
    EXT("ACC.HIGH_CONTRAST") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON veya OFF");
        HIGHCONTRASTW hc{sizeof hc};
        hc.dwFlags = on ? HCF_HIGHCONTRASTON : 0;
        hc.lpszDefaultScheme = (LPWSTR)L"High Contrast Black";
        return SystemParametersInfoW(SPI_SETHIGHCONTRAST, sizeof hc, &hc, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE) ? OkR(on ? "Yuksek karsitlik acik." : "Yuksek karsitlik kapali.") : FailR("ayarlanamadi");
    };
    EXT("ACC.STICKY_KEYS") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON veya OFF");
        STICKYKEYS sk{sizeof sk};
        sk.dwFlags = SKF_AVAILABLE | (on ? SKF_STICKYKEYSON : 0);
        return SystemParametersInfoW(SPI_SETSTICKYKEYS, sizeof sk, &sk, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE) ? OkR(on ? "Yapiskan tuslar acik." : "Yapiskan tuslar kapali.") : FailR("ayarlanamadi");
    };
    EXT("ACC.FILTER_KEYS") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON veya OFF");
        FILTERKEYS fk{sizeof fk};
        fk.dwFlags = FKF_AVAILABLE | (on ? FKF_FILTERKEYSON : 0);
        fk.iWaitMSec = 1000; fk.iDelayMSec = 0; fk.iRepeatMSec = 0; fk.iBounceMSec = 0;
        return SystemParametersInfoW(SPI_SETFILTERKEYS, sizeof fk, &fk, SPIF_UPDATEINIFILE | SPIF_SENDCHANGE) ? OkR(on ? "Filtre tuslari acik." : "Filtre tuslari kapali.") : FailR("ayarlanamadi");
    };
    EXT("ACC.COLOR_FILTER") {
        std::string t = Upper(TrimS(a));
        const wchar_t* k = L"Software\\Microsoft\\ColorFiltering";
        if (t == "OFF") { RegSetDw(HKEY_CURRENT_USER, k, L"Active", 0); BroadcastSetting(L"ColorFiltering"); return OkR("Renk filtresi kapatildi."); }
        int n = t == "GRAYSCALE" ? 0 : t == "INVERT" ? 1 : t == "GRAYSCALE_INVERTED" ? 2 : t == "RED_GREEN_GREEN" ? 3 : t == "RED_GREEN_RED" ? 4 : t == "BLUE_YELLOW" ? 5 : -1;
        if (n < 0) return BadR("OFF | GRAYSCALE | INVERT | GRAYSCALE_INVERTED | RED_GREEN_GREEN | RED_GREEN_RED | BLUE_YELLOW");
        RegSetDw(HKEY_CURRENT_USER, k, L"FilterType", (DWORD)n);
        RegSetDw(HKEY_CURRENT_USER, k, L"Active", 1);
        BroadcastSetting(L"ColorFiltering");
        return OkR("Renk filtresi: " + t + "  (hemen gorunmezse Win+Ctrl+C ile ac/kapat)");
    };
    EXT("LAN.KEYBOARD_LAYOUT") {
        auto w = Words(a);
        if (w.empty() || Upper(w[0]) == "LIST") return PsResult("Get-WinUserLanguageList|ForEach-Object{$_.LanguageTag+'  klavyeler: '+($_.InputMethodTips -join ', ')}");
        if (w.size() < 2 || !LangTagOk(w[1])) return BadR("LIST | ADD tr-TR | REMOVE tr-TR");
        std::string op = Upper(w[0]);
        if (op == "ADD") return PsResult("$l=Get-WinUserLanguageList;if(-not($l|Where-Object{$_.LanguageTag -eq " + PsQ(w[1]) + "})){$l.Add((New-WinUserLanguageList " + PsQ(w[1]) + ")[0]);Set-WinUserLanguageList $l -Force -ErrorAction Stop;'Eklendi: " + w[1] + "'}else{'Zaten ekli'}");
        if (op == "REMOVE") return PsResult("$l=Get-WinUserLanguageList;if($l.Count -le 1){'Son dil kaldirilamaz'}else{$n=$l|Where-Object{$_.LanguageTag -ne " + PsQ(w[1]) + "};Set-WinUserLanguageList $n -Force -ErrorAction Stop;'Kaldirildi: " + w[1] + "'}");
        return BadR("LIST | ADD | REMOVE");
    };
    EXT("LAN.DISPLAY_LANG") {
        std::string t = TrimS(a);
        if (!LangTagOk(t)) return BadR("dil etiketi (ornek tr-TR, en-US)");
        return PsResult("Set-WinUILanguageOverride -Language " + PsQ(t) + " -ErrorAction Stop;'Goruntu dili ayarlandi: " + t + " (oturumu kapatip acinca gecerli olur; dil paketi yukluyse)'");
    };
    EXT("LAN.REGION") {
        std::string t = TrimS(a);
        long long geo;
        if (ParseInt(t, 1, 100000, geo)) return PsResult("Set-WinHomeLocation -GeoId " + std::to_string(geo) + " -ErrorAction Stop;'Bolge ayarlandi (GeoId " + std::to_string(geo) + ")'");
        if (!LangTagOk(t)) return BadR("kultur etiketi (tr-TR) veya GeoId sayisi (Turkiye = 235)");
        return PsResult("Set-Culture " + PsQ(t) + " -ErrorAction Stop;'Bolgesel bicim ayarlandi: " + t + "'");
    };
    EXT("LAN.DATE_FORMAT") {
        auto w = Words(a);
        if (w.size() < 2) return BadR("SHORT dd.MM.yyyy | LONG dddd d MMMM yyyy | TIME HH:mm");
        std::string fmt;
        for (size_t i = 1; i < w.size(); ++i) fmt += (i > 1 ? " " : "") + w[i];
        if (fmt.size() > 40) return BadR("bicim cok uzun");
        for (unsigned char c : fmt) if (!(strchr("dMyHhmstT.-/: ,", c))) return BadR("izinli karakterler: d M y H h m s t T . - / : bosluk virgul");
        std::string k = Upper(w[0]);
        const wchar_t* val = k == "SHORT" ? L"sShortDate" : k == "LONG" ? L"sLongDate" : k == "TIME" ? L"sTimeFormat" : nullptr;
        if (!val) return BadR("SHORT | LONG | TIME");
        RegSetSz(HKEY_CURRENT_USER, L"Control Panel\\International", val, W(fmt));
        BroadcastSetting(L"intl");
        return OkR(k + " bicimi: " + fmt);
    };
    EXT("LAN.SPEECH") {
        ShellExecuteW(nullptr, L"open", L"ms-settings:speech", nullptr, nullptr, SW_SHOWNORMAL);
        return PsResult("'Konusma ayarlari sizin ekraninizda acildi.';'Yuklu konusma dilleri:';Get-WinUserLanguageList|ForEach-Object{'  '+$_.LanguageTag}");
    };
}
