# NEXORA Yetki Kataloğu (503 yetki)

Risk: 0-100. **Hazır** = bu sürümde çalışan işlem. **Katalog** = onay mekanizması hazır, işlem kodu sonra eklenecek.

**Temel paket** (bağlanırken sorulur, varsayılan işaretli): Ekranı canlı izle, Tam fare kontrolü, Tam klavye kontrolü.

## Ekran (16)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| SCR.VIEW | Ekranı canlı izle | %30 | Hazır |
| SCR.SNAPSHOT | Tek kare ekran görüntüsü | %25 | Hazır |
| SCR.RECORD | Ekran videosu kaydet | %50 | Hazır |
| SCR.MONITOR_PICK | Monitör seçimi | %28 | Hazır |
| SCR.WINDOW_ONLY | Sadece tek pencereyi göster | %20 | Hazır |
| SCR.RESOLUTION_GET | Çözünürlüğü öğren | %5 | Hazır |
| SCR.RESOLUTION_SET | Çözünürlüğü değiştir | %35 | Hazır |
| SCR.REFRESH_RATE | Yenileme hızını değiştir | %15 | Hazır |
| SCR.ORIENTATION | Ekran yönünü çevir | %18 | Hazır |
| SCR.BRIGHTNESS | Parlaklığı ayarla | %10 | Hazır |
| SCR.NIGHTLIGHT | Gece ışığını aç/kapat | %8 | Hazır |
| SCR.HDR | HDR'yi aç/kapat | %8 | Hazır |
| SCR.DPI | Yazı/öğe ölçeğini değiştir | %12 | Hazır |
| SCR.ANNOTATE | Ekranınıza çizim yap | %12 | Hazır |
| SCR.POINTER | İşaretçiyi vurgula | %6 | Hazır |
| SCR.CLIPBOARD_IMG | Ekran görüntüsünü panoya al | %25 | Hazır |

## Klavye ve Fare (5)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| INP.MOUSE | Tam fare kontrolü | %45 | Hazır |
| INP.KEYBOARD | Tam klavye kontrolü | %60 | Hazır |
| INP.TOUCH | Dokunmatik hareketler | %35 | Hazır |
| INP.MACRO | Hazır makro çalıştır | %70 | Hazır |
| INP.GAMEPAD | Sanal oyun kolu | %20 | Hazır |

## Pano (8)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| CLP.READ_TEXT | Panodaki yazıyı oku | %50 | Hazır |
| CLP.WRITE_TEXT | Panoya yazı koy | %35 | Hazır |
| CLP.READ_IMAGE | Panodaki resmi oku | %50 | Hazır |
| CLP.WRITE_IMAGE | Panoya resim koy | %35 | Hazır |
| CLP.READ_FILES | Kopyalanan dosya adlarını oku | %45 | Hazır |
| CLP.HISTORY | Pano geçmişini oku | %65 | Hazır |
| CLP.CLEAR | Panoyu temizle | %8 | Hazır |
| CLP.SYNC | Panoyu iki yönlü eşitle | %55 | Hazır |

## Dosyalar (38)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| FIL.OP.LIST | Dosya işlemi: Klasör içeriğini listele | %15 | Hazır |
| FIL.OP.READ | Dosya işlemi: Dosya içeriğini oku | %40 | Hazır |
| FIL.OP.WRITE | Dosya işlemi: Dosya yaz / üzerine yaz | %60 | Hazır |
| FIL.OP.CREATE | Dosya işlemi: Yeni dosya/klasör oluştur | %40 | Hazır |
| FIL.OP.DELETE | Dosya işlemi: Dosya / klasör sil | %75 | Hazır |
| FIL.OP.PROPS | Dosya işlemi: Dosya özelliklerine bak | %10 | Hazır |
| FIL.OP.RENAME | Dosya işlemi: Yeniden adlandır | %50 | Hazır |
| FIL.OP.COPY | Dosya işlemi: Kopyala | %40 | Hazır |
| FIL.OP.MOVE | Dosya işlemi: Taşı | %55 | Hazır |
| FIL.OP.SEARCH | Dosya işlemi: Ada göre ara | %20 | Hazır |
| FIL.OP.OPEN | Dosya işlemi: Varsayılan uygulamayla aç | %45 | Hazır |
| FIL.OP.ZIP | Dosya işlemi: Sıkıştır / zip yap | %35 | Hazır |
| FIL.LOC.DESKTOP | Konum erişimi: Masaüstü | %5 | Hazır |
| FIL.LOC.DOCUMENTS | Konum erişimi: Belgelerim | %12 | Hazır |
| FIL.LOC.DOWNLOADS | Konum erişimi: İndirilenler | %6 | Hazır |
| FIL.LOC.PICTURES | Konum erişimi: Resimler | %10 | Hazır |
| FIL.LOC.VIDEOS | Konum erişimi: Videolar | %6 | Hazır |
| FIL.LOC.MUSIC | Konum erişimi: Müzik | %4 | Hazır |
| FIL.LOC.TEMP | Konum erişimi: Geçici dosyalar | %2 | Hazır |
| FIL.LOC.APPDATA | Konum erişimi: AppData (program ayarları) | %25 | Hazır |
| FIL.LOC.USERPROFILE | Konum erişimi: Kullanıcı klasörünün tamamı | %22 | Hazır |
| FIL.LOC.PUBLIC | Konum erişimi: Ortak klasör | %4 | Hazır |
| FIL.LOC.ONEDRIVE | Konum erişimi: OneDrive klasörü | %15 | Hazır |
| FIL.LOC.PROGRAMFILES | Konum erişimi: Program Files | %22 | Hazır |
| FIL.LOC.WINDOWS | Konum erişimi: Windows klasörü | %35 | Hazır |
| FIL.LOC.SYSTEM32 | Konum erişimi: System32 klasörü | %45 | Hazır |
| FIL.LOC.DRIVE_C | Konum erişimi: C: sürücüsünün tamamı | %40 | Hazır |
| FIL.LOC.REMOVABLE | Konum erişimi: USB / çıkarılabilir sürücüler | %12 | Hazır |
| FIL.LOC.NETWORK | Konum erişimi: Ağ sürücüleri | %14 | Hazır |
| FIL.RECENT | Son açılan dosyalar | %40 | Hazır |
| FIL.TRASH_LIST | Geri Dönüşüm Kutusu'nu listele | %30 | Hazır |
| FIL.TRASH_EMPTY | Geri Dönüşüm Kutusu'nu boşalt | %70 | Hazır |
| FIL.LARGEST | En büyük dosyaları bul | %18 | Hazır |
| FIL.TEMP_SIZE | Geçici dosya boyutu | %5 | Hazır |
| FIL.ASSOC | Dosya türü ilişkileri | %8 | Hazır |
| FIL.HASH | Dosya sağlama toplamı | %12 | Hazır |
| FIL.WATCH | Klasör değişim izleme | %45 | Hazır |
| FIL.DUPLICATES | Kopya dosya bulucu | %25 | Hazır |

