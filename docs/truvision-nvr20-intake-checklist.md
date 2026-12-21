# TruVision NVR 20 — class intake checklist

Four units expected after break (Ethan, Dec 16, 2026). Do this before deciding keep vs. harvest.

## 1. Read the label first (per unit)
Model number tells you what you actually got:
- `TVN-2008-2T / -4T / -8T` = 8 channels, 2/4/8 TB as shipped, max 4 HDD bays
- `TVN-2016-4T / -8T / -16T` = 16 channels, 4/8/16 TB as shipped, max 8 HDD bays
- Drives are 2 TB max per bay. An 8-channel unit tops out at 4 drives, not 8.

Record for each unit: model, serial, drive count/capacity actually installed, RAM sticks, does it POST/boot.

## 2. Treat the drives as containing old footage
- Don't browse/play back whatever is on them — decommissioned recorders often still hold surveillance video.
- Wipe before any reuse (full overwrite / secure erase), then check SMART: power-on hours, reallocated/pending sectors. Surveillance drives run 24/7 for years, so expect high hours; healthy ones are fine for a class NAS or sadmingameserver, sketchy ones get recycled.

## 3. Camera project reality check
- Cameras: wired IP cameras, ONVIF, H.264, up to 1080p/5MP. No 4K/H.265, no Ring/Blink-style cloud cams.
- Power: the TVN 20 datasheet lists a single gigabit Ethernet port and no built-in PoE switch (that was the NVR 10 line). Plan on a separate PoE switch or injectors, or cameras with their own power supplies. Ask if a PoE switch or spare cameras are coming with the units.
- Network: old firmware, keep it on an isolated/class LAN segment, never port-forwarded to the internet. Change any default credentials.

## 4. Suggested split
- Keep the best 16-channel unit intact for the camera project if cameras + PoE exist.
- Harvest the rest: 2 TB drives (after wipe + SMART), DDR3, rackmount chassis/fans/PSU spares.
- One unit can stay whole as a teardown/RAID-concepts teaching box if the class wants hands-on hardware.

## Sources
- Interlogix TVN 20 datasheet (2011): 8/16 IP channels, 5MP, 2 TB/drive, 4 HDD (8-ch) / 8 HDD (16-ch), gigabit Ethernet, 16 alarm in / 4 out.
- Model list TVN-2008-2T/4T/8T, TVN-2016-4T/8T/16T from Interlogix product guide.
