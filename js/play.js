/* GobbleGobbleGadgets — Play & Learn rendering and interaction.
   Reads content from play-data.js and state from game-state.js. One stage is shown at a time; the URL hash
   (#welcome, #fridge, #mixer, #oven, #results) selects it so engineering pages can deep-link back here. */
(function () {
  const G = window.GGG, Game = G.Game, ORDER = G.STAGE_ORDER;
  const $ = (sel, root = document) => root.querySelector(sel);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ING = G.INGREDIENTS;
  const ingName = id => (ING.find(i => i.id === id) || {}).name || id;

  let timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.push(t); return t; };
  const clearTimers = () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; };

  const el = {
    bar: $('#stagebar'), head: $('#stage-head'), how: $('#howto'), game: $('#game'), video: $('#video'),
    insight: $('#insight-body'), history: $('#history'), related: $('#related'), pn: $('#prevnext'),
    score: $('#hud-score'), time: $('#hud-time'), mode: $('#mode')
  };

  /* ---------- Shared chrome ---------- */
  function renderBar() {
    const s = Game.s;
    el.bar.innerHTML = ORDER.map(id => {
      const st = G.STAGES[id];
      return `<li><button data-go="${id}" class="${s.completed.includes(id) ? 'done' : ''}"${s.stage === id ? ' aria-current="step"' : ''}>
        ${G.icons[id]}<span class="lbl" aria-hidden="true">${st.label}</span><span class="sr-only">${st.label}</span><span class="sr-only">${s.completed.includes(id) ? ' (completed)' : ''}</span></button></li>`;
    }).join('');
  }

  function fmt(ms) { const t = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }
  function renderHud() {
    const s = Game.s;
    el.score.textContent = Game.score().total;
    el.time.textContent = s.guided && s.startedAt ? fmt((s.finishedAt || Date.now()) - s.startedAt) : '--:--';
    el.mode.textContent = { idle: 'Not started', guided: 'Guided run', complete: 'Run complete', explore: 'Free exploration' }[Game.mode()];
  }
  setInterval(renderHud, 500);

  function renderHead(id) {
    const st = G.STAGES[id];
    el.head.innerHTML = `<span class="eyebrow">STATION ${st.num} · ${st.station.toUpperCase()}</span><h1>${st.title}</h1><p>${st.sub}</p>`;
    // One compact strip so the game and the real footage stay near the top of the screen.
    el.how.innerHTML = `<p><b>How this station works.</b> ${st.how.what} ${st.how.role}</p>
      <div class="io"><div><span class="io-l">In</span>${st.how.inputs.map(t => `<span class="tag">${t}</span>`).join('')}</div>
        <div><span class="io-l">Out</span>${st.how.outputs.map(t => `<span class="tag">${t}</span>`).join('')}</div></div>`;
    el.related.innerHTML = `<h2>Related engineering</h2><ul>${st.related.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul>`;
  }

  function renderPrevNext(id) {
    const i = ORDER.indexOf(id), prev = ORDER[i - 1], next = ORDER[i + 1];
    const done = Game.stageDone(id);
    el.pn.innerHTML = `${prev ? `<button class="btn ghost small" data-go="${prev}">← ${G.STAGES[prev].label}</button>` : '<span></span>'}
      ${next ? `<button class="btn ${done ? 'pulse' : 'ghost small'}" data-go="${next}">Next: ${G.STAGES[next].longLabel || G.STAGES[next].label} →</button>` : ''}`;
  }

  /* ---------- Real Kitchen video (independent of the simulation) ---------- */
  let vTimer = null;
  function renderVideo(id) {
    clearInterval(vTimer);
    const v = G.STAGES[id].video;
    if (v.src) {
      el.video.innerHTML = `<div class="vframe"><video controls preload="metadata" src="${v.src}"></video></div><p class="vcap"><b>${v.title}.</b> ${v.caption}</p>`;
      return;
    }
    el.video.innerHTML = `<div class="vframe" id="vframe"><div class="vph">
        <span class="rec"><i></i>FOOTAGE PLACEHOLDER</span>
        <div><button class="vbig" id="vbig" aria-label="Play placeholder footage">${G.icons.play}</button>
        <strong>${v.title}</strong><p>Real gameplay video of the physical station goes here.</p></div></div></div>
      <div class="vbar"><button id="vplay" aria-label="Play">${G.icons.play}</button><div class="vtrack"><i id="vprog"></i></div><span class="vtime" id="vtime">0:00 / ${fmtS(v.dur)}</span></div>
      <p class="vcap"><b>Planned clip:</b> ${v.caption} <span class="ex">Video pending</span></p>`;
    let t = 0, playing = false;
    const frame = $('#vframe'), btn = $('#vplay'), big = $('#vbig');
    const paint = () => {
      $('#vprog').style.width = `${(t / v.dur) * 100}%`;
      $('#vtime').textContent = `${fmtS(t)} / ${fmtS(v.dur)}`;
      btn.innerHTML = playing ? G.icons.pause : G.icons.play;
      btn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
      frame.classList.toggle('playing', playing);
      big.style.visibility = playing ? 'hidden' : 'visible';
    };
    const toggle = () => {
      playing = !playing;
      clearInterval(vTimer);
      if (playing) vTimer = setInterval(() => { t += 0.25; if (t >= v.dur) { t = 0; playing = false; clearInterval(vTimer); } paint(); }, 250);
      paint();
    };
    btn.addEventListener('click', toggle); big.addEventListener('click', toggle);
    paint();
  }
  function fmtS(sec) { sec = Math.floor(sec); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }

  /* ---------- Inside the PIC32 ---------- */
  function renderInsight(key, animate) {
    const ins = G.INSIGHTS[key]; if (!ins) return;
    const flow = ins.flow.map(([label, kind], i) =>
      `${i ? '<div class="arrow" aria-hidden="true"></div>' : ''}<div class="node ${kind}${animate ? ' pulse-on' : ''}" style="animation-delay:${i * 120}ms">${label}</div>`).join('');
    el.insight.innerHTML = `<div class="insight-main${animate ? ' fresh' : ''}">
        <div class="meta">${ins.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
        <h3>${ins.title}</h3>${ins.body}
        <a class="btn small alt" href="${ins.link[0]}">${ins.link[1]} →</a></div>
      <div><div class="flow-label">Signal and event flow</div><div class="sigflow" role="list" aria-label="Signal flow">${flow}</div></div>`;
    el.insight.dataset.key = key;
    renderHistory(key);
  }
  function renderHistory(showing) {
    const seen = Game.s.seen.slice().reverse();
    el.history.innerHTML = `<span>Seen so far:</span>${seen.map(k => `<button data-insight="${k}" aria-pressed="${k === showing}">${G.INSIGHTS[k] ? G.INSIGHTS[k].title : k}</button>`).join('')}`;
  }
  function insight(key) { Game.setInsight(key); renderInsight(key, true); }

  /* ---------- Status line ---------- */
  function status(msg, kind) {
    const st = $('#status'); if (!st) return;
    st.className = 'status' + (kind ? ' ' + kind : '');
    st.innerHTML = msg;
  }
  function refreshChrome() { renderBar(); renderHud(); renderPrevNext(Game.s.stage); }

  /* ---------- Recipe card ---------- */
  function recipeCard(title) {
    const s = Game.s;
    return `<div class="card recipe-card" style="padding:14px 16px;box-shadow:none;border-width:2px">
      <h4>${title}</h4><ul class="recipe-list">${G.RECIPE.map(r => {
        const p = s.picks.find(x => x.id === r.id);
        return `<li class="${p ? 'got' : ''}">${G.ingIcons[r.id]}${ingName(r.id)} × ${r.qty}${p ? ` <span class="sr-only">(picked ${p.qty})</span>✓` : ''}</li>`;
      }).join('')}</ul>
      <p style="font-size:13px;color:var(--muted);margin:8px 0 0">Example recipe for the browser game; the real ingredient list is still to come.</p></div>`;
  }

  /* ======================= STAGE 0: WELCOME ======================= */
  function typeInto(node, text) {
    if (reduce) { node.textContent = text; return; }
    node.textContent = '';
    let i = 0;
    const caret = document.createElement('span'); caret.className = 'caret';
    const t = every(() => {
      i++;
      node.textContent = text.slice(0, i);
      node.append(caret);
      if (i >= text.length) { clearInterval(t); later(() => caret.remove(), 900); }
    }, 28);
  }
  function renderWelcome() {
    const s = Game.s;
    const startLabel = s.guided && !s.treatDone ? 'Continue the run →' : s.treatDone ? 'Start a new run' : 'Start Cooking!';
    el.game.innerHTML = `<div class="scene"><div class="welcome-scene"><div class="chef-big${reduce ? '' : ' bob'}">${G.chef()}</div>
        <div class="bubble" id="bubble" aria-live="polite"></div></div></div>
      ${recipeCard("Today's order: Pumpkin Pie")}
      <div class="controls"><button class="btn" id="start">${startLabel}</button>
        <button class="btn ghost small" id="chat">Talk to Chef Gobbles</button></div>
      <div class="status" id="status">${s.guided ? 'A guided run is in progress. Your progress is saved in this browser.' : 'Press <b>Start Cooking!</b> to begin a guided, scored run, or jump to any station above to explore freely.'}</div>`;
    const bubble = $('#bubble'), chat = $('#chat');
    const last = G.DIALOGUE.length - 1;
    const say = () => typeInto(bubble, s.dialogue < 0 ? "Welcome to my kitchen! I need a pumpkin pie, and I need it now." : G.DIALOGUE[s.dialogue]);
    say();
    if (s.dialogue >= last) { chat.disabled = true; chat.textContent = 'Chef is ignoring you'; }
    chat.addEventListener('click', () => {
      if (s.dialogue >= last) return;
      s.dialogue++;
      Game.save(); clearTimers(); say();
      if (Game.s.insight !== 'welcome-chat') insight('welcome-chat');
      if (s.dialogue >= last) { chat.disabled = true; chat.textContent = 'Chef is ignoring you'; }
    });
    $('#start').addEventListener('click', () => {
      if (s.guided && !s.treatDone) { go(Game.firstIncomplete()); return; }
      const dlg = Game.s.dialogue;
      Game.reset(true);
      Object.assign(Game.s, { guided: true, startedAt: Date.now(), dialogue: dlg, stage: 'welcome' });
      Game.complete('welcome');
      insight('welcome-start');
      renderWelcome();
      status('Run started! The GobbleWatch is ticking. (In the real kitchen, 20 s of inactivity or 100 s of total play resets the game.) Head to the <b>Fridge</b>.', 'ok');
      refreshChrome();
    });
  }

  /* ======================= STAGE 1: FRIDGE ======================= */
  function renderFridge() {
    el.game.innerHTML = `<div class="scene"><div class="fridge-wrap">
        <div class="fridge" id="fridge">
          <div class="ir" title="IR door sensor"></div>
          <div class="fridge-body"><div class="lcd" id="lcd" aria-label="Fridge LCD ingredient shelf"></div><div class="lcd-status" id="lcdst"></div></div>
          <div class="door"><button class="face" id="face" aria-label="Open the fridge door" style="font:inherit;color:#603D2C;cursor:pointer;padding:0">
              <span class="magnet">${G.chef('head')}</span><span style="font:600 16px var(--display)">Tap to open</span><span class="handle"></span></button>
            <div class="back"></div></div>
        </div>
        <div class="ctrl-col">
          <div><div class="ctl-label">Joystick (or arrow keys)</div>
            <div class="joy"><button class="up" data-dir="up" aria-label="Joystick up">↑</button><button class="left" data-dir="left" aria-label="Joystick left">←</button>
            <span class="knob" id="knob"></span><button class="right" data-dir="right" aria-label="Joystick right">→</button><button class="down" data-dir="down" aria-label="Joystick down">↓</button></div></div>
          <div><div class="ctl-label">Quantity slider</div><div class="pot">
            <input type="range" min="1" max="5" step="1" id="qty" aria-label="Quantity"><span class="qty-val" id="qtyv"></span></div></div>
          <button class="btn small" id="confirm">Confirm ingredient</button>
          <button class="btn ghost small" id="doorbtn"></button>
        </div></div></div>
      <div id="basket"></div>
      <div class="status" id="status"></div>`;
    const s = Game.s;
    const fr = $('#fridge');
    paintFridge(true);
    if (!s.door) status(s.fridgeDone ? 'Fridge complete. Reopen the door if you want to change your picks.' : 'The fridge is closed. Open the door to light up the ingredient shelf.');
    else status('Door open. Use the joystick to pick an ingredient.');

    const toggleDoor = () => {
      if (!s.door) {
        s.door = true;
        if (s.fridgeDone) { s.fridgeDone = false; Game.complete('fridge', false); }
        insight('fridge-door');
        status('Door open: the IR beam changed state and the shelf lit up.');
      } else {
        s.door = false;
        if (s.picks.length < G.REQUIRED_PICKS) {
          insight('fridge-incomplete');
          status(`<b>Unfinished selection.</b> Chef Gobbles needs ${G.REQUIRED_PICKS} ingredients and your basket has ${s.picks.length}. Open the door and keep shopping.`, 'warn');
        } else {
          s.fridgeDone = true; Game.complete('fridge');
          insight('fridge-complete');
          status('<b>Fridge complete!</b> "Finally. Now get that to the mixer." Continue to the Mixer.', 'ok');
        }
      }
      Game.save(); paintFridge(); refreshChrome();
    };
    $('#face').addEventListener('click', () => { if (!s.door) toggleDoor(); });
    $('#doorbtn').addEventListener('click', toggleDoor);

    const move = dir => {
      if (!s.door) { status('The fridge is closed, so the joystick does nothing yet.', 'warn'); return; }
      const c = s.cursor, col = c % 3;
      const n = { up: c - 3, down: c + 3, left: col ? c - 1 : c, right: col < 2 ? c + 1 : c }[dir];
      if (n >= 0 && n < ING.length) s.cursor = n;
      const k = $('#knob'), d = { up: [0, -10], down: [0, 10], left: [-10, 0], right: [10, 0] }[dir];
      k.style.transform = `translate(${d[0]}px,${d[1]}px)`; later(() => (k.style.transform = ''), 160);
      Game.save(); paintFridge();
      if (Game.s.insight !== 'fridge-joystick') insight('fridge-joystick'); else pulseFlow();
    };
    el.game.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => move(b.dataset.dir)));
    el.game.onkeydown = e => {
      const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
      if (!dir || e.target.id === 'qty') return;
      e.preventDefault(); move(dir);
    };
    $('#qty').addEventListener('input', e => {
      s.qty = +e.target.value; Game.save(); paintFridge();
      if (Game.s.insight !== 'fridge-qty') insight('fridge-qty'); else pulseFlow();
    });
    $('#confirm').addEventListener('click', () => {
      if (!s.door) return;
      const ing = ING[s.cursor];
      const have = s.picks.find(p => p.id === ing.id);
      if (have) { have.qty = s.qty; status(`Updated <b>${ing.name}</b> to ${s.qty}.`); }
      else if (s.picks.length >= G.REQUIRED_PICKS) { status(`Your basket is full. Remove an ingredient first, or select one you already picked to change its amount.`, 'warn'); return; }
      else {
        s.picks.push({ id: ing.id, qty: s.qty });
        status(s.picks.length === G.REQUIRED_PICKS ? '<b>Basket full!</b> Close the fridge door to finish this station.' : `Added <b>${ing.name} × ${s.qty}</b>. ${G.REQUIRED_PICKS - s.picks.length} to go.`, s.picks.length === G.REQUIRED_PICKS ? 'ok' : '');
      }
      Game.save(); insight('fridge-confirm'); paintFridge(); refreshChrome();
    });
    $('#basket').addEventListener('click', e => {
      const b = e.target.closest('[data-rm]'); if (!b || !s.door) return;
      s.picks = s.picks.filter(p => p.id !== b.dataset.rm); Game.save(); paintFridge(); refreshChrome();
      status(`Removed ${ingName(b.dataset.rm)}.`);
    });

    function paintFridge() {
      fr.classList.toggle('open', s.door);
      $('#face').tabIndex = s.door ? -1 : 0;
      const lcd = $('#lcd');
      lcd.classList.toggle('off', !s.door);
      lcd.innerHTML = ING.map((g, i) => {
        const p = s.picks.find(x => x.id === g.id);
        return `<div class="tile${i === s.cursor && s.door ? ' cur' : ''}">${p ? `<span class="q">×${p.qty}</span>` : ''}${G.ingIcons[g.id]}<span>${g.name.toUpperCase()}</span></div>`;
      }).join('');
      $('#lcdst').textContent = s.door ? `> ${ING[s.cursor].name.toUpperCase()}  QTY ${s.qty}  [${s.picks.length}/${G.REQUIRED_PICKS}]` : '';
      $('#qty').value = s.qty; $('#qtyv').textContent = s.qty;
      el.game.querySelectorAll('.joy button, #qty, #confirm').forEach(b => (b.disabled = !s.door));
      $('#doorbtn').textContent = s.door ? 'Close the fridge door' : 'Open the fridge door';
      $('#basket').innerHTML = recipeCard("Chef's order") + `<div style="margin-top:10px;font-size:15px"><b>Your basket (${s.picks.length}/${G.REQUIRED_PICKS}):</b> ${s.picks.length ? s.picks.map(p =>
        `<span class="tag" style="margin:2px">${ingName(p.id)} × ${p.qty}${s.door ? ` <button data-rm="${p.id}" aria-label="Remove ${ingName(p.id)}" style="border:0;background:none;cursor:pointer;color:var(--terracotta-deep);font-weight:700;min-height:24px">×</button>` : ''}</span>`).join(' ') : '<span style="color:var(--muted)">empty</span>'}</div>`;
    }
  }
  function pulseFlow() {
    el.insight.querySelectorAll('.node').forEach((n, i) => { n.classList.remove('pulse-on'); void n.offsetWidth; n.style.animationDelay = `${i * 90}ms`; n.classList.add('pulse-on'); });
  }

  /* ======================= STAGE 2: MIXER ======================= */
  function renderMixer() {
    const s = Game.s;
    const pumpkin = s.picks.some(x => x.id === 'pumpkin');
    const spice = s.picks.some(x => x.id === 'spice') ? [[140, 150], [200, 140], [175, 205], [130, 195], [212, 188], [160, 118]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#7A4A26"/>`).join('') : '';
    const empty = !s.picks.length;
    el.game.innerHTML = `<div class="scene"><div class="mixer-scene" id="mscene">
        <svg viewBox="0 0 340 320" role="img" aria-label="Mixing bowl seen from above, rotated by a servo">
          <rect x="250" y="16" width="78" height="56" rx="10" fill="#8DA879" stroke="#603D2C" stroke-width="3"/>
          <text x="289" y="50" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" fill="#22311A" font-weight="600">SERVO</text>
          <circle class="led" id="led" cx="316" cy="28" r="6" fill="#5A4A40" stroke="#603D2C" stroke-width="2"/>
          <path d="M260 72 L222 112" stroke="#603D2C" stroke-width="6" stroke-linecap="round"/>
          <g class="bowl-rot">
            <circle cx="170" cy="170" r="128" fill="#E9DCC9" stroke="#603D2C" stroke-width="4"/>
            <path d="M170 42 v22" stroke="#603D2C" stroke-width="5" stroke-linecap="round"/>
            <circle cx="170" cy="170" r="108" fill="#F7EFE2" stroke="#C9B49A" stroke-width="3"/>
            <g><circle cx="170" cy="170" r="88" fill="${empty ? '#F1E6D6' : pumpkin ? '#E9A35E' : '#F2D9A6'}"/>
              ${empty ? '' : '<path d="M170 170 m-60 0 a60 60 0 1 0 60 -60 a40 40 0 1 1 -40 40 a20 20 0 1 0 20 -20" fill="none" stroke="#C97F3C" stroke-opacity=".55" stroke-width="6" stroke-linecap="round"/>'}${spice}</g>
          </g>
        </svg></div></div>
      <div class="progress" aria-hidden="true"><i id="mprog"></i></div>
      <div class="controls"><button class="btn" id="mix">${s.mixerDone ? 'Mix again' : 'Press the mixer button'}</button></div>
      <div class="status" id="status"></div>`;
    $('#mprog').style.width = s.mixerDone ? '100%' : '0%';
    status(s.mixerDone ? 'Batter is mixed. On to the oven!' : empty ? 'The bowl is empty because the fridge was skipped. The servo will still rotate it, for science.' : 'Your ingredients are in the bowl. Press the mixer button to start the servo.', s.mixerDone ? 'ok' : '');
    $('#mix').addEventListener('click', () => {
      const btn = $('#mix'); btn.disabled = true; btn.textContent = 'Mixing…';
      $('#mscene').classList.add('mixing'); $('#led').setAttribute('fill', '#6FCF5B');
      insight('mixer-start'); status('The servo is rotating the bowl. MixerService is in its mixing state while the timer counts down.');
      const t0 = Date.now();
      const t = every(() => {
        const f = Math.min(1, (Date.now() - t0) / G.MIX_MS);
        $('#mprog').style.width = `${f * 100}%`;
        if (f >= 1) {
          clearInterval(t);
          $('#mscene').classList.remove('mixing'); $('#led').setAttribute('fill', '#5A4A40');
          s.mixerDone = true; Game.complete('mixer');
          insight('mixer-done');
          status('<b>Mixing complete!</b> "Smooth. Now don\'t you dare burn it." Continue to the Oven.', 'ok');
          btn.disabled = false; btn.textContent = 'Mix again';
          refreshChrome();
        }
      }, 50);
    });
  }

  /* ======================= STAGE 3: OVEN ======================= */
  const ZONES = {
    yellow: { label: 'Underbaked (yellow)', chef: '"Still raw in the middle. Bold choice."', win: '#F4C987', treat: '#F2DDB0' },
    green: { label: 'Perfectly baked (green)', chef: '"Gobble-tastic! Golden and perfect."', win: '#E8A54B', treat: '#D9A15D' },
    red: { label: 'Overbaked (red)', chef: '"Crispy. Very, very crispy."', win: '#B4512C', treat: '#8E4F28' },
    burnt: { label: 'Burnt (no stop)', chef: '"Is that... charcoal? In MY kitchen?"', win: '#2A1C15', treat: '#3A2418' }
  };
  function arc(f0, f1, r) {
    const p = f => [150 + r * Math.cos(Math.PI * (1 - f)), 150 - r * Math.sin(Math.PI * (1 - f))];
    const [x0, y0] = p(f0), [x1, y1] = p(f1);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  function renderOven() {
    const s = Game.s, O = G.OVEN, T = O.yellow + O.green + O.red;
    const fy = O.yellow / T, fg = (O.yellow + O.green) / T;
    const z = s.oven && ZONES[s.oven.zone];
    el.game.innerHTML = `<div class="scene"><div class="oven-scene">
        <svg viewBox="0 0 220 210" role="img" aria-label="Oven with a treat visible through the window">
          <rect x="10" y="10" width="200" height="190" rx="16" fill="#BD6D3E" stroke="#603D2C" stroke-width="4"/>
          <rect x="10" y="10" width="200" height="40" rx="16" fill="#A55A2F" stroke="#603D2C" stroke-width="4"/>
          ${[40, 75, 110].map(x => `<circle cx="${x}" cy="30" r="9" fill="#FFF7E9" stroke="#603D2C" stroke-width="3"/>`).join('')}
          <rect x="140" y="24" width="56" height="12" rx="4" fill="#3A2418"/>
          <rect class="oven-window" id="owin" x="32" y="68" width="156" height="104" rx="12" fill="${z ? z.win : '#4A3022'}" stroke="#603D2C" stroke-width="4"/>
          <path d="M44 150 h132" stroke="#9C8E80" stroke-width="4"/>
          <ellipse id="otreat" cx="110" cy="140" rx="36" ry="12" fill="${z ? z.treat : '#F2DDB0'}" stroke="#603D2C" stroke-width="3"/>
          <rect x="60" y="182" width="100" height="8" rx="4" fill="#603D2C"/>
        </svg>
        <div>
          <div style="background:#1E2B22;border:4px solid #3B3B3B;border-radius:14px;padding:10px 10px 4px">
            <svg viewBox="0 0 300 170" role="img" aria-label="Oven gauge on the Kitchen LCD">
              <path d="${arc(0, fy, 110)}" stroke="#F4C987" stroke-width="26" fill="none"/>
              <path d="${arc(fy, fg, 110)}" stroke="#7FBF5E" stroke-width="26" fill="none"/>
              <path d="${arc(fg, 1, 110)}" stroke="#D9573B" stroke-width="26" fill="none"/>
              <g id="needle" style="transform-origin:150px 150px;transform:rotate(-90deg)"><path d="M150 150 L146 146 L150 52 L154 146 Z" fill="#FFF7E9" stroke="#603D2C" stroke-width="2"/></g>
              <circle cx="150" cy="150" r="10" fill="#F4C987" stroke="#603D2C" stroke-width="3"/>
              <text x="150" y="112" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="15" fill="#BFE3A9" id="ozone">READY</text>
            </svg></div>
          <div class="gauge-legend" style="margin-top:8px"><span><i style="background:#F4C987"></i>Yellow ${O.yellow / 1000} s</span><span><i style="background:#7FBF5E"></i>Green ${O.green / 1000} s</span><span><i style="background:#D9573B"></i>Red ${O.red / 1000} s</span></div>
        </div></div></div>
      <div class="controls"><button class="btn" id="obtn">${s.oven ? 'Press the oven button to bake again' : 'Press the oven button to start'}</button></div>
      <div class="status" id="status"></div>`;
    if (s.oven) status(`<b>${z.label}</b> ${z.chef} (+${s.oven.points} pts). You can bake again or continue to the results.`, s.oven.zone === 'green' ? 'ok' : 'warn');
    else status(s.mixerDone ? 'The batter is ready. Press the oven button to start baking, then press it again during the green phase.' : 'The mixer was skipped, but you can still try the timing game.');
    // One oven button, as on the physical kitchen: the first press starts baking, the next press stops it.
    const needle = $('#needle'), zone = $('#ozone'), btn = $('#obtn');
    let t0 = 0, phase = null, tick = null;
    const finish = zoneId => {
      clearInterval(tick); tick = null;
      const zz = ZONES[zoneId];
      s.oven = { zone: zoneId, points: Game.OVEN_POINTS[zoneId], label: zz.label }; s.ovenTries++;
      Game.complete('oven');
      $('#owin').setAttribute('fill', zz.win); $('#otreat').setAttribute('fill', zz.treat);
      zone.textContent = zoneId.toUpperCase();
      insight(zoneId === 'burnt' ? 'oven-burnt' : 'oven-stop');
      status(`<b>${zz.label}</b> ${zz.chef} (+${s.oven.points} pts)`, zoneId === 'green' ? 'ok' : 'warn');
      btn.textContent = 'Press the oven button to bake again';
      refreshChrome();
    };
    const start = () => {
      t0 = Date.now(); phase = null;
      btn.textContent = 'Press the oven button to stop!';
      $('#owin').setAttribute('fill', '#F7D9A0'); $('#otreat').setAttribute('fill', '#F2DDB0');
      status('Baking… press the oven button again during the <b>green</b> phase.');
      tick = every(() => {
        const e = Date.now() - t0, f = Math.min(1, e / T);
        needle.style.transform = `rotate(${-90 + 180 * f}deg)`;
        const ph = e < O.yellow ? 'yellow' : e < O.yellow + O.green ? 'green' : e < T ? 'red' : 'done';
        if (ph !== phase) {
          phase = ph;
          if (ph === 'done') { finish('burnt'); return; }
          zone.textContent = ph.toUpperCase();
          insight({ yellow: 'oven-start', green: 'oven-green', red: 'oven-red' }[ph]);
        }
      }, 30);
    };
    btn.addEventListener('click', () => { if (tick) { if (phase && phase !== 'done') finish(phase); } else start(); });
    if (s.oven) needle.style.transform = `rotate(${({ yellow: -55, green: 0, red: 55, burnt: 90 })[s.oven.zone]}deg)`;
  }

  /* ======================= STAGE 4: TREAT & RESULTS ======================= */
  function renderResults() {
    const s = Game.s;
    el.game.innerHTML = `<div class="scene"><div class="treat-scene">
        <svg viewBox="0 0 220 270" id="disp" class="${s.treatEarned ? 'dispensed' : ''}" role="img" aria-label="Treat dispenser">
          <path d="M40 20 h140 l-30 70 h-80 Z" fill="#FFF7E9" stroke="#603D2C" stroke-width="4" stroke-linejoin="round"/>
          ${[[80, 50], [110, 44], [140, 50], [95, 70], [125, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#D9A15D" stroke="#603D2C" stroke-width="2.5"/>`).join('')}
          <rect x="60" y="90" width="100" height="70" rx="10" fill="#BD6D3E" stroke="#603D2C" stroke-width="4"/>
          <rect x="74" y="104" width="72" height="22" rx="5" fill="#1E2B22"/><text x="110" y="120" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#BFE3A9">${s.treatDone ? (s.treatEarned ? 'ENJOY!' : 'NO TREAT') : 'READY'}</text>
          <circle cx="110" cy="142" r="8" fill="#F4C987" stroke="#603D2C" stroke-width="2.5"/>
          <path d="M92 160 h36 v26 h-36 Z" fill="#8A5A3C" stroke="#603D2C" stroke-width="4"/>
          <ellipse cx="110" cy="250" rx="70" ry="12" fill="#FFF" stroke="#603D2C" stroke-width="4"/>
          <g class="cookie"><circle cx="110" cy="232" r="18" fill="#D9A15D" stroke="#603D2C" stroke-width="3"/><circle cx="104" cy="227" r="3" fill="#603D2C"/><circle cx="117" cy="231" r="3" fill="#603D2C"/><circle cx="108" cy="239" r="2.5" fill="#C0392B"/></g>
        </svg>
        <div class="scoreboard" id="board"></div></div></div>
      <div class="controls"><button class="btn" id="disp-btn"${s.treatDone ? ' disabled' : ''}>${s.treatDone ? (s.treatEarned ? 'Treat dispensed' : 'No treat this time') : 'Reveal the verdict'}</button>
        <button class="btn ghost small" id="how-score">How is this scored?</button></div>
      <div class="status" id="status"></div>
      <div class="result-actions"><a class="btn alt" href="engineering.html">Explore the Engineering Report</a>
        <button class="btn" id="again">Play Again</button></div>`;
    paintBoard();
    status(s.treatDone ? reaction() : 'Chef Gobbles is ready to judge. A treat is dispensed only for a perfect score, or a perfect fridge plus a yellow-phase oven stop.', s.treatDone ? (s.treatEarned ? 'ok' : 'warn') : '');
    $('#disp-btn').addEventListener('click', () => {
      const b = $('#disp-btn'); b.disabled = true;
      const earned = Game.treatEarned();
      const done = () => {
        s.treatDone = true; s.treatEarned = earned; s.finishedAt = s.finishedAt || Date.now();
        Game.complete('results');
        $('#disp').classList.remove('dispensing');
        if (earned) $('#disp').classList.add('dispensed');
        $('#disp text').textContent = earned ? 'ENJOY!' : 'NO TREAT';
        b.textContent = earned ? 'Treat dispensed' : 'No treat this time';
        paintBoard(); status(reaction(), earned ? 'ok' : 'warn'); refreshChrome();
      };
      if (earned) {
        b.textContent = 'Dispensing…';
        $('#disp').classList.add('dispensing');
        insight('treat-dispense');
        later(done, reduce ? 50 : 1400);
      } else {
        insight('treat-none');
        done();
      }
    });
    $('#how-score').addEventListener('click', () => insight('results-score'));
    $('#again').addEventListener('click', () => {
      Game.reset(true);
      Game.setInsight('results-reset');
      go('welcome');
      G.toast('Fresh apron, fresh start. Press Start Cooking! for a new run.');
    });
    function reaction() {
      const t = Game.score().total, e = s.treatEarned;
      const line = e ? (t >= 85 ? '"Gobble-tastic! You may stay in my kitchen."' : '"Underbaked, but your ingredients were perfect. Fine, take a treat."')
        : (t >= 60 ? '"Not bad, but not good enough for a treat."' : '"Did you cook this with your eyes closed?"');
      return `${e ? '<b>Treat earned!</b> ' : '<b>No treat this time.</b> '}<b>Chef Gobbles says:</b> ${line}`;
    }
    function paintBoard() {
      const sc = Game.score(), m = Game.mode();
      const line = (label, pts, max, miss) => `<li class="${miss ? 'miss' : ''}"><span>${label}</span><b>${pts} / ${max}</b></li>`;
      $('#board').innerHTML = `<div style="display:flex;align-items:center;gap:12px"><div style="width:64px;flex:none">${G.chef('head')}</div>
          <div><div style="font-size:14px;color:var(--muted)">${s.treatDone ? 'Final score' : 'Score so far'}</div><div class="total">${sc.total}<small> / 100</small></div></div></div>
        <ul class="scorelines">
          ${sc.detail.map(d => line(`${ingName(d.r.id)} × ${d.r.qty}${d.p ? (d.p.qty === d.r.qty ? ' ✓' : ` (you: ${d.p.qty})`) : ' (missing)'}`, d.pts, 10, !d.p)).join('')}
          ${line('Mixer', sc.mixer, 20, !s.mixerDone)}
          ${line(s.oven ? `Oven: ${s.oven.label}` : 'Oven (not baked)', sc.oven, 50, !s.oven)}
          <li class="${s.treatDone && !s.treatEarned ? 'miss' : ''}"><span>Treat</span><b>${s.treatDone ? (s.treatEarned ? 'Earned' : 'Not earned') : (Game.treatEarned() ? 'On track' : 'Not yet')}</b></li>
        </ul>
        <p style="font-size:14px;margin:10px 0 0">${m === 'complete' ? '<b>Complete scored playthrough.</b>' : m === 'explore' ? '<b>Free exploration:</b> stations were skipped or played outside a guided run, so this is not a scored playthrough.' : m === 'guided' ? 'Guided run in progress.' : 'No run started.'}
        ${s.guided && s.startedAt ? ` GobbleWatch: ${fmt((s.finishedAt || Date.now()) - s.startedAt)}.` : ''}</p>
        <p style="font-size:12.5px;color:var(--muted);margin:6px 0 0">Treat rule matches the physical game. Point values are illustrative, not the PIC32's.</p>`;
    }
  }

  /* ---------- Routing ---------- */
  const RENDER = { welcome: renderWelcome, fridge: renderFridge, mixer: renderMixer, oven: renderOven, results: renderResults };
  function go(id, opts = {}) {
    if (!G.STAGES[id]) id = 'welcome';
    const s = Game.s;
    if (s.guided && !s.treatDone && !s.skipped && ORDER.indexOf(id) > ORDER.indexOf(Game.firstIncomplete())) {
      s.skipped = true;
      G.toast('You jumped ahead, so this run now counts as free exploration.');
    }
    clearTimers();
    el.game.onkeydown = null;
    s.stage = id;
    const cur = G.INSIGHTS[s.insight];
    if (!cur || cur.stage !== id) Game.setInsight(G.STAGES[id].intro); else Game.save();
    if (location.hash.slice(1) !== id) {
      try { history.replaceState(null, '', '#' + id); } catch (e) { location.hash = id; }
    }
    renderHead(id); renderVideo(id); RENDER[id](); renderInsight(s.insight, !opts.initial); refreshChrome();
    if (!opts.initial) { const top = $('#stage-head').getBoundingClientRect().top + window.scrollY - 150; if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' }); }
  }

  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
    const h = e.target.closest('[data-insight]'); if (h) { renderInsight(h.dataset.insight, true); }
  });
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (G.STAGES[h] && h !== Game.s.stage) go(h); });

  /* Restart (in-page dialog; native confirm() is blocked in some hosts) */
  const modal = $('#restart-modal');
  $('#restart').addEventListener('click', () => { modal.classList.add('open'); $('#restart-yes').focus(); });
  $('#restart-no').addEventListener('click', () => { modal.classList.remove('open'); $('#restart').focus(); });
  modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') modal.classList.remove('open'); });
  $('#restart-yes').addEventListener('click', () => {
    modal.classList.remove('open');
    Game.reset(false);
    go('welcome');
    G.toast('Game restarted.');
  });

  const fromHash = location.hash.slice(1);
  go(G.STAGES[fromHash] ? fromHash : Game.s.stage, { initial: true });
})();