## Süreçler (14)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| PRC.LIST | Çalışan programları listele | %15 | Hazır |
| PRC.TREE | Ana-alt program ilişkisi | %15 | Hazır |
| PRC.KILL | Programı zorla kapat (PID) | %65 | Hazır |
| PRC.KILLTREE | Programı ve altındakileri kapat | %72 | Hazır |
| PRC.SUSPEND | Programı dondur | %45 | Hazır |
| PRC.RESUME | Dondurulan programı sürdür | %30 | Hazır |
| PRC.PRIORITY | Program önceliğini değiştir | %30 | Hazır |
| PRC.AFFINITY | Çekirdek seçimi | %30 | Hazır |
| PRC.MODULES | Yüklü DLL listesi | %25 | Hazır |
| PRC.HANDLES | Açık dosya tutamaçları | %30 | Hazır |
| PRC.SERVICES_BY | Programın taşıdığı servisler | %12 | Hazır |
| PRC.NET_BY | Programların ağ bağlantıları | %28 | Hazır |
| PRC.OWNERS | Program sahipleri | %15 | Hazır |
| PRC.FIND | Ada göre program ara | %10 | Hazır |

## Servisler (12)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| SVC.LIST | Tüm servisleri listele | %12 | Hazır |
| SVC.RUNNING | Çalışan servisler | %12 | Hazır |
| SVC.STOPPED | Duran servisler | %12 | Hazır |
| SVC.FAILED | Başlamayan otomatik servisler | %12 | Hazır |
| SVC.DRIVERS | Sürücü listesi | %15 | Hazır |
| SVC.START | Servis başlat | %60 | Hazır |
| SVC.STOP | Servis durdur | %65 | Hazır |
| SVC.RESTART | Servisi yeniden başlat | %65 | Hazır |
| SVC.STARTUP_AUTO | Servisi otomatik başlat yap | %70 | Hazır |
| SVC.STARTUP_MANUAL | Servisi elle başlat yap | %65 | Hazır |
| SVC.STARTUP_DISABLED | Servisi devre dışı bırak | %78 | Hazır |
| SVC.RECOVERY | Servis hata kurtarma ayarı | %60 | Hazır |

## Sistem Bilgisi (39)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| SYS.OS | İşletim sistemi sürümü | %8 | Hazır |
| SYS.CPU | İşlemci modeli | %8 | Hazır |
| SYS.RAM | Bellek modülleri | %8 | Hazır |
| SYS.RAM_SLOTS | Bellek yuvaları | %8 | Hazır |
| SYS.GPU | Ekran kartı | %8 | Hazır |
| SYS.GPU_MODE | Ekran kartı görüntü modu | %8 | Hazır |
| SYS.DISKS | Fiziksel diskler | %8 | Hazır |
| SYS.PARTITIONS | Disk bölümleri | %8 | Hazır |
| SYS.LOGICAL | Sürücü harfleri | %8 | Hazır |
| SYS.BOARD | Anakart | %8 | Hazır |
| SYS.BIOS | BIOS sürümü | %8 | Hazır |
| SYS.SERIAL | Seri numarası | %8 | Hazır |
| SYS.MODEL | Bilgisayar modeli | %8 | Hazır |
| SYS.CHASSIS | Kasa türü | %8 | Hazır |
| SYS.COMPUTER | Bilgisayar özeti | %8 | Hazır |
| SYS.DOMAIN | Etki alanı / çalışma grubu | %8 | Hazır |
| SYS.BATTERY | Pil durumu | %8 | Hazır |
| SYS.MONITORS | Bağlı monitörler | %8 | Hazır |
| SYS.USB | USB denetleyicileri | %8 | Hazır |
| SYS.STARTUP | Başlangıç programları | %8 | Hazır |
| SYS.TIMEZONE | Saat dilimi | %8 | Hazır |
| SYS.SOUND | Ses kartları | %8 | Hazır |
| SYS.KEYBOARD | Klavye aygıtları | %8 | Hazır |
| SYS.MOUSE | Fare aygıtları | %8 | Hazır |
| SYS.NICS | Ağ kartları | %8 | Hazır |
| SYS.PAGEFILE | Sayfa dosyası | %8 | Hazır |
| SYS.VIRT | Sanallaştırma desteği | %8 | Hazır |
| SYS.INSTALLDATE | Windows kurulum tarihi | %8 | Hazır |
| SYS.BOOTTIME | Son açılış zamanı | %8 | Hazır |
| SYS.SYSTEMINFO | Tam sistem raporu | %12 | Hazır |
| SYS.HOSTNAME | Bilgisayar adı | %3 | Hazır |
| SYS.ENVVARS | Ortam değişkenleri | %25 | Hazır |
| SYS.HOTFIX | Yüklü Windows güncellemeleri | %8 | Hazır |
| SYS.SOFTWARE | Yüklü programlar | %12 | Hazır |
| SYS.TEMPERATURE | Sıcaklık sensörü | %5 | Hazır |
| SYS.LICENSE | Windows lisans durumu | %10 | Hazır |
| SYS.LOCALE | Bölgesel ayar özeti | %4 | Hazır |
| SYS.FONTS | Yüklü yazı tipleri | %4 | Hazır |
| SYS.UPTIME_TEXT | Açık kalma süresi (gün/saat) | %3 | Hazır |

