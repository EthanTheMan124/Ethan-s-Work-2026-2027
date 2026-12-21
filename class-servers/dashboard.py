#!/usr/bin/env python3
"""Class game-server dashboard. LAN read-only; Minecraft console localhost/Tailscale only.
RCON password is read server-side and never sent to clients."""
import json, os, re, socket, struct, subprocess, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from datetime import datetime

LAN_IP = "10.12.12.171"
PORT = 8080
HOME = os.path.expanduser("~")
_cache = {"t": 0, "data": None}
_lock = threading.Lock()

def allowed(ip):
    return ip.startswith(("127.", "10.", "192.168.", "172.16.", "172.17.", "172.18.", "172.19.",
                          "172.20.", "172.21.", "172.22.", "172.23.", "172.24.", "172.25.",
                          "172.26.", "172.27.", "172.28.", "172.29.", "172.30.", "172.31.", "100."))
def can_console(ip):
    return ip.startswith("127.") or ip.startswith("100.")  # monitor itself + Tailscale only

# ---------- Minecraft RCON ----------
def _pkt(i, t, body):
    b = body.encode() + b"\x00\x00"
    return struct.pack("<iii", len(b) + 8, i, t) + b
def _recvn(s, n):
    d = b""
    while len(d) < n:
        c = s.recv(n - len(d))
        if not c: raise ConnectionError("closed")
        d += c
    return d
def _read_pkt(s):
    ln = struct.unpack("<i", _recvn(s, 4))[0]
    data = _recvn(s, ln)
    i, t = struct.unpack("<ii", data[:8])
    return i, t, data[8:-2].decode(errors="replace")
def rcon(cmds):
    pw = open(os.path.join(HOME, "minecraft-paper/rcon-password.txt")).read().strip()
    t0 = time.time()
    s = socket.create_connection((LAN_IP, 25575), timeout=4)
    s.sendall(_pkt(1, 3, pw))
    i, _, _ = _read_pkt(s)
    if i == -1: raise ConnectionError("RCON auth failed")
    out = []
    for c in cmds:
        s.sendall(_pkt(2, 2, c)); s.settimeout(2); body = ""
        try:
            while True:
                _, _, b = _read_pkt(s); body += b
                if len(b) < 4000: break
        except socket.timeout:
            pass
        out.append(re.sub(r"§.", "", body).strip())
    s.close()
    return out, round((time.time() - t0) * 1000)

def mc_status():
    d = {"name": "Minecraft", "sub": "Paper 1.16.5", "addr": f"{LAN_IP}:25566", "icon": "⛏"}
    try:
        (lst, tps), ping = rcon(["list", "tps"])
        m = re.search(r"(\d+) of a max of (\d+).*?:\s*(.*)", lst, re.S)
        d.update(online=True, ping=ping,
                 players=int(m.group(1)) if m else None,
                 max=int(m.group(2)) if m else None,
                 names=[n.strip() for n in m.group(3).split(",") if n.strip()] if m else [],
                 detail=tps.replace("TPS from last 1m, 5m, 15m: ", "TPS "))
    except Exception as e:
        d.update(online=False, detail=str(e))
    return d

# ---------- GMod A2S ----------
def a2s(payload, challenge_req):
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.settimeout(2.5)
    t0 = time.time()
    s.sendto(payload, (LAN_IP, 27015)); data = s.recv(8192)
    if data[4:5] == b"A":  # challenge
        chal = data[5:9]
        s.sendto(challenge_req(chal), (LAN_IP, 27015)); data = s.recv(8192)
    return data, round((time.time() - t0) * 1000)
def cstr(d, i):
    j = d.index(b"\x00", i); return d[i:j].decode(errors="replace"), j + 1
