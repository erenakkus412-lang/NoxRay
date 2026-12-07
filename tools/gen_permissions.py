#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""NEXORA yetki kataloğu üreticisi (v2: birbirinden FARKLI yetkiler).
Çıktı: src/common/permissions_generated.cpp ve docs/PERMISSIONS.md
Çalıştır:  python tools/gen_permissions.py

Tasarım ilkeleri
- Temel paket (bağlanırken sorulur, varsayılan işaretli): ekran izleme + tam fare + tam klavye.
- Dosya / kayıt defteri işlemleri iki parçalıdır: "işlem" yetkisi + "konum/kovan" yetkisi gerekir.
- Hiçbir yetki başka bir yetkinin sadece sayı/harf değiştirilmiş kopyası değildir.
- Gizli kalma, kalıcılık, tuş kaydı, parola/kimlik bilgisi okuma, iz silme yetkisi YOKTUR.
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

CATS = [
    ("SCR", "Ekran"), ("INP", "Klavye ve Fare"), ("CLP", "Pano"), ("FIL", "Dosyalar"),
    ("PRC", "Süreçler"), ("SVC", "Servisler"), ("SYS", "Sistem Bilgisi"), ("PRF", "Performans"),
    ("PWR", "Güç"), ("REG", "Kayıt Defteri"), ("NET", "Ağ"), ("AUD", "Ses ve Kamera"),
    ("WIN", "Pencereler"), ("USR", "Kullanıcılar"), ("SFT", "Yazılım"), ("UPD", "Güncelleme ve Yedek"),
    ("TSK", "Zamanlı Görevler"), ("LOG", "Olay Günlükleri"), ("DGN", "Tanılama"), ("UIX", "Görünüm ve Ayarlar"),
    ("ACC", "Erişilebilirlik"), ("LAN", "Dil ve Bölge"), ("CHT", "İletişim"), ("SEC", "Güvenlik (sadece görme)"),
    ("DEV", "Aygıtlar"), ("PRN", "Yazıcılar"), ("DSK", "Disk"), ("BRW", "Tarayıcı ve Web"),
    ("VRT", "Sanallaştırma ve Geliştirici"), ("APP", "Uygulama Aç"), ("SES", "Oturum"), ("TRM", "Terminal"),
]
CAT_INDEX = {c[0]: i for i, c in enumerate(CATS)}

F_BASIC, F_GODONLY, F_IMPL = 1, 2, 4
perms = []


def A(key, cat, title, desc, risk, flags=0, cmd=None, impl=False, launch=None):
    if impl or cmd or launch:
        flags |= F_IMPL
    perms.append(dict(key=key, cat=cat, title=title, desc=desc, risk=max(1, min(100, risk)),
                      flags=flags, cmd=cmd, launch=launch))


def ps(s):
    return 'powershell -NoProfile -NonInteractive -Command "%s | Out-String -Width 200"' % s


def cim(cls, props=None, extra=""):
    p = (" | Select-Object " + props) if props else ""
    return ps("Get-CimInstance %s%s%s | Format-List" % (cls, extra, p))


# ======================================================================= EKRAN
A("SCR.VIEW", "SCR", "Ekranı canlı izle", "Ekranınızın canlı görüntüsünü görür.", 30, F_BASIC, impl=True)
A("SCR.SNAPSHOT", "SCR", "Tek kare ekran görüntüsü", "O anki ekranınızın tek bir resmini alır.", 25, impl=True)
A("SCR.RECORD", "SCR", "Ekran videosu kaydet", "Ekranınızı video olarak kaydeder (kayıt yönetici tarafında kalır).", 50)
A("SCR.MONITOR_PICK", "SCR", "Monitör seçimi", "Birden fazla monitörünüz varsa hangisinin izleneceğini seçer.", 28)
A("SCR.WINDOW_ONLY", "SCR", "Sadece tek pencereyi göster", "Tüm ekran yerine yalnızca seçilen pencereyi paylaşır.", 20)
A("SCR.RESOLUTION_GET", "SCR", "Çözünürlüğü öğren", "Ekran çözünürlüğünü ve monitör sayısını okur.", 5, impl=True)
A("SCR.RESOLUTION_SET", "SCR", "Çözünürlüğü değiştir", "Ekran çözünürlüğünü değiştirir.", 35)
A("SCR.REFRESH_RATE", "SCR", "Yenileme hızını değiştir", "Monitörün Hz değerini değiştirir.", 15)
A("SCR.ORIENTATION", "SCR", "Ekran yönünü çevir", "Ekranı yatay/dikey çevirir.", 18)
A("SCR.BRIGHTNESS", "SCR", "Parlaklığı ayarla", "Ekran parlaklığını değiştirir (dizüstü).", 10)
A("SCR.NIGHTLIGHT", "SCR", "Gece ışığını aç/kapat", "Mavi ışık filtresini değiştirir.", 8)
A("SCR.HDR", "SCR", "HDR'yi aç/kapat", "Yüksek dinamik aralık ayarını değiştirir.", 8)
A("SCR.DPI", "SCR", "Yazı/öğe ölçeğini değiştir", "Ekran ölçekleme yüzdesini değiştirir.", 12)
A("SCR.ANNOTATE", "SCR", "Ekranınıza çizim yap", "Yönetici ekranınızın üstüne işaret ve çizim koyar.", 12)
A("SCR.POINTER", "SCR", "İşaretçiyi vurgula", "Yöneticinin imlecini sizin ekranınızda renkli halkayla gösterir.", 6)
A("SCR.CLIPBOARD_IMG", "SCR", "Ekran görüntüsünü panoya al", "Ekran resmini panonuza kopyalar.", 25)

# ======================================================================= KLAVYE VE FARE (temel paket)
A("INP.MOUSE", "INP", "Tam fare kontrolü",
  "İmleci hareket ettirir; sol/sağ/orta tık, çift tık, sürükle-bırak ve tekerleği kullanır.", 45, F_BASIC, impl=True)
A("INP.KEYBOARD", "INP", "Tam klavye kontrolü",
  "Tüm tuşlara basar: harfler, rakamlar, F1-F12, Windows tuşu, Ctrl/Alt kısayolları.", 60, F_BASIC, impl=True)
A("INP.TOUCH", "INP", "Dokunmatik hareketler", "Dokunmatik ekran hareketleri (kaydırma, sıkıştırma) gönderir.", 35)
A("INP.MACRO", "INP", "Hazır makro çalıştır", "Önceden hazırlanmış bir tuş/fare dizisini otomatik çalıştırır.", 70)
A("INP.GAMEPAD", "INP", "Sanal oyun kolu", "Bilgisayarda sanal bir oyun kolu varmış gibi davranır.", 20)

# ======================================================================= PANO
A("CLP.READ_TEXT", "CLP", "Panodaki yazıyı oku", "Kopyaladığınız metni görür.", 50, impl=True)
A("CLP.WRITE_TEXT", "CLP", "Panoya yazı koy", "Panonuza metin yerleştirir.", 35, impl=True)
A("CLP.READ_IMAGE", "CLP", "Panodaki resmi oku", "Kopyaladığınız resmi görür.", 50)
A("CLP.WRITE_IMAGE", "CLP", "Panoya resim koy", "Panonuza resim yerleştirir.", 35)
A("CLP.READ_FILES", "CLP", "Kopyalanan dosya adlarını oku", "Dosya Gezgini'nde kopyaladığınız dosyaların adlarını görür.", 45)
A("CLP.HISTORY", "CLP", "Pano geçmişini oku", "Windows pano geçmişindeki eski kayıtları görür.", 65)
A("CLP.CLEAR", "CLP", "Panoyu temizle", "Panonuzu boşaltır.", 8)
A("CLP.SYNC", "CLP", "Panoyu iki yönlü eşitle", "Panolar arasında otomatik kopyalama yapar.", 55)

# ======================================================================= DOSYALAR (işlem + konum)
FOPS = [
    ("LIST", "Klasör içeriğini listele", "Bir klasördeki dosya ve klasör adlarını görür.", 15, True),
    ("READ", "Dosya içeriğini oku", "Bir dosyanın içeriğini (en çok 256 KB) okur.", 40, True),
    ("WRITE", "Dosya yaz / üzerine yaz", "Bir dosyaya içerik yazar, varsa üzerine yazar.", 60, True),
    ("CREATE", "Yeni dosya/klasör oluştur", "Boş yeni dosya ya da klasör oluşturur.", 40, True),
    ("DELETE", "Dosya / klasör sil", "Öğeyi Geri Dönüşüm Kutusu'na gönderir.", 75, True),
    ("PROPS", "Dosya özelliklerine bak", "Boyut ve öznitelik bilgisini okur.", 10, True),
    ("RENAME", "Yeniden adlandır", "Dosya veya klasörün adını değiştirir.", 50, False),
    ("COPY", "Kopyala", "Dosyayı başka yere kopyalar.", 40, False),
    ("MOVE", "Taşı", "Dosyayı başka yere taşır.", 55, False),
    ("SEARCH", "Ada göre ara", "Dosya adlarında arama yapar.", 20, False),
    ("OPEN", "Varsayılan uygulamayla aç", "Dosyayı sizin ekranınızda açar.", 45, False),
    ("ZIP", "Sıkıştır / zip yap", "Seçili dosyaları zip arşivi yapar.", 35, False),
]
for k, t, d, r, i in FOPS:
    A("FIL.OP." + k, "FIL", "Dosya işlemi: " + t, d + " (Konum yetkisi de gerekir.)", r, impl=i)
FLOCS = [
    ("DESKTOP", "Masaüstü", 5), ("DOCUMENTS", "Belgelerim", 12), ("DOWNLOADS", "İndirilenler", 6),
    ("PICTURES", "Resimler", 10), ("VIDEOS", "Videolar", 6), ("MUSIC", "Müzik", 4), ("TEMP", "Geçici dosyalar", 2),
    ("APPDATA", "AppData (program ayarları)", 25), ("USERPROFILE", "Kullanıcı klasörünün tamamı", 22),
    ("PUBLIC", "Ortak klasör", 4), ("ONEDRIVE", "OneDrive klasörü", 15), ("PROGRAMFILES", "Program Files", 22),
    ("WINDOWS", "Windows klasörü", 35), ("SYSTEM32", "System32 klasörü", 45), ("DRIVE_C", "C: sürücüsünün tamamı", 40),
    ("REMOVABLE", "USB / çıkarılabilir sürücüler", 12), ("NETWORK", "Ağ sürücüleri", 14),
]
for k, t, r in FLOCS:
    A("FIL.LOC." + k, "FIL", "Konum erişimi: " + t, "%s konumunda dosya işlemlerine izin verir." % t, r, impl=True)
A("FIL.RECENT", "FIL", "Son açılan dosyalar", "Yakın zamanda açtığınız dosyaların adlarını görür.", 40,
  cmd=ps("Get-ChildItem $env:APPDATA\\Microsoft\\Windows\\Recent | Sort-Object LastWriteTime -Descending | Select-Object -First 40 Name,LastWriteTime | Format-Table -AutoSize"))
A("FIL.TRASH_LIST", "FIL", "Geri Dönüşüm Kutusu'nu listele", "Çöpteki öğelerin adlarını görür.", 30,
  cmd=ps("(New-Object -ComObject Shell.Application).NameSpace(10).Items() | Select-Object Name,Size | Format-Table -AutoSize"))
