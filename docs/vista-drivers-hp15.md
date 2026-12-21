# HP 15-ba008cy on Windows Vista — driver pack (corrected hardware)

Machine: HP 15-ba008cy = whitelaptop. **Verified live via lspci 2026-12-17:**
AMD A12-9700P (Bristol Ridge), Radeon R7 `VEN_1002 DEV_9874` (Wani/Carrizo
GPU), Intel Wireless 3165 `VEN_8086 DEV_3165`, audio AMD Family 15h
`1022:157a` + Kabini HDMI audio `1002:9840`. Ethernet + USB already working
under Vista (Legacy Support/CSM boot). Assumes **64-bit Vista SP2 + Platform
Update (KB971644)**.

> Correction note: an earlier version of this pack assumed A8-7410 / Radeon R5 /
> Realtek-or-Broadcom Wi-Fi from spec listings. That was wrong for this unit.
> The Realtek (sp79095) and Broadcom (sp72879) Wi-Fi SoftPaqs were **deleted**
> from this folder — do not use them.

## What's in this folder (downloaded & verified)

| File | Size | Source | Verified |
|---|---|---|---|
| `amd-catalyst-15.6-beta-win7-64bit.exe` | 283 MB | drivers.amd.com | SHA256 `0a14651f9d40e8d9cf355ce925faf386f0560652b44634c0c3ec5aefda6c222f`; INF extracted & inspected (below) |
| `amd-catalyst-15.7.1-win7-64bit.exe` | 287 MB | drivers.amd.com | SHA256 `6cf128c934286890f6d6eecfdf5ee9d8544c275a5a3fe3ab275c9fb6c03a8e54`; INF extracted & inspected |
| `sp74497-intel-wireless-3165-win7.exe` | 268 MB | ftp.hp.com | MD5 `6e0935a262c715400861280bb8209dc1` — matches HP's published hash; INF inspected |
| `amd-chipset-13.4-vista-win7-win8-sb.exe` | 27 MB | drivers.amd.com | SHA256 `5f8aa422e94f1961af3e795db68e1d7248fc861ea7102dd3590b4ebfea71567c` |

Total ~864 MB. **Transfer plan (important):** this HP *is* whitelaptop, so
while Vista is running, Ubuntu — and this pack — is offline. Copy the folder
to a USB stick (from The-Victorus or another machine) *before* booting Vista,
or serve it over Ethernet from another machine. Vista's browser TLS is too
old for most modern sites; fetch everything ahead of time.

Make a **restore point** first. The GPU and Wi-Fi steps are experimental;
worst case you roll back to Standard VGA / Ethernet-only.

> **Update 2026-12-17:** sound already works with Vista's inbox HD Audio
> driver (Ethan confirmed), so skip the Realtek step. Also, the INF edits
> below are now **pre-made** in `premodded-infs/` (attempt A, attempt B,
> and Wi-Fi, each verified to differ from the original only in the lines
> described) with a plain-text `HOW-TO.txt` for the USB stick — replace
> the extracted INF with the pre-modded one instead of editing in Notepad.
> Note the cleaner approach used there: both Catalyst INFs already declare
> an (empty) `[ATI.Mfg.NTamd64.6.0]` Vista section, so the DEV_9874 model
> lines were added under it rather than renaming the 6.1 header.

## 1. GPU — Radeon R7 DEV_9874 (the hard one, two attempts)

Verified facts from extracting both packages:

- **Catalyst 15.6 Beta** (display driver 14.502.1014.1001, Jun 2015): INF
  `Packages\Drivers\Display\W76A_INF\C7185633.inf` has **no DEV_987x entries
  at all** — Carrizo/Bristol Ridge GPU support was only added in 15.7. It does
  contain an (empty) `NTamd64.6.0` models section, and 15.6 is the last branch
  the MSFN Vista community successfully INF-modded for Vista (R9 380 reported
  "somewhat working, super unstable"; A8-6410 R5 reported fine).
- **Catalyst 15.7.1** (15.200.1062.1004, Aug 2015): INF `C7187669.inf`
  natively contains `DEV_9874` → `ati2mtag_Carrizo` (REV_C4–C7). But the
  15.200 branch is exactly where MSFN reports **Code 39 on Vista** for every
  INF-modded driver from 15.7 onward. Nobody has a confirmed Bristol
  Ridge-on-Vista GPU success; MSFN lists Bristol Ridge as "may work, untested."

So neither is a sure thing. Try in this order:

### Attempt A — 15.6 Beta + hand-added DEV_9874 line (best Vista odds)

1. Run the 15.6 exe once; it extracts to `C:\AMD\...` then refuses Vista.
   Fine — we just need the files. (Or extract with 7-Zip.)
