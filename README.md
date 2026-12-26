# Ethan-s-Work-2026-2027

Work I've done with the help of muse during my 2026-2027 school year.

Stuff Ethan and Muse built and run. Configs, site code, scripts, and notes.
Secrets scrubbed: passwords, private IPs, and keys replaced with placeholders.

## Machines
- Home server (Ubuntu laptop): website, Minecraft Paper + Fabric, Muse Dash
- Main laptop: HyperX OMEN Gaming Laptop 15 (Core Ultra 9 275HX, RTX 5070 Laptop 8 GB, 32 GB, 1 TB, 2560x1600 180 Hz), Windows 11, discrete GPU mode, debloated
- Macro PC: HP Victus 15 (Ryzen 5 8645HS, RTX 4050, 32 GB), Windows 11 Pro, dedicated Bee Swarm Revolution Macro box, RDP + SSH over Tailscale, Xbox/Game Bar removed/disabled
- School desktop (Windows 11)
- Class NAS (Dell XPS 8700, Arch): 5.5 TB RAID 0 + 1.7 TB storage2, Samba private folders, signup site, game-server/school-PC backups
- Class game-server PC (Arch): Luanti, Garry's Mod, Paper Minecraft (LAN-only)
- Class retro iMac (Arch): ES-DE + RetroArch + Dolphin
- Fire TV Stick: Tailscale sideloaded, debloated
- MacBook Pro (Early 2015): Windows 7 + Arch dual-boot, KDE Plasma
- Wii U: Aroma homebrew, Pretendo, GameCube/Wii via Nintendont + USB Loader GX

## Layout
- `nas/` — class NAS: Samba/lighttpd configs, site pages (index, signup,
  changepw, usage), sudo helper scripts, setup checklists
- `class-servers/` — Luanti/GMod/Paper/Halo setup notes, install script,
  join sheet, monitor dashboard (`dashboard.py`)
- `retropie/` — class retro iMac: ES-DE settings/input, RetroArch per-core
  overrides, Vulkan/aspect-ratio fixes
- `dash/` — Muse Dash control service + fun layer (themes, word game, buttons)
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
