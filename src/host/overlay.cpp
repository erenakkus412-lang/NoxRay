#include "overlay.h"

#include <cstdio>

#include "../common/uiutil.h"

#pragma comment(lib, "msimg32.lib")

namespace nx {

static const wchar_t* kCls = L"NexoraOverlay";
static const UINT WM_REFRESH = WM_APP + 1;
static const int kW = 380, kH = 128;

bool Overlay::create(HINSTANCE hi, HWND mainWnd) {
    main_ = mainWnd;
    WNDCLASSW wc{};
    wc.lpfnWndProc = Proc;
    wc.hInstance = hi;
    wc.lpszClassName = kCls;
    wc.hCursor = LoadCursor(nullptr, IDC_ARROW);
    RegisterClassW(&wc);
    tex_ = LoadAsset(L"tex_overlay.bmp");
    logo_ = LoadAsset(L"logo_64.bmp");
    fTitle_ = MakeFont(15, true);
    fSmall_ = MakeFont(12);
    fBtn_ = MakeFont(13, true);
    hw_ = CreateWindowExW(WS_EX_LAYERED | WS_EX_TOPMOST | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE, kCls, L"NEXORA", WS_POPUP,
                          0, 0, kW, kH, nullptr, nullptr, hi, this);
    if (!hw_) return false;
    SetWindowLongPtrW(hw_, GWLP_USERDATA, (LONG_PTR)this);
    HRGN rg = CreateRoundRectRgn(0, 0, kW + 1, kH + 1, 16, 16);
    SetWindowRgn(hw_, rg, TRUE);
    setStyle(pos_, opacity_);
    SetTimer(hw_, 1, 66, nullptr);
    return true;
}

void Overlay::destroy() {
    if (hw_) DestroyWindow(hw_);
    hw_ = nullptr;
}

void Overlay::place() {
    RECT wa;
    SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0);
    int m = 16, x = 0, y = 0;
    switch (pos_) {
        case 0: x = wa.right - kW - m; y = wa.top + m; break;
        case 1: x = wa.left + m; y = wa.top + m; break;
        case 2: x = wa.right - kW - m; y = wa.bottom - kH - m; break;
        case 3: x = wa.left + m; y = wa.bottom - kH - m; break;
        case 4: x = (wa.left + wa.right - kW) / 2; y = wa.top + m; break;
        case 5: x = (wa.left + wa.right - kW) / 2; y = wa.bottom - kH - m; break;
        case 6: x = wa.right - kW - m; y = (wa.top + wa.bottom - kH) / 2; break;
        default: x = wa.left + m; y = (wa.top + wa.bottom - kH) / 2; break;
    }
    baseX_ = x; baseY_ = y;
    SetWindowPos(hw_, HWND_TOPMOST, x, y, kW, kH, SWP_NOACTIVATE);
}

void Overlay::setStyle(int position, int opacity) {
    pos_ = position;
    opacity_ = std::max(120, std::min(255, opacity));  // alt sinir: asla gorunmez olmaz
    if (!hw_) return;
    SetLayeredWindowAttributes(hw_, 0, (BYTE)opacity_, LWA_ALPHA);
    place();
}

void Overlay::sessionStart(const std::string& admin, const std::string& ip) {
    {
        std::lock_guard<std::mutex> lk(mu_);
        active_ = true;
        god_ = false;
        admin_ = W(admin);
        ip_ = W(ip);
        startAt_ = GetTickCount();
        endNote_.clear();
        toast_.clear();
        count_ = 0; risk_ = 0;
        riskShown_ = 0.f;
        animPending_ = true;  // yumusak giris (kayarak + belirginlesme)
    }
    if (hw_) { place(); ShowWindow(hw_, SW_SHOWNOACTIVATE); PostMessageW(hw_, WM_REFRESH, 0, 0); }
}

void Overlay::sessionEnd(const std::string& note) {
    {
        std::lock_guard<std::mutex> lk(mu_);
        active_ = false;
        god_ = false;
        camMic_ = false;
        endNote_ = W(note);
        endShownAt_ = GetTickCount();
    }
    if (hw_) PostMessageW(hw_, WM_REFRESH, 0, 0);  // bitis notu 6 sn gosterilir, sonra gizlenir
}

void Overlay::update(int c, int r, bool god, int left) {
    {
        std::lock_guard<std::mutex> lk(mu_);
        count_ = c; risk_ = r; god_ = god; godLeft_ = left;
    }
    if (hw_) PostMessageW(hw_, WM_REFRESH, 0, 0);
}

void Overlay::toast(const std::string& t, int level) {
    {
        std::lock_guard<std::mutex> lk(mu_);
        toast_ = W(t);
        toastLevel_ = level;
        toastAt_ = GetTickCount();
    }
    if (hw_) PostMessageW(hw_, WM_REFRESH, 0, 0);
}

