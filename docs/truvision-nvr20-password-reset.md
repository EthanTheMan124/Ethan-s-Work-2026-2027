# TruVision NVR 20 (TVN-2016-4T) password reset — prepared 2026-12-17

Status when prepared: unit boots to Ready with two 2 TB drives seated, web UI
reachable at <NVR_IP> from a laptop at <NVR_IP>, port 8000 open,
ActiveX plugin installed, IE Mode on — login still does nothing, so the
admin password was likely changed by the previous owner.

## Cheapest first move
Try the other three units before resetting this one. If any still has the
default admin / 1234, that unit becomes the keeper and this one is parts.

## Rear reset pinhole — tried 2026-12-17, did not clear the password
Correction to the original version of this sheet: the unit DOES have a rear
pinhole RESET next to the RS-232 port (Ethan's photo). He pressed it, then
tried a longer hold through a power cycle; it beeped, HDD light blinked red
briefly, and login still failed. On sibling TruVision models (NVR 70/71
manuals) holding that pinhole ~7 seconds resets NETWORK settings to factory
default only — it does not reset the admin password. So expect the IP may
have reverted from <NVR_IP>; use Device Finder to relocate it if that
address stops answering. Password recovery still needs the official path:

## Official reset
Source: Kidde Global Solutions support, "Reset Password for CCTV and NVR"
https://support.firesecurityproducts.com.au/hc/en-us/articles/360002196736-Reset-Password-for-CCTV-and-NVR
(that page has the direct TruVision Device Manager 9.4 download link).

1. Install **TruVision Device Manager** on the laptop that is already on the
   same link as the NVR (<NVR_IP>). PC and recorder must be on the same
   network or discovery will not find it.
2. Open Device Manager → **Device Discovery**, select the NVR.
3. **Device Manager Tools → Reset Password**.
4. Method 1 (restore default): copy the full serial number from the
   "Device Serial No." field and note the date/time shown in Live View.
   Send both to Kidde/Interlogix technical support. They return a security
   key that expires the same day; enter it in the Reset Code field, Apply,
   and the password goes back to **1234**.
5. Method 2 (XML, depends on firmware): in the same Reset Password window,
   **Export Reset File**, email the XML to technical support, they send a
   new XML back. Browse to it, set a new password, Apply.
   - Do NOT reboot the recorder after exporting — that invalidates it.
   - The XML expires after 48 hours.
   - New password rules: 8–16 chars, capital letter, number, and a symbol
     from _-, * @ / $? ( ) — e.g. Admin*1234 works, admin1234! does not.

## If support will not help (decommissioned/school hardware)
Then this unit is a parts harvest: pull drives, wipe before reuse (old
footage), SMART-check each. Haul so far: six 2 TB + two 8 TB = 28 TB.
Cameras/PoE inclusion and whether all four units match still unconfirmed.
NVR 20 has no built-in PoE switch.