## Performans (13)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| PRF.CPU_LOAD | İşlemci yükü şu an | %6 | Hazır |
| PRF.MEM_USAGE | Bellek kullanımı şu an | %6 | Hazır |
| PRF.TOP_CPU | En çok işlemci kullananlar | %6 | Hazır |
| PRF.TOP_MEM | En çok bellek kullananlar | %6 | Hazır |
| PRF.DISK_QUEUE | Disk yoğunluğu | %6 | Hazır |
| PRF.NET_THROUGHPUT | Ağ trafiği hızı | %6 | Hazır |
| PRF.PROC_COUNT | Program sayısı | %6 | Hazır |
| PRF.THREAD_COUNT | İş parçacığı sayısı | %6 | Hazır |
| PRF.HANDLE_COUNT | Tutamaç sayısı | %6 | Hazır |
| PRF.COMMIT | Sanal bellek taahhüdü | %6 | Hazır |
| PRF.CPU_FREQ | İşlemci anlık hızı | %6 | Hazır |
| PRF.SERVICE_COUNT | Çalışan servis sayısı | %6 | Hazır |
| PRF.BOOT_PERF | Açılış süresi analizi | %6 | Hazır |

## Güç (14)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| PWR.LOCK | Bilgisayarı kilitle | %35 | Hazır |
| PWR.SLEEP | Uyku moduna al | %40 | Hazır |
| PWR.HIBERNATE | Hazırda beklet | %40 | Hazır |
| PWR.LOGOFF | Oturumu kapat | %65 | Hazır |
| PWR.SHUTDOWN | Bilgisayarı kapat (30 sn) | %70 | Hazır |
| PWR.RESTART | Yeniden başlat (30 sn) | %70 | Hazır |
| PWR.CANCEL | Bekleyen kapatmayı iptal et | %5 | Hazır |
| PWR.PLAN_LIST | Güç planlarını listele | %3 | Hazır |
| PWR.PLAN_SET | Güç planını değiştir | %20 | Hazır |
| PWR.BATTERY_REPORT | Pil sağlık raporu | %5 | Hazır |
| PWR.SCHEDULE | Zamanlı kapatma kur | %65 | Hazır |
| PWR.REQUESTS | Uykuyu engelleyenler | %8 | Hazır |
| PWR.LASTWAKE | Son uyandıran neden | %5 | Hazır |
| PWR.SLEEP_STATES | Desteklenen uyku türleri | %3 | Hazır |

## Kayıt Defteri (12)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| REG.OP.READ | Kayıt işlemi: Anahtar oku | %25 | Hazır |
| REG.OP.WRITE | Kayıt işlemi: Değer yaz | %85 | Hazır |
| REG.OP.DELETE | Kayıt işlemi: Anahtar / değer sil | %90 | Hazır |
| REG.OP.CREATE | Kayıt işlemi: Yeni anahtar oluştur | %80 | Hazır |
| REG.OP.EXPORT | Kayıt işlemi: Dosyaya aktar | %40 | Hazır |
| REG.OP.IMPORT | Kayıt işlemi: .reg dosyası içe aktar | %92 | Hazır |
| REG.OP.SEARCH | Kayıt işlemi: Kayıt defterinde ara | %25 | Hazır |
| REG.HIVE.HKCU | Kovan erişimi: HKCU | %10 | Hazır |
| REG.HIVE.HKLM | Kovan erişimi: HKLM | %30 | Hazır |
| REG.HIVE.HKCR | Kovan erişimi: HKCR | %20 | Hazır |
| REG.HIVE.HKU | Kovan erişimi: HKU | %28 | Hazır |
| REG.HIVE.HKCC | Kovan erişimi: HKCC | %12 | Hazır |

