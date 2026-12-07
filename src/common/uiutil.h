// NEXORA - ortak Win32 arayuz yardimcilari (tema, yazi tipi, resim yukleme, metin donusumu)
#pragma once
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>
#include <commctrl.h>

#include <algorithm>
#include <string>
#include <vector>

#include "nxui.h"

namespace nx {

// ---- Tema (koyu, kurumsal) ----
constexpr COLORREF kBg      = RGB(14, 17, 24);
constexpr COLORREF kPanel   = RGB(22, 27, 38);
constexpr COLORREF kPanel2  = RGB(30, 37, 52);
constexpr COLORREF kLine    = RGB(48, 58, 80);
constexpr COLORREF kText    = RGB(226, 232, 244);
constexpr COLORREF kDim     = RGB(142, 154, 178);
constexpr COLORREF kAccent  = RGB(56, 189, 248);   // camgobegi
constexpr COLORREF kGood    = RGB(52, 211, 153);
constexpr COLORREF kWarn    = RGB(251, 191, 36);
constexpr COLORREF kBad     = RGB(248, 81, 73);
constexpr COLORREF kGod     = RGB(220, 38, 38);

inline std::wstring W(const std::string& s) {  // UTF-8 -> UTF-16
    if (s.empty()) return L"";
    int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), nullptr, 0);
    std::wstring w(n, 0);
    MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), &w[0], n);
    return w;
}
inline std::string U8(const std::wstring& w) {  // UTF-16 -> UTF-8
    if (w.empty()) return "";
    int n = WideCharToMultiByte(CP_UTF8, 0, w.data(), (int)w.size(), nullptr, 0, nullptr, nullptr);
    std::string s(n, 0);
    WideCharToMultiByte(CP_UTF8, 0, w.data(), (int)w.size(), &s[0], n, nullptr, nullptr);
    return s;
}

inline std::wstring ExeDir() {
    wchar_t p[MAX_PATH];
    GetModuleFileNameW(nullptr, p, MAX_PATH);
    std::wstring s = p;
    return s.substr(0, s.find_last_of(L"\\/") + 1);
}

inline HFONT MakeFont(int px, bool bold = false, const wchar_t* face = L"Segoe UI") {
    return CreateFontW(-px, 0, 0, 0, bold ? FW_SEMIBOLD : FW_NORMAL, FALSE, FALSE, FALSE, DEFAULT_CHARSET,
                       OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, DEFAULT_PITCH, face);
}

// assets\ klasorunden BMP yukle (yoksa nullptr; program yine calisir)
inline HBITMAP LoadAsset(const wchar_t* name) {
    std::wstring p = ExeDir() + L"assets\\" + name;
    return (HBITMAP)LoadImageW(nullptr, p.c_str(), IMAGE_BITMAP, 0, 0, LR_LOADFROMFILE | LR_CREATEDIBSECTION);
}
inline HICON LoadAssetIcon(const wchar_t* name, int size) {
    std::wstring p = ExeDir() + L"assets\\" + name;
    return (HICON)LoadImageW(nullptr, p.c_str(), IMAGE_ICON, size, size, LR_LOADFROMFILE);
}

inline void DrawBitmap(HDC dc, HBITMAP bmp, int x, int y, int w, int h) {
    if (!bmp) return;
    HDC mem = CreateCompatibleDC(dc);
    HGDIOBJ old = SelectObject(mem, bmp);
    BITMAP bm;
    GetObject(bmp, sizeof bm, &bm);
    SetStretchBltMode(dc, HALFTONE);
    StretchBlt(dc, x, y, w, h, mem, 0, 0, bm.bmWidth, bm.bmHeight, SRCCOPY);
    SelectObject(mem, old);
    DeleteDC(mem);
}

// Doku ile doldur (dosemek)
inline void TileBitmap(HDC dc, HBITMAP bmp, const RECT& r) {
    if (!bmp) return;
    BITMAP bm;
    GetObject(bmp, sizeof bm, &bm);
    HDC mem = CreateCompatibleDC(dc);
    HGDIOBJ old = SelectObject(mem, bmp);
    for (int y = r.top; y < r.bottom; y += bm.bmHeight)
        for (int x = r.left; x < r.right; x += bm.bmWidth)
            BitBlt(dc, x, y, std::min<int>(bm.bmWidth, r.right - x), std::min<int>(bm.bmHeight, r.bottom - y), mem, 0, 0, SRCCOPY);
    SelectObject(mem, old);
    DeleteDC(mem);
}

