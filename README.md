# Ethan-s-Work-2026-2027

Work I've done with the help of muse during my 2026-2027 school year.

Stuff Ethan and Muse built and run. Configs, site code, scripts, and notes.
Secrets scrubbed: passwords, private IPs, and keys replaced with placeholders.

## Machines

### Main laptop — HyperX OMEN Gaming Laptop 15-ga0xxx (`the-omen`)
- CPU: Intel Core Ultra 9 275HX (24 cores)
- GPU: NVIDIA GeForce RTX 5070 Laptop GPU, 8 GB VRAM; discrete-GPU (MUX) mode on
- RAM: 32 GB DDR5
- Storage: Samsung 1 TB NVMe SSD
- Display: 2560x1600, 180 Hz (16:10, VRR supported)
- OS: Windows 11 Home; debloated, Edge neutered by policy, classic Win10
  right-click menu, no OneDrive sync by design
- Remote: SSH + Tailscale

### Macro PC — HP Victus 15-fb2082wm (`macro-pc`)
- CPU: AMD Ryzen 5 8645HS
- GPU: NVIDIA GeForce RTX 4050 Laptop GPU
- RAM: 32 GB
- Storage: 512 GB NVMe SSD
- OS: Windows 11 Pro (fresh install; brief Proxmox VE experiment removed —
  hypervisor wanted constant wired Ethernet)
- Role: dedicated Bee Swarm Simulator Revolution Macro box, lid-closed
  farming (sleep/lid/lock disabled on AC), Xbox/Game Bar removed/disabled
- Remote: SSH + RDP + Chrome Remote Desktop over Tailscale

### Home server — HP 15-ba008cy (`whitelaptop`)
- CPU: AMD A12-9700P (Bristol Ridge)
- GPU: AMD Radeon R7 (integrated)
- RAM: 12 GB
- Display: 1366x768 (non-touch)
- Wi-Fi: Intel Wireless 3165
- OS: Ubuntu (website via nginx, Minecraft Paper + Fabric, Muse Dash);
  Windows Vista 64-bit SP2 on a separate drive, booted via Legacy/CSM for fun
  (servers offline while Vista runs; GPU/Aero works, Intel 3165 has no Vista
  Wi-Fi fix)
- Remote: SSH + Tailscale

### School desktop — Dell OptiPlex 5040 (`desktop-kc93b0l`)
- CPU: Intel Core i7-6700 (4 cores / 8 threads @ 3.40 GHz)
- GPU: NVIDIA GeForce GT 1030, 2 GB VRAM; Intel HD Graphics 530 (integrated)
- RAM: 32 GB
- Storage: KingFast 512 GB SSD
- OS: Windows 11 Pro (clean install Dec 2026)
- Remote: SSH + Tailscale, paired Muse Windows app

### Class NAS — Dell XPS 8700 (2013) (`classnas`)
- CPU: Intel Core i7-4770
- GPU: AMD Radeon HD 7570
- RAM: 32 GB
- Storage: 2 TB boot drive (100 GB Arch root + ~1.7 TB `storage2` ext4
  share), 3x 2 TB drives in 5.5 TB RAID 0 (`/mnt/storage`, no redundancy)
- OS: Arch Linux; Samba private per-user folders, lighttpd signup/password/
  usage site, game-server + school-PC backups
- Remote: SSH + Tailscale; shares also on class LAN

### Class game-server PC (`sadmingameserver`)
- CPU: Intel Core i7-3770
- GPU: NVIDIA GeForce GT 1030 4 GB (replaced a GTX 560)
- RAM: 32 GB
- Storage: 500 GB HDD
- OS: Arch Linux
- Role: LAN-only class game servers, all auto-starting — Luanti (VoxeLibre),
  Garry's Mod Sandbox, Paper Minecraft, Halo CE; monitor dashboard kiosk
- Remote: SSH + Tailscale

### Class retro iMac — iMac14,2 (`retropie`)
- CPU: Intel Core i5-4570
- GPU: NVIDIA GeForce GT 755M (nouveau/NVK Vulkan)
- RAM: 32 GB
- Wi-Fi: Broadcom BCM4360 (broadcom-wl-dkms)
- OS: Arch Linux; ES-DE + RetroArch + Dolphin, Logitech F710 as Player 1,
  DragonRise arcade sticks as Player 2
- Remote: SSH + Tailscale

### MacBook Pro (Early 2015, MacBookPro12,1)
- CPU: Intel Core i5-5257U
- RAM: 8 GB
- Wi-Fi: Broadcom BCM43602 (brcmfmac on Linux; `wl` blacklisted)
- OS: dual-boot Windows 7 SP1 (`ethan-pc`, legacy Tailscale client) +
  Arch Linux (`archbookpro`, 64 GB partition, KDE Plasma 6 + SDDM);
  macOS formatted away
- Remote: SSH + Tailscale on both sides
- Also booted Mac OS X 10.0.3 Cheetah natively via TenLives (see below);
  Wi-Fi wouldn't connect and it ran hot

