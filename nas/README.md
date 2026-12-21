# Class NAS (classnas)

Dell XPS 8700 (i7-4770, 32 GB) running Arch Linux, NAS-only.

- Boot: spare 2 TB HDD, GPT, 1 GB ESP + 100 GB root, rest unallocated
- Array: 3x harvested 2 TB WD AV-GP drives, mdadm RAID 0, 5.5 TB at /mnt/storage
  (no redundancy — any drive dying loses everything; no only-copies)
- Samba private folder per user: `\\<NAS_IP>\storage`
- lighttpd site: homepage, signup (creates account + private folder),
  password change, per-user usage list with bars
- Sleep/suspend/hibernate masked; sshd, tailscaled, smb, lighttpd enabled

Replace `<NAS_IP>` in site/ files with your NAS LAN IP.
