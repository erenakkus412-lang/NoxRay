// NEXORA Host - genisletilmis eylemler, PARCA D: sohbet, cihaz, yazici, disk, tarayici, sanallastirma, oturum, God Mode komutlari + tablo.
// (handlers.cpp icine #include edilir)

// ============================================================ sohbet / etkilesim
static std::vector<uint8_t> g_voiceNote;  // PlaySound(SND_MEMORY) icin veri omru
static std::mutex g_imgMu;
static HBITMAP g_imgBmp = nullptr;
static LRESULT CALLBACK ImgProc(HWND h, UINT msg, WPARAM w, LPARAM l) {
    switch (msg) {
        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC dc = BeginPaint(h, &ps);
            RECT rc;
            GetClientRect(h, &rc);
            HBRUSH bk = CreateSolidBrush(RGB(16, 20, 30));
            FillRect(dc, &rc, bk);
            DeleteObject(bk);
            std::lock_guard<std::mutex> lk(g_imgMu);
            if (g_imgBmp) {
                BITMAP bm;
                GetObject(g_imgBmp, sizeof bm, &bm);
                HDC mem = CreateCompatibleDC(dc);
                HGDIOBJ old = SelectObject(mem, g_imgBmp);
                double sc = min((double)rc.right / bm.bmWidth, (double)rc.bottom / bm.bmHeight);
                int dw = (int)(bm.bmWidth * sc), dh = (int)(bm.bmHeight * sc);
                SetStretchBltMode(dc, HALFTONE);
                StretchBlt(dc, (rc.right - dw) / 2, (rc.bottom - dh) / 2, dw, dh, mem, 0, 0, bm.bmWidth, bm.bmHeight, SRCCOPY);
                SelectObject(mem, old);
                DeleteDC(mem);
            }
            EndPaint(h, &ps);
            return 0;
        }
        case WM_ERASEBKGND: return 1;
        case WM_CLOSE: DestroyWindow(h); return 0;
        case WM_DESTROY: PostQuitMessage(0); return 0;
    }
    return DefWindowProcW(h, msg, w, l);
}
static void ImgThread(std::wstring title) {
    static std::once_flag once;
    std::call_once(once, [] {
        WNDCLASSEXW wc{sizeof wc};
        wc.lpfnWndProc = ImgProc;
        wc.hInstance = GetModuleHandleW(nullptr);
        wc.lpszClassName = L"NexoraImageView";
        wc.hCursor = LoadCursorW(nullptr, IDC_ARROW);
        RegisterClassExW(&wc);
    });
    int sw = GetSystemMetrics(SM_CXSCREEN), sh = GetSystemMetrics(SM_CYSCREEN);
    HWND w = CreateWindowExW(WS_EX_TOPMOST, L"NexoraImageView", title.c_str(), WS_OVERLAPPEDWINDOW | WS_VISIBLE, sw / 10, sh / 10, sw * 8 / 10, sh * 8 / 10, nullptr, nullptr, GetModuleHandleW(nullptr), nullptr);
    (void)w;
    MSG msg;
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) { TranslateMessage(&msg); DispatchMessageW(&msg); }
    std::lock_guard<std::mutex> lk(g_imgMu);
    if (g_imgBmp) { DeleteObject(g_imgBmp); g_imgBmp = nullptr; }
}
static std::wstring NotesPath() { return OutDir(CSIDL_PERSONAL, L"NEXORA_Notlar") + L"\\ortak_notlar.txt"; }

