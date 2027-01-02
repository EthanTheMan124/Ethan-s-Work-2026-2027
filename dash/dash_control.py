#!/usr/bin/env python3
"""Dash control service: powers the real action buttons on Ethan's Muse Dash
server copy (whitelaptop). Listens on 127.0.0.1:8099 only; nginx proxies
/dash/api/ to it behind the dash's basic auth.

Endpoints:
  GET  /dash/api/status
  GET  /dash/api/tailscale       (tailnet devices online/offline, 30s cache)
  GET  /dash/api/honey-history   (recorded honey totals, 15-min points, 90 days)
  POST /dash/api/mc/paper/start|stop
  POST /dash/api/mc/fabric/start|stop
  POST /dash/api/macro/restart        (?dry=1 validates without launching)
POSTs must carry the header X-Dash: 1 (set by dash-actions.js).
"""
import json
import os
import re
import subprocess
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VICTUS = "<TAILSCALE_IP>"  # macro-pc tailnet address
SSH = [
    "ssh", "-i", "/home/ethantheman/.ssh/dash_victus",
    "-o", "BatchMode=yes", "-o", "ConnectTimeout=10",
    "-o", "StrictHostKeyChecking=accept-new",
    "-o", "UserKnownHostsFile=/home/ethantheman/.ssh/dash_known_hosts",
    "ethan@" + VICTUS,
]
DAEMON = "http://127.0.0.1:5001"

state = {"macro": {"status": "unknown", "total": None, "rate_per_min": None,
                   "checked_at": None, "processes": None},
         "samples": []}
lock = threading.Lock()

HISTORY_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                            "honey-history.json")
HISTORY_KEEP_SECS = 90 * 86400
HISTORY_EVERY_SECS = 900
history = []
history_lock = threading.Lock()


def load_history():
    global history
    try:
        with open(HISTORY_PATH) as f:
            history = [[int(t), int(v)] for t, v in json.load(f)]
    except Exception:
        history = []


def record_history(total):
    """Append a honey total point every 15 min; prune to 90 days."""
    if total is None:
        return
    now = int(time.time())
    with history_lock:
        if history and now - history[-1][0] < HISTORY_EVERY_SECS:
            return
        history.append([now, int(total)])
        cutoff = now - HISTORY_KEEP_SECS
        while history and history[0][0] < cutoff:
            history.pop(0)
        try:
            tmp = HISTORY_PATH + ".tmp"
            with open(tmp, "w") as f:
                json.dump(history, f)
            os.replace(tmp, HISTORY_PATH)
        except Exception:
            pass

PS_READ = r"""
"roblox: " + @(Get-Process RobloxPlayerBeta -ErrorAction SilentlyContinue).Count + " macro: " + @(Get-Process 'Revolution Macro' -ErrorAction SilentlyContinue).Count
$log = Get-ChildItem 'C:\Users\Ethan\Downloads\logs\*.log' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$tail = Get-Content $log.FullName -Tail 3000 -ErrorAction SilentlyContinue | Out-String
$hm = [regex]::Matches($tail, 'Detected Honey: ([\d,]+)')
"Detected Honey: " + $hm[$hm.Count - 1].Groups[1].Value
$sm = [regex]::Matches($tail, 'session=([\d,]+)')
"session: " + $sm[$sm.Count - 1].Groups[1].Value
"""

PS_STOP = r"""
Stop-Process -Name 'Revolution Macro' -Force -ErrorAction SilentlyContinue
Stop-Process -Name RobloxPlayerBeta -Force -ErrorAction SilentlyContinue
Stop-Process -Name Bloxstrap -Force -ErrorAction SilentlyContinue
"killed"
"""

SCHTASKS_CREATE = ('schtasks /create /tn StartRevolution /tr "powershell -NoProfile '
                   '-ExecutionPolicy Bypass -File C:\\Users\\Ethan\\Downloads\\start-revolution.ps1" '
                   '/sc once /st 23:59 /it /f')


def ssh_ps(script, timeout=45):
    p = subprocess.run(SSH + ["powershell", "-NoProfile", "-Command", "-"],
                       input=script.encode(), capture_output=True, timeout=timeout)
    return p.stdout.decode(errors="replace")


def ssh_cmd(command, timeout=45):
    p = subprocess.run(SSH + [command], capture_output=True, timeout=timeout)
    return p.stdout.decode(errors="replace") + p.stderr.decode(errors="replace")


