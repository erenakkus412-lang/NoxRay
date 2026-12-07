// NEXORA Host - gercek islemler (ekran, girdi, dosya, komut). Yetki kontrolu CAGIRAN tarafta yapilir.
#pragma once
#include <windows.h>

#include <cstdint>
#include <functional>
#include <string>
#include <vector>

#include "../common/permissions.h"
#include "../common/protocol.h"

namespace nx {

struct ActionCtx {
    std::function<std::string()> auditText;
    std::function<void(const std::string&)> toast;
    std::function<void(int)> setMonitor;                 // SCR.MONITOR_PICK: izlenen monitoru degistirir
    std::function<std::string()> stats;                  // SES.STATS: oturum bilgisi metni
    std::function<void(int, bool)> scheduleEnd;          // SES.SCHEDULE/EXTEND: (dakika, uzat?) 0 = kaldir
    std::function<void(int)> reconnectGrace;             // SES.RECONNECT: kopmada eslesme kodu N dk korunur
    std::function<void()> quit;
    std::function<bool()> askCmdEach;              // komut calistirma oncesi her seferinde Evet/Hayir sorulsun mu (varsayilan: evet)
    std::function<void(const std::string&)> alertToast;  // kirmizi/kritik ekran bildirimi (komut calistirma gibi)                          // SES.ELEVATED: yeniden baslatma icin cikis
};

struct ActionResult {
    ActionStatus status;
    std::string text;
};

// Ekran
void ScreenInit();
bool CaptureJpeg(int monitor, int scalePct, int quality, std::vector<uint8_t>& jpeg, int& w, int& h);
int MonitorCount();
void ScreenSize(int& w, int& h);

// Girdi (yalnizca NEXORA'nin kendi pencerelerine ASLA enjekte edilmez)
bool InjectMouse(uint16_t nx, uint16_t ny, uint8_t kind, int16_t wheel, int monitor);
bool InjectKey(uint16_t vk, uint8_t flags);
const char* PermKeyForMouse(uint8_t kind);
std::string PermKeyForVk(uint16_t vk, bool ctrlOrAlt);
void SetInputPaused(bool paused);  // modal onay penceresi aciksa girdi durur

// Kapsam: FIL.OP.* icin "FIL.LOC.<KONUM>", REG.OP.* icin "REG.HIVE.<KOVAN>" yetkisi de gerekir.
// Donus: "" = kapsam gerekmez, "?" = arguman gecersiz, aksi halde gerekli ikinci yetki anahtari.
std::string ScopeKeyFor(const PermInfo& p, const std::string& arg);
std::string RegHiveOf(const std::string& path);

// Eylem
ActionResult ExecuteAction(const PermInfo& p, const std::string& arg, const ActionCtx& ctx);

// Yardimcilar
std::string RunCapture(const std::string& cmdline, int timeoutMs = 60000);
std::string OsInfoString();

}  // namespace nx
