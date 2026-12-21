# Class Luanti (VoxeLibre) server — setup sheet for the new class PC

Prepared 2026-12-15 for Ethan. Hardware: 3rd-gen Intel i7 (Ivy Bridge), GT 1030 4 GB (swapped in for the original GTX 560). Goal: LAN-only server classmates can join free, no Minecraft Java purchase, no cracked launchers.

## Two hardware gotchas to avoid

1. **Use plain `amd64`, never `amd64v3`.** A 3rd-gen i7 is x86-64-v2 (AVX, but no AVX2); x86-64-v3 builds require Haswell (4th gen) or newer and will crash/panic on this CPU. This matters when picking a distro ISO — some newer Ubuntu images/packages are amd64v3. Pick the regular amd64 image.
2. **GT 1030 = Pascal, driver ceiling is NVIDIA 580.** The 590 series dropped Maxwell/Pascal/Volta. The server is headless so the GPU driver doesn't matter for hosting, but if someone also plays on this PC, stay on a 580-branch driver (or nouveau) — don't install a distro's "latest nvidia" package blindly, especially on Arch where the default moved to 590/open modules.

## Recommended base

- Arch Linux (Ethan's choice, 2026-12-15), plain x86_64 — do not enable any x86-64-v3 repos — wired Ethernet. Ethan will add SSH/Tailscale + Muse's key; Muse sets up Luanti remotely.
- Arch bootstrap: `sudo pacman -Syu openssh tailscale git curl`, then `sudo systemctl enable --now sshd tailscaled`, `sudo tailscale up`, add Muse's public key to `~/.ssh/authorized_keys`, passwordless sudo via `/etc/sudoers.d/muse-temp`.
- Docker on Arch: `sudo pacman -S docker docker-compose`, `sudo systemctl enable --now docker` (Muse does this remotely).
- GT 1030 on Arch: do NOT install the default `nvidia-open`/590 driver (Pascal dropped). Headless server needs no GPU driver; for desktop/play use nouveau or the AUR `nvidia-580xx-dkms` branch.
- 8 GB RAM is comfortable; 4 GB can work headless. SSD preferred; ~30 GB free is plenty to start.
- Give it a fixed LAN address if the school network allows (DHCP reservation is cleanest) so classmates' saved server entry doesn't break when the IP changes. If you can't, just note the current IP each time.
- No router port forwarding. LAN only.

## Server install (official Docker image — avoids old distro packages)

Distro Luanti packages lag several releases, so use the project's container image `ghcr.io/luanti-org/luanti:latest` (pin a version tag once it's working, so it never upgrades behind your back).

```bash
mkdir -p ~/luanti/{data/.minetest,config,games,mods}
sudo chown -R 30000:30000 ~/luanti/data
git clone https://git.minetest.land/VoxeLibre/VoxeLibre ~/luanti/games/voxelibre
```

`~/luanti/compose.yml`:

```yaml
services:
  luanti_server:
    image: ghcr.io/luanti-org/luanti:latest
    restart: unless-stopped
    volumes:
      - ./config:/etc/minetest:ro
      - ./data:/var/lib/minetest
      - ./games:/var/lib/minetest/.minetest/games:ro
      - ./mods:/var/lib/minetest/.minetest/mods:ro
    ports:
      - "30000:30000/udp"
    command: --config /etc/minetest/minetest.conf --gameid voxelibre --worldname world
```

`~/luanti/config/minetest.conf` (private classroom settings):

```ini
name = EthanTheMan
server_name = Class VoxeLibre
server_announce = false
port = 30000
max_users = 20
disallow_empty_password = true
default_password = CHANGE_ME_CLASS_PASSWORD
enable_rollback_recording = true
```

Notes on those settings:
- `name` is the admin account — whoever registers that exact name first gets all privileges, so **join first yourself** before telling anyone the address/password.
- `default_password` is what new players must type to register; it also becomes their starting password, so tell classmates to change theirs after first join (`/setpassword`). Use a throwaway class password, not one used anywhere else — it's stored in plain text in the config.
- `server_announce = false` keeps it off the public server list.
- Rollback helps with griefing but is limited; it is not a backup.

Start it:

```bash
cd ~/luanti && docker compose up -d && docker compose logs -f
```

Firewall (host only, LAN): allow UDP 30000. Arch has no firewall by default; if ufw is installed, `sudo ufw allow 30000/udp`. Nothing on the router.

## Classmates joining

- Install the free Luanti client (luanti.org downloads) on each classroom PC.
- Join Game → address = the server PC's LAN IP, port 30000, pick a name, enter the class password to register.
- VoxeLibre media downloads from the server automatically on first join.

## Backups

The world lives in `~/luanti/data/.minetest/worlds/world/` (SQLite). Copy it only while the server is stopped — copying a live SQLite DB can produce a broken backup:

```bash
cd ~/luanti && docker compose stop
cp -a data/.minetest/worlds/world ~/luanti-backup-$(date +%F)
docker compose start
```

## Still unknown / to confirm at the PC

- RAM amount and drive type/size.
- Whether Linux is already installed, and which distro.
- Whether the classroom PCs can install software / reach this PC on UDP 30000 (school network segmentation could block peer-to-peer between classroom machines — worth a one-PC test join before rolling it out to everyone).

## Sources

- Luanti server setup + hardware guidance: https://docs.luanti.org/setting-up-a-server/
- Official Docker image + compose example: https://docs.luanti.org/for-server-hosts/setup/containers/
- Linux server notes (distro packages lag, UDP firewall): https://docs.luanti.org/for-server-hosts/setup/linux/
- NVIDIA 580 is last branch for Pascal: https://forums.developer.nvidia.com/t/unix-graphics-feature-deprecation-schedule/60588
- x86-64-v3 needs Haswell+ (3rd-gen i7 is v2): https://x86-64.net/levels/