## Ağ (36)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| NET.IPCONFIG | IP yapılandırması | %10 | Hazır |
| NET.GATEWAY | Varsayılan ağ geçidi | %6 | Hazır |
| NET.DNS_SERVERS | DNS sunucuları | %6 | Hazır |
| NET.NETSTAT | Aktif bağlantılar | %22 | Hazır |
| NET.LISTENING | Dinleyen portlar | %18 | Hazır |
| NET.ROUTE | Yönlendirme tablosu | %8 | Hazır |
| NET.ARP | Yakındaki cihazlar (ARP) | %12 | Hazır |
| NET.MAC | MAC adresleri | %5 | Hazır |
| NET.DNS_CACHE | DNS önbelleği | %40 | Hazır |
| NET.WIFI_LIST | Çevredeki Wi-Fi ağları | %10 | Hazır |
| NET.WIFI_SIGNAL | Bağlı Wi-Fi sinyali | %8 | Hazır |
| NET.WIFI_PROFILES | Kayıtlı Wi-Fi adları | %18 | Hazır |
| NET.FIREWALL_STATUS | Güvenlik duvarı durumu | %10 | Hazır |
| NET.FIREWALL_RULES | Güvenlik duvarı kuralları | %15 | Hazır |
| NET.SHARES | Ağ paylaşımları | %12 | Hazır |
| NET.MAPPED | Bağlı ağ sürücüleri | %10 | Hazır |
| NET.SESSIONS | Bu bilgisayara bağlı oturumlar | %15 | Hazır |
| NET.HOSTS_READ | Hosts dosyasını oku | %15 | Hazır |
| NET.PROXY | Proxy ayarı | %8 | Hazır |
| NET.ADAPTERS | Ağ kartı durumları | %8 | Hazır |
| NET.PROFILE | Ağ profili (genel/özel) | %6 | Hazır |
| NET.VPN_LIST | VPN bağlantıları | %10 | Hazır |
| NET.TCP_STATS | TCP istatistikleri | %5 | Hazır |
| NET.NETBIOS | NetBIOS adları | %5 | Hazır |
| NET.PING | Ping gönder | %10 | Hazır |
| NET.NSLOOKUP | Alan adı sorgula | %8 | Hazır |
| NET.TRACERT | Yol izleme | %10 | Hazır |
| NET.DNS_FLUSH | DNS önbelleğini temizle | %20 | Hazır |
| NET.WIFI_CONNECT | Kayıtlı Wi-Fi'ye bağlan | %35 | Hazır |
| NET.WIFI_DISCONNECT | Wi-Fi bağlantısını kes | %40 | Hazır |
| NET.FIREWALL_ADD | Güvenlik duvarına kural ekle | %85 | Hazır |
| NET.FIREWALL_DEL | Güvenlik duvarı kuralı sil | %85 | Hazır |
| NET.HOSTS_WRITE | Hosts dosyasını değiştir | %90 | Hazır |
| NET.PROXY_SET | Proxy ayarla | %80 | Hazır |
| NET.ADAPTER_TOGGLE | Ağ kartını aç/kapat | %70 | Hazır |
| NET.SPEEDTEST | İnternet hız testi | %5 | Hazır |

## Ses ve Kamera (14)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| AUD.VOLUME_GET | Ses seviyesini öğren | %3 | Hazır |
| AUD.VOLUME_SET | Ses seviyesini ayarla | %8 | Hazır |
| AUD.MUTE | Sesi sustur / aç | %6 | Hazır |
| AUD.PLAYSOUND | Uyarı sesi çal | %6 | Hazır |
| AUD.TTS | Yazıyı sesli okut | %10 | Hazır |
| AUD.MIC_LIST | Mikrofonları listele | %8 | Hazır |
| AUD.MIC_STREAM | Mikrofonu dinle | %92 | Hazır |
| AUD.SPEAKER_STREAM | Hoparlör sesini aktar | %55 | Hazır |
| AUD.CAM_LIST | Kameraları listele | %8 | Hazır |
| AUD.CAM_STREAM | Kamerayı canlı aç | %96 | Hazır |
| AUD.CAM_SNAPSHOT | Kameradan tek fotoğraf | %92 | Hazır |
| AUD.VOICE_CALL | Sesli görüşme | %60 | Hazır |
| AUD.VIDEO_CALL | Görüntülü görüşme | %75 | Hazır |
| AUD.DEVICE_SELECT | Varsayılan ses aygıtını seç | %12 | Hazır |

## Pencereler (12)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| WIN.LIST | Açık pencereleri listele | %15 | Hazır |
| WIN.FOCUS | Pencereyi öne getir | %25 | Hazır |
| WIN.MINIMIZE | Pencereyi küçült | %20 | Hazır |
| WIN.MAXIMIZE | Pencereyi büyüt | %20 | Hazır |
| WIN.CLOSE | Pencereyi kapat | %45 | Hazır |
| WIN.MOVE | Pencereyi taşı | %12 | Hazır |
| WIN.RESIZE | Pencereyi boyutlandır | %12 | Hazır |
| WIN.TOPMOST | Pencereyi hep üstte tut | %15 | Hazır |
| WIN.MINIMIZE_ALL | Tüm pencereleri küçült | %25 | Hazır |
| WIN.SNAP | Pencereyi yarım ekrana yasla | %10 | Hazır |
| WIN.VDESK_LIST | Sanal masaüstlerini gör | %8 | Hazır |
| WIN.VDESK_SWITCH | Sanal masaüstü değiştir | %15 | Hazır |

## Kullanıcılar (12)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| USR.LIST | Yerel kullanıcıları listele | %12 | Hazır |
| USR.CURRENT | Mevcut kullanıcı ve yetkileri | %10 | Hazır |
| USR.GROUPS | Yerel grupları listele | %10 | Hazır |
| USR.ADMINS | Yönetici grubu üyeleri | %12 | Hazır |
| USR.LOGGED | Oturum açmış kullanıcılar | %8 | Hazır |
| USR.POLICY | Parola ve kilit politikası | %10 | Hazır |
| USR.CREATE | Yeni kullanıcı oluştur | %90 | Hazır |
| USR.DELETE | Kullanıcı hesabını sil | %95 | Hazır |
| USR.GROUP_ADD | Hesabı gruba ekle | %92 | Hazır |
| USR.LOCKOUT_SET | Hesap kilitleme politikasını değiştir | %70 | Hazır |
| USR.SWITCH | Hızlı kullanıcı değiştir | %40 | Hazır |
| USR.PICTURE | Hesap resmini değiştir | %8 | Hazır |

## Yazılım (14)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| SFT.WINGET_LIST | winget program listesi | %10 | Hazır |
| SFT.WINGET_UPGRADES | Güncellemesi olan programlar | %10 | Hazır |
| SFT.STORE_APPS | Mağaza uygulamaları | %10 | Hazır |
| SFT.WINGET_INSTALL | Program yükle (winget) | %85 | Hazır |
| SFT.WINGET_UPGRADE | Programı güncelle (winget) | %60 | Hazır |
| SFT.UNINSTALL | Programı kaldır | %85 | Hazır |
| SFT.MSI_INSTALL | MSI paketi kur | %90 | Hazır |
| SFT.FEATURES | Windows özellikleri | %10 | Hazır |
| SFT.CAPABILITIES | Windows yetenekleri | %8 | Hazır |
| SFT.APPX_REMOVE | Mağaza uygulamasını kaldır | %70 | Hazır |
| SFT.DEFAULTS | Varsayılan program ilişkileri | %10 | Hazır |
| SFT.PORTABLE_RUN | Taşınabilir program çalıştır | %88 | Hazır |
| SFT.CHOCO_LIST | Chocolatey paketleri | %8 | Hazır |
| SFT.PIP_LIST | Python paketleri | %8 | Hazır |

