// NEXORA - animasyonlu arayuz bilesenleri (Win32 + GDI+, harici kutuphane yok)
//   NxButton : yumusak hover/basma animasyonlu, yuvarlak kose, parlama halkali dugme
//   NxToggle : kayan dugmeli anahtar (BM_GETCHECK / BM_SETCHECK ile checkbox gibi kullanilir)
//   Ease*    : yumusatma fonksiyonlari ; Lerp* : renk/sayi ara degeri
// MakeCtl (uiutil.h) BUTTON istenince otomatik bunlari olusturur; cagri yerlerini degistirmek gerekmez.
#pragma once
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#include <objbase.h>
#include <objidl.h>
#include <ole2.h>

#include <algorithm>
#include <cmath>
#include <string>
using std::max;
using std::min;
#include <gdiplus.h>

namespace nx {

// ---- Dugme stil bitleri (pencere sinifina ozel dusuk 16 bit) ----
enum : DWORD { NXB_PRIMARY = 0x0001, NXB_DANGER = 0x0002, NXB_GHOST = 0x0004, NXB_TOGGLE = 0x0008 };

// ---- Renk paleti: her sekme, kart ve dugme kendi rengini tasir ----
constexpr COLORREF kPalette[6] = {RGB(56, 189, 248), RGB(167, 139, 250), RGB(52, 211, 153), RGB(251, 191, 36), RGB(244, 114, 182), RGB(251, 146, 60)};
inline COLORREF PaletteColor(int i) { return kPalette[((i % 6) + 6) % 6]; }

inline float EaseOutCubic(float t) { t = std::max(0.f, std::min(1.f, t)); float u = 1.f - t; return 1.f - u * u * u; }
inline float EaseInOut(float t) { t = std::max(0.f, std::min(1.f, t)); return t < 0.5f ? 2.f * t * t : 1.f - std::pow(-2.f * t + 2.f, 2.f) / 2.f; }
inline float EaseOutBack(float t) {
    t = std::max(0.f, std::min(1.f, t));
    const float c1 = 1.70158f, c3 = c1 + 1.f;
    return 1.f + c3 * std::pow(t - 1.f, 3.f) + c1 * std::pow(t - 1.f, 2.f);
}
inline float LerpF(float a, float b, float t) { return a + (b - a) * t; }
inline COLORREF LerpColor(COLORREF a, COLORREF b, float t) {
    t = std::max(0.f, std::min(1.f, t));
    return RGB((int)LerpF((float)GetRValue(a), (float)GetRValue(b), t), (int)LerpF((float)GetGValue(a), (float)GetGValue(b), t),
               (int)LerpF((float)GetBValue(a), (float)GetBValue(b), t));
}

// Kayan konum (0..n) icin paletten yumusak gecisli renk
inline COLORREF PalettePos(float pos) {
    if (pos < 0.f) pos = 0.f;
    int i = (int)pos;
    float f = pos - (float)i;
    return LerpColor(PaletteColor(i), PaletteColor(i + 1), f);
}

// ---- GDI+ yardimcilari ----
inline void NxGdipEnsure() {
    static ULONG_PTR tok = 0;
    if (!tok) {
        Gdiplus::GdiplusStartupInput in;
        Gdiplus::GdiplusStartup(&tok, &in, nullptr);
    }
}
inline Gdiplus::Color GC(COLORREF c, int a = 255) { return Gdiplus::Color((BYTE)a, GetRValue(c), GetGValue(c), GetBValue(c)); }

inline void RoundedPath(Gdiplus::GraphicsPath& p, float x, float y, float w, float h, float r) {
    float d = r * 2.f;
    if (d > w) d = w;
    if (d > h) d = h;
    p.AddArc(x, y, d, d, 180, 90);
    p.AddArc(x + w - d, y, d, d, 270, 90);
    p.AddArc(x + w - d, y + h - d, d, d, 0, 90);
    p.AddArc(x, y + h - d, d, d, 90, 90);
    p.CloseFigure();
}
inline void FillRounded(Gdiplus::Graphics& g, COLORREF c, int alpha, float x, float y, float w, float h, float r) {
    Gdiplus::GraphicsPath p;
    RoundedPath(p, x, y, w, h, r);
    Gdiplus::SolidBrush b(GC(c, alpha));
    g.FillPath(&b, &p);
}
inline void StrokeRounded(Gdiplus::Graphics& g, COLORREF c, int alpha, float x, float y, float w, float h, float r, float pw = 1.f) {
    Gdiplus::GraphicsPath p;
    RoundedPath(p, x, y, w, h, r);
    Gdiplus::Pen pen(GC(c, alpha), pw);
    g.DrawPath(&pen, &p);
}

// Ust pencereye "NxBg" ozelligi ile koseler icin arka plan rengi verilebilir (varsayilan kBg).
inline void SetNxBackground(HWND parent, COLORREF c) { SetPropW(parent, L"NxBg", (HANDLE)(ULONG_PTR)(c + 1)); }
inline COLORREF NxBgOf(HWND wnd, COLORREF def) {  // wnd'nin kendi "NxBg" ozelligi, yoksa def
    HANDLE h = GetPropW(wnd, L"NxBg");
    return h ? (COLORREF)((ULONG_PTR)h - 1) : def;
}

// ======================================================================= NxButton / NxToggle
namespace detail {

struct BtnState {
    float hover = 0, press = 0, knob = 0, glow = 0;
    bool over = false, down = false, check = false, focus = false, timer = false;
    DWORD style = 0;
    HFONT font = nullptr;
};

constexpr UINT_PTR kTimerId = 77;
constexpr COLORREF kBtnBg = RGB(14, 17, 24);
constexpr COLORREF kBtnFace = RGB(30, 37, 52);
constexpr COLORREF kBtnLine = RGB(58, 70, 96);
constexpr COLORREF kBtnText = RGB(226, 232, 244);
constexpr COLORREF kBtnDim = RGB(110, 120, 140);
constexpr COLORREF kBtnAccent = RGB(56, 189, 248);
constexpr COLORREF kBtnDanger = RGB(220, 38, 38);
constexpr COLORREF kBtnGood = RGB(52, 211, 153);

inline void StartAnim(HWND h, BtnState* s) {
    if (!s->timer) { SetTimer(h, kTimerId, 15, nullptr); s->timer = true; }
}

inline void PaintButton(HWND h, HDC target, BtnState* s) {
    RECT rc;
    GetClientRect(h, &rc);
    int W_ = rc.right, H_ = rc.bottom;
    if (W_ <= 0 || H_ <= 0) return;
    HDC mem = CreateCompatibleDC(target);
    HBITMAP bmp = CreateCompatibleBitmap(target, W_, H_);
    HGDIOBJ oldB = SelectObject(mem, bmp);
    HWND parent = GetParent(h);
    HBRUSH bg = CreateSolidBrush(NxBgOf(h, NxBgOf(parent, kBtnBg)));
    FillRect(mem, &rc, bg);
    DeleteObject(bg);

    bool enabled = IsWindowEnabled(h) != 0;
    wchar_t txt[256] = L"";
    GetWindowTextW(h, txt, 255);

    {
        Gdiplus::Graphics g(mem);
        g.SetSmoothingMode(Gdiplus::SmoothingModeAntiAlias);
        g.SetTextRenderingHint(Gdiplus::TextRenderingHintClearTypeGridFit);

        if (s->style & NXB_TOGGLE) {
            // ---- anahtar ----
            float tw = 42.f, th = 22.f, ty = (H_ - th) / 2.f;
            float k = EaseOutBack(s->knob);
            COLORREF off = RGB(52, 62, 86);
            COLORREF on = PaletteColor(GetDlgCtrlID(h));
            COLORREF track = LerpColor(off, on, std::max(0.f, std::min(1.f, s->knob)));
            if (!enabled) track = LerpColor(track, kBtnBg, 0.6f);
            if (s->hover > 0.01f) FillRounded(g, on, (int)(40 * s->hover), -2, ty - 2, tw + 4, th + 4, th / 2 + 2);
            FillRounded(g, track, 255, 0, ty, tw, th, th / 2);
            float kx = 3.f + (tw - th) * k;
            FillRounded(g, RGB(0, 0, 0), 50, kx, ty + 3.f, th - 4, th - 4, (th - 4) / 2);  // golge
            FillRounded(g, RGB(245, 248, 255), 255, kx, ty + 2.f, th - 4, th - 4, (th - 4) / 2);
            if (s->focus) StrokeRounded(g, kBtnAccent, 200, -1, ty - 1, tw + 2, th + 2, th / 2 + 1, 1.5f);
            RECT tr{(int)tw + 12, 0, W_, H_};
            SetBkMode(mem, TRANSPARENT);
            SetTextColor(mem, enabled ? kBtnText : kBtnDim);
            if (s->font) SelectObject(mem, s->font);
            DrawTextW(mem, txt, -1, &tr, DT_LEFT | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS);
        } else {
            // ---- dugme ----
            COLORREF face = kBtnFace, edge = kBtnLine, fg = kBtnText;
            COLORREF accent = PaletteColor(GetDlgCtrlID(h));  // her dugmenin kendi rengi
            if (s->style & NXB_DANGER) accent = kBtnDanger;
            float hv = s->hover, pr = s->press;
            if (s->style & (NXB_PRIMARY | NXB_DANGER)) {
                COLORREF base = (s->style & NXB_DANGER) ? kBtnDanger : accent;
                face = LerpColor(base, RGB(255, 255, 255), 0.18f * hv);
                face = LerpColor(face, RGB(0, 0, 0), 0.25f * pr);
                edge = LerpColor(face, RGB(255, 255, 255), 0.25f);
                fg = (s->style & NXB_DANGER) ? RGB(255, 255, 255) : RGB(6, 18, 30);
            } else if (s->style & NXB_GHOST) {
                face = LerpColor(kBtnBg, kBtnFace, 0.4f + 0.6f * hv);
                edge = LerpColor(kBtnLine, accent, hv);
                fg = LerpColor(RGB(170, 182, 206), kBtnText, hv);
            } else {
                face = LerpColor(kBtnFace, RGB(44, 54, 76), hv);
                face = LerpColor(face, RGB(20, 25, 36), 0.5f * pr);
                edge = LerpColor(kBtnLine, accent, hv);
            }
            if (!enabled) {
                face = LerpColor(face, kBtnBg, 0.55f);
                edge = LerpColor(edge, kBtnBg, 0.55f);
                fg = kBtnDim;
            }
            float inset = 2.f;
            float x = inset, y = inset, w = W_ - inset * 2, h2 = H_ - inset * 2;
            float r = 9.f;
            float dy = pr * 1.f;  // basinca 1 px asagi
            // parlama halkasi
            if (enabled && hv > 0.01f && (s->style & (NXB_PRIMARY | NXB_DANGER)))
                for (int i = 3; i >= 1; --i) FillRounded(g, accent, (int)(22 * hv / i), x - i * 1.5f, y - i * 1.5f + dy, w + i * 3.f, h2 + i * 3.f, r + i * 1.5f);
            // golge
            if (enabled) FillRounded(g, RGB(0, 0, 0), (int)(70 * (1.f - pr * 0.6f)), x, y + 2.f, w, h2, r);
            // govde (hafif dikey degrade)
            {
                Gdiplus::GraphicsPath p;
                RoundedPath(p, x, y + dy, w, h2, r);
                bool prim = (s->style & (NXB_PRIMARY | NXB_DANGER)) != 0;
                COLORREF c2 = prim ? LerpColor(face, PaletteColor(GetDlgCtrlID(h) + 1), 0.55f) : LerpColor(face, accent, 0.10f + 0.12f * hv);
                Gdiplus::LinearGradientBrush lb(Gdiplus::PointF(x, y), Gdiplus::PointF(x + w, y + h2),
                                                GC(LerpColor(face, RGB(255, 255, 255), 0.08f)), GC(LerpColor(c2, RGB(0, 0, 0), 0.10f)));
                g.FillPath(&lb, &p);
            }
            StrokeRounded(g, edge, 255, x, y + dy, w, h2, r, 1.f);
            if (s->focus) StrokeRounded(g, kBtnAccent, 180, x + 3, y + 3 + dy, w - 6, h2 - 6, r - 3, 1.f);
            RECT tr{4, (int)dy, W_ - 4, H_ + (int)dy};
            SetBkMode(mem, TRANSPARENT);
            SetTextColor(mem, fg);
            if (s->font) SelectObject(mem, s->font);
            DrawTextW(mem, txt, -1, &tr, DT_CENTER | DT_VCENTER | DT_SINGLELINE | DT_END_ELLIPSIS);
        }
    }
    BitBlt(target, 0, 0, W_, H_, mem, 0, 0, SRCCOPY);
    SelectObject(mem, oldB);
    DeleteObject(bmp);
    DeleteDC(mem);
}

inline void Click(HWND h, BtnState* s) {
    if (s->style & NXB_TOGGLE) {
        s->check = !s->check;
        StartAnim(h, s);
    }
    HWND p = GetParent(h);
    if (p) SendMessageW(p, WM_COMMAND, MAKEWPARAM((WORD)GetDlgCtrlID(h), BN_CLICKED), (LPARAM)h);
    InvalidateRect(h, nullptr, FALSE);
}

inline LRESULT CALLBACK BtnProc(HWND h, UINT m, WPARAM w, LPARAM l) {
    BtnState* s = (BtnState*)GetWindowLongPtrW(h, GWLP_USERDATA);
    switch (m) {
        case WM_NCCREATE: {
            s = new BtnState();
            auto* cs = (CREATESTRUCTW*)l;
            s->style = (DWORD)(cs->style & 0xFFFF);
            SetWindowLongPtrW(h, GWLP_USERDATA, (LONG_PTR)s);
            return DefWindowProcW(h, m, w, l);  // pencere yazısını (düğme etiketi) saklar; bu çağrı olmazsa etiketler boş kalır
        }
        case WM_NCDESTROY:
            delete s;
            SetWindowLongPtrW(h, GWLP_USERDATA, 0);
            return 0;
        case WM_ERASEBKGND: return 1;
        case WM_SETFONT: if (s) { s->font = (HFONT)w; InvalidateRect(h, nullptr, FALSE); } return 0;
        case WM_GETFONT: return s ? (LRESULT)s->font : 0;
        case WM_SETTEXT: { LRESULT r = DefWindowProcW(h, m, w, l); InvalidateRect(h, nullptr, FALSE); return r; }
        case WM_ENABLE: InvalidateRect(h, nullptr, FALSE); return 0;
        case WM_GETDLGCODE: return DLGC_BUTTON | ((s && (s->style & NXB_PRIMARY)) ? DLGC_DEFPUSHBUTTON : DLGC_UNDEFPUSHBUTTON);
        case BM_GETCHECK: return (s && s->check) ? BST_CHECKED : BST_UNCHECKED;
        case BM_SETCHECK:
            if (s) { s->check = (w == BST_CHECKED); if (s->style & NXB_TOGGLE) { s->knob = s->check ? 1.f : 0.f; } InvalidateRect(h, nullptr, FALSE); }
            return 0;
        case WM_MOUSEMOVE:
            if (s && !s->over) {
                s->over = true;
                TRACKMOUSEEVENT t{sizeof t, TME_LEAVE, h, 0};
                TrackMouseEvent(&t);
                StartAnim(h, s);
            }
            return 0;
        case WM_MOUSELEAVE:
            if (s) { s->over = false; StartAnim(h, s); }
            return 0;
        case WM_LBUTTONDOWN:
        case WM_LBUTTONDBLCLK:
            if (s && IsWindowEnabled(h)) { s->down = true; SetCapture(h); SetFocus(h); StartAnim(h, s); }
            return 0;
        case WM_LBUTTONUP:
            if (s && s->down) {
                s->down = false;
                ReleaseCapture();
                POINT pt{(short)LOWORD(l), (short)HIWORD(l)};
                RECT rc;
                GetClientRect(h, &rc);
                StartAnim(h, s);
                if (PtInRect(&rc, pt) && IsWindowEnabled(h)) Click(h, s);
            }
            return 0;
        case WM_KEYDOWN:
            if (s && (w == VK_SPACE || w == VK_RETURN) && IsWindowEnabled(h)) { s->press = 1; StartAnim(h, s); }
            return 0;
        case WM_KEYUP:
            if (s && (w == VK_SPACE || w == VK_RETURN) && IsWindowEnabled(h)) { StartAnim(h, s); Click(h, s); }
            return 0;
        case WM_SETFOCUS: if (s) { s->focus = true; InvalidateRect(h, nullptr, FALSE); } return 0;
        case WM_KILLFOCUS: if (s) { s->focus = false; s->down = false; InvalidateRect(h, nullptr, FALSE); } return 0;
        case WM_TIMER:
            if (s && w == kTimerId) {
                float th = s->over ? 1.f : 0.f;
                float tp = s->down ? 1.f : 0.f;
                float tk = s->check ? 1.f : 0.f;
                s->hover += (th - s->hover) * 0.28f;
                s->press += (tp - s->press) * 0.45f;
                s->knob += (tk - s->knob) * 0.22f;
                bool settled = std::fabs(th - s->hover) < 0.01f && std::fabs(tp - s->press) < 0.01f && std::fabs(tk - s->knob) < 0.01f;
                if (settled) {
                    s->hover = th; s->press = tp; s->knob = tk;
                    KillTimer(h, kTimerId);
                    s->timer = false;
                }
                InvalidateRect(h, nullptr, FALSE);
            }
            return 0;
        case WM_PAINT: {
            PAINTSTRUCT ps;
            HDC dc = BeginPaint(h, &ps);
            if (s) PaintButton(h, dc, s);
            EndPaint(h, &ps);
            return 0;
        }
        case WM_PRINTCLIENT:
            if (s) PaintButton(h, (HDC)w, s);
            return 0;
    }
    return DefWindowProcW(h, m, w, l);
}

inline void RegisterClasses() {
    static bool done = false;
    if (done) return;
    done = true;
    NxGdipEnsure();
    WNDCLASSEXW wc{sizeof wc};
    wc.style = CS_DBLCLKS;
    wc.lpfnWndProc = BtnProc;
    wc.hInstance = GetModuleHandleW(nullptr);
    wc.hCursor = LoadCursorW(nullptr, IDC_HAND);
    wc.lpszClassName = L"NxButton";
    RegisterClassExW(&wc);
}

}  // namespace detail

// BUTTON istegini NxButton'a cevirir (uiutil.h MakeCtl icinden cagrilir). Donus: olusturulan pencere veya nullptr (BUTTON degilse).
inline HWND TryMakeNxButton(HWND parent, const wchar_t* cls, const wchar_t* text, DWORD style, int x, int y, int w, int h, int id) {
    if (_wcsicmp(cls, L"BUTTON") != 0) return nullptr;
    DWORD type = style & 0xF;
    bool toggle = (type == BS_AUTOCHECKBOX || type == BS_CHECKBOX);
    bool push = (type == BS_PUSHBUTTON || type == BS_DEFPUSHBUTTON);
    if (!toggle && !push) return nullptr;
    detail::RegisterClasses();
    DWORD cs = 0;
    std::wstring t = text ? text : L"";
    if (toggle) cs |= NXB_TOGGLE;
    else {
        if (type == BS_DEFPUSHBUTTON) cs |= NXB_PRIMARY;
        if (t.find(L"PANİK") != std::wstring::npos || t.find(L"GOD MODE") != std::wstring::npos) cs = (cs & ~NXB_PRIMARY) | NXB_DANGER;
        else if (t.find(L"Reddet") != std::wstring::npos || t.find(L"kes") != std::wstring::npos || t.find(L"temizle") != std::wstring::npos) cs |= NXB_GHOST;
        else if (t.find(L"Bağlan") == 0 || t.find(L"başlat") != std::wstring::npos || t.find(L"izin") != std::wstring::npos || t.find(L"İzin") != std::wstring::npos ||
                 t.find(L"kaydet") != std::wstring::npos || t.find(L"iste") != std::wstring::npos)
            cs |= NXB_PRIMARY;
    }
    DWORD extra = style & ~0xFFFFu;  // WS_DISABLED, WS_TABSTOP vb.
    return CreateWindowExW(0, L"NxButton", t.c_str(), WS_CHILD | WS_VISIBLE | WS_TABSTOP | extra | cs, x, y, w, h, parent, (HMENU)(INT_PTR)id,
                           GetModuleHandleW(nullptr), nullptr);
}

// ---- Baslik efektleri: kayan isik seridi + logo etrafinda nabiz halkalari ----
inline void DrawHeaderFx(HDC dc, int w, int h, int logoCx, int logoCy, COLORREF accent, bool active) {
    COLORREF accent2 = LerpColor(accent, PaletteColor(1), 0.7f);  // ikinci renk: mor
    NxGdipEnsure();
    Gdiplus::Graphics g(dc);
    g.SetSmoothingMode(Gdiplus::SmoothingModeAntiAlias);
    g.SetClip(Gdiplus::Rect(0, 0, w, h));
    DWORD t = GetTickCount();
    float phase = (float)(t % 6000) / 6000.f;
    float cx = -240.f + phase * ((float)w + 480.f);
    {   // isik seridi (iki yari: saydam->parlak, parlak->saydam)
        Gdiplus::LinearGradientBrush l1(Gdiplus::PointF(cx - 200, 0), Gdiplus::PointF(cx, 0), GC(accent2, 0), GC(accent, active ? 60 : 40));
        g.FillRectangle(&l1, cx - 200, 0.f, 200.f, (float)h);
        Gdiplus::LinearGradientBrush l2(Gdiplus::PointF(cx, 0), Gdiplus::PointF(cx + 200, 0), GC(accent, active ? 60 : 40), GC(accent2, 0));
        g.FillRectangle(&l2, cx, 0.f, 200.f, (float)h);
    }
    for (int k = 0; k < 2; ++k) {  // nabiz halkalari
        float p = std::fmod((float)(t % 2400) / 2400.f + k * 0.5f, 1.f);
        float r = 30.f + EaseOutCubic(p) * 20.f;
        int al = (int)((1.f - p) * (active ? 120 : 55));
        Gdiplus::Pen pen(GC(k ? accent2 : accent, al), 1.6f);
        g.DrawEllipse(&pen, (float)logoCx - r, (float)logoCy - r, r * 2, r * 2);
    }
    {   // alt kenar parlamasi
        Gdiplus::LinearGradientBrush lb(Gdiplus::PointF(0, 0), Gdiplus::PointF((float)w, 0), GC(accent, 0), GC(accent, 0));
        Gdiplus::Color cols[3] = {GC(accent2, 0), GC(LerpColor(accent, accent2, phase), active ? 220 : 140), GC(accent, 0)};
        Gdiplus::REAL pos[3] = {0.f, std::min(0.98f, std::max(0.02f, phase)), 1.f};
        lb.SetInterpolationColors(cols, pos, 3);
        g.FillRectangle(&lb, 0.f, (float)h - 2.f, (float)w, 2.f);
    }
}

// ---- Kayan sekme cizgisi icin yumusak ilerleme ----
inline void AnimStep(float& cur, float target, float k = 0.25f) {
    cur += (target - cur) * k;
    if (std::fabs(target - cur) < 0.005f) cur = target;
}

}  // namespace nx
