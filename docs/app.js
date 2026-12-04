(() => {
  const root = document.documentElement;
  const saved = localStorage.getItem('cav-lang');
  const setLang = l => { root.dataset.lang = l; root.lang = l === 'zh' ? 'zh-CN' : 'en'; localStorage.setItem('cav-lang', l); };
  setLang(saved || ((navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en'));
  document.getElementById('lang').onclick = () => setLang(root.dataset.lang === 'zh' ? 'en' : 'zh');

  const themeBtn = document.getElementById('theme');
  themeBtn.onclick = () => { const t = root.dataset.theme === 'light' ? 'dark' : 'light'; root.dataset.theme = t; localStorage.setItem('cav-theme', t); };

  const load = v => { if (v.dataset.src && !v.src) { v.src = v.dataset.src; v.preload = 'auto'; } };

  // Before/after comparison: drag divider, keep the two videos in sync.
  document.querySelectorAll('[data-compare]').forEach(box => {
    const before = box.querySelector('.before'), after = box.querySelector('.after');
    box.dataset.view = 'split';
    const set = p => box.style.setProperty('--pos', Math.max(0, Math.min(100, p)) + '%');
    set(+box.dataset.start || 50);
    let drag = false;
    const move = e => {
      if (box.dataset.view !== 'split') return;
      const r = box.getBoundingClientRect();
      set(((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width * 100);
    };
    box.addEventListener('pointerdown', e => { drag = true; move(e); });
    addEventListener('pointerup', () => drag = false);
    box.addEventListener('pointermove', e => { if (drag || e.pointerType === 'mouse') move(e); });

    // after (with sound) is the master clock
    const sync = () => {
      if (!after.paused && Math.abs(before.currentTime - after.currentTime) > 0.06) before.currentTime = after.currentTime;
    };
    after.addEventListener('timeupdate', sync);
    after.addEventListener('seeked', () => before.currentTime = after.currentTime);
    after.addEventListener('play', () => before.play().catch(() => {}));
    after.addEventListener('pause', () => before.pause());
    box._play = () => { load(before); load(after); after.play().catch(() => {}); };
    box._pause = () => after.pause();
  });

  // Play what is on screen, pause what is not.
  const io = new IntersectionObserver(es => es.forEach(e => {
    const el = e.target;
    if (el._play) e.isIntersecting ? el._play() : el._pause();
    else if (e.isIntersecting) { load(el); el.play().catch(() => {}); } else el.pause();
  }), { threshold: 0.35 });
  document.querySelectorAll('[data-compare]').forEach(b => { if (!b.closest('[hidden]')) io.observe(b); });
  document.querySelectorAll('.pipeline video').forEach(v => io.observe(v));

  // Pipeline: keep the depth video on the shot's clock; switch character sheets.
  document.querySelectorAll('[data-sync]').forEach(g => {
    const [lead, ...rest] = g.querySelectorAll('video');
    lead.addEventListener('timeupdate', () => rest.forEach(v => { if (Math.abs(v.currentTime - lead.currentTime) > 0.08) v.currentTime = lead.currentTime; }));
  });
  document.querySelectorAll('[data-sheets]').forEach(box => box.querySelectorAll('.who button').forEach(b => b.onclick = () => {
    box.querySelectorAll('[data-who]').forEach(x => x.classList.toggle('on', x.dataset.who === b.dataset.who));
  }));

  // Showcase tabs
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach(t => t.onclick = () => {
    tabs.forEach(x => x.classList.toggle('on', x === t));
    document.querySelectorAll('.case').forEach(c => {
      const show = c.dataset.case === t.dataset.case;
      const box = c.querySelector('[data-compare]');
      c.hidden = !show;
      if (show) { io.observe(box); box._play(); } else { io.unobserve(box); box._pause(); }
    });
  });

  // View + sound controls per case
  document.querySelectorAll('.case').forEach(c => {
    const box = c.querySelector('[data-compare]'), after = box.querySelector('.after');
    c.querySelectorAll('[data-view]').forEach(b => b.onclick = () => {
      c.querySelectorAll('[data-view]').forEach(x => x.classList.toggle('on', x === b));
      box.dataset.view = b.dataset.view;
    });
    const s = c.querySelector('[data-sound]');
    s.onclick = () => { after.muted = !after.muted; s.classList.toggle('on', !after.muted); box._play(); };
  });
})();
