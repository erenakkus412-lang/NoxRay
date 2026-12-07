#include "permissions.h"

#include <algorithm>
#include <cstring>
#include <unordered_map>

namespace nx {

const PermInfo* PermByKey(const std::string& key) {
    static std::unordered_map<std::string, int> idx;
    if (idx.empty()) {
        for (int i = 0; i < kPermCount; ++i) idx.emplace(kPerms[i].key, i);
    }
    auto it = idx.find(key);
    return it == idx.end() ? nullptr : &kPerms[it->second];
}

int AggregateRisk(const std::vector<int>& ids) {
    if (ids.empty()) return 0;
    int mx = 0;
    long sum = 0;
    for (int id : ids) {
        const PermInfo* p = PermById(id);
        if (!p) continue;
        mx = std::max(mx, p->risk);
        sum += p->risk;
    }
    int avg = static_cast<int>(sum / static_cast<long>(ids.size()));
    // en yuksek risk baskin; ortalama ve adet kucuk katki yapar
    int bonus = std::min<int>(15, static_cast<int>(ids.size()) / 4);
    return std::min(100, std::max(mx, (mx * 3 + avg) / 4) + bonus * (100 - mx) / 100);
}

const char* RiskLabel(int risk) {
    if (risk >= 80) return "Kritik";
    if (risk >= 55) return "Yuksek";
    if (risk >= 25) return "Orta";
    return "Dusuk";
}

}  // namespace nx