def gmod_status():
    d = {"name": "Garry's Mod", "sub": "Sandbox", "addr": f"{LAN_IP}:27015", "icon": "🔫"}
    try:
        data, ping = a2s(b"\xff\xff\xff\xffTSource Engine Query\x00",
                         lambda c: b"\xff\xff\xff\xffTSource Engine Query\x00" + c)
        i = 6  # header + type + protocol
        name, i = cstr(data, i); mapname, i = cstr(data, i)
        _f, i = cstr(data, i); _g, i = cstr(data, i)
        i += 2  # app id
        players, maxp = data[i], data[i + 1]
        names = []
        try:
            pd, _ = a2s(b"\xff\xff\xff\xffU\xff\xff\xff\xff",
                        lambda c: b"\xff\xff\xff\xffU" + c)
            n = pd[5]; i = 6
            for _ in range(n):
                i += 1; nm, i = cstr(pd, i); i += 8
                if nm: names.append(nm)
        except Exception:
            pass
        d.update(online=True, ping=ping, players=players, max=maxp, names=names,
                 detail=f"{name} · {mapname}")
    except Exception as e:
        d.update(online=False, detail=str(e))
    return d

# ---------- Halo GameSpy ----------
def halo_status():
    d = {"name": "Halo CE", "sub": "Team Slayer", "addr": f"{LAN_IP}:2302", "icon": "🪖"}
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.settimeout(2.5)
        t0 = time.time(); s.sendto(b"\\status\\", (LAN_IP, 2302))
        raw = s.recv(8192).decode(errors="replace")
        ping = round((time.time() - t0) * 1000)
        parts = raw.strip("\\").split("\\")
        kv = dict(zip(parts[::2], parts[1::2]))
        names = []
        for i in range(int(kv.get("numplayers", 0))):
            nm = kv.get(f"player_{i}", "")
            p = kv.get(f"ping_{i}", "")
            if nm: names.append(nm + (f" ({p} ms)" if p else ""))
        d.update(online=True, ping=ping, players=int(kv.get("numplayers", 0)),
                 max=int(kv.get("maxplayers", 16)), names=names,
                 detail=f"{kv.get('hostname','')} · {kv.get('mapname','')} · {kv.get('gametype','')}")
    except Exception as e:
        d.update(online=False, detail=str(e))
    return d

# ---------- Luanti ----------
def luanti_status():
    d = {"name": "Luanti", "sub": "VoxeLibre", "addr": f"{LAN_IP}:30000 (UDP)", "icon": "🧱"}
    try:
        st = subprocess.run(["docker", "inspect", "-f", "{{.State.Status}}",
                             "luanti-luanti_server-1"], capture_output=True, text=True, timeout=5)
        if st.stdout.strip() != "running":
            d.update(online=False, detail=st.stdout.strip() or "container not running"); return d
        # Replay join/leave lines to estimate who's on (no query protocol available)
        logs = subprocess.run(["docker", "logs", "luanti-luanti_server-1"],
                              capture_output=True, text=True, timeout=10).stdout
        on = set()
        for line in logs.splitlines():
            m = re.search(r": ([A-Za-z0-9_\-]+) joins game", line)
            if m: on.add(m.group(1))
            m = re.search(r": ([A-Za-z0-9_\-]+) (?:leaves game|times out)", line)
            if m: on.discard(m.group(1))
        d.update(online=True, ping=None, players=len(on), max=30, names=sorted(on),
                 detail="Class VoxeLibre · player count from join/leave log")
    except Exception as e:
        d.update(online=False, detail=str(e))
    return d

def system_info():
    try: up = float(open("/proc/uptime").read().split()[0])
    except Exception: up = 0
    days, rem = divmod(int(up), 86400); hrs, rem = divmod(rem, 3600); mins = rem // 60
    mem = {}
    try:
        for line in open("/proc/meminfo"):
            k, v = line.split(":"); mem[k] = int(v.split()[0])
    except Exception: pass
    return {"uptime": f"{days}d {hrs}h {mins}m",
            "load": [round(x, 2) for x in os.getloadavg()],
            "ram_used_gb": round((mem.get("MemTotal", 0) - mem.get("MemAvailable", 0)) / 1048576, 1),
            "ram_total_gb": round(mem.get("MemTotal", 0) / 1048576, 1)}