static void Reg_CHT(ExtMap& m) {
    EXT("CHT.FILE_SHARE") {
        auto v = Lines(a);
        std::string name = TrimS(LnAt(v, 0));
        if (!SafeFree(name, 100) || name.find(':') != std::string::npos || name[0] == '.' || name.find('.') == std::string::npos) return BadR("1. satir: dosya adi (uzantili, yol karakteri olmadan); 2. satir: base64 icerik");
        if (IsExecExt(W(name))) return DenyR("Calistirilabilir/betik dosyalari bu yolla gonderilemez (belge, resim, arsiv vb. gonderilebilir).");
        std::vector<uint8_t> raw;
        std::string b64;
        for (size_t i = 1; i < v.size(); ++i) b64 += v[i];
        if (!B64Dec(b64, raw) || raw.empty() || raw.size() > 2 * 1024 * 1024) return BadR("icerik: base64, en fazla 2 MB");
        std::wstring dir = OutDir(CSIDL_PROFILE, L"Downloads");
        dir = dir + L"\\NEXORA_Gelen";
        CreateDirectoryW(dir.c_str(), nullptr);
        std::wstring path = dir + L"\\" + W(name);
        if (!WriteAll(path, raw.data(), raw.size())) {
            size_t d = name.rfind('.');
            path = dir + L"\\" + W(name.substr(0, d) + "_" + NowStamp() + name.substr(d));
            if (!WriteAll(path, raw.data(), raw.size())) return FailR("dosya kaydedilemedi");
        }
        if (c.toast) c.toast("Dosya alindi: " + name);
        return OkR("Dosya sizin bilgisayarinizda kaydedildi (calistirilmaz): " + U8(path) + "  (" + std::to_string(raw.size()) + " bayt)");
    };
    EXT("CHT.ATTENTION") {
        std::string t = TrimS(a).substr(0, 100);
        for (int i = 0; i < 3; ++i) { MessageBeep(MB_ICONEXCLAMATION); Sleep(180); }
        HWND fg = GetForegroundWindow();
        if (fg) { FLASHWINFO fi{sizeof fi, fg, FLASHW_ALL | FLASHW_TIMERNOFG, 5, 0}; FlashWindowEx(&fi); }
        if (c.toast) c.toast(t.empty() ? "Yonetici dikkatinizi cekmek istiyor" : "Dikkat: " + t);
        return OkR("Dikkat cekme gonderildi (ses + tepsi/pencere yanip sonmesi + bildirim).");
    };
    EXT("CHT.WHITEBOARD") {
        std::vector<Shape> shapes;
        bool clr;
        std::string err;
        if (!ParseShapes(a, shapes, clr, err)) return BadR(err + "   (L x1 y1 x2 y2 [RENK] | R ... | C x y r | T x y metin | CLEAR; koordinat yuzde 0-100)");
        if (!g_wbWnd.load()) {
            std::thread(WbThread).detach();
            for (int i = 0; i < 50 && !g_wbWnd.load(); ++i) Sleep(20);
        }
        {
            std::lock_guard<std::mutex> lk(g_wbMu);
            if (clr) g_wbShapes.clear();
            for (auto& s : shapes) if (g_wbShapes.size() < 4000) g_wbShapes.push_back(s);
        }
        HWND w = g_wbWnd.load();
        if (w) PostMessageW(w, WM_APP + 1, 0, 0);
        return OkR("Beyaz tahta guncellendi (sizin ekraninizda acik; siz de fareyle cizebilir, X ile kapatabilirsiniz).");
    };
    EXT("CHT.EMOJI") {
        std::string e = TrimS(a);
        if (e.empty() || e.size() > 24 || HasCtl(e)) return BadR("kisa bir emoji/metin (en fazla 24 bayt)");
        if (c.toast) c.toast("Yonetici: " + e);
        MessageBeep(MB_OK);
        return OkR("Tepki gonderildi: " + e);
    };
    EXT("CHT.NOTES") {
        auto v = Lines(a);
        std::string op = Upper(TrimS(LnAt(v, 0)));
        std::wstring p = NotesPath();
        if (op == "READ") {
            std::ifstream f(p, std::ios::binary);
            if (!f) return OkR("(Not defteri bos)");
            std::string s((std::istreambuf_iterator<char>(f)), std::istreambuf_iterator<char>());
            return OkR(s.substr(0, 64 * 1024));
        }
        if (op == "OPEN") { ShellExecuteW(nullptr, L"open", L"notepad.exe", (L"\"" + p + L"\"").c_str(), nullptr, SW_SHOWNORMAL); return OkR("Ortak not defteri sizin ekraninizda acildi."); }
        if (op == "APPEND") {
            std::string txt;
            for (size_t i = 1; i < v.size(); ++i) txt += v[i] + "\r\n";
            if (txt.empty() || txt.size() > 8000) return BadR("2. satirdan itibaren not metni (en fazla 8000 karakter)");
            std::ofstream f(p, std::ios::binary | std::ios::app);
            if (!f) return FailR("not yazilamadi");
            std::string line = "[" + NowStamp() + "] Yonetici:\r\n" + txt + "\r\n";
            f.write(line.data(), (std::streamsize)line.size());
            if (c.toast) c.toast("Ortak nota yeni satir eklendi");
            return OkR("Nota eklendi: " + U8(p));
        }
        return BadR("READ | OPEN | APPEND (sonraki satirlar metin)");
    };
    EXT("CHT.REMOTE_PRINT") {
        std::string t = a;
        if (TrimS(t).empty() || t.size() > 5000) return BadR("yazdirilacak metin (en fazla 5000 karakter)");
        if (!LocalConfirm("Yonetici yaziciniza " + std::to_string(t.size()) + " karakterlik bir metin YAZDIRMAK istiyor.\nIlk satirlar:\n" + t.substr(0, 150))) return DenyR("Bilgisayarin basindaki kisi reddetti");
        wchar_t tmp[MAX_PATH];
        GetTempPathW(MAX_PATH, tmp);
        std::wstring p = std::wstring(tmp) + L"nexora_yazdir_" + W(NowStamp()) + L".txt";
        if (!WriteAll(p, t.data(), t.size())) return FailR("gecici dosya yazilamadi");
        std::string o = RunCapture("notepad /p \"" + U8(p) + "\"", 60000);
        DeleteFileW(p.c_str());
        return OkR("Yazdirma isi varsayilan yaziciya gonderildi." + (o.empty() ? std::string() : "\n" + o));
    };
    EXT("CHT.HELP_PANEL") {
        std::string log = c.auditText ? c.auditText() : "";
        auto ls = Lines(log);
        std::string tail;
        size_t from = ls.size() > 16 ? ls.size() - 16 : 0;
        for (size_t i = from; i < ls.size(); ++i) if (!TrimS(ls[i]).empty()) tail += ls[i] + "\n";
        std::string msg = "NEXORA - Yonetici size yardim ediyor.\n\nSon islemler:\n" + (tail.empty() ? std::string("(henuz yok)\n") : tail) +
                          "\nBaglantiyi HEMEN kesmek icin: PANIK dugmesi veya Ctrl+Alt+Shift+F12.\nGod Mode aciksa fiziksel klavyede 1-2-3 tusuna basin.";
        std::thread([msg] { MessageBoxW(nullptr, W(msg).c_str(), L"NEXORA - Yardim ve durum paneli", MB_OK | MB_ICONINFORMATION | MB_TOPMOST | MB_SETFOREGROUND); }).detach();
        return OkR("Yardim paneli sizin ekraninizda gosterildi.");
    };
    EXT("CHT.SCREEN_BACK") {
        std::vector<uint8_t> raw;
        if (!B64Dec(TrimS(a), raw) || raw.size() < 32 || raw.size() > 3 * 1024 * 1024) return BadR("arguman: base64 JPEG/PNG (en fazla 3 MB)");
        HGLOBAL hg = GlobalAlloc(GMEM_MOVEABLE, raw.size());
        memcpy(GlobalLock(hg), raw.data(), raw.size());
        GlobalUnlock(hg);
        IStream* st = nullptr;
        if (CreateStreamOnHGlobal(hg, TRUE, &st) != S_OK) { GlobalFree(hg); return FailR("bellek"); }
        HBITMAP hb = nullptr;
        {
            Gdiplus::Bitmap bm(st);
            if (bm.GetLastStatus() == Gdiplus::Ok) bm.GetHBITMAP(Gdiplus::Color(16, 20, 30), &hb);
        }
        st->Release();
        if (!hb) return BadR("resim cozulemedi");
        {
            std::lock_guard<std::mutex> lk(g_imgMu);
            if (g_imgBmp) DeleteObject(g_imgBmp);
            g_imgBmp = hb;
        }
        std::thread(ImgThread, std::wstring(L"NEXORA - Yoneticinin ekrani (kapatmak icin X)")).detach();
        return OkR("Yoneticinin ekran goruntusu sizin ekraninizda acildi.");
    };
    EXT("CHT.VOICE_NOTE") {
        std::vector<uint8_t> raw;
        if (!B64Dec(TrimS(a), raw) || raw.size() < 64 || raw.size() > 2 * 1024 * 1024 || memcmp(raw.data(), "RIFF", 4) || memcmp(raw.data() + 8, "WAVE", 4)) return BadR("arguman: base64 WAV dosyasi (en fazla 2 MB)");
        g_voiceNote = raw;
        if (c.toast) c.toast("Yoneticiden sesli not caliniyor");
        PlaySoundW((LPCWSTR)g_voiceNote.data(), nullptr, SND_MEMORY | SND_ASYNC);
        return OkR("Sesli not hoparloru'nuzdan caliniyor (" + std::to_string(raw.size()) + " bayt).");
    };
}

