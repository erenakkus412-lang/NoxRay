# NEXORA — Güvenlik tasarımı

NEXORA'nın "casus yazılım değil" olmasını sağlayan kurallar. Bunların hiçbiri ayardan kapatılamaz.

## Onay ve görünürlük
1. **Eşleşme kodu olmadan bağlantı olmaz.** 12 hane, her oturum sonunda ve 3 yanlış denemede yenilenir (3 hata = 60 sn kilit).
2. **Her bağlantı yerel onay ister.** Yönetilen kişi ekranda temel yetkileri görür, tek tek kaldırabilir. 60 sn cevap yoksa otomatik RED.
3. **Sabit panel:** bağlantı sürdüğü sürece ekranda "X size bağlandı", aktif yetki sayısı, risk yüzdesi, son işlem bildirimi ve **PANİK** düğmesi görünür. Panel gizlenemez; şeffaflık alt sınırı vardır.
4. **Uzak taraf NEXORA'nın kendi pencerelerine tıklayamaz/yazamaz.** Girdi enjeksiyonu, hedef pencere NEXORA'ya aitse düşürülür; onay penceresi açıkken tüm uzak girdi durur. Yani yönetici, onayı kendi kendine veremez ve ayarları değiştiremez.
5. Kamera/mikrofon yetkileri kullanılırken panelde kırmızı uyarı çıkar.
6. Bağlantı sırasında ayarlar ve yetki politikası kilitlidir.

## Yetki modeli
- Yetki yoksa işlem yok. Her işlem `ConsentManager::check` ile geçer ve denetim kaydına yazılır (`nexora_audit.txt` olarak kaydedilebilir).
- Yetkiler: bir kez / oturum / 15 dk / 1 saat.
- Yönetilen taraf **"asla izin verme"** listesi tutabilir; bu liste God Mode dahil her şeyin üstündedir.
- Dosya yetkileri konuma bağlıdır (Masaüstü, Belgeler…). `..`, farklı sürücü ve `:` (alternatif veri akışı) ile konum dışına çıkılamaz. Silme, geri dönüşüm kutusuna gider.
- Servis/ping/kayıt defteri argümanları doğrulanır. Komut çalıştırma yetkileri (4 adet, risk %100) normal onayla da istenebilir, God Mode ile de verilebilir — her iki onay penceresinde de belirgin kırmızı bir kutu ve "her komut için ayrıca Evet/Hayır sorulsun mu" seçeneği vardır (varsayılan: açık). Açıksa her komuttan önce yönetilen bilgisayarda ayrı bir onay kutusu çıkar; kapalıysa komut yalnızca ekranda bildirilir, sorulmadan çalışır.

## God Mode
Varsayılan kapalı · KABUL yazma zorunluluğu · süre sınırı · fiziksel 1-2-3 ile kapanış · PANİK · bitişte tüm yetkiler geri alınır.

## Ağ
AES-256-GCM, anahtar = PBKDF2-SHA256(kod, rastgele salt, 200 000 tur). Mesajlarda yön ve sayaç denetimi var (tekrar saldırısı engeli). Yanlış kodla ilk mesaj çözülemez, bağlantı düşer.
Sınırlar: kod 12 hane (~40 bit) — ağı dinleyen biri çevrimdışı deneme yapabilir; bu yüzden internete doğrudan açmayın, VPN/özel ağ kullanın. Ekran akışı kare kare JPEG'dir (basit, verimsiz; ileride video kodekle değiştirilebilir).

## Bilinen sınırlar
- UAC / kilit ekranı (güvenli masaüstü) uzaktan kontrol edilemez.
- Klavye, fiziksel tuş kodlarını gönderir; karşı tarafın klavye düzeni geçerlidir.
- Dosya okuma 256 KB, yazma 1 MB ile sınırlıdır (ikili aktarım yok).
- 503 yetkinin tamamında işlem kodu vardır; bazıları bilerek **sınırlı sürümdür** (boyut/süre sınırı, ham parola/kimlik bilgisi erişimi yok).
- Yıkıcı işlemler (silme, biçimlendirme, sıfırlama, kapatma, kaldırma) yönetilen bilgisayarda ayrıca **yerel Evet/Hayır** kutusuyla onaylanır.
- Kayıt defteri: kalıcılık (Run, Services…) ve güvenlik (Defender, UAC, güvenlik duvarı ilkeleri) anahtarları reddedilir. Kritik sistem süreçleri ve korumalı servisler durdurulamaz.
- Dosya/kayıt işlemleri iki parçalıdır: işlem yetkisi + konum/kovan yetkisi; `..` ve `:` içeren yollar reddedilir, silme Geri Dönüşüm Kutusu'na gider.
- Windows kodu yazar tarafından henüz derlenip denenmemiştir.
- Yönetilen taraf programı bilerek **Windows ile başlamaz**; her seferinde elle açılır.

## Emek

NEXORA tamamen **Eren Taha Akkuş** tarafından yapılmıştır.