def poll_macro():
    while True:
        try:
            out = ssh_ps(PS_READ)
            m = re.search(r"roblox: (\d+) macro: (\d+)", out)
            h = re.search(r"Detected Honey: ([\d,]+)", out)
            sg = re.search(r"session: ([\d,]+)", out)
            session_gain = int(sg.group(1).replace(",", "")) if sg else None
            total = int(h.group(1).replace(",", "")) if h else None
            procs = (int(m.group(1)), int(m.group(2))) if m else (0, 0)
            now = time.time()
            rate = None
            with lock:
                state["samples"].append((now, total))
                state["samples"] = state["samples"][-6:]
                for (t0, v0) in state["samples"]:
                    if v0 is not None and total is not None and now - t0 >= 90:
                        rate = (total - v0) / ((now - t0) / 60.0)
                        break
                if procs[0] == 0 and procs[1] == 0:
                    status = "stopped"
                elif total is None:
                    status = "starting"
                elif rate is None:
                    status = "running"
                elif rate > 20000000:
                    status = "farming"
                elif rate > 0:
                    status = "crawling"
                else:
                    status = "stalled"
                state["macro"] = {
                    "status": status, "total": total,
                    "session_gain": session_gain,
                    "rate_per_min": int(rate) if rate is not None else None,
                    "checked_at": now,
                    "processes": {"roblox": procs[0], "macro": procs[1]},
                }
            record_history(total)
        except Exception as e:
            with lock:
                state["macro"] = {"status": "unreachable", "total": None,
                                  "rate_per_min": None, "checked_at": time.time(),
                                  "processes": None, "error": str(e)[:120]}
        time.sleep(60)


def daemon(path, timeout=10):
    with urllib.request.urlopen(DAEMON + path, timeout=timeout) as r:
        return json.loads(r.read().decode())


def mc_status(server):
    try:
        st = daemon("/status?server=" + server)
        pl = daemon("/players?server=" + server)
        return {"online": bool(st.get("online")), "players": pl.get("players"),
                "cpu": st.get("cpu"), "ram": st.get("ram")}
    except Exception as e:
        return {"online": False, "error": str(e)[:120]}


def mc_action(server, action):
    daemon("/" + action + "?server=" + server, timeout=30)
    want_online = (action == "start")
    deadline = time.time() + (30 if want_online else 20)
    cur = mc_status(server)
    while cur["online"] != want_online and time.time() < deadline:
        time.sleep(2)
        cur = mc_status(server)
    return cur


def macro_restart(dry=False):
    if dry:
        out = ssh_ps('"reachable"', timeout=20)
        return {"ok": True, "dry": True,
                "note": "Victus reachable; kill and launch steps skipped in dry mode."}
    ssh_ps(PS_STOP)
    time.sleep(3)
    ssh_cmd(SCHTASKS_CREATE)
    ssh_cmd("schtasks /run /tn StartRevolution")
    ssh_cmd("schtasks /delete /tn StartRevolution /f")
    with lock:
        state["samples"] = []
        state["macro"] = {"status": "starting", "total": None,
                           "rate_per_min": None, "checked_at": time.time(),
                           "processes": None}
    return {"ok": True, "note": "Macro relaunching; give it a minute to load in."}


def macro_stop(dry=False):
    if dry:
        ssh_ps('"reachable"', timeout=20)
        return {"ok": True, "dry": True,
                "note": "Victus reachable; kill step skipped in dry mode."}
    ssh_ps(PS_STOP)
    with lock:
        last_total = state["macro"].get("total")
        state["samples"] = []
        state["macro"] = {"status": "stopped", "total": last_total,
                          "session_gain": None, "rate_per_min": None,
                          "checked_at": time.time(),
                          "processes": {"roblox": 0, "macro": 0}}
    return {"ok": True, "note": "Macro and Roblox closed."}


REQ_FILE = "/home/ethantheman/dash-control/requests.json"
req_lock = threading.Lock()
requests_store = []


def load_requests():
    global requests_store
    try:
        with open(REQ_FILE) as f:
            requests_store = json.load(f)
    except Exception:
        requests_store = []


def save_requests():
    tmp = REQ_FILE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(requests_store, f)
    os.replace(tmp, REQ_FILE)


def add_request(text):
    with req_lock:
        entry = {"id": int(time.time() * 1000), "ts": time.time(),
                 "text": text, "done": False}
        requests_store.append(entry)
        save_requests()
        return entry