// ============================================================ cihazlar / yazici / disk
static bool DriveLetterArg(const std::string& s, char& dl) {
    std::string t = TrimS(s);
    if (t.size() == 2 && t[1] == ':') t.pop_back();
    if (t.size() != 1 || !isalpha((unsigned char)t[0])) return false;
    dl = (char)toupper((unsigned char)t[0]);
    return true;
}
static UINT DriveTypeOf(char dl) { wchar_t r[4] = {(wchar_t)dl, L':', L'\\', 0}; return GetDriveTypeW(r); }
static const char* kPnpAllowed = "@('Bluetooth','Camera','Image','MEDIA','AudioEndpoint','PrintQueue','WPD','Biometric','Modem','SmartCardReader','Sensor')";

static void Reg_DEV(ExtMap& m) {
    EXT("DEV.BLUETOOTH_TOGGLE") {
        bool on;
        if (!ParseOnOff(a, on)) return BadR("ON veya OFF");
        std::string s = R"PS(
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Devices.Radios.Radio,Windows.System.Devices,ContentType=WindowsRuntime]
$null=[Windows.Devices.Radios.RadioAccessStatus,Windows.System.Devices,ContentType=WindowsRuntime]
$ast=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
function Aw($op,$t){$x=$ast.MakeGenericMethod($t).Invoke($null,@($op));$x.Wait(-1)|Out-Null;$x.Result}
$null=Aw ([Windows.Devices.Radios.Radio]::RequestAccessAsync()) ([Windows.Devices.Radios.RadioAccessStatus])
$rs=Aw ([Windows.Devices.Radios.Radio]::GetRadiosAsync()) ([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]])
$bt=$rs|Where-Object{$_.Kind -eq 'Bluetooth'}
if(-not $bt){'Bu bilgisayarda Bluetooth radyosu yok.';exit}
$r=Aw ($bt.SetStateAsync(')PS" + std::string(on ? "On" : "Off") + R"PS(')) ([Windows.Devices.Radios.RadioAccessStatus])
'Bluetooth )PS" + std::string(on ? "acildi" : "kapatildi") + R"PS(: '+$r
)PS";
        return PsResult(s, 40000);
    };
    EXT("DEV.USB_EJECT") {
        char dl;
        if (!DriveLetterArg(a, dl)) return BadR("surucu harfi (ornek E)");
        if (DriveTypeOf(dl) != DRIVE_REMOVABLE) return DenyR("Bu surucu cikarilabilir (USB) degil");
        std::string d = std::string(1, dl) + ":";
        return PsResult("(New-Object -ComObject Shell.Application).Namespace(17).ParseName('" + d + "').InvokeVerb('Eject');Start-Sleep 2;if(Test-Path '" + d + "\\'){'Cikarilamadi (dosya kullaniliyor olabilir)'}else{'Guvenle cikarildi: " + d + "'}", 40000);
    };
    auto devOp = [](const std::string& a, bool disable) -> AR {
        auto v = Lines(a);
        std::string id = TrimS(LnAt(v, 0));
        if (Upper(id) == "LIST" || id.empty()) return PsResult(std::string("Get-PnpDevice -PresentOnly|Where-Object{$_.Class -in ") + kPnpAllowed + "}|ForEach-Object{$_.Class+'  ['+$_.Status+']  '+$_.FriendlyName+'  '+$_.InstanceId}");
        if (HasCtl(id) || id.size() > 200) return BadR("aygit InstanceId (LIST ile gorulur)");
        return PsResult("$d=Get-PnpDevice -InstanceId " + PsQ(id) + " -ErrorAction SilentlyContinue;if(-not $d){'Aygit bulunamadi'}elseif($d.Class -notin " + kPnpAllowed + "){'Bu aygit sinifi korunuyor ('+$d.Class+'): klavye, fare, ekran, disk, ag, sistem aygitlari degistirilemez.'}else{" +
                        (disable ? "Disable-PnpDevice -InstanceId " : "Enable-PnpDevice -InstanceId ") + PsQ(id) + " -Confirm:$false -ErrorAction Stop;'Tamam: '+$d.FriendlyName}", 60000);
    };
    m["DEV.DISABLE"] = [devOp](const std::string& a, const ActionCtx&) -> AR {
        auto v = Lines(a);
        if (Upper(TrimS(LnAt(v, 0))) != "LIST" && !TrimS(LnAt(v, 0)).empty() && !LocalConfirm("Yonetici bir aygiti DEVRE DISI birakmak istiyor:\n" + TrimS(LnAt(v, 0)))) return DenyR("Bilgisayarin basindaki kisi reddetti");
        return devOp(a, true);
    };
    m["DEV.ENABLE"] = [devOp](const std::string& a, const ActionCtx&) -> AR { return devOp(a, false); };
    EXT("DEV.DRIVER_UPDATE") {
        std::string t = Upper(TrimS(a));
        if (t == "SCAN" || t.empty()) return OkR(RunCapture("pnputil /scan-devices", 60000));
        if (t == "CHECK") return PsResult(WuScript("IsInstalled=0 and Type='Driver' and IsHidden=0", false), 300000);
        if (t == "INSTALL") {
            auto toast = c.toast;
            if (toast) toast("SURUCU GUNCELLEMELERI KURULUYOR (arka planda)");
            std::thread([toast] { RunPS(WuScript("IsInstalled=0 and Type='Driver' and IsHidden=0", true), 3600000); if (toast) toast("Surucu guncelleme islemi bitti"); }).detach();
            return OkR("Surucu guncellemeleri ARKA PLANDA kuruluyor (Windows Update surucu kaynagi).");
        }
        return BadR("SCAN | CHECK | INSTALL");
    };
    EXT("DEV.MONITOR_SLEEP") {
        DWORD_PTR res = 0;
        SendMessageTimeoutW(HWND_BROADCAST, WM_SYSCOMMAND, SC_MONITORPOWER, 2, SMTO_ABORTIFHUNG, 1000, &res);
        return OkR("Monitor uyutuldu (fareyi oynatinca veya bir tusa basinca uyanir).");
    };
    EXT("DEV.MONITORS_DETECT") {
        RunCapture("pnputil /scan-devices", 60000);
        return OkR("Aygit taramasi yapildi.\n" + MonitorListString());
    };
    EXT("DEV.THUNDERBOLT") { return PsResult("$d=Get-PnpDevice -PresentOnly|Where-Object{$_.FriendlyName -match 'Thunderbolt|USB4'};if($d){$d|ForEach-Object{$_.FriendlyName+'  ['+$_.Status+']'}}else{'Thunderbolt/USB4 aygiti bulunamadi.'}"); };
    EXT("DEV.BATTERY_DEVICES") {
        return PsResult("$o=@();Get-PnpDevice -Class Bluetooth -PresentOnly -ErrorAction SilentlyContinue|ForEach-Object{$p=Get-PnpDeviceProperty -InstanceId $_.InstanceId -KeyName '{104EA319-6EE2-4701-BD47-8DDBF425BBE5} 2' -ErrorAction SilentlyContinue;if($p -and $p.Data){$o+=($_.FriendlyName+': %'+$p.Data)}};if($o.Count){$o}else{'Pil bilgisi veren aksesuar bulunamadi.'}");
    };
    EXT("DEV.SMARTCARD") { return PsResult("$d=Get-PnpDevice -Class SmartCardReader -PresentOnly -ErrorAction SilentlyContinue;if($d){$d|ForEach-Object{$_.FriendlyName+'  ['+$_.Status+']'}}else{'Akilli kart okuyucu yok.'}"); };
}