A("FIL.TRASH_EMPTY", "FIL", "Geri Dönüşüm Kutusu'nu boşalt", "Çöpteki her şeyi kalıcı siler.", 70, cmd=ps("Clear-RecycleBin -Force"))
A("FIL.LARGEST", "FIL", "En büyük dosyaları bul", "Belgelerim içinde en büyük 20 dosyayı listeler.", 18,
  cmd=ps("Get-ChildItem -Path ([Environment]::GetFolderPath('MyDocuments')) -Recurse -File -ErrorAction SilentlyContinue | Sort-Object Length -Descending | Select-Object -First 20 FullName,Length | Format-Table -AutoSize"))
A("FIL.TEMP_SIZE", "FIL", "Geçici dosya boyutu", "Temp klasörünün toplam boyutunu hesaplar.", 5,
  cmd=ps("'{0:N0} MB' -f ((Get-ChildItem $env:TEMP -Recurse -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum / 1MB)"))
A("FIL.ASSOC", "FIL", "Dosya türü ilişkileri", "Hangi uzantının hangi programla açıldığını gösterir.", 8, cmd="assoc")
A("FIL.HASH", "FIL", "Dosya sağlama toplamı", "Bir dosyanın SHA-256 değerini hesaplar.", 12)
A("FIL.WATCH", "FIL", "Klasör değişim izleme", "Bir klasörde yeni/silinen dosyaları canlı bildirir.", 45)
A("FIL.DUPLICATES", "FIL", "Kopya dosya bulucu", "Aynı içerikli dosyaları tarar.", 25)

# ======================================================================= SÜREÇLER
A("PRC.LIST", "PRC", "Çalışan programları listele", "Açık programların listesini görür.", 15, cmd="tasklist /v")
A("PRC.TREE", "PRC", "Ana-alt program ilişkisi", "Hangi programın hangisini başlattığını görür.", 15,
  cmd=ps("Get-CimInstance Win32_Process | Select-Object -First 80 ProcessId,ParentProcessId,Name | Format-Table -AutoSize"))
A("PRC.KILL", "PRC", "Programı zorla kapat (PID)", "Numarası verilen bir programı sonlandırır.", 65, impl=True)
A("PRC.KILLTREE", "PRC", "Programı ve altındakileri kapat", "Bir programı ve başlattığı tüm alt programları kapatır.", 72)
A("PRC.SUSPEND", "PRC", "Programı dondur", "Bir programı geçici olarak duraklatır.", 45)
A("PRC.RESUME", "PRC", "Dondurulan programı sürdür", "Duraklatılmış programı devam ettirir.", 30)
A("PRC.PRIORITY", "PRC", "Program önceliğini değiştir", "Programın işlemci önceliğini ayarlar.", 30)
A("PRC.AFFINITY", "PRC", "Çekirdek seçimi", "Programın hangi işlemci çekirdeklerini kullanacağını seçer.", 30)
A("PRC.MODULES", "PRC", "Yüklü DLL listesi", "Bir programın yüklediği DLL dosyalarını görür.", 25)
A("PRC.HANDLES", "PRC", "Açık dosya tutamaçları", "Bir programın açık tuttuğu dosyaları görür.", 30)
A("PRC.SERVICES_BY", "PRC", "Programın taşıdığı servisler", "Hangi servislerin hangi programda çalıştığını görür.", 12, cmd="tasklist /svc")
A("PRC.NET_BY", "PRC", "Programların ağ bağlantıları", "Hangi programın hangi adrese bağlandığını görür.", 28,
  cmd=ps("Get-NetTCPConnection -State Established | Select-Object -First 60 LocalPort,RemoteAddress,RemotePort,OwningProcess | Format-Table -AutoSize"))
A("PRC.OWNERS", "PRC", "Program sahipleri", "Her programı hangi kullanıcının çalıştırdığını görür.", 15, cmd="tasklist /v /fo csv /nh")
A("PRC.FIND", "PRC", "Ada göre program ara", "Belirli bir ada sahip çalışan programı arar.", 10)

# ======================================================================= SERVİSLER
A("SVC.LIST", "SVC", "Tüm servisleri listele", "Bütün Windows servislerini ve durumlarını görür.", 12, cmd=ps("Get-Service | Format-Table -AutoSize"))
A("SVC.RUNNING", "SVC", "Çalışan servisler", "Sadece çalışmakta olan servisleri görür.", 12, cmd=ps("Get-Service | Where-Object Status -eq Running | Format-Table -AutoSize"))
A("SVC.STOPPED", "SVC", "Duran servisler", "Sadece durmuş servisleri görür.", 12, cmd=ps("Get-Service | Where-Object Status -eq Stopped | Format-Table -AutoSize"))
A("SVC.FAILED", "SVC", "Başlamayan otomatik servisler", "Otomatik olması gerekirken duran servisleri bulur.", 12,
  cmd=ps("Get-CimInstance Win32_Service | Where-Object { $_.StartMode -eq 'Auto' -and $_.State -ne 'Running' } | Select-Object Name,State | Format-Table -AutoSize"))
A("SVC.DRIVERS", "SVC", "Sürücü listesi", "Yüklü aygıt sürücülerini görür.", 15, cmd="driverquery")
A("SVC.START", "SVC", "Servis başlat", "Adı verilen servisi başlatır.", 60, impl=True)
A("SVC.STOP", "SVC", "Servis durdur", "Adı verilen servisi durdurur.", 65, impl=True)
A("SVC.RESTART", "SVC", "Servisi yeniden başlat", "Adı verilen servisi durdurup başlatır.", 65, impl=True)
A("SVC.STARTUP_AUTO", "SVC", "Servisi otomatik başlat yap", "Servis Windows ile otomatik başlasın.", 70)
A("SVC.STARTUP_MANUAL", "SVC", "Servisi elle başlat yap", "Servis yalnızca gerekince başlasın.", 65)
A("SVC.STARTUP_DISABLED", "SVC", "Servisi devre dışı bırak", "Servis hiç başlamasın.", 78)
A("SVC.RECOVERY", "SVC", "Servis hata kurtarma ayarı", "Servis çökünce ne yapılacağını değiştirir.", 60)

# ======================================================================= SİSTEM BİLGİSİ
SYSI = [
    ("OS", "İşletim sistemi sürümü", "Windows sürümünü, yapı numarasını ve mimarisini okur.", "Win32_OperatingSystem", "Caption,Version,BuildNumber,OSArchitecture"),
    ("CPU", "İşlemci modeli", "İşlemci adını, çekirdek sayısını ve hızını okur.", "Win32_Processor", "Name,NumberOfCores,NumberOfLogicalProcessors,MaxClockSpeed"),
    ("RAM", "Bellek modülleri", "RAM çubuklarının üreticisini, boyutunu ve hızını okur.", "Win32_PhysicalMemory", "Manufacturer,Capacity,Speed,PartNumber"),
    ("RAM_SLOTS", "Bellek yuvaları", "Anakartta kaç RAM yuvası olduğunu okur.", "Win32_PhysicalMemoryArray", "MemoryDevices,MaxCapacity"),
    ("GPU", "Ekran kartı", "Ekran kartı adını ve sürüm bilgisini okur.", "Win32_VideoController", "Name,AdapterRAM,DriverVersion"),
    ("GPU_MODE", "Ekran kartı görüntü modu", "Çözünürlük ve yenileme hızı bilgisini okur.", "Win32_VideoController", "VideoModeDescription,CurrentRefreshRate"),
    ("DISKS", "Fiziksel diskler", "Disk modeli, boyutu ve arayüzünü okur.", "Win32_DiskDrive", "Model,Size,InterfaceType,MediaType"),
    ("PARTITIONS", "Disk bölümleri", "Bölümlerin boyut ve türünü okur.", "Win32_DiskPartition", "Name,Size,Type"),
    ("LOGICAL", "Sürücü harfleri", "C:, D: gibi sürücülerin dosya sistemi ve boş alanını okur.", "Win32_LogicalDisk", "DeviceID,FileSystem,Size,FreeSpace"),
    ("BOARD", "Anakart", "Anakart üreticisi ve modelini okur.", "Win32_BaseBoard", "Manufacturer,Product"),
    ("BIOS", "BIOS sürümü", "BIOS üreticisi, sürümü ve tarihini okur.", "Win32_BIOS", "Manufacturer,SMBIOSBIOSVersion,ReleaseDate"),
    ("SERIAL", "Seri numarası", "Bilgisayarın BIOS seri numarasını okur.", "Win32_BIOS", "SerialNumber"),
    ("MODEL", "Bilgisayar modeli", "Üretici ve model adını okur.", "Win32_ComputerSystemProduct", "Vendor,Name,Version"),
    ("CHASSIS", "Kasa türü", "Masaüstü/dizüstü gibi kasa türünü okur.", "Win32_SystemEnclosure", "ChassisTypes,Manufacturer"),
    ("COMPUTER", "Bilgisayar özeti", "Ad, üretici, toplam RAM ve etki alanını okur.", "Win32_ComputerSystem", "Name,Manufacturer,Model,TotalPhysicalMemory,Domain"),
    ("DOMAIN", "Etki alanı / çalışma grubu", "Bilgisayarın bağlı olduğu alanı okur.", "Win32_ComputerSystem", "Domain,Workgroup,PartOfDomain"),
    ("BATTERY", "Pil durumu", "Pil yüzdesini ve şarj durumunu okur.", "Win32_Battery", "EstimatedChargeRemaining,BatteryStatus"),
    ("MONITORS", "Bağlı monitörler", "Monitör adı ve çözünürlüğünü okur.", "Win32_DesktopMonitor", "Name,ScreenWidth,ScreenHeight"),
    ("USB", "USB denetleyicileri", "Takılı USB aygıt bağlantılarını okur.", "Win32_USBControllerDevice", "Dependent"),
    ("STARTUP", "Başlangıç programları", "Windows ile açılan programları okur.", "Win32_StartupCommand", "Name,Command,Location"),
    ("TIMEZONE", "Saat dilimi", "Ayarlı saat dilimini okur.", "Win32_TimeZone", "Caption,Bias"),
    ("SOUND", "Ses kartları", "Ses aygıtlarının adını okur.", "Win32_SoundDevice", "Name,Status"),
    ("KEYBOARD", "Klavye aygıtları", "Takılı klavyelerin adını okur.", "Win32_Keyboard", "Name,Description"),
    ("MOUSE", "Fare aygıtları", "Takılı fare/izleme dörtgenini okur.", "Win32_PointingDevice", "Name,Manufacturer"),
    ("NICS", "Ağ kartları", "Ağ kartlarının MAC adresi ve hızını okur.", "Win32_NetworkAdapter", "Name,MACAddress,Speed"),
    ("PAGEFILE", "Sayfa dosyası", "Sanal bellek dosyası kullanımını okur.", "Win32_PageFileUsage", "Name,AllocatedBaseSize,CurrentUsage"),
    ("VIRT", "Sanallaştırma desteği", "İşlemcide sanallaştırmanın açık olup olmadığını okur.", "Win32_Processor", "VirtualizationFirmwareEnabled,VMMonitorModeExtensions"),
    ("INSTALLDATE", "Windows kurulum tarihi", "Windows'un ne zaman kurulduğunu okur.", "Win32_OperatingSystem", "InstallDate"),
    ("BOOTTIME", "Son açılış zamanı", "Bilgisayarın en son ne zaman açıldığını okur.", "Win32_OperatingSystem", "LastBootUpTime"),
]
for k, t, d, c, p in SYSI:
    A("SYS." + k, "SYS", t, d, 8, cmd=cim(c, p))
