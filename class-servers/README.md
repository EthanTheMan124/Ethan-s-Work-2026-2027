# Class game servers

LAN-only servers on a class Arch PC so classmates can play free/safely.
No cracked clients/launchers for non-owners.

Credit: [@wicketgt](https://github.com/wicketgt) helped with the game server.

- Luanti (VoxeLibre) survival, UDP 30000, Docker, private/announce off
- Garry's Mod Sandbox, 27015, gm_construct, 16 slots (players need own GMod)
- Paper Minecraft 1.16.5, 25566, offline-mode, RCON firewalled to LAN
- Halo CE (Docker), UDP 2302
- All auto-start on boot; sleep disabled

## Monitor dashboard (`dashboard.py`)

Built 2026-12-21 at a friend's suggestion: a fullscreen page on the
monitor plugged into the PC showing all four servers with player
counts/names and ping, plus a live Minecraft console.

- Serves on port 8080 (LAN `http://<class-server-ip>:8080/`), auto-refresh 5s
- Player counts: Minecraft via RCON `list`/`tps`, GMod via A2S query,
  Halo via GameSpy query, Luanti replayed from its join/leave log
  (no query protocol, so no ping for Luanti)
- "Ping" is the query round-trip from the server PC itself, except
  Halo's per-player ping when reported
- Minecraft console + log only work from the monitor itself
  (localhost) or over Tailscale; LAN visitors get a read-only view,
  so classmates can't run commands. RCON password is read
  server-side from `~/minecraft-paper/rcon-password.txt`, never
  sent to clients
- Runs as `gameserver-dashboard.service` (systemd, enabled);
  Firefox `--kiosk` via a supervised user service
  (`gameserver-dashboard-kiosk.service`, restart-on-failure) with
  autologin, so it comes up fullscreen on boot — boot chain enabled
  and verified live, though a true reboot test is still pending