## Güncelleme ve Yedek (12)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| UPD.HISTORY | Güncelleme geçmişi | %8 | Hazır |
| UPD.SERVICE_STATE | Windows Update servis durumu | %5 | Hazır |
| UPD.PENDING_REBOOT | Yeniden başlatma bekliyor mu | %5 | Hazır |
| UPD.RESTORE_POINTS | Geri yükleme noktaları | %8 | Hazır |
| UPD.RESTORE_CREATE | Geri yükleme noktası oluştur | %25 | Hazır |
| UPD.CHECK | Güncelleme ara | %10 | Hazır |
| UPD.INSTALL | Güncellemeleri yükle | %70 | Hazır |
| UPD.PAUSE | Güncellemeleri duraklat | %40 | Hazır |
| UPD.FILE_HISTORY | Dosya Geçmişi durumu | %6 | Hazır |
| UPD.BACKUP_RUN | Yedeklemeyi şimdi çalıştır | %40 | Hazır |
| UPD.DRIVER_LIST | Sürücü güncelleme geçmişi | %8 | Hazır |
| UPD.ROLLBACK | Güncellemeyi geri al | %80 | Hazır |

## Zamanlı Görevler (8)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| TSK.LIST | Zamanlı görevleri listele | %12 | Hazır |
| TSK.READY | Hazır durumdaki görevler | %10 | Hazır |
| TSK.DETAIL | Görev ayrıntısı | %12 | Hazır |
| TSK.CREATE | Yeni görev oluştur | %88 | Hazır |
| TSK.DELETE | Görevi sil | %70 | Hazır |
| TSK.RUN | Görevi hemen çalıştır | %60 | Hazır |
| TSK.ENABLE | Görevi etkinleştir | %50 | Hazır |
| TSK.DISABLE | Görevi devre dışı bırak | %55 | Hazır |

## Olay Günlükleri (13)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| LOG.SYSTEM | Sistem günlüğü (son 40) | %15 | Hazır |
| LOG.APPLICATION | Uygulama günlüğü (son 40) | %15 | Hazır |
| LOG.SECURITY | Güvenlik günlüğü (son 40) | %45 | Hazır |
| LOG.SETUP | Kurulum günlüğü (son 40) | %12 | Hazır |
| LOG.POWERSHELL | PowerShell günlüğü (son 40) | %25 | Hazır |
| LOG.ERRORS_24H | Son 24 saatin hataları | %15 | Hazır |
| LOG.LOGONS | Oturum açma olayları | %45 | Hazır |
| LOG.FAILED_LOGONS | Başarısız giriş denemeleri | %40 | Hazır |
| LOG.CRASHES | Program çökmeleri | %12 | Hazır |
| LOG.SHUTDOWNS | Kapanma / açılma geçmişi | %10 | Hazır |
| LOG.USB_EVENTS | USB takma/çıkarma geçmişi | %25 | Hazır |
| LOG.NEXORA_AUDIT | NEXORA denetim kaydı | %5 | Hazır |
| LOG.EXPORT | Günlüğü dosyaya aktar | %30 | Hazır |

## Tanılama (15)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| DGN.SFC_VERIFY | Sistem dosyası doğrulama | %12 | Hazır |
| DGN.DISM_CHECK | Windows imajı sağlık kontrolü | %10 | Hazır |
| DGN.CHKDSK_RO | Disk denetimi (salt okunur) | %10 | Hazır |
| DGN.MEMORY_TEST | Bellek tanılamayı planla | %40 | Hazır |
| DGN.RELIABILITY | Güvenilirlik geçmişi | %8 | Hazır |
| DGN.MINIDUMPS | Mavi ekran (minidump) dosyaları | %12 | Hazır |
| DGN.NET_DIAG | Ağ tanılaması | %10 | Hazır |
| DGN.INTERNET_CHECK | İnternet erişim testi | %6 | Hazır |
| DGN.TIME_SYNC | Saat eşitleme durumu | %5 | Hazır |
| DGN.GPU_DRIVER | Ekran kartı sürücü tarihi | %5 | Hazır |
| DGN.DISK_HEALTH | Disk sağlık durumu | %6 | Hazır |
| DGN.HEALTH_REPORT | Sistem sağlık raporu | %12 | Hazır |
| DGN.PROBLEM_DEVICES | Sorunlu aygıtlar | %8 | Hazır |
| DGN.STARTUP_IMPACT | Açılışı yavaşlatan programlar | %8 | Hazır |
| DGN.STORAGE_HEALTH | Depolama sağlık özeti | %6 | Hazır |