void Overlay::setCamMicWarning(bool on) {
    { std::lock_guard<std::mutex> lk(mu_); camMic_ = on; }
    if (hw_) PostMessageW(hw_, WM_REFRESH, 0, 0);
}

LRESULT CALLBACK Overlay::Proc(HWND h, UINT m, WPARAM w, LPARAM l) {
    Overlay* self = (Overlay*)GetWindowLongPtrW(h, GWLP_USERDATA);
    if (!self && m == WM_NCCREATE) {
        self = (Overlay*)((CREATESTRUCTW*)l)->lpCreateParams;
        SetWindowLongPtrW(h, GWLP_USERDATA, (LONG_PTR)self);
    }
    if (self) return self->onMsg(h, m, w, l);
    return DefWindowProcW(h, m, w, l);
}

LRESULT Overlay::onMsg(HWND h, UINT m, WPARAM w, LPARAM l) {
    switch (m) {
        case WM_MOUSEACTIVATE: return MA_NOACTIVATE;
        case WM_TIMER: {
            if (w == 2) {  // giris animasyonu: 450 ms
                float t = EaseOutCubic((float)(GetTickCount() - animStart_) / 450.f);
                bool bottom = pos_ == 2 || pos_ == 3 || pos_ == 5;
                int off = (int)((1.f - t) * 28.f);
                SetWindowPos(h, HWND_TOPMOST, baseX_, baseY_ + (bottom ? off : -off), 0, 0, SWP_NOSIZE | SWP_NOACTIVATE);
                SetLayeredWindowAttributes(h, 0, (BYTE)std::max(8, (int)(opacity_ * t)), LWA_ALPHA);
                if (t >= 1.f) {
                    KillTimer(h, 2);
                    SetWindowPos(h, HWND_TOPMOST, baseX_, baseY_, 0, 0, SWP_NOSIZE | SWP_NOACTIVATE);
                    SetLayeredWindowAttributes(h, 0, (BYTE)opacity_, LWA_ALPHA);
                }
                return 0;
            }
            std::lock_guard<std::mutex> lk(mu_);
            if (!active_ && !endNote_.empty() && GetTickCount() - endShownAt_ > 6000) {
                endNote_.clear();
                ShowWindow(h, SW_HIDE);
            }
            if (active_ || !endNote_.empty()) InvalidateRect(h, nullptr, FALSE);
            return 0;
        }
        case WM_REFRESH: {
            { std::lock_guard<std::mutex> lk(mu_);
              if (animPending_) { animPending_ = false; animStart_ = GetTickCount(); SetLayeredWindowAttributes(h, 0, 8, LWA_ALPHA); SetTimer(h, 2, 16, nullptr); }
              if (!active_ && endNote_.empty()) { ShowWindow(h, SW_HIDE); return 0; }
              if (!IsWindowVisible(h)) { place(); ShowWindow(h, SW_SHOWNOACTIVATE); } }
            InvalidateRect(h, nullptr, FALSE);
            return 0;
        }
        case WM_LBUTTONDOWN: {
            POINT p{(short)LOWORD(l), (short)HIWORD(l)};
            if (PtInRect(&panicRc_, p)) PostMessageW(main_, WM_NX_PANIC, 0, 0);
            return 0;
        }
        case WM_ERASEBKGND: return 1;
        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC dc = BeginPaint(h, &ps);
            HDC mem = CreateCompatibleDC(dc);
            HBITMAP bmp = CreateCompatibleBitmap(dc, kW, kH);
            HGDIOBJ old = SelectObject(mem, bmp);
            paint(mem, kW, kH);
            BitBlt(dc, 0, 0, kW, kH, mem, 0, 0, SRCCOPY);
            SelectObject(mem, old);
            DeleteObject(bmp);
            DeleteDC(mem);
            EndPaint(h, &ps);
            return 0;
        }
    }
    return DefWindowProcW(h, m, w, l);
}

