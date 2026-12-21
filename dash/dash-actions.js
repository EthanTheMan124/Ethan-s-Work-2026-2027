/* Real action buttons for the Muse Dash server copy (whitelaptop).
   Injected into /dash/index.html by the refresh sync. Intercepts the
   copy-request buttons for home controls and calls /dash/api/ instead.
   Publish/stats buttons keep their original copy behavior. */
(function () {
  var API = '/dash/api/';

  function fmtTotal(t) {
    if (t == null) return 'unknown';
    if (t >= 1e12) return (t / 1e12).toFixed(3) + 'T';
    if (t >= 1e9) return (t / 1e9).toFixed(1) + 'B';
    if (t >= 1e6) return (t / 1e6).toFixed(1) + 'M';
    return String(t);
  }

  function fmtRate(r) {
    if (r == null) return '';
    if (r >= 1e9) return '+' + (r / 1e9).toFixed(1) + 'B/min';
    if (r >= 1e6) return '+' + Math.round(r / 1e6) + 'M/min';
    return '+' + r + '/min';
  }

  var toastEl = null;
  function toast(msg, sticky) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);' +
        'background:#1c1c22;color:#f2f2f5;padding:10px 16px;border-radius:10px;' +
        'font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35);' +
        'z-index:9999;max-width:88vw;text-align:center;';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    if (!sticky) setTimeout(function () { toastEl.style.display = 'none'; }, 6000);
  }

  function call(method, path, body) {
    var opts = {
      method: method,
      headers: { 'X-Dash': '1' },
      credentials: 'same-origin'
    };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    return fetch(API + path, opts).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
        return j;
      });
    });
  }

  function sendRequest(text) {
    return call('POST', 'request', { text: text });
  }

  /* The page's data block: look up an action's request text by its label. */
  function requestForLabel(label) {
    try {
      var data = JSON.parse(document.getElementById('dash-data').textContent);
      var found = null;
      function walk(node) {
        if (!node || found) return;
        if (Array.isArray(node)) { node.forEach(walk); return; }
        if (typeof node === 'object') {
          if (node.label === label && node.request) { found = node.request; return; }
          Object.keys(node).forEach(function (k) { walk(node[k]); });
        }
      }
      walk(data);
      return found || label;
    } catch (e) {
      return label;
    }
  }

  function sendActionByLabel(label) {
    toast('Sending to Muse...', true);
    return sendRequest(requestForLabel(label)).then(function () {
      toast('Sent to Muse. It will land in your chat within about a minute.');
    });
  }

  function describeMacro(st) {
    var m = st.macro || {};
    var s = '';
    if (m.status === 'farming') s = 'Macro is farming: ' + fmtTotal(m.total) + (m.rate_per_min ? ' (' + fmtRate(m.rate_per_min) + ')' : '');
    else if (m.status === 'stopped') s = 'Macro is stopped. Last honey total: ' + fmtTotal(m.total) + '.';
    else if (m.status === 'stalled') s = 'Macro is running but the honey total is not moving. Last: ' + fmtTotal(m.total) + '.';
    else if (m.status === 'crawling') s = 'Macro is crawling, gaining very slowly. Total: ' + fmtTotal(m.total) + '.';
    else if (m.status === 'starting') s = 'Macro is starting up. Total so far: ' + fmtTotal(m.total) + '.';
    else if (m.status === 'unreachable') return 'The-Victorus is unreachable right now.';
    else s = 'Macro status: ' + m.status + '. Total: ' + fmtTotal(m.total) + '.';
    if (m.session_gain != null && m.status !== 'stopped') s += ' Session: +' + fmtTotal(m.session_gain) + '.';
    return s;
  }

  function mcLine(name, state) {
    if (!state) return name + ': no answer.';
    return state.online ? (name + ' is online (' + (state.players || 'players unknown') + ').')
                        : (name + ' is stopped.');
  }

  var ACTIONS = {
    'Check the macro now': function (btn) {
      return call('GET', 'status').then(function (st) { toast(describeMacro(st)); refreshLive(); });
    },
    'Restart the macro': function (btn) {
      if (!window.confirm('Restart the Bee Swarm macro clean on The-Victorus?')) return Promise.resolve();
      toast('Restarting the macro...', true);
      return call('POST', 'macro/restart').then(function () {
        toast('Macro relaunching. Give it a minute to load in, then Check the macro now.');
      });
    },
    'Stop the macro': function (btn) {
      if (!window.confirm('Stop the macro and close Roblox?')) return Promise.resolve();
      toast('Stopping the macro...', true);
      return call('POST', 'macro/stop').then(function () {
        toast('Macro and Roblox are closed.');
        refreshLive();
      });
    },
    'Start Paper server': function () {
      return call('POST', 'mc/paper/start').then(function (r) { toast(mcLine('Paper server', r.state)); refreshLive(); });
    },
    'Stop Paper server': function () {
      if (!window.confirm('Stop the Paper Minecraft server?')) return Promise.resolve();
      return call('POST', 'mc/paper/stop').then(function (r) { toast(mcLine('Paper server', r.state)); refreshLive(); });
    },
    'Start Fabric server': function () {
      return call('POST', 'mc/fabric/start').then(function (r) { toast(mcLine('Fabric server', r.state)); refreshLive(); });
    },
    'Stop Fabric server': function () {
      if (!window.confirm('Stop the Fabric Minecraft server?')) return Promise.resolve();
      return call('POST', 'mc/fabric/stop').then(function (r) { toast(mcLine('Fabric server', r.state)); refreshLive(); });
    },
    'Publish the next Short': function () {
      return sendActionByLabel('Publish the next Short');
    },
    'Check channel stats': function () {
      return sendActionByLabel('Check channel stats');
    }
  };

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('button.act-btn') : null;
    if (!btn) return;
    var label = (btn.textContent || '').trim();
    var fn = ACTIONS[label];
    if (!fn) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    if (btn.disabled) return;
    var old = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Working...';
    fn(btn).catch(function (err) {
      toast('That did not work: ' + err.message);
    }).then(function () {
      btn.disabled = false;
      btn.textContent = old;
    });
  }, true);

  /* Detail dialog: turn "Copy request" into a real "Send to Muse". */
  function dressDialog() {
    var btn = document.getElementById('copyBtn');
    if (!btn || btn.dataset.dashSend) return;
    btn.dataset.dashSend = '1';
    btn.textContent = 'Send to Muse';
    var hint = btn.parentElement ? btn.parentElement.querySelector('.d-hint') : null;
    if (hint) hint.textContent = 'Send this to Muse and it lands in your chat on its own, usually within a minute.';
  }

  new MutationObserver(dressDialog).observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('#copyBtn') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    var box = document.getElementById('reqBox');
    var text = box ? (box.value || '').trim() : '';
    if (!text) { toast('Write a request first.'); return; }
    btn.disabled = true;
    sendRequest(text).then(function () {
      toast('Sent to Muse. Watch your chat, it will show up there in about a minute.');
      setTimeout(function () {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      }, 700);
    }).catch(function () {
      btn.disabled = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          toast('Could not reach the dash service, so I copied it instead. Paste it into Muse.');
        });
      } else {
        toast('Could not reach the dash service. Copy the text and paste it into Muse.');
      }
    });
  }, true);

  /* Live status lines under the Bee Swarm and whitelaptop cards. */
  function findActionsBox(label) {
    var btns = document.querySelectorAll('button.act-btn');
    for (var i = 0; i < btns.length; i++) {
      if ((btns[i].textContent || '').trim() === label) return btns[i].parentElement;
    }
    return null;
  }

  function liveLine(box, id) {
    var el = document.getElementById(id);
    if (!el && box) {
      el = document.createElement('div');
      el.id = id;
      el.style.cssText = 'margin-top:8px;font-size:12.5px;opacity:.75;';
      box.parentElement.appendChild(el);
    }
    return el;
  }

  function refreshLive() {
    call('GET', 'status').then(function (st) {
      var m = st.macro || {};
      var macroEl = liveLine(findActionsBox('Check the macro now'), 'live-macro');
      if (macroEl) {
        macroEl.textContent = 'Live: ' + describeMacro(st);
      }
      var mcEl = liveLine(findActionsBox('Start Paper server'), 'live-mc');
      if (mcEl && st.mc) {
        mcEl.textContent = 'Live: ' + mcLine('Paper', st.mc.paper) + ' ' + mcLine('Fabric', st.mc.fabric);
      }
    }).catch(function () { /* service down; leave the page as-is */ });
  }

  function ensureStopButton() {
    var box = findActionsBox('Check the macro now');
    if (!box) return;
    var btns = box.querySelectorAll('button.act-btn');
    var restartBtn = null;
    for (var i = 0; i < btns.length; i++) {
      var t = (btns[i].textContent || '').trim();
      if (t === 'Stop the macro') return; /* the page already has one */
      if (t === 'Restart the macro') restartBtn = btns[i];
    }
    var b = document.createElement('button');
    b.className = restartBtn ? restartBtn.className : 'act-btn';
    b.type = 'button';
    b.textContent = 'Stop the macro';
    box.appendChild(b);
  }

  function boot() {
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (findActionsBox('Check the macro now') || tries > 20) {
        clearInterval(iv);
        ensureStopButton();
        refreshLive();
        setInterval(refreshLive, 30000);
      }
    }, 300);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
