#include "consent.h"

#include <algorithm>
#include <ctime>

#include "permissions.h"

namespace nx {

static std::string NowStamp() {
    std::time_t t = std::time(nullptr);
    char buf[32];
    std::tm tmv{};
#ifdef _WIN32
    localtime_s(&tmv, &t);
#else
    localtime_r(&t, &tmv);
#endif
    std::strftime(buf, sizeof buf, "%H:%M:%S", &tmv);
    return buf;
}

void ConsentManager::log(const std::string& s) {
    audit_.push_back(NowStamp() + "  " + s);
    if (audit_.size() > 5000) audit_.erase(audit_.begin(), audit_.begin() + 1000);
}

void ConsentManager::emit(Event::Type t, int id, const std::string& text) {
    Listener l;
    {
        std::lock_guard<std::mutex> lk(mu_);
        l = listener_;
    }
    if (l) l(Event{t, id, text});
}

void ConsentManager::setListener(Listener l) {
    std::lock_guard<std::mutex> lk(mu_);
    listener_ = std::move(l);
}

void ConsentManager::setNeverAllow(const std::set<int>& ids) {
    std::lock_guard<std::mutex> lk(mu_);
    never_ = ids;
    for (int id : ids) grants_.erase(id);
}

void ConsentManager::setGodAllowed(bool a) {
    std::lock_guard<std::mutex> lk(mu_);
    godAllowed_ = a;
}
bool ConsentManager::godAllowed() const {
    std::lock_guard<std::mutex> lk(mu_);
    return godAllowed_;
}

bool ConsentManager::grant(int permId, GrantMode mode, int seconds) {
    const PermInfo* p = PermById(permId);
    if (!p) return false;
    {
        std::lock_guard<std::mutex> lk(mu_);
        if (never_.count(permId)) {
            log(std::string("ENGELLENDI (yerel politika): ") + p->key);
            return false;
        }
        if ((p->flags & PF_GODONLY) && !god_) {
            log(std::string("ENGELLENDI (sadece God Mode): ") + p->key);
            return false;
        }
        G g{mode, Clock::time_point::max()};
        if (mode == GrantMode::Timed && seconds > 0) g.expires = Clock::now() + std::chrono::seconds(seconds);
        grants_[permId] = g;
        log(std::string("VERILDI: ") + p->key + (mode == GrantMode::Once ? " (bir kez)" : mode == GrantMode::Timed ? " (sureli)" : " (oturum)"));
    }
    emit(Event::Granted, permId, p->key);
    return true;
}

void ConsentManager::revoke(int permId) {
    const PermInfo* p = PermById(permId);
    {
        std::lock_guard<std::mutex> lk(mu_);
        if (!grants_.erase(permId)) return;
        log(std::string("GERI ALINDI: ") + (p ? p->key : "?"));
    }
    emit(Event::Revoked, permId, p ? p->key : "");
}

void ConsentManager::revokeAll() {
    {
        std::lock_guard<std::mutex> lk(mu_);
        grants_.clear();
        log("TUM YETKILER GERI ALINDI");
    }
    emit(Event::Revoked, -1, "hepsi");
}

void ConsentManager::expireLocked() {
    auto now = Clock::now();
    for (auto it = grants_.begin(); it != grants_.end();) {
        if (it->second.mode == GrantMode::Timed && it->second.expires <= now)
            it = grants_.erase(it);
        else
            ++it;
    }
    if (god_ && godEnd_ <= now) {
        god_ = false;
        log("GOD MODE SURESI DOLDU");
    }
}

bool ConsentManager::check(int permId, const std::string& what) {
    const PermInfo* p = PermById(permId);
    if (!p) return false;
    bool ok = false;
    bool godUse = false;
    {
        std::lock_guard<std::mutex> lk(mu_);
        expireLocked();
        if (never_.count(permId)) {
            ok = false;
        } else if (god_) {
            ok = true;
            godUse = true;
        } else if (!(p->flags & PF_GODONLY)) {
            auto it = grants_.find(permId);
            if (it != grants_.end()) {
                ok = true;
                if (it->second.mode == GrantMode::Once) grants_.erase(it);
            }
        }
        log(std::string(ok ? "KULLANILDI" : "REDDEDILDI") + (godUse ? " [GOD]" : "") + ": " + p->key +
            (what.empty() ? "" : " -> " + what));
    }
    emit(ok ? Event::Used : Event::Denied, permId, what.empty() ? p->key : what);
    return ok;
}

bool ConsentManager::has(int permId) {
    const PermInfo* p = PermById(permId);
    if (!p) return false;
    std::lock_guard<std::mutex> lk(mu_);
    expireLocked();
    if (never_.count(permId)) return false;
    if (god_) return true;
    if (p->flags & PF_GODONLY) return false;
    return grants_.count(permId) > 0;
}

bool ConsentManager::startGod(int minutes) {
    {
        std::lock_guard<std::mutex> lk(mu_);
        if (!godAllowed_) {
            log("GOD MODE ENGELLENDI (ayarlardan kapali)");
            return false;
        }
        minutes = std::max(1, std::min(minutes, 240));
        god_ = true;
        godEnd_ = Clock::now() + std::chrono::minutes(minutes);
        log("GOD MODE BASLADI (" + std::to_string(minutes) + " dk)");
    }
    emit(Event::GodStarted, -1, "God Mode");
    return true;
}

void ConsentManager::endGod(EndReason why) {
    {
        std::lock_guard<std::mutex> lk(mu_);
        if (!god_) return;
        god_ = false;
        // God sirasinda verilmis her sey de dusurulur: temiz cikis
        grants_.clear();
        const char* s = why == EndReason::GodKeys ? "klavye 1-2-3" : why == EndReason::Panic ? "PANIK" :
                        why == EndReason::Timeout ? "sure doldu" : why == EndReason::Disconnect ? "baglanti kesildi" : "kapatildi";
        log(std::string("GOD MODE BITTI: ") + s);
    }
    emit(Event::GodEnded, -1, "God Mode kapandi");
}

bool ConsentManager::godActive() {
    std::lock_guard<std::mutex> lk(mu_);
    expireLocked();
    return god_;
}

int ConsentManager::godSecondsLeft() {
    std::lock_guard<std::mutex> lk(mu_);
    expireLocked();
    if (!god_) return 0;
    return (int)std::chrono::duration_cast<std::chrono::seconds>(godEnd_ - Clock::now()).count();
}

void ConsentManager::panic() {
    {
        std::lock_guard<std::mutex> lk(mu_);
        god_ = false;
        grants_.clear();
        log("!!! PANIK DUGMESI !!!");
    }
    emit(Event::PanicPressed, -1, "PANIK");
}

std::vector<int> ConsentManager::activeGrants() {
    std::lock_guard<std::mutex> lk(mu_);
    expireLocked();
    std::vector<int> v;
    for (auto& kv : grants_) v.push_back(kv.first);
    std::sort(v.begin(), v.end());
    return v;
}

int ConsentManager::activeCount() { return (int)activeGrants().size(); }

int ConsentManager::currentRisk() {
    if (godActive()) return 100;
    return AggregateRisk(activeGrants());
}

std::vector<std::string> ConsentManager::auditTail(size_t n) const {
    std::lock_guard<std::mutex> lk(mu_);
    size_t from = audit_.size() > n ? audit_.size() - n : 0;
    return std::vector<std::string>(audit_.begin() + from, audit_.end());
}

}  // namespace nx