### MacBook Air 11-inch (Early 2015)
- CPU: Intel Core i5 @ 1.6 GHz
- RAM: 4 GB
- OS: Mac OS X 10.0.3 Cheetah, booted natively via
  [TenLives](https://github.com/Jab-Bonstein/TenLives) (AI-assisted tool
  translating the PowerPC original to Intel, released ~Dec 27 2026);
  Wi-Fi works — browsed the EthanTheMan YouTube channel in IE5 via WebBridge

### 2013 iMac — 21.5" iMac14,3 (`desktop-1ajo32q`)
- CPU: Intel Core i7-4770S
- GPU: NVIDIA GeForce GT 750M
- RAM: 16 GB DDR3
- Storage: Samsung SSD 850 EVO 1 TB
- OS: dual-boot macOS Mojave 10.14.6 (~314 GB) + Windows 10 Pro 22H2
  Boot Camp (~303 GB) + ~314 GB NTFS data partition
- Remote: Windows side SSH + Tailscale; Mac side LAN-only Remote Login
  (no Tailscale there by choice)

### Fire TV Stick (AFTSSS)
- RAM: 1 GB
- OS: Fire OS 7.7.1.3 (Android 9)
- Tailscale sideloaded and set as always-on VPN; safe debloat
  (20 Amazon packages disabled, reversible); ADB remote control
  (physical remote lost)

### Wii U
- Storage: 32 GB Toshiba MLC internal + 128 GB SD card
- Homebrew: Aroma (main) + Tiramisu, Pretendo on a separate PNID
  (NNID untouched), Nintendont for GameCube, USB Loader GX SD-only,
  modded vWii (Priiloader + d2x cIOS)

### PlayStation 4 (fat)
- Firmware: 12.52 (do not update)
- Homebrew: GoldHEN via the PlayStation Vue app entry point
  (never delete/update that app); ~166 GB of games/homebrew installed

## Year rollover — 2027
- YouTube folders reorganized Dec 31 2026, both on the OMEN (Desktop) and
  the 5 TB easystore archive drive: `2026 Archive\` + `2027\`
  (Raw / Projects / Exports / Thumbnails / Assets), byte-verified with a
  move log kept. The easystore mirror also got a SHA-256 hash-verified
  dedupe that freed ~12.2 GB (23 duplicate files); Finale originals
  untouched.
- Mac OS X 10.0.3 Cheetah booted natively on the MacBook Air via TenLives,
  Wi-Fi working, YouTube browsed in IE5 through WebBridge. The MacBook Pro
  booted it too, but Wi-Fi wouldn't connect and it ran hot.
- Spider-Man 2 Part 7 premieres Fri Jan 1 2027, 12:00 PM ET. Channel at
  148 subscribers / 154 videos as of Dec 31 2026.
- Bee Swarm honey crossed 15 trillion around New Year; macro still farming.
- Galaxy Tab A7 Lite (SM-T220, 4 GB, rooted Evolution X) tuned Jan 1:
  animation scales 0.5x, 20 unused packages disabled (reversible), and
  lightweight apps installed (NewPipe, Aurora Store, Obtainium, Moonlight,
  Jellyfin, Kodi) — keeping the ROM rather than switching.
- DRAGON BALL: Sparking! ZERO modded Jan 1–2 on the OMEN: UTOC Signature
  Bypass + SZModLoader/ZeroSpark foundation, fan-made character mods only
  (no DLC unlockers). A boot crash was bisected to one half of the mod
  stack; the game boots with six character mods enabled while the rest
  stay disabled pending further bisecting.
- TenLives 1.1.3 (Jan 1) ships a Wi-Fi fix for 2015–2017 Macs, ready to
  test on the early-2015 MacBook Pro.
- Muse Dash gained a YouTube stats + Short performance card (extras
  layer, refreshed with the dash).

## Layout
- `nas/` — class NAS: Samba/lighttpd configs, site pages (index, signup,
  changepw, usage), sudo helper scripts, setup checklists
- `class-servers/` — Luanti/GMod/Paper/Halo setup notes, install script,
  join sheet, monitor dashboard (`dashboard.py`)
- `retropie/` — class retro iMac: ES-DE settings/input, RetroArch per-core
  overrides, Vulkan/aspect-ratio fixes
- `dash/` — Muse Dash control service, fun layer (themes, word game,
  buttons), extras layer (honey earnings graph, SSA fund tracker, Shorts
  queue + work schedule cards); see `dash/README.md`
- `scripts/` — boot-drive clone restore script
- `docs/` — TruVision NVR checklists, Vista driver notes, Christmas 2026 OMEN + macro-pc setup notes
- `arch/` — MacBook Pro Win7/Arch dual-boot: offline install, BCM43602
  Wi-Fi fix, lid-wake fix
- `wiiu/` — Wii U homebrew: Aroma/Pretendo, Nintendont, vWii
  Priiloader + d2x cIOS, USB Loader GX SD-only

## Notes
- Everything reachable over Tailscale; class services stay LAN-only.
- RAID 0 has no redundancy. Don't keep only copies on it.

## Credits
- [@wicketgt](https://github.com/wicketgt) — help with the class game server (`class-servers/`)