A("SYS.SYSTEMINFO", "SYS", "Tam sistem raporu", "systeminfo komutunun tüm çıktısını okur.", 12, cmd="systeminfo")
A("SYS.HOSTNAME", "SYS", "Bilgisayar adı", "Bilgisayarın ağdaki adını okur.", 3, cmd="hostname")
A("SYS.ENVVARS", "SYS", "Ortam değişkenleri", "PATH gibi ortam değişkenlerini okur.", 25, cmd=ps("Get-ChildItem Env: | Format-Table -AutoSize"))
A("SYS.HOTFIX", "SYS", "Yüklü Windows güncellemeleri", "Yüklü KB güncellemelerini listeler.", 8, cmd=ps("Get-HotFix | Format-Table -AutoSize"))
A("SYS.SOFTWARE", "SYS", "Yüklü programlar", "Kontrol Paneli'ndeki program listesini okur.", 12,
  cmd=ps("Get-ItemProperty HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* | Select-Object DisplayName,DisplayVersion | Sort-Object DisplayName | Format-Table -AutoSize"))
A("SYS.TEMPERATURE", "SYS", "Sıcaklık sensörü", "Termal bölge sıcaklığını okur (donanım destekliyorsa).", 5,
  cmd=ps("Get-CimInstance -Namespace root/wmi MSAcpi_ThermalZoneTemperature"))
A("SYS.LICENSE", "SYS", "Windows lisans durumu", "Windows'un etkin olup olmadığını okur (anahtarı göstermez).", 10,
  cmd="cscript //nologo %windir%\\System32\\slmgr.vbs /dli")
A("SYS.LOCALE", "SYS", "Bölgesel ayar özeti", "Dil, para birimi ve tarih biçimi ayarını okur.", 4, cmd=ps("Get-Culture | Format-List"))
A("SYS.FONTS", "SYS", "Yüklü yazı tipleri", "Yüklü yazı tiplerinin adlarını listeler.", 4,
  cmd=ps("Add-Type -AssemblyName System.Drawing; (New-Object System.Drawing.Text.InstalledFontCollection).Families | Select-Object -First 120 Name"))
A("SYS.UPTIME_TEXT", "SYS", "Açık kalma süresi (gün/saat)", "Bilgisayarın ne kadar süredir açık olduğunu okur.", 3,
  cmd=ps("(Get-Date) - (Get-CimInstance Win32_OperatingSystem).LastBootUpTime"))

# ======================================================================= PERFORMANS
PRF = [
    ("CPU_LOAD", "İşlemci yükü şu an", "İşlemcinin anlık yüzde kullanımını okur.", cim("Win32_Processor", "LoadPercentage,CurrentClockSpeed")),
    ("MEM_USAGE", "Bellek kullanımı şu an", "Boş/toplam RAM miktarını okur.", cim("Win32_OperatingSystem", "FreePhysicalMemory,TotalVisibleMemorySize")),
    ("TOP_CPU", "En çok işlemci kullananlar", "İşlemciyi en çok yoran 15 programı sıralar.", ps("Get-Process | Sort-Object CPU -Descending | Select-Object -First 15 Name,Id,CPU | Format-Table -AutoSize")),
    ("TOP_MEM", "En çok bellek kullananlar", "RAM'i en çok kullanan 15 programı sıralar.", ps("Get-Process | Sort-Object WS -Descending | Select-Object -First 15 Name,Id,WS | Format-Table -AutoSize")),
    ("DISK_QUEUE", "Disk yoğunluğu", "Disklerin anlık kuyruk ve hız bilgisini okur.", cim("Win32_PerfFormattedData_PerfDisk_PhysicalDisk", "Name,DiskReadsPerSec,DiskWritesPerSec,CurrentDiskQueueLength")),
    ("NET_THROUGHPUT", "Ağ trafiği hızı", "Ağ kartlarının anlık gönder/al hızını okur.", cim("Win32_PerfFormattedData_Tcpip_NetworkInterface", "Name,BytesReceivedPerSec,BytesSentPerSec")),
    ("PROC_COUNT", "Program sayısı", "Çalışan program sayısını okur.", ps("(Get-Process).Count")),
    ("THREAD_COUNT", "İş parçacığı sayısı", "Toplam iş parçacığı sayısını okur.", ps("(Get-Process | Measure-Object Threads -Sum).Sum")),
    ("HANDLE_COUNT", "Tutamaç sayısı", "Toplam açık tutamaç sayısını okur.", ps("(Get-Process | Measure-Object Handles -Sum).Sum")),
    ("COMMIT", "Sanal bellek taahhüdü", "Kullanılan ve ayrılan sanal bellek miktarını okur.", cim("Win32_PerfFormattedData_PerfOS_Memory", "CommittedBytes,CommitLimit,PageFaultsPersec")),
    ("CPU_FREQ", "İşlemci anlık hızı", "İşlemci saat hızını okur.", cim("Win32_Processor", "CurrentClockSpeed,MaxClockSpeed")),
    ("SERVICE_COUNT", "Çalışan servis sayısı", "Kaç servisin çalıştığını sayar.", ps("(Get-Service | Where-Object Status -eq Running).Count")),
    ("BOOT_PERF", "Açılış süresi analizi", "Son açılışın kaç saniye sürdüğünü okur.", ps("Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-Diagnostics-Performance/Operational';Id=100} -MaxEvents 3 | Format-List TimeCreated,Message")),
]
for k, t, d, c in PRF:
    A("PRF." + k, "PRF", t, d, 6, cmd=c)

# ======================================================================= GÜÇ
A("PWR.LOCK", "PWR", "Bilgisayarı kilitle", "Windows oturumunu kilitler (parola gerekir).", 35, cmd="rundll32.exe user32.dll,LockWorkStation")
A("PWR.SLEEP", "PWR", "Uyku moduna al", "Bilgisayarı uykuya alır.", 40, cmd="rundll32.exe powrprof.dll,SetSuspendState 0,1,0")
A("PWR.HIBERNATE", "PWR", "Hazırda beklet", "Belleği diske yazıp kapatır.", 40, cmd="shutdown /h")
A("PWR.LOGOFF", "PWR", "Oturumu kapat", "Kullanıcı oturumunu kapatır; kaydedilmemiş işler kaybolabilir.", 65, cmd="shutdown /l")
A("PWR.SHUTDOWN", "PWR", "Bilgisayarı kapat (30 sn)", "30 saniye sonra kapatır; iptal edilebilir.", 70, cmd='shutdown /s /t 30 /c "NEXORA: uzaktan kapatma isteği"')
A("PWR.RESTART", "PWR", "Yeniden başlat (30 sn)", "30 saniye sonra yeniden başlatır; iptal edilebilir.", 70, cmd='shutdown /r /t 30 /c "NEXORA: uzaktan yeniden başlatma isteği"')
A("PWR.CANCEL", "PWR", "Bekleyen kapatmayı iptal et", "Başlamış kapatma/yeniden başlatma sayacını durdurur.", 5, cmd="shutdown /a")
A("PWR.PLAN_LIST", "PWR", "Güç planlarını listele", "Dengeli, Yüksek performans gibi planları görür.", 3, cmd="powercfg /list")
A("PWR.PLAN_SET", "PWR", "Güç planını değiştir", "Aktif güç planını değiştirir.", 20)
A("PWR.BATTERY_REPORT", "PWR", "Pil sağlık raporu", "Pil ömrü ve şarj döngüsü raporu hazırlar.", 5)
A("PWR.SCHEDULE", "PWR", "Zamanlı kapatma kur", "Belirli saatte kapanmayı ayarlar.", 65)
A("PWR.REQUESTS", "PWR", "Uykuyu engelleyenler", "Uykuya geçişi hangi programın engellediğini görür.", 8, cmd="powercfg /requests")
A("PWR.LASTWAKE", "PWR", "Son uyandıran neden", "Bilgisayarı en son neyin uyandırdığını görür.", 5, cmd="powercfg /lastwake")
A("PWR.SLEEP_STATES", "PWR", "Desteklenen uyku türleri", "Hangi uyku modlarının kullanılabildiğini görür.", 3, cmd="powercfg /a")

# ======================================================================= KAYIT DEFTERİ (işlem + kovan)
ROPS = [("READ", "Anahtar oku", "Bir kayıt anahtarının değerlerini okur.", 25, True),
        ("WRITE", "Değer yaz", "Bir kayıt değerini değiştirir veya ekler.", 85, False),
        ("DELETE", "Anahtar / değer sil", "Kayıt defterinden anahtar veya değer siler.", 90, False),
        ("CREATE", "Yeni anahtar oluştur", "Yeni bir kayıt anahtarı oluşturur.", 80, False),
        ("EXPORT", "Dosyaya aktar", "Bir dalı .reg dosyasına aktarır.", 40, False),
        ("IMPORT", ".reg dosyası içe aktar", "Bir .reg dosyasındaki değişiklikleri uygular.", 92, False),
        ("SEARCH", "Kayıt defterinde ara", "Anahtar/değer adlarında arama yapar.", 25, False)]
for k, t, d, r, i in ROPS:
    A("REG.OP." + k, "REG", "Kayıt işlemi: " + t, d + " (Kovan yetkisi de gerekir.)", r, impl=i)
for k, t, d, r in [("HKCU", "HKEY_CURRENT_USER", "Yalnızca sizin kullanıcı ayarlarınız", 10),
                   ("HKLM", "HKEY_LOCAL_MACHINE", "Tüm bilgisayarın ayarları", 30),
                   ("HKCR", "HKEY_CLASSES_ROOT", "Dosya türü ve COM kayıtları", 20),
                   ("HKU", "HKEY_USERS", "Bütün kullanıcıların ayarları", 28),
                   ("HKCC", "HKEY_CURRENT_CONFIG", "Güncel donanım profili", 12)]:
    A("REG.HIVE." + k, "REG", "Kovan erişimi: " + k, "%s (%s) üzerinde kayıt işlemlerine izin verir." % (d, t), r, impl=True)

