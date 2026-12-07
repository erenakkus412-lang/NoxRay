// ---------- fonksiyon sözlüğü: dillere göre yaygın ve güvenlik açısından önemli fonksiyonlar ----------
// biçim: anahtar|kategori|açıklama   (kategori boşsa normal fonksiyon)
const CATALOG=(()=>{
const RAW={
'Windows API':`
CreateFile|file|Dosya açar veya oluşturur
ReadFile|file|Dosyadan okur
WriteFile|file|Dosyaya yazar
CloseHandle||Açık bir tanıtıcıyı kapatır
DeleteFile|file|Dosya siler
CopyFile|file|Dosya kopyalar
CopyFileEx|file|Dosya kopyalar
MoveFile|file|Dosya taşır / yeniden adlandırır
MoveFileEx|file|Dosya taşır; yeniden başlatınca silmek için de kullanılır
FindFirstFile|file|Klasörde dosya aramaya başlar
FindNextFile|file|Sonraki dosyayı bulur
FindClose||Dosya aramasını bitirir
GetFileSize||Dosya boyutunu alır
GetFileSizeEx||Dosya boyutunu alır
SetFilePointer||Dosyada konum değiştirir
SetFilePointerEx||Dosyada konum değiştirir
GetFileAttributes||Dosya özelliklerini okur
SetFileAttributes|file|Dosya özelliklerini değiştirir (gizli/sistem yapabilir)
CreateDirectory|file|Klasör oluşturur
RemoveDirectory|file|Klasör siler
GetTempPath|file|Geçici klasör yolunu alır
GetTempFileName|file|Geçici dosya adı üretir
GetModuleFileName||Programın kendi dosya yolunu alır
GetModuleHandle||Yüklü bir DLL’in adresini alır
LoadLibrary||DLL yükler
LoadLibraryEx||DLL yükler
FreeLibrary||DLL’i bellekten kaldırır
GetProcAddress||Fonksiyon adresini çalışırken bulur
GetLogicalDrives|file|Tüm sürücüleri listeler
GetLogicalDriveStrings|file|Sürücü harflerini listeler
GetDriveType|worm|Sürücü türüne bakar (USB mi, ağ mı)
GetDiskFreeSpaceEx|recon|Disk boş alanını öğrenir
GetVolumeInformation|recon|Disk seri numarası ve adı (bilgisayar kimliği için)
CreateProcess|exec|Yeni program başlatır
CreateProcessAsUser|priv|Başka kullanıcı olarak program başlatır
CreateProcessWithTokenW|priv|Başka bir yetki belirteciyle program başlatır
WinExec|exec|Komut çalıştırır (eski yöntem)
ShellExecute|exec|Dosya veya komut çalıştırır
ShellExecuteEx|exec|Dosya veya komut çalıştırır
OpenProcess|inject|Başka bir programa erişim açar
TerminateProcess|sys|Başka bir programı kapatır
ExitProcess||Programı kapatır
GetCurrentProcess||Kendi işlemini alır
GetCurrentProcessId||Kendi işlem numarasını alır
CreateThread||Yeni iş parçacığı başlatır
CreateRemoteThread|inject|Başka programın içinde kod çalıştırır
CreateRemoteThreadEx|inject|Başka programın içinde kod çalıştırır
ResumeThread|inject|Durdurulmuş iş parçacığını başlatır (hollowing’de kullanılır)
SuspendThread|inject|İş parçacığını durdurur
GetThreadContext|inject|İş parçacığının yazmaçlarını okur
SetThreadContext|inject|İş parçacığının yönünü değiştirir
Wow64SetThreadContext|inject|32-bit iş parçacığının yönünü değiştirir
QueueUserAPC|inject|Başka iş parçacığına kod sıraya koyar
VirtualAlloc||Bellek ayırır
VirtualAllocEx|inject|Başka programda bellek ayırır
VirtualProtect||Bellek iznini değiştirir
VirtualProtectEx|inject|Başka programın bellek iznini değiştirir
VirtualFree||Belleği serbest bırakır
VirtualQuery||Bellek bölgesi bilgisini okur
VirtualQueryEx|recon|Başka programın belleğini inceler
ReadProcessMemory|inject|Başka programın belleğini okur
WriteProcessMemory|inject|Başka programın belleğine yazar
HeapAlloc||Bellek ayırır
HeapFree||Belleği serbest bırakır
CreateToolhelp32Snapshot|recon|Çalışan programların listesini alır
Process32First|recon|Program listesinde ilkini alır
Process32Next|recon|Program listesinde sonrakini alır
Module32First|recon|DLL listesinde ilkini alır
Thread32First|recon|İş parçacığı listesinde ilkini alır
EnumProcesses|recon|Çalışan programları listeler
EnumProcessModules|recon|Bir programın DLL’lerini listeler
GetComputerName|recon|Bilgisayar adını alır
GetUserName|recon|Kullanıcı adını alır
GetVersionEx|recon|Windows sürümünü alır
GetSystemInfo|recon|İşlemci ve sistem bilgisi alır
GetNativeSystemInfo|recon|İşlemci ve sistem bilgisi alır
GlobalMemoryStatusEx|recon|RAM miktarını öğrenir (sanal makine tespiti için de kullanılır)
GetTickCount||Bilgisayarın açık kalma süresini alır
GetTickCount64||Bilgisayarın açık kalma süresini alır
QueryPerformanceCounter||Hassas zaman ölçer
Sleep||Belirli süre bekler
GetLocalTime||Yerel saati alır
GetSystemTime||Sistem saatini alır
IsDebuggerPresent||Debugger bağlı mı bakar; C/C++ derleyicileri bunu her programa kendiliğinden ekler
CheckRemoteDebuggerPresent|anti|Başka programın debugger’ı var mı bakar
OutputDebugString||Debugger’a mesaj yazar
GetLastError||Son hata kodunu alır
SetUnhandledExceptionFilter||Çökme yakalayıcı kurar
AddVectoredExceptionHandler|anti|Hata yakalayıcı kurar (bazı zararlılar kod akışını gizlemek için kullanır)
GetEnvironmentVariable||Ortam değişkeni okur
ExpandEnvironmentStrings||%APPDATA% gibi yolları açar
GetCommandLine||Program argümanlarını alır
CreateMutex|sys|Tekil işaret oluşturur (zararlılar ikinci kez bulaşmamak için kullanır)
OpenMutex||Var olan işareti açar
CreateEvent||Olay nesnesi oluşturur
WaitForSingleObject||Bir işin bitmesini bekler
CreateNamedPipe|rat|Adlandırılmış boru oluşturur (programlar arası iletişim)
ConnectNamedPipe|rat|Boru bağlantısı bekler
CreatePipe|exec|Komut çıktısını okumak için boru oluşturur
PeekNamedPipe||Borudaki veriye bakar
DeviceIoControl|rootkit|Sürücüyle veya diskle doğrudan konuşur
CreateFileMapping||Dosyayı belleğe eşler
MapViewOfFile||Eşlenen dosyayı görünür yapar
GetStartupInfo||Başlangıç bilgisini alır
SetErrorMode|sys|Hata pencerelerini gizler
FindResource||Programın içindeki kaynağı bulur (gömülü veri)
LoadResource||Gömülü kaynağı yükler
LockResource||Gömülü kaynağa erişir
SizeofResource||Gömülü kaynağın boyutunu alır
UpdateResource|file|Başka programın kaynaklarını değiştirir
GetWindowsDirectory|recon|Windows klasörünü bulur
GetSystemDirectory|recon|System32 klasörünü bulur
SetCurrentDirectory||Çalışma klasörünü değiştirir
Beep||Bip sesi çıkarır
RegOpenKeyEx|recon|Kayıt defteri anahtarı açar
RegQueryValueEx|recon|Kayıt defteri değeri okur
RegSetValueEx|reg|Kayıt defterine yazar
RegCreateKeyEx|reg|Kayıt defteri anahtarı oluşturur
RegDeleteKey|reg|Kayıt defteri anahtarı siler
RegDeleteValue|reg|Kayıt defteri değeri siler
RegEnumKeyEx|recon|Alt anahtarları listeler
RegEnumValue|recon|Değerleri listeler
RegCloseKey||Kayıt defteri anahtarını kapatır
OpenSCManager|sys|Servis yöneticisine bağlanır
CreateService|persist|Yeni Windows servisi oluşturur
OpenService|sys|Servisi açar
StartService|persist|Servis başlatır
ControlService|av|Servisi durdurur / kontrol eder
DeleteService|persist|Servis siler
ChangeServiceConfig|persist|Servis ayarını değiştirir
OpenProcessToken|priv|Programın yetki belirtecini açar
OpenThreadToken|priv|İş parçacığının yetki belirtecini açar
AdjustTokenPrivileges|priv|Programın kendi yetkilerinden birini açar (ör. kapatma yetkisi; SeDebugPrivilege açılırsa diğer programların belleğine erişebilir)
LookupPrivilegeValue|priv|Yetki adını numaraya çevirir
GetTokenInformation|priv|Yetki bilgisi okur
DuplicateToken|priv|Yetki belirtecini kopyalar
DuplicateTokenEx|priv|Yetki belirtecini kopyalar
ImpersonateLoggedOnUser|priv|Başka kullanıcı gibi davranır
SetThreadToken|priv|İş parçacığına başka yetki verir
LogonUser|priv|Kullanıcı adı/şifreyle oturum açar
CryptAcquireContext|crypto|Şifreleme altyapısını açar
CryptGenKey|crypto|Şifre anahtarı üretir
CryptImportKey|crypto|Şifre anahtarı yükler
CryptExportKey|crypto|Şifre anahtarını dışa aktarır
CryptEncrypt|crypto|Veri şifreler
CryptDecrypt|crypto|Şifre çözer
CryptCreateHash|crypto|Özet (hash) hesaplamaya başlar
CryptHashData|crypto|Veriyi özetler
CryptDeriveKey|crypto|Paroladan anahtar türetir
CryptGenRandom|crypto|Rastgele sayı üretir
CryptStringToBinary|obf|Base64/hex metni çözer
CryptBinaryToString|obf|Veriyi base64/hex metne çevirir
CryptUnprotectData|steal|Windows DPAPI şifresini çözer (tarayıcı şifreleri)
CryptProtectData|crypto|Windows DPAPI ile şifreler
BCryptOpenAlgorithmProvider|crypto|Modern şifreleme algoritması açar
BCryptGenerateSymmetricKey|crypto|Simetrik anahtar oluşturur
BCryptEncrypt|crypto|Veri şifreler
BCryptDecrypt|crypto|Şifre çözer (Chrome AES-GCM şifreleri)
BCryptGenRandom|crypto|Rastgele sayı üretir
CredEnumerate|steal|Kayıtlı Windows kimlik bilgilerini listeler
CredRead|steal|Kayıtlı Windows kimlik bilgisini okur
LsaRetrievePrivateData|steal|Gizli sistem verisini okur
LsaOpenPolicy|steal|Güvenlik politikasına erişir
GetUserNameEx|recon|Kullanıcı adını alır
NetUserEnum|recon|Kullanıcı hesaplarını listeler
NetUserAdd|priv|Yeni kullanıcı hesabı ekler
NetLocalGroupAddMembers|priv|Kullanıcıyı gruba (örn. yöneticiler) ekler
NetShareEnum|worm|Ağ paylaşımlarını listeler
NetServerEnum|worm|Ağdaki bilgisayarları listeler
NetWkstaGetInfo|recon|Bilgisayar ve etki alanı bilgisi alır
WNetOpenEnum|worm|Ağ kaynaklarını listeler
WNetAddConnection2|worm|Ağ paylaşımına bağlanır
GetAdaptersInfo|recon|Ağ kartı bilgisi alır
GetAdaptersAddresses|recon|Ağ adreslerini alır
GetIpNetTable|recon|ARP tablosunu okur (ağdaki cihazlar)
GetExtendedTcpTable|recon|Açık bağlantıları listeler
InternetGetConnectedState|recon|İnternet var mı bakar
URLDownloadToFile|net|İnternetten dosya indirir
URLDownloadToCacheFile|net|İnternetten dosya indirir
InternetOpen|net|İnternet oturumu açar
InternetOpenUrl|net|URL açar
InternetConnect|net|Sunucuya bağlanır
InternetReadFile|net|İnternetten veri okur
InternetWriteFile|exfil|İnternete veri yazar
HttpOpenRequest|net|HTTP isteği hazırlar
HttpSendRequest|net|HTTP isteği gönderir
HttpAddRequestHeaders|net|HTTP başlığı ekler
InternetCloseHandle||İnternet tanıtıcısını kapatır
WinHttpOpen|net|İnternet oturumu açar
WinHttpConnect|net|Sunucuya bağlanır
WinHttpOpenRequest|net|HTTP isteği hazırlar
WinHttpSendRequest|net|HTTP isteği gönderir
WinHttpReceiveResponse|net|Sunucu cevabını alır
WinHttpReadData|net|Sunucudan veri okur
WinHttpWriteData|exfil|Sunucuya veri yazar
WSAStartup|net|Ağ soketlerini başlatır
WSASocket|net|Soket açar
socket|net|Soket açar
connect|net|Sunucuya bağlanır
bind|rat|Bir porta bağlanır (dışarıdan bağlantı bekleme)
listen|rat|Bağlantı bekler (arka kapı olabilir)
accept|rat|Gelen bağlantıyı kabul eder
send|net|Veri gönderir
sendto|net|Veri gönderir (UDP)
recv|net|Veri alır
recvfrom|net|Veri alır (UDP)
closesocket||Soketi kapatır
gethostbyname|net|Alan adını IP’ye çevirir
getaddrinfo|net|Alan adını IP’ye çevirir
inet_addr|net|IP metnini sayıya çevirir
htons|net|Port numarasını ağ biçimine çevirir
DnsQuery_A|net|DNS sorgusu yapar
DnsQuery_W|net|DNS sorgusu yapar
FtpPutFile|exfil|FTP sunucusuna dosya yükler
FtpGetFile|net|FTP sunucusundan dosya indirir
SetWindowsHookEx|key|Klavye/fare kancası kurar
UnhookWindowsHookEx||Kancayı kaldırır
CallNextHookEx|key|Kanca zincirini sürdürür
GetAsyncKeyState|key|Tuşa basılıp basılmadığını okur
GetKeyState|key|Tuş durumunu okur
GetKeyboardState|key|Tüm klavye durumunu okur
MapVirtualKey|key|Tuş kodunu karaktere çevirir
ToUnicode|key|Tuşu harfe çevirir
GetKeyNameText|key|Tuş adını alır
RegisterRawInputDevices|key|Ham klavye/fare girişini dinler
GetRawInputData|key|Ham klavye/fare verisi okur
GetForegroundWindow|recon|Aktif pencereyi bulur
GetWindowText|recon|Pencere başlığını okur
FindWindow|sys|Pencereyi adıyla arar (analiz araçlarını aramak için de kullanılır)
FindWindowEx|sys|Alt pencereyi arar
EnumWindows|recon|Tüm pencereleri listeler
ShowWindow||Pencereyi gösterir / gizler
MessageBox||Mesaj kutusu gösterir
GetDC|gfx|Ekran çizim alanını alır
GetWindowDC|gfx|Pencere çizim alanını alır
BitBlt|gfx|Görüntü kopyalar (ekran görüntüsü)
StretchBlt|gfx|Görüntüyü boyutlandırarak kopyalar
CreateCompatibleDC|gfx|Görüntü için bellek alanı oluşturur
CreateCompatibleBitmap|gfx|Boş resim oluşturur
GetDIBits|gfx|Resim piksellerini okur
PrintWindow|screen|Pencerenin görüntüsünü alır
GdipSaveImageToFile|gfx|Resmi dosyaya kaydeder
GetSystemMetrics|recon|Ekran boyutunu öğrenir
OpenClipboard|clip|Panoyu açar
GetClipboardData|clip|Panodaki veriyi okur
SetClipboardData|clip|Panoya veri yazar
EmptyClipboard|clip|Panoyu temizler
AddClipboardFormatListener|clip|Pano değişikliklerini izler
SetClipboardViewer|clip|Pano değişikliklerini izler
SystemParametersInfo|recon|Sistem ayarı okur/yazar (duvar kağıdı değiştirme dahil)
ExitWindowsEx|sys|Bilgisayarı kapatır / yeniden başlatır
InitiateSystemShutdownEx|sys|Bilgisayarı kapatır
LockWorkStation||Ekranı kilitler
BlockInput|ransom|Klavye ve fareyi kilitler
SHGetFolderPath|file|Masaüstü, AppData gibi klasörlerin yolunu bulur
SHGetSpecialFolderPath|file|Özel klasörlerin yolunu bulur
SHGetKnownFolderPath|file|Özel klasörlerin yolunu bulur
SHFileOperation|file|Toplu dosya kopyalama/silme
SHEmptyRecycleBin|wiper|Geri dönüşüm kutusunu boşaltır
CoCreateInstance||COM nesnesi oluşturur
CoInitialize||COM’u başlatır
CoInitializeEx||COM’u başlatır
CoInitializeSecurity|exec|COM güvenliğini ayarlar (WMI kullanımı için)
IsUserAnAdmin|priv|Yönetici mi diye bakar
CheckTokenMembership|priv|Belirli grupta mı diye bakar
GetFileVersionInfo||Dosya sürüm bilgisini okur
MiniDumpWriteDump|steal|Bir programın belleğini döker (lsass)
NtQueryInformationProcess|anti|İşlem bilgisini okur (debugger tespitinde kullanılır)
NtSetInformationThread|anti|İş parçacığını debugger’dan gizleyebilir
NtQuerySystemInformation|recon|Sistem bilgisi okur
NtCreateThreadEx|inject|Başka programda gizlice iş parçacığı açar
NtUnmapViewOfSection|inject|Programın belleğini boşaltır (process hollowing)
ZwUnmapViewOfSection|inject|Programın belleğini boşaltır (process hollowing)
NtMapViewOfSection|inject|Bellek bölümünü başka programa eşler
NtCreateSection|inject|Paylaşılan bellek bölümü oluşturur
NtWriteVirtualMemory|inject|Başka programın belleğine yazar
NtAllocateVirtualMemory|inject|Bellek ayırır (doğrudan sistem çağrısı)
NtProtectVirtualMemory|inject|Bellek iznini değiştirir
NtResumeThread|inject|İş parçacığını sürdürür
NtQueueApcThread|inject|İş parçacığına kod sıraya koyar
RtlCreateUserThread|inject|Başka programda iş parçacığı açar
LdrLoadDll|obf|DLL’i alt seviyeden yükler
LdrGetProcedureAddress|obf|Fonksiyon adresini alt seviyeden bulur
RtlSetProcessIsCritical|anti|Kendini kritik işlem yapar (kapatılırsa mavi ekran)
NtRaiseHardError|ransom|Mavi ekran verdirebilir
RtlAdjustPrivilege|priv|Yetkileri açar (alt seviye)
NtLoadDriver|rootkit|Çekirdek sürücüsü yükler
ZwLoadDriver|rootkit|Çekirdek sürücüsü yükler
NtShutdownSystem|ransom|Sistemi kapatır
capCreateCaptureWindow|rat|Kamerayı açar
waveInOpen|rat|Mikrofonu açar
mciSendString|rat|Ses kaydı / medya kontrolü
CreateDesktop|rat|Gizli masaüstü oluşturur (gizli uzaktan kontrol)
SwitchDesktop|rat|Masaüstü değiştirir
SetWindowsHookExA|key|Klavye/fare kancası kurar
CreateJobObject||İşlem grubu oluşturur
GetModuleBaseName|recon|Programın adını alır
QueryFullProcessImageName|recon|Programın tam yolunu alır
SetFileTime|sys|Dosya tarihlerini değiştirir (iz gizleme)
EncryptFile|crypto|Dosyayı Windows ile şifreler
DecryptFile|crypto|Dosya şifresini çözer
ReplaceFile|file|Dosyanın yerine başkasını koyar
WTSEnumerateSessions|recon|Açık oturumları listeler
WTSQueryUserToken|priv|Oturumdaki kullanıcının yetkisini alır
PathFileExists||Dosya var mı bakar
StrStrI||Metin içinde arar
lstrcpy||Metin kopyalar
lstrcat||Metin birleştirir
lstrlen||Metin uzunluğunu alır
MultiByteToWideChar||Metin kodlamasını çevirir
DecodePointer||Derleyicinin eklediği işaretçi koruması
EncodePointer||Derleyicinin eklediği işaretçi koruması
GetStdHandle||Konsol giriş/çıkışını alır
SetStdHandle||Konsol giriş/çıkışını ayarlar
GetCurrentThreadId||Kendi iş parçacığı numarasını alır
GetCurrentThread||Kendi iş parçacığını alır
InitializeCriticalSection||Kilit oluşturur (çoklu iş parçacığı)
InitializeCriticalSectionAndSpinCount||Kilit oluşturur
EnterCriticalSection||Kilidi alır
LeaveCriticalSection||Kilidi bırakır
DeleteCriticalSection||Kilidi siler
TlsAlloc||İş parçacığına özel bellek ayırır
TlsGetValue||İş parçacığına özel değeri okur
TlsSetValue||İş parçacığına özel değeri yazar
TlsFree||İş parçacığına özel belleği bırakır
FlsAlloc||İş parçacığına özel bellek (derleyici)
FlsGetValue||İş parçacığına özel değer (derleyici)
FlsSetValue||İş parçacığına özel değer (derleyici)
FlsFree||İş parçacığına özel bellek (derleyici)
GetProcessHeap||Programın bellek alanını alır
HeapCreate||Bellek alanı oluşturur
HeapReAlloc||Bellek boyutunu değiştirir
HeapSize||Bellek boyutunu öğrenir
GetACP||Kod sayfasını alır
GetOEMCP||Kod sayfasını alır
GetCPInfo||Kod sayfası bilgisini alır
IsValidCodePage||Kod sayfası geçerli mi bakar
GetStringTypeW||Karakter türünü öğrenir
LCMapStringW||Metni dönüştürür (büyük/küçük harf)
CompareStringW||Metin karşılaştırır
GetLocaleInfoW||Dil/bölge bilgisi alır
GetUserDefaultLCID||Kullanıcı dilini alır
GetFileType||Dosya türünü öğrenir
GetConsoleMode||Konsol ayarını okur
GetConsoleCP||Konsol kod sayfasını alır
WriteConsoleW||Konsola yazar
FlushFileBuffers||Dosya önbelleğini diske yazar
SetEndOfFile||Dosya sonunu ayarlar
GetModuleHandleEx||Yüklü DLL tanıtıcısını alır
GetModuleHandleExW||Yüklü DLL tanıtıcısını alır
RtlUnwind||Hata yakalamada yığın açma (derleyici)
RtlUnwindEx||Hata yakalamada yığın açma (derleyici)
RtlCaptureContext||Yazmaçları kaydeder (derleyici)
RtlLookupFunctionEntry||Fonksiyon bilgisini bulur (derleyici)
RtlVirtualUnwind||Yığın açma (derleyici)
RtlPcToFileHeader||Adresin hangi DLL’de olduğunu bulur (derleyici)
RaiseException||Hata fırlatır
UnhandledExceptionFilter||Çökme yakalayıcı (derleyici)
IsProcessorFeaturePresent||İşlemci özelliği var mı bakar (derleyici)
InitializeSListHead||Liste yapısı başlatır (derleyici)
GetSystemTimeAsFileTime||Saati alır (derleyici)
GetEnvironmentStringsW||Ortam değişkenlerini alır
FreeEnvironmentStringsW||Ortam değişkenlerini bırakır
GetCommandLineW||Program argümanlarını alır
GetCommandLineA||Program argümanlarını alır
ExitThread||İş parçacığını kapatır
GetExitCodeProcess||Programın çıkış kodunu alır
SetLastError||Hata kodunu ayarlar
FormatMessageW||Hata mesajı metni üretir
LocalAlloc||Bellek ayırır
LocalFree||Belleği bırakır
GlobalAlloc||Bellek ayırır
GlobalFree||Belleği bırakır
WaitForMultipleObjects||Birden çok işin bitmesini bekler
SetEvent||Olayı tetikler
ResetEvent||Olayı sıfırlar
ReleaseMutex||Tekil işareti bırakır
InterlockedIncrement||Sayacı güvenle artırır
InterlockedDecrement||Sayacı güvenle azaltır
GetFullPathNameW||Tam dosya yolunu alır
GetCurrentDirectoryW||Çalışma klasörünü alır
SetConsoleCtrlHandler||Ctrl+C yakalayıcı kurar
DispatchMessage||Pencere mesajını işler
GetMessage||Pencere mesajını alır
TranslateMessage||Klavye mesajını çevirir
DefWindowProc||Varsayılan pencere işlemi
RegisterClassEx||Pencere türü kaydeder
CreateWindowEx||Pencere oluşturur
PostQuitMessage||Pencereyi kapatır
WideCharToMultiByte||Metin kodlamasını çevirir
`,
'.NET':`
System.Net.WebClient|net|İnternet istemcisi (indirme/yükleme)
WebClient::DownloadString|net|İnternetten metin indirir
WebClient::DownloadFile|net|İnternetten dosya indirir
WebClient::DownloadData|net|İnternetten veri indirir
WebClient::UploadValues|exfil|Sunucuya form verisi yükler
WebClient::UploadFile|exfil|Sunucuya dosya yükler
WebClient::UploadData|exfil|Sunucuya veri yükler
WebClient::UploadString|exfil|Sunucuya metin yükler
HttpClient::GetAsync|net|HTTP GET isteği
HttpClient::GetStringAsync|net|İnternetten metin indirir
HttpClient::GetByteArrayAsync|net|İnternetten veri indirir
HttpClient::PostAsync|exfil|HTTP POST ile veri gönderir
HttpClient::SendAsync|net|HTTP isteği gönderir
HttpWebRequest::GetResponse|net|HTTP isteği gönderir
WebRequest::Create|net|Web isteği oluşturur
MultipartFormDataContent::.ctor|exfil|Dosya yükleme formu hazırlar
TcpClient::.ctor|net|TCP bağlantısı hazırlar
TcpClient::Connect|net|Sunucuya bağlanır
TcpListener::Start|rat|Port açıp bağlantı bekler
Socket::Connect|net|Sunucuya bağlanır
SslStream::AuthenticateAsClient|net|Şifreli bağlantı kurar
SmtpClient::Send|exfil|E-posta gönderir
Dns::GetHostAddresses|net|Alan adını IP’ye çevirir
Ping::Send|recon|Ping atar
Process::Start|exec|Program / komut başlatır
Process::GetProcesses|recon|Çalışan programları listeler
Process::GetProcessesByName|recon|Programı adıyla arar
Process::Kill|sys|Programı kapatır
Process::GetCurrentProcess||Kendi işlemini alır
ProcessStartInfo::set_FileName|exec|Çalıştırılacak programı ayarlar
ProcessStartInfo::set_Arguments|exec|Komut argümanlarını ayarlar
ProcessStartInfo::set_CreateNoWindow|exec|Pencereyi gizler
ProcessStartInfo::set_WindowStyle|exec|Pencere görünümünü ayarlar (gizli olabilir)
File::ReadAllBytes|file|Dosyanın tamamını okur
File::ReadAllText|file|Metin dosyasını okur
File::ReadAllLines|file|Metin dosyasını satır satır okur
File::WriteAllBytes|file|Dosyaya veri yazar
File::WriteAllText|file|Dosyaya metin yazar
File::Copy|file|Dosya kopyalar
File::Move|file|Dosya taşır
File::Delete|file|Dosya siler
File::Exists||Dosya var mı bakar
File::Encrypt|crypto|Dosyayı Windows ile şifreler
File::SetAttributes|file|Dosya özelliklerini değiştirir
Directory::GetFiles|file|Klasördeki dosyaları listeler
Directory::EnumerateFiles|file|Klasördeki dosyaları listeler
Directory::GetDirectories|file|Alt klasörleri listeler
Directory::CreateDirectory|file|Klasör oluşturur
Directory::Delete|file|Klasör siler
DriveInfo::GetDrives|file|Sürücüleri listeler
Path::GetTempPath|file|Geçici klasörü bulur
Environment::GetFolderPath|file|AppData, Masaüstü gibi klasörleri bulur
Environment::get_UserName|recon|Kullanıcı adını alır
Environment::get_MachineName|recon|Bilgisayar adını alır
Environment::get_OSVersion|recon|Windows sürümünü alır
Environment::GetEnvironmentVariable||Ortam değişkeni okur
Environment::Exit||Programı kapatır
Environment::get_ProcessorCount|recon|İşlemci çekirdek sayısını alır (sanal makine tespiti)
Registry::SetValue|reg|Kayıt defterine yazar
Registry::GetValue|recon|Kayıt defterinden okur
RegistryKey::OpenSubKey|recon|Kayıt defteri anahtarı açar
RegistryKey::SetValue|reg|Kayıt defterine yazar
RegistryKey::CreateSubKey|reg|Kayıt defteri anahtarı oluşturur
RegistryKey::DeleteValue|reg|Kayıt defteri değeri siler
RegistryKey::GetValue|recon|Kayıt defterinden okur
ProtectedData::Unprotect|steal|DPAPI şifresini çözer (tarayıcı şifreleri)
ProtectedData::Protect|crypto|DPAPI ile şifreler
AesGcm::Decrypt|steal|AES-GCM şifre çözer (Chrome şifreleri)
Aes::Create|crypto|AES şifreleme oluşturur
RijndaelManaged::.ctor|crypto|AES/Rijndael şifreleme
AesCryptoServiceProvider::.ctor|crypto|AES şifreleme
RSACryptoServiceProvider::.ctor|crypto|RSA şifreleme (fidye yazılımları anahtarı korumak için kullanır)
RSACryptoServiceProvider::Encrypt|crypto|RSA ile şifreler
ICryptoTransform::TransformFinalBlock|crypto|Şifreleme / şifre çözme
Rfc2898DeriveBytes::.ctor|crypto|Paroladan anahtar türetir
MD5::Create|crypto|MD5 özeti
SHA256::Create|crypto|SHA-256 özeti
RandomNumberGenerator::Create|crypto|Güvenli rastgele sayı
Convert::FromBase64String|obf|Base64 metni çözer
Convert::ToBase64String|obf|Veriyi base64 metne çevirir
Encoding::GetString||Baytları metne çevirir
Encoding::GetBytes||Metni bayta çevirir
GZipStream::.ctor|obf|Sıkıştırma / açma
DeflateStream::.ctor|obf|Sıkıştırma / açma
Assembly::Load|obf|Başka .NET kodunu bellekte yükler
Assembly::LoadFile|obf|Başka .NET dosyasını yükler
Assembly::LoadFrom|obf|Başka .NET dosyasını yükler
Assembly::get_EntryPoint|obf|Yüklenen kodun giriş noktasını bulur
Assembly::GetExecutingAssembly||Kendi kodunu alır
Assembly::GetManifestResourceStream|obf|Gömülü kaynağı okur
MethodBase::Invoke|obf|Fonksiyonu dinamik çağırır
MethodInfo::Invoke|obf|Fonksiyonu dinamik çağırır
Type::GetMethod|obf|Fonksiyonu adıyla bulur (dinamik çağrı)
Type::InvokeMember|obf|Fonksiyonu adıyla çağırır
Activator::CreateInstance|obf|Nesneyi dinamik oluşturur
AppDomain::Load|obf|Kodu bellekte yükler
Marshal::GetDelegateForFunctionPointer|inject|Bellek adresini fonksiyon gibi çağırır
Marshal::AllocHGlobal|inject|Yerel bellek ayırır
Marshal::Copy|inject|Yerel belleğe veri kopyalar
Marshal::ReadByte||Yerel bellekten okur
Clipboard::GetText|clip|Panodaki metni okur
Clipboard::SetText|clip|Panoya metin yazar
Clipboard::ContainsText|clip|Panoda metin var mı bakar
Graphics::CopyFromScreen|screen|Ekran görüntüsü alır
Screen::get_PrimaryScreen|gfx|Ana ekranı alır
Screen::get_AllScreens|gfx|Tüm ekranları alır
Bitmap::Save|gfx|Resmi kaydeder
ManagementObjectSearcher::.ctor|recon|WMI sorgusu hazırlar
ManagementObjectSearcher::Get|recon|WMI sorgusu çalıştırır
ManagementClass::.ctor|exec|WMI sınıfı açar
ZipFile::CreateFromDirectory|exfil|Klasörü zip yapar
ZipFile::ExtractToDirectory|file|Zip açar
ZipArchive::CreateEntry|exfil|Zip’e dosya ekler
Thread::Sleep||Bekler
Thread::Start||İş parçacığı başlatır
Debugger::get_IsAttached|anti|Debugger bağlı mı bakar
Debugger::Launch|anti|Debugger başlatır
WindowsPrincipal::IsInRole|priv|Yönetici mi diye bakar
WindowsIdentity::GetCurrent|recon|Mevcut kullanıcıyı alır
Mutex::.ctor|sys|Tekil işaret oluşturur (ikinci kez çalışmayı önler)
NetworkInterface::GetAllNetworkInterfaces|recon|Ağ kartlarını listeler
ServicePointManager::set_SecurityProtocol|net|HTTPS ayarını değiştirir
SQLiteConnection::.ctor|steal|SQLite veritabanı açar (tarayıcı veritabanları)
SQLiteCommand::ExecuteReader|steal|SQLite sorgusu çalıştırır
Interaction::Shell|exec|Komut çalıştırır (VB.NET)
Interaction::CreateObject|exec|COM nesnesi oluşturur (VB.NET)
Console::WriteLine||Konsola yazar
MessageBox::Show||Mesaj kutusu gösterir
Application::Run||Pencere uygulamasını başlatır
`,
'Python':`
os.system|exec|Kabuk komutu çalıştırır
os.popen|exec|Komut çalıştırıp çıktısını okur
os.startfile|exec|Dosyayı varsayılan programla açar
os.execv|exec|Programı değiştirerek başka program çalıştırır
os.spawnl|exec|Program başlatır
os.remove|file|Dosya siler
os.unlink|file|Dosya siler
os.rmdir|file|Klasör siler
os.rename|file|Dosya yeniden adlandırır (fidye uzantısı ekleme dahil)
os.walk|file|Tüm alt klasörleri gezer
os.listdir|file|Klasörü listeler
os.scandir|file|Klasörü listeler
os.makedirs|file|Klasör oluşturur
os.getenv|recon|Ortam değişkeni okur (APPDATA vb.)
os.environ|recon|Ortam değişkenleri
os.getlogin|recon|Kullanıcı adını alır
os.getcwd||Çalışma klasörünü alır
os.chmod|file|Dosya izinlerini değiştirir
os.kill|sys|Başka programı kapatır
os._exit||Programı hemen kapatır
os.path.expanduser|file|Kullanıcı klasörünü bulur
os.path.exists||Dosya var mı bakar
shutil.copy|file|Dosya kopyalar
shutil.copy2|file|Dosya kopyalar
shutil.copyfile|file|Dosya kopyalar
shutil.copytree|file|Klasör kopyalar
shutil.rmtree|file|Klasörü içindekilerle siler
shutil.make_archive|exfil|Klasörü arşivler (zip)
shutil.move|file|Dosya taşır
subprocess.Popen|exec|Program / komut başlatır
subprocess.run|exec|Komut çalıştırır
subprocess.call|exec|Komut çalıştırır
subprocess.check_output|exec|Komut çalıştırıp çıktısını alır
subprocess.check_call|exec|Komut çalıştırır
socket.socket|net|Ağ soketi açar
socket.create_connection|net|Sunucuya bağlanır
socket.gethostname|recon|Bilgisayar adını alır
socket.gethostbyname|net|Alan adını IP’ye çevirir
requests.get|net|İnternetten veri çeker
requests.post|exfil|Sunucuya veri gönderir
requests.put|exfil|Sunucuya veri gönderir
requests.Session|net|HTTP oturumu
urllib.request.urlopen|net|URL açar
urllib.request.urlretrieve|net|İnternetten dosya indirir
http.client.HTTPSConnection|net|HTTPS bağlantısı
smtplib.SMTP|exfil|E-posta sunucusuna bağlanır
smtplib.SMTP_SSL|exfil|E-posta sunucusuna bağlanır
ftplib.FTP|exfil|FTP sunucusuna bağlanır
paramiko.SSHClient|net|SSH bağlantısı
base64.b64decode|obf|Base64 çözer
base64.b64encode|obf|Base64’e çevirir
base64.b85decode|obf|Base85 çözer
codecs.decode|obf|Kodlama çözer (rot13 dahil)
binascii.unhexlify|obf|Hex metni bayta çevirir
bytes.fromhex|obf|Hex metni bayta çevirir
zlib.decompress|obf|Sıkıştırılmış veriyi açar
gzip.decompress|obf|Sıkıştırılmış veriyi açar
lzma.decompress|obf|Sıkıştırılmış veriyi açar
marshal.loads|obf|Derlenmiş Python kodunu yükler (gizli kod)
pickle.loads|exec|Veri yükler (güvenilmeyen veride kod çalıştırabilir)
exec|exec|Metni Python kodu olarak çalıştırır
eval|exec|Metni Python ifadesi olarak çalıştırır
compile|exec|Metni koda derler
__import__|obf|Modülü dinamik yükler
importlib.import_module|obf|Modülü dinamik yükler
getattr||Nesnenin özelliğini adıyla alır (dinamik çağrıda da kullanılır)
ctypes.windll|inject|Windows API’sini doğrudan çağırır
ctypes.WinDLL|inject|Windows DLL’i yükler
ctypes.CDLL|inject|Yerel kütüphane yükler
ctypes.memmove|inject|Belleğe ham veri kopyalar
ctypes.CFUNCTYPE|inject|Bellek adresini fonksiyon yapar
win32crypt.CryptUnprotectData|steal|DPAPI şifresini çözer (tarayıcı şifreleri)
win32api.GetUserName|recon|Kullanıcı adını alır
win32clipboard.GetClipboardData|clip|Panoyu okur
win32clipboard.SetClipboardData|clip|Panoya yazar
winreg.SetValueEx|reg|Kayıt defterine yazar
winreg.OpenKey|recon|Kayıt defteri anahtarı açar
winreg.CreateKey|reg|Kayıt defteri anahtarı oluşturur
sqlite3.connect|steal|SQLite veritabanı açar (tarayıcı veritabanları)
Crypto.Cipher.AES.new|crypto|AES şifreleme (PyCryptodome)
Cryptodome.Cipher.AES.new|crypto|AES şifreleme
cryptography.fernet.Fernet|crypto|Simetrik şifreleme
AESGCM|steal|AES-GCM şifre çözme (Chrome şifreleri)
pyperclip.paste|clip|Panodaki metni okur
pyperclip.copy|clip|Panoya yazar
pynput.keyboard.Listener|key|Klavyeyi dinler
keyboard.on_press|key|Tuş basımlarını dinler
keyboard.hook|key|Klavye kancası
pyautogui.screenshot|screen|Ekran görüntüsü alır
ImageGrab.grab|screen|Ekran görüntüsü alır
mss.mss|screen|Ekran görüntüsü alır
cv2.VideoCapture|rat|Kamerayı açar
sounddevice.rec|rat|Mikrofondan kayıt alır
pyaudio.PyAudio|rat|Ses kaydı / çalma
platform.node|recon|Bilgisayar adını alır
platform.system|recon|İşletim sistemini öğrenir
platform.uname|recon|Sistem bilgisi alır
getpass.getuser|recon|Kullanıcı adını alır
uuid.getnode|recon|Ağ kartı adresini alır (kimlik için)
psutil.process_iter|recon|Çalışan programları listeler
psutil.cpu_count|recon|İşlemci sayısı (sanal makine tespiti)
psutil.disk_partitions|file|Sürücüleri listeler
zipfile.ZipFile|exfil|Zip dosyası oluşturur / açar
tempfile.gettempdir|file|Geçici klasörü bulur
time.sleep||Bekler
threading.Thread||İş parçacığı başlatır
json.loads||JSON okur
json.dumps||JSON yazar
open|file|Dosya açar
print||Ekrana yazar
discord_webhook.DiscordWebhook|exfil|Discord webhook’una gönderir
telebot.TeleBot|exfil|Telegram botu
telegram.Bot|exfil|Telegram botu
browser_cookie3|steal|Tarayıcı çerezlerini okur
`,
'PowerShell':`
Invoke-Expression|exec|Metni kod olarak çalıştırır
iex|exec|Invoke-Expression kısaltması: metni kod olarak çalıştırır
Invoke-Command|exec|Komut çalıştırır (uzaktaki bilgisayarda da)
Start-Process|exec|Program başlatır
Invoke-Item|exec|Dosyayı açar / çalıştırır
Invoke-WebRequest|net|İnternetten veri çeker
iwr|net|Invoke-WebRequest kısaltması
Invoke-RestMethod|net|İnternete istek gönderir
irm|net|Invoke-RestMethod kısaltması
Start-BitsTransfer|net|Arka planda dosya indirir
New-Object|obf|.NET/COM nesnesi oluşturur
Add-Type|inject|C# kodunu derleyip yükler (Windows API çağırmak için sık kullanılır)
Get-Content|file|Dosya okur
Set-Content|file|Dosyaya yazar
Add-Content|file|Dosyaya ekler
Out-File|file|Dosyaya yazar
Copy-Item|file|Dosya kopyalar
Move-Item|file|Dosya taşır
Remove-Item|file|Dosya / klasör siler
Rename-Item|file|Yeniden adlandırır
New-Item|file|Dosya / klasör / anahtar oluşturur
Get-ChildItem|file|Klasörü listeler
Test-Path||Var mı bakar
Compress-Archive|exfil|Zip oluşturur
Expand-Archive|file|Zip açar
Get-Process|recon|Çalışan programları listeler
Stop-Process|sys|Programı kapatır
Get-Service|recon|Servisleri listeler
Stop-Service|av|Servisi durdurur
Set-Service|persist|Servis ayarını değiştirir
New-Service|persist|Yeni servis oluşturur
Register-ScheduledTask|persist|Zamanlanmış görev oluşturur
New-ScheduledTaskAction|persist|Zamanlanmış görev eylemi hazırlar
New-ScheduledTaskTrigger|persist|Zamanlanmış görev tetiği hazırlar
New-ItemProperty|persist|Kayıt defteri değeri oluşturur
Set-ItemProperty|persist|Kayıt defteri değerini değiştirir
Get-ItemProperty|recon|Kayıt defteri değeri okur
Remove-ItemProperty|persist|Kayıt defteri değeri siler
Set-MpPreference|av|Windows Defender ayarını değiştirir
Add-MpPreference|av|Defender’a istisna ekler
Get-MpComputerStatus|recon|Defender durumunu okur
Set-ExecutionPolicy|av|Betik güvenlik politikasını değiştirir
Get-WmiObject|recon|WMI sorgusu
Get-CimInstance|recon|WMI sorgusu
Invoke-WmiMethod|exec|WMI ile komut çalıştırır
Register-WmiEvent|persist|WMI olayına abone olur
Get-Clipboard|clip|Panoyu okur
Set-Clipboard|clip|Panoya yazar
Start-Sleep||Bekler
Get-NetIPAddress|recon|IP adreslerini alır
Get-NetTCPConnection|recon|Açık bağlantıları listeler
Test-NetConnection|recon|Bağlantı testi
Resolve-DnsName|net|DNS sorgusu
Send-MailMessage|exfil|E-posta gönderir
Get-LocalUser|recon|Yerel kullanıcıları listeler
New-LocalUser|priv|Yeni kullanıcı ekler
Add-LocalGroupMember|priv|Kullanıcıyı gruba ekler
Get-ComputerInfo|recon|Sistem bilgisi alır
Disable-WindowsOptionalFeature|av|Windows özelliğini kapatır
Set-NetFirewallProfile|av|Güvenlik duvarını değiştirir
New-NetFirewallRule|av|Güvenlik duvarı kuralı ekler
Clear-EventLog|anti|Olay günlüklerini siler (iz silme)
Remove-EventLog|anti|Olay günlüğünü siler
Write-Host||Ekrana yazar
Write-Output||Çıktı verir
ConvertTo-SecureString|crypto|Parolayı güvenli metne çevirir
ConvertFrom-SecureString|crypto|Güvenli metni çevirir
Get-Credential|steal|Kullanıcıdan kimlik bilgisi ister
Out-Null||Çıktıyı yok sayar
ForEach-Object||Her öğe için işlem yapar
Where-Object||Filtreler
Select-String|file|Dosyalarda metin arar
Convert::FromBase64String|obf|Base64 çözer
Reflection.Assembly::Load|obf|.NET kodunu bellekte yükler
System.Reflection.Assembly::Load|obf|.NET kodunu bellekte yükler
Text.Encoding::UTF8|obf|Metin kodlaması (çözme ile birlikte)
IO.Compression.GzipStream|obf|Sıkıştırılmış veriyi açar
Net.WebClient|net|İnternet istemcisi
System.Net.WebClient|net|İnternet istemcisi
Runtime.InteropServices.Marshal|inject|Yerel belleğe erişir
Environment::GetFolderPath|file|Özel klasörleri bulur
`,
'JavaScript / Node.js':`
child_process|exec|Komut çalıştırma modülü
child_process.exec|exec|Kabuk komutu çalıştırır
child_process.execSync|exec|Kabuk komutu çalıştırır
child_process.spawn|exec|Program başlatır
child_process.execFile|exec|Program çalıştırır
child_process.fork|exec|Yeni Node işlemi başlatır
fs|file|Dosya sistemi modülü
fs.readFileSync|file|Dosya okur
fs.readFile|file|Dosya okur
fs.writeFileSync|file|Dosyaya yazar
fs.writeFile|file|Dosyaya yazar
fs.unlinkSync|file|Dosya siler
fs.rmSync|file|Dosya/klasör siler
fs.readdirSync|file|Klasörü listeler
fs.copyFileSync|file|Dosya kopyalar
fs.renameSync|file|Yeniden adlandırır
fs.existsSync||Var mı bakar
os.homedir|file|Kullanıcı klasörünü bulur
os.hostname|recon|Bilgisayar adını alır
os.userInfo|recon|Kullanıcı bilgisi alır
os.platform|recon|İşletim sistemini öğrenir
os.networkInterfaces|recon|Ağ kartlarını listeler
os.tmpdir|file|Geçici klasörü bulur
net|net|Ham TCP modülü
net.connect|net|Sunucuya bağlanır
net.createConnection|net|Sunucuya bağlanır
net.Socket|net|TCP soketi
http.request|net|HTTP isteği
https.request|net|HTTPS isteği
https.get|net|HTTPS GET isteği
axios.post|exfil|Sunucuya veri gönderir
axios.get|net|İnternetten veri çeker
node-fetch|net|HTTP isteği kütüphanesi
form-data|exfil|Dosya yükleme formu
dgram.createSocket|net|UDP soketi
crypto.createDecipheriv|crypto|Şifre çözer
crypto.createCipheriv|crypto|Şifreler
crypto.createHash||Özet (hash) hesaplar
zlib.inflateSync|obf|Sıkıştırılmış veriyi açar
zlib.gunzipSync|obf|Sıkıştırılmış veriyi açar
vm.runInNewContext|exec|Metni JavaScript kodu olarak çalıştırır
vm.runInThisContext|exec|Metni JavaScript kodu olarak çalıştırır
Buffer.from|obf|Veriyi bayta çevirir (base64/hex çözme dahil)
process.env|recon|Ortam değişkenleri
process.exit||Programı kapatır
eval|exec|Metni JavaScript kodu olarak çalıştırır
Function|exec|Metinden fonksiyon oluşturur (gizli kod)
setTimeout||Zamanlayıcı
atob|obf|Base64 çözer
btoa|obf|Base64’e çevirir
fetch|net|İnternete istek gönderir
XMLHttpRequest|net|İnternete istek gönderir
WebSocket|net|Sürekli bağlantı açar
document.cookie|steal|Sayfa çerezlerini okur
localStorage|steal|Tarayıcı yerel deposuna erişir
navigator.clipboard|clip|Panoya erişir
document.write|exec|Sayfaya kod/HTML yazar
unescape|obf|% kodlamasını çözer
String.fromCharCode|obf|Karakter kodlarından metin üretir
ActiveXObject|exec|Windows COM nesnesi oluşturur (JScript)
WScript.CreateObject|exec|Windows COM nesnesi oluşturur
WScript.Shell|exec|Komut çalıştırma nesnesi
Scripting.FileSystemObject|file|Dosya sistemi nesnesi
MSXML2.XMLHTTP|net|HTTP isteği nesnesi
ADODB.Stream|file|İkili dosya yazma nesnesi
sqlite3|steal|SQLite veritabanı (tarayıcı veritabanları)
better-sqlite3|steal|SQLite veritabanı
discord.js|exfil|Discord kütüphanesi
node-telegram-bot-api|exfil|Telegram bot kütüphanesi
screenshot-desktop|screen|Ekran görüntüsü alır
clipboardy|clip|Panoya erişir
electron|exec|Electron uygulama çatısı
`,
'Android / Java':`
android.telephony.SmsManager.sendTextMessage|exfil|SMS gönderir
android.telephony.SmsManager.getDefault|exfil|SMS yöneticisini alır
android.telephony.SmsMessage.createFromPdu|steal|Gelen SMS’i okur
android.telephony.SmsMessage.getMessageBody|steal|SMS metnini okur
android.telephony.TelephonyManager.getDeviceId|recon|Cihaz kimliğini (IMEI) okur
android.telephony.TelephonyManager.getLine1Number|recon|Telefon numarasını okur
android.telephony.TelephonyManager.getSimOperator|recon|Operatör bilgisini okur
android.telephony.TelephonyManager.getSubscriberId|recon|SIM kimliğini okur
android.content.ContentResolver.query|steal|Rehber, SMS, arama kaydı gibi verileri sorgular
android.provider.ContactsContract|steal|Rehber
android.provider.CallLog|steal|Arama kayıtları
android.location.LocationManager.getLastKnownLocation|steal|Son konumu alır
android.location.LocationManager.requestLocationUpdates|steal|Konumu sürekli takip eder
android.content.pm.PackageManager.getInstalledPackages|recon|Yüklü uygulamaları listeler
android.content.pm.PackageManager.getInstalledApplications|recon|Yüklü uygulamaları listeler
android.content.pm.PackageManager.setComponentEnabledSetting|anti|Uygulama simgesini gizleyebilir
android.accessibilityservice.AccessibilityService.performGlobalAction|rat|Kullanıcı yerine geri/ana sayfa tuşuna basar
android.accessibilityservice.AccessibilityService.dispatchGesture|rat|Ekrana dokunma hareketi yapar
android.view.accessibility.AccessibilityNodeInfo.performAction|rat|Ekrandaki öğeye tıklar
android.view.accessibility.AccessibilityNodeInfo.getText|steal|Ekrandaki yazıyı okur
android.view.WindowManager.addView|rat|Ekranın üstüne pencere çizer
android.media.projection.MediaProjection|screen|Ekranı kaydeder
android.media.MediaRecorder.setAudioSource|rat|Mikrofondan kayıt alır
android.media.AudioRecord.startRecording|rat|Mikrofondan kayıt alır
android.hardware.Camera.open|rat|Kamerayı açar
android.hardware.camera2.CameraManager.openCamera|rat|Kamerayı açar
android.content.ClipboardManager.getPrimaryClip|clip|Panoyu okur
android.content.ClipboardManager.setPrimaryClip|clip|Panoya yazar
android.app.admin.DevicePolicyManager.lockNow|ransom|Cihazı kilitler
android.app.admin.DevicePolicyManager.wipeData|wiper|Cihazı sıfırlar
android.app.admin.DevicePolicyManager.resetPassword|ransom|Ekran şifresini değiştirir
android.service.notification.NotificationListenerService|steal|Bildirimleri okur
dalvik.system.DexClassLoader|obf|Dışarıdan kod yükler
dalvik.system.InMemoryDexClassLoader|obf|Bellekten kod yükler
dalvik.system.PathClassLoader|obf|Kod yükler
java.lang.Runtime.exec|exec|Kabuk komutu çalıştırır
java.lang.ProcessBuilder.start|exec|Program başlatır
java.lang.reflect.Method.invoke|obf|Fonksiyonu dinamik çağırır
java.lang.Class.forName|obf|Sınıfı adıyla yükler
java.lang.Class.getMethod|obf|Fonksiyonu adıyla bulur
java.lang.System.loadLibrary|exec|Yerel kütüphane (.so) yükler
java.lang.System.load|exec|Yerel kütüphane yükler
java.net.URL.openConnection|net|İnternet bağlantısı açar
java.net.HttpURLConnection.connect|net|HTTP bağlantısı kurar
java.net.Socket.<init>|net|TCP soketi açar
okhttp3.OkHttpClient.newCall|net|HTTP isteği hazırlar
okhttp3.Call.execute|net|HTTP isteği gönderir
javax.crypto.Cipher.getInstance|crypto|Şifreleme algoritması seçer
javax.crypto.Cipher.doFinal|crypto|Şifreler / şifre çözer
android.util.Base64.decode|obf|Base64 çözer
java.util.Base64$Decoder.decode|obf|Base64 çözer
java.io.File.delete|file|Dosya siler
java.io.FileOutputStream.<init>|file|Dosyaya yazar
android.webkit.WebView.addJavascriptInterface|exec|Web sayfasına uygulama fonksiyonu açar
android.webkit.WebView.loadUrl|net|Web sayfası açar
android.content.Context.startService|exec|Arka plan servisi başlatır
android.content.Context.registerReceiver|persist|Sistem olaylarını dinler
android.app.AlarmManager.setRepeating|persist|Tekrarlayan zamanlayıcı kurar
android.os.PowerManager$WakeLock.acquire|persist|Cihazın uyumasını engeller
com.google.firebase.messaging.FirebaseMessagingService|rat|Push mesajıyla komut alabilir
android.provider.Settings$Secure.getString|recon|Sistem ayarı okur (Android ID dahil)
`,
'Linux (komut / libc)':`
curl|net|İnternetten veri çeker / gönderir
wget|net|İnternetten dosya indirir
nc|rat|Ağ bağlantısı aracı (arka kapı için sık kullanılır)
ncat|rat|Ağ bağlantısı aracı
netcat|rat|Ağ bağlantısı aracı
socat|rat|Ağ bağlantısı aracı
ssh|net|Uzak sunucuya bağlanır
scp|exfil|Uzak sunucuya dosya kopyalar
sftp|exfil|Uzak sunucuya dosya aktarır
ftp|exfil|FTP aktarımı
chmod|file|Dosya izinlerini değiştirir
chown|file|Dosya sahibini değiştirir
chattr|anti|Dosyayı silinemez yapar
rm|file|Dosya siler
shred|wiper|Dosyanın üzerine yazıp siler
dd|wiper|Ham disk okuma/yazma
mkfs|wiper|Diski biçimlendirir
crontab|persist|Zamanlanmış görev ekler
systemctl|persist|Servis yönetir
service|persist|Servis yönetir
useradd|priv|Kullanıcı ekler
usermod|priv|Kullanıcıyı değiştirir
passwd|priv|Şifre değiştirir
sudo|priv|Yönetici olarak çalıştırır
su|priv|Kullanıcı değiştirir
iptables|av|Güvenlik duvarını değiştirir
ufw|av|Güvenlik duvarını değiştirir
setenforce|av|SELinux’u kapatır
history|anti|Komut geçmişi (silmek için kullanılır)
pkill|av|Programları adıyla kapatır
kill|av|Program kapatır
killall|av|Programları kapatır
ps|recon|Çalışan programları listeler
uname|recon|Sistem bilgisi alır
whoami|recon|Kullanıcı adını alır
id|recon|Kullanıcı kimliğini alır
hostname|recon|Bilgisayar adını alır
ifconfig|recon|Ağ bilgisi alır
ip|recon|Ağ bilgisi alır
base64|obf|Base64 çözer / kodlar
xxd|obf|Hex dönüşümü
openssl|crypto|Şifreleme aracı
gpg|crypto|Şifreleme aracı
tar|file|Arşiv oluşturur / açar
zip|exfil|Zip oluşturur
python|exec|Python çalıştırır
python3|exec|Python çalıştırır
perl|exec|Perl çalıştırır
bash|exec|Kabuk çalıştırır
sh|exec|Kabuk çalıştırır
eval|exec|Metni komut olarak çalıştırır
nohup|persist|Oturum kapansa da çalışmaya devam ettirir
insmod|rootkit|Çekirdek modülü yükler
modprobe|rootkit|Çekirdek modülü yükler
busybox|exec|Gömülü cihaz araç takımı
tftp|net|Basit dosya aktarımı
mount|file|Disk bağlar
find|file|Dosya arar
grep|file|Metin arar
echo||Ekrana yazar
cat|file|Dosya okur
cp|file|Dosya kopyalar
mv|file|Dosya taşır
mkdir|file|Klasör oluşturur
system|exec|Kabuk komutu çalıştırır (C)
popen|exec|Komut çalıştırıp çıktısını okur (C)
execve|exec|Program çalıştırır (C)
execl|exec|Program çalıştırır (C)
execvp|exec|Program çalıştırır (C)
fork|exec|Kendinin kopyasını oluşturur (C)
daemon|persist|Arka plan işlemine dönüşür (C)
ptrace|anti|Başka işleme müdahale eder / debugger kontrolü (C)
setuid|priv|Kullanıcı kimliğini değiştirir (C)
setgid|priv|Grup kimliğini değiştirir (C)
unlink|file|Dosya siler (C)
fopen|file|Dosya açar (C)
fwrite|file|Dosyaya yazar (C)
fread|file|Dosyadan okur (C)
opendir|file|Klasör açar (C)
readdir|file|Klasörü okur (C)
getenv|recon|Ortam değişkeni okur (C)
dlopen|obf|Kütüphane yükler (C)
dlsym|obf|Fonksiyon adresi bulur (C)
mmap||Bellek eşler (C)
mprotect|obf|Bellek iznini değiştirir (C)
inet_pton|net|IP adresini çevirir (C)
curl_easy_perform|net|HTTP isteği yapar (libcurl)
curl_easy_setopt|net|HTTP isteği ayarlar (libcurl)
SSL_connect|net|Şifreli bağlantı kurar (OpenSSL)
EVP_EncryptUpdate|crypto|Veri şifreler (OpenSSL)
EVP_DecryptUpdate|crypto|Şifre çözer (OpenSSL)
sqlite3_open|steal|SQLite veritabanı açar
sqlite3_prepare_v2|steal|SQL sorgusu hazırlar
printf||Ekrana yazar (C)
malloc||Bellek ayırır (C)
free||Belleği serbest bırakır (C)
strlen||Metin uzunluğu (C)
strcpy||Metin kopyalar (C)
strncpy||Metin kopyalar (C)
strcmp||Metin karşılaştırır (C)
strncmp||Metin karşılaştırır (C)
strdup||Metin kopyalar (C)
strchr||Metinde karakter arar (C)
strstr||Metinde metin arar (C)
memcpy||Bellek kopyalar (C)
memset||Belleği doldurur (C)
memcmp||Bellek karşılaştırır (C)
memmove||Bellek taşır (C)
calloc||Bellek ayırır (C)
realloc||Bellek boyutunu değiştirir (C)
sprintf||Metin biçimlendirir (C)
snprintf||Metin biçimlendirir (C)
fprintf||Dosyaya biçimli yazar (C)
puts||Ekrana yazar (C)
fclose||Dosyayı kapatır (C)
fflush||Dosya önbelleğini yazar (C)
fgets||Dosyadan satır okur (C)
read||Okur (C)
write||Yazar (C)
close||Kapatır (C)
open||Dosya açar (C)
stat||Dosya bilgisi alır (C)
exit||Programı kapatır (C)
abort||Programı zorla kapatır (C)
atoi||Metni sayıya çevirir (C)
strtol||Metni sayıya çevirir (C)
time||Saati alır (C)
gettimeofday||Saati alır (C)
sleep||Bekler (C)
usleep||Bekler (C)
pthread_create||İş parçacığı başlatır (C)
pthread_mutex_lock||Kilidi alır (C)
pthread_mutex_unlock||Kilidi bırakır (C)
__stack_chk_fail||Yığın taşma koruması (derleyici)
__libc_start_main||Programın başlangıcı (derleyici)
__cxa_finalize||Program kapanışı (derleyici)
__errno_location||Hata kodu (C)
setlocale||Dil ayarı (C)
qsort||Sıralar (C)
signal||Sinyal yakalayıcı kurar (C)
sigaction||Sinyal yakalayıcı kurar (C)
`,
'Windows komutları':`
powershell|exec|PowerShell çalıştırır
pwsh|exec|PowerShell çalıştırır
cmd|exec|Komut istemi çalıştırır
reg|persist|Kayıt defterini değiştirir / okur
schtasks|persist|Zamanlanmış görev oluşturur
sc|persist|Servis oluşturur / değiştirir
net|recon|Kullanıcı, paylaşım ve servis yönetir
netsh|av|Ağ ve güvenlik duvarı ayarlarını değiştirir
wmic|exec|WMI komutları (bilgi toplama, komut çalıştırma)
vssadmin|ransom|Gölge kopyaları yönetir (silme)
wbadmin|ransom|Yedekleri yönetir (silme)
bcdedit|ransom|Önyükleme ayarlarını değiştirir
certutil|net|Sertifika aracı (dosya indirme/çözme için kötüye kullanılır)
bitsadmin|net|Arka planda dosya indirir
mshta|exec|HTA/JavaScript çalıştırır
rundll32|exec|DLL içindeki fonksiyonu çalıştırır
regsvr32|exec|DLL kaydeder / uzaktan betik çalıştırabilir
msiexec|exec|Yükleyici çalıştırır
cscript|exec|VBS/JS betiği çalıştırır
wscript|exec|VBS/JS betiği çalıştırır
taskkill|av|Program kapatır
tasklist|recon|Çalışan programları listeler
whoami|recon|Kullanıcı bilgisini alır
systeminfo|recon|Sistem bilgisini alır
ipconfig|recon|Ağ bilgisini alır
nltest|recon|Etki alanı bilgisini alır
attrib|file|Dosya özelliklerini değiştirir (gizleme)
icacls|file|Dosya izinlerini değiştirir
takeown|file|Dosya sahipliğini alır
del|file|Dosya siler
erase|file|Dosya siler
rd|file|Klasör siler
rmdir|file|Klasör siler
copy|file|Dosya kopyalar
xcopy|file|Klasör kopyalar
robocopy|file|Klasör kopyalar
move|file|Dosya taşır
ren|file|Yeniden adlandırır
cipher|wiper|Silinmiş verilerin üzerine yazar
format|wiper|Diski biçimlendirir
shutdown|ransom|Bilgisayarı kapatır
timeout||Bekler
ping|recon|Ağ testi (bekleme için de kullanılır)
start|exec|Program başlatır
curl|net|İnternetten veri çeker
tar|file|Arşiv açar / oluşturur
echo||Ekrana / dosyaya yazar
set||Değişken tanımlar
`,
'VBA / VBScript':`
CreateObject|exec|COM nesnesi oluşturur
GetObject|exec|COM nesnesine bağlanır (WMI dahil)
WScript.Shell|exec|Komut çalıştırma nesnesi
Shell.Application|exec|Windows kabuğu nesnesi
Scripting.FileSystemObject|file|Dosya sistemi nesnesi
MSXML2.XMLHTTP|net|HTTP isteği nesnesi
MSXML2.ServerXMLHTTP|net|HTTP isteği nesnesi
WinHttp.WinHttpRequest.5.1|net|HTTP isteği nesnesi
ADODB.Stream|file|İkili dosya yazma nesnesi
Outlook.Application|worm|Outlook’u kontrol eder (e-posta gönderme)
Excel.Application|exec|Excel’i kontrol eder
Shell|exec|Komut çalıştırır
Run|exec|Komut çalıştırır
Exec|exec|Komut çalıştırıp çıktısını okur
ShellExecute|exec|Dosya / komut çalıştırır
RegWrite|persist|Kayıt defterine yazar
RegRead|recon|Kayıt defterinden okur
CreateTextFile|file|Metin dosyası oluşturur
OpenTextFile|file|Metin dosyası açar
CopyFile|file|Dosya kopyalar
DeleteFile|file|Dosya siler
SaveToFile|file|Veriyi dosyaya kaydeder
Environ|recon|Ortam değişkeni okur
ExpandEnvironmentStrings|recon|%APPDATA% gibi yolları açar
Chr|obf|Karakter kodundan harf üretir
ChrW|obf|Karakter kodundan harf üretir
StrReverse|obf|Metni ters çevirir
Execute|exec|Metni kod olarak çalıştırır
ExecuteGlobal|exec|Metni kod olarak çalıştırır
Eval|exec|Metni ifade olarak çalıştırır
AutoOpen|exec|Belge açılınca otomatik çalışır
Document_Open|exec|Belge açılınca otomatik çalışır
Workbook_Open|exec|Çalışma kitabı açılınca otomatik çalışır
Auto_Open|exec|Belge açılınca otomatik çalışır
Sleep||Bekler
MsgBox||Mesaj kutusu gösterir
`,
'PHP':`
exec|exec|Komut çalıştırır
shell_exec|exec|Komut çalıştırır
system|exec|Komut çalıştırır
passthru|exec|Komut çalıştırır
popen|exec|Komut çalıştırır
proc_open|exec|Program başlatır
eval|exec|Metni PHP kodu olarak çalıştırır
assert|exec|Metni kod olarak çalıştırabilir
create_function|exec|Metinden fonksiyon üretir
preg_replace|exec|Düzenli ifade (eski /e ile kod çalıştırabilir)
base64_decode|obf|Base64 çözer
gzinflate|obf|Sıkıştırılmış veriyi açar
gzuncompress|obf|Sıkıştırılmış veriyi açar
str_rot13|obf|rot13 çözer
file_get_contents|net|Dosya veya URL okur
file_put_contents|file|Dosyaya yazar
fopen|file|Dosya açar
fwrite|file|Dosyaya yazar
unlink|file|Dosya siler
move_uploaded_file|file|Yüklenen dosyayı taşır (web shell yükleme)
curl_exec|net|HTTP isteği yapar
fsockopen|net|Soket açar
mail|exfil|E-posta gönderir
`,
'Go':`
os/exec|exec|Komut çalıştırma paketi
net/http|net|HTTP paketi
net.Dial|net|Sunucuya bağlanır
crypto/aes|crypto|AES şifreleme
crypto/cipher|crypto|Şifreleme modları
crypto/rsa|crypto|RSA şifreleme
golang.org/x/sys/windows|inject|Windows API erişimi
syscall.Syscall|inject|Doğrudan sistem çağrısı
github.com/kbinani/screenshot|screen|Ekran görüntüsü
github.com/atotto/clipboard|clip|Pano erişimi
github.com/go-telegram-bot-api|exfil|Telegram botu
github.com/bwmarrin/discordgo|exfil|Discord kütüphanesi
github.com/mattn/go-sqlite3|steal|SQLite veritabanı
encoding/base64|obf|Base64 paketi
compress/gzip|obf|Sıkıştırma paketi
path/filepath.Walk|file|Tüm klasörleri gezer
`,
'Rust':`
reqwest|net|HTTP kütüphanesi
tokio|net|Ağ / eşzamanlılık kütüphanesi
winapi|inject|Windows API erişimi
windows-sys|inject|Windows API erişimi
sysinfo|recon|Sistem bilgisi kütüphanesi
screenshots|screen|Ekran görüntüsü kütüphanesi
clipboard-win|clip|Pano kütüphanesi
arboard|clip|Pano kütüphanesi
rusqlite|steal|SQLite veritabanı
aes-gcm|crypto|AES-GCM şifreleme
base64|obf|Base64 kütüphanesi
walkdir|file|Tüm klasörleri gezer
`};
const DB={};const bad={steal:1,exfil:1,key:1,screen:1,clip:1,inject:1,persist:1,av:1,priv:1,ransom:1,rat:1,rootkit:1,wiper:1,worm:1,anti:1,miner:1};
for(const [lang,txt] of Object.entries(RAW)){const m=new Map();for(const ln of txt.split('\n')){const p=ln.split('|');if(p.length<3)continue;m.set(p[0].toLowerCase(),{name:p[0],cat:p[1],desc:p[2]})}DB[lang]=m}
const count=Object.values(DB).reduce((a,m)=>a+m.size,0);
function get(lang,key){const m=DB[lang];if(!m)return null;const k=key.toLowerCase();return m.get(k)||m.get(k.replace(/([a-z0-9])[aw]$/,'$1'))||m.get(k.replace(/^system\./,''))||null}
return{DB,get,count,bad};
})();