2. Open `Packages\Drivers\Display\W76A_INF\C7185633.inf` in Notepad.
3. In the `[ATI.Mfg.NTamd64.6.1]` models list, add a line copying the
   Kaveri R7 entry's install section, e.g.:
   `"%AMD9874.1%" = ati2mtag_Kaveri_Mobile, PCI\VEN_1002&DEV_9874`
   and add `AMD9874.1 = "AMD Radeon(TM) R7 Graphics"` to the `[Strings]`
   section. (Kaveri_Mobile is the closest APU section present; there is no
   Carrizo section in this INF. The 14.502 driver binary may not know the
   Wani ASIC — if it doesn't, this fails with Code 43/39 and you move to B.)
4. Rename the models section header `NTamd64.6.1` → `NTamd64.6.0` (or copy
   your added line into the existing empty `[ATI.Mfg.NTamd64.6.0]` section).
5. INF edits break the signature: reboot, tap **F8**, **Disable Driver
   Signature Enforcement** (every boot, unless `bcdedit /set TESTSIGNING ON`
   — leaves a Test Mode watermark).
6. Device Manager → Standard VGA → Update Driver → Browse → Let me pick →
   Have Disk → edited INF → Radeon R7 entry → accept unsigned warning.
7. Reboot (F8 again). Aero glass + 1366×768 native = win. Skip Catalyst
   Control Center — it crashes on Vista (powrprof); driver alone is enough.

### Attempt B — 15.7.1 INF mod (native DEV_9874, Code 39 risk)

Same dance with `amd-catalyst-15.7.1-win7-64bit.exe` →
`W76A_INF\C7187669.inf`: DEV_9874 is already listed, just change
`NTamd64.6.1` → `NTamd64.6.0`, F8, Have Disk. Expect possible Code 39
(15.200 branch) — if so, that's the known MSFN wall, not something you did
wrong. Roll back to Standard VGA or whichever attempt worked better.

Direct links (same files as in this folder; AMD CDN needs a Referer from
amd.com if downloading manually):
- https://drivers.amd.com/drivers/beta/amd-catalyst-15.6-beta-software-suite-win7-64bit-june22.exe
- https://drivers.amd.com/drivers/amd-catalyst-15.7.1-with-dotnet45-win7-64bit.exe
Background: https://msfn.org/board/topic/177576-compatible-hardware-with-windows-vista/

## 2. Wi-Fi — Intel Wireless 3165 (experimental)

Intel never supported the 3165 on Vista (last Vista wireless release was
2012, before this card existed), so this is a force-install gamble:
`sp74497-intel-wireless-3165-win7.exe` is HP's Intel Wireless LAN package,
driver **18.32.1.2** (Jan 2016, Win7/8.1) — deliberately the oldest Win7
package, best Vista odds. Its 64-bit Win7 INF (`Netwsw02.INF`, inside
`Win7Plus\Win64\Drivers\Win7\` after the SoftPaq extracts to `C:\SWSetup`)
lists DEV_3165 but only under `NTamd64.6.1`.

1. Run the SoftPaq; let it extract. If setup refuses Vista, that's expected.
2. Open `Netwsw02.INF` (UTF-16 — Notepad handles it), change `NTamd64.6.1`
   → `NTamd64.6.0`, save.
3. F8 disable signature enforcement (same as GPU), then Device Manager →
   Network Controller → Have Disk → edited INF.
4. If it loads, great. If Code 39/43, the driver likely needs Win7's
   NDIS 6.20 APIs that Vista (NDIS 6.0) doesn't have — no known fix; fall
   back to Ethernet or a Vista-era USB Wi-Fi dongle.

Link: https://ftp.hp.com/pub/softpaq/sp74001-74500/sp74497.exe
(notes: https://ftp.hp.com/pub/softpaq/sp74001-74500/sp74497.html)
Bluetooth half of the 3165 is a separate USB device/driver — not in this
pack; skip unless wanted.

## 3. Audio

- **Speakers/headphones:** `1022:157a` is the AMD HD Audio controller; the
  codec behind it on this HP is almost certainly Realtek. Realtek's generic
  HD Audio **R2.83** still officially lists Vista (64-bit, 258 MB, link-only
  to keep the pack smaller): https://www.realtek.com/Download/List?cate_id=593
  — just run setup.exe. Confirm in Device Manager first:
  `HDAUDIO\FUNC_01&VEN_10EC...` = Realtek codec.
- **HDMI audio** (`1002:9840`): driver is inside both Catalyst packages at
  `Packages\Drivers\WDM\HDMI\W764A\AtihdW76.inf` — Have Disk it the same
  way if HDMI audio matters. Low priority.

## 4. Chipset / USB 3.0 / touchscreen

- `amd-chipset-13.4-vista-win7-win8-sb.exe`: last AMD chipset pack with
  **native Vista support** (SMBus etc.). Predates Bristol Ridge, may cover
  only some devices — harmless to install.
  Link: https://drivers.amd.com/drivers/13-4_vista_win7_win8_32-64_sb.exe
- USB 3.0 xHCI: no Vista inbox driver; Win7 AMD USB3 INF-mod results are
  mixed. USB already works (2.0 speeds) — optional stretch goal.
- Touchscreen: likely HID over USB/I2C; may need AMD I2C INF mod. Low priority.

## Order of operations

1. Restore point
2. Chipset 13.4 → reboot
3. ~~Realtek audio R2.83~~ — not needed, inbox driver already gives sound
4. GPU attempt A (15.6 + pre-modded INF) → if fail, attempt B (15.7.1)
5. Wi-Fi sp74497 pre-modded INF (F8) → fingers crossed