# ======================================================================= AĞ
NETC = [
    ("IPCONFIG", "IP yapılandırması", "Tüm ağ kartlarının IP, ağ geçidi ve DNS bilgisini okur.", "ipconfig /all", 10),
    ("GATEWAY", "Varsayılan ağ geçidi", "Modem/yönlendirici adresini okur.", ps("Get-NetRoute -DestinationPrefix 0.0.0.0/0 | Format-Table -AutoSize"), 6),
    ("DNS_SERVERS", "DNS sunucuları", "Kullanılan DNS sunucu adreslerini okur.", ps("Get-DnsClientServerAddress | Format-Table -AutoSize"), 6),
    ("NETSTAT", "Aktif bağlantılar", "Bilgisayarın şu an kurduğu ağ bağlantılarını görür.", "netstat -ano", 22),
    ("LISTENING", "Dinleyen portlar", "Dışarıdan bağlantı bekleyen portları görür.", ps("Get-NetTCPConnection -State Listen | Format-Table -AutoSize"), 18),
    ("ROUTE", "Yönlendirme tablosu", "Ağ yönlendirme kurallarını okur.", "route print", 8),
    ("ARP", "Yakındaki cihazlar (ARP)", "Aynı ağdaki cihazların MAC adreslerini görür.", "arp -a", 12),
    ("MAC", "MAC adresleri", "Bu bilgisayarın MAC adreslerini okur.", "getmac /v", 5),
    ("DNS_CACHE", "DNS önbelleği", "Son ziyaret edilen alan adlarını görür.", "ipconfig /displaydns", 40),
    ("WIFI_LIST", "Çevredeki Wi-Fi ağları", "Menzildeki Wi-Fi ağlarını listeler.", "netsh wlan show networks", 10),
    ("WIFI_SIGNAL", "Bağlı Wi-Fi sinyali", "Bağlı olduğunuz Wi-Fi'nin sinyal gücünü okur.", "netsh wlan show interfaces", 8),
    ("WIFI_PROFILES", "Kayıtlı Wi-Fi adları", "Daha önce bağlandığınız ağların adlarını (şifresiz) okur.", "netsh wlan show profiles", 18),
    ("FIREWALL_STATUS", "Güvenlik duvarı durumu", "Duvarın profil bazında açık/kapalı durumunu okur.", "netsh advfirewall show allprofiles", 10),
    ("FIREWALL_RULES", "Güvenlik duvarı kuralları", "Tanımlı gelen/giden kuralları okur.", "netsh advfirewall firewall show rule name=all", 15),
    ("SHARES", "Ağ paylaşımları", "Bu bilgisayarın paylaştığı klasörleri görür.", "net share", 12),
    ("MAPPED", "Bağlı ağ sürücüleri", "Bağlanmış ağ sürücülerini görür.", "net use", 10),
    ("SESSIONS", "Bu bilgisayara bağlı oturumlar", "Ağdan bağlanan kullanıcıları görür.", "net session", 15),
    ("HOSTS_READ", "Hosts dosyasını oku", "Alan adı yönlendirme dosyasını okur.", "type %SystemRoot%\\System32\\drivers\\etc\\hosts", 15),
    ("PROXY", "Proxy ayarı", "Sistem proxy yapılandırmasını okur.", "netsh winhttp show proxy", 8),
    ("ADAPTERS", "Ağ kartı durumları", "Kartların açık/kapalı ve hız durumunu okur.", ps("Get-NetAdapter | Format-Table -AutoSize"), 8),
    ("PROFILE", "Ağ profili (genel/özel)", "Bağlı ağın güven düzeyini okur.", ps("Get-NetConnectionProfile | Format-List"), 6),
    ("VPN_LIST", "VPN bağlantıları", "Tanımlı VPN bağlantılarını listeler.", ps("Get-VpnConnection | Format-List Name,ServerAddress,ConnectionStatus"), 10),
    ("TCP_STATS", "TCP istatistikleri", "Ağ protokol sayaçlarını okur.", "netstat -s -p tcp", 5),
    ("NETBIOS", "NetBIOS adları", "Yerel NetBIOS ad tablosunu okur.", "nbtstat -n", 5),
]
for k, t, d, c, r in NETC:
    A("NET." + k, "NET", t, d, r, cmd=c)
A("NET.PING", "NET", "Ping gönder", "Bir adrese 4 ping atıp yanıt süresini ölçer.", 10, impl=True)
A("NET.NSLOOKUP", "NET", "Alan adı sorgula", "Bir alan adının IP adresini sorgular.", 8, impl=True)
A("NET.TRACERT", "NET", "Yol izleme", "Bir adrese giden yolu adım adım izler.", 10)
A("NET.DNS_FLUSH", "NET", "DNS önbelleğini temizle", "DNS önbelleğini siler.", 20, cmd="ipconfig /flushdns")
A("NET.WIFI_CONNECT", "NET", "Kayıtlı Wi-Fi'ye bağlan", "Daha önce kayıtlı bir Wi-Fi'ye geçer.", 35)
A("NET.WIFI_DISCONNECT", "NET", "Wi-Fi bağlantısını kes", "Wi-Fi bağlantısını kapatır.", 40)
A("NET.FIREWALL_ADD", "NET", "Güvenlik duvarına kural ekle", "Yeni bir izin/engel kuralı ekler.", 85)
A("NET.FIREWALL_DEL", "NET", "Güvenlik duvarı kuralı sil", "Mevcut bir duvar kuralını siler.", 85)
A("NET.HOSTS_WRITE", "NET", "Hosts dosyasını değiştir", "Alan adı yönlendirmesini değiştirir (yönlendirme riski).", 90)
A("NET.PROXY_SET", "NET", "Proxy ayarla", "Tüm trafiğin gideceği proxy adresini değiştirir.", 80)
A("NET.ADAPTER_TOGGLE", "NET", "Ağ kartını aç/kapat", "Bir ağ kartını devre dışı bırakır veya açar.", 70)
A("NET.SPEEDTEST", "NET", "İnternet hız testi", "İndirme/yükleme hızını ölçer.", 5)

# ======================================================================= SES VE KAMERA
A("AUD.VOLUME_GET", "AUD", "Ses seviyesini öğren", "Hoparlör ses düzeyini okur.", 3)
A("AUD.VOLUME_SET", "AUD", "Ses seviyesini ayarla", "Hoparlör ses düzeyini değiştirir.", 8)
A("AUD.MUTE", "AUD", "Sesi sustur / aç", "Hoparlörü sessize alır veya açar.", 6)
A("AUD.PLAYSOUND", "AUD", "Uyarı sesi çal", "Bilgisayarınızda kısa bir uyarı sesi çalar.", 6, impl=True)
A("AUD.TTS", "AUD", "Yazıyı sesli okut", "Yöneticinin yazdığı metni bilgisayarınız yüksek sesle okur.", 10)
A("AUD.MIC_LIST", "AUD", "Mikrofonları listele", "Takılı mikrofonların adlarını görür.", 8,
  cmd=ps("Get-PnpDevice -Class AudioEndpoint -PresentOnly | Format-Table FriendlyName,Status -AutoSize"))
A("AUD.MIC_STREAM", "AUD", "Mikrofonu dinle", "MİKROFONUNUZDAN SES ALIR. Aktifken ekranda kırmızı uyarı çıkar.", 92)
A("AUD.SPEAKER_STREAM", "AUD", "Hoparlör sesini aktar", "Bilgisayarınızdan çıkan sesi yöneticiye iletir.", 55)
A("AUD.CAM_LIST", "AUD", "Kameraları listele", "Takılı kameraların adlarını görür.", 8,
  cmd=ps("Get-PnpDevice -Class Camera,Image -PresentOnly -ErrorAction SilentlyContinue | Format-Table FriendlyName,Status -AutoSize"))
A("AUD.CAM_STREAM", "AUD", "Kamerayı canlı aç", "KAMERANIZDAN GÖRÜNTÜ ALIR. Aktifken ekranda kırmızı uyarı çıkar.", 96)
A("AUD.CAM_SNAPSHOT", "AUD", "Kameradan tek fotoğraf", "Kameranızdan bir fotoğraf çeker.", 92)
A("AUD.VOICE_CALL", "AUD", "Sesli görüşme", "Karşılıklı sesli görüşme başlatır.", 60)
A("AUD.VIDEO_CALL", "AUD", "Görüntülü görüşme", "Karşılıklı görüntülü görüşme başlatır.", 75)
A("AUD.DEVICE_SELECT", "AUD", "Varsayılan ses aygıtını seç", "Hoparlör/mikrofon varsayılanını değiştirir.", 12)

# ======================================================================= PENCERELER
A("WIN.LIST", "WIN", "Açık pencereleri listele", "Başlığı olan pencerelerin listesini görür.", 15,
  cmd=ps("Get-Process | Where-Object MainWindowTitle | Format-Table Id,Name,MainWindowTitle -AutoSize"))
A("WIN.FOCUS", "WIN", "Pencereyi öne getir", "Seçilen pencereyi en üste çıkarır.", 25)
A("WIN.MINIMIZE", "WIN", "Pencereyi küçült", "Seçilen pencereyi görev çubuğuna indirir.", 20)
A("WIN.MAXIMIZE", "WIN", "Pencereyi büyüt", "Seçilen pencereyi tam ekran yapar.", 20)
A("WIN.CLOSE", "WIN", "Pencereyi kapat", "Seçilen pencereyi kapatır (kaydedilmemiş iş uyarısı çıkabilir).", 45)
A("WIN.MOVE", "WIN", "Pencereyi taşı", "Pencereyi ekranda başka yere kaydırır.", 12)
A("WIN.RESIZE", "WIN", "Pencereyi boyutlandır", "Pencerenin genişlik/yüksekliğini değiştirir.", 12)
A("WIN.TOPMOST", "WIN", "Pencereyi hep üstte tut", "Pencere diğerlerinin altına inmesin.", 15)
A("WIN.MINIMIZE_ALL", "WIN", "Tüm pencereleri küçült", "Masaüstünü gösterir.", 25)
A("WIN.SNAP", "WIN", "Pencereyi yarım ekrana yasla", "Pencereyi ekranın sağına/soluna dizer.", 10)
A("WIN.VDESK_LIST", "WIN", "Sanal masaüstlerini gör", "Kaç sanal masaüstü açık olduğunu görür.", 8)
A("WIN.VDESK_SWITCH", "WIN", "Sanal masaüstü değiştir", "Başka sanal masaüstüne geçer.", 15)

# ======================================================================= KULLANICILAR
A("USR.LIST", "USR", "Yerel kullanıcıları listele", "Bilgisayardaki hesap adlarını görür.", 12, cmd="net user")
A("USR.CURRENT", "USR", "Mevcut kullanıcı ve yetkileri", "Oturumdaki kullanıcıyı ve grup üyeliklerini görür.", 10, cmd="whoami /all")
A("USR.GROUPS", "USR", "Yerel grupları listele", "Yerel grup adlarını görür.", 10, cmd="net localgroup")
A("USR.ADMINS", "USR", "Yönetici grubu üyeleri", "Kimlerin yönetici olduğunu görür.", 12, cmd="net localgroup Administrators")
A("USR.LOGGED", "USR", "Oturum açmış kullanıcılar", "Şu an oturum açık hesapları görür.", 8, cmd="query user")
A("USR.POLICY", "USR", "Parola ve kilit politikası", "Parola uzunluğu/kilitleme kurallarını okur.", 10, cmd="net accounts")
A("USR.CREATE", "USR", "Yeni kullanıcı oluştur", "Yeni bir Windows hesabı ekler.", 90)
A("USR.DELETE", "USR", "Kullanıcı hesabını sil", "Bir Windows hesabını siler.", 95)
A("USR.GROUP_ADD", "USR", "Hesabı gruba ekle", "Bir hesabı (ör. Yöneticiler) bir gruba ekler.", 92)
A("USR.LOCKOUT_SET", "USR", "Hesap kilitleme politikasını değiştir", "Yanlış parola sayısı sınırını değiştirir.", 70)
A("USR.SWITCH", "USR", "Hızlı kullanıcı değiştir", "Başka hesaba geçiş ekranını açar.", 40)
A("USR.PICTURE", "USR", "Hesap resmini değiştir", "Kullanıcı hesap fotoğrafını değiştirir.", 8)

# ======================================================================= YAZILIM
A("SFT.WINGET_LIST", "SFT", "winget program listesi", "winget'in bildiği yüklü programları listeler.", 10, cmd="winget list")
A("SFT.WINGET_UPGRADES", "SFT", "Güncellemesi olan programlar", "Yeni sürümü çıkmış programları listeler.", 10, cmd="winget upgrade")
A("SFT.STORE_APPS", "SFT", "Mağaza uygulamaları", "Microsoft Store uygulamalarını listeler.", 10,
  cmd=ps("Get-AppxPackage | Select-Object Name,Version | Format-Table -AutoSize"))
