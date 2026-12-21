#!/bin/bash
# Restore sadmingameserver boot+root onto the new 2 TB boot drive.
# Run as root from the Arch installer USB (label ARCH_202612), after Ethan
# has swapped the 500 GB boot drive for the spare 2 TB on the same power lead.
#
# Original layout (legacy BIOS, GRUB i386-pc, MBR): 1G vfat /boot (bootable),
# ext4 root. New layout keeps that and adds a third partition for the array:
#   p1  1G    vfat  /boot   (type b, bootable)
#   p2  100G  ext4  /
#   p3  rest  (left empty; Muse joins it to the RAID 0 array after first boot)
# Images live on the array at /mnt/storage/system-image/ (boot.fsa, root.fsa).
# fsarchiver, mdadm, grub and arch-install-scripts are all in the Arch live
# environment already - no network / pacman needed.
set -euo pipefail

OLD_BOOT_UUID="D617-5ADB"
OLD_ROOT_UUID="433fab82-b786-4c2e-abcc-8b82573e1c6d"
STORAGE_UUID="d50dd2a0-665c-4c15-b5e5-8c5dc1ef2e6c"

[ "$(id -u)" -eq 0 ] || { echo "Run as root."; exit 1; }

echo "=== Drives (identify by SERIAL, not letter) ==="
lsblk -o NAME,SIZE,MODEL,SERIAL,LABEL,MOUNTPOINTS
echo
read -rp "Target disk - the NEW 2 TB only (e.g. /dev/sdb): " TGT
[ -b "$TGT" ] || { echo "$TGT is not a block device."; exit 1; }

# --- Safety checks on the target, before anything destructive ---
SIZE_BYTES=$(blockdev --getsize64 "$TGT")
if [ "$SIZE_BYTES" -lt 1500000000000 ] || [ "$SIZE_BYTES" -gt 2500000000000 ]; then
  echo "Refusing: $TGT is $SIZE_BYTES bytes, not ~2 TB."
  exit 1
fi
if lsblk -no MOUNTPOINTS "$TGT" | grep -q '[^[:space:]]'; then
  echo "Refusing: something on $TGT is mounted."
  lsblk "$TGT"; exit 1
fi
if lsblk -no LABEL "$TGT" | grep -q 'ARCH_'; then
  echo "Refusing: $TGT looks like the Arch installer USB."
  exit 1
fi
if blkid "$TGT" "$TGT"* 2>/dev/null | grep -q 'linux_raid_member'; then
  echo "Refusing: $TGT is a RAID array member."
  exit 1
fi
echo "Target:"
lsblk -o NAME,SIZE,MODEL,SERIAL "$TGT"

# --- Assemble + mount the array READ-ONLY and verify the images FIRST ---
mkdir -p /mnt/storage
if ! mountpoint -q /mnt/storage; then
  mount -o ro "UUID=$STORAGE_UUID" /mnt/storage 2>/dev/null || {
    mdadm --assemble --scan || true
    sleep 2
    mount -o ro "UUID=$STORAGE_UUID" /mnt/storage
  }
fi
IMG=/mnt/storage/system-image
[ -e "$IMG/DONE" ] || { echo "No DONE marker - aborting before touching $TGT."; exit 1; }
for f in boot.fsa root.fsa partition-table.txt; do
  [ -s "$IMG/$f" ] || { echo "Missing $IMG/$f - aborting before touching $TGT."; exit 1; }
done
echo "=== Verifying archives ==="
fsarchiver archinfo "$IMG/boot.fsa" >/dev/null && echo "boot.fsa OK"
fsarchiver archinfo "$IMG/root.fsa" >/dev/null && echo "root.fsa OK"
ls -lh "$IMG"

echo
read -rp "Type ERASE to wipe $TGT and restore onto it: " OK
[ "$OK" = "ERASE" ] || { echo "Aborted."; exit 1; }

# --- Partition: MBR like the original, plus p3 for the array ---
wipefs -a "$TGT"
sfdisk "$TGT" <<EOF
label: dos
start=2048, size=1G, type=b, bootable
size=100G, type=83
type=83
EOF
partprobe "$TGT" || true
sleep 2
lsblk "$TGT"
[ -b "${TGT}1" ] && [ -b "${TGT}2" ] && [ -b "${TGT}3" ] || {
  echo "Partitions did not appear - stop and tell Muse."; exit 1; }

# --- Restore filesystems (restfs recreates each filesystem) ---
fsarchiver restfs "$IMG/boot.fsa" id=0,dest="${TGT}1"
fsarchiver restfs "$IMG/root.fsa" id=0,dest="${TGT}2"

# --- Mount, fix UUID references if they changed, install BIOS GRUB ---
mkdir -p /mnt/newroot
mount "${TGT}2" /mnt/newroot
mount "${TGT}1" /mnt/newroot/boot
[ -e /mnt/newroot/boot/vmlinuz-linux ] || { echo "No kernel in restored /boot!"; exit 1; }
[ -e /mnt/newroot/boot/grub/grub.cfg ] || { echo "No grub.cfg in restored /boot!"; exit 1; }

NEW_BOOT_UUID=$(blkid -s UUID -o value "${TGT}1")
NEW_ROOT_UUID=$(blkid -s UUID -o value "${TGT}2")
echo "boot UUID: $NEW_BOOT_UUID (was $OLD_BOOT_UUID)"
echo "root UUID: $NEW_ROOT_UUID (was $OLD_ROOT_UUID)"
if [ "$NEW_BOOT_UUID" != "$OLD_BOOT_UUID" ] || [ "$NEW_ROOT_UUID" != "$OLD_ROOT_UUID" ]; then
  sed -i "s/$OLD_BOOT_UUID/$NEW_BOOT_UUID/g; s/$OLD_ROOT_UUID/$NEW_ROOT_UUID/g" \
    /mnt/newroot/etc/fstab /mnt/newroot/boot/grub/grub.cfg
  echo "Updated fstab + grub.cfg to the new UUIDs."
fi

arch-chroot /mnt/newroot grub-install --target=i386-pc "$TGT"

sync
umount /mnt/newroot/boot
umount /mnt/newroot
umount /mnt/storage

echo
echo "=== DONE ==="
echo "Power off, remove the USB, boot from the new 2 TB drive."
echo "Then tell Muse - it will verify the boot and join ${TGT}3 (~1.7 TB)"
echo "to the storage array. Do not add it to the array yourself."
