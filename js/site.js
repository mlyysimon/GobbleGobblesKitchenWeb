/* Gobble Gobbles' Kitchen (GobbleGobbleGadgets) — shared site chrome: nav, footer, illustrations, report TOC, lightbox, copy buttons.
   Plain JS, no build step. Every page includes this file first. */
(function () {
  const GGG = (window.GGG = window.GGG || {});

  /* ---------- Illustrations (original artwork, inline SVG) ---------- */
  GGG.chef = function (mode) {
    const head = mode === 'head';
    const vb = head ? '38 6 124 124' : '0 0 200 230';
    const tail = head ? '' : [-64, -42, -21, 0, 21, 42, 64].map((a, i) =>
      `<ellipse cx="100" cy="78" rx="17" ry="62" transform="rotate(${a} 100 140)" fill="${['#BD6D3E', '#F4C987', '#8DA879', '#BD6D3E', '#8DA879', '#F4C987', '#BD6D3E'][i]}" stroke="#603D2C" stroke-width="3"/>`).join('');
    const body = head ? '' : `
      <path d="M78 196 l-6 22 M72 218 h-10 M72 218 h10 M122 196 l6 22 M128 218 h-10 M128 218 h10" stroke="#E08A2E" stroke-width="5" stroke-linecap="round" fill="none"/>
      <ellipse cx="100" cy="152" rx="56" ry="52" fill="#8A5A3C" stroke="#603D2C" stroke-width="3"/>
      <ellipse cx="100" cy="164" rx="34" ry="34" fill="#C48D63"/>
      <path d="M70 116 L100 140 L130 116 Z" fill="#D9483B" stroke="#603D2C" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="100" cy="136" r="5" fill="#F4C987" stroke="#603D2C" stroke-width="2"/>
      <path d="M46 150 q-12 18 4 34" stroke="#603D2C" stroke-width="3" fill="#7A4D33"/>
      <path d="M154 150 q14 10 10 30 l-10 -4" stroke="#603D2C" stroke-width="3" fill="#7A4D33"/>
      <g transform="rotate(28 166 170)"><rect x="163" y="140" width="6" height="38" rx="3" fill="#B9AA98" stroke="#603D2C" stroke-width="2"/><path d="M166 140 c-12 -8 -12 -30 0 -34 c12 4 12 26 0 34 M166 140 c-5 -8 -5 -28 0 -34 c5 6 5 26 0 34" fill="none" stroke="#603D2C" stroke-width="2"/></g>`;
    return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Chef Gobbles, a turkey in a chef's hat">
      ${tail}${body}
      <circle cx="100" cy="88" r="34" fill="#A26B48" stroke="#603D2C" stroke-width="3"/>
      <g fill="#FFFFFF" stroke="#603D2C" stroke-width="3">
        <rect x="76" y="44" width="48" height="20" rx="4"/>
        <circle cx="80" cy="38" r="15"/><circle cx="120" cy="38" r="15"/><circle cx="100" cy="28" r="18"/>
      </g>
      <path d="M78 50 h44" stroke="#603D2C" stroke-width="3"/>
      <circle cx="88" cy="84" r="8" fill="#fff" stroke="#603D2C" stroke-width="2.5"/><circle cx="112" cy="84" r="8" fill="#fff" stroke="#603D2C" stroke-width="2.5"/>
      <circle cx="90" cy="86" r="3.6" fill="#2B1A12"/><circle cx="110" cy="86" r="3.6" fill="#2B1A12"/>
      <path d="M79 73 l15 4 M121 73 l-15 4" stroke="#603D2C" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M92 96 L108 96 L100 108 Z" fill="#F4A23C" stroke="#603D2C" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M104 104 q8 6 2 18 q-6 -4 -6 -12" fill="#D9483B" stroke="#603D2C" stroke-width="2.5"/>
    </svg>`;
  };

  const I = (body, vb) => `<svg viewBox="${vb || '0 0 64 64'}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
  const S = 'stroke="#603D2C" stroke-width="3" stroke-linejoin="round"';
  GGG.icons = {
    welcome: I(`<rect x="18" y="34" width="28" height="16" rx="3" fill="#fff" ${S}/><circle cx="22" cy="28" r="9" fill="#fff" ${S}/><circle cx="42" cy="28" r="9" fill="#fff" ${S}/><circle cx="32" cy="22" r="11" fill="#fff" ${S}/><path d="M20 40 h24" ${S}/>`),
    fridge: I(`<rect x="16" y="6" width="32" height="52" rx="6" fill="#F2EEE6" ${S}/><path d="M16 26 h32" ${S}/><rect x="40" y="12" width="4" height="9" rx="2" fill="#B9AA98"/><rect x="40" y="32" width="4" height="14" rx="2" fill="#B9AA98"/><rect x="22" y="34" width="12" height="9" rx="2" fill="#8DA879"/>`),
    mixer: I(`<path d="M10 32 h44 a22 18 0 0 1 -44 0 Z" fill="#F4C987" ${S}/><path d="M32 6 v24 M26 12 c0 10 12 10 12 0" fill="none" ${S}/><ellipse cx="32" cy="32" rx="22" ry="4" fill="#E8B26A" ${S}/>`),
    oven: I(`<rect x="8" y="10" width="48" height="44" rx="6" fill="#BD6D3E" ${S}/><rect x="15" y="24" width="34" height="22" rx="4" fill="#F4C987" ${S}/><circle cx="18" cy="17" r="3" fill="#fff"/><circle cx="28" cy="17" r="3" fill="#fff"/><path d="M38 17 h12" ${S}/>`),
    results: I(`<circle cx="32" cy="34" r="22" fill="#D9A15D" ${S}/><circle cx="24" cy="28" r="3.5" fill="#603D2C"/><circle cx="38" cy="25" r="3" fill="#603D2C"/><circle cx="36" cy="40" r="3.5" fill="#603D2C"/><circle cx="25" cy="42" r="2.6" fill="#603D2C"/><path d="M46 8 l2 5 5 1 -4 3 1 5 -4 -3 -4 3 1 -5 -4 -3 5 -1 Z" fill="#F4C987" stroke="#603D2C" stroke-width="2"/>`),
    gear: I(`<circle cx="32" cy="32" r="12" fill="#8DA879" ${S}/><path d="M32 6 v10 M32 48 v10 M6 32 h10 M48 32 h10 M14 14 l7 7 M43 43 l7 7 M14 50 l7 -7 M43 21 l7 -7" ${S} stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#fff" ${S}/>`),
    bolt: I(`<path d="M36 4 L14 36 h14 l-6 24 L50 26 H34 Z" fill="#F4C987" ${S}/>`),
    code: I(`<rect x="6" y="10" width="52" height="44" rx="6" fill="#fff" ${S}/><path d="M24 24 l-8 8 8 8 M40 24 l8 8 -8 8 M35 22 l-6 20" fill="none" ${S} stroke-linecap="round"/>`),
    wrench: I(`<path d="M40 8 a12 12 0 0 0 -12 16 L8 44 l12 12 20 -20 a12 12 0 0 0 16 -12 l-8 6 -8 -2 -2 -8 Z" fill="#B9AA98" ${S}/>`),
    flask: I(`<path d="M24 6 h16 M27 6 v18 L12 52 a4 4 0 0 0 4 6 h32 a4 4 0 0 0 4 -6 L37 24 V6" fill="#fff" ${S}/><path d="M17 44 h30 l4 8 a2 2 0 0 1 -2 3 H15 a2 2 0 0 1 -2 -3 Z" fill="#8DA879"/>`),
    sitemap: I(`<rect x="22" y="6" width="20" height="14" rx="3" fill="#F4C987" ${S}/><rect x="4" y="42" width="18" height="14" rx="3" fill="#fff" ${S}/><rect x="23" y="42" width="18" height="14" rx="3" fill="#fff" ${S}/><rect x="42" y="42" width="18" height="14" rx="3" fill="#fff" ${S}/><path d="M32 20 v22 M13 42 v-10 h38 v10" fill="none" ${S}/>`),
    camera: I(`<rect x="6" y="18" width="52" height="36" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="36" r="10" fill="none" stroke="currentColor" stroke-width="3"/><path d="M22 18 l4 -8 h12 l4 8" fill="none" stroke="currentColor" stroke-width="3"/>`),
    video: I(`<rect x="4" y="16" width="40" height="32" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M44 28 l16 -9 v26 l-16 -9 Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`),
    diagram: I(`<rect x="6" y="8" width="20" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="38" y="8" width="20" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="22" y="42" width="20" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M16 22 v10 h32 v-10 M32 32 v10" fill="none" stroke="currentColor" stroke-width="3"/>`),
    play: I(`<path d="M18 10 L52 32 L18 54 Z" fill="currentColor"/>`),
    pause: I(`<rect x="14" y="10" width="12" height="44" rx="2" fill="currentColor"/><rect x="38" y="10" width="12" height="44" rx="2" fill="currentColor"/>`)
  };
  GGG.ingIcons = {
    flour: I(`<path d="M12 14 h24 l4 30 H8 Z" fill="#F7F1E6" stroke="#603D2C" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 14 l3 -6 h18 l3 6" fill="#E9DDC9" stroke="#603D2C" stroke-width="2.5"/><path d="M18 28 c4 -6 8 -6 12 0 c-4 6 -8 6 -12 0" fill="#F4C987" stroke="#603D2C" stroke-width="2"/>`, '0 0 48 48'),
    sugar: I(`<rect x="6" y="22" width="16" height="16" rx="2" fill="#fff" stroke="#603D2C" stroke-width="2.5"/><rect x="24" y="22" width="16" height="16" rx="2" fill="#fff" stroke="#603D2C" stroke-width="2.5"/><rect x="15" y="6" width="16" height="16" rx="2" fill="#fff" stroke="#603D2C" stroke-width="2.5"/>`, '0 0 48 48'),
    eggs: I(`<ellipse cx="17" cy="28" rx="10" ry="13" fill="#FFF7E9" stroke="#603D2C" stroke-width="2.5"/><ellipse cx="32" cy="26" rx="10" ry="13" fill="#F3DDBF" stroke="#603D2C" stroke-width="2.5"/>`, '0 0 48 48'),
    butter: I(`<path d="M6 30 l10 -12 h26 v14 l-10 8 H6 Z" fill="#F4D266" stroke="#603D2C" stroke-width="2.5" stroke-linejoin="round"/><path d="M6 30 h26 l10 -12 M32 30 v10" fill="none" stroke="#603D2C" stroke-width="2.5"/>`, '0 0 48 48'),
    milk: I(`<path d="M14 16 l5 -8 h10 l5 8 v26 H14 Z" fill="#fff" stroke="#603D2C" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 16 h20" stroke="#603D2C" stroke-width="2.5"/><rect x="18" y="24" width="12" height="10" rx="2" fill="#8DA879"/>`, '0 0 48 48'),
    pumpkin: I(`<path d="M24 10 q2 -5 7 -6" fill="none" stroke="#5E7A4C" stroke-width="3" stroke-linecap="round"/><ellipse cx="15" cy="28" rx="9" ry="13" fill="#D9783A" stroke="#603D2C" stroke-width="2.5"/><ellipse cx="33" cy="28" rx="9" ry="13" fill="#D9783A" stroke="#603D2C" stroke-width="2.5"/><ellipse cx="24" cy="28" rx="10" ry="15" fill="#E88A45" stroke="#603D2C" stroke-width="2.5"/>`, '0 0 48 48'),
    spice: I(`<rect x="13" y="16" width="22" height="28" rx="4" fill="#C97F3C" stroke="#603D2C" stroke-width="2.5"/><rect x="11" y="8" width="26" height="9" rx="3" fill="#8A5A3C" stroke="#603D2C" stroke-width="2.5"/><rect x="17" y="24" width="14" height="10" rx="2" fill="#FFF7E9"/>`, '0 0 48 48'),
    cranberry: I(`<circle cx="16" cy="30" r="9" fill="#C0392B" stroke="#603D2C" stroke-width="2.5"/><circle cx="31" cy="32" r="8" fill="#D9483B" stroke="#603D2C" stroke-width="2.5"/><circle cx="24" cy="18" r="8" fill="#A93226" stroke="#603D2C" stroke-width="2.5"/><path d="M24 10 q4 -6 10 -4" fill="none" stroke="#5E7A4C" stroke-width="2.5"/>`, '0 0 48 48')
  };

  /* ---------- Header and footer ---------- */
  const page = document.body.dataset.page || '';
  // Engineering Report: table-of-contents landing page plus six report pages, in reading order.
  const engPages = [
    ['engineering.html', 'Report contents', 'engineering'],
    ['function.html', 'Function', 'function'],
    ['process.html', 'Design Process', 'process'],
    ['mechanical.html', 'Mechanical Design', 'mechanical'],
    ['electrical.html', 'Electrical Design', 'electrical'],
    ['software.html', 'Software Design', 'software'],
    ['wisdom.html', 'Gems of Wisdom', 'wisdom']
  ];
  GGG.engPages = engPages;
  const isEng = engPages.some(p => p[2] === page);
  const cur = (cond) => (cond ? ' aria-current="page"' : '');
  const head = document.createElement('header');
  head.className = 'site-head';
  head.innerHTML = `<a class="skip" href="#main">Skip to content</a>
    <nav class="wrap" aria-label="Main">
      <a class="brand" href="index.html">${GGG.chef('head')}<span>Gobble <span class="gg">Gobbles'</span> Kitchen</span></a>
      <button class="nav-toggle" aria-expanded="false" aria-controls="nav-links">Menu</button>
      <ul class="nav-links" id="nav-links">
        <li><a href="index.html"${cur(page === 'home')}>Home</a></li>
        <li><a href="play.html"${cur(page === 'play')}>Play &amp; Learn</a></li>
        <li class="has-sub"><a href="engineering.html"${cur(isEng)}>Engineering Report</a>
          <ul class="sub">${engPages.slice(1).map((p, i) => `<li><a href="${p[0]}">${i + 1}. ${p[1]}</a></li>`).join('')}</ul></li>
      </ul>
    </nav>`;
  document.body.prepend(head);
  const tog = head.querySelector('.nav-toggle'), links = head.querySelector('.nav-links');
  tog.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    tog.setAttribute('aria-expanded', open);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && links.classList.contains('open')) { links.classList.remove('open'); tog.setAttribute('aria-expanded', 'false'); tog.focus(); } });

  const foot = document.createElement('footer');
  foot.className = 'site-foot';
  foot.innerHTML = `<div class="checker" style="margin-top:-40px;margin-bottom:34px"></div>
    <div class="wrap">
      <div><h4>Gobble Gobbles' Kitchen</h4>
        <p>An interactive cooking game by team GobbleGobbleGadgets for Stanford ME218A Smart Product Design, Fall 2026. Play the game. See the engineering. Meet the kitchen.</p>
        <p style="font-size:13.5px;opacity:.8">Design prototype. Photos, videos, schematics and measured results are placeholders until the team supplies verified material.</p></div>
      <div><h4>Explore</h4><ul>
        <li><a href="index.html#gallery">Kitchen in action</a></li><li><a href="play.html">Play &amp; Learn</a></li>
        <li><a href="engineering.html">Engineering Report</a></li><li><a href="index.html#team">Meet the Team</a></li></ul></div>
      <div><h4>Report quick links</h4><ul>
        <li><a href="function.html">Function</a></li>
        <li><a href="electrical.html#schematic">Complete schematic</a></li>
        <li><a href="software.html#source">Header and code listings</a></li>
        <li><a href="mechanical.html#bom">Complete project BOM</a></li>
        <li><a href="wisdom.html">Gems of Wisdom</a></li></ul></div>
    </div>`;
  document.body.append(foot);

  /* ---------- Placeholder icons + chef slots ---------- */
  document.querySelectorAll('.ph[data-kind]').forEach(el => {
    const ico = GGG.icons[el.dataset.kind] || GGG.icons.camera;
    el.insertAdjacentHTML('afterbegin', `<div class="ph-ico">${ico}</div>`);
  });
  document.querySelectorAll('[data-chef]').forEach(el => { el.innerHTML = GGG.chef(el.dataset.chef); });
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = GGG.icons[el.dataset.icon] || ''; });

  /* ---------- Report: anchors, TOC, scroll-spy ---------- */
  const report = document.querySelector('.report');
  const toc = document.querySelector('.toc');
  if (report && toc) {
    const hs = [...report.querySelectorAll('h2[id], h3[id]')];
    hs.forEach(h => h.insertAdjacentHTML('afterbegin', `<a class="anchor" href="#${h.id}" aria-label="Link to this section">#</a>`));
    const open = window.matchMedia('(min-width: 961px)').matches ? ' open' : '';
    toc.innerHTML = `<details${open}><summary>On this page</summary><ol>${hs.map(h =>
      `<li class="l${h.tagName[1]}"><a href="#${h.id}">${h.textContent.replace(/^#/, '')}</a></li>`).join('')}</ol>
      ${isEng ? `<div class="eng-pages"><b style="font-family:var(--display);font-weight:600">Engineering report</b>${engPages.map((p, i) => `<a href="${p[0]}"${cur(p[2] === page)}>${i ? i + '. ' : ''}${p[1]}</a>`).join('')}</div>` : ''}</details>`;
    const map = new Map([...toc.querySelectorAll('ol a')].map(a => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          toc.querySelectorAll('a.active').forEach(a => a.classList.remove('active'));
          const a = map.get(en.target.id); if (a) a.classList.add('active');
        }
      });
    }, { rootMargin: '-90px 0px -70% 0px' });
    hs.forEach(h => spy.observe(h));
  }

  /* ---------- Lightbox for diagrams ---------- */
  const lb = document.createElement('div');
  lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Enlarged figure');
  lb.innerHTML = '<div class="lb-inner"><button class="lb-close" aria-label="Close">×</button><div class="lb-scroll"></div></div>';
  document.body.append(lb);
  let lastFocus = null;
  const closeLb = () => { lb.classList.remove('open'); if (lastFocus) lastFocus.focus(); };
  lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.lb-close')) closeLb(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && lb.classList.contains('open')) closeLb(); });
  document.querySelectorAll('.frame.zoomable').forEach(f => {
    f.tabIndex = 0; f.setAttribute('role', 'button'); f.setAttribute('aria-label', 'Enlarge figure');
    const go = () => { lastFocus = f; lb.querySelector('.lb-scroll').innerHTML = f.innerHTML; lb.classList.add('open'); lb.querySelector('.lb-close').focus(); };
    f.addEventListener('click', go);
    f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  /* ---------- Copy buttons on code blocks ---------- */
  document.querySelectorAll('.code').forEach(c => {
    const btn = c.querySelector('.copy'); if (!btn) return;
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(c.querySelector('pre').innerText); btn.textContent = 'Copied'; }
      catch (e) { btn.textContent = 'Select & copy'; }
      setTimeout(() => (btn.textContent = 'Copy'), 1600);
    });
  });

  /* ---------- Stacked tables on phones: label each cell with its column header ---------- */
  document.querySelectorAll('table.stack').forEach(t => {
    const heads = [...t.querySelectorAll('thead th')].map(th => th.textContent);
    t.querySelectorAll('tbody tr').forEach(tr => [...tr.cells].forEach((td, i) => { td.dataset.l = heads[i] || ''; }));
  });

  /* ---------- Source listings: <pre data-src="code/File.c"> loads the real file next to the site ---------- */
  document.querySelectorAll('pre[data-src]').forEach(async pre => {
    const path = pre.dataset.src;
    try {
      // Try the real file first, then a .txt copy (for hosts that will not serve .c/.h files).
      let r = await fetch(path, { cache: 'no-cache' }).catch(() => null);
      if (!r || !r.ok) r = await fetch(path + '.txt', { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      pre.querySelector('code').textContent = await r.text();
    } catch (e) {
      pre.querySelector('code').textContent = `/* ${path} could not be loaded here. Add the file to the site's code/ folder. */`;
    }
  });

  /* ---------- Small helper used by pages ---------- */
  GGG.toast = function (msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
  };
})();