inline void FillRectColor(HDC dc, const RECT& r, COLORREF c) {
    HBRUSH b = CreateSolidBrush(c);
    FillRect(dc, &r, b);
    DeleteObject(b);
}

inline void DrawTextW2(HDC dc, const std::wstring& s, RECT r, COLORREF c, HFONT f, UINT fmt = DT_LEFT | DT_VCENTER | DT_SINGLELINE) {
    HGDIOBJ old = SelectObject(dc, f);
    SetBkMode(dc, TRANSPARENT);
    SetTextColor(dc, c);
    DrawTextW(dc, s.c_str(), -1, &r, fmt);
    SelectObject(dc, old);
}

inline COLORREF RiskColor(int risk) {
    if (risk >= 80) return kBad;
    if (risk >= 55) return RGB(251, 146, 60);
    if (risk >= 25) return kWarn;
    return kGood;
}

// Risk cubugu: dolu kisim yesil -> sari -> turuncu -> kirmizi renk gecisi
inline COLORREF RiskGradient(float f) {  // f: 0..1
    if (f < 0.35f) return LerpColor(RGB(52, 211, 153), RGB(251, 191, 36), f / 0.35f);
    if (f < 0.65f) return LerpColor(RGB(251, 191, 36), RGB(251, 146, 60), (f - 0.35f) / 0.30f);
    return LerpColor(RGB(251, 146, 60), RGB(248, 81, 73), (f - 0.65f) / 0.35f);
}
inline void DrawRiskBar(HDC dc, RECT r, int risk) {
    FillRectColor(dc, r, kPanel2);
    int total = r.right - r.left;
    int fill = total * std::max(0, std::min(100, risk)) / 100;
    for (int x = 0; x < fill; x += 2) {
        RECT s{r.left + x, r.top, std::min<int>(r.left + x + 2, r.left + fill), r.bottom};
        FillRectColor(dc, s, RiskGradient(total > 0 ? (float)x / (float)total : 0.f));
    }
}

inline std::wstring Utf8Trunc(const std::string& s, size_t n) {
    std::wstring w = W(s);
    if (w.size() > n) w = w.substr(0, n - 1) + L"…";
    return w;
}

inline std::wstring GetText(HWND h) {
    int n = GetWindowTextLengthW(h);
    std::wstring s(n + 1, 0);
    GetWindowTextW(h, &s[0], n + 1);
    s.resize(n);
    return s;
}

// Kategori simge seridi (assets\cats_24.bmp: 24x24 x kategori sayisi). Yoksa nullptr; liste simgesiz calisir.
inline HIMAGELIST LoadCategoryImages() {
    HBITMAP bmp = LoadAsset(L"cats_24.bmp");
    if (!bmp) return nullptr;
    HIMAGELIST il = ImageList_Create(24, 24, ILC_COLOR24, 32, 0);
    if (il) ImageList_Add(il, bmp, nullptr);
    DeleteObject(bmp);
    return il;
}

inline HWND MakeCtl(HWND parent, const wchar_t* cls, const wchar_t* text, DWORD style, int x, int y, int w, int h, int id, HFONT font, DWORD ex = 0) {
    // BUTTON istekleri animasyonlu NxButton / NxToggle olur (nxui.h)
    if (HWND nb = TryMakeNxButton(parent, cls, text, style, x, y, w, h, id)) {
        if (font) SendMessageW(nb, WM_SETFONT, (WPARAM)font, TRUE);
        return nb;
    }
    HWND c = CreateWindowExW(ex, cls, text, WS_CHILD | WS_VISIBLE | style, x, y, w, h, parent, (HMENU)(INT_PTR)id, GetModuleHandleW(nullptr), nullptr);
    if (font) SendMessageW(c, WM_SETFONT, (WPARAM)font, TRUE);
    return c;
}

}  // namespace nx
