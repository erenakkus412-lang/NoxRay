// Tasinabilir birim testi: onay sistemi, panik ve God Mode kurallari.
#include <cassert>
#include <cstdio>

#include "../src/common/consent.h"
#include "../src/common/permissions.h"

using namespace nx;

#define CHECK(c) do { if (!(c)) { std::printf("HATA satir %d: %s\n", __LINE__, #c); return 1; } } while (0)

int main() {
    CHECK(kPermCount >= 500);
    {   // temel paket: tam olarak ekran + fare + klavye
        int nb = 0;
        for (int i = 0; i < kPermCount; ++i) if (kPerms[i].flags & PF_BASIC) ++nb;
        CHECK(nb == 3);
        CHECK(PermByKey("SCR.VIEW") && (PermByKey("SCR.VIEW")->flags & PF_BASIC));
        CHECK(PermByKey("INP.MOUSE") && (PermByKey("INP.MOUSE")->flags & PF_BASIC));
        CHECK(PermByKey("INP.KEYBOARD") && (PermByKey("INP.KEYBOARD")->flags & PF_BASIC));
        CHECK(!PermByKey("INP.KEY.F1"));  // gereksiz tekrar yetkiler kalktı
        CHECK(PermByKey("FIL.OP.READ") && PermByKey("FIL.LOC.DOCUMENTS"));
        CHECK(PermByKey("REG.OP.READ") && PermByKey("REG.HIVE.HKCU"));
        // başlıklar benzersiz
        for (int i = 0; i < kPermCount; ++i)
            for (int j = i + 1; j < kPermCount; ++j)
                CHECK(std::string(kPerms[i].title) != kPerms[j].title);
    }
    const PermInfo* view = PermByKey("SCR.VIEW");
    const PermInfo* del = PermByKey("FIL.OP.DELETE");
    const PermInfo* term = PermByKey("SES.GOD_MODE");  // yalnızca-God yetki
    CHECK(view && del && term);

    ConsentManager cm;
    int events = 0;
    cm.setListener([&](const ConsentManager::Event&) { ++events; });

    // yetki yoksa islem yok
    CHECK(!cm.check(view->id));
    // oturum yetkisi
    CHECK(cm.grant(view->id, GrantMode::Session));
    CHECK(cm.check(view->id));
    CHECK(cm.check(view->id));
    // bir kez yetkisi tek kullanimlik
    CHECK(cm.grant(del->id, GrantMode::Once));
    CHECK(cm.check(del->id));
    CHECK(!cm.check(del->id));
    // yerel politika: asla izin verme
    cm.setNeverAllow({view->id});
    CHECK(!cm.check(view->id));
    CHECK(!cm.grant(view->id, GrantMode::Session));
    cm.setNeverAllow({});
    // sadece-God yetki, God yokken verilemez
    CHECK(!cm.grant(term->id, GrantMode::Session));
    CHECK(!cm.check(term->id));
    // God Mode ayarlardan kapaliysa baslayamaz
    CHECK(!cm.startGod(10));
    cm.setGodAllowed(true);
    CHECK(cm.startGod(10));
    CHECK(cm.godActive());
    CHECK(cm.check(term->id));
    CHECK(cm.check(del->id));
    CHECK(cm.currentRisk() == 100);
    // 1-2-3 / panik ile cikis her seyi temizler
    cm.endGod(EndReason::GodKeys);
    CHECK(!cm.godActive());
    CHECK(!cm.check(term->id));
    CHECK(!cm.check(view->id));
    // panik
    cm.grant(view->id, GrantMode::Session);
    CHECK(cm.check(view->id));
    cm.panic();
    CHECK(!cm.check(view->id));
    CHECK(cm.activeCount() == 0);
    // risk toplami
    CHECK(AggregateRisk({}) == 0);
    CHECK(AggregateRisk({view->id}) >= view->risk);
    CHECK(AggregateRisk({view->id, del->id}) >= del->risk);
    CHECK(AggregateRisk({view->id, del->id}) <= 100);
    CHECK(!cm.auditTail().empty());
    CHECK(events > 0);
    std::printf("TUM TESTLER GECTI  (yetki sayisi: %d)\n", kPermCount);
    return 0;
}
