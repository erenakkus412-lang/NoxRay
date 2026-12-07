// NEXORA Host - onay pencereleri (yetki istegi ve God Mode)
#pragma once
#include <windows.h>

#include <string>
#include <vector>

#include "../common/consent.h"

namespace nx {

struct ConsentResult {
    bool accepted = false;
    std::vector<int> allowed;      // kullanicinin isaretledigi yetkiler
    GrantMode mode = GrantMode::Session;
    int seconds = 0;               // Timed icin
    bool askCmdConfirm = true;     // komut calistirma yetkileri istekte varsa: her komut icin ayrica Evet/Hayir sorulsun mu
};

struct GodResult {
    bool accepted = false;
    int minutes = 30;
    bool askCmdConfirm = true;     // God Mode'da komut calistirirken her seferinde ayrica Evet/Hayir sorulsun mu
};

// Her ikisi de MODAL'dir ve 60 sn icinde cevap verilmezse otomatik REDDEDER.
ConsentResult ShowConsentDialog(HWND parent, const std::string& adminName, const std::string& ip,
                                const std::string& reason, const std::vector<int>& ids);
GodResult ShowGodDialog(HWND parent, const std::string& adminName, const std::string& ip,
                        const std::string& reason, int requestedMinutes);

}  // namespace nx
