# Class Game Servers — How to Join

Both servers are on the classroom network only. You have to be at school and on the class network to connect — they won't work from home.

**Password for both servers:** `<CLASS_PASSWORD>`

---

## Luanti (free for everyone)

A Minecraft-style survival world (VoxeLibre). No account or purchase needed.

1. Download Luanti from the official page: https://www.luanti.org/en/downloads/
   - Use the **Windows 64-bit installer**, or
   - If you can't install software, get the **portable 64-bit ZIP**, extract it, and run `luanti.exe` from the `bin` folder.
2. Open Luanti and go to **Join Game**.
3. Enter:
   - **Address:** `<NAS_IP>`
   - **Port:** `30000`
   - **Name:** pick your own name
   - **Password:** `<CLASS_PASSWORD>`
4. After you join the first time, set your own password so nobody else can use your name: type `/setpassword` in chat and follow the prompt.

It's survival mode — hunger, mobs, mining, crafting, the works.

---

## Garry's Mod Sandbox (if you own GMod)

Sandbox on gm_construct, 16 slots.

**Easy way:**
1. Launch Garry's Mod.
2. Click **Find Multiplayer Game**.
3. Go to the **Local Network** tab and refresh.
4. Double-click **Class GMod Sandbox** and enter the password `<CLASS_PASSWORD>`.

**Console way** (if it doesn't show in the list):
1. Options → Keyboard → Advanced → check **Enable Developer Console**.
2. Press `~` and type these as **two separate lines**, pressing Enter after each one:

```
password <CLASS_PASSWORD>
connect <NAS_IP>:27015
```

Don't put them on one line — that just sets a wrong password and never connects.

---

## If it won't connect

- Make sure you're on the classroom network, not a phone hotspot or guest Wi-Fi.
- Double-check the address and port — Luanti is `30000`, GMod is `27015`.
- If the server PC was just turned on, give it a minute; both servers start automatically.
- Still stuck? Ask Ethan.