A("SFT.WINGET_INSTALL", "SFT", "Program yükle (winget)", "winget ile yeni program kurar.", 85)
A("SFT.WINGET_UPGRADE", "SFT", "Programı güncelle (winget)", "winget ile bir programı günceller.", 60)
A("SFT.UNINSTALL", "SFT", "Programı kaldır", "Yüklü bir programı siler.", 85)
A("SFT.MSI_INSTALL", "SFT", "MSI paketi kur", "Bir MSI yükleyici paketini çalıştırır.", 90)
A("SFT.FEATURES", "SFT", "Windows özellikleri", "Açık/kapalı Windows özelliklerini listeler.", 10,
  cmd=ps("Get-WindowsOptionalFeature -Online | Where-Object State -eq Enabled | Format-Table FeatureName -AutoSize"))
A("SFT.CAPABILITIES", "SFT", "Windows yetenekleri", "Yüklü isteğe bağlı Windows bileşenlerini listeler.", 8,
  cmd=ps("Get-WindowsCapability -Online | Where-Object State -eq Installed | Format-Table Name -AutoSize"))
A("SFT.APPX_REMOVE", "SFT", "Mağaza uygulamasını kaldır", "Bir Mağaza uygulamasını siler.", 70)
A("SFT.DEFAULTS", "SFT", "Varsayılan program ilişkileri", "Varsayılan uygulama seçimlerini okur.", 10)
A("SFT.PORTABLE_RUN", "SFT", "Taşınabilir program çalıştır", "Verilen yoldaki programı çalıştırır.", 88)
A("SFT.CHOCO_LIST", "SFT", "Chocolatey paketleri", "Chocolatey ile kurulu paketleri listeler.", 8, cmd="choco list")
A("SFT.PIP_LIST", "SFT", "Python paketleri", "pip ile kurulu Python paketlerini listeler.", 8, cmd="pip list")

# ======================================================================= GÜNCELLEME VE YEDEK
A("UPD.HISTORY", "UPD", "Güncelleme geçmişi", "Son yüklenen Windows güncellemelerini görür.", 8,
  cmd=ps("Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 25 | Format-Table -AutoSize"))
A("UPD.SERVICE_STATE", "UPD", "Windows Update servis durumu", "Güncelleme servisinin çalışıp çalışmadığını okur.", 5, cmd=ps("Get-Service wuauserv,bits,cryptsvc | Format-Table -AutoSize"))
A("UPD.PENDING_REBOOT", "UPD", "Yeniden başlatma bekliyor mu", "Güncelleme için yeniden başlatma gerekip gerekmediğini okur.", 5,
  cmd=ps("Test-Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\WindowsUpdate\\Auto Update\\RebootRequired'"))
A("UPD.RESTORE_POINTS", "UPD", "Geri yükleme noktaları", "Mevcut sistem geri yükleme noktalarını listeler.", 8, cmd=ps("Get-ComputerRestorePoint | Format-Table -AutoSize"))
A("UPD.RESTORE_CREATE", "UPD", "Geri yükleme noktası oluştur", "Şimdi bir geri yükleme noktası oluşturur.", 25)
A("UPD.CHECK", "UPD", "Güncelleme ara", "Yeni Windows güncellemesi arar.", 10)
A("UPD.INSTALL", "UPD", "Güncellemeleri yükle", "Bulunan güncellemeleri yükler (yeniden başlatma gerekebilir).", 70)
A("UPD.PAUSE", "UPD", "Güncellemeleri duraklat", "Otomatik güncellemeleri bir süre durdurur.", 40)
A("UPD.FILE_HISTORY", "UPD", "Dosya Geçmişi durumu", "Dosya Geçmişi yedeklemesinin açık olup olmadığını okur.", 6)
A("UPD.BACKUP_RUN", "UPD", "Yedeklemeyi şimdi çalıştır", "Yapılandırılmış yedeklemeyi başlatır.", 40)
A("UPD.DRIVER_LIST", "UPD", "Sürücü güncelleme geçmişi", "Yüklenen aygıt sürücülerinin tarihlerini okur.", 8,
  cmd=ps("Get-CimInstance Win32_PnPSignedDriver | Select-Object -First 60 DeviceName,DriverVersion,DriverDate | Format-Table -AutoSize"))
A("UPD.ROLLBACK", "UPD", "Güncellemeyi geri al", "Son güncellemeyi kaldırır.", 80)

# ======================================================================= ZAMANLI GÖREVLER
A("TSK.LIST", "TSK", "Zamanlı görevleri listele", "Tanımlı tüm zamanlı görevleri görür.", 12, cmd="schtasks /query /fo LIST")
A("TSK.READY", "TSK", "Hazır durumdaki görevler", "Çalışmaya hazır görevleri filtreler.", 10,
  cmd=ps("Get-ScheduledTask | Where-Object State -eq Ready | Select-Object -First 80 TaskName,TaskPath | Format-Table -AutoSize"))
A("TSK.DETAIL", "TSK", "Görev ayrıntısı", "Bir görevin tetikleyici ve eylemini görür.", 12)
A("TSK.CREATE", "TSK", "Yeni görev oluştur", "Zamanlı yeni bir görev kurar.", 88)
A("TSK.DELETE", "TSK", "Görevi sil", "Bir zamanlı görevi siler.", 70)
A("TSK.RUN", "TSK", "Görevi hemen çalıştır", "Bir görevi şimdi tetikler.", 60)
A("TSK.ENABLE", "TSK", "Görevi etkinleştir", "Kapalı bir görevi açar.", 50)
A("TSK.DISABLE", "TSK", "Görevi devre dışı bırak", "Bir görevi kapatır.", 55)

# ======================================================================= OLAY GÜNLÜKLERİ (yalnızca okuma/aktarma)
def evlog(name, n=40):
    return ps("Get-WinEvent -LogName '%s' -MaxEvents %d | Format-List TimeCreated,Id,LevelDisplayName,Message" % (name, n))

A("LOG.SYSTEM", "LOG", "Sistem günlüğü (son 40)", "Windows sistem olaylarını okur.", 15, cmd=evlog("System"))
A("LOG.APPLICATION", "LOG", "Uygulama günlüğü (son 40)", "Programların kayıt ettiği olayları okur.", 15, cmd=evlog("Application"))
A("LOG.SECURITY", "LOG", "Güvenlik günlüğü (son 40)", "Oturum açma gibi güvenlik olaylarını okur.", 45, cmd=evlog("Security"))
A("LOG.SETUP", "LOG", "Kurulum günlüğü (son 40)", "Kurulum ve güncelleme olaylarını okur.", 12, cmd=evlog("Setup"))
A("LOG.POWERSHELL", "LOG", "PowerShell günlüğü (son 40)", "PowerShell kullanım kayıtlarını okur.", 25, cmd=evlog("Windows PowerShell"))
A("LOG.ERRORS_24H", "LOG", "Son 24 saatin hataları", "Sadece hata seviyesindeki olayları süzer.", 15,
  cmd=ps("Get-WinEvent -FilterHashtable @{LogName='System','Application';Level=2;StartTime=(Get-Date).AddDays(-1)} -MaxEvents 40 | Format-List TimeCreated,ProviderName,Message"))
A("LOG.LOGONS", "LOG", "Oturum açma olayları", "Kimin ne zaman oturum açtığını görür.", 45,
  cmd=ps("Get-WinEvent -FilterHashtable @{LogName='Security';Id=4624} -MaxEvents 25 | Format-List TimeCreated,Message"))
A("LOG.FAILED_LOGONS", "LOG", "Başarısız giriş denemeleri", "Yanlış parola denemelerini görür.", 40,
  cmd=ps("Get-WinEvent -FilterHashtable @{LogName='Security';Id=4625} -MaxEvents 25 | Format-List TimeCreated,Message"))
A("LOG.CRASHES", "LOG", "Program çökmeleri", "Çöken programların kayıtlarını görür.", 12,
  cmd=ps("Get-WinEvent -FilterHashtable @{LogName='Application';Id=1000} -MaxEvents 25 | Format-List TimeCreated,Message"))
A("LOG.SHUTDOWNS", "LOG", "Kapanma / açılma geçmişi", "Bilgisayarın ne zaman kapandığını/açıldığını görür.", 10,
  cmd=ps("Get-WinEvent -FilterHashtable @{LogName='System';Id=6005,6006,6008,1074} -MaxEvents 25 | Format-List TimeCreated,Id,Message"))
A("LOG.USB_EVENTS", "LOG", "USB takma/çıkarma geçmişi", "USB aygıtların ne zaman takıldığını görür.", 25,
  cmd=ps("Get-WinEvent -LogName 'Microsoft-Windows-DriverFrameworks-UserMode/Operational' -MaxEvents 25 -ErrorAction SilentlyContinue | Format-List TimeCreated,Message"))
A("LOG.NEXORA_AUDIT", "LOG", "NEXORA denetim kaydı", "Bu oturumda yapılan her işlemin kaydını okur.", 5, impl=True)
A("LOG.EXPORT", "LOG", "Günlüğü dosyaya aktar", "Bir günlüğü .evtx dosyasına kaydeder (silmez).", 30)

# ======================================================================= TANILAMA
A("DGN.SFC_VERIFY", "DGN", "Sistem dosyası doğrulama", "sfc /verifyonly ile bozuk dosya var mı bakar (değiştirmez).", 12, cmd="sfc /verifyonly")
A("DGN.DISM_CHECK", "DGN", "Windows imajı sağlık kontrolü", "DISM ile imaj bozukluğu olup olmadığına bakar.", 10, cmd="DISM /Online /Cleanup-Image /CheckHealth")
A("DGN.CHKDSK_RO", "DGN", "Disk denetimi (salt okunur)", "chkdsk ile hata var mı bakar, düzeltmez.", 10, cmd="chkdsk C:")
A("DGN.MEMORY_TEST", "DGN", "Bellek tanılamayı planla", "Açılışta RAM testi yapılmasını ister.", 40)
A("DGN.RELIABILITY", "DGN", "Güvenilirlik geçmişi", "Son çökme ve hata özetini okur.", 8,
  cmd=ps("Get-CimInstance Win32_ReliabilityRecords -ErrorAction SilentlyContinue | Select-Object -First 25 TimeGenerated,SourceName,Message | Format-List"))
A("DGN.MINIDUMPS", "DGN", "Mavi ekran (minidump) dosyaları", "Mavi ekran döküm dosyalarını listeler.", 12,
  cmd=ps("Get-ChildItem C:\\Windows\\Minidump -ErrorAction SilentlyContinue | Format-Table Name,Length,LastWriteTime -AutoSize"))
A("DGN.NET_DIAG", "DGN", "Ağ tanılaması", "Ağ sorunları için kısa bir tanılama çalıştırır.", 10,
  cmd=ps("Test-NetConnection -ComputerName 8.8.8.8 -InformationLevel Detailed"))
A("DGN.INTERNET_CHECK", "DGN", "İnternet erişim testi", "İnternete çıkış olup olmadığını denetler.", 6,
  cmd=ps("Test-NetConnection -ComputerName www.microsoft.com -Port 443 | Format-List ComputerName,TcpTestSucceeded"))
A("DGN.TIME_SYNC", "DGN", "Saat eşitleme durumu", "Saatin sunucuyla ne kadar uyumlu olduğunu okur.", 5, cmd="w32tm /query /status")
A("DGN.GPU_DRIVER", "DGN", "Ekran kartı sürücü tarihi", "Sürücünün ne kadar güncel olduğunu okur.", 5,
  cmd=cim("Win32_VideoController", "Name,DriverVersion,DriverDate"))
A("DGN.DISK_HEALTH", "DGN", "Disk sağlık durumu", "Disklerin sağlık ve çalışma durumunu okur.", 6,
  cmd=ps("Get-PhysicalDisk | Format-List FriendlyName,HealthStatus,OperationalStatus,Size"))
