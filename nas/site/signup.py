#!/usr/bin/env python3
import os, subprocess, sys, urllib.parse, re
print("Content-Type: text/html\n")
length = int(os.environ.get("CONTENT_LENGTH", 0) or 0)
msg = ""
if length:
    data = urllib.parse.parse_qs(sys.stdin.read(length))
    user = data.get("user", [""])[0].strip().lower()
    pw = data.get("pw", [""])[0]
    if not re.fullmatch(r"[a-z][a-z0-9_-]{2,20}", user):
        msg = "Username must be 3-21 chars: lowercase letters, numbers, - or _."
    elif len(pw) < 6:
        msg = "Password must be at least 6 characters."
    elif os.path.exists(f"/mnt/storage/users/{user}"):
        msg = "That username is taken."
    else:
        p = subprocess.run(["sudo", "/usr/local/bin/create-storage-user", user], input=f"{pw}\n{pw}\n", text=True, capture_output=True)
        msg = f"Account created. Connect to \\\\<NAS_IP>\\storage as {user}." if p.returncode == 0 else "Signup failed."
print(f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>Sign up</title>
<style>body{{font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;justify-content:center;padding:3rem 1rem}}
.card{{background:#1e293b;padding:2rem;border-radius:16px;max-width:520px;width:100%}}
label{{display:block;margin:.8rem 0 .3rem;color:#94a3b8}}input{{width:100%;padding:.6rem;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#e2e8f0;box-sizing:border-box}}
button{{margin-top:1.2rem;width:100%;background:#38bdf8;color:#082f49;padding:.7rem;border:0;border-radius:8px;font-weight:600;cursor:pointer}}
code{{background:#0f172a;padding:.2rem .5rem;border-radius:6px}}.msg{{color:#fbbf24}}a{{color:#38bdf8}}</style></head>
<body><div class="card"><h1>Class Storage signup</h1>
<p>Free private folder on the class NAS (5.5 TB shared). Only you can see your files.</p>
<h3>How to use it</h3><ol>
<li>Sign up below.</li>
<li>On a classroom PC, open File Explorer and type <code>\\\\<NAS_IP>\\storage</code> in the address bar.</li>
<li>Log in with your username and password. Your private folder opens.</li>
<li>Drag files in and out like a normal folder.</li></ol>
<p>Classroom network only. No backup: if a drive dies, files are gone, so don't keep your only copy here.</p>
<p class="msg">{msg}</p>
<form method="post"><label>Username</label><input name="user">
<label>Password</label><input name="pw" type="password">
<button type="submit">Create account</button></form>
<p><a href="/">Back</a> · <a href="/changepw.py">Change password</a></p>
</div></body></html>""")
