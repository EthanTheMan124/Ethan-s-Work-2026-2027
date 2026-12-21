/* Fun layer for the Muse Dash server copy (whitelaptop):
   theme picker, Road-to-15T honey progress bar, daily word game,
   and a Question of the Day card that sends answers to Muse
   through the existing /dash/api/request inbox. */
(function () {
  var API = '/dash/api/';

  function call(method, path, body) {
    var opts = { method: method, headers: { 'X-Dash': '1' }, credentials: 'same-origin' };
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

  function fmtTotal(t) {
    if (t == null) return 'unknown';
    if (t >= 1e12) return (t / 1e12).toFixed(3) + 'T';
    if (t >= 1e9) return (t / 1e9).toFixed(1) + 'B';
    if (t >= 1e6) return (t / 1e6).toFixed(1) + 'M';
    return String(t);
  }

  function store(key, val) {
    try {
      if (val === undefined) { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; }
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }

  /* ---------------- themes ---------------- */
  var THEMES = [
    { id: 'classic', name: 'Classic', colors: ['#f3f2ec', '#1d211a'] },
    { id: 'dark', name: 'Dark', colors: ['#131518', '#e9ebe2'] },
    { id: 'honey', name: 'Honey', colors: ['#ffd94d', '#33270d'] },
    { id: 'spidey', name: 'Spidey', colors: ['#2743c7', '#b3312a'] }
  ];

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') || 'classic';
  }

  function setTheme(id) {
    document.documentElement.setAttribute('data-theme', id);
    try { localStorage.setItem('dash-theme', id); } catch (e) {}
    var btns = document.querySelectorAll('.theme-swatch');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-theme-id') === id ? 'true' : 'false');
    }
  }

  function buildThemePicker() {
    var topbar = document.querySelector('.topbar');
    if (!topbar || document.getElementById('themePicker')) return;
    var wrap = document.createElement('div');
    wrap.className = 'theme-picker';
    wrap.id = 'themePicker';
    var label = document.createElement('span');
    label.className = 'theme-label';
    label.textContent = 'Theme';
    wrap.appendChild(label);
    THEMES.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'theme-swatch';
      b.setAttribute('data-theme-id', t.id);
      b.setAttribute('aria-pressed', currentTheme() === t.id ? 'true' : 'false');
      b.title = t.name;
      b.innerHTML = '<span class="sw-dot" style="background:linear-gradient(135deg,' + t.colors[0] + ' 50%,' + t.colors[1] + ' 50%)"></span><span class="sw-name">' + t.name + '</span>';
      b.addEventListener('click', function () { setTheme(t.id); });
      wrap.appendChild(b);
    });
    topbar.insertBefore(wrap, topbar.firstChild);
  }

  /* ---------------- honey progress ---------------- */
  var GOAL = 15e12, BASE = 10e12;

  function findMacroCard() {
    var btns = document.querySelectorAll('button.act-btn');
    for (var i = 0; i < btns.length; i++) {
      if ((btns[i].textContent || '').trim() === 'Check the macro now') return btns[i].parentElement.parentElement;
    }
    return null;
  }

  function ensureHoneyBar() {
    var card = findMacroCard();
    if (!card) return null;
    var el = document.getElementById('honey-road');
    if (el && card.contains(el)) return el;
    el = document.createElement('div');
    el.id = 'honey-road';
    el.className = 'honey-road';
    el.innerHTML =
      '<div class="hr-top"><span class="hr-title">Road to 15T</span><span class="hr-nums"></span></div>' +
      '<div class="hr-track"><div class="hr-fill"></div>' +
      '<span class="hr-tick" style="left:25%"></span><span class="hr-tick" style="left:50%"></span><span class="hr-tick" style="left:75%"></span></div>' +
      '<div class="hr-scale"><span>10T</span><span>12.5T</span><span>15T</span></div>' +
      '<div class="hr-sub"></div>';
    card.appendChild(el);
    return el;
  }

  function updateHoneyBar(st) {
    var el = ensureHoneyBar();
    if (!el) return;
    var m = (st && st.macro) || {};
    var total = m.total;
    var nums = el.querySelector('.hr-nums');
    var fill = el.querySelector('.hr-fill');
    var sub = el.querySelector('.hr-sub');
    if (total == null) { nums.textContent = ''; sub.textContent = 'Waiting on the macro check...'; return; }
    var pct = Math.max(0, Math.min(100, (total - BASE) / (GOAL - BASE) * 100));
    fill.style.width = pct.toFixed(1) + '%';
    if (total >= GOAL) {
      nums.textContent = fmtTotal(total) + ' — goal reached!';
      sub.textContent = '15 trillion honey. The hive did it.';
      return;
    }
    var left = GOAL - total;
    nums.textContent = fmtTotal(total) + ' of 15T · ' + fmtTotal(left) + ' to go';
    if (m.rate_per_min && m.rate_per_min > 0) {
      var mins = left / m.rate_per_min;
      var eta = mins >= 90 ? ('about ' + (mins / 60).toFixed(1) + ' hours of farming') : ('about ' + Math.round(mins) + ' minutes of farming');
      sub.textContent = 'At the current pace, ' + eta + ' left.';
    } else {
      sub.textContent = 'The bar moves again when the macro is farming.';
    }
  }

  /* ---------------- fun zone shell ---------------- */
  function buildFunZone() {
    if (document.getElementById('funZone')) return;
    var wrap = document.querySelector('.wrap');
    var footer = wrap ? wrap.querySelector('footer') : null;
    if (!wrap || !footer) return;
    var zone = document.createElement('div');
    zone.id = 'funZone';
    zone.className = 'fun-zone';
    zone.innerHTML =
      '<h2 class="section-head">Fun corner</h2>' +
      '<p class="section-sub">Something to poke at while the robots work.</p>' +
      '<div class="fun-grid">' +
      '<section class="fun-card" id="wordCard"></section>' +
      '<section class="fun-card" id="qotdCard"></section>' +
      '</div>';
    wrap.insertBefore(zone, footer);
    buildWordGame(document.getElementById('wordCard'));
    buildQotd(document.getElementById('qotdCard'));
  }

  /* ---------------- daily word game ---------------- */
  var WORDS = ['BEES', 'HIVE', 'GOLD', 'HERO', 'GAME', 'PLAY', 'CODE', 'MOON', 'STAR', 'WOLF',
    'BEAR', 'LION', 'FROG', 'CAKE', 'FISH', 'BIRD', 'TREE', 'RAIN', 'SNOW', 'FIRE',
    'WIND', 'WAVE', 'ROCK', 'SAND', 'LEAF', 'PLUM', 'KIWI', 'MINT', 'OPAL', 'RUBY',
    'JADE', 'ONYX', 'IRON', 'NEON', 'ATOM', 'COMB'];

  function dayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function dayIndex() {
    var now = new Date();
    var start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now - start) / 86400000);
  }
  function todaysWord() { return WORDS[dayIndex() % WORDS.length]; }

  function scoreGuess(guess, answer) {
    var res = ['absent', 'absent', 'absent', 'absent'];
    var left = {};
    var i, ch;
    for (i = 0; i < 4; i++) {
      if (guess[i] === answer[i]) res[i] = 'correct';
      else { ch = answer[i]; left[ch] = (left[ch] || 0) + 1; }
    }
    for (i = 0; i < 4; i++) {
      if (res[i] === 'correct') continue;
      ch = guess[i];
      if (left[ch] > 0) { res[i] = 'present'; left[ch]--; }
    }
    return res;
  }

  function buildWordGame(card) {
    if (!card) return;
    var answer = todaysWord();
    var saved = store('dash-word-game');
    var state = (saved && saved.date === dayKey())
      ? saved
      : { date: dayKey(), guesses: [], done: false, won: false };
    var wins = store('dash-word-wins') || 0;

    function save() { store('dash-word-game', state); }

    function render(msg) {
      var html = '<div class="rc-kicker">Daily word</div>' +
        '<h3 class="fun-title">Guess the 4-letter word</h3>' +
        '<div class="wg-board">';
      for (var r = 0; r < 6; r++) {
        html += '<div class="wg-row">';
        var g = state.guesses[r];
        for (var c = 0; c < 4; c++) {
          if (g) {
            var sc = scoreGuess(g, answer)[c];
            html += '<span class="wg-tile wg-' + sc + '">' + g[c] + '</span>';
          } else {
            html += '<span class="wg-tile"></span>';
          }
        }
        html += '</div>';
      }
      html += '</div>';
      if (state.done) {
        html += '<p class="wg-msg">' + (state.won
          ? 'You got it in ' + state.guesses.length + (state.guesses.length === 1 ? ' guess' : ' guesses') + '! New word tomorrow.'
          : 'Out of guesses — the word was ' + answer + '. New word tomorrow.') + '</p>';
      } else {
        html += '<div class="wg-entry"><input type="text" id="wgInput" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Your guess" aria-label="Your guess">' +
          '<button type="button" class="btn primary" id="wgGo">Guess</button></div>' +
          '<p class="wg-msg" id="wgMsg">' + (msg || 'Six tries. Green is the right spot, gold is the right letter in the wrong spot.') + '</p>';
      }
      html += '<p class="wg-wins">Words solved so far: ' + wins + '</p>';
      card.innerHTML = html;
      if (!state.done) {
        var input = document.getElementById('wgInput');
        var go = document.getElementById('wgGo');
        var submit = function () {
          var v = (input.value || '').toUpperCase().replace(/[^A-Z]/g, '');
          if (v.length !== 4) { render('Needs to be exactly 4 letters.'); return; }
          state.guesses.push(v);
          if (v === answer) {
            state.done = true; state.won = true;
            wins++; store('dash-word-wins', wins);
          } else if (state.guesses.length >= 6) {
            state.done = true;
          }
          save(); render();
        };
        go.addEventListener('click', submit);
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
      }
    }
    render();
  }

  /* ---------------- question of the day ---------------- */
  var QUESTIONS = [
    'If you could add one feature to this dash, what would it be?',
    'The macro is on the road to 15 trillion honey. How should we celebrate when it crosses?',
    'What game should EthanTheMan play after Spider-Man 2?',
    'Pine Tree Forest forever, or should the macro try a new field for a day?',
    'What is one video idea you have been sitting on?',
    'What is the best snack during a long editing session?',
    'Which Short left in the queue are you most curious to see land?',
    'If you could collab with any YouTuber, who are you picking?',
    'What is a song you have had on repeat lately?',
    'Hot take: what is the best Spider-Man movie?',
    'If Bee Swarm added one brand-new bee, what should it do?',
    'What are you most looking forward to this week?',
    'Would you rather get the new laptop a week early with half the storage, or on Christmas exactly as planned?',
    'What is one thing I should check on more often for you?',
    'Is there anything I keep bringing up that you want me to drop?',
    'Unlimited budget, one video: what are you filming?',
    'What is your current phone wallpaper?',
    'Best fast-food order. Go.',
    'If the Victus becomes a living-room console, what is the first game on it?',
    'What should the Part 3 thumbnail say?'
  ];

  function buildQotd(card) {
    if (!card) return;
    var q = QUESTIONS[dayIndex() % QUESTIONS.length];
    var saved = store('dash-qotd');
    var answered = saved && saved.date === dayKey();
    var html = '<div class="rc-kicker">Question of the day</div>' +
      '<h3 class="fun-title">' + q + '</h3>';
    if (answered) {
      html += '<p class="qotd-done">Answer sent — it lands in your chat with Muse in about a minute. Want to change it? <button type="button" class="qotd-again" id="qotdAgain">Answer again</button></p>';
    } else {
      html += '<div class="qotd-entry"><input type="text" id="qotdInput" placeholder="Type your answer" aria-label="Your answer">' +
        '<button type="button" class="btn primary" id="qotdSend">Send to Muse</button></div>' +
        '<p class="wg-msg" id="qotdMsg">Goes straight to Muse, same inbox as the other dash buttons.</p>';
    }
    card.innerHTML = html;
    var again = document.getElementById('qotdAgain');
    if (again) again.addEventListener('click', function () { store('dash-qotd', null); try { localStorage.removeItem('dash-qotd'); } catch (e) {} buildQotd(card); });
    var send = document.getElementById('qotdSend');
    if (send) {
      var input = document.getElementById('qotdInput');
      var doSend = function () {
        var v = (input.value || '').trim();
        var msg = document.getElementById('qotdMsg');
        if (!v) { msg.textContent = 'Type an answer first.'; return; }
        send.disabled = true; send.textContent = 'Sending...';
        call('POST', 'request', { text: 'Question of the day — "' + q + '" My answer: ' + v }).then(function () {
          store('dash-qotd', { date: dayKey(), answered: true });
          buildQotd(card);
        }).catch(function () {
          send.disabled = false; send.textContent = 'Send to Muse';
          msg.textContent = 'That did not send. Try again in a moment.';
        });
      };
      send.addEventListener('click', doSend);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSend(); });
    }
  }

  /* ---------------- boot ---------------- */
  function refreshFun() {
    call('GET', 'status').then(updateHoneyBar).catch(function () {});
  }

  function boot() {
    buildThemePicker();
    buildFunZone();
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (findMacroCard() || tries > 20) {
        clearInterval(iv);
        refreshFun();
        setInterval(refreshFun, 30000);
      }
    }, 300);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