static void Reg_PRN(ExtMap& m) {
    EXT("PRN.QUEUE_CLEAR") {
        std::string n = TrimS(a);
        if (n.empty() || Upper(n) == "ALL") return PsResult("$c=0;Get-Printer|ForEach-Object{Get-PrintJob -PrinterName $_.Name -ErrorAction SilentlyContinue|ForEach-Object{$_|Remove-PrintJob -ErrorAction SilentlyContinue;$c++}};'Temizlenen is: '+$c");
        if (!SafeFree(n, 80)) return BadR("yazici adi veya ALL");
        return PsResult("$c=0;Get-PrintJob -PrinterName " + PsQ(n) + " -ErrorAction SilentlyContinue|ForEach-Object{$_|Remove-PrintJob;$c++};'Temizlenen is: '+$c");
    };
    EXT("PRN.TEST_PAGE") {
        std::string n = TrimS(a);
        if (n.empty()) return PsResult("Get-Printer|ForEach-Object{$_.Name+'  ['+$_.PrinterStatus+']'}");
        if (!SafeFree(n, 80)) return BadR("yazici adi (bos birakirsaniz liste gelir)");
        return PsResult("$p=Get-CimInstance Win32_Printer|Where-Object{$_.Name -eq " + PsQ(n) + "};if(-not $p){'Yazici bulunamadi'}else{$null=$p|Invoke-CimMethod -MethodName PrintTestPage;'Test sayfasi yaziciya gonderildi: '+$p.Name}");
    };
    EXT("PRN.ADD_NETWORK") {
        std::string u = TrimS(a);
        bool ok = u.size() > 5 && u.size() < 120 && u.rfind("\\\\", 0) == 0 && u.find('\\', 2) != std::string::npos;
        for (unsigned char ch : u) if (ch < 32 || strchr("\"&|<>^%`;'", ch)) ok = false;
        if (!ok) return BadR("ag yazicisi yolu: \\\\sunucu\\yazici");
        if (!LocalConfirm("Yonetici bir AG YAZICISI eklemek istiyor:\n" + u)) return DenyR("Bilgisayarin basindaki kisi reddetti");
        return PsResult("Add-Printer -ConnectionName " + PsQ(u) + " -ErrorAction Stop;'Yazici eklendi: '+" + PsQ(u), 120000);
    };
}

