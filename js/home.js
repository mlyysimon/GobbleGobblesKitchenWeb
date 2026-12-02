/* Homepage: open a gameplay clip in an accessible dialog.
   Videos load only when opened (no preloading) and never autoplay with sound before a user click. */
(function () {
  const dlg = document.getElementById('video-modal');
  const video = document.getElementById('vm-video');
  const title = document.getElementById('vm-title');
  if (!dlg || !video) return;
  let opener = null;

  function close() {
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (dlg.open) dlg.close();
  }

  document.querySelectorAll('.clip-thumb').forEach(btn => {
    btn.addEventListener('click', () => {
      opener = btn; document.querySelectorAll('.feature-video video').forEach(v => v.pause());
      title.textContent = btn.dataset.title;
      video.poster = btn.querySelector('img').getAttribute('src');
      video.src = btn.dataset.video;
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      // Started by the user's click, so playback with sound is allowed; ignore refusals.
      const p = video.play(); if (p && p.catch) p.catch(() => {});
      dlg.querySelector('.vm-close').focus();
    });
  });

  dlg.querySelector('.vm-close').addEventListener('click', close);
  dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });      // Esc key
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });       // click on backdrop
  dlg.addEventListener('close', () => { if (opener) opener.focus(); });
})();