## Görünüm ve Ayarlar (24)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| UIX.WALLPAPER | Duvar kâğıdını değiştir | %12 | Hazır |
| UIX.THEME_DARK | Koyu temaya geç | %5 | Hazır |
| UIX.THEME_LIGHT | Açık temaya geç | %5 | Hazır |
| UIX.ACCENT | Vurgu rengini değiştir | %5 | Hazır |
| UIX.TASKBAR_ALIGN | Görev çubuğu hizası | %6 | Hazır |
| UIX.TASKBAR_AUTOHIDE | Görev çubuğunu otomatik gizle | %10 | Hazır |
| UIX.DESKTOP_ICONS | Masaüstü simgelerini göster/gizle | %8 | Hazır |
| UIX.SCREENSAVER | Ekran koruyucuyu ayarla | %8 | Hazır |
| UIX.LOCKSCREEN | Kilit ekranı resmi | %8 | Hazır |
| UIX.NOTIFICATIONS | Bildirimleri aç/kapat | %12 | Hazır |
| UIX.FOCUS_ASSIST | Rahatsız etme modu | %8 | Hazır |
| UIX.CURSOR_SIZE | İmleç boyutu ve rengi | %4 | Hazır |
| UIX.SOUND_SCHEME | Windows ses şeması | %5 | Hazır |
| UIX.MOUSE_SPEED | Fare hızı | %5 | Hazır |
| UIX.KEY_REPEAT | Tuş tekrar hızı | %5 | Hazır |
| UIX.EXPLORER_HIDDEN | Gizli dosyaları göster | %12 | Hazır |
| UIX.EXPLORER_EXT | Dosya uzantılarını göster | %6 | Hazır |
| UIX.START_LAYOUT | Başlat menüsü düzeni | %8 | Hazır |
| UIX.TIMEZONE_SET | Saat dilimini değiştir | %25 | Hazır |
| UIX.DATETIME_SET | Tarih ve saati değiştir | %40 | Hazır |
| UIX.DEFAULT_APPS | Varsayılan uygulamaları değiştir | %40 | Hazır |
| UIX.POWER_BUTTON | Güç düğmesi davranışı | %20 | Hazır |
| UIX.MULTITASK | Çoklu görev ayarları | %6 | Hazır |
| UIX.CLIPBOARD_HIST_SET | Pano geçmişini aç/kapat | %15 | Hazır |

## Erişilebilirlik (8)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| ACC.NARRATOR | Ekran okuyucu (Narrator) | %8 | Hazır |
| ACC.MAGNIFIER | Büyüteç | %5 | Hazır |
| ACC.HIGH_CONTRAST | Yüksek karşıtlık teması | %5 | Hazır |
| ACC.STICKY_KEYS | Yapışkan tuşlar | %5 | Hazır |
| ACC.FILTER_KEYS | Filtre tuşları | %5 | Hazır |
| ACC.CAPTIONS | Canlı altyazı | %5 | Hazır |
| ACC.VOICE_ACCESS | Sesle erişim | %8 | Hazır |
| ACC.COLOR_FILTER | Renk filtreleri | %4 | Hazır |

## Dil ve Bölge (6)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| LAN.KEYBOARD_LAYOUT | Klavye düzeni değiştir | %20 | Hazır |
| LAN.DISPLAY_LANG | Windows görüntü dili | %25 | Hazır |
| LAN.REGION | Bölge ayarı | %15 | Hazır |
| LAN.DATE_FORMAT | Tarih / saat biçimi | %6 | Hazır |
| LAN.LAYOUTS_LIST | Yüklü klavye düzenleri | %3 | Hazır |
| LAN.SPEECH | Konuşma tanıma dili | %8 | Hazır |

## İletişim (11)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| CHT.MESSAGEBOX | Ekranınıza mesaj kutusu göster | %5 | Hazır |
| CHT.TOAST | Köşe bildirimi gönder | %4 | Hazır |
| CHT.FILE_SHARE | Sohbetten dosya gönder | %25 | Hazır |
| CHT.ATTENTION | Dikkat çekme | %3 | Hazır |
| CHT.WHITEBOARD | Ortak beyaz tahta | %8 | Hazır |
| CHT.EMOJI | Tepki gönder | %2 | Hazır |
| CHT.NOTES | Ortak not defteri | %5 | Hazır |
| CHT.REMOTE_PRINT | Yazıcınızdan çıktı al | %55 | Hazır |
| CHT.HELP_PANEL | Yardım isteme paneli | %3 | Hazır |
| CHT.SCREEN_BACK | Yöneticinin ekranını size göster | %2 | Hazır |
| CHT.VOICE_NOTE | Sesli not bırak | %40 | Hazır |

## Güvenlik (sadece görme) (12)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| SEC.DEFENDER_STATUS | Defender durumu | %8 | Hazır |
| SEC.DEFENDER_THREATS | Defender tehdit geçmişi | %10 | Hazır |
| SEC.UAC_STATUS | UAC durumu | %5 | Hazır |
| SEC.BITLOCKER | BitLocker durumu | %6 | Hazır |
| SEC.SECUREBOOT | Secure Boot durumu | %5 | Hazır |
| SEC.TPM | TPM güvenlik çipi | %5 | Hazır |
| SEC.CERTS | Kök sertifikalar | %15 | Hazır |
| SEC.OPEN_PORTS | Açık port denetimi | %12 | Hazır |
| SEC.SMARTSCREEN | SmartScreen durumu | %5 | Hazır |
| SEC.FIREWALL_PROFILES | Duvar profil özeti | %6 | Hazır |
| SEC.ADMIN_SHARES | Yönetimsel paylaşımlar | %10 | Hazır |
| SEC.AUDIT_POLICY | Denetim politikası | %12 | Hazır |

## Aygıtlar (14)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| DEV.PNP_LIST | Aygıt listesi | %10 | Hazır |
| DEV.BLUETOOTH_LIST | Bluetooth aygıtları | %10 | Hazır |
| DEV.BLUETOOTH_TOGGLE | Bluetooth'u aç/kapat | %25 | Hazır |
| DEV.USB_EJECT | USB'yi güvenle çıkar | %30 | Hazır |
| DEV.DISABLE | Aygıtı devre dışı bırak | %75 | Hazır |
| DEV.ENABLE | Aygıtı etkinleştir | %55 | Hazır |
| DEV.DRIVER_UPDATE | Aygıt sürücüsünü güncelle | %70 | Hazır |
| DEV.MONITOR_SLEEP | Monitörü uyut | %15 | Hazır |
| DEV.MONITORS_DETECT | Monitörleri yeniden algıla | %8 | Hazır |
| DEV.GAMEPAD_LIST | Oyun kolu aygıtları | %4 | Hazır |
| DEV.USB_STORAGE | USB bellekler | %8 | Hazır |
| DEV.THUNDERBOLT | Thunderbolt/USB4 aygıtları | %5 | Hazır |
| DEV.BATTERY_DEVICES | Aksesuar pilleri | %5 | Hazır |
| DEV.SMARTCARD | Akıllı kart okuyucular | %8 | Hazır |

