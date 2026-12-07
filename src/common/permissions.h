// NEXORA - yetki katalogu arayuzu (tasinabilir C++17)
#pragma once
#include <cstdint>
#include <string>
#include <vector>

namespace nx {

enum PermFlags : int { PF_BASIC = 1, PF_GODONLY = 2, PF_IMPL = 4 };

struct CategoryInfo {
    const char* code;
    const char* name;
    int icon;
};

struct PermInfo {
    int id;
    const char* key;      // ornek: "FIL.READ.DOCUMENTS"
    int category;         // kCategories indeksi
    const char* title;
    const char* desc;
    int risk;             // 1-100
    int flags;            // PermFlags
    const char* cmd;      // sabit, salt-okunur komut (varsa)
    const char* launch;   // uygulama baslatma hedefi (varsa)
};

extern const CategoryInfo kCategories[];
extern const int kCategoryCount;
extern const PermInfo kPerms[];
extern const int kPermCount;

inline const PermInfo* PermById(int id) {
    return (id >= 0 && id < kPermCount) ? &kPerms[id] : nullptr;
}
const PermInfo* PermByKey(const std::string& key);

// Secili yetkilerin toplam risk yuzdesi (0-100): en yuksek riskin agirligi + ortalamayla birlikte
int AggregateRisk(const std::vector<int>& ids);

const char* RiskLabel(int risk);  // "Dusuk", "Orta", "Yuksek", "Kritik"

}  // namespace nx
