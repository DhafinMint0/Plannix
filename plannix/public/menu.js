(function () {
  'use strict';
  const CFG = Object.assign({ active: '', app: false, extras: [] }, window.PLANNIX_MENU || {});
  const P = {
    dash: '<rect x="3" y="3" width="7" height="8" rx="1.8"/><rect x="14" y="3" width="7" height="5" rx="1.8"/><rect x="14" y="12" width="7" height="9" rx="1.8"/><rect x="3" y="15" width="7" height="6" rx="1.8"/>',
    sched: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    tugas: '<rect x="3" y="4" width="18" height="5" rx="1.6"/><path d="M5 9v10.5a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19.5V9M9.5 13h5"/>',
    papan: '<rect x="3" y="4" width="5" height="16" rx="1.6"/><rect x="10" y="4" width="5" height="10" rx="1.6"/><rect x="17" y="4" width="4" height="13" rx="1.6"/>',
    graf: '<circle cx="6" cy="6" r="2.6"/><circle cx="18" cy="7" r="2.6"/><circle cx="12" cy="18" r="2.6"/><path d="M8.3 7.2l7.4-.5M7.4 8.3l3.8 7.6M16.4 9.4l-3 6.6"/>',
    home: '<path d="M3.5 10.5 12 4l8.5 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4.5v-5.5h-6v5.5H5A1.5 1.5 0 0 1 3.5 19z"/>',
    plus: '<path d="M12 6v12M6 12h12"/>',
    minus: '<path d="M6 12h12"/>',
    burger: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    star: '<path d="M12 3c.6 4.9 3.1 7.4 8 8-4.9.6-7.4 3.1-8 8-.6-4.9-3.1-7.4-8-8 4.9-.6 7.4-3.1 8-8z" fill="currentColor" stroke="none"/>',
    compact: '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.3M21 4v5h-5"/>',
    accent: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'
  };
  const svg = (k, s) => `<svg width="${s || 22}" height="${s || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;
  const TREE = [
    { key: 'dash', label: 'Dashboard', icon: 'dash', view: 'dash', href: '/app.html' },
    { key: 'schedule', label: 'Schedule', icon: 'sched', href: '/schedule.html' },
    { key: 'tugas', label: 'Tugas', icon: 'tugas', kids: [
      { key: 'papan', label: 'Papan status', icon: 'papan', view: 'papan', href: '/app.html#papan' },
      { key: 'graf', label: 'Graf dependensi', icon: 'graf', view: 'graf', href: '/app.html#graf' },
    ] },
  ];
  const BOTTOM = [{ key: 'home', label: 'Beranda', icon: 'home', href: '/' }];
  const isOn = k => k === CFG.active;
  const lab = t => ` title="${t}" aria-label="${t}"`;

  function link(it, cls, inner, attrs) {
    const on = isOn(it.key);
    const c = cls + (on ? ' on' : '');
    const aria = on ? ' aria-current="page"' : '';
    if (CFG.app && it.view) return `<button type="button" class="${c}" data-view="${it.view}"${aria}${attrs || ''}>${inner}</button>`;
    return `<a class="${c}" href="${it.href}"${aria}${attrs || ''}>${inner}</a>`;
  }
  const row = it => `<span class="mn-ic">${svg(it.icon)}</span><span class="mn-lb">${it.label}</span>`;
  function group(it) {
    const open = it.kids.some(k => isOn(k.key));
    return `<div class="mn-grp"><button type="button" class="mn-item${open ? ' open' : ''}" data-grp aria-expanded="${open}">${row(it)}<span class="mn-pm">${svg(open ? 'minus' : 'plus', 18)}</span></button>` +
      `<div class="mn-kids"${open ? '' : ' hidden'}>${it.kids.map(k => link(k, 'mn-kid', `<span class="mn-ic">${svg(k.icon, 20)}</span><span class="mn-lb">${k.label}</span>`)).join('')}</div></div>`;
  }

  const railItems = [
    link(TREE[0], 'mn-rb', svg('dash'), lab('Dashboard')),
    link(TREE[1], 'mn-rb', svg('sched'), lab('Schedule')),
    `<button type="button" class="mn-rb" data-mn-open${lab('Tugas')}>${svg('tugas')}</button>`,
    link(BOTTOM[0], 'mn-rb', svg('home'), lab('Beranda')),
  ].join('');
  const left = TREE.map(it => it.kids ? group(it) : link(it, 'mn-item', row(it))).join('') +
    '<div class="mn-sec">Lainnya</div>' + BOTTOM.map(it => link(it, 'mn-item', row(it))).join('');

  const tools = [];
  if (CFG.extras.includes('compact')) tools.push(`<button type="button" class="mn-rb" id="compact"${lab('Compact view')}>${svg('compact', 20)}</button>`);
  if (CFG.extras.includes('refresh')) tools.push(`<button type="button" class="mn-rb" id="refresh"${lab('Refresh')}>${svg('refresh', 20)}</button>`);
  tools.push(`<button type="button" class="mn-rb" id="theme"${CFG.app ? ' data-act="theme"' : ''}${lab('Ganti tema')}>${svg('moon', 20)}</button>`);
  if (CFG.app) tools.push(`<button type="button" class="mn-rb" id="acc" data-act="accent"${lab('Ganti warna aksen')}>${svg('accent', 20)}</button>`);

  const root = document.createElement('div');
  root.id = 'mnRoot';
  root.innerHTML =
    '<div class="mn-scrim" id="mnScrim"></div>' +
    `<aside class="mn-rail" aria-label="Navigasi cepat"><button type="button" class="mn-star" data-mn-open${lab('Buka menu')}>${svg('star', 22)}</button>${railItems}<span class="mn-spacer"></span><div class="mn-rfoot">${tools.join('')}</div></aside>` +
    `<div class="mn-panel" id="mnPanel" role="dialog" aria-modal="true" aria-label="Menu">` +
      `<div class="mn-head"><span class="mn-star-ic">${svg('star', 22)}</span><b>Menu</b><button type="button" class="mn-x" data-mn-close${lab('Tutup menu')}>${svg('x', 18)}</button></div>` +
      `<div class="mn-cols"><nav class="mn-left" aria-label="Halaman">${left}</nav>` +
      `<div class="mn-right"><div class="mn-rh"><span id="menuTitle">Tugas</span><span class="mn-count" id="menuCnt">0</span></div><div class="mn-list" id="menuPages"></div></div></div>` +
    '</div>';
  document.body.appendChild(root);

  /* burger: placed where each page asks for it, else floating top-left */
  const slots = document.querySelectorAll('[data-menu-burger]');
  const burger = `<button type="button" class="mn-burger" data-mn-open aria-label="Buka menu" aria-expanded="false" aria-controls="mnPanel">${svg('burger', 20)}</button>`;
  slots.forEach(el => { el.outerHTML = burger; });
  if (!document.querySelector('.mn-burger')) {
    const t = document.createElement('div');
    t.innerHTML = burger;
    const b = t.firstChild; b.classList.add('mn-float'); document.body.appendChild(b);
  }
  document.body.classList.add('has-rail');

  function setOpen(v) {
    document.body.classList.toggle('mn-open', v);
    document.querySelectorAll('[data-mn-open]').forEach(b => b.setAttribute('aria-expanded', String(v)));
    if (v) setTimeout(() => { const el = document.querySelector('#mnPanel .mn-item.on, #mnPanel .mn-kid.on, #mnPanel .mn-item'); if (el) el.focus({ preventScroll: true }); }, 80);
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-mn-open]')) return setOpen(!document.body.classList.contains('mn-open'));
    if (e.target.closest('[data-mn-close]') || e.target.id === 'mnScrim') return setOpen(false);
    const grp = e.target.closest('[data-grp]');
    if (grp) {
      const kids = grp.nextElementSibling, open = kids.hidden;
      kids.hidden = !open;
      grp.setAttribute('aria-expanded', String(open));
      grp.classList.toggle('open', open);
      grp.querySelector('.mn-pm').innerHTML = svg(open ? 'minus' : 'plus', 18);
      return;
    }
    if (document.body.classList.contains('mn-open') && e.target.closest('#mnPanel a, #mnPanel button[data-view], #mnPanel .ag, #mnPanel .pg')) setOpen(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('mn-open')) setOpen(false); });
  window.PlannixMenu = { open: () => setOpen(true), close: () => setOpen(false) };
})();