void Overlay::paint(HDC dc, int w, int h) {
    std::lock_guard<std::mutex> lk(mu_);
    bool god = god_;
    RECT all{0, 0, w, h};
    FillRectColor(dc, all, god ? RGB(48, 10, 12) : kPanel);
    TileBitmap(dc, tex_, all);
    // renk perdesi (dokunun uzerine yari saydam hissi)
    TRIVERTEX tv[2] = {{0, 0, (COLOR16)((god ? 140 : 10) << 8), (COLOR16)((god ? 10 : 18) << 8), (COLOR16)((god ? 14 : 30) << 8), 0},
                       {w, h, (COLOR16)((god ? 60 : 20) << 8), (COLOR16)((god ? 6 : 34) << 8), (COLOR16)((god ? 8 : 52) << 8), 0}};
    // (gradyan sadece ust seridi boyar)
    GRADIENT_RECT gr{0, 1};
    tv[1].y = 6;
    GradientFill(dc, tv, 2, &gr, 1, GRADIENT_FILL_RECT_V);
    COLORREF edge = god ? kGod : kAccent;
    {   // renkli ust serit (mavi -> mor -> yesil)
        for (int x = 0; x < w; x += 2) {
            float f = (float)x / (float)w * 2.f;
            COLORREF c = god ? LerpColor(RGB(220, 38, 38), RGB(251, 146, 60), f * 0.5f) : PalettePos(f);
            RECT sr{x, 0, std::min(x + 2, w), 4};
            FillRectColor(dc, sr, c);
        }
    }
    HPEN pen = CreatePen(PS_SOLID, 2, edge);
    HGDIOBJ op = SelectObject(dc, pen);
    HGDIOBJ ob = SelectObject(dc, GetStockObject(NULL_BRUSH));
    RoundRect(dc, 1, 1, w - 1, h - 1, 16, 16);
    SelectObject(dc, op); SelectObject(dc, ob);
    DeleteObject(pen);

    DrawBitmap(dc, logo_, 12, 14, 36, 36);

    if (!active_) {
        DrawTextW2(dc, L"Bağlantı sona erdi", RECT{58, 14, w - 12, 40}, kText, fTitle_);
        DrawTextW2(dc, endNote_, RECT{58, 42, w - 12, 90}, kDim, fSmall_, DT_LEFT | DT_WORDBREAK);
        panicRc_ = RECT{0, 0, 0, 0};
        return;
    }

    // nabiz atan durum noktasi (canli baglanti gostergesi)
    {
        NxGdipEnsure();
        Gdiplus::Graphics g(dc);
        g.SetSmoothingMode(Gdiplus::SmoothingModeAntiAlias);
        float ph = (float)(GetTickCount() % 1500) / 1500.f;
        COLORREF dotc = god ? RGB(255, 90, 90) : kGood;
        Gdiplus::Pen ring(GC(dotc, (int)((1.f - ph) * 170)), 1.5f);
        float rr = 5.f + ph * 8.f;
        g.DrawEllipse(&ring, 66.f - rr, 23.f - rr, rr * 2, rr * 2);
        FillRounded(g, dotc, 255, 61.f, 18.f, 10.f, 10.f, 5.f);
    }
    std::wstring title = god ? admin_ + L" — GOD MODE: tam erişimde" : admin_ + L" size bağlandı";
    DrawTextW2(dc, title, RECT{80, 12, w - 100, 34}, god ? RGB(255, 140, 140) : kText, fTitle_);
    DWORD secs = (GetTickCount() - startAt_) / 1000;
    wchar_t line[200];
    swprintf(line, 200, L"%ls · süre %02lu:%02lu", ip_.c_str(), secs / 60, secs % 60);
    DrawTextW2(dc, line, RECT{80, 34, w - 100, 52}, kDim, fSmall_);

    if (god) swprintf(line, 200, L"TÜM YETKİLER AÇIK · kalan %02d:%02d · kapat: klavyede 1-2-3", godLeft_ / 60, godLeft_ % 60);
    else swprintf(line, 200, L"Aktif yetki: %d · Risk %%%d (%ls)", count_, risk_, risk_ >= 80 ? L"Kritik" : risk_ >= 55 ? L"Yüksek" : risk_ >= 25 ? L"Orta" : L"Düşük");
    DrawTextW2(dc, line, RECT{14, 60, w - 14, 78}, god ? RGB(255, 170, 170) : kText, fSmall_);
    riskShown_ += ((god ? 100.f : (float)risk_) - riskShown_) * 0.25f;  // yumusak dolum
    DrawRiskBar(dc, RECT{14, 80, w - 14, 86}, (int)(riskShown_ + 0.5f));

    // bildirim satiri
    std::wstring t = toast_;
    if (camMic_) t = L"● KAMERA / MİKROFON AKTİF";
    bool showToast = camMic_ || (!toast_.empty() && GetTickCount() - toastAt_ < 6000);
    if (showToast) {
        COLORREF c = camMic_ || toastLevel_ == 2 ? kBad : toastLevel_ == 1 ? kWarn : kAccent;
        DrawTextW2(dc, t, RECT{14, 92, w - 120, 118}, c, fSmall_, DT_LEFT | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS);
    }

    // PANIK dugmesi
    panicRc_ = RECT{w - 104, h - 38, w - 12, h - 10};
    HBRUSH br = CreateSolidBrush(RGB(200, 30, 36));
    HGDIOBJ ob2 = SelectObject(dc, br);
    HPEN np = CreatePen(PS_SOLID, 1, RGB(255, 120, 120));
    HGDIOBJ op2 = SelectObject(dc, np);
    RoundRect(dc, panicRc_.left, panicRc_.top, panicRc_.right, panicRc_.bottom, 10, 10);
    SelectObject(dc, ob2); SelectObject(dc, op2);
    DeleteObject(br); DeleteObject(np);
    DrawTextW2(dc, L"PANİK", panicRc_, RGB(255, 255, 255), fBtn_, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
}

}  // namespace nx