A("DGN.HEALTH_REPORT", "DGN", "Sistem sağlık raporu", "perfmon ile 60 sn'lik sağlık raporu hazırlar.", 12)
A("DGN.PROBLEM_DEVICES", "DGN", "Sorunlu aygıtlar", "Hata veren donanım aygıtlarını listeler.", 8,
  cmd=ps("Get-PnpDevice | Where-Object Status -ne OK | Format-Table Class,FriendlyName,Status -AutoSize"))
A("DGN.STARTUP_IMPACT", "DGN", "Açılışı yavaşlatan programlar", "Başlangıçta açılan programların etkisini okur.", 8, cmd=ps("Get-CimInstance Win32_StartupCommand | Format-Table Name,Command -AutoSize"))
A("DGN.STORAGE_HEALTH", "DGN", "Depolama sağlık özeti", "Bölüm ve birim sağlığını özetler.", 6, cmd=ps("Get-Volume | Format-Table DriveLetter,HealthStatus,SizeRemaining,Size -AutoSize"))

# ======================================================================= GÖRÜNÜM VE AYARLAR
for k, t, d, r in [
    ("WALLPAPER", "Duvar kâğıdını değiştir", "Masaüstü arka plan resmini değiştirir.", 12),
    ("THEME_DARK", "Koyu temaya geç", "Windows'u koyu moda alır.", 5),
    ("THEME_LIGHT", "Açık temaya geç", "Windows'u açık moda alır.", 5),
    ("ACCENT", "Vurgu rengini değiştir", "Pencere/başlat vurgu rengini değiştirir.", 5),
    ("TASKBAR_ALIGN", "Görev çubuğu hizası", "Başlat düğmesini sola/ortaya alır.", 6),
    ("TASKBAR_AUTOHIDE", "Görev çubuğunu otomatik gizle", "Görev çubuğunu kenara saklar.", 10),
    ("DESKTOP_ICONS", "Masaüstü simgelerini göster/gizle", "Masaüstündeki simgeleri saklar veya gösterir.", 8),
    ("SCREENSAVER", "Ekran koruyucuyu ayarla", "Ekran koruyucu ve bekleme süresini değiştirir.", 8),
    ("LOCKSCREEN", "Kilit ekranı resmi", "Kilit ekranı arka planını değiştirir.", 8),
    ("NOTIFICATIONS", "Bildirimleri aç/kapat", "Windows bildirimlerini susturur veya açar.", 12),
    ("FOCUS_ASSIST", "Rahatsız etme modu", "Odaklanma yardımcısını açar/kapatır.", 8),
    ("CURSOR_SIZE", "İmleç boyutu ve rengi", "Fare imleci görünümünü değiştirir.", 4),
    ("SOUND_SCHEME", "Windows ses şeması", "Sistem sesleri temasını değiştirir.", 5),
    ("MOUSE_SPEED", "Fare hızı", "İmleç hızını ayarlar.", 5),
    ("KEY_REPEAT", "Tuş tekrar hızı", "Tuşa basılı tutunca tekrar hızını ayarlar.", 5),
    ("EXPLORER_HIDDEN", "Gizli dosyaları göster", "Dosya Gezgini'nde gizli dosyaları açar.", 12),
    ("EXPLORER_EXT", "Dosya uzantılarını göster", "Dosya adlarında .exe gibi uzantıları gösterir.", 6),
    ("START_LAYOUT", "Başlat menüsü düzeni", "Başlat'a sabitlenen öğeleri değiştirir.", 8),
    ("TIMEZONE_SET", "Saat dilimini değiştir", "Bilgisayarın saat dilimini değiştirir.", 25),
    ("DATETIME_SET", "Tarih ve saati değiştir", "Sistem saatini elle değiştirir.", 40),
    ("DEFAULT_APPS", "Varsayılan uygulamaları değiştir", "Dosya türlerinin açılacağı programı değiştirir.", 40),
    ("POWER_BUTTON", "Güç düğmesi davranışı", "Güç düğmesine basınca ne olacağını değiştirir.", 20),
    ("MULTITASK", "Çoklu görev ayarları", "Pencere yaslama ve sekme davranışını değiştirir.", 6),
    ("CLIPBOARD_HIST_SET", "Pano geçmişini aç/kapat", "Windows pano geçmişi özelliğini değiştirir.", 15),
]:
    A("UIX." + k, "UIX", t, d, r)

# ======================================================================= ERİŞİLEBİLİRLİK
A("ACC.NARRATOR", "ACC", "Ekran okuyucu (Narrator)", "Windows ekran okuyucuyu açar/kapatır.", 8)
A("ACC.MAGNIFIER", "ACC", "Büyüteç", "Ekran büyüteci açar/kapatır.", 5)
A("ACC.HIGH_CONTRAST", "ACC", "Yüksek karşıtlık teması", "Yüksek karşıtlık görünümünü açar/kapatır.", 5)
A("ACC.STICKY_KEYS", "ACC", "Yapışkan tuşlar", "Kısayolları tek tek basmaya izin veren özelliği ayarlar.", 5)
A("ACC.FILTER_KEYS", "ACC", "Filtre tuşları", "Kısa/tekrarlı tuş vuruşlarını yok sayar.", 5)
A("ACC.CAPTIONS", "ACC", "Canlı altyazı", "Sistem sesi için altyazı özelliğini açar.", 5)
A("ACC.VOICE_ACCESS", "ACC", "Sesle erişim", "Sesle bilgisayar kullanımını açar/kapatır.", 8)
A("ACC.COLOR_FILTER", "ACC", "Renk filtreleri", "Renk körlüğü filtrelerini ayarlar.", 4)

# ======================================================================= DİL VE BÖLGE
A("LAN.KEYBOARD_LAYOUT", "LAN", "Klavye düzeni değiştir", "Türkçe Q/F, İngilizce gibi düzenler arasında geçer.", 20)
A("LAN.DISPLAY_LANG", "LAN", "Windows görüntü dili", "Menülerin dilini değiştirir.", 25)
A("LAN.REGION", "LAN", "Bölge ayarı", "Ülke/bölge ve para birimi biçimini değiştirir.", 15)
A("LAN.DATE_FORMAT", "LAN", "Tarih / saat biçimi", "Tarih ve saatin gösterim biçimini değiştirir.", 6)
A("LAN.LAYOUTS_LIST", "LAN", "Yüklü klavye düzenleri", "Hangi klavye düzenlerinin yüklü olduğunu okur.", 3, cmd=ps("Get-WinUserLanguageList | Format-List LanguageTag,InputMethodTips"))
A("LAN.SPEECH", "LAN", "Konuşma tanıma dili", "Sesli komut dilini değiştirir.", 8)

# ======================================================================= İLETİŞİM
A("CHT.MESSAGEBOX", "CHT", "Ekranınıza mesaj kutusu göster", "Size bir mesaj penceresi gösterir.", 5, impl=True)
A("CHT.TOAST", "CHT", "Köşe bildirimi gönder", "Panelde kısa bir bildirim gösterir.", 4, impl=True)
A("CHT.FILE_SHARE", "CHT", "Sohbetten dosya gönder", "Sohbet üzerinden size dosya yollar.", 25)
A("CHT.ATTENTION", "CHT", "Dikkat çekme", "Görev çubuğunda yanıp söner.", 3)
A("CHT.WHITEBOARD", "CHT", "Ortak beyaz tahta", "İki tarafın çizebildiği ortak tahta açar.", 8)
A("CHT.EMOJI", "CHT", "Tepki gönder", "Ekranınızda kısa bir emoji tepkisi gösterir.", 2)
A("CHT.NOTES", "CHT", "Ortak not defteri", "Oturum boyunca ortak not tutar.", 5)
A("CHT.REMOTE_PRINT", "CHT", "Yazıcınızdan çıktı al", "Sizin yazıcınızda belge yazdırır.", 55)
A("CHT.HELP_PANEL", "CHT", "Yardım isteme paneli", "Sizin tarafınızda 'yardım iste' düğmesi gösterir.", 3)
A("CHT.SCREEN_BACK", "CHT", "Yöneticinin ekranını size göster", "Yöneticinin anlattığı ekranı size gösterir.", 2)
A("CHT.VOICE_NOTE", "CHT", "Sesli not bırak", "Size kaydedilmiş bir ses mesajı iletir.", 40)

# ======================================================================= GÜVENLİK (yalnızca görme)
A("SEC.DEFENDER_STATUS", "SEC", "Defender durumu", "Microsoft Defender'ın açık olup olmadığını okur (değiştirmez).", 8,
  cmd=ps("Get-MpComputerStatus | Format-List AMServiceEnabled,AntivirusEnabled,RealTimeProtectionEnabled,AntivirusSignatureLastUpdated"))
A("SEC.DEFENDER_THREATS", "SEC", "Defender tehdit geçmişi", "Bulunan tehditleri okur.", 10, cmd=ps("Get-MpThreatDetection | Format-List"))
A("SEC.UAC_STATUS", "SEC", "UAC durumu", "Kullanıcı Hesabı Denetimi'nin açık olup olmadığını okur.", 5,
  cmd="reg query HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System /v EnableLUA")
A("SEC.BITLOCKER", "SEC", "BitLocker durumu", "Disk şifrelemesinin durumunu okur.", 6, cmd="manage-bde -status")
A("SEC.SECUREBOOT", "SEC", "Secure Boot durumu", "Güvenli önyükleme açık mı okur.", 5, cmd=ps("Confirm-SecureBootUEFI"))
A("SEC.TPM", "SEC", "TPM güvenlik çipi", "TPM'in varlığını ve durumunu okur.", 5, cmd=ps("Get-Tpm | Format-List"))
A("SEC.CERTS", "SEC", "Kök sertifikalar", "Güvenilen kök sertifikaları listeler.", 15,
  cmd=ps("Get-ChildItem Cert:\\LocalMachine\\Root | Select-Object Subject,NotAfter | Format-Table -AutoSize"))
A("SEC.OPEN_PORTS", "SEC", "Açık port denetimi", "Dışarıya açık portların özetini çıkarır.", 12, cmd="netstat -an | findstr LISTENING")
A("SEC.SMARTSCREEN", "SEC", "SmartScreen durumu", "SmartScreen koruma seviyesini okur.", 5,
  cmd=ps("Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Explorer' -Name SmartScreenEnabled -ErrorAction SilentlyContinue | Format-List SmartScreenEnabled"))
A("SEC.FIREWALL_PROFILES", "SEC", "Duvar profil özeti", "Genel/özel/etki alanı profil durumlarını özetler.", 6, cmd=ps("Get-NetFirewallProfile | Format-Table Name,Enabled -AutoSize"))
A("SEC.ADMIN_SHARES", "SEC", "Yönetimsel paylaşımlar", "C$ gibi gizli paylaşımları görür.", 10, cmd="net share")
A("SEC.AUDIT_POLICY", "SEC", "Denetim politikası", "Hangi olayların kaydedildiğini okur.", 12, cmd="auditpol /get /category:*")

# ======================================================================= AYGITLAR
A("DEV.PNP_LIST", "DEV", "Aygıt listesi", "Takılı tüm donanımları listeler.", 10,
  cmd=ps("Get-PnpDevice -PresentOnly | Select-Object -First 100 Class,FriendlyName,Status | Format-Table -AutoSize"))
