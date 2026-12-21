# Arch dual-boot — MacBook Pro (archbookpro)

Early-2015 MacBook Pro (MacBookPro12,1, i5-5257U, 8 GB) dual-booting
**Windows 7** and **Arch Linux**, installed 2026-12-20. macOS was formatted
away earlier and is not coming back: the disk is MBR-origin and re-adding
macOS would mean wiping Windows 7.

## Layout
Existing partitions were left untouched; Arch got a new 64 GB partition
carved from free space after shrinking the Windows partition:

- p1 Recovery 450 MB — untouched
- p2 EFI System 100 MB FAT32 — shared ESP, mounted at `/boot/efi`, never formatted
- p3 Microsoft Reserved 16 MB — untouched
- p4 Windows 7 (BOOTCAMP, NTFS, ~169 GB) — untouched
- p5 Arch root, 64 GB ext4 (`archroot`)

Verify with `lsblk -f` before touching anything; if the picture doesn't
match, stop. GRUB (UEFI) + os-prober finds Windows; hold Option at the
chime if it boots straight to Windows.

## Offline install
The installer had no Wi-Fi and there was no Ethernet adapter, so the
install ran from a local pacman repo on the installer USB (~214 packages,
base system only, no desktop). Key points:

- Mount the installer USB at **`/usb`**, not `/mnt/usb` — otherwise
  `genfstab` writes the USB into fstab. Final fstab should be just `/`
  and `/boot/efi`.
- `pacstrap` from the local repo with a custom `pacman.conf`
  (`Server = file:///usb/arch-offline/packages`, `SigLevel = Never`).
- Enable NetworkManager, sshd, tailscaled in the chroot; create the user
  in `wheel` with a sudoers drop-in.
- Desktop (KDE Plasma + SDDM, Discover/Flatpak, Firefox) was installed
  online after first boot once Wi-Fi worked.

## Wi-Fi: BCM43602 needs brcmfmac, NOT wl
The trap: `broadcom-wl` does **not** support the BCM43602. Worse, its
modprobe config blacklists `brcmfmac`, so Wi-Fi died after every boot
even after manually loading the right driver.

Fix that stuck:
- Remove `broadcom-wl-dkms` entirely.
- Keep `blacklist wl` in `/etc/modprobe.d/blacklist-wl.conf`.
- `/etc/modules-load.d/brcmfmac.conf` containing `brcmfmac` so it loads
  at boot.
- NetworkManager `wifi.powersave=2` and TLP Wi-Fi power save off.

## Lid-open wake / dark panel
Resume worked but the panel stayed dark until a key press (Intel PSR/DC
power states on this model). Fix via GRUB kernel params:

```
mem_sleep_default=deep i915.enable_psr=0 i915.enable_dc=0
```

plus a sysfs-only resume hook forcing backlight power on
(`/sys/class/backlight/intel_backlight/bl_power`). Note: hooks in
`system-sleep` run while the user slice is frozen — D-Bus/`runuser`
calls to the desktop session fail there; keep resume hooks sysfs-only.

## Other notes
- Hostname `archbookpro`; timezone America/New_York, en_US.UTF-8,
  12-hour clocks in SDDM and Plasma.
- Passwordless sudo drop-in must sort **after** the wheel file
  (`/etc/sudoers.d/zz-<user>`), last match wins.
- No swap partition; optional swapfile later.
- Windows/Arch clock disagreement is normal in dual boot.
