/* Extras layer for the Muse Dash server copy (whitelaptop), added
   2026-12-30 at Ethan's request: SSA round-two fund tracker (replaces
   the fun layer's Road to 15T bar), honey earnings graph (hourly /
   daily / weekly gain bars, added 2026-12-31), Shorts queue card,
   Weis work schedule card, YouTube stats card (added 2027-01-01), and
   live Tailscale device monitor (added 2027-01-02, polls
   /dash/api/tailscale every 60s). Data comes from the "extras" object in
   the dash-data JSON (written by the 6-hour refresh) with baked-in
   fallbacks, plus the live /dash/api/status poll for the honey total. */
(function () {
  var API = '/dash/api/';
  var GOAL = 15e12, CAP = 2e12, BASE = GOAL - CAP; /* 13T floor after a max spend */

  var FALLBACK = {
    honeyHistory: [],
    shorts: {
      lastPublished: { title: '<latest Short>', date: '', url: '' },
      previous: { title: '<previous Short>', date: '', url: '' },
      queue: [],
      nextSlot: ''
    },
    schedule: {
      shifts: [],
      payday: ''
    },
    youtube: {
      subs: null, videos: null, totalViews: null, asOf: '',
      latestVideo: null,
      shorts: []
    }
  };

  function extras() {
    try {
      var d = JSON.parse(document.getElementById('dash-data').textContent);
      var x = d.extras || {};
      return {
        honeyHistory: x.honeyHistory || FALLBACK.honeyHistory,
        shorts: x.shorts || FALLBACK.shorts,
        schedule: x.schedule || FALLBACK.schedule,
        youtube: x.youtube || FALLBACK.youtube
      };
    } catch (e) { return FALLBACK; }
  }

  function fmtTotal(t) {
    if (t == null) return 'unknown';
    if (Math.abs(t) >= 1e12) return (t / 1e12).toFixed(3) + 'T';
    if (Math.abs(t) >= 1e9) return (t / 1e9).toFixed(1) + 'B';
    if (Math.abs(t) >= 1e6) return (t / 1e6).toFixed(1) + 'M';
    return String(Math.round(t));
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function injectStyle() {
    if (document.getElementById('dash-extras-style')) return;
    var st = document.createElement('style');
    st.id = 'dash-extras-style';
    st.textContent =
      '#honey-road{display:none !important}' +
      '.ssa-fund{margin-top:14px}' +
      '.hg-wrap{margin-top:18px}' +
      '.hg-head{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}' +
      '.hg-title{font-weight:700;font-size:15.5px}' +
      '.hg-nums{font-size:14px;font-weight:600;color:var(--muted)}' +
      '.hg-svg{width:100%;height:175px;margin-top:8px}' +
      '.hg-scale{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:var(--muted);margin-top:6px}' +
      '.hg-tabs{display:flex;gap:8px;margin-top:10px}' +
      '.hg-tab{border:1px solid var(--hair);background:transparent;color:var(--muted);border-radius:999px;padding:5px 15px;font-size:13.5px;font-weight:600;cursor:pointer}' +
      '.hg-tab.on{background:#e8a812;border-color:#e8a812;color:#1a1405}' +
      '.hg-svg text{fill:var(--muted);font-size:13.5px;font-weight:600}' +
      '.hg-svg text.hg-val{fill:var(--ink);font-size:14.5px;font-weight:700}' +
      '.hg-svg text,.hg-svg line{pointer-events:none}' +
      '.hg-slot{cursor:pointer}' +
      '.hg-slot:hover .hg-bar,.hg-slot.on .hg-bar{filter:brightness(1.3)}' +
      '.hg-chartwrap{position:relative}' +
      '.hg-tip{position:absolute;z-index:6;pointer-events:none;opacity:0;transition:opacity .12s ease;background:var(--ink);color:var(--card);border:1px solid var(--hair);border-radius:10px;padding:7px 11px;font-size:13.5px;line-height:1.35;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.35)}' +
      '.hg-tip .t-when{font-weight:600;opacity:.75;font-size:12.5px}' +
      '.hg-tip .t-gain{font-weight:800;font-size:15px}' +
      '.hg-tip .t-sub{opacity:.75;font-size:12.5px}' +
      '.extras-zone{margin-top:30px}' +
      '.extras-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:14px}' +
      '@media (max-width:900px){.extras-grid{grid-template-columns:1fr}}' +
      '.extras-card{background:var(--card);border-radius:26px;padding:20px;min-width:0}' +
      '.extras-card .rc-kicker{font-size:13.5px;font-weight:600;color:var(--muted)}' +
      '.extras-title{margin:6px 0 12px;font-size:19px;font-weight:700;line-height:1.25}' +
      '.extras-row{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--hair);font-size:14.5px}' +
      '.extras-row .r-label{font-weight:600}' +
      '.extras-row .r-sub{color:var(--muted);font-size:13px}' +
      '.extras-note{color:var(--muted);font-size:13px;margin-top:12px}' +
      '.ts-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px;vertical-align:baseline}' +
      '.ts-dot.on{background:#34c759;box-shadow:0 0 6px rgba(52,199,89,.7)}' +
      '.ts-dot.off{background:var(--muted);opacity:.45}' +
      '.ts-off .r-label{color:var(--muted)}';
    document.head.appendChild(st);
  }

  /* ---------------- macro card: SSA fund + honey graph ---------------- */
  function findMacroCard() {
    var btns = document.querySelectorAll('button.act-btn');
    for (var i = 0; i < btns.length; i++) {
      if ((btns[i].textContent || '').trim() === 'Check the macro now') return btns[i].parentElement.parentElement;
    }
    return null;
  }

  function ensureMacroExtras() {
    var card = findMacroCard();
    if (!card) return null;
    var el = document.getElementById('macro-extras');
    if (el && card.contains(el)) return el;
    el = document.createElement('div');
    el.id = 'macro-extras';
    el.innerHTML =
      '<div class="ssa-fund">' +
        '<div class="hr-top"><span class="hr-title">SSA round-two fund</span><span class="hr-nums" id="ssa-nums"></span></div>' +
        '<div class="hr-track"><div class="hr-fill" id="ssa-fill"></div>' +
        '<span class="hr-tick" style="left:0%"></span></div>' +
        '<div class="hr-scale"><span>13T (2T cap floor)</span><span>14T</span><span>15T goal</span></div>' +
        '<div class="hr-sub" id="ssa-sub">Waiting on the macro check...</div>' +
      '</div>' +
      '<div class="hg-wrap">' +
        '<div class="hg-head"><span class="hg-title" id="hg-title">Honey earned per hour</span><span class="hg-nums" id="hg-nums"></span></div>' +
        '<div class="hg-tabs" id="hg-tabs">' +
          '<button type="button" class="hg-tab" data-view="hourly">Hourly</button>' +
          '<button type="button" class="hg-tab" data-view="daily">Daily</button>' +
          '<button type="button" class="hg-tab" data-view="weekly">Weekly</button>' +
        '</div>' +
        '<div class="hg-chartwrap" id="hg-chartwrap"><div id="hg-chart"></div><div class="hg-tip" id="hg-tip"></div></div>' +
        '<div class="hg-scale"><span id="hg-start"></span><span id="hg-end"></span></div>' +
      '</div>';
    card.appendChild(el);
    return el;
  }

  var livePoints = [];
  try { livePoints = JSON.parse(localStorage.getItem('dash-honey-live') || '[]'); } catch (e) { livePoints = []; }

  function recordLive(total) {
    if (total == null) return;
    var now = Math.floor(Date.now() / 1000);
    var last = livePoints[livePoints.length - 1];
    if (!last || now - last[0] >= 600) {
      livePoints.push([now, total]);
      livePoints = livePoints.filter(function (p) { return now - p[0] <= 48 * 3600; });
      try { localStorage.setItem('dash-honey-live', JSON.stringify(livePoints)); } catch (e) {}
    }
  }

  /* History: live from dash-control (/dash/api/honey-history, recorded
     every 15 min, 90-day retention), falling back to the extras JSON
     embedded by the 6h refresh, plus this browser's live points. */
  var apiPoints = null;
  function fetchHistory() {
    fetch(API + 'honey-history', { headers: { 'X-Dash': '1' }, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.points && d.points.length) { apiPoints = d.points; drawGraph(); }
      })
      .catch(function () {});
  }

  function allPoints() {
    var base = (apiPoints && apiPoints.length) ? apiPoints : extras().honeyHistory;
    var pts = base.concat(livePoints)
      .filter(function (p) { return p && p[1] > 0; })
      .sort(function (a, b) { return a[0] - b[0]; });
    var dedup = [];
    pts.forEach(function (p) {
      if (!dedup.length || p[0] - dedup[dedup.length - 1][0] >= 60) dedup.push(p);
      else dedup[dedup.length - 1] = p;
    });
    return dedup;
  }

  var hgView = 'hourly';
  try { hgView = localStorage.getItem('dash-honey-view') || 'hourly'; } catch (e) {}
  if (['hourly', 'daily', 'weekly'].indexOf(hgView) < 0) hgView = 'hourly';

  function fmtGain(g) {
    var sign = g < 0 ? '-' : '+';
    var a = Math.abs(g);
    if (a >= 1e12) return sign + (a / 1e12).toFixed(2) + 'T';
    if (a >= 1e9) return sign + (a / 1e9).toFixed(a >= 1e11 ? 0 : 1) + 'B';
    if (a >= 1e6) return sign + Math.round(a / 1e6) + 'M';
    return sign + Math.round(a);
  }

  function fmtGainExact(g) {
    var sign = g < 0 ? '-' : '+';
    var a = Math.abs(g);
    if (a >= 1e12) return sign + (a / 1e12).toFixed(2) + 'T';
    if (a >= 1e9) return sign + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return sign + (a / 1e6).toFixed(1) + 'M';
    return sign + Math.round(a);
  }

  /* Buckets of [startTs, endTs, label, tipLabel]; gain = value(end)-value(start)
     using the last reading at/before each edge. If history starts
     mid-bucket, gain is from the first reading inside (partial). */
  function buckets(view, now) {
    var out = [], d, i, start;
    if (view === 'hourly') {
      d = new Date(now * 1000); d.setMinutes(0, 0, 0);
      for (i = 23; i >= 0; i--) {
        start = new Date(d.getTime() - i * 3600e3);
        var h = start.getHours(), ap = h >= 12 ? 'PM' : 'AM';
        var h2 = (h + 1) % 24, ap2 = h2 >= 12 ? 'PM' : 'AM';
        out.push([start.getTime() / 1000, start.getTime() / 1000 + 3600,
          (h % 12 || 12) + ' ' + ap,
          (h % 12 || 12) + ' ' + ap + ' \u2013 ' + (h2 % 12 || 12) + ' ' + ap2]);
      }
    } else if (view === 'daily') {
      d = new Date(now * 1000); d.setHours(0, 0, 0, 0);
      for (i = 13; i >= 0; i--) {
        start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i);
        var end = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i + 1);
        out.push([start.getTime() / 1000, end.getTime() / 1000,
          start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          start.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })]);
      }
    } else {
      d = new Date(now * 1000); d.setHours(0, 0, 0, 0);
      var dow = (d.getDay() + 6) % 7; /* Monday = 0 */
      var mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow);
      for (i = 11; i >= 0; i--) {
        start = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - i * 7);
        var wend = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - i * 7 + 7);
        out.push([start.getTime() / 1000, wend.getTime() / 1000,
          start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          'Week of ' + start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })]);
      }
    }
    return out;
  }

  function bucketGains(pts, view, now) {
    function valAt(ts) {
      var v = null;
      for (var i = 0; i < pts.length; i++) {
        if (pts[i][0] <= ts) v = pts[i][1]; else break;
      }
      return v;
    }
    return buckets(view, now).map(function (b) {
      var end = Math.min(b[1], now);
      var ve = valAt(end), vs = valAt(b[0]), partial = false;
      if (vs == null) {
        for (var i = 0; i < pts.length; i++) {
          if (pts[i][0] > b[0] && pts[i][0] <= end) { vs = pts[i][1]; partial = true; break; }
        }
      }
      var gain = (vs == null || ve == null) ? null : ve - vs;
      return { start: b[0], end: b[1], label: b[2], tipLabel: b[3] || b[2],
               gain: gain, endTotal: ve,
               partial: partial || b[1] > now, current: b[1] > now };
    });
  }

  var tipSticky = false, tipIndex = -1;
  function hideTip() {
    tipSticky = false; tipIndex = -1;
    var tip = document.getElementById('hg-tip');
    if (tip) tip.style.opacity = '0';
    document.querySelectorAll('.hg-slot.on').forEach(function (g) { g.classList.remove('on'); });
  }
  function showTip(slotEl) {
    var wrap = document.getElementById('hg-chartwrap');
    var tip = document.getElementById('hg-tip');
    if (!wrap || !tip || !slotEl) return;
    document.querySelectorAll('.hg-slot.on').forEach(function (g) { g.classList.remove('on'); });
    slotEl.classList.add('on');
    tipIndex = +slotEl.getAttribute('data-i');
    var sub = slotEl.getAttribute('data-sub');
    tip.innerHTML = '<div class="t-when">' + esc(slotEl.getAttribute('data-when')) + '</div>' +
      '<div class="t-gain">' + esc(slotEl.getAttribute('data-gain')) + '</div>' +
      (sub ? '<div class="t-sub">' + esc(sub) + '</div>' : '');
    tip.style.opacity = '1';
    var bar = slotEl.querySelector('.hg-bar') || slotEl;
    var wr = wrap.getBoundingClientRect(), br = bar.getBoundingClientRect();
    var cx = br.left - wr.left + br.width / 2;
    var half = tip.offsetWidth / 2;
    var left = Math.max(half + 2, Math.min(wr.width - half - 2, cx));
    var below = slotEl.getAttribute('data-neg') === '1';
    var top = below ? (br.bottom - wr.top + 8) : (br.top - wr.top - 8);
    if (below && top + tip.offsetHeight > wr.height) { below = false; top = br.top - wr.top - 8; }
    if (!below && top - tip.offsetHeight < 0) { below = true; top = br.bottom - wr.top + 8; }
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    tip.style.transform = 'translate(-50%,' + (below ? '0' : '-100%') + ')';
  }
  function bindTip() {
    var chart = document.getElementById('hg-chart');
    if (!chart || chart.getAttribute('data-tip-bound')) return;
    chart.setAttribute('data-tip-bound', '1');
    function slotOf(e) {
      var t = e.target;
      while (t && t !== chart) {
        if (t.classList && t.classList.contains('hg-slot')) return t;
        t = t.parentNode;
      }
      return null;
    }
    chart.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var s = slotOf(e);
      if (s) showTip(s); else if (!tipSticky) hideTip();
    });
    chart.addEventListener('pointerdown', function (e) {
      var s = slotOf(e);
      if (s) { showTip(s); tipSticky = e.pointerType === 'touch'; }
    });
    chart.addEventListener('pointerleave', function () { if (!tipSticky) hideTip(); });
    document.addEventListener('pointerdown', function (e) {
      if (tipSticky && !chart.contains(e.target)) hideTip();
    });
  }

  function drawGraph() {
    var chart = document.getElementById('hg-chart');
    if (!chart) return;
    bindTip();
    var restoreTip = tipIndex;
    var tabs = document.querySelectorAll('#hg-tabs .hg-tab');
    tabs.forEach(function (t) {
      t.classList.toggle('on', t.getAttribute('data-view') === hgView);
      t.onclick = function () {
        hgView = t.getAttribute('data-view');
        hideTip();
        try { localStorage.setItem('dash-honey-view', hgView); } catch (e) {}
        drawGraph();
      };
    });
    var titles = { hourly: 'Honey earned per hour', daily: 'Honey earned per day', weekly: 'Honey earned per week' };
    var titleEl = document.getElementById('hg-title');
    if (titleEl) titleEl.textContent = titles[hgView];
    var pts = allPoints();
    var nums = document.getElementById('hg-nums');
    var now = Math.floor(Date.now() / 1000);
    if (pts.length < 2) {
      hideTip();
      chart.innerHTML = '<div class="hr-sub">Not enough history yet — points land here as the macro farms.</div>';
      if (nums) nums.textContent = '';
      return;
    }
    var bars = bucketGains(pts, hgView, now);
    var gains = bars.filter(function (b) { return b.gain != null; })
                    .map(function (b) { return b.gain; });
    if (!gains.length) {
      hideTip();
      chart.innerHTML = '<div class="hr-sub">No readings in this range yet.</div>';
      if (nums) nums.textContent = '';
      return;
    }
    var W = 520, H = 175, TOP = 26, BOT = 46, LEFT = 70, RIGHT = 20;
    var hi = Math.max.apply(null, gains.concat([0]));
    var lo = Math.min.apply(null, gains.concat([0]));
    if (hi === lo) hi = lo + 1e9;
    var plotH = H - TOP - BOT;
    function Y(v) { return TOP + (hi - v) / (hi - lo) * plotH; }
    var slot = (W - LEFT - RIGHT) / bars.length;
    var bw = Math.max(3, slot * 0.68);
    var unit = { hourly: '/hr', daily: '/day', weekly: '/wk' }[hgView];
    var svg = '<svg class="hg-svg" style="height:175px" viewBox="0 0 ' + W + ' ' + H +
      '" preserveAspectRatio="none" role="img" aria-label="Honey earned, ' + hgView + '">';
    /* y-axis: max, zero, min (if negative) */
    [hi, 0].concat(lo < 0 ? [lo] : []).forEach(function (v) {
      svg += '<line x1="' + LEFT + '" x2="' + (W - RIGHT) + '" y1="' + Y(v).toFixed(1) +
        '" y2="' + Y(v).toFixed(1) + '" stroke="var(--hair)" stroke-width="1"/>' +
        '<text x="' + (LEFT - 5) + '" y="' + (Y(v) + 5).toFixed(1) +
        '" text-anchor="end">' + fmtGain(v).replace('+', '') + '</text>';
    });
    var labelEvery = hgView === 'hourly' ? 4 : (hgView === 'daily' ? 2 : 2);
    bars.forEach(function (b, i) {
      var x = LEFT + i * slot + (slot - bw) / 2;
      var tipGain = b.gain == null ? 'No readings yet' : fmtGainExact(b.gain) + ' honey';
      var tipSub = b.gain == null ? '' :
        (b.endTotal != null ? 'total ' + fmtTotal(b.endTotal) : '') +
        (b.current ? ' \u00b7 so far' : (b.partial ? ' \u00b7 partial' : ''));
      svg += '<g class="hg-slot" data-i="' + i + '" data-when="' + esc(b.tipLabel) + '" data-gain="' +
        esc(tipGain) + '" data-sub="' + esc(tipSub) + '" data-neg="' +
        (b.gain != null && b.gain < 0 ? '1' : '0') + '">' +
        '<rect x="' + (LEFT + i * slot).toFixed(1) + '" y="' + TOP + '" width="' +
        slot.toFixed(1) + '" height="' + plotH + '" fill="transparent"></rect>';
      if (b.gain != null) {
        var y0 = Y(Math.max(0, b.gain)), y1 = Y(Math.min(0, b.gain));
        var color = b.gain < 0 ? '#e05252' : '#e8a812';
        svg += '<rect class="hg-bar" x="' + x.toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + bw.toFixed(1) +
          '" height="' + Math.max(1.5, y1 - y0).toFixed(1) + '" rx="2" fill="' + color + '"' +
          (b.current ? ' opacity="0.55"' : '') + '></rect>';
        /* value on the biggest bar and any big drop */
        if (b.gain === hi || b.gain <= -5e10) {
          svg += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' +
            (b.gain >= 0 ? y0 - 6 : y1 + 17).toFixed(1) + '" text-anchor="middle" class="hg-val">' +
            fmtGain(b.gain) + '</text>';
        }
      }
      svg += '</g>';
      if ((i % labelEvery === 0 && i < bars.length - 2) || i === bars.length - 1) {
        svg += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 10) +
          '" text-anchor="middle">' + b.label + '</text>';
      }
    });
    svg += '</svg>';
    chart.innerHTML = svg;
    if (restoreTip >= 0) {
      var rs = chart.querySelector('.hg-slot[data-i="' + restoreTip + '"]');
      if (rs) showTip(rs); else hideTip();
    }
    var total = gains.reduce(function (a, g) { return a + g; }, 0);
    var done = bars.filter(function (b) { return b.gain != null && !b.current; });
    var avg = done.length ? done.reduce(function (a, b) { return a + b.gain; }, 0) / done.length : null;
    if (nums) nums.textContent = fmtGain(total) + ' total' +
      (avg != null ? ' · avg ' + fmtGain(avg) + unit : '') +
      ' · best ' + fmtGain(hi);
    var first = bars[0], lastB = bars[bars.length - 1];
    document.getElementById('hg-start').textContent =
      (hgView === 'hourly' ? 'last 24 hours' : hgView === 'daily' ? 'last 14 days' : 'last 12 weeks') +
      ' · bar = honey gained';
    document.getElementById('hg-end').textContent =
      lo < -5e10 ? 'red dip = big spend' : 'faded bar = still counting';
  }

  function updateMacro(st) {
    if (!ensureMacroExtras()) return;
    var m = (st && st.macro) || {};
    var total = m.total;
    var nums = document.getElementById('ssa-nums');
    var fill = document.getElementById('ssa-fill');
    var sub = document.getElementById('ssa-sub');
    if (total != null) {
      recordLive(total);
      var pct = Math.max(0, Math.min(100, (total - BASE) / (GOAL - BASE) * 100));
      fill.style.width = pct.toFixed(1) + '%';
      if (total >= GOAL) {
        nums.textContent = fmtTotal(total) + ' — fund full!';
        sub.textContent = '15T reached. Round two can spend up to the 2T cap and stay above 13T.';
      } else {
        var left = GOAL - total;
        nums.textContent = fmtTotal(total) + ' of 15T · ' + fmtTotal(left) + ' to go';
        if (m.rate_per_min && m.rate_per_min > 0) {
          var mins = left / m.rate_per_min;
          sub.textContent = 'At the current pace, about ' +
            (mins >= 90 ? (mins / 60).toFixed(1) + ' hours' : Math.round(mins) + ' minutes') +
            ' of farming left. Spending cap: 2T (floor 13T).';
        } else {
          sub.textContent = 'The fund moves again when the macro is farming. Spending cap: 2T (floor 13T).';
        }
      }
    }
    drawGraph();
  }

  /* ---------------- Shorts + schedule cards ---------------- */
  function buildCards() {
    if (document.getElementById('extrasZone')) return;
    var wrap = document.querySelector('.wrap');
    var footer = wrap ? wrap.querySelector('footer') : null;
    if (!wrap || !footer) return;
    var x = extras();
    var s = x.shorts, sc = x.schedule, yt = x.youtube || {};
    function fmtNum(n) { return n == null ? '?' : Number(n).toLocaleString('en-US'); }
    var ytShortRows = (yt.shorts || []).map(function (v) {
      return '<div class="extras-row"><span class="r-label"><a href="' + esc(v.url) + '" target="_blank" rel="noopener">' + esc(v.title) + '</a> <span class="r-sub">' + esc(v.date) + '</span></span>' +
        '<span class="r-sub">' + fmtNum(v.views) + ' views \u00b7 ' + fmtNum(v.likes) + ' likes</span></div>';
    }).join('');
    var ytCard =
        '<section class="extras-card">' +
          '<div class="rc-kicker">YouTube</div>' +
          '<div class="extras-title">' + fmtNum(yt.subs) + ' subscribers \u00b7 ' + fmtNum(yt.videos) + ' videos</div>' +
          (yt.latestVideo ? '<div class="extras-row"><span class="r-label">Latest: <a href="' + esc(yt.latestVideo.url) + '" target="_blank" rel="noopener">' + esc(yt.latestVideo.title) + '</a></span>' +
          '<span class="r-sub">' + fmtNum(yt.latestVideo.views) + ' views \u00b7 ' + fmtNum(yt.latestVideo.likes) + ' likes</span></div>' +
          '<div class="extras-note" style="margin-top:4px">' + esc(yt.latestVideo.label) + '</div>' : '') +
          '<div class="extras-note" style="margin:12px 0 2px;font-weight:700;color:var(--ink)">Recent Shorts</div>' +
          ytShortRows +
          '<div class="extras-note">' + fmtNum(yt.totalViews) + ' total channel views \u00b7 as of ' + esc(yt.asOf) + ', refreshed with the dash.</div>' +
        '</section>';

    var queueRows = (s.queue || []).map(function (q, i) {
      return '<div class="extras-row"><span class="r-label">' + (i + 1) + '. ' + esc(q) + '</span>' +
        '<span class="r-sub">needs your say-so</span></div>';
    }).join('');
    var shiftRows = (sc.shifts || []).map(function (sh) {
      return '<div class="extras-row"><span class="r-label">' + esc(sh.label) + '</span>' +
        '<span class="r-sub">' + esc(sh.time) + '</span></div>';
    }).join('');

    var zone = document.createElement('div');
    zone.id = 'extrasZone';
    zone.className = 'extras-zone';
    zone.innerHTML =
      '<h2 class="section-head">Queue and calendar</h2>' +
      '<p class="section-sub">Channel stats, Shorts waiting on your word, the Weis schedule, and your devices.</p>' +
      '<div class="extras-grid">' + ytCard +
        '<section class="extras-card">' +
          '<div class="rc-kicker">YouTube Shorts</div>' +
          '<div class="extras-title">Batch 3 queue</div>' +
          '<div class="extras-row"><span class="r-label">Last published: <a href="' + esc(s.lastPublished.url) + '" target="_blank" rel="noopener">' + esc(s.lastPublished.title) + '</a></span>' +
          '<span class="r-sub">' + esc(s.lastPublished.date) + '</span></div>' +
          (s.previous ? '<div class="extras-row"><span class="r-label">Before that: <a href="' + esc(s.previous.url) + '" target="_blank" rel="noopener">' + esc(s.previous.title) + '</a></span>' +
          '<span class="r-sub">' + esc(s.previous.date) + '</span></div>' : '') +
          queueRows +
          '<div class="extras-note">Next slot on cadence: ' + esc(s.nextSlot) + '. Nothing publishes without your say-so.</div>' +
        '</section>' +
        '<section class="extras-card">' +
          '<div class="rc-kicker">Weis Markets</div>' +
          '<div class="extras-title">Work schedule</div>' +
          shiftRows +
          '<div class="extras-row"><span class="r-label">Payday</span><span class="r-sub">' + esc(sc.payday) + '</span></div>' +
          '<div class="extras-note">From your Google Calendar, refreshed with the dash.</div>' +
        '</section>' +
        '<section class="extras-card" id="ts-card">' +
          '<div class="rc-kicker">Tailscale</div>' +
          '<div class="extras-title" id="ts-title">Devices</div>' +
          '<div id="ts-list"><div class="extras-row"><span class="r-sub">Checking who\'s online...</span></div></div>' +
          '<div class="extras-note" id="ts-note">Live from whitelaptop, updates every minute.</div>' +
        '</section>' +
      '</div>';
    var fun = document.getElementById('funZone');
    if (fun) wrap.insertBefore(zone, fun); else wrap.insertBefore(zone, footer);
  }

  /* ---------------- Tailscale monitor ---------------- */
  function relTime(iso) {
    if (!iso) return '';
    var t = Date.parse(iso);
    if (isNaN(t)) return '';
    var mins = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (mins < 2) return 'just now';
    if (mins < 60) return mins + 'm ago';
    var hrs = Math.round(mins / 60);
    if (hrs < 48) return hrs + 'h ago';
    return Math.round(hrs / 24) + 'd ago';
  }

  var tsLoaded = false;
  function pollTailscale() {
    var list = document.getElementById('ts-list');
    if (!list) return;
    fetch(API + 'tailscale', { headers: { 'X-Dash': '1' }, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.devices) throw new Error('bad payload');
        tsLoaded = true;
        var devs = d.devices.slice().sort(function (a, b) {
          if (a.online !== b.online) return a.online ? -1 : 1;
          return String(a.name).localeCompare(String(b.name));
        });
        var title = document.getElementById('ts-title');
        if (title) title.textContent = d.online + ' of ' + d.total + ' online';
        list.innerHTML = devs.map(function (v) {
          var sub = v.online ? 'online' : ('last seen ' + (relTime(v.lastSeen) || 'unknown'));
          if (v.os) sub += ' \u00b7 ' + v.os;
          if (v.self) sub += ' \u00b7 this server';
          return '<div class="extras-row' + (v.online ? '' : ' ts-off') + '">' +
            '<span class="r-label"><span class="ts-dot ' + (v.online ? 'on' : 'off') + '"></span>' +
            esc(v.name) + '</span>' +
            '<span class="r-sub">' + esc(sub) + '</span></div>';
        }).join('');
        var note = document.getElementById('ts-note');
        if (note) note.textContent = 'Live from whitelaptop \u00b7 checked ' +
          new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) +
          ' \u00b7 updates every minute.';
      })
      .catch(function () {
        list.innerHTML = '<div class="extras-row"><span class="r-sub">' +
          'Couldn\'t reach the Tailscale check right now — retrying in a minute.</span></div>';
      });
  }

  function poll() {
    fetch(API + 'status', { headers: { 'X-Dash': '1' }, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(updateMacro)
      .catch(function () { if (ensureMacroExtras()) drawGraph(); });
  }

  function boot() {
    injectStyle();
    buildCards();
    ensureMacroExtras();
    drawGraph();
    fetchHistory();
    poll();
    pollTailscale();
    setInterval(poll, 30000);
    setInterval(pollTailscale, 60000);
    /* macro card buttons render async; retry placement a few times */
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (ensureMacroExtras()) { drawGraph(); }
      buildCards();
      if (!tsLoaded) pollTailscale();
      if (tries > 10) clearInterval(iv);
    }, 500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