A("DEV.BLUETOOTH_LIST", "DEV", "Bluetooth aygıtları", "Eşleşmiş Bluetooth aygıtlarını listeler.", 10, cmd=ps("Get-PnpDevice -Class Bluetooth | Format-Table FriendlyName,Status -AutoSize"))
A("DEV.BLUETOOTH_TOGGLE", "DEV", "Bluetooth'u aç/kapat", "Bluetooth radyosunu değiştirir.", 25)
A("DEV.USB_EJECT", "DEV", "USB'yi güvenle çıkar", "Takılı USB belleği güvenli çıkarır.", 30)
A("DEV.DISABLE", "DEV", "Aygıtı devre dışı bırak", "Bir donanım aygıtını kapatır.", 75)
A("DEV.ENABLE", "DEV", "Aygıtı etkinleştir", "Kapalı bir donanım aygıtını açar.", 55)
A("DEV.DRIVER_UPDATE", "DEV", "Aygıt sürücüsünü güncelle", "Bir aygıtın sürücüsünü günceller.", 70)
A("DEV.MONITOR_SLEEP", "DEV", "Monitörü uyut", "Ekranı güç tasarrufu moduna alır.", 15)
A("DEV.MONITORS_DETECT", "DEV", "Monitörleri yeniden algıla", "Bağlı ekranları tekrar tarar.", 8)
A("DEV.GAMEPAD_LIST", "DEV", "Oyun kolu aygıtları", "Takılı oyun kollarını okur.", 4, cmd=ps("Get-PnpDevice -Class HIDClass -PresentOnly | Format-Table FriendlyName,Status -AutoSize"))
A("DEV.USB_STORAGE", "DEV", "USB bellekler", "Takılı USB depolama aygıtlarını okur.", 8, cmd=ps("Get-PnpDevice -Class DiskDrive -PresentOnly | Format-Table FriendlyName,Status -AutoSize"))
A("DEV.THUNDERBOLT", "DEV", "Thunderbolt/USB4 aygıtları", "Thunderbolt bağlantılı aygıtları okur.", 5)
A("DEV.BATTERY_DEVICES", "DEV", "Aksesuar pilleri", "Bluetooth fare/klavye pil seviyesini okur.", 5)
A("DEV.SMARTCARD", "DEV", "Akıllı kart okuyucular", "Takılı akıllı kart okuyucuları listeler.", 8)

# ======================================================================= YAZICILAR
A("PRN.LIST", "PRN", "Yazıcıları listele", "Tanımlı yazıcıları ve durumlarını görür.", 8, cmd=ps("Get-Printer | Format-Table Name,PrinterStatus,DriverName -AutoSize"))
A("PRN.DEFAULT", "PRN", "Varsayılan yazıcı", "Hangi yazıcının varsayılan olduğunu okur.", 4, cmd=cim("Win32_Printer", "Name,Default", " -Filter 'Default=True'"))
A("PRN.QUEUE", "PRN", "Yazdırma kuyruğu", "Bekleyen yazdırma işlerini görür.", 12, cmd=ps("Get-PrintJob -PrinterName (Get-Printer | Select-Object -First 1 -ExpandProperty Name) -ErrorAction SilentlyContinue | Format-Table -AutoSize"))
A("PRN.QUEUE_CLEAR", "PRN", "Yazdırma kuyruğunu temizle", "Bekleyen tüm işleri iptal eder.", 35)
A("PRN.TEST_PAGE", "PRN", "Test sayfası yazdır", "Yazıcıya test sayfası gönderir.", 15)
A("PRN.DRIVERS", "PRN", "Yazıcı sürücüleri", "Yüklü yazıcı sürücülerini listeler.", 6, cmd=ps("Get-PrinterDriver | Format-Table Name,Manufacturer -AutoSize"))
A("PRN.PORTS", "PRN", "Yazıcı bağlantı noktaları", "Yazıcı portlarını (USB/ağ) listeler.", 6, cmd=ps("Get-PrinterPort | Format-Table Name,PrinterHostAddress -AutoSize"))
A("PRN.ADD_NETWORK", "PRN", "Ağ yazıcısı ekle", "Ağdaki bir yazıcıyı bilgisayara tanıtır.", 50)

# ======================================================================= DİSK
A("DSK.VOLUMES", "DSK", "Birimleri listele", "Disk birimlerini ve boş alanı görür.", 8, cmd=ps("Get-Volume | Format-Table -AutoSize"))
A("DSK.FREE_SPACE", "DSK", "Boş alan özeti", "Her sürücüdeki boş alanı özetler.", 3, cmd=ps("Get-PSDrive -PSProvider FileSystem | Format-Table -AutoSize"))
A("DSK.SMART", "DSK", "Disk SMART sağlığı", "Diskin ömür ve hata durumunu okur.", 6, cmd=ps("Get-PhysicalDisk | Format-List FriendlyName,HealthStatus,MediaType,Size"))
A("DSK.PARTITION_LIST", "DSK", "Bölüm düzeni", "Disk bölümlerinin düzenini okur.", 8, cmd=ps("Get-Partition | Format-Table DiskNumber,PartitionNumber,DriveLetter,Size,Type -AutoSize"))
A("DSK.STORAGE_SENSE", "DSK", "Depolama Algılayıcısı durumu", "Otomatik temizleme ayarını okur.", 4)
A("DSK.CLEANUP_TEMP", "DSK", "Geçici dosyaları temizle", "Temp klasöründeki dosyaları siler.", 40)
A("DSK.OPTIMIZE", "DSK", "Diski optimize et", "SSD için TRIM / HDD için birleştirme yapar.", 30)
A("DSK.MOUNT_ISO", "DSK", "ISO dosyası bağla", "Bir ISO'yu sanal sürücü olarak bağlar.", 45)
A("DSK.UNMOUNT", "DSK", "Bağlı imajı ayır", "Bağlanmış ISO/VHD'yi ayırır.", 40)
A("DSK.LABEL", "DSK", "Sürücü adını değiştir", "Bir sürücünün etiketini değiştirir.", 25)
A("DSK.FORMAT", "DSK", "Birimi biçimlendir", "Birimi TAMAMEN SİLER ve yeniden biçimlendirir.", 100)
A("DSK.PARTITION_EDIT", "DSK", "Bölümleri düzenle", "Bölüm oluşturur, siler veya yeniden boyutlandırır.", 100)

# ======================================================================= TARAYICI VE WEB
A("BRW.OPEN_URL", "BRW", "Adres aç", "Sizin tarayıcınızda bir web adresi açar (http/https).", 20, impl=True)
A("BRW.DEFAULT_READ", "BRW", "Varsayılan tarayıcıyı öğren", "Hangi tarayıcının varsayılan olduğunu okur.", 3,
  cmd=ps("(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\http\\UserChoice').ProgId"))
A("BRW.INSTALLED", "BRW", "Yüklü tarayıcılar", "Hangi tarayıcıların kurulu olduğunu okur.", 4,
  cmd=ps("Get-ItemProperty 'HKLM:\\SOFTWARE\\Clients\\StartMenuInternet\\*' | Select-Object PSChildName"))
A("BRW.EDGE", "BRW", "Edge aç", "Microsoft Edge'i açar.", 8, launch="msedge.exe")
A("BRW.CHROME", "BRW", "Chrome aç", "Google Chrome'u açar (kuruluysa).", 8, launch="chrome.exe")
A("BRW.FIREFOX", "BRW", "Firefox aç", "Mozilla Firefox'u açar (kuruluysa).", 8, launch="firefox.exe")
A("BRW.CLEAR_CACHE", "BRW", "Tarayıcı önbelleğini temizle", "Geçici internet dosyalarını siler.", 45)
A("BRW.DOWNLOADS_OPEN", "BRW", "İndirilenler klasörünü aç", "İndirilenler klasörünü sizin ekranınızda açar.", 12, launch="shell:Downloads")

# ======================================================================= SANALLAŞTIRMA VE GELİŞTİRİCİ
A("VRT.WSL_LIST", "VRT", "WSL dağıtımları", "Kurulu Linux (WSL) dağıtımlarını listeler.", 6, cmd="wsl --list --verbose")
A("VRT.HYPERV_VMS", "VRT", "Hyper-V sanal makineleri", "Hyper-V'deki sanal makineleri listeler.", 8, cmd=ps("Get-VM | Format-Table Name,State,CPUUsage,MemoryAssigned -AutoSize"))
A("VRT.HYPERV_STATE", "VRT", "Hyper-V özelliği durumu", "Hyper-V'nin açık olup olmadığını okur.", 4, cmd=ps("Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V-All | Format-List State"))
A("VRT.DOCKER_PS", "VRT", "Docker kapsayıcıları", "Çalışan Docker kapsayıcılarını listeler.", 8, cmd="docker ps")
A("VRT.GIT_VERSION", "VRT", "Git sürümü", "Kurulu git sürümünü okur.", 2, cmd="git --version")
A("VRT.PYTHON_VERSION", "VRT", "Python sürümü", "Kurulu Python sürümünü okur.", 2, cmd="python --version")
A("VRT.NODE_VERSION", "VRT", "Node.js sürümü", "Kurulu Node.js sürümünü okur.", 2, cmd="node --version")
A("VRT.DOTNET_LIST", "VRT", ".NET sürümleri", "Kurulu .NET çalışma zamanlarını listeler.", 4, cmd="dotnet --list-runtimes")
A("VRT.JAVA_VERSION", "VRT", "Java sürümü", "Kurulu Java sürümünü okur.", 2, cmd="java -version")
A("VRT.PATH_DIRS", "VRT", "PATH klasörleri", "PATH değişkenindeki klasörleri satır satır okur.", 6, cmd=ps("$env:PATH -split ';'"))
A("VRT.DEVMODE", "VRT", "Geliştirici modu durumu", "Windows geliştirici modunun açık olup olmadığını okur.", 4,
  cmd=ps("Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\AppModelUnlock' -ErrorAction SilentlyContinue | Format-List"))
A("VRT.WSL_RUN", "VRT", "WSL içinde komut çalıştır", "Linux (WSL) içinde bir komutu çalıştırır.", 85)
A("VRT.VM_START", "VRT", "Sanal makineyi başlat/durdur", "Bir Hyper-V sanal makinesini başlatır veya durdurur.", 55)
A("VRT.SANDBOX", "VRT", "Windows Sandbox aç", "Yalıtılmış Windows Sandbox ortamını açar.", 30, launch="WindowsSandbox.exe")