def ack_request(rid):
    with req_lock:
        for r in requests_store:
            if r["id"] == rid:
                r["done"] = True
        save_requests()


def open_requests():
    with req_lock:
        return [dict(r) for r in requests_store if not r["done"]]


TS_CACHE_SECS = 30
ts_cache = {"at": 0.0, "payload": None}
ts_lock = threading.Lock()


def tailscale_status():
    """Tailnet device list from `tailscale status --json`, cached 30s.

    Names + online state + last-seen only; no IPs, keys, or endpoints.
    Served only through nginx behind the dash basic auth.
    """
    now = time.time()
    with ts_lock:
        if ts_cache["payload"] is not None and now - ts_cache["at"] < TS_CACHE_SECS:
            return ts_cache["payload"]
    p = subprocess.run(["tailscale", "status", "--json"],
                       capture_output=True, timeout=10)
    if p.returncode != 0:
        raise RuntimeError("tailscale status failed")
    data = json.loads(p.stdout.decode())

    def device(node, is_self=False):
        dns = (node.get("DNSName") or "").split(".")[0]
        last = node.get("LastSeen") or ""
        if last.startswith("0001-"):
            last = None
        return {"name": dns or node.get("HostName") or "unknown",
                "os": node.get("OS") or "",
                "online": bool(node.get("Online")),
                "lastSeen": last,
                "self": is_self}

    devices = []
    if data.get("Self"):
        devices.append(device(data["Self"], is_self=True))
    for peer in (data.get("Peer") or {}).values():
        devices.append(device(peer))
    devices.sort(key=lambda d: (not d["online"], d["name"].lower()))
    payload = {"devices": devices,
               "online": sum(1 for d in devices if d["online"]),
               "total": len(devices),
               "at": now}
    with ts_lock:
        ts_cache["at"] = now
        ts_cache["payload"] = payload
    return payload


def full_status():
    with lock:
        macro = dict(state["macro"])
    return {"mc": {"paper": mc_status("paper"), "fabric": mc_status("fabric")},
            "macro": macro, "at": time.time()}


class Handler(BaseHTTPRequestHandler):
    def _json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/dash/api/status":
            self._json(200, full_status())
        elif self.path == "/dash/api/tailscale":
            try:
                self._json(200, tailscale_status())
            except Exception as e:
                self._json(502, {"error": str(e)[:120], "devices": []})
        elif self.path == "/dash/api/honey-history":
            with history_lock:
                pts = list(history)
            self._json(200, {"points": pts})
        elif self.path == "/dash/api/requests":
            self._json(200, {"requests": open_requests()})
        else:
            self._json(404, {"error": "not found"})

    def _body_json(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
            return json.loads(self.rfile.read(n).decode() or "{}")
        except Exception:
            return {}

    def do_POST(self):
        if self.headers.get("X-Dash") != "1":
            self._json(403, {"error": "missing X-Dash header"})
            return
        try:
            m = re.fullmatch(r"/dash/api/mc/(paper|fabric)/(start|stop)", self.path)
            if m:
                self._json(200, {"ok": True, "server": m.group(1),
                                 "state": mc_action(m.group(1), m.group(2))})
                return
            if self.path in ("/dash/api/macro/restart", "/dash/api/macro/restart?dry=1"):
                self._json(200, macro_restart(dry=self.path.endswith("dry=1")))
                return
            if self.path in ("/dash/api/macro/stop", "/dash/api/macro/stop?dry=1"):
                self._json(200, macro_stop(dry=self.path.endswith("dry=1")))
                return
            if self.path == "/dash/api/request":
                text = str(self._body_json().get("text", "")).strip()[:2000]
                if not text:
                    self._json(400, {"error": "empty request"})
                    return
                entry = add_request(text)
                self._json(200, {"ok": True, "id": entry["id"]})
                return
            if self.path == "/dash/api/requests/ack":
                ack_request(int(self._body_json().get("id", 0)))
                self._json(200, {"ok": True})
                return
            self._json(404, {"error": "not found"})
        except Exception as e:
            self._json(500, {"error": str(e)[:200]})

    def log_message(self, fmt, *args):
        pass


if __name__ == "__main__":
    load_requests()
    load_history()
    threading.Thread(target=poll_macro, daemon=True).start()
    ThreadingHTTPServer(("127.0.0.1", 8099), Handler).serve_forever()
