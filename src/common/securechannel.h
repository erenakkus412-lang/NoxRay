// NEXORA - Sifreli kanal (yalnizca Windows): Winsock + CNG (AES-256-GCM, PBKDF2-SHA256)
// Anahtar, yonetilen tarafin ekranda gosterdigi 12 haneli eslesme kodundan turetilir.
// Kodu bilmeyen biri ilk mesaji cozdurtemez -> baglanti reddedilir.
#pragma once
#ifndef _WIN32
#error "securechannel.h sadece Windows icindir"
#endif
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <winsock2.h>
#include <ws2tcpip.h>
#include <windows.h>
#include <bcrypt.h>

#include <atomic>
#include <cstdint>
#include <mutex>
#include <string>
#include <vector>

#include "protocol.h"

namespace nx {

inline bool NetInit() {
    static bool ok = false;
    if (!ok) {
        WSADATA d;
        ok = WSAStartup(MAKEWORD(2, 2), &d) == 0;
    }
    return ok;
}

inline bool RandomBytes(uint8_t* p, size_t n) {
    return BCryptGenRandom(nullptr, p, (ULONG)n, BCRYPT_USE_SYSTEM_PREFERRED_RNG) >= 0;
}

// 12 haneli rastgele eslesme kodu ("123456-789012" bicimi gosterim icin)
inline std::string NewPairingCode() {
    std::string s;
    uint8_t b[16];
    RandomBytes(b, sizeof b);
    for (int i = 0; i < 12; ++i) s.push_back((char)('0' + b[i] % 10));
    return s;
}
inline std::string NormalizeCode(const std::string& in) {
    std::string s;
    for (char c : in) if (c >= '0' && c <= '9') s.push_back(c);
    return s;
}

inline SOCKET NetListen(uint16_t port) {
    NetInit();
    SOCKET s = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    if (s == INVALID_SOCKET) return INVALID_SOCKET;
    int one = 1;
    setsockopt(s, SOL_SOCKET, SO_REUSEADDR, (const char*)&one, sizeof one);
    sockaddr_in a{};
    a.sin_family = AF_INET;
    a.sin_addr.s_addr = htonl(INADDR_ANY);
    a.sin_port = htons(port);
    if (bind(s, (sockaddr*)&a, sizeof a) != 0 || listen(s, 1) != 0) {
        closesocket(s);
        return INVALID_SOCKET;
    }
    return s;
}

// timeoutMs sonra INVALID_SOCKET (dongu icinde durdurma kontrolu icin)
inline SOCKET NetAccept(SOCKET ls, std::string& peerIp, int timeoutMs) {
    fd_set fds;
    FD_ZERO(&fds);
    FD_SET(ls, &fds);
    timeval tv{timeoutMs / 1000, (timeoutMs % 1000) * 1000};
    if (select(0, &fds, nullptr, nullptr, &tv) <= 0) return INVALID_SOCKET;
    sockaddr_in pa{};
    int pl = sizeof pa;
    SOCKET c = accept(ls, (sockaddr*)&pa, &pl);
    if (c == INVALID_SOCKET) return c;
    char ip[64] = {0};
    inet_ntop(AF_INET, &pa.sin_addr, ip, sizeof ip);
    peerIp = ip;
    int one = 1;
    setsockopt(c, IPPROTO_TCP, TCP_NODELAY, (const char*)&one, sizeof one);
    return c;
}

inline SOCKET NetConnect(const std::string& host, uint16_t port) {
    NetInit();
    addrinfo hints{}, *res = nullptr;
    hints.ai_family = AF_INET;
    hints.ai_socktype = SOCK_STREAM;
    if (getaddrinfo(host.c_str(), std::to_string(port).c_str(), &hints, &res) != 0 || !res) return INVALID_SOCKET;
    SOCKET s = socket(res->ai_family, res->ai_socktype, res->ai_protocol);
    if (s == INVALID_SOCKET) { freeaddrinfo(res); return s; }
    if (connect(s, res->ai_addr, (int)res->ai_addrlen) != 0) {
        closesocket(s);
        freeaddrinfo(res);
        return INVALID_SOCKET;
    }
    freeaddrinfo(res);
    int one = 1;
    setsockopt(s, IPPROTO_TCP, TCP_NODELAY, (const char*)&one, sizeof one);
    return s;
}

inline std::vector<std::string> LocalIPs() {
    std::vector<std::string> out;
    NetInit();
    char name[256];
    if (gethostname(name, sizeof name) != 0) return out;
    addrinfo hints{}, *res = nullptr;
    hints.ai_family = AF_INET;
    if (getaddrinfo(name, nullptr, &hints, &res) != 0) return out;
    for (addrinfo* p = res; p; p = p->ai_next) {
        char ip[64];
        inet_ntop(AF_INET, &((sockaddr_in*)p->ai_addr)->sin_addr, ip, sizeof ip);
        out.push_back(ip);
    }
    freeaddrinfo(res);
    return out;
}

class Session {
public:
    // isHost=true: bu uc yonetilen taraf (salt'i o uretir ve ilk gonderir)
    Session(SOCKET s, bool isHost) : s_(s), host_(isHost) {}
    ~Session() { close(); BCloseKey(); }

