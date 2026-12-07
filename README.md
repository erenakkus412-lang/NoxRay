<div align="center">

<img src="assets/icon.png" width="128" alt="NoxRay logo">

# NoxRay

### Static Threat Analysis — see what a file does *without ever running it*

![Version](https://img.shields.io/badge/version-1.0.0-ff4f1f?style=for-the-badge)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Web-0e1013?style=for-the-badge)
![Electron](https://img.shields.io/badge/desktop-Electron-47848F?style=for-the-badge&logo=electron&logoColor=white)
![Offline](https://img.shields.io/badge/network-100%25%20offline-2e7d32?style=for-the-badge)
![Dependencies](https://img.shields.io/badge/analysis%20libraries-0-blueviolet?style=for-the-badge)
![MITRE](https://img.shields.io/badge/MITRE%20ATT%26CK-111%20techniques-c62828?style=for-the-badge)

**Drop a file → get a full X-ray: what it does, which code does it, what it steals, how it hides, and how dangerous it really is.**

*Made by **Eren Taha Akkuş (Hevxi)** · **ETA***

[Features](#-features) · [How it works](#-how-it-works) · [Install](#-installation) · [Usage](#-usage) · [Architecture](#-project-structure) · [Credits](#-credits)

</div>

---

## 📖 Table of Contents

- [What is NoxRay?](#-what-is-röntgen)
- [Features](#-features)
- [Supported File Types](#-supported-file-types)
- [How It Works](#-how-it-works)
- [The Context Engine](#-the-context-engine)
- [Risk Scoring](#-risk-scoring)
- [Malware Family Detection](#-malware-family-detection)
- [Safety Model](#-safety-model)
- [Installation](#-installation)
- [Usage](#-usage)
- [Building the EXE](#-building-the-exe)
- [Project Structure](#-project-structure)
- [Extending NoxRay](#-extending-röntgen)
- [Limitations](#-limitations)
- [Roadmap](#-roadmap)
- [FAQ](#-faq)
- [Credits](#-credits)
- [License & Disclaimer](#-license--disclaimer)

---

## 🔍 What is NoxRay?

**NoxRay** (*Nox* = night, *Ray* = X-ray: it sees in the dark) is a static malware analysis tool. You give it any file — an `.exe`, an `.apk`, a PowerShell script, a Word macro, a Linux package — and it reads the file **byte by byte without executing a single instruction**. Then it tells you, in plain language:

- 🎯 **What the file is trying to do** (steal passwords? encrypt files? open a backdoor? or nothing at all?)
- 🧬 **Which exact code does it** — the line number in a script, or the address in machine code
- 🔑 **What it steals**, and **where it sends it** (Telegram bot, Discord webhook, FTP, e-mail…)
- 🕵️ **How it hides** — obfuscation, packing, anti-debugging, sandbox checks, syscall tricks
- 🧠 **Whether a "dangerous" API is actually used dangerously** — thanks to the [Context Engine](#-the-context-engine)
- 💀 **Which code never runs** (dead code), so harmless leftovers don't inflate the risk

The interface is available in **Turkish and English** and is designed to be understood by anyone, not just reverse engineers.

---

## ✨ Features

| | Feature | Description |
|---|---|---|
| 🖥️ | **x86 / x64 disassembler** | Custom-built decoder, call-site mapping, function boundaries, string cross-references |
| 🧩 | **Multi-format parsing** | PE, ELF, .NET, DEX, ZIP, AR/TAR, xz/LZMA2, gzip, NSIS, PyInstaller, VBA, PDF, LNK, asar |
| 🔓 | **Deobfuscation** | Base64 / hex / gzip / zlib layers, XOR brute force, PowerShell tricks, `[char]` arrays, JS obfuscator arrays, batch variable tricks, stack strings |
| 🧠 | **Context Engine** | Reads the *arguments* of 48 critical APIs and decides *normal / unclear / suspicious / dangerous* |
| 💀 | **Dead-code detection** | Finds functions that are never called and blocks that can never run (`if($false)`, code after `exit`, unused C/C++ functions) |
| 🏷️ | **139 detection rules** | Each with a plain-language explanation and a MITRE ATT&CK mapping |
| 📚 | **Function dictionary** | 1,122 functions across Windows API, .NET, Python, PowerShell, JavaScript, Android, Linux, VBA, PHP, Go, Rust |
| 🧬 | **15 malware family profiles** | Stealer, ransomware, RAT, keylogger, miner, clipper, worm, rootkit, wiper, banker, and more |
| 📦 | **Installer awareness** | Recognises NSIS, Inno Setup, InstallShield, WiX, Squirrel, 7-Zip and WinRAR SFX, so installer engines don't cause false alarms |
| 🛡️ | **False-positive tuned** | Tested against ~3,600 legitimate files (Python stdlib, Node.js packages, C headers, Go sources, Linux binaries) |
| 🧾 | **Report export** | One-click plain-text report you can copy and share |
| 🌐 | **Turkish & English** | One click on the **EN / TR** button switches the whole interface and every finding. The file's own content is never translated |
| 🔌 | **Fully offline** | Nothing is uploaded. The desktop build blocks all network access |

---

## 📂 Supported File Types

| Category | Formats | What NoxRay extracts |
|---|---|---|
| 🪟 **Windows programs** | `.exe` `.dll` `.sys` `.scr` | Imports, delay imports, exports, resources, version info, TLS callbacks, overlay, imphash, packer detection, entropy, disassembly at every API call |
| 🟣 **.NET** | C#, VB.NET assemblies | Metadata tables, IL disassembly of every method, external calls, P/Invoke |
| 🤖 **Android** | `.apk` `.dex` | Manifest permissions (binary XML), DEX strings and methods, framework calls, embedded files |
| 🐧 **Linux** | ELF, `.deb`, `.sh` | Dynamic symbols, PLT calls, `postinst` / `preinst` scripts, xz/gzip payloads |
| 📜 **Scripts** | `.ps1` `.bat` `.cmd` `.vbs` `.js` `.py` `.sh` `.php` `.hta` | Full deobfuscation, flow analysis, per-line findings |
| 🧑‍💻 **Source code** | `.c` `.cpp` `.h` `.cs` | Function graph, dead code, API argument analysis |
| 📄 **Documents** | `.docm` `.xlsm` `.doc` `.pdf` `.lnk` | VBA macros (MS-OVBA decompression), PDF JavaScript and streams, shortcut targets |
| 🗜️ **Archives** | `.zip` `.jar` `.tar` `.gz` `.xz` `.asar` | Recursive extraction; every inner file is analysed |
| 🐍 **Packed Python** | PyInstaller EXEs | CArchive extraction, marshal string recovery |
| 📦 **Installers** | NSIS, Inno, InstallShield, WiX, Squirrel, SFX | Engine recognition, risk adjustment, guidance for unpacking |

---

## ⚙️ How It Works

```mermaid
flowchart LR
    A[📁 File dropped] --> B{Identify type<br/>magic bytes}
    B --> C[Parse format<br/>PE / ELF / DEX / ZIP…]
    C --> D[Extract strings<br/>& embedded files]
    D --> E[Deobfuscate<br/>layers]
    E --> F[Disassemble &<br/>map API calls]
    F --> G[Flow analysis<br/>dead code]
    G --> H[Rule scan<br/>139 rules]
    H --> I[🧠 Context Engine<br/>check arguments]
    I --> J[Score risk<br/>& families]
    J --> K[📊 Report]
```

1. **Identify** — The file type comes from its magic bytes, not its extension. A `.jpg` that is really an EXE is treated as an EXE.
2. **Parse** — The matching parser reads the structure: headers, sections, imports, metadata and embedded payloads.
3. **Unpack** — Archives, installers and packages are opened recursively. Every inner file goes through the same pipeline.
4. **Deobfuscate** — Encoded and hidden code is decoded layer by layer until readable text appears.
5. **Disassemble** — For native programs, every call to an imported function is located in the machine code.
6. **Flow analysis** — NoxRay works out which functions are reachable. Code that can never run is marked *dead* and barely counts toward the score.
7. **Rule scan** — 139 rules look for concrete behaviours, each tied to evidence (line or address).
8. **Context check** — Critical APIs are re-evaluated by looking at *how* they are called.
9. **Score** — Findings are weighted, combined into a 0–100 risk score, and matched to malware families.

---

## 🧠 The Context Engine

> *"Using a dangerous API doesn't make a program dangerous. Using it in a dangerous way does."*

Most simple scanners raise an alarm the moment they see a name like `GetAsyncKeyState` or `AdjustTokenPrivileges`. But a game uses `GetAsyncKeyState` to check the jump key, and every installer uses `AdjustTokenPrivileges` to reboot the PC.

NoxRay's Context Engine (`src/context.js`) **reads the arguments** of each critical call — from source code, or straight from x86/x64 machine code by tracing `push` instructions and the `rcx`/`rdx`/`r8`/`r9` registers — and judges the real intent.

| API | ✅ Normal use | ⚠️ Suspicious / 🔴 Dangerous use |
|---|---|---|
| `GetAsyncKeyState` | Checks one key (`VK_SPACE`, `VK_F5`): game controls, hotkeys | Loops over every key code 0–255: **keylogger** |
| `AdjustTokenPrivileges` | `SeShutdownPrivilege`: the installer's reboot step | `SeDebugPrivilege`, `SeLoadDriverPrivilege` |
| `RegSetValueEx` | `HKCU\Software\ETA\Dregborn`: saving settings | `...\CurrentVersion\Run`: **auto-start persistence** |
| `BitBlt` | Memory DC → window: normal drawing / double buffering | `GetDC(NULL)` as source: **full-screen capture** |
| `VirtualAlloc(Ex)` | `PAGE_READWRITE` in its own process | `PAGE_EXECUTE_READWRITE` in another process: **injection** |
| `SetWindowsHookEx` | `WH_CBT` for its own thread | `WH_KEYBOARD_LL` global hook: **keystroke capture** |
| `OpenProcess` | `PROCESS_QUERY_LIMITED_INFORMATION` | `PROCESS_ALL_ACCESS` on another process |
| `CreateProcess` | Launching a known program | `CREATE_SUSPENDED`, encoded PowerShell, `%TEMP%` binaries |
| `ShellExecute` | Opening `https://…` in the browser | `runas` verb (UAC elevation) |
| `SetFileAttributes` | `FILE_ATTRIBUTE_NORMAL` | `HIDDEN \| SYSTEM`: **hiding files** |
| `ShowWindow` | Hiding a UI panel | Hiding its own console window |
| `Get/SetClipboardData` | Copy / paste | Combined with crypto-wallet regexes: **clipper** |

**48 APIs** are covered in total. Each verdict changes the finding's weight (normal ×0.15, dangerous ×1.6) and is explained in the report, for example:

```text
RegSetValueEx  [NORMAL USE]
  Context checked, normal use: Value "Volume" · Settings key: HKCU\Software\ETA\Dregborn
```

If an argument can't be resolved (for example it comes from user input at runtime), NoxRay keeps the original weight and says so openly.

---

## 📊 Risk Scoring

Every finding has a **weight** based on how strongly it indicates malicious intent. The final score is:

```text
risk = 100 × (1 − e^(−Σ effective_weight / 75))
```

The effective weight is the base weight multiplied by these factors:

| Factor | Multiplier | Why |
|---|---|---|
| 💀 Dead code (certain) | × 0.05 | The code can never run |
| 💀 Uncalled function | × 0.35 | Probably never runs |
| 📥 Import only (no call site found) | × 0.6 | A capability, not proven usage |
| 📦 Installer engine API | × 0.15 | Every NSIS/Inno installer contains the same code |
| 🧠 Context: normal | × 0.15 | The arguments prove harmless use |
| 🧠 Context: dangerous | × 1.6 | The arguments prove harmful use |

| Score | Verdict |
|---|---|
| 0 – 19 | 🟢 **Clean**: no clear malicious behaviour |
| 20 – 44 | 🟡 **Suspicious**: some red flags, no clear family |
| 45 – 69 | 🟠 **High**: likely malicious |
| 70 – 100 | 🔴 **Critical**: clear malicious behaviour |

---

## 🧬 Malware Family Detection

NoxRay builds a profile for each family. A family is only reported if there is **real evidence in its own category**, so a lone keyword can't trigger it.

| Family | Key evidence |
|---|---|
| 🔑 **Stealer** | Browser DBs (`Login Data`, `Cookies`), DPAPI / App-Bound key theft, wallets, Telegram `tdata`, Discord tokens + an exfiltration channel |
| 🔒 **Ransomware** | Mass file enumeration + encryption + ransom note / shadow-copy deletion / extension renaming |
| 🕹️ **RAT / Backdoor** | C2 connection + command dispatch loop (`shell`, `upload`, `screenshot`…) + execution |
| ⌨️ **Keylogger** | Low-level keyboard hooks, full key-range polling loops |
| 👁️ **Spyware** | Screen / webcam / microphone capture + sending out or persistence |
| ⛏️ **Miner** | Mining pools, `stratum+tcp`, algorithm names, miner arguments |
| 📋 **Clipper** | Clipboard access + crypto-address regexes |
| 💉 **Injector / Loader** | A complete injection chain (alloc + write + remote thread) or hollowing |
| 📥 **Downloader / Dropper** | Download + execute, embedded PE payloads |
| 🐛 **Worm** | USB / network-share spreading, autorun |
| 🌊 **DDoS bot** | Flood routines, raw packet crafting |
| 👻 **Rootkit** | `ld.so.preload`, kernel module hiding, syscall table hooks |
| 💣 **Wiper** | MBR / raw disk writes, secure-delete tools |
| 🏦 **Banker** | Web injects, form grabbing |
| 📢 **Adware** | Click fraud, popunders |

NoxRay also recognises **advanced techniques**: Chrome App-Bound Encryption bypasses (debugger + hardware breakpoint key theft, IElevator COM, remote-debugging cookie dump), direct and indirect syscalls (SysWhispers, Hell's Gate, NullGate), API hashing, reflective DLL loading, and known offensive tools (ChromElevator, HackBrowserData, LaZagne…).

---

## 🛡️ Safety Model

| Guarantee | How |
|---|---|
| 🚫 **Never executes the file** | The file is only read as bytes (`Uint8Array`). There is no code path that runs it |
| 🔌 **No network** | The desktop app cancels every `http`, `https`, `ws` and `wss` request at the session level |
| 🔒 **Sandboxed renderer** | `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` |
| 🧭 **No navigation** | Dropping a file on the window can't open it; navigation and pop-ups are blocked |
| 🏠 **Stays on your machine** | Analysis happens entirely in memory, locally |

---

## 💾 Installation

**Requirements:** [Node.js](https://nodejs.org) 18 or newer.

```bash
# 1. Unzip the project and open a terminal in the folder
cd Rontgen   # project folder

# 2. Install Electron (first time only)
npm install

# 3. Launch the desktop app
npm start
```

> 💡 **Web version:** `build/index.html` is a single self-contained file. Double-click it to run NoxRay in any modern browser. No installation needed.

---

## 🚀 Usage

### 🖱️ Desktop / Web
1. Open NoxRay.
2. **Drag and drop** a file, or click **Dosya seç** (*Choose file*).
3. Browse the results from the left menu:

| Menu | Shows |
|---|---|
| **Genel bakış** | Risk score, verdict, summary |
| **İşlemler** | Every finding with evidence and context verdict |
| **Çalışma akışı** | Live vs. dead code |
| **Tür analizi** | Malware family profiles |
| **Çalınan veriler** | What is stolen and where it goes |
| **Şifre çözme** | Deobfuscated layers |
| **Kod gezgini** | Disassembly / IL / Dalvik at each call site |
| **Fonksiyonlar** | Every function used, explained |
| **MITRE ATT&CK** | Technique matrix |
| **Ağ ve IOC** | URLs, domains, IPs, paths, wallets |
| **Rapor** | Copyable text report |
| **Hakkında / Credits** | Credits and version info |

### ⌨️ Command line
```bash
npm run analiz -- suspicious.exe another.ps1
```
```text
== suspicious.exe
Risk: 79/100   Family: Keylogger
 - GetAsyncKeyState  [dangerous]
     Context checked, DANGEROUS use: Scans every key in a loop (0…255): keylogger technique
 ...
```

---

## 🏗️ Building the EXE

### ⚡ One-click (Windows)

| File | What it does |
|---|---|
| **`DERLE.bat`** | Checks Node.js (installs it with `winget` if missing), installs Electron **only if it isn't installed yet**, merges `src/`, then builds both EXEs and opens the `dist` folder |
| **`BASLAT.bat`** | Installs Electron if needed and launches NoxRay as a desktop app |

Just double-click **`DERLE.bat`**. If Electron is already installed, it skips straight to building.

### 🛠️ Manual

```bash
npm run dist
```

| Output | Description |
|---|---|
| `dist/NoxRay-Portable.exe` | Single portable executable, no installation |
| `dist/NoxRay-Setup.exe` | Classic installer with a choice of install folder |

---

## 🗂️ Project Structure

```text
Rontgen/
├── 📁 src/                  ← all source code (split by responsibility)
│   ├── util.js              hashing, string extraction, decompression helpers
│   ├── x86.js               x86 / x64 instruction decoder
│   ├── formats.js           PE, ELF, ZIP, DEX, AR/TAR, xz, PDF, LNK, OLE parsers
│   ├── dotnet.js            .NET metadata + IL disassembler
│   ├── rules.js             139 detection rules, API weights, MITRE mappings
│   ├── deob.js              deobfuscation engine
│   ├── flow.js              dead-code / reachability analysis
│   ├── profile.js           15 malware family profiles
│   ├── catalog.js           1,122-entry function dictionary
│   ├── funcs.js             collects every function a file uses
│   ├── context.js           🧠 Context Engine (argument analysis)
│   ├── analyze.js           main pipeline + risk scoring
│   ├── i18n.js              language engine (Turkish / English)
│   ├── ui.js                interface logic
│   └── page.html            layout and styles
├── 📁 assets/
│   ├── icon.ico             app / EXE icon
│   ├── icon.png             window icon
│   └── logo.svg             logo source
├── 📁 electron/
│   └── main.js              desktop shell (offline, sandboxed)
├── 📁 i18n/
│   ├── en.json              English dictionary (generated)
│   └── en2.json             English dictionary (hand-tuned additions)
├── 📁 tools/
│   ├── build.js             merges src/ → build/index.html
│   └── cli.js               command-line analyser
├── 📁 build/
│   └── index.html           ready-to-use single-file app
├── 📁 ornekler/             harmless sample files for testing
├── package.json
└── README.md
```

**Build order matters:** `tools/build.js` concatenates the core modules in dependency order (`util → x86 → formats → dotnet → rules → deob → flow → profile → catalog → funcs → context → analyze`) into one scope, then injects the core and the UI into `page.html`.

After editing any file in `src/`:
```bash
npm run build
```

---

## 🧩 Extending NoxRay

### Add a detection rule (`src/rules.js`)
```js
R('steal', 12, 'Rule title shown to the user',
  /regex that matches the behaviour/i,
  'T1555.003',                       // MITRE technique (optional)
  'Plain-language explanation of what the code does.',
  'Name of the stolen data');        // optional
```
Categories include `steal`, `exfil`, `inject`, `ransom`, `rat`, `key`, `persist`, `anti`, `obf`, `net`, `exec` and more.

### Add a context check (`src/context.js`)
```js
MyApi: (args, env) => {
  const flags = num(args[2]);                    // resolved argument value
  if (flags === 0) return L(0, 'Harmless because…');
  if (flags & 0x40) return L(3, 'Dangerous because…');
  return null;                                   // undecided → keep the original weight
},
```
Levels: `0` normal · `1` unclear · `2` suspicious · `3` dangerous.

### Add a dictionary entry (`src/catalog.js`)
```text
FunctionName|category|What it does, in one short sentence
```

---

## ⚠️ Limitations

- **Static only.** Behaviour that is decided at runtime (downloaded payloads, values typed by the user, server commands) can't be seen.
- **Heavily packed or encrypted binaries** (VMProtect, Themida, custom crypters) hide their real code. NoxRay flags the packing but can't see past it.
- **NSIS / 7-Zip internals** are recognised but not yet unpacked. Extract them with 7-Zip and analyse the inner files (for example `resources/app.asar`).
- **Pattern-based judgement** is very good but not perfect. Treat the result as strong evidence, not as a final verdict.

---

## 🗺️ Roadmap

- [ ] 🧪 **Sandbox plugin**: VirtualBox-based dynamic analysis (Sysmon, PowerShell logs, dropped files, network capture) feeding results back into NoxRay
- [ ] 📦 Built-in NSIS and 7-Zip extraction
- [ ] 🔁 Deeper data-flow tracking across functions in machine code
- [ ] 🧾 PDF / HTML report export
- [x] 🌐 English interface option

---

## ❓ FAQ

<details>
<summary><b>Is it safe to analyse real malware with NoxRay?</b></summary>

Yes. NoxRay never executes the file; it only reads its bytes. For extra safety, analyse real malware inside a virtual machine anyway.
</details>

<details>
<summary><b>Why does my own program get a low but non-zero score?</b></summary>

Every program uses system functions. A score below 20 means nothing clearly malicious was found. Open **İşlemler** to see each finding together with its context verdict.
</details>

<details>
<summary><b>Does it need internet?</b></summary>

No. Everything runs locally, and the desktop version actively blocks all network access.
</details>

<details>
<summary><b>Can it replace an antivirus?</b></summary>

No. NoxRay is an analysis tool: it explains *what a file does*. Use it alongside antivirus software, not instead of it.
</details>

---

## 🙏 Credits

<div align="center">

| Role | Name |
|---|---|
| 🏢 **Studio / Publisher** | **ETA** |
| 👨‍💻 **Developer** | **Eren Taha Akkuş** ([Hevxi](https://hevxi.itch.io)) |
| ⌨️ **Programming** | Eren Taha Akkuş |
| 💡 **Concept & Design** | Eren Taha Akkuş |
| 🧪 **Testing & Accuracy Review** | Eren Taha Akkuş |

</div>

**References and thanks**

- **MITRE ATT&CK®** technique IDs and names. ATT&CK is a registered trademark of The MITRE Corporation.
- File-format specifications: Microsoft PE/COFF, ECMA-335 (.NET CLI), ELF, Android DEX & binary XML, ZIP, AR/TAR, xz/LZMA2, NSIS, MS-OVBA, PDF, MS-SHLLINK.
- Windows API names and constants: Microsoft Learn documentation.
- Desktop runtime: [Electron](https://www.electronjs.org).

> No third-party analysis libraries are used. The disassembler, file parsers, LZMA decoder, deobfuscators and rule engine were all written from scratch for this project.

---

## 📜 License & Disclaimer

**© 2026 ETA · Eren Taha Akkuş. All rights reserved.**

NoxRay is intended for **defensive security, education and research**. Results are produced by static analysis and may contain false positives or false negatives. Always confirm critical decisions with additional tools. The author is not responsible for any misuse or for decisions made solely on NoxRay's output.

<div align="center">

---

**Made by ETA**

</div>
