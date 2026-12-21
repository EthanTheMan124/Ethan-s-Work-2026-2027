Class server boot-drive swap - restore steps
=============================================
Image taken Fri 2026-12-18 ~11:01-11:23 AM ET, stored on the storage array:
  /mnt/storage/system-image/boot.fsa   (156 MB, 1G vfat /boot)
  /mnt/storage/system-image/root.fsa   (8.5 GB, ext4 root, 20.6 GB used)
  /mnt/storage/system-image/partition-table.txt, DONE marker
This USB (ARCH_202612) is still a normal Arch installer - nothing was wiped.
fsarchiver / mdadm / grub are already in the Arch live environment.

Steps (Ethan):
1. Power the class server off.
2. Swap the 500 GB boot drive (WD5000AAKX, serial WD-WCC2ES070271) for the
   spare 2 TB drive on the SAME power lead. Leave the three array drives
   (WD20EURS) and their leads alone.
3. Boot from this USB (legacy BIOS boot, same as the server normally uses).
4. Tell Muse it is booted - Muse runs the restore over SSH if the live
   environment is reachable, otherwise run by hand:
     mount /dev/disk/by-label/ARCH_202612 /mnt   (if not already mounted)
     bash /mnt/restore-clone.sh
   The script shows drives by serial, refuses the USB / array drives /
   wrong-size disks, verifies the images on the array before wiping
   anything, and asks you to type ERASE.
5. Layout it creates on the new 2 TB (MBR, legacy GRUB like the original):
     p1 1G vfat /boot (bootable), p2 100G ext4 /, p3 rest (~1.7 TB, empty)
6. Power off, remove USB, boot from the new drive. Tell Muse - it verifies
   the boot, then joins p3 to the RAID 0 storage array. Do not add p3 to
   the array yourself; growing RAID 0 needs care.
