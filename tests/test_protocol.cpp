// Protokol Writer/Reader gidis-donus ve bozuk mesaj testi (tasinabilir)
#include <cstdio>
#include "../src/common/protocol.h"
using namespace nx;
#define CHECK(c) do { if (!(c)) { std::printf("HATA satir %d: %s\n", __LINE__, #c); return 1; } } while (0)
int main() {
    Writer w; w.u8(7); w.u16(65535); w.u32(0xDEADBEEF); w.i16(-5); w.str("merhaba dünya");
    uint8_t blob[3] = {1, 2, 3}; w.bytes(blob, 3);
    Reader r(w.b);
    CHECK(r.u8() == 7); CHECK(r.u16() == 65535); CHECK(r.u32() == 0xDEADBEEF); CHECK(r.i16() == -5);
    CHECK(r.str() == "merhaba dünya"); CHECK(r.bytes().size() == 3); CHECK(r.done());
    // kisa / yalan uzunluklu mesaj istisna firlatmali, cokmemeli
    std::vector<uint8_t> bad = {0xFF, 0xFF, 0xFF, 0x7F, 'x'};
    Reader rb(bad);
    bool threw = false; try { rb.str(); } catch (...) { threw = true; }
    CHECK(threw);
    std::printf("PROTOKOL TESTLERI GECTI\n");
    return 0;
}
