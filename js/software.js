/* Software page: full-screen diagram viewer with zoom and pan (mouse wheel, drag, pinch, keyboard). */
(function () {
  const dlg = document.getElementById('zoom-view');
  if (!dlg) return;
  const stage = dlg.querySelector('.zv-stage');
  const img = dlg.querySelector('.zv-img');
  const level = dlg.querySelector('.zv-level');
  const title = dlg.querySelector('.zv-title');
  const open = dlg.querySelector('.zv-open');
  let s = 1, x = 0, y = 0, fit = 1, opener = null;
  const MAX = 4;
  const pts = new Map();
  let last = null, pinch = null;

  function apply() {
    img.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    level.textContent = Math.round(s * 100) + '%';
  }
  function clamp() {
    const W = stage.clientWidth, H = stage.clientHeight;
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x));
    y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, y));
  }
  function zoomAt(ns, cx, cy) {
    ns = Math.min(MAX, Math.max(fit * 0.5, ns));
    x = cx - (cx - x) * (ns / s); y = cy - (cy - y) * (ns / s); s = ns;
    clamp(); apply();
  }
  function center() { return [stage.clientWidth / 2, stage.clientHeight / 2]; }
  function toFit() {
    fit = Math.min(stage.clientWidth / img.naturalWidth, stage.clientHeight / img.naturalHeight, 1);
    s = fit; x = 0; y = 0; clamp(); apply();
  }
  function show(btn) {
    opener = btn;
    title.textContent = btn.dataset.title;
    open.href = btn.dataset.full;
    img.alt = btn.querySelector('img').alt;
    img.onload = toFit;
    img.src = btn.dataset.full;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    document.documentElement.classList.add('zv-lock');
    if (img.complete && img.naturalWidth) toFit();
    stage.focus();
  }
  function close() { if (dlg.open) dlg.close(); }

  document.querySelectorAll('.sm-view').forEach(b => b.addEventListener('click', () => show(b)));
  dlg.addEventListener('close', () => { document.documentElement.classList.remove('zv-lock'); if (opener) opener.focus(); });
  window.addEventListener('resize', () => { if (dlg.open) { const wasFit = Math.abs(s - fit) < 1e-3; fit = Math.min(stage.clientWidth / img.naturalWidth, stage.clientHeight / img.naturalHeight, 1); if (wasFit) toFit(); else { clamp(); apply(); } } });

  dlg.querySelectorAll('[data-zv]').forEach(b => b.addEventListener('click', () => {
    const [cx, cy] = center();
    ({ in: () => zoomAt(s * 1.4, cx, cy), out: () => zoomAt(s / 1.4, cx, cy), fit: toFit,
       actual: () => zoomAt(1, cx, cy), close })[b.dataset.zv]();
  }));

  stage.addEventListener('wheel', e => {
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    zoomAt(s * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  stage.addEventListener('dblclick', e => {
    const r = stage.getBoundingClientRect();
    if (s > fit * 1.05) toFit(); else zoomAt(Math.max(1, fit * 2.5), e.clientX - r.left, e.clientY - r.top);
  });

  stage.addEventListener('pointerdown', e => {
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    last = [e.clientX, e.clientY];
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s }; }
    stage.classList.add('grabbing');
  });
  stage.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    const r = stage.getBoundingClientRect();
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      zoomAt(pinch.s * d / pinch.d, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
    } else if (pts.size === 1 && last) {
      x += e.clientX - last[0]; y += e.clientY - last[1]; last = [e.clientX, e.clientY];
      clamp(); apply();
    }
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { last = null; stage.classList.remove('grabbing'); } else last = [...pts.values()][0]; };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);

  stage.addEventListener('keydown', e => {
    const [cx, cy] = center(), step = 60;
    const k = { '+': () => zoomAt(s * 1.4, cx, cy), '=': () => zoomAt(s * 1.4, cx, cy), '-': () => zoomAt(s / 1.4, cx, cy),
      '0': toFit, ArrowLeft: () => { x += step; }, ArrowRight: () => { x -= step; }, ArrowUp: () => { y += step; }, ArrowDown: () => { y -= step; } }[e.key];
    if (!k) return;
    e.preventDefault(); k(); clamp(); apply();
  });
})();
