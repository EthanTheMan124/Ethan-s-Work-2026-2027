#!/usr/bin/env python3
import subprocess
print("Content-Type: text/html\n")
def to_bytes(s):
    mult = {"K":1024,"M":1024**2,"G":1024**3,"T":1024**4}
    try:
        return float(s[:-1])*mult.get(s[-1],1) if s[-1] in mult else float(s)
    except Exception:
        return 0
entries = []
try:
    out = subprocess.run(["sudo", "/usr/local/bin/all-usage"], capture_output=True, text=True, timeout=120).stdout
    for line in out.strip().splitlines():
        u, s = line.split()
        entries.append((u, s, to_bytes(s)))
except Exception:
    pass
entries.sort(key=lambda e: -e[2])
mx = max((e[2] for e in entries), default=1) or 1
rows = ""
for u, s, b in entries:
    pct = max(1, round(b/mx*100)) if b else 0
    rows += f'<div class="row"><div class="top"><span class="name">{u}</span><span class="size">{s}</span></div><div class="bar"><div class="fill" style="width:{pct}%"></div></div></div>'
def df_row(path):
    out = subprocess.run(["df", "-h", path], capture_output=True, text=True).stdout.splitlines()
    return out[1].split() if len(out) > 1 else ["?"]*5
t = df_row("/mnt/storage")
t2 = df_row("/mnt/storage2")
used_pct = t[4].rstrip("%") if len(t) > 4 else "0"
used2_pct = t2[4].rstrip("%") if len(t2) > 4 else "0"
print(f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>Storage usage</title>
<style>body{{font-family:system-ui,sans-serif;background:#0f172a;color:#e2e8f0;display:flex;justify-content:center;padding:3rem 1rem}}
.card{{background:#1e293b;padding:2rem;border-radius:16px;max-width:560px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.4)}}
h1{{margin:0 0 .3rem}}.sub{{color:#94a3b8;margin:0 0 1.5rem}}
.row{{margin:1rem 0}}.top{{display:flex;justify-content:space-between;margin-bottom:.35rem}}
.name{{font-weight:600}}.size{{color:#38bdf8;font-weight:600}}
.bar{{height:10px;background:#0f172a;border-radius:99px;overflow:hidden}}
.fill{{height:100%;background:linear-gradient(90deg,#38bdf8,#818cf8);border-radius:99px}}
.array .fill{{background:linear-gradient(90deg,#34d399,#38bdf8)}}
a{{color:#38bdf8}}</style></head><body><div class="card">
<h1>Storage usage</h1><p class="sub">Class NAS &middot; 5.5 TB RAID 0 + 1.7 TB storage2</p>
<div class="row array"><div class="top"><span class="name">Whole array</span><span class="size">{t[2]} / {t[1]} ({t[4]})</span></div>
<div class="bar"><div class="fill" style="width:{used_pct}%"></div></div></div>
<div class="row array"><div class="top"><span class="name">storage2</span><span class="size">{t2[2]} / {t2[1]} ({t2[4]})</span></div>
<div class="bar"><div class="fill" style="width:{used2_pct}%"></div></div></div>
{rows}
<p><a href="/">Back</a></p></div></body></html>""")