static void Reg_DSK(ExtMap& m) {
    EXT("DSK.STORAGE_SENSE") {
        return PsResult("$k='HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\StorageSense\\Parameters\\StoragePolicy';if(Test-Path $k){$p=Get-ItemProperty $k;'Depolama Algilayicisi: '+$(if($p.'01' -eq 1){'ACIK'}else{'KAPALI'})}else{'Depolama Algilayicisi ayari yok (varsayilan)'};"
                        "Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3'|ForEach-Object{'Disk '+$_.DeviceID+' bos: '+[math]::Round($_.FreeSpace/1GB,1)+' GB / '+[math]::Round($_.Size/1GB,1)+' GB'}");
    };
    EXT("DSK.CLEANUP_TEMP") {
        return PsResult("$t=$env:TEMP;$lim=(Get-Date).AddDays(-1);$f=Get-ChildItem -LiteralPath $t -Recurse -Force -File -ErrorAction SilentlyContinue|Where-Object{$_.LastWriteTime -lt $lim};$sz=($f|Measure-Object Length -Sum).Sum;"
                        "$n=0;foreach($x in $f){try{Remove-Item -LiteralPath $x.FullName -Force -ErrorAction Stop;$n++}catch{}};'Silinen gecici dosya: '+$n+'  (yaklasik '+[math]::Round($sz/1MB,1)+' MB). Yalnizca kullanicinin Temp klasoru, 1 gunden eski dosyalar.'", 180000);
    };
    EXT("DSK.OPTIMIZE") {
        auto w = Words(a);
        char dl;
        if (w.empty() || !DriveLetterArg(w[0], dl) || DriveTypeOf(dl) != DRIVE_FIXED) return BadR("bicim: C [ANALYZE|OPTIMIZE]   (yalnizca sabit diskler)");
        std::string mode = w.size() > 1 ? Upper(w[1]) : "ANALYZE";
        if (mode != "ANALYZE" && mode != "OPTIMIZE") return BadR("ANALYZE veya OPTIMIZE");
        return PsResult("Optimize-Volume -DriveLetter " + std::string(1, dl) + (mode == "ANALYZE" ? " -Analyze" : "") + " -Verbose 4>&1|Out-String", 1200000);
    };
    EXT("DSK.MOUNT_ISO") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        if (Upper(f.rel.size() > 4 ? f.rel.substr(f.rel.size() - 4) : "") != ".ISO") return BadR("2. satir: .iso dosyasi");
        return PsResult("$i=Mount-DiskImage -ImagePath " + PsQ(U8(f.path)) + " -PassThru -ErrorAction Stop;$v=$i|Get-Volume;'Baglandi: '+$v.DriveLetter+':  '+$v.FileSystemLabel");
    };
    EXT("DSK.UNMOUNT") {
        FileArg f; std::string err;
        if (!ParseFileArg(a, f, err)) return BadR(err);
        return PsResult("Dismount-DiskImage -ImagePath " + PsQ(U8(f.path)) + " -ErrorAction Stop|Out-Null;'Imaj ayrildi'");
    };
    EXT("DSK.LABEL") {
        auto w = Words(a);
        char dl;
        if (w.size() < 2 || !DriveLetterArg(w[0], dl)) return BadR("bicim: E YENI_AD");
        std::string lbl;
        for (size_t i = 1; i < w.size(); ++i) lbl += (i > 1 ? " " : "") + w[i];
        if (!SafeFree(lbl, 32)) return BadR("ad en fazla 32 karakter");
        return PsResult("Set-Volume -DriveLetter " + std::string(1, dl) + " -NewFileSystemLabel " + PsQ(lbl) + " -ErrorAction Stop;'Surucu adi degisti: '+" + PsQ(lbl));
    };
    EXT("DSK.FORMAT") {
        auto v = Lines(a);
        char dl;
        if (!DriveLetterArg(LnAt(v, 0), dl)) return BadR("1. satir: surucu harfi");
        std::string fs = Upper(TrimS(LnAt(v, 1))), label = TrimS(LnAt(v, 2));
        bool confirm = false;
        for (auto& l : v) if (TrimS(l) == "CONFIRM") confirm = true;
        if (fs != "FAT32" && fs != "EXFAT" && fs != "NTFS") return BadR("2. satir: FAT32 | EXFAT | NTFS");
        if (label == "CONFIRM") label = "";
        if (!label.empty() && !SafeFree(label, 32)) return BadR("3. satir: etiket");
        if (!confirm) return BadR("son satira CONFIRM yazin");
        if (DriveTypeOf(dl) != DRIVE_REMOVABLE) return DenyR("Guvenlik: yalnizca CIKARILABILIR (USB) suruculer bicimlendirilebilir; sabit diskler asla.");
        wchar_t root[4] = {(wchar_t)dl, L':', L'\\', 0};
        ULARGE_INTEGER fre{}, tot{}, tf{};
        GetDiskFreeSpaceExW(root, &fre, &tot, &tf);
        if (!LocalConfirm(std::string("Yonetici ") + dl + ": surucusunu BICIMLENDIRMEK istiyor (" + fs + ").\nToplam boyut: " + std::to_string(tot.QuadPart / (1024 * 1024)) + " MB\nTUM VERILER SILINIR ve geri getirilemez!")) return DenyR("Bilgisayarin basindaki kisi reddetti");
        return PsResult("Format-Volume -DriveLetter " + std::string(1, dl) + " -FileSystem " + (fs == "EXFAT" ? "exFAT" : fs) + (label.empty() ? "" : " -NewFileSystemLabel " + PsQ(label)) + " -Confirm:$false -Force -ErrorAction Stop|Out-Null;'Bicimlendirildi'", 600000);
    };
    EXT("DSK.PARTITION_EDIT") {
        auto w = Words(a);
        if (w.empty() || Upper(w[0]) == "LIST") return PsResult("Get-Disk|ForEach-Object{'Disk '+$_.Number+'  '+$_.FriendlyName+'  '+[math]::Round($_.Size/1GB,1)+' GB  bus='+$_.BusType+'  sistem='+$_.IsSystem+'  boot='+$_.IsBoot;Get-Partition -DiskNumber $_.Number -ErrorAction SilentlyContinue|ForEach-Object{'    bolum '+$_.PartitionNumber+'  '+$_.DriveLetter+'  '+[math]::Round($_.Size/1GB,2)+' GB'}}");
        std::string op = Upper(w[0]);
        long long dn, pn = 0;
        if (w.size() < 2 || !ParseInt(w[1], 0, 64, dn)) return BadR("LIST | CREATE disk_no | REMOVE disk_no bolum_no CONFIRM");
        std::string guard = "$d=Get-Disk -Number " + std::to_string(dn) + " -ErrorAction Stop;if($d.BusType -ne 'USB' -or $d.IsSystem -or $d.IsBoot){'Guvenlik: yalnizca sistem/boot olmayan USB diskler duzenlenebilir.';exit};";
        if (op == "CREATE") {
            if (!LocalConfirm("Yonetici Disk " + std::to_string(dn) + " uzerinde YENI BOLUM olusturmak istiyor (bos alanin tamami).")) return DenyR("Bilgisayarin basindaki kisi reddetti");
            return PsResult(guard + "New-Partition -DiskNumber " + std::to_string(dn) + " -UseMaximumSize -AssignDriveLetter -ErrorAction Stop|Out-Null;'Bolum olusturuldu (bicimlendirme icin DSK.FORMAT kullanin)'");
        }
        if (op == "REMOVE") {
            bool confirm = false;
            for (auto& x : w) if (x == "CONFIRM") confirm = true;
            if (w.size() < 3 || !ParseInt(w[2], 1, 128, pn) || !confirm) return BadR("REMOVE disk_no bolum_no CONFIRM");
            if (!LocalConfirm("Yonetici Disk " + std::to_string(dn) + ", Bolum " + std::to_string(pn) + " bolumunu SILMEK istiyor.\nBolumdeki TUM VERILER YOK OLUR!")) return DenyR("Bilgisayarin basindaki kisi reddetti");
            return PsResult(guard + "Remove-Partition -DiskNumber " + std::to_string(dn) + " -PartitionNumber " + std::to_string(pn) + " -Confirm:$false -ErrorAction Stop;'Bolum silindi'");
        }
        return BadR("LIST | CREATE | REMOVE");
    };
}

