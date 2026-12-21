# Wii U homebrew

Modded Wii U (bought 2026-12-18): **Aroma** main environment with
Tiramisu alongside, 128 GB FAT32 SD card. MLC is Toshiba (checked with
WiiUIdent — no Hynix failure risk).

## Safety rules
- Back up the whole SD before changing anything; keep the NAND backup
  (`otp.bin`, `seeprom.bin`, `slc.bin`, `slccmpt.bin`) — never delete it.
- **Never delete the NNID user.** Pretendo runs on a separate PNID user
  via Inkay; deleting NNID loses purchased games/updates.
- Never install non-vWii IOS / System Menu / themes / WADs on vWii —
  brick risk. Photo-check installer screens before pressing install.

## What's on it
- **Pretendo (Inkay)** — online revival, separate PNID user
- **FTPiiU, Time Sync, SDCafiine, WiiUIdent, WUDD, SaveMii**
- **CoffeeFlix, Moonlight, Themiify, RetroArch** (16 cores)
- **Bloopair/Koopair** — third-party controllers

## GameCube (Nintendont)
- Games on SD as `games/<Name>/game.ciso` (ISO/GCM/CISO only, no RVZ).
- A WiiVC inject forwarder (green "Wii" icon) gives real GamePad
  controls; the Boot2vWii forwarder is display-only on the GamePad.
- Memory-card emulation must be enabled in Nintendont's own B-button
  settings (251 blocks) — the config flag alone doesn't take.

## vWii modding
Route used (Aroma can't run the old Wuphax): **Compat Title Installer**
to get the Homebrew Channel into Wii Mode, then:

1. **nanddumper** backup first, copy `wii/backups/` off-card.
2. **Priiloader 0.10.0** (vWii-safe; older versions brick) — hacks:
   Block Online Updates, Remove Deflicker.
3. **d2x cIOS v11-beta3-vWii** — base 38→slot 248, 56→249, 57→250,
   58→251. BootMii cannot install on vWii.

⚠️ The d2x staging trap: the installer folder contained both
`d2x-v11-beta3` (regular Wii, dangerous on vWii) and
`d2x-v11-beta3-vWii`, but `ciosmaps.xml` only listed the non-vWii one,
so the vWii build wasn't selectable. Fix: use the official vWii
release's `ciosmaps.xml`/`boot.dol` (group `d2x-v11-beta3-vWii`,
bases 38/56/57/58) and rename the non-vWii folder so it can't be
picked. If the installer shows v6 or plain v11-beta3, **stop**.

## Wii games (USB Loader GX, SD-only)
- GX set to SD mode (`--sdmode` in `apps/usbloader_gx/meta.xml`) so it
  never touches the USB drive holding Wii U games.
- Games in `wbfs/<Name> [ID]/<ID>.wbfs`, converted RVZ → ISO
  (DolphinTool) → WBFS (Wiimms ISO Tools); scrubbed WBFS stays under
  the FAT32 4 GB limit for these titles.
- Covers (3D/2D/full/disc) from GameTDB into
  `apps/usbloader_gx/images/` (+ `2D/`, `full/`, `disc/`), named by
  game ID — IDs verified from the disc headers.
- Games kicking back to the home menu / Homebrew Channel = missing or
  wrong cIOS; GX Game IOS should be 249.

## WiiVC injects (deferred)
Home-screen icons via TeconMoon's WiiVC Injector: Wii Retail Injection
from ISO (not RVZ), Classic Controller GamePad emulation for games that
support it (Mario Kart Wii, Cars 2), build a WUP folder, install with
WUP Installer GX2. GUI-only, needs Java; keys are entered once by hand
and never stored in this repo. Steps prepared, build deferred.

## SD storage note
`install/` WUP packages are not auto-deleted after installing — they
were 81.5 GB of the 94 GB used. Once titles launch from the home
screen, the packages can be cleared to reclaim the space.