def get_status():
    with _lock:
        if time.time() - _cache["t"] < 3 and _cache["data"]:
            return _cache["data"]
        servers = [mc_status(), luanti_status(), gmod_status(), halo_status()]
        data = {"servers": servers, "system": system_info(),
                "time": datetime.now().strftime("%I:%M:%S %p"),
                "total_players": sum(s.get("players") or 0 for s in servers)}
        _cache.update(t=time.time(), data=data)
        return data

def mc_log(n=80):
    try:
        lines = [l for l in open(os.path.join(HOME, "minecraft-paper/logs/latest.log"),
                     errors="replace").read().splitlines() if "RCON Client" not in l]
        return [re.sub(r"\x1b\[[0-9;]*m", "", re.sub(r"§.", "", l)) for l in lines[-n:]]
    except Exception as e:
        return [f"(log unavailable: {e})"]

def announcement():
    """Instructor announcement from ~/dashboard/announcement.txt (empty if missing/blank).
    Returned raw in JSON; the page HTML-escapes every part before inserting it
    (URLs get a big-font span), so HTML in the file is never interpreted."""
    try:
        return open(os.path.join(HOME, "dashboard/announcement.txt"),
                    errors="replace").read().strip()[:4000]
    except Exception:
        return ""

PAGE = """<!doctype html><html><head><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1">
<title>Class Game Servers</title><style>
*{box-sizing:border-box}body{margin:0;background:#0b0f17;color:#e8eef7;font-family:system-ui,Segoe UI,Roboto,sans-serif;padding:16px 22px}
header{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px}
h1{margin:0;font-size:clamp(28px,4vw,46px)} .clock{font-size:clamp(20px,3vw,34px);color:#8fb7ff;font-variant-numeric:tabular-nums}
.sub{color:#93a4bb;margin:2px 0 12px;font-size:18px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px}
.card{background:#141c2b;border:1px solid #263650;border-radius:16px;padding:15px 18px}
.card h2{margin:0;font-size:28px}.game{color:#93a4bb}
.dot{display:inline-block;width:14px;height:14px;border-radius:50%;background:#37d67a;margin-right:8px}
.off .dot{background:#e5484d}.off{opacity:.65}
.big{font-size:46px;font-weight:800;margin:6px 0 2px;line-height:1.1}.big small{font-size:22px;color:#93a4bb;font-weight:600}
.meta{color:#b9c7da;line-height:1.55;font-size:17px;word-break:break-word}
.names{margin-top:8px}.chip{display:inline-block;background:#1e2c44;border-radius:999px;padding:3px 12px;margin:2px 4px 2px 0}
.console{margin-top:14px;background:#0e1420;border:1px solid #263650;border-radius:16px;padding:13px 16px}
.console h2{margin:0 0 8px;font-size:24px}
#log{background:#05080e;border-radius:10px;padding:12px;height:clamp(105px,18vh,200px);overflow:auto;font:14px/1.45 ui-monospace,Consolas,monospace;white-space:pre-wrap}
.row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
input{flex:1;min-width:220px;background:#05080e;color:#e8eef7;border:1px solid #33507c;border-radius:10px;padding:11px;font:16px ui-monospace,monospace}
button{background:#2456a6;color:#fff;border:0;border-radius:10px;padding:11px 20px;font-size:16px;cursor:pointer}
button:hover{background:#2f6bd0}.quick{background:#1e2c44}
footer{color:#7186a3;margin-top:10px;font-size:15px}
.join{overflow:hidden;margin-top:11px;background:#0e2a4a;border:2px solid #2f6bd0;border-radius:12px;padding:9px 13px 11px}
.joinLabel{display:block;font-size:13px;font-weight:800;letter-spacing:2.5px;color:#8fb7ff}
.joinAddr{font:800 clamp(20px,1.62vw,32px)/1.18 ui-monospace,Consolas,monospace;color:#fff;letter-spacing:-.5px;white-space:nowrap}
.joinAddr .proto{font-size:.52em;font-weight:700;color:#8fb7ff;letter-spacing:0}
.off .join{border-color:#3a4a63;background:#141c2b}
.announce{margin-top:14px;background:#191407;border:2px solid #e3b341;border-radius:16px;padding:13px 18px 15px;min-height:96px}
.announce h2{margin:0;font-size:25px;color:#ffd166;display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px}
.announce .hint{font:14px ui-monospace,Consolas,monospace;color:#a08c5a;font-weight:400}
#announceText{margin-top:6px;font-size:clamp(22px,1.7vw,32px);line-height:1.35;white-space:pre-wrap;word-break:break-word;max-height:17vh;overflow:auto}
#announceText.empty{color:#93a4bb;font-style:italic;font-size:20px}
.announceUrl{display:block;text-align:center;margin-top:2px;font:800 clamp(40px,4vw,76px)/1.1 ui-monospace,Consolas,monospace;color:#fff;letter-spacing:-1px;white-space:nowrap}
</style></head><body>
<header><h1>🎮 Class Game Servers</h1><div class=clock id=clock></div></header>
<div class=sub id=summary>Loading…</div>
<div class=grid id=grid></div>
<section class=announce id=announceBox aria-label="Instructor announcements">
<h2>📢 Instructor announcements <span class=hint>edit ~/dashboard/announcement.txt</span></h2>
<div id=announceText class=empty>Instructor space — edit ~/dashboard/announcement.txt</div>
</section>
<div class=console id=consoleBox>
<h2>⛏ Minecraft console</h2>
<div id=log>Loading log…</div>
<div class=row id=cmdRow>
<input id=cmd placeholder="Type a Minecraft command…  (e.g. say hello, list, time set day)" autocomplete=off>
<button onclick=send()>Send</button>
<button class=quick onclick=quick('list')>list</button>
<button class=quick onclick=quick('tps')>tps</button>
<button class=quick onclick=quick('save-all')>save-all</button>
</div>
<div class=meta id=consoleNote></div>
</div>
<footer id=foot></footer>
<script>
let canConsole=false;
const JOIN_FALLBACK={'Minecraft':'10.12.12.171:25566','Luanti':'10.12.12.171:30000 (UDP)',"Garry's Mod":'10.12.12.171:27015','Halo CE':'10.12.12.171:2302'};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function refresh(){
 try{
  const r=await fetch('/api/status'); const d=await r.json(); canConsole=d.can_console;
  document.getElementById('clock').textContent=d.time;
  document.getElementById('summary').textContent=
    d.total_players+' player'+(d.total_players==1?'':'s')+' online across all servers · join page: http://10.12.12.171/';
  document.getElementById('grid').innerHTML=d.servers.map(s=>{
    const addr=s.addr||JOIN_FALLBACK[s.name]||'';
    const sp=addr.indexOf(' '), main=sp<0?addr:addr.slice(0,sp), proto=sp<0?'':addr.slice(sp+1);
    return `
   <div class="card ${s.online?'':'off'}">
    <h2><span class=dot></span>${s.icon} ${esc(s.name)}</h2>
    <div class=game>${esc(s.sub)}</div>
    <div class=join><span class=joinLabel>▶ JOIN AT</span><span class=joinAddr>${esc(main)}${proto?' <span class=proto>'+esc(proto)+'</span>':''}</span></div>
    <div class=big>${s.online?(s.players??'?'):'—'}<small> / ${s.max??'?'} players</small></div>
    <div class=meta>${s.online?'🟢 Online':'🔴 Offline'}${s.ping!=null?' · ping '+s.ping+' ms':''}<br>${esc(s.detail||'')}</div>
    <div class=names>${(s.names||[]).map(n=>'<span class=chip>'+esc(n)+'</span>').join('')}</div>
   </div>`;}).join('');
  const ann=(d.announcement||'').trim(), annEl=document.getElementById('announceText');
  if(ann){
   // Escape everything; URLs alone get the big billboard span (trailing punctuation stays normal size).
   annEl.innerHTML=ann.split(/(https?:\\/\\/[^\\s]+)/g).map(part=>{
    const m=part.match(/^(https?:\\/\\/[^\\s]*?)([.,;:!?)\\]]*)$/);
    return m?'<span class=announceUrl>'+esc(m[1])+'</span>'+esc(m[2]):esc(part);
   }).join('');
  }else{
   annEl.textContent='Instructor space — edit ~/dashboard/announcement.txt';
  }
  annEl.classList.toggle('empty',!ann);
  const sys=d.system;
  document.getElementById('foot').textContent=
   `Server PC up ${sys.uptime} · load ${sys.load.join(' / ')} · RAM ${sys.ram_used_gb} / ${sys.ram_total_gb} GB · auto-refreshes every 5s`;
  document.getElementById('cmdRow').style.display=canConsole?'flex':'none';
  document.getElementById('consoleNote').textContent=canConsole?'':
   'Console commands work on the server monitor itself (and over Tailscale) — this view is read-only.';
  if(canConsole) refreshLog();
  else document.getElementById('log').textContent='(log hidden on LAN view)';
 }catch(e){document.getElementById('summary').textContent='Dashboard unreachable — retrying…';}
}
async function refreshLog(){
 try{const r=await fetch('/api/log');const d=await r.json();const el=document.getElementById('log');
  const atBottom=el.scrollHeight-el.scrollTop-el.clientHeight<60;
  el.textContent=d.lines.join('\\n'); if(atBottom) el.scrollTop=el.scrollHeight;}catch(e){}
}
async function send(){
 const inp=document.getElementById('cmd'); const cmd=inp.value.trim(); if(!cmd)return;
 inp.value=''; await post(cmd);
}
async function quick(c){await post(c);}
async function post(cmd){
 const el=document.getElementById('log'); el.textContent+='\\n> '+cmd; el.scrollTop=el.scrollHeight;
 try{const r=await fetch('/api/console',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({cmd})}); const d=await r.json();
  el.textContent+='\\n'+(d.output||d.error||'(no output)');}
 catch(e){el.textContent+='\\n(error: '+e+')';}
 el.scrollTop=el.scrollHeight; setTimeout(refresh,800);
}
document.getElementById('cmd').addEventListener('keydown',e=>{if(e.key==='Enter')send();});
refresh(); setInterval(refresh,5000);
</script></body></html>"""

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, code, body, ctype="application/json"):
        b = body if isinstance(body, bytes) else body.encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        ip = self.client_address[0]
        if not allowed(ip): return self._send(403, '{"error":"LAN only"}')
        if self.path == "/":
            return self._send(200, PAGE, "text/html; charset=utf-8")
        if self.path == "/api/status":
            d = dict(get_status()); d["can_console"] = can_console(ip)
            d["announcement"] = announcement()
            return self._send(200, json.dumps(d))
        if self.path == "/api/log":
            if not can_console(ip): return self._send(403, '{"error":"console is local/Tailscale only"}')
            return self._send(200, json.dumps({"lines": mc_log()}))
        return self._send(404, '{"error":"not found"}')
    def do_POST(self):
        ip = self.client_address[0]
        if self.path != "/api/console": return self._send(404, '{"error":"not found"}')
        if not can_console(ip):
            return self._send(403, json.dumps({"error": "Console commands only work on the server monitor or over Tailscale."}))
        try:
            n = int(self.headers.get("Content-Length", 0))
            cmd = json.loads(self.rfile.read(n)).get("cmd", "").strip()[:300]
            if not cmd: return self._send(400, '{"error":"empty command"}')
            print(f"[{datetime.now():%F %T}] console from {ip}: {cmd}", flush=True)
            (out,), _ = rcon([cmd.lstrip("/")])
            _cache["t"] = 0
            return self._send(200, json.dumps({"output": out or "(no output)"}))
        except Exception as e:
            return self._send(500, json.dumps({"error": str(e)}))

if __name__ == "__main__":
    print(f"dashboard on 0.0.0.0:{PORT} (private IPs only)", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), H).serve_forever()