    void close() {
        SOCKET s = s_.exchange(INVALID_SOCKET);
        if (s != INVALID_SOCKET) {
            shutdown(s, SD_BOTH);
            closesocket(s);
        }
    }
    bool alive() const { return s_.load() != INVALID_SOCKET; }

    // Yonetilen taraf: salt gonder, sonra kodla anahtar turet
    bool hostHandshake(const std::string& code) {
        uint8_t hdr[20];
        memcpy(hdr, kMagic, 4);
        if (!RandomBytes(hdr + 4, 16)) return false;
        if (!rawSend(hdr, 20)) return false;
        return deriveKey(code, hdr + 4);
    }
    // Yonetici taraf: salt al, kodla anahtar turet
    bool adminHandshake(const std::string& code) {
        uint8_t hdr[20];
        if (!rawRecv(hdr, 20)) return false;
        if (memcmp(hdr, kMagic, 4) != 0) return false;
        return deriveKey(code, hdr + 4);
    }

    bool send(Msg t, const std::vector<uint8_t>& payload = {}) {
        std::lock_guard<std::mutex> lk(sendMu_);
        if (!hasKey_) return false;
        std::vector<uint8_t> plain;
        plain.reserve(payload.size() + 1);
        plain.push_back((uint8_t)t);
        plain.insert(plain.end(), payload.begin(), payload.end());
        uint8_t nonce[12] = {0};
        nonce[0] = host_ ? 1 : 0;
        uint64_t c = sendCtr_++;
        memcpy(nonce + 4, &c, 8);
        std::vector<uint8_t> frame(4 + 12 + plain.size() + 16);
        uint8_t tag[16];
        BCRYPT_AUTHENTICATED_CIPHER_MODE_INFO ai;
        BCRYPT_INIT_AUTH_MODE_INFO(ai);
        ai.pbNonce = nonce; ai.cbNonce = 12; ai.pbTag = tag; ai.cbTag = 16;
        ULONG outLen = 0;
        if (BCryptEncrypt(key_, plain.data(), (ULONG)plain.size(), &ai, nullptr, 0,
                          frame.data() + 16, (ULONG)plain.size(), &outLen, 0) < 0) return false;
        uint32_t len = (uint32_t)(12 + plain.size() + 16);
        memcpy(frame.data(), &len, 4);
        memcpy(frame.data() + 4, nonce, 12);
        memcpy(frame.data() + 16 + plain.size(), tag, 16);
        return rawSend(frame.data(), frame.size());
    }

