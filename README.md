# NEXORA — Consent-based, transparent remote assistance

Two programs:

| Program | Who uses it | What it does |
|---|---|---|
| **NexoraHost.exe** | The person **receiving** help (managed side) | Shows a pairing code, asks for on-screen approval of every request, shows a fixed transparent panel and a PANIC button |
| **NexoraAdmin.exe** | The person **giving** help (admin) | Connects, watches the screen, requests any of 503 distinct permissions, runs tools |

## Building (Windows)

The `assets\` folder must sit next to Host/Admin (the build scripts copy it).

- **Visual Studio:** open "x64 Native Tools Command Prompt" → `build_msvc.bat`
- **MinGW-w64** (MSYS2 UCRT64 or winlibs, *POSIX thread* model): `build_mingw.bat`
- **CMake:** `cmake -S . -B build && cmake --build build`

Output: `build\NexoraHost.exe`, `build\NexoraAdmin.exe`.

> ⚠ This code was written in an environment without a Windows compiler. The portable parts (consent system, panic, God Mode rules, protocol) are tested and pass; the Win32 UI/network parts have **not been compiled or run yet**. The first build may show small errors — send me the messages and I will fix them.

## Usage

1. Person receiving help: start `NexoraHost.exe` → tell the **12-digit code** on screen to the helper.
2. Helper: start `NexoraAdmin.exe` → address (IP) + code → **Connect**.
3. A **consent window** appears on the receiver's screen with three large cards: **screen viewing, full mouse control, full keyboard control** (all on by default). Turn off any card you do not want → **Allow**. After approval the admin side starts the screen view and control automatically.
4. A transparent panel (position adjustable) appears: *"Eren connected to you"*, number of active permissions, risk percentage, **PANIC** button.
5. If the admin asks for more permissions (Permissions tab), a new consent window appears every time. Critical permissions (≥80% risk) are **unchecked** by default.

If you are not on the same network, use a VPN (WireGuard/Tailscale); never expose port 47731 directly to the internet.

## Permissions (503 distinct permissions)

Full list: `docs/PERMISSIONS.md`. 32 categories: screen, keyboard/mouse, clipboard, files, processes, services, system info, performance, power, registry, network, audio/camera, windows, users, software, updates/backup, scheduled tasks, event logs, diagnostics, appearance, accessibility, language/region, communication, security (view only), devices, printers, disk, browser, virtualization/developer, launch apps, session, terminal.

**Basic package (asked on connect):** only three permissions — *Watch screen live*, *Full mouse control*, *Full keyboard control*. There are **no** separate permissions for keys like F1/F2/Enter; the keyboard is one permission.

**Every permission is different.** File and registry actions are two-part: an *action* (read, write, delete…) plus a *location/hive* (Documents, HKCU…). Both must be approved before anything runs, so "read Documents" and "delete on drive C:" are decided separately.

Each permission has a **risk percentage** and a plain-language description, shown in the consent window and on the panel.

**Status:** all 503 permissions have working action code ("Ready"). Everything stays consent-gated, and some are deliberately *bounded variants* (e.g. size-limited captures/recordings, no raw credential access, protected registry keys and critical processes refused). Destructive actions (delete, format, reset, uninstall, power-off…) additionally show a **local Yes/No box on the managed PC**, and file/registry actions need the matching location/hive permission. The Windows code has not been compiled by the author yet — please report compiler errors.

## Connecting across the network

The managed side listens on TCP port 47731. If the admin cannot connect, press **"Güvenlik duvarına izin ver (bir kez)"** on the managed side's *Status* tab. It asks for Windows administrator approval (UAC) and adds **one** firewall rule: this program, this port, **local network only**. It never turns the firewall off; "İzni kaldır" removes the rule again. Over the internet, use a VPN (Tailscale/WireGuard).

## Interface

Animated buttons (glow on hover, press-in on click), sliding toggle switches, a gliding tab underline, a header with a travelling light sweep, pulsing logo rings, a transparent panel that slides in smoothly with a live status dot, and category icons in the permission lists. The palette is multi-colored: every tab, card and risk level has its own color.

## God Mode

- Never runs unless **enabled in the managed side's settings** (default OFF).
- When requested, a large red window appears; you must type **KABUL** to confirm and choose a duration (10 min – 2 hours).
- While active, all permissions are granted (plus "run any command").
- **Ending it:** physically press **1 → 2 → 3** on the keyboard, or press **PANIC**, or let the time run out. Keys sent remotely do not count as 1-2-3 (the hook only listens to the physical keyboard, is installed only during God Mode, and no key is recorded).
- **Emergency shortcut:** Ctrl+Alt+Shift+F12 = PANIC (always).

## Deliberately NOT included

Stealth mode, invisible operation, silent install, auto-start with Windows, self-hiding, disabling antivirus/UAC, keylogging, reading passwords/browser data, locking the local user's input. These turn a remote-help tool into spyware; details in `docs/GUVENLIK.md`.

## Files

```
src/common   protocol, consent manager, permission catalog, encrypted channel, UI toolkit
src/host     managed side (panel, consent windows, screen/input/file/command actions)
src/admin    admin console
assets       logo, icon, textures, category icons (generated by tools/gen_assets.py)
tools        gen_permissions.py (catalog), gen_assets.py (images)
tests        consent system + protocol tests (run on Linux/Mac/Windows)
```

To change the catalog: edit `tools/gen_permissions.py` → run `python tools/gen_permissions.py`.

## Credits

NEXORA is made entirely by **Eren Taha Akkuş**.