# ======================================================================= UYGULAMA AÇ
APPS = [
    ("NOTEPAD", "Not Defteri", "notepad.exe", 10), ("CALC", "Hesap Makinesi", "calc.exe", 5), ("PAINT", "Paint", "mspaint.exe", 5),
    ("EXPLORER", "Dosya Gezgini", "explorer.exe", 10), ("TASKMGR", "Görev Yöneticisi", "taskmgr.exe", 12),
    ("CONTROL", "Denetim Masası", "control.exe", 12), ("DEVMGMT", "Aygıt Yöneticisi", "devmgmt.msc", 15),
    ("DISKMGMT", "Disk Yönetimi", "diskmgmt.msc", 15), ("EVENTVWR", "Olay Görüntüleyici", "eventvwr.msc", 15),
    ("SERVICES", "Servisler penceresi", "services.msc", 15), ("MSINFO", "Sistem Bilgisi (msinfo32)", "msinfo32.exe", 8),
    ("RESMON", "Kaynak İzleyici", "resmon.exe", 8), ("PERFMON", "Performans İzleyici", "perfmon.exe", 8),
    ("SNIPPING", "Ekran Alıntısı Aracı", "snippingtool.exe", 5), ("CMD", "Komut İstemi (görünür pencere)", "cmd.exe", 60),
    ("POWERSHELL", "PowerShell (görünür pencere)", "powershell.exe", 65), ("REGEDIT", "Kayıt Defteri Düzenleyici", "regedit.exe", 70),
    ("MSCONFIG", "Sistem Yapılandırması", "msconfig.exe", 50), ("MAGNIFY", "Büyüteç penceresi", "magnify.exe", 3),
    ("OSK", "Ekran Klavyesi", "osk.exe", 5), ("CHARMAP", "Karakter Eşlem Tablosu", "charmap.exe", 3),
    ("MSTSC", "Uzak Masaüstü Bağlantısı", "mstsc.exe", 40), ("COMPMGMT", "Bilgisayar Yönetimi", "compmgmt.msc", 20),
    ("TASKSCHD", "Görev Zamanlayıcı penceresi", "taskschd.msc", 20), ("GPEDIT", "Yerel Grup İlkesi Düzenleyici", "gpedit.msc", 60),
    ("LUSRMGR", "Yerel Kullanıcılar ve Gruplar", "lusrmgr.msc", 45), ("SECPOL", "Yerel Güvenlik İlkesi", "secpol.msc", 50),
    ("WFADV", "Gelişmiş Güvenlik Duvarı", "wf.msc", 40), ("CLEANMGR", "Disk Temizleme", "cleanmgr.exe", 15),
    ("DFRGUI", "Sürücüleri Optimize Et", "dfrgui.exe", 15), ("DXDIAG", "DirectX Tanılama Aracı", "dxdiag.exe", 8),
    ("WINVER", "Windows Sürüm Bilgisi", "winver.exe", 2),
    ("S_DISPLAY", "Ayarlar: Ekran", "ms-settings:display", 6), ("S_SOUND", "Ayarlar: Ses", "ms-settings:sound", 6),
    ("S_WIFI", "Ayarlar: Wi-Fi", "ms-settings:network-wifi", 6), ("S_NETWORK", "Ayarlar: Ağ durumu", "ms-settings:network-status", 6),
    ("S_VPN", "Ayarlar: VPN", "ms-settings:network-vpn", 8), ("S_BLUETOOTH", "Ayarlar: Bluetooth", "ms-settings:bluetooth", 6),
    ("S_PRINTERS", "Ayarlar: Yazıcılar", "ms-settings:printers", 6), ("S_MOUSE", "Ayarlar: Fare", "ms-settings:mousetouchpad", 4),
    ("S_TYPING", "Ayarlar: Yazma", "ms-settings:typing", 4), ("S_UPDATE", "Ayarlar: Windows Update", "ms-settings:windowsupdate", 10),
    ("S_APPS", "Ayarlar: Uygulamalar", "ms-settings:appsfeatures", 10), ("S_DEFAULTAPPS", "Ayarlar: Varsayılan uygulamalar", "ms-settings:defaultapps", 10),
    ("S_PRIVACY", "Ayarlar: Gizlilik", "ms-settings:privacy", 8), ("S_STORAGE", "Ayarlar: Depolama", "ms-settings:storagesense", 6),
    ("S_PERSONALIZE", "Ayarlar: Kişiselleştirme", "ms-settings:personalization", 4), ("S_BACKGROUND", "Ayarlar: Arka plan", "ms-settings:personalization-background", 4),
    ("S_COLORS", "Ayarlar: Renkler", "ms-settings:personalization-colors", 4), ("S_THEMES", "Ayarlar: Temalar", "ms-settings:themes", 4),
    ("S_TASKBAR", "Ayarlar: Görev çubuğu", "ms-settings:taskbar", 4), ("S_POWER", "Ayarlar: Güç ve uyku", "ms-settings:powersleep", 6),
    ("S_ABOUT", "Ayarlar: Hakkında", "ms-settings:about", 3), ("S_ACCOUNTS", "Ayarlar: Hesaplarınız", "ms-settings:yourinfo", 10),
    ("S_DATETIME", "Ayarlar: Tarih ve saat", "ms-settings:dateandtime", 6), ("S_LANGUAGE", "Ayarlar: Dil ve bölge", "ms-settings:regionlanguage", 6),
    ("S_ACCESS", "Ayarlar: Erişilebilirlik", "ms-settings:easeofaccess", 4), ("S_GAMING", "Ayarlar: Oyun", "ms-settings:gaming-gamebar", 4),
    ("S_NOTIF", "Ayarlar: Bildirimler", "ms-settings:notifications", 4), ("S_NIGHT", "Ayarlar: Gece ışığı", "ms-settings:nightlight", 4),
    ("S_DEFENDER", "Windows Güvenliği", "windowsdefender:", 12), ("S_TROUBLESHOOT", "Ayarlar: Sorun giderme", "ms-settings:troubleshoot", 6),
    ("S_RECOVERY", "Ayarlar: Kurtarma", "ms-settings:recovery", 20), ("S_ACTIVATION", "Ayarlar: Etkinleştirme", "ms-settings:activation", 5),
    ("S_DEVELOPERS", "Ayarlar: Geliştiriciler", "ms-settings:developers", 6), ("S_CAMERA", "Ayarlar: Kamera gizliliği", "ms-settings:privacy-webcam", 6),
    ("S_MIC", "Ayarlar: Mikrofon gizliliği", "ms-settings:privacy-microphone", 6), ("S_LOCATION", "Ayarlar: Konum gizliliği", "ms-settings:privacy-location", 6),
]
for k, t, l, r in APPS:
    A("APP." + k, "APP", t + " aç", "%s sizin ekranınızda açılır." % t, r, launch=l)

# ======================================================================= OTURUM
A("SES.STATS", "SES", "Bağlantı istatistikleri", "Gecikme ve hız bilgisini görür.", 3)
A("SES.RECONNECT", "SES", "Koparsa yeniden bağlanmayı dene", "Bağlantı düşerse yeniden dener (her seferinde sizden onay ister).", 10)
A("SES.ELEVATED", "SES", "Yükseltilmiş (yönetici) işlemler", "NEXORA yönetici olarak çalışıyorsa yüksek yetkili işlem yapılabilir.", 90)
A("SES.MULTIVIEW", "SES", "İkinci izleyici", "İkinci bir kişinin de izlemesine izin verir.", 60)
A("SES.SCHEDULE", "SES", "Zamanlı oturum", "Belirli saatte oturum açılmasını planlar (yine onayınız gerekir).", 40)
A("SES.EXTEND", "SES", "Oturum süresini uzatma isteği", "Azami oturum süresi dolmadan uzatma ister.", 5)

# ======================================================================= TERMİNAL (yalnızca God Mode)
A("TRM.EXEC_ANY", "TRM", "Herhangi bir komut çalıştır", "Bilgisayarınızda istenen komutu çalıştırır. Her komut için ayrıca Evet/Hayır sorulur.", 100, 0, impl=True)
A("TRM.POWERSHELL_SCRIPT", "TRM", "PowerShell betiği çalıştır", "Betik dosyası çalıştırır. Her betik için ayrıca Evet/Hayır sorulur.", 100, 0)
A("TRM.BATCH_SCRIPT", "TRM", "Toplu iş dosyası çalıştır", ".bat/.cmd çalıştırır. Her betik için ayrıca Evet/Hayır sorulur.", 100, 0)
A("TRM.ELEVATED_EXEC", "TRM", "Yükseltilmiş komut", "Yönetici haklarıyla komut çalıştırır. Her komut için ayrıca Evet/Hayır sorulur (+ Windows UAC).", 100, 0)

# ======================================================================= GOD
A("SES.GOD_MODE", "SES", "GOD MODE (tam erişim)", "Tüm yetkileri tek seferde verir. Kapatma: fiziksel klavyede 1-2-3 veya PANİK.", 100, F_GODONLY, impl=True)

# ======================================================================= doğrulama
keys = [p["key"] for p in perms]
titles = [p["title"] for p in perms]
# --- genisletilmis eylemler: src/host/ext/*.inc icinde EXT("ANAHTAR") veya m["ANAHTAR"] ile kodlananlar "Hazir" sayilir
import glob as _glob, re as _re, os as _os
_ext = set()
for _f in _glob.glob(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "..", "src", "host", "ext", "*.inc")):
    _t = open(_f, encoding="utf-8").read()
    _ext |= set(_re.findall(r'EXT\("([A-Z_.0-9]+)"\)', _t))
    _ext |= set(_re.findall(r'm\["([A-Z_.0-9]+)"\]', _t))
_known = {p["key"] for p in perms}
assert _ext <= _known, "kodu olup katalogda olmayan: %s" % sorted(_ext - _known)
for _p in perms:
    if _p["key"] in _ext:
        _p["flags"] |= F_IMPL
_missing = [p["key"] for p in perms if not (p["flags"] & F_IMPL)]
assert not _missing, "islem kodu olmayan yetkiler: %s" % _missing

assert len(set(keys)) == len(keys), [k for k in keys if keys.count(k) > 1]
assert len(set(titles)) == len(titles), [t for t in titles if titles.count(t) > 1]
assert len(perms) >= 500, len(perms)
assert sum(1 for p in perms if p["flags"] & F_BASIC) == 3


def cstr(s):
    return '"' + s.replace('\\', '\\\\').replace('"', '\\"') + '"'


with open(os.path.join(ROOT, "src/common/permissions_generated.cpp"), "w", encoding="utf-8") as f:
    f.write("// OTOMATİK ÜRETİLDİ: tools/gen_permissions.py — elle değiştirmeyin\n")
    f.write('#include "permissions.h"\nnamespace nx {\n')
    f.write("const CategoryInfo kCategories[] = {\n")
    for i, c in enumerate(CATS):
        f.write("  {%s, %s, %d},\n" % (cstr(c[0]), cstr(c[1]), i))
    f.write("};\nconst int kCategoryCount = %d;\n" % len(CATS))
    f.write("const PermInfo kPerms[] = {\n")
    for i, p in enumerate(perms):
        f.write("  {%d, %s, %d, %s, %s, %d, %d, %s, %s},\n" % (
            i, cstr(p["key"]), CAT_INDEX[p["cat"]], cstr(p["title"]), cstr(p["desc"]), p["risk"], p["flags"],
            cstr(p["cmd"]) if p["cmd"] else "nullptr", cstr(p["launch"]) if p["launch"] else "nullptr"))
    f.write("};\nconst int kPermCount = %d;\n}\n" % len(perms))

with open(os.path.join(ROOT, "docs/PERMISSIONS.md"), "w", encoding="utf-8") as f:
    f.write("# NEXORA Yetki Kataloğu (%d yetki)\n\n" % len(perms))
    f.write("Risk: 0-100. **Hazır** = bu sürümde çalışan işlem. **Katalog** = onay mekanizması hazır, işlem kodu sonra eklenecek.\n\n")
    f.write("**Temel paket** (bağlanırken sorulur, varsayılan işaretli): Ekranı canlı izle, Tam fare kontrolü, Tam klavye kontrolü.\n\n")
    for c in CATS:
        items = [p for p in perms if p["cat"] == c[0]]
        f.write("## %s (%d)\n\n| Anahtar | Yetki | Risk | Durum |\n|---|---|---|---|\n" % (c[1], len(items)))
        for p in items:
            f.write("| %s | %s | %%%d | %s |\n" % (p["key"], p["title"], p["risk"], "Hazır" if p["flags"] & F_IMPL else "Katalog"))
        f.write("\n")
impl = sum(1 for p in perms if p["flags"] & F_IMPL)
print("Toplam yetki:", len(perms), "| çalışan:", impl, "| katalog:", len(perms) - impl)