## Yazıcılar (8)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| PRN.LIST | Yazıcıları listele | %8 | Hazır |
| PRN.DEFAULT | Varsayılan yazıcı | %4 | Hazır |
| PRN.QUEUE | Yazdırma kuyruğu | %12 | Hazır |
| PRN.QUEUE_CLEAR | Yazdırma kuyruğunu temizle | %35 | Hazır |
| PRN.TEST_PAGE | Test sayfası yazdır | %15 | Hazır |
| PRN.DRIVERS | Yazıcı sürücüleri | %6 | Hazır |
| PRN.PORTS | Yazıcı bağlantı noktaları | %6 | Hazır |
| PRN.ADD_NETWORK | Ağ yazıcısı ekle | %50 | Hazır |

## Disk (12)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| DSK.VOLUMES | Birimleri listele | %8 | Hazır |
| DSK.FREE_SPACE | Boş alan özeti | %3 | Hazır |
| DSK.SMART | Disk SMART sağlığı | %6 | Hazır |
| DSK.PARTITION_LIST | Bölüm düzeni | %8 | Hazır |
| DSK.STORAGE_SENSE | Depolama Algılayıcısı durumu | %4 | Hazır |
| DSK.CLEANUP_TEMP | Geçici dosyaları temizle | %40 | Hazır |
| DSK.OPTIMIZE | Diski optimize et | %30 | Hazır |
| DSK.MOUNT_ISO | ISO dosyası bağla | %45 | Hazır |
| DSK.UNMOUNT | Bağlı imajı ayır | %40 | Hazır |
| DSK.LABEL | Sürücü adını değiştir | %25 | Hazır |
| DSK.FORMAT | Birimi biçimlendir | %100 | Hazır |
| DSK.PARTITION_EDIT | Bölümleri düzenle | %100 | Hazır |

## Tarayıcı ve Web (8)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| BRW.OPEN_URL | Adres aç | %20 | Hazır |
| BRW.DEFAULT_READ | Varsayılan tarayıcıyı öğren | %3 | Hazır |
| BRW.INSTALLED | Yüklü tarayıcılar | %4 | Hazır |
| BRW.EDGE | Edge aç | %8 | Hazır |
| BRW.CHROME | Chrome aç | %8 | Hazır |
| BRW.FIREFOX | Firefox aç | %8 | Hazır |
| BRW.CLEAR_CACHE | Tarayıcı önbelleğini temizle | %45 | Hazır |
| BRW.DOWNLOADS_OPEN | İndirilenler klasörünü aç | %12 | Hazır |

## Sanallaştırma ve Geliştirici (14)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| VRT.WSL_LIST | WSL dağıtımları | %6 | Hazır |
| VRT.HYPERV_VMS | Hyper-V sanal makineleri | %8 | Hazır |
| VRT.HYPERV_STATE | Hyper-V özelliği durumu | %4 | Hazır |
| VRT.DOCKER_PS | Docker kapsayıcıları | %8 | Hazır |
| VRT.GIT_VERSION | Git sürümü | %2 | Hazır |
| VRT.PYTHON_VERSION | Python sürümü | %2 | Hazır |
| VRT.NODE_VERSION | Node.js sürümü | %2 | Hazır |
| VRT.DOTNET_LIST | .NET sürümleri | %4 | Hazır |
| VRT.JAVA_VERSION | Java sürümü | %2 | Hazır |
| VRT.PATH_DIRS | PATH klasörleri | %6 | Hazır |
| VRT.DEVMODE | Geliştirici modu durumu | %4 | Hazır |
| VRT.WSL_RUN | WSL içinde komut çalıştır | %85 | Hazır |
| VRT.VM_START | Sanal makineyi başlat/durdur | %55 | Hazır |
| VRT.SANDBOX | Windows Sandbox aç | %30 | Hazır |

