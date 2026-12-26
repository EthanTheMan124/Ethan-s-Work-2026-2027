# Christmas 2026: OMEN main laptop + Victus becomes macro-pc

Date: 2026-12-25. IPs, keys, and passwords scrubbed to placeholders.

## New main laptop: HyperX OMEN Gaming Laptop 15-ga0xxx
- Intel Core Ultra 9 275HX (24 cores), NVIDIA GeForce RTX 5070 Laptop GPU 8 GB
- 32 GB DDR5, Samsung 1 TB NVMe, 2560x1600 180 Hz panel (VRR supported)
- Windows 11 Home, Tailscale node `the-omen` at `<TAILSCALE_IP>`
- OpenSSH Server installed for remote admin (key auth, administrators_authorized_keys).
  Lesson: Add-WindowsCapability leaves the capability InstallPending; reboot before
  Start-Service sshd exists. Multi-line paste into PowerShell can reverse line order,
  so use single-line semicolon-chained commands.
- 180 Hz enabled in Advanced display; OMEN Gaming Hub discrete GPU (MUX) mode on,
  display driven directly by the RTX 5070. Hybrid mode is the battery option.
- Classic Windows 10 right-click menu via the CLSID InprocServer32 registry key.
- Debloat safe sweep: 24 Appx packages removed and deprovisioned (HP promo apps,
  Clipchamp, Bing apps, Solitaire, new Outlook, Teams consumer, Phone Link, etc.).
  Kept OMEN Command Center, HP hotkey utility, DTS audio, Intel/NVIDIA panels, Xbox.
- Edge kept but neutered by policy: Startup Boost off, background mode off,
  first-run/recommendations/shopping/sidebar off. Firefox is the intended default.
- No OneDrive sync on this machine by design; files pull from the external backup
  drive as needed.

## Victus repurposed as macro-pc
- Proxmox VE 9.3 was tried first and removed the same day: a hypervisor host wants
  constant wired Ethernet, and this laptop sits behind a Wi-Fi extender. A dedicated
  Windows box is simpler and more reliable for Revolution Macro.
- Fresh Windows 11 Pro, hostname `MACRO-PC`, Tailscale node `macro-pc` at `<TAILSCALE_IP>`.
- Revolution Macro + settings + logs restored in Downloads; start-revolution.ps1
  recreated (launch exe, wait, send F1).
- Xbox/Game Bar: Xbox app/Game Bar packages were already absent on the fresh install;
  GameDVR/AppCapture disabled by registry + policy, Xbox services
  (XblGameSave, XboxNetApiSvc, XboxGipSvc) disabled. XboxGameCallableUI is a
  non-removable system component and is inert.
- Remote Desktop enabled (Windows 11 Pro): fDenyTSConnections=0, firewall rules on,
  TermService automatic, NLA required, verified reachable on 3389 over Tailscale.
- OpenSSH Server key auth for Muse and for the whitelaptop dash-control service.

## Home server (whitelaptop) talking to macro-pc again
- dash-control service repointed from the old Victus Tailscale address to macro-pc;
  its SSH key added to macro-pc administrators_authorized_keys.
- Verified: dash status poll sees macro-pc (macro stopped at check time) and the
  macro restart dry-run validates reachable without launching.
- After whitelaptop reboot, Minecraft Paper (25565) and Fabric (25566) were
  restarted through the dash API and verified listening, 0 players.
- Note: the dash still calls the target VICTUS in code; the address is what matters.
