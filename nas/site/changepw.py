#!/usr/bin/env python3
import os, subprocess, sys, urllib.parse
print("Content-Type: text/html\n")
length = int(os.environ.get("CONTENT_LENGTH", 0) or 0)
msg = ""
if length:
    data = urllib.parse.parse_qs(sys.stdin.read(length))
    user = data.get("user", [""])[0].strip()
    old = data.get("old", [""])[0]
    new = data.get("new", [""])[0]
    if not user or not old or not new:
        msg = "Fill in all fields."
    else:
        r = subprocess.run(["smbclient", "//<NAS_IP>/storage", "-U", f"{user}%{old}", "-c", "ls"], capture_output=True)
        if r.returncode != 0:
            msg = "Wrong username or current password."
        else:
            p = subprocess.run(["sudo", "/usr/local/bin/set-smb-pw", user], input=f"{new}\n{new}\n", text=True, capture_output=True)
            msg = "Password changed." if p.returncode == 0 else "Failed to change password."
print(f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>Change password</title>
<style>body{{font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;justify-content:center;padding:3rem 1rem}}
.card{{background:#1e293b;padding:2rem;border-radius:16px;max-width:420px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.4)}}
label{{display:block;margin:.8rem 0 .3rem;color:#94a3b8}}input{{width:100%;padding:.6rem;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#e2e8f0;box-sizing:border-box}}
button{{margin-top:1.2rem;width:100%;background:#38bdf8;color:#082f49;padding:.7rem;border:0;border-radius:8px;font-weight:600;cursor:pointer}}
.msg{{color:#fbbf24}}</style></head><body><div class="card">
<h1>Change password</h1><p class="msg">{msg}</p>
<form method="post"><label>Username</label><input name="user">
<label>Current password</label><input name="old" type="password">
<label>New password</label><input name="new" type="password">
<button type="submit">Change password</button></form></div></body></html>""")
