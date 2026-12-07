// NEXORA - kablo protokolu: mesaj tipleri + guvenli Writer/Reader (tasinabilir)
#pragma once
#include <cstdint>
#include <cstring>
#include <stdexcept>
#include <string>
#include <vector>

namespace nx {

constexpr uint16_t kDefaultPort = 47731;
constexpr uint32_t kMaxMessage = 16u * 1024u * 1024u;  // 16 MB ust sinir
constexpr const char* kMagic = "NXR1";

enum class Msg : uint8_t {
    Hello = 1,        // admin->host : adminName, version
    HelloOk,          // host->admin : hostName, osInfo, screenW, screenH
    PermRequest,      // admin->host : reason, durationSec, ids[]
    PermResponse,     // host->admin : (id, mode)[]
    PermRevoked,      // host->admin : ids[]
    GodRequest,       // admin->host : minutes, reason
    GodResponse,      // host->admin : accepted, minutes
    GodEnded,         // host->admin : reason
    ScreenStart,      // admin->host : fps, quality, scalePct, monitor
    ScreenStop,
    ScreenFrame,      // host->admin : w, h, jpeg
    InputMouse,       // admin->host : x, y (0..65535), kind, wheel
    InputKey,         // admin->host : vk, flags
    Action,           // admin->host : reqId, permId, arg
    ActionResult,     // host->admin : reqId, status, text
    Chat,             // iki yon
    Bye,              // iki yon : reason
    Status            // host->admin : activeCount, risk, godSecondsLeft
};

enum class ActionStatus : uint8_t { Ok = 0, Denied = 1, NotImplemented = 2, Failed = 3, BadArgs = 4 };

class Writer {
public:
    void u8(uint8_t v) { b.push_back(v); }
    void u16(uint16_t v) { for (int i = 0; i < 2; ++i) b.push_back((uint8_t)(v >> (8 * i))); }
    void u32(uint32_t v) { for (int i = 0; i < 4; ++i) b.push_back((uint8_t)(v >> (8 * i))); }
    void i16(int16_t v) { u16((uint16_t)v); }
    void str(const std::string& s) { u32((uint32_t)s.size()); b.insert(b.end(), s.begin(), s.end()); }
    void bytes(const uint8_t* p, size_t n) { u32((uint32_t)n); b.insert(b.end(), p, p + n); }
    std::vector<uint8_t> b;
};

class Reader {
public:
    Reader(const uint8_t* p, size_t n) : p_(p), n_(n) {}
    explicit Reader(const std::vector<uint8_t>& v) : p_(v.data()), n_(v.size()) {}
    uint8_t u8() { need(1); return p_[o_++]; }
    uint16_t u16() { need(2); uint16_t v = 0; for (int i = 0; i < 2; ++i) v |= (uint16_t)p_[o_++] << (8 * i); return v; }
    uint32_t u32() { need(4); uint32_t v = 0; for (int i = 0; i < 4; ++i) v |= (uint32_t)p_[o_++] << (8 * i); return v; }
    int16_t i16() { return (int16_t)u16(); }
    std::string str() {
        uint32_t n = u32();
        need(n);
        std::string s((const char*)p_ + o_, n);
        o_ += n;
        return s;
    }
    std::vector<uint8_t> bytes() {
        uint32_t n = u32();
        need(n);
        std::vector<uint8_t> v(p_ + o_, p_ + o_ + n);
        o_ += n;
        return v;
    }
    bool done() const { return o_ == n_; }

private:
    void need(size_t k) { if (o_ + k > n_) throw std::runtime_error("kisa mesaj"); }
    const uint8_t* p_;
    size_t n_;
    size_t o_ = 0;
};

// Fare olay turleri (InputMouse.kind)
enum MouseKind : uint8_t { MK_MOVE = 0, MK_LDOWN, MK_LUP, MK_RDOWN, MK_RUP, MK_MDOWN, MK_MUP, MK_WHEEL, MK_LDBL };

}  // namespace nx
