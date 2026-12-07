// NEXORA Host - ayarlar (nexora_host.ini, exe yaninda)
#pragma once
#include <windows.h>

#include <set>
#include <sstream>
#include <string>

#include "../common/uiutil.h"

namespace nx {

struct HostSettings {
    int port = 47731;
    int overlayPos = 0;        // 0 sag-ust,1 sol-ust,2 sag-alt,3 sol-alt,4 ust-orta,5 alt-orta,6 sag-orta,7 sol-orta
    int overlayOpacity = 225;  // 120..255 (alt sinir: panel asla gizlenemez)
    bool allowGod = false;     // God Mode varsayilan KAPALI
    bool beep = true;
    int maxSessionMin = 120;   // 0 = sinirsiz
    std::string allowedIps;    // virgulle ayrilmis; bos = herkes (kod yine gerekli)
    std::set<int> neverAllow;  // "asla izin verme" yetki id'leri
    bool autoListen = true;
    bool stopListenAfterPanic = true;
    bool askEveryAction = false;  // paranoyak mod: her islem tek seferlik onay ister
    bool toastOnUse = true;       // her yetki kullanimi ekranda kisa bildirim
};

inline std::wstring IniPath() { return ExeDir() + L"nexora_host.ini"; }

inline void LoadSettings(HostSettings& s) {
    std::wstring p = IniPath();
    auto gi = [&](const wchar_t* k, int d) { return (int)GetPrivateProfileIntW(L"host", k, d, p.c_str()); };
    s.port = gi(L"port", 47731);
    s.overlayPos = gi(L"overlayPos", 0);
    s.overlayOpacity = std::max(120, std::min(255, gi(L"overlayOpacity", 225)));
    s.allowGod = gi(L"allowGod", 0) != 0;
    s.beep = gi(L"beep", 1) != 0;
    s.maxSessionMin = gi(L"maxSessionMin", 120);
    s.autoListen = gi(L"autoListen", 1) != 0;
    s.stopListenAfterPanic = gi(L"stopListenAfterPanic", 1) != 0;
    s.askEveryAction = gi(L"askEveryAction", 0) != 0;
    s.toastOnUse = gi(L"toastOnUse", 1) != 0;
    wchar_t buf[1024];
    GetPrivateProfileStringW(L"host", L"allowedIps", L"", buf, 1024, p.c_str());
    s.allowedIps = U8(buf);
    GetPrivateProfileStringW(L"host", L"neverAllow", L"", buf, 1024, p.c_str());
    s.neverAllow.clear();
    std::stringstream ss(U8(buf));
    std::string tok;
    while (std::getline(ss, tok, ',')) if (!tok.empty()) s.neverAllow.insert(atoi(tok.c_str()));
}

inline void SaveSettings(const HostSettings& s) {
    std::wstring p = IniPath();
    auto wi = [&](const wchar_t* k, int v) { WritePrivateProfileStringW(L"host", k, std::to_wstring(v).c_str(), p.c_str()); };
    wi(L"port", s.port); wi(L"overlayPos", s.overlayPos); wi(L"overlayOpacity", s.overlayOpacity);
    wi(L"allowGod", s.allowGod); wi(L"beep", s.beep); wi(L"maxSessionMin", s.maxSessionMin);
    wi(L"autoListen", s.autoListen); wi(L"stopListenAfterPanic", s.stopListenAfterPanic);
    wi(L"askEveryAction", s.askEveryAction); wi(L"toastOnUse", s.toastOnUse);
    WritePrivateProfileStringW(L"host", L"allowedIps", W(s.allowedIps).c_str(), p.c_str());
    std::string na;
    for (int id : s.neverAllow) na += std::to_string(id) + ",";
    WritePrivateProfileStringW(L"host", L"neverAllow", W(na).c_str(), p.c_str());
}

}  // namespace nx
