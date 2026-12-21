# Class storage — adding 2 more drives (plan, Dec 18, 2026)

> Update, Dec 18 afternoon: the array was rebuilt fresh as 3-drive
> RAID 0 (5.5 TB) on the classnas XPS 8700. The numbers below are from
> the earlier 2-drive state; the RAID 0-grow vs RAID 5 decision is
> still open.

Current: RAID 0 across two harvested 2 TB WD AV-GP drives (60k+ hours),
3.6 TB at `/mnt/storage`, Samba private folders for wicket, sirius,
and Ethan. No per-person cap (Ethan's call, Dec 18). Ports are free;
power is the limit. Candidate: the DVD drive's SATA power lead +
a splitter for two drives.

## Decide this before the folders fill up

Adding two more 2 TB drives gives two real options, and the choice is
only cheap **now**, while the array is near-empty:

| Option | Usable | If one drive dies |
|---|---|---|
| Grow RAID 0 to 4 drives | ~7.3 TB | **Everything gone** — any of the 4 old drives |
| Rebuild as RAID 5 (4 drives) | ~5.5 TB | Nothing lost; replace the drive and it rebuilds |

- Growing RAID 0 in place works without wiping (mdadm reshape), but
  it's a long restripe — don't power off mid-reshape.
- Switching to RAID 5 later, once wicket/sirius have real files on
  there, means backing everything up somewhere first. Today it's a
  near-empty rebuild: recreate the array, folders come back, Samba
  logins/passwords are separate and survive.
- Either way these are 60,000+-hour surveillance drives. RAID 5
  survives one death, not two, and is still not a backup.

## Which two drives

Use two of the clean remaining 2 TB WDs. **Not** the 52,409-hour one
with 41 reallocated sectors — that one stays scratch-only. All five
share the "WD 2TB" label, so identify by SMART hours/serial in the
dock before installing if there's any doubt which is which.

## Power checklist (the actual limit)

- DVD lead is standard SATA power; unplugging it just loses the DVD.
- One splitter off that lead feeds both new drives. Running draw is
  ~5–10 W each; spin-up is the spike, so the splitter and lead need
  to be snug, not loose/worn.
- Check physical bays/screws and airflow — 4 spinning drives stacked
  tight in a warm case will cook. Leave a gap if the cage allows.
- SATA data cables: 2 spare, long enough to reach.

## Order of operations when ready

1. Ethan picks RAID 0-grow vs RAID 5-rebuild (above).
2. Power off, install drives (DVD lead + splitter), boot.
3. Tell Muse they're in — Muse verifies the new drives by
   serial/SMART (confirming the weak one didn't sneak in), then does
   the grow or rebuild and re-checks the Samba folders.
4. Nobody writes to the share during a reshape/rebuild if it can be
   helped; a power loss mid-reshape is the dangerous moment.