static void Reg_MISC(ExtMap& m) {
    EXT("BRW.CLEAR_CACHE") {
        std::string b = Upper(TrimS(a));
        std::string s;
        if (b == "CHROME") s = "$d=Join-Path $env:LOCALAPPDATA 'Google\\Chrome\\User Data\\Default';$t=@('Cache','Code Cache','GPUCache')";
        else if (b == "EDGE") s = "$d=Join-Path $env:LOCALAPPDATA 'Microsoft\\Edge\\User Data\\Default';$t=@('Cache','Code Cache','GPUCache')";
        else if (b == "FIREFOX") s = "$d=Join-Path $env:LOCALAPPDATA 'Mozilla\\Firefox\\Profiles';$t=@('*\\cache2')";
        else return BadR("CHROME | EDGE | FIREFOX  (yalnizca onbellek temizlenir; cerez, parola, gecmis DOKUNULMAZ)");
        return PsResult(s + ";$n=0;foreach($x in $t){Get-ChildItem -Path (Join-Path $d $x) -Force -ErrorAction SilentlyContinue|ForEach-Object{try{Remove-Item -LiteralPath $_.FullName -Recurse -Force -ErrorAction Stop;$n++}catch{}}};'Temizlenen onbellek ogesi: '+$n+'  (tarayici aciksa bazi dosyalar kilitli kalabilir)'", 120000);
    };
    EXT("VRT.WSL_RUN") {
        std::string t = a;
        if (Upper(TrimS(t)) == "LIST" || TrimS(t).empty()) {
            std::string o = RunCapture("wsl.exe -l -v", 30000);
            o.erase(std::remove(o.begin(), o.end(), '\0'), o.end());
            return OkR(o);
        }
        if (t.size() > 1500) return BadR("komut en fazla 1500 karakter");
        if (!LocalConfirm("Yonetici WSL (Linux) icinde su komutu CALISTIRMAK istiyor:\n\n" + t.substr(0, 300))) return DenyR("Bilgisayarin basindaki kisi reddetti");
        std::string b64 = B64Enc((const uint8_t*)t.data(), t.size());
        std::string o = RunCapture("wsl.exe -e sh -c \"echo " + b64 + " | base64 -d | sh\"", 120000);
        o.erase(std::remove(o.begin(), o.end(), '\0'), o.end());
        return OkR(o);
    };
    EXT("VRT.VM_START") {
        auto w = Words(a);
        if (w.empty() || Upper(w[0]) == "LIST") return PsResult("if(Get-Command Get-VM -ErrorAction SilentlyContinue){'Hyper-V:';Get-VM|ForEach-Object{'  '+$_.Name+'  ['+$_.State+']'}}else{'Hyper-V yok.'};$vb=Join-Path $env:ProgramFiles 'Oracle\\VirtualBox\\VBoxManage.exe';if(Test-Path $vb){'VirtualBox:';& $vb list vms}else{'VirtualBox yok.'}", 40000);
        std::string op = Upper(w[0]);
        std::string name;
        for (size_t i = 1; i < w.size(); ++i) name += (i > 1 ? " " : "") + w[i];
        if ((op != "START" && op != "STOP") || !SafeFree(name, 60)) return BadR("LIST | START sanal_makine_adi | STOP sanal_makine_adi");
        std::string q = PsQ(name);
        std::string s = "$vb=Join-Path $env:ProgramFiles 'Oracle\\VirtualBox\\VBoxManage.exe';";
        if (op == "START") s += "if(Get-Command Start-VM -ErrorAction SilentlyContinue){if(Get-VM -Name " + q + " -ErrorAction SilentlyContinue){Start-VM -Name " + q + " -ErrorAction Stop;'Hyper-V sanal makinesi baslatildi'}elseif(Test-Path $vb){& $vb startvm " + q + " --type gui}else{'Sanal makine bulunamadi'}}elseif(Test-Path $vb){& $vb startvm " + q + " --type gui}else{'Sanal makine yazilimi yok'}";
        else s += "if((Get-Command Stop-VM -ErrorAction SilentlyContinue) -and (Get-VM -Name " + q + " -ErrorAction SilentlyContinue)){Stop-VM -Name " + q + " -ErrorAction Stop;'Hyper-V sanal makinesi kapatildi (nazik kapatma)'}elseif(Test-Path $vb){& $vb controlvm " + q + " acpipowerbutton;'VirtualBox kapatma sinyali gonderildi'}else{'Sanal makine bulunamadi'}";
        return PsResult(s, 120000);
    };
}

