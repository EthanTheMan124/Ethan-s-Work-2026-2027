#!/usr/bin/env bash
# Garry's Mod Sandbox dedicated server for sadmingameserver (Arch, LAN-only)
# Run as sadmin once the machine is reachable again. Idempotent-ish: safe to re-run.
set -euo pipefail

# 1. SteamCMD (not in Arch repos: official tarball) + 32-bit libs it needs
if ! grep -q '^\[multilib\]' /etc/pacman.conf; then
  sudo sed -i '/^#\[multilib\]/,/^#Include/ s/^#//' /etc/pacman.conf
fi
sudo pacman -Sy --noconfirm --needed lib32-gcc-libs lib32-glibc curl tar
if [ ! -x ~/steamcmd/steamcmd.sh ]; then
  mkdir -p ~/steamcmd
  curl -sSL https://steamcdn-a.akamaihd.net/client/installer/steamcmd_linux.tar.gz \
    | tar -xz -C ~/steamcmd
fi
~/steamcmd/steamcmd.sh +quit || true   # first-run self-update

# 2. Download GMod dedicated server (app 4020, anonymous, 64-bit branch)
mkdir -p ~/gmod-server
~/steamcmd/steamcmd.sh +force_install_dir ~/gmod-server +login anonymous \
  +app_update 4020 validate +quit

# 3. steamclient.so where the 64-bit srcds looks for it
mkdir -p ~/.steam/sdk64
ln -sf ~/gmod-server/linux64/steamclient.so ~/.steam/sdk64/steamclient.so 2>/dev/null || true

# 4. Server config: LAN-only, class password, generated RCON password kept on-box
RCON_PW="$(head -c 18 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 16)"
mkdir -p ~/gmod-server/garrysmod/cfg
cat > ~/gmod-server/garrysmod/cfg/server.cfg <<EOF
hostname "Class GMod Sandbox"
sv_lan 1
sv_password "<CLASS_PASSWORD>"
rcon_password "$RCON_PW"
sv_allowdownload 1
sv_allowupload 0
EOF
echo "$RCON_PW" > ~/gmod-server/rcon-password.txt
chmod 600 ~/gmod-server/rcon-password.txt

# 5. systemd service: starts at boot, restarts on crash
sudo tee /etc/systemd/system/gmod.service >/dev/null <<EOF
[Unit]
Description=Garry's Mod Sandbox server (LAN)
After=network-online.target
Wants=network-online.target

[Service]
User=sadmin
WorkingDirectory=/home/sadmin/gmod-server
ExecStart=/home/sadmin/gmod-server/srcds_run_x64 -game garrysmod -console -port 27015 +gamemode sandbox +map gm_construct +maxplayers 16 +exec server.cfg
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now gmod.service
sleep 20
systemctl --no-pager status gmod.service | head -12
ss -lunp | grep 27015 || true
echo "RCON password saved to ~/gmod-server/rcon-password.txt"
