#include "consent_dialog.h"

#include <commctrl.h>
#include <utility>
#include <vector>

#include <cstdio>

#include "../common/permissions.h"
#include "../common/uiutil.h"
#include "handlers.h"

namespace nx {

namespace {

enum { ID_LIST = 100, ID_OK, ID_NO, ID_DUR, ID_EDIT, ID_CMDASK };

struct Dlg {
    bool god = false;
    std::string admin, ip, reason;
    std::vector<int> ids;
    int reqMinutes = 30;
    // sonuc
    bool done = false;
    ConsentResult cr;
    GodResult gr;
    // kontroller
    HWND list = nullptr, dur = nullptr, edit = nullptr, ok = nullptr;
    HFONT fH = nullptr, fB = nullptr, fS = nullptr;
    DWORD openedAt = 0;
    // "baglanti modu": temel paket icin 3 buyuk animasyonlu kart
    bool cards = false;
    HWND tog[3] = {nullptr, nullptr, nullptr};
    DWORD animStart = 0;
    bool togShown = false;
    // komut calistirma yetkisi istekte var mi (ya da God Mode) - varsa ciddi/goze carpici uyari kutusu gosterilir
    bool hasCmd = false;
    HWND cmdChk = nullptr;
    RECT cmdPanelRc{};
};

constexpr int kCardY = 112, kCardH = 76, kCardGap = 8;

const wchar_t* kDlgCls = L"NexoraConsent";

void Finish(Dlg* d, bool accept) {
    if (accept) {
        if (d->god) {
            int sel = (int)SendMessageW(d->dur, CB_GETCURSEL, 0, 0);
            static const int mins[] = {10, 30, 60, 120};
            d->gr.accepted = true;
            d->gr.minutes = mins[sel < 0 ? 1 : sel];
            if (d->cmdChk) d->gr.askCmdConfirm = SendMessageW(d->cmdChk, BM_GETCHECK, 0, 0) == BST_CHECKED;
        } else {
            d->cr.accepted = true;
            if (d->hasCmd && d->cmdChk) d->cr.askCmdConfirm = SendMessageW(d->cmdChk, BM_GETCHECK, 0, 0) == BST_CHECKED;
            if (d->cards) {
                for (size_t i = 0; i < d->ids.size() && i < 3; ++i)
                    if (SendMessageW(d->tog[i], BM_GETCHECK, 0, 0) == BST_CHECKED) d->cr.allowed.push_back(d->ids[i]);
            } else {
                int n = ListView_GetItemCount(d->list);
                for (int i = 0; i < n; ++i)
                    if (ListView_GetCheckState(d->list, i)) d->cr.allowed.push_back(d->ids[i]);
            }
            int sel = (int)SendMessageW(d->dur, CB_GETCURSEL, 0, 0);
            switch (sel) {
                case 0: d->cr.mode = GrantMode::Once; break;
                case 1: d->cr.mode = GrantMode::Session; break;
                case 2: d->cr.mode = GrantMode::Timed; d->cr.seconds = 15 * 60; break;
                case 3: d->cr.mode = GrantMode::Timed; d->cr.seconds = 60 * 60; break;
                default: d->cr.mode = GrantMode::Session;
            }
            if (d->cr.allowed.empty()) d->cr.accepted = false;
        }
    }
    d->done = true;
}

LRESULT CALLBACK DlgProc(HWND h, UINT m, WPARAM w, LPARAM l) {
    Dlg* d = (Dlg*)GetWindowLongPtrW(h, GWLP_USERDATA);
    switch (m) {
        case WM_NCCREATE:
            SetWindowLongPtrW(h, GWLP_USERDATA, (LONG_PTR)((CREATESTRUCTW*)l)->lpCreateParams);
            return DefWindowProcW(h, m, w, l);
        case WM_TIMER:
            if (w == 2) {  // kart animasyonu
                if (d && GetTickCount() - d->animStart > 900) {
                    KillTimer(h, 2);
                    if (d->cards && !d->togShown) {
                        d->togShown = true;
                        for (HWND t : d->tog) if (t) ShowWindow(t, SW_SHOW);
                    }
                }
                InvalidateRect(h, nullptr, FALSE);
                return 0;
            }
            if (d && GetTickCount() - d->openedAt > 60000) Finish(d, false);  // 60 sn: otomatik RED
            InvalidateRect(h, nullptr, FALSE);
            return 0;
        case WM_CLOSE:
            if (d) Finish(d, false);
            return 0;
        case WM_COMMAND:
            if (!d) break;
            if (LOWORD(w) >= 200 && LOWORD(w) < 203) {  // kart anahtari degisti: toplam riski yeniden hesapla
                InvalidateRect(h, nullptr, FALSE);
                return 0;
            }
            if (LOWORD(w) == ID_OK) Finish(d, true);
            if (LOWORD(w) == ID_NO) Finish(d, false);
            if (LOWORD(w) == ID_EDIT && HIWORD(w) == EN_CHANGE && d->god) {
                bool match = _wcsicmp(GetText(d->edit).c_str(), L"KABUL") == 0;
                EnableWindow(d->ok, match);
            }
            return 0;
        case WM_ERASEBKGND: return 1;
        case WM_CTLCOLORSTATIC: case WM_CTLCOLOREDIT: case WM_CTLCOLORLISTBOX: {
            HDC dc = (HDC)w;
            COLORREF bgc = NxBgOf((HWND)l, kPanel2);  // komut güvenliği kutusundaki kontroller kırmızı arka plan ister
            SetTextColor(dc, bgc == kPanel2 ? kText : RGB(255, 225, 225));
            SetBkColor(dc, bgc);
            static std::vector<std::pair<COLORREF, HBRUSH>> cache;
            for (auto& e : cache) if (e.first == bgc) return (LRESULT)e.second;
            HBRUSH nb = CreateSolidBrush(bgc);
            cache.push_back({bgc, nb});
            return (LRESULT)nb;
        }
        case WM_PAINT: {
            if (!d) break;
            PAINTSTRUCT ps;
            HDC rdc = BeginPaint(h, &ps);
            RECT rc;
            GetClientRect(h, &rc);
            HDC dc = CreateCompatibleDC(rdc);
            HBITMAP bbmp = CreateCompatibleBitmap(rdc, rc.right, rc.bottom);
            HGDIOBJ bold = SelectObject(dc, bbmp);
            FillRectColor(dc, rc, kBg);
            // baslik seridi
            std::vector<int> on;
            if (d->cards && d->togShown) {
                for (size_t i = 0; i < d->ids.size() && i < 3; ++i)
                    if (SendMessageW(d->tog[i], BM_GETCHECK, 0, 0) == BST_CHECKED) on.push_back(d->ids[i]);
            } else on = d->ids;
            int risk = d->god ? 100 : AggregateRisk(on);
            COLORREF hc = d->god ? kGod : RiskColor(risk);
            RECT hr{0, 0, rc.right, 64};
            FillRectColor(dc, hr, d->god ? RGB(70, 12, 14) : kPanel);
            RECT strip{0, 60, rc.right, 64};
            FillRectColor(dc, strip, hc);
            HBITMAP logo = LoadAsset(L"logo_64.bmp");
            DrawBitmap(dc, logo, 14, 12, 40, 40);
            if (logo) DeleteObject(logo);
            std::wstring t = d->god ? L"GOD MODE İSTEĞİ — TAM ERİŞİM" : L"Yetki isteği";
            DrawTextW2(dc, t, RECT{66, 10, rc.right - 12, 34}, d->god ? RGB(255, 150, 150) : kText, d->fH);
            std::wstring sub = W(d->admin) + L"  (" + W(d->ip) + L")";
            DrawTextW2(dc, sub, RECT{66, 34, rc.right - 12, 56}, kDim, d->fS);
            // kalan sure
            int left = 60 - (int)((GetTickCount() - d->openedAt) / 1000);
            wchar_t b[64];
            swprintf(b, 64, L"%d sn içinde cevap verilmezse REDDEDİLİR", std::max(0, left));
            RECT cr{14, rc.bottom - 28, rc.right - 14, rc.bottom - 8};
            DrawTextW2(dc, b, cr, kDim, d->fS);
            if (d->cards) {
                // ---- animasyonlu kartlar: kayarak ve belirginlesrek gelir ----
                NxGdipEnsure();
                DWORD el = GetTickCount() - d->animStart;
                for (size_t i = 0; i < d->ids.size() && i < 3; ++i) {
                    const PermInfo* pi = PermById(d->ids[i]);
                    if (!pi) continue;
                    float t = EaseOutCubic(((float)el - (float)i * 110.f) / 420.f);
                    int y0 = kCardY + (int)i * (kCardH + kCardGap) + (int)((1.f - t) * 26.f);
                    bool chk = d->togShown && SendMessageW(d->tog[i], BM_GETCHECK, 0, 0) == BST_CHECKED;
                    if (!d->togShown) chk = true;
                    int al = (int)(255 * t);
                    float x0 = 14, cwid = (float)rc.right - 28;
                    {
                        Gdiplus::Graphics g(dc);
                        g.SetSmoothingMode(Gdiplus::SmoothingModeAntiAlias);
                        COLORREF accent = RiskColor(pi->risk);
                        COLORREF cc = PaletteColor((int)i * 2);  // kartin kendi rengi: mavi / yesil / turuncu
                        if (chk) for (int k = 3; k >= 1; --k) FillRounded(g, cc, (int)(al * 0.09f / k * 3), x0 - k * 1.5f, (float)y0 - k * 1.5f, cwid + k * 3.f, (float)kCardH + k * 3.f, 14.f + k);
                        FillRounded(g, kPanel2, al, x0, (float)y0, cwid, (float)kCardH, 14.f);
                        StrokeRounded(g, chk ? cc : kLine, al, x0, (float)y0, cwid, (float)kCardH, 14.f, chk ? 1.6f : 1.f);
                        // sol serit (risk rengi)
                        FillRounded(g, accent, al, x0 + 10, (float)y0 + 14, 4, (float)kCardH - 28, 2.f);
                        // simge kutusu
                        FillRounded(g, LerpColor(RGB(18, 23, 33), cc, chk ? 0.14f : 0.f), al, x0 + 26, (float)y0 + 14, 48, 48, 12.f);
                        Gdiplus::Pen ip(GC(chk ? cc : kDim, al), 2.f);
                        float cx = x0 + 26, cy = (float)y0 + 14;
                        std::string k2 = pi->key;
                        if (k2 == "SCR.VIEW") {
                            Gdiplus::GraphicsPath mp; RoundedPath(mp, cx + 9, cy + 11, 30, 20, 3.f); g.DrawPath(&ip, &mp);
                            g.DrawLine(&ip, cx + 24, cy + 31, cx + 24, cy + 37);
                            g.DrawLine(&ip, cx + 17, cy + 37, cx + 31, cy + 37);
                        } else if (k2 == "INP.MOUSE") {
                            Gdiplus::GraphicsPath mp; RoundedPath(mp, cx + 15, cy + 8, 18, 32, 9.f); g.DrawPath(&ip, &mp);
                            g.DrawLine(&ip, cx + 24, cy + 8, cx + 24, cy + 21);
                            g.DrawLine(&ip, cx + 15, cy + 21, cx + 33, cy + 21);
                        } else {
                            Gdiplus::GraphicsPath mp; RoundedPath(mp, cx + 6, cy + 12, 36, 24, 4.f); g.DrawPath(&ip, &mp);
                            Gdiplus::SolidBrush kb(GC(chk ? cc : kDim, al));
                            for (int r = 0; r < 2; ++r) for (int c = 0; c < 5; ++c) g.FillRectangle(&kb, cx + 10.f + c * 6.f, cy + 17.f + r * 6.f, 4.f, 3.f);
                            g.FillRectangle(&kb, cx + 14.f, cy + 29.f, 20.f, 3.f);
                        }
                    }
                    if (t > 0.35f) {
                        DrawTextW2(dc, W(pi->title), RECT{(int)x0 + 88, y0 + 12, rc.right - 150, y0 + 36}, kText, d->fB);
                        DrawTextW2(dc, W(pi->desc), RECT{(int)x0 + 88, y0 + 36, rc.right - 150, y0 + kCardH - 6}, kDim, d->fS, DT_LEFT | DT_WORDBREAK);
                        swprintf(b, 64, L"Risk %%%d", pi->risk);
                        DrawTextW2(dc, b, RECT{rc.right - 140, y0 + 10, rc.right - 70, y0 + 28}, RiskColor(pi->risk), d->fS, DT_RIGHT | DT_VCENTER | DT_SINGLELINE);
                    }
                }
            }
            if (!d->god) {
                int ry = d->cards ? 366 : 214;
                DrawTextW2(dc, L"Toplam risk:", RECT{14, ry, 110, ry + 20}, kDim, d->fS);
                DrawRiskBar(dc, RECT{110, ry + 6, rc.right - 130, ry + 16}, risk);
                swprintf(b, 64, L"%%%d  %ls", risk, W(RiskLabel(risk)).c_str());
                DrawTextW2(dc, b, RECT{rc.right - 122, ry, rc.right - 10, ry + 20}, RiskColor(risk), d->fB);
            }
            if (d->hasCmd) {  // KOMUT ÇALIŞTIRMA: NEXORA'nin en riskli yetkisi - ciddi/goze carpici kutu
                NxGdipEnsure();
                Gdiplus::Graphics g2(dc);
                g2.SetSmoothingMode(Gdiplus::SmoothingModeAntiAlias);
                RECT& pr = d->cmdPanelRc;
                float px = (float)pr.left, py = (float)pr.top, pw = (float)(pr.right - pr.left), ph = (float)(pr.bottom - pr.top);
                FillRounded(g2, RGB(70, 14, 16), 255, px, py, pw, ph, 10.f);
                StrokeRounded(g2, RGB(220, 60, 60), 255, px, py, pw, ph, 10.f, 1.6f);
                DrawTextW2(dc, L"⚠ KOMUT ÇALIŞTIRMA GÜVENLİĞİ — NEXORA'nın EN RİSKLİ yetkisi", RECT{pr.left + 14, pr.top + 6, pr.right - 14, pr.top + 26},
                           RGB(255, 170, 170), d->fB);
            }
            BitBlt(rdc, 0, 0, rc.right, rc.bottom, dc, 0, 0, SRCCOPY);
            SelectObject(dc, bold);
            DeleteObject(bbmp);
            DeleteDC(dc);
            EndPaint(h, &ps);
            return 0;
        }
    }
    return DefWindowProcW(h, m, w, l);
}

HWND MakeDialog(HWND parent, Dlg& d, int W_, int H_) {
    static bool reg = false;
    if (!reg) {
        WNDCLASSW wc{};
        wc.lpfnWndProc = DlgProc;
        wc.hInstance = GetModuleHandleW(nullptr);
        wc.lpszClassName = kDlgCls;
        wc.hCursor = LoadCursor(nullptr, IDC_ARROW);
        RegisterClassW(&wc);
        reg = true;
    }
    d.fH = MakeFont(17, true);
    d.fB = MakeFont(14, true);
    d.fS = MakeFont(13);
    RECT wa;
    SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0);
    int x = (wa.left + wa.right - W_) / 2, y = (wa.top + wa.bottom - H_) / 2;
    HWND h = CreateWindowExW(WS_EX_TOPMOST | WS_EX_DLGMODALFRAME, kDlgCls, d.god ? L"NEXORA — God Mode isteği" : L"NEXORA — Yetki isteği",
                             WS_POPUP | WS_CAPTION | WS_SYSMENU | WS_CLIPCHILDREN, x, y, W_, H_, parent, nullptr, GetModuleHandleW(nullptr), &d);
    return h;
}

void RunModal(HWND parent, HWND h, Dlg& d) {
    d.openedAt = GetTickCount();
    SetTimer(h, 1, 1000, nullptr);
    ShowWindow(h, SW_SHOW);
    SetForegroundWindow(h);
    if (parent && IsWindow(parent)) EnableWindow(parent, FALSE);
    SetInputPaused(true);  // onay acikken uzaktan girdi ENJEKTE EDILMEZ
    MessageBeep(MB_ICONEXCLAMATION);
    MSG msg;
    while (!d.done && GetMessageW(&msg, nullptr, 0, 0)) {
        if (!IsDialogMessageW(h, &msg)) {
            TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
    }
    SetInputPaused(false);
    if (parent && IsWindow(parent)) EnableWindow(parent, TRUE);
    KillTimer(h, 1);
    DestroyWindow(h);
}

}  // namespace

ConsentResult ShowConsentDialog(HWND parent, const std::string& admin, const std::string& ip,
                                const std::string& reason, const std::vector<int>& ids) {
    Dlg d;
    d.admin = admin; d.ip = ip; d.reason = reason; d.ids = ids;
    // Temel paket (ekran + fare + klavye) ise buyuk kartlar; degilse liste
    d.cards = ids.size() == 3;
    for (int id : ids) { const PermInfo* pp = PermById(id); if (!pp || !(pp->flags & PF_BASIC)) d.cards = false; }
    for (int id : ids) { const PermInfo* pp = PermById(id); if (pp && strncmp(pp->key, "TRM.", 4) == 0) { d.hasCmd = true; break; } }
    HWND h = MakeDialog(parent, d, 640, d.cards ? 600 : 500);
    RECT rc;
    GetClientRect(h, &rc);
    int cw = rc.right;
    MakeCtl(h, L"STATIC", W("Sebep: " + (reason.empty() ? std::string("(belirtilmedi)") : reason)).c_str(), SS_LEFT, 14, 72, cw - 28, 36, 0, d.fS);
    if (d.cards) {
        for (int i = 0; i < 3; ++i) {
            int y0 = kCardY + i * (kCardH + kCardGap);
            d.tog[i] = MakeCtl(h, L"BUTTON", L"", BS_AUTOCHECKBOX, cw - 14 - 20 - 46, y0 + 36, 46, 28, 200 + i, d.fS);
            SetNxBackground(d.tog[i], kPanel2);
            SendMessageW(d.tog[i], BM_SETCHECK, BST_CHECKED, 0);  // temel paket varsayilan ACIK (kullanici kapatabilir)
            ShowWindow(d.tog[i], SW_HIDE);                        // kartlar yerine oturunca gosterilir
        }
        d.animStart = GetTickCount();
        SetTimer(h, 2, 16, nullptr);
    } else {
    d.list = CreateWindowExW(0, WC_LISTVIEWW, L"", WS_CHILD | WS_VISIBLE | LVS_REPORT | LVS_SINGLESEL | LVS_SHOWSELALWAYS | WS_BORDER,
                             14, 112, cw - 28, 96, h, (HMENU)ID_LIST, GetModuleHandleW(nullptr), nullptr);
    SendMessageW(d.list, WM_SETFONT, (WPARAM)d.fS, TRUE);
    ListView_SetExtendedListViewStyle(d.list, LVS_EX_CHECKBOXES | LVS_EX_FULLROWSELECT | LVS_EX_DOUBLEBUFFER);
    ListView_SetBkColor(d.list, kPanel2);
    ListView_SetTextBkColor(d.list, kPanel2);
    ListView_SetTextColor(d.list, kText);
    LVCOLUMNW col{LVCF_TEXT | LVCF_WIDTH};
    col.pszText = (LPWSTR)L"Yetki"; col.cx = 230; ListView_InsertColumn(d.list, 0, &col);
    col.pszText = (LPWSTR)L"Risk"; col.cx = 60; ListView_InsertColumn(d.list, 1, &col);
    col.pszText = (LPWSTR)L"Ne yapar"; col.cx = cw - 28 - 230 - 60 - 24; ListView_InsertColumn(d.list, 2, &col);
    int row = 0;
    for (int id : ids) {
        const PermInfo* p = PermById(id);
        if (!p) continue;
        std::wstring t = W(p->title);
        LVITEMW it{LVIF_TEXT};
        it.iItem = row; it.pszText = (LPWSTR)t.c_str();
        ListView_InsertItem(d.list, &it);
        wchar_t rb[16];
        swprintf(rb, 16, L"%%%d", p->risk);
        ListView_SetItemText(d.list, row, 1, rb);
        std::wstring ds = W(p->desc);
        ListView_SetItemText(d.list, row, 2, (LPWSTR)ds.c_str());
        // istenen yetkiler varsayilan ISARETLI gelir; kutuyu kaldirarak tek tek reddedebilirsiniz
        ListView_SetCheckState(d.list, row, !(p->flags & PF_GODONLY));
        ++row;
    }
    }
    int durY = d.cards ? 398 : 246;
    MakeCtl(h, L"STATIC", L"Ne kadar süre:", SS_LEFT, 14, durY, 100, 22, 0, d.fS);
    d.dur = MakeCtl(h, L"COMBOBOX", L"", CBS_DROPDOWNLIST | WS_VSCROLL, 120, durY - 4, 220, 120, ID_DUR, d.fS);
    for (const wchar_t* s : {L"Sadece bir kez", L"Bu oturum boyunca", L"15 dakika", L"1 saat"}) SendMessageW(d.dur, CB_ADDSTRING, 0, (LPARAM)s);
    SendMessageW(d.dur, CB_SETCURSEL, 1, 0);
    MakeCtl(h, L"STATIC", d.cards ? L"• Her kartı tek tek kapatabilirsiniz (varsayılan: açık).\r\n• İstediğiniz an ekrandaki PANİK düğmesiyle her şeyi kesebilirsiniz."
                                  : L"• Yetkiler işaretli gelir; kutuyu kaldırarak tek tek reddedebilirsiniz.\r\n• İstediğiniz an ekrandaki PANİK düğmesiyle her şeyi kesebilirsiniz.",
            SS_LEFT, 14, d.cards ? 436 : 280, cw - 28, 50, 0, d.fS);
    if (d.hasCmd) {
        d.cmdPanelRc = RECT{14, 332, cw - 14, 412};
        d.cmdChk = MakeCtl(h, L"BUTTON", L"Çalıştırılacak HER komut için ayrıca Evet/Hayır onayı istensin", BS_AUTOCHECKBOX,
                           28, 358, cw - 56, 22, ID_CMDASK, d.fB);
        SetNxBackground(d.cmdChk, RGB(70, 14, 16));
        SendMessageW(d.cmdChk, BM_SETCHECK, BST_CHECKED, 0);  // varsayilan: her komut icin sor (guvenli taraf)
        HWND note = MakeCtl(h, L"STATIC", L"Kapatırsanız komutlar yalnızca ekranda bildirilir, onay sorulmadan çalışır.", SS_LEFT,
                            28, 382, cw - 56, 20, 0, d.fS);
        SetNxBackground(note, RGB(70, 14, 16));
    }
    d.ok = MakeCtl(h, L"BUTTON", L"İzin ver", BS_DEFPUSHBUTTON, cw - 260, rc.bottom - 80, 120, 36, ID_OK, d.fB);
    MakeCtl(h, L"BUTTON", L"Reddet", BS_PUSHBUTTON, cw - 130, rc.bottom - 80, 116, 36, ID_NO, d.fB);
    RunModal(parent, h, d);
    return d.cr;
}

GodResult ShowGodDialog(HWND parent, const std::string& admin, const std::string& ip, const std::string& reason, int reqMin) {
    Dlg d;
    d.god = true; d.admin = admin; d.ip = ip; d.reason = reason; d.reqMinutes = reqMin;
    d.hasCmd = true;  // God Mode, komut çalıştırma yetkilerini de kapsar
    HWND h = MakeDialog(parent, d, 640, 620);
    RECT rc;
    GetClientRect(h, &rc);
    int cw = rc.right;
    std::wstring warn =
        L"Bu kişi şunları yapabilir:\r\n"
        L"  • Ekranınızı görür, fare ve klavyenizi kullanır\r\n"
        L"  • Tüm dosyalarınıza erişir, okur, yazar, siler\r\n"
        L"  • Programları kapatır/açar, servisleri yönetir\r\n"
        L"  • Kayıt defterini okur, herhangi bir komut çalıştırır\r\n"
        L"  • 540'tan fazla yetkinin TAMAMI tek seferde verilir\r\n\r\n"
        L"Bunu SADECE tanıdığınız ve güvendiğiniz biri için kabul edin.";
    MakeCtl(h, L"STATIC", W("Sebep: " + (reason.empty() ? std::string("(belirtilmedi)") : reason)).c_str(), SS_LEFT, 14, 74, cw - 28, 34, 0, d.fS);
    MakeCtl(h, L"STATIC", warn.c_str(), SS_LEFT, 14, 112, cw - 28, 150, 0, d.fS);
    MakeCtl(h, L"STATIC", L"Süre:", SS_LEFT, 14, 276, 50, 22, 0, d.fS);
    d.dur = MakeCtl(h, L"COMBOBOX", L"", CBS_DROPDOWNLIST | WS_VSCROLL, 66, 272, 180, 120, ID_DUR, d.fS);
    for (const wchar_t* s : {L"10 dakika", L"30 dakika", L"1 saat", L"2 saat"}) SendMessageW(d.dur, CB_ADDSTRING, 0, (LPARAM)s);
    SendMessageW(d.dur, CB_SETCURSEL, reqMin <= 10 ? 0 : reqMin <= 30 ? 1 : reqMin <= 60 ? 2 : 3, 0);
    MakeCtl(h, L"STATIC", L"Onaylamak için KABUL yazın:", SS_LEFT, 14, 318, 260, 22, 0, d.fB);
    d.edit = MakeCtl(h, L"EDIT", L"", ES_AUTOHSCROLL | WS_BORDER, 14, 344, 200, 28, ID_EDIT, d.fB);
    d.cmdPanelRc = RECT{14, 384, cw - 14, 464};
    d.cmdChk = MakeCtl(h, L"BUTTON", L"Çalıştırılacak HER komut için God Mode'dayken de ayrıca Evet/Hayır onayı istensin", BS_AUTOCHECKBOX,
                       28, 410, cw - 56, 22, ID_CMDASK, d.fB);
    SetNxBackground(d.cmdChk, RGB(70, 14, 16));
    SendMessageW(d.cmdChk, BM_SETCHECK, BST_CHECKED, 0);  // varsayilan: her komut icin sor (guvenli taraf)
    { HWND note = MakeCtl(h, L"STATIC", L"Kapatırsanız God Mode'dayken komutlar yalnızca ekranda bildirilir, onay sorulmadan çalışır.", SS_LEFT,
                          28, 434, cw - 56, 20, 0, d.fS);
      SetNxBackground(note, RGB(70, 14, 16)); }
    MakeCtl(h, L"STATIC",
            L"Nasıl kapatılır:  klavyenizde fiziksel olarak 1 - 2 - 3 tuşlarına basın,\r\nya da ekrandaki PANİK düğmesine tıklayın. Süre dolunca otomatik kapanır.",
            SS_LEFT, 14, 472, cw - 28, 44, 0, d.fS);
    d.ok = MakeCtl(h, L"BUTTON", L"God Mode'u aç", BS_PUSHBUTTON | WS_DISABLED, cw - 280, rc.bottom - 84, 140, 38, ID_OK, d.fB);
    MakeCtl(h, L"BUTTON", L"Reddet", BS_DEFPUSHBUTTON, cw - 130, rc.bottom - 84, 116, 38, ID_NO, d.fB);
    RunModal(parent, h, d);
    return d.gr;
}

}  // namespace nx
