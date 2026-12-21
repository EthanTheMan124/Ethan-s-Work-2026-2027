# Class NAS — fresh install checklist

Decided Fri 2026-12-18 ~11:50 AM ET: the XPS tower becomes the NAS,
**NAS only** (no Luanti / GMod / Paper / Halo), and Ethan is doing a
**fresh install** instead of the boot-drive clone. The clone image on the
array (`/mnt/storage/system-image/`, boot.fsa + root.fsa) is now just a
backup — root.fsa also holds the old Samba/lighttpd/password-page configs
if anything needs recovering.

## Before installing — protect the array

- [ ] **Disconnect the three array drives** (power or data) before running
      the installer, reconnect after. All the 2 TB WDs look identical and
      share the "WD 2TB" label — the installer must never see a chance to
      pick one. Identify every drive by serial, never by letter.
- [ ] Install only onto the intended boot drive. Keep the old 500 GB
      (WD-WCC2ES070271) untouched until the NAS is verified.
- [ ] Boot mode: the XPS 8700 is UEFI firmware (legacy BIOS/MBR was the
      OLD game server, which is why the clone script needed MBR). Match
      how the installer USB booted: if archinstall offers systemd-boot,
      use it with GPT — do not force legacy GRUB/MBR on the XPS. Secure
      Boot must be off for the Arch ISO.
- [ ] Leave any leftover space on the 2 TB boot drive unallocated for now.
      Adding ~1.7 TB to the RAID 0 is a slow reshape and RAID 0-grow vs
      RAID 5 was "Decide later" (2026-12-18) — don't decide it mid-install.

## During install — don't lock Muse out

A fresh install wipes SSH, Tailscale, and sudo. Include:
- [ ] user `sadmin`, openssh enabled, network up on ethernet
- [ ] Muse's SSH public key in `~sadmin/.ssh/authorized_keys`:
      `<SSH_PUBLIC_KEY>`
- [ ] passwordless sudo for sadmin (`/etc/sudoers.d/`)
- [ ] tailscale installed + brought up (new node — Ethan approves it;
      old sadmingameserver node/IP <TAILSCALE_IP> won't carry over)
- [ ] **sleep/suspend disabled** (mask sleep targets + logind ignore) —
      the old install idle-suspended on Dec 15 and took services down
- [ ] Installing openssh/tailscale packages does NOT enable them. When
      archinstall offers to chroot into the new install at the end, say
      yes and run: `systemctl enable sshd tailscaled` and
      `systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target`
      (or run the same with sudo after first boot login)

Note: a friend's AI bot also had sadmin access to the old game server with
Ethan's knowledge. Fresh install removes it — Ethan decides whether it
gets access to the NAS.

## After install — Muse re-adds (once reachable)

- [ ] Reconnect array drives, `mdadm --assemble --scan`, verify md0 clean,
      mount at `/mnt/storage` (fstab by UUID from `blkid`, `nofail`)
- [ ] Samba: share `[storage]`, path `/mnt/storage/users/%U`, private
      folders, LAN-only binding. **LAN IP may change** from <NAS_IP> —
      update the bind + the `\\<ip>\storage` address classmates use.
- [ ] Recreate users wicket / sirius / ethantheman and fix folder
      ownership (old UIDs won't match). Fresh install loses any passwords
      changed via the password page — reissue temp passwords.
- [ ] lighttpd + `changepw.py` password page + `set-smb-pw` sudoers rule
      (recover from root.fsa if needed)
- [ ] No game servers, no Docker — NAS only, per Ethan 2026-12-18
- [ ] Verify: array rw, Samba login per user, password page, no I/O
      errors (a drive dropped ~10:45 AM Dec 18 — that drive/DVD power
      lead is the suspect if it recurs; never use the 52,409h /
      41-reallocated WD for anything important)

## Still Ethan's call
- Confirmed 2026-12-18 ~12:03 PM ET from photo: XPS 8700, i7-4770,
  32 GB, HD 7570 — a different tower than sadmingameserver; array
  drives move into it.
- Leftover boot-drive space: join array / separate share / leave alone.
- Friend's bot access to the NAS.