## Uygulama Aç (68)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| APP.NOTEPAD | Not Defteri aç | %10 | Hazır |
| APP.CALC | Hesap Makinesi aç | %5 | Hazır |
| APP.PAINT | Paint aç | %5 | Hazır |
| APP.EXPLORER | Dosya Gezgini aç | %10 | Hazır |
| APP.TASKMGR | Görev Yöneticisi aç | %12 | Hazır |
| APP.CONTROL | Denetim Masası aç | %12 | Hazır |
| APP.DEVMGMT | Aygıt Yöneticisi aç | %15 | Hazır |
| APP.DISKMGMT | Disk Yönetimi aç | %15 | Hazır |
| APP.EVENTVWR | Olay Görüntüleyici aç | %15 | Hazır |
| APP.SERVICES | Servisler penceresi aç | %15 | Hazır |
| APP.MSINFO | Sistem Bilgisi (msinfo32) aç | %8 | Hazır |
| APP.RESMON | Kaynak İzleyici aç | %8 | Hazır |
| APP.PERFMON | Performans İzleyici aç | %8 | Hazır |
| APP.SNIPPING | Ekran Alıntısı Aracı aç | %5 | Hazır |
| APP.CMD | Komut İstemi (görünür pencere) aç | %60 | Hazır |
| APP.POWERSHELL | PowerShell (görünür pencere) aç | %65 | Hazır |
| APP.REGEDIT | Kayıt Defteri Düzenleyici aç | %70 | Hazır |
| APP.MSCONFIG | Sistem Yapılandırması aç | %50 | Hazır |
| APP.MAGNIFY | Büyüteç penceresi aç | %3 | Hazır |
| APP.OSK | Ekran Klavyesi aç | %5 | Hazır |
| APP.CHARMAP | Karakter Eşlem Tablosu aç | %3 | Hazır |
| APP.MSTSC | Uzak Masaüstü Bağlantısı aç | %40 | Hazır |
| APP.COMPMGMT | Bilgisayar Yönetimi aç | %20 | Hazır |
| APP.TASKSCHD | Görev Zamanlayıcı penceresi aç | %20 | Hazır |
| APP.GPEDIT | Yerel Grup İlkesi Düzenleyici aç | %60 | Hazır |
| APP.LUSRMGR | Yerel Kullanıcılar ve Gruplar aç | %45 | Hazır |
| APP.SECPOL | Yerel Güvenlik İlkesi aç | %50 | Hazır |
| APP.WFADV | Gelişmiş Güvenlik Duvarı aç | %40 | Hazır |
| APP.CLEANMGR | Disk Temizleme aç | %15 | Hazır |
| APP.DFRGUI | Sürücüleri Optimize Et aç | %15 | Hazır |
| APP.DXDIAG | DirectX Tanılama Aracı aç | %8 | Hazır |
| APP.WINVER | Windows Sürüm Bilgisi aç | %2 | Hazır |
| APP.S_DISPLAY | Ayarlar: Ekran aç | %6 | Hazır |
| APP.S_SOUND | Ayarlar: Ses aç | %6 | Hazır |
| APP.S_WIFI | Ayarlar: Wi-Fi aç | %6 | Hazır |
| APP.S_NETWORK | Ayarlar: Ağ durumu aç | %6 | Hazır |
| APP.S_VPN | Ayarlar: VPN aç | %8 | Hazır |
| APP.S_BLUETOOTH | Ayarlar: Bluetooth aç | %6 | Hazır |
| APP.S_PRINTERS | Ayarlar: Yazıcılar aç | %6 | Hazır |
| APP.S_MOUSE | Ayarlar: Fare aç | %4 | Hazır |
| APP.S_TYPING | Ayarlar: Yazma aç | %4 | Hazır |
| APP.S_UPDATE | Ayarlar: Windows Update aç | %10 | Hazır |
| APP.S_APPS | Ayarlar: Uygulamalar aç | %10 | Hazır |
| APP.S_DEFAULTAPPS | Ayarlar: Varsayılan uygulamalar aç | %10 | Hazır |
| APP.S_PRIVACY | Ayarlar: Gizlilik aç | %8 | Hazır |
| APP.S_STORAGE | Ayarlar: Depolama aç | %6 | Hazır |
| APP.S_PERSONALIZE | Ayarlar: Kişiselleştirme aç | %4 | Hazır |
| APP.S_BACKGROUND | Ayarlar: Arka plan aç | %4 | Hazır |
| APP.S_COLORS | Ayarlar: Renkler aç | %4 | Hazır |
| APP.S_THEMES | Ayarlar: Temalar aç | %4 | Hazır |
| APP.S_TASKBAR | Ayarlar: Görev çubuğu aç | %4 | Hazır |
| APP.S_POWER | Ayarlar: Güç ve uyku aç | %6 | Hazır |
| APP.S_ABOUT | Ayarlar: Hakkında aç | %3 | Hazır |
| APP.S_ACCOUNTS | Ayarlar: Hesaplarınız aç | %10 | Hazır |
| APP.S_DATETIME | Ayarlar: Tarih ve saat aç | %6 | Hazır |
| APP.S_LANGUAGE | Ayarlar: Dil ve bölge aç | %6 | Hazır |
| APP.S_ACCESS | Ayarlar: Erişilebilirlik aç | %4 | Hazır |
| APP.S_GAMING | Ayarlar: Oyun aç | %4 | Hazır |
| APP.S_NOTIF | Ayarlar: Bildirimler aç | %4 | Hazır |
| APP.S_NIGHT | Ayarlar: Gece ışığı aç | %4 | Hazır |
| APP.S_DEFENDER | Windows Güvenliği aç | %12 | Hazır |
| APP.S_TROUBLESHOOT | Ayarlar: Sorun giderme aç | %6 | Hazır |
| APP.S_RECOVERY | Ayarlar: Kurtarma aç | %20 | Hazır |
| APP.S_ACTIVATION | Ayarlar: Etkinleştirme aç | %5 | Hazır |
| APP.S_DEVELOPERS | Ayarlar: Geliştiriciler aç | %6 | Hazır |
| APP.S_CAMERA | Ayarlar: Kamera gizliliği aç | %6 | Hazır |
| APP.S_MIC | Ayarlar: Mikrofon gizliliği aç | %6 | Hazır |
| APP.S_LOCATION | Ayarlar: Konum gizliliği aç | %6 | Hazır |

## Oturum (7)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| SES.STATS | Bağlantı istatistikleri | %3 | Hazır |
| SES.RECONNECT | Koparsa yeniden bağlanmayı dene | %10 | Hazır |
| SES.ELEVATED | Yükseltilmiş (yönetici) işlemler | %90 | Hazır |
| SES.MULTIVIEW | İkinci izleyici | %60 | Hazır |
| SES.SCHEDULE | Zamanlı oturum | %40 | Hazır |
| SES.EXTEND | Oturum süresini uzatma isteği | %5 | Hazır |
| SES.GOD_MODE | GOD MODE (tam erişim) | %100 | Hazır |

## Terminal (4)

| Anahtar | Yetki | Risk | Durum |
|---|---|---|---|
| TRM.EXEC_ANY | Herhangi bir komut çalıştır | %100 | Hazır |
| TRM.POWERSHELL_SCRIPT | PowerShell betiği çalıştır | %100 | Hazır |
| TRM.BATCH_SCRIPT | Toplu iş dosyası çalıştır | %100 | Hazır |
| TRM.ELEVATED_EXEC | Yükseltilmiş komut | %100 | Hazır |