// ============================================================ oturum
static void Reg_SES(ExtMap& m) {
    EXT("SES.STATS") {
        std::ostringstream os;
        os << (c.stats ? c.stats() : std::string("Oturum bilgisi yok")) << "\nEkran: ";
        int w, h;
        ScreenSize(w, h);
        os << w << "x" << h << ", monitor sayisi " << MonitorCount();
        os << "\nNEXORA yonetici hakki: " << (IsAdminToken() ? "var (yukseltilmis)" : "yok (standart)");
        return OkR(os.str());
    };
    EXT("SES.RECONNECT") {
        long long mins = 5;
        if (!TrimS(a).empty() && !ParseInt(a, 1, 15, mins)) return BadR("dakika 1-15");
        if (!c.reconnectGrace) return FailR("bu oturum desteklemiyor");
        c.reconnectGrace((int)mins);
        return OkR("Baglanti koparsa ESLESME KODU " + std::to_string(mins) + " dk degismeden kalir (yine de her baglantida yerel onay istenir ve yetkiler sifirlanir).");
    };
    EXT("SES.ELEVATED") {
        std::string t = Upper(TrimS(a));
        if (t.empty() || t == "STATUS") return OkR(IsAdminToken() ? "NEXORA su an YUKSELTILMIS (yonetici) calisiyor." : "NEXORA standart yetkiyle calisiyor. RELAUNCH yazarsaniz UAC sorusuyla yonetici olarak yeniden baslatilir (siz onaylarsiniz).");
        if (t != "RELAUNCH") return BadR("STATUS | RELAUNCH");
        if (IsAdminToken()) return OkR("Zaten yukseltilmis.");
        if (!LocalConfirm("Yonetici NEXORA'yi YONETICI (yukseltilmis) olarak yeniden baslatmak istiyor.\nEkraninizda Windows UAC sorusu cikacak; siz onaylamazsaniz hicbir sey degismez.\nOnaylarsaniz mevcut baglanti kapanir.")) return DenyR("Bilgisayarin basindaki kisi reddetti");
        wchar_t exe[MAX_PATH];
        GetModuleFileNameW(nullptr, exe, MAX_PATH);
        SHELLEXECUTEINFOW sei{sizeof sei};
        sei.lpVerb = L"runas"; sei.lpFile = exe; sei.nShow = SW_SHOWNORMAL;
        if (!ShellExecuteExW(&sei)) return FailR("UAC reddedildi veya baslatilamadi");
        if (c.quit) { auto q = c.quit; std::thread([q] { Sleep(1500); q(); }).detach(); }
        return OkR("Yukseltilmis NEXORA baslatildi; bu pencere kapaniyor. Yeni pencerede dinlemeyi baslatip yeniden baglanin.");
    };
    EXT("SES.MULTIVIEW") {
        int n = MonitorCount();
        std::ostringstream os;
        for (int i = 1; i <= n && i <= 4; ++i) {
            std::vector<uint8_t> j;
            int w, h;
            if (CaptureJpeg(i, 35, 55, j, w, h) && j.size() < 400 * 1024) os << "MONITOR " << i << ": " << w << "x" << h << "\nJPEG_BASE64:" << B64Enc(j.data(), j.size()) << "\n";
        }
        std::string o = os.str();
        return OkR(o.empty() ? "Goruntu alinamadi" : "Tum monitorlerin anlik goruntusu (" + std::to_string(n) + " monitor):\n" + o);
    };
    EXT("SES.SCHEDULE") {
        if (!c.scheduleEnd) return FailR("bu oturum desteklemiyor");
        std::string t = Upper(TrimS(a));
        if (t == "OFF") { c.scheduleEnd(0, false); return OkR("Zamanli oturum bitisi kaldirildi."); }
        long long mins;
        if (!ParseInt(t, 1, 480, mins)) return BadR("dakika (1-480)  veya  OFF");
        c.scheduleEnd((int)mins, false);
        if (c.toast) c.toast("Oturum " + std::to_string(mins) + " dk sonra otomatik bitecek");
        return OkR("Oturum " + std::to_string(mins) + " dakika sonra OTOMATIK sonlanacak, tum yetkiler geri alinacak.");
    };
    EXT("SES.EXTEND") {
        if (!c.scheduleEnd) return FailR("bu oturum desteklemiyor");
        long long mins;
        if (!ParseInt(a, 5, 120, mins)) return BadR("dakika (5-120)");
        if (!LocalConfirm("Yonetici oturum suresini " + std::to_string(mins) + " dakika UZATMAK istiyor.")) return DenyR("Bilgisayarin basindaki kisi reddetti: sure uzatilmadi");
        c.scheduleEnd((int)mins, true);
        return OkR("Oturum " + std::to_string(mins) + " dk uzatildi.");
    };
}

