// NEXORA Host - sabit, seffaf bilgi paneli ("X size baglandi") + PANIK dugmesi
// Uzak taraf bu paneli gizleyemez, kapatamaz, ona tiklayamaz (girdi enjeksiyonu engellidir).
#pragma once
#include <windows.h>

#include <mutex>
#include <string>

namespace nx {

constexpr UINT WM_NX_PANIC = WM_APP + 100;  // ana pencereye gonderilir

class Overlay {
public:
    bool create(HINSTANCE hi, HWND mainWnd);
    void destroy();
    void setStyle(int position, int opacity);
    void sessionStart(const std::string& adminName, const std::string& ip);
    void sessionEnd(const std::string& note);
    void update(int activeCount, int risk, bool god, int godSecondsLeft);
    void toast(const std::string& text, int level);  // 0 bilgi, 1 uyari, 2 kritik
    void setCamMicWarning(bool on);
    HWND hwnd() const { return hw_; }

private:
    static LRESULT CALLBACK Proc(HWND, UINT, WPARAM, LPARAM);
    LRESULT onMsg(HWND, UINT, WPARAM, LPARAM);
    void paint(HDC dc, int w, int h);
    void place();
    HWND hw_ = nullptr, main_ = nullptr;
    int pos_ = 0, opacity_ = 225;
    std::mutex mu_;
    bool active_ = false, god_ = false, camMic_ = false;
    std::wstring admin_, ip_, toast_, endNote_;
    int toastLevel_ = 0;
    DWORD toastAt_ = 0, startAt_ = 0, endShownAt_ = 0;
    int count_ = 0, risk_ = 0, godLeft_ = 0;
    RECT panicRc_{};
    // animasyon
    bool animPending_ = false;
    DWORD animStart_ = 0;
    int baseX_ = 0, baseY_ = 0;
    float riskShown_ = 0.f;
    HBITMAP tex_ = nullptr, logo_ = nullptr;
    HFONT fTitle_ = nullptr, fSmall_ = nullptr, fBtn_ = nullptr;
};

}  // namespace nx