    // false: baglanti koptu / sifre cozme hatasi / tekrar saldirisi
    bool recv(Msg& t, std::vector<uint8_t>& payload) {
        uint32_t len = 0;
        if (!rawRecv((uint8_t*)&len, 4)) return false;
        if (len < 12 + 1 + 16 || len > kMaxMessage) return false;
        std::vector<uint8_t> buf(len);
        if (!rawRecv(buf.data(), len)) return false;
        uint8_t nonce[12];
        memcpy(nonce, buf.data(), 12);
        uint64_t c;
        memcpy(&c, nonce + 4, 8);
        if (nonce[0] != (host_ ? 0 : 1) || c != recvCtr_) return false;  // yon ve sayac kontrolu
        size_t n = len - 12 - 16;
        uint8_t tag[16];
        memcpy(tag, buf.data() + 12 + n, 16);
        std::vector<uint8_t> plain(n);
        BCRYPT_AUTHENTICATED_CIPHER_MODE_INFO ai;
        BCRYPT_INIT_AUTH_MODE_INFO(ai);
        ai.pbNonce = nonce; ai.cbNonce = 12; ai.pbTag = tag; ai.cbTag = 16;
        ULONG outLen = 0;
        if (BCryptDecrypt(key_, buf.data() + 12, (ULONG)n, &ai, nullptr, 0, plain.data(), (ULONG)n, &outLen, 0) < 0)
            return false;
        ++recvCtr_;
        t = (Msg)plain[0];
        payload.assign(plain.begin() + 1, plain.end());
        return true;
    }

private:
    bool deriveKey(const std::string& code, const uint8_t* salt) {
        uint8_t k[32];
        BCRYPT_ALG_HANDLE hm = nullptr;
        if (BCryptOpenAlgorithmProvider(&hm, BCRYPT_SHA256_ALGORITHM, nullptr, BCRYPT_ALG_HANDLE_HMAC_FLAG) < 0) return false;
        NTSTATUS st = BCryptDeriveKeyPBKDF2(hm, (PUCHAR)code.data(), (ULONG)code.size(), (PUCHAR)salt, 16, 200000, k, 32, 0);
        BCryptCloseAlgorithmProvider(hm, 0);
        if (st < 0) return false;
        if (BCryptOpenAlgorithmProvider(&alg_, BCRYPT_AES_ALGORITHM, nullptr, 0) < 0) return false;
        if (BCryptSetProperty(alg_, BCRYPT_CHAINING_MODE, (PUCHAR)BCRYPT_CHAIN_MODE_GCM, sizeof(BCRYPT_CHAIN_MODE_GCM), 0) < 0) return false;
        if (BCryptGenerateSymmetricKey(alg_, &key_, nullptr, 0, k, 32, 0) < 0) return false;
        SecureZeroMemory(k, sizeof k);
        hasKey_ = true;
        return true;
    }
    void BCloseKey() {
        if (key_) BCryptDestroyKey(key_);
        if (alg_) BCryptCloseAlgorithmProvider(alg_, 0);
        key_ = nullptr; alg_ = nullptr;
    }
    bool rawSend(const uint8_t* p, size_t n) {
        SOCKET s = s_.load();
        while (n > 0) {
            int k = ::send(s, (const char*)p, (int)(n > 65536 ? 65536 : n), 0);
            if (k <= 0) return false;
            p += k; n -= (size_t)k;
        }
        return true;
    }
    bool rawRecv(uint8_t* p, size_t n) {
        SOCKET s = s_.load();
        while (n > 0) {
            int k = ::recv(s, (char*)p, (int)(n > 65536 ? 65536 : n), 0);
            if (k <= 0) return false;
            p += k; n -= (size_t)k;
        }
        return true;
    }

    std::atomic<SOCKET> s_;
    bool host_;
    bool hasKey_ = false;
    BCRYPT_ALG_HANDLE alg_ = nullptr;
    BCRYPT_KEY_HANDLE key_ = nullptr;
    uint64_t sendCtr_ = 0, recvCtr_ = 0;
    std::mutex sendMu_;
};

}  // namespace nx