// ============================================================ God Mode komutlari (yalnizca God Mode acikken yetkilendirilir)
static void Reg_TRM(ExtMap& m) {
    EXT("TRM.POWERSHELL_SCRIPT") {
        if (TrimS(a).empty()) return BadR("betik bos");
        if (a.size() > 2500000) return BadR("betik cok uzun (en fazla ~2.5 MB)");
        return PsResult(a, 600000);
    };
    EXT("TRM.BATCH_SCRIPT") {
        if (TrimS(a).empty()) return BadR("betik bos");
        if (a.size() > 2500000) return BadR("betik cok uzun (en fazla ~2.5 MB)");
        wchar_t tmp[MAX_PATH];
        GetTempPathW(MAX_PATH, tmp);
        std::wstring p = std::wstring(tmp) + L"nexora_toplu_" + W(NowStamp()) + L".cmd";
        std::string body = "@echo off\r\n" + a + "\r\n";
        if (!WriteAll(p, body.data(), body.size())) return FailR("gecici betik yazilamadi");
        std::string o = RunCapture("\"" + U8(p) + "\"", 600000);
        DeleteFileW(p.c_str());
        return OkR(o.empty() ? "Tamamlandi (cikti yok)" : o);
    };
    EXT("TRM.ELEVATED_EXEC") {
        // Eskiden komut dogrudan "cmd.exe /c <komut>" parametresi olarak veriliyordu; uzun komutlarda
        // cmd.exe'nin ~8191 karakterlik ic sinirina takiliyordu. Simdi gecici dosyaya yazilip oyle calistirilir.
        if (TrimS(a).empty()) return BadR("komut bos");
        if (a.size() > 2000000) return BadR("komut cok uzun (en fazla ~2 MB)");
        wchar_t tmp[MAX_PATH];
        GetTempPathW(MAX_PATH, tmp);
        std::wstring p = std::wstring(tmp) + L"nexora_yukseltilmis_" + W(NowStamp()) + L".cmd";
        std::string body = "@echo off\r\n" + a + "\r\n";
        if (!WriteAll(p, body.data(), body.size())) return FailR("gecici betik yazilamadi");
        std::wstring args = L"/c \"" + p + L"\"";
        SHELLEXECUTEINFOW sei{sizeof sei};
        sei.fMask = SEE_MASK_NOCLOSEPROCESS;
        sei.lpVerb = L"runas"; sei.lpFile = L"cmd.exe"; sei.lpParameters = args.c_str(); sei.nShow = SW_SHOWNORMAL;
        if (!ShellExecuteExW(&sei) || !sei.hProcess) { DeleteFileW(p.c_str()); return FailR("UAC reddedildi veya baslatilamadi (sizin ekraninizda UAC sorusu cikar)"); }
        DWORD wr = WaitForSingleObject(sei.hProcess, 120000);
        DWORD code = 0;
        GetExitCodeProcess(sei.hProcess, &code);
        CloseHandle(sei.hProcess);
        DeleteFileW(p.c_str());
        return OkR(wr == WAIT_OBJECT_0 ? "Yukseltilmis komut bitti, cikis kodu: " + std::to_string(code) + "\n(cikti sizin ekraninizdaki pencerede gorunur)" : "Komut 120 sn icinde bitmedi (calismaya devam ediyor olabilir)");
    };
}

// ============================================================ tablo ve dagitici
static const ExtMap& ExtTable() {
    static ExtMap tbl = [] {
        ExtMap x;
        Reg_SCR(x); Reg_INP(x); Reg_CLP(x); Reg_FIL(x);
        Reg_PRC(x); Reg_SVC(x); Reg_PWR(x); Reg_REG(x); Reg_NET(x); Reg_AUD(x);
        Reg_WIN(x); Reg_USR(x); Reg_SFT(x); Reg_UPD(x); Reg_TSK(x); Reg_LOGDGN(x); Reg_UIX(x); Reg_ACCLAN(x);
        Reg_CHT(x); Reg_DEV(x); Reg_PRN(x); Reg_DSK(x); Reg_MISC(x); Reg_SES(x); Reg_TRM(x);
        return x;
    }();
    return tbl;
}
static bool ExecExt(const PermInfo& p, const std::string& arg, const ActionCtx& ctx, AR& out) {
    const ExtMap& t = ExtTable();
    auto it = t.find(p.key);
    if (it == t.end()) return false;
    try {
        out = it->second(arg, ctx);
    } catch (const std::exception& e) {
        out = FailR(std::string("beklenmeyen hata: ") + e.what());
    } catch (...) {
        out = FailR("beklenmeyen hata");
    }
    return true;
}
