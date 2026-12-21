# Class NAS (classnas)

Dell XPS 8700 (i7-4770, 32 GB) running Arch Linux, NAS-only.

- Boot: spare 2 TB HDD, GPT, 1 GB ESP + 100 GB root, remaining ~1.7 TB as
  ext4 `storage2` at /mnt/storage2 (added 2026-12-21; separate share, not a
  4th RAID member, so no reshape risk to the array)
- Array: 3x harvested 2 TB WD AV-GP drives, mdadm RAID 0, 5.5 TB at /mnt/storage
  (no redundancy — any drive dying loses everything; no only-copies)
- Samba private folder per user: `\\<NAS_IP>\storage` and `\\<NAS_IP>\storage2`
  (each maps straight to that user's private folder, login required)
- Backups on storage2 (school only): class game server daily ~2 AM, 7 dated
  hardlink snapshots; school desktop Documents/Desktop daily ~2:30 AM into
  its owner's private folder, 14 dated zips
- lighttpd site: homepage, signup (creates account + private folder),
  password change, per-user usage list with bars
- Sleep/suspend/hibernate masked; sshd, tailscaled, smb, lighttpd enabled

Replace `<NAS_IP>` in site/ files with your NAS LAN IP.
