// NEXORA - Onay (consent) yoneticisi. Tasinabilir; Windows'a bagli degil.
// Kural: Yetki YOKSA islem YOK. Her kontrol denetim kaydina yazilir.
#pragma once
#include <chrono>
#include <cstdint>
#include <functional>
#include <mutex>
#include <set>
#include <string>
#include <unordered_map>
#include <vector>

namespace nx {

enum class GrantMode : uint8_t { None = 0, Once = 1, Session = 2, Timed = 3 };

enum class EndReason { Normal, Panic, GodKeys, Timeout, Disconnect, Policy };

class ConsentManager {
public:
    using Clock = std::chrono::steady_clock;
    struct Event {
        enum Type { Granted, Revoked, Used, Denied, GodStarted, GodEnded, PanicPressed } type;
        int permId;
        std::string text;
    };
    using Listener = std::function<void(const Event&)>;

    // Yerel politika: yonetilen taraf bu yetkileri HICBIR ZAMAN vermez.
    void setNeverAllow(const std::set<int>& ids);
    void setGodAllowed(bool allowed);
    bool godAllowed() const;

    // Yetki ver / geri al
    bool grant(int permId, GrantMode mode, int seconds = 0);  // false: politika engelledi
    void revoke(int permId);
    void revokeAll();

    // Bir eylemden once cagrilir. Once-grant'i tuketir. God Mode acikken hepsi serbest.
    bool check(int permId, const std::string& what = "");
    // Sessiz kontrol (denetim kaydi yazmaz, Once-grant tuketmez): yuksek frekansli akislar icin
    bool has(int permId);

    // God Mode
    bool startGod(int minutes);
    void endGod(EndReason why);
    bool godActive();
    int godSecondsLeft();

    // PANIK: her seyi aninda kapatir
    void panic();

    std::vector<int> activeGrants();  // suresi dolmamis, God olmadan
    int activeCount();
    int currentRisk();                // aktif yetkilerin toplam riski (God = 100)

    void setListener(Listener l);
    std::vector<std::string> auditTail(size_t n = 200) const;

private:
    struct G {
        GrantMode mode;
        Clock::time_point expires;
    };
    void emit(Event::Type t, int id, const std::string& text);
    void log(const std::string& s);
    void expireLocked();

    mutable std::mutex mu_;
    std::unordered_map<int, G> grants_;
    std::set<int> never_;
    bool godAllowed_ = false;
    bool god_ = false;
    Clock::time_point godEnd_;
    Listener listener_;
    std::vector<std::string> audit_;
};

}  // namespace nx
