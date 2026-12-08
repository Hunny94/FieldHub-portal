// =====================================================================================
// fh-tidy.js — Audit Pack 4 "Tidier screens" (v170). Add-on file: it only rearranges
// buttons that already exist and adds shortcuts. No data is read or written here.
//  1. One Appearance menu (🎨 in the top bar): night mode, 3D look (Auto / On / Off) and
//     "Style, buttons & switches". The separate "3D: Auto" button and the second
//     "Look & feel" entry in the left rail are hidden (the options themselves are unchanged).
//  2. Phone top bar: only the logo shows, so the name is no longer cut to "FieldH".
//  3. POS Machines and Barcode Printers: one main button (Issue …), the rest under "More ▾",
//     and "Delete selected" in solid red (it still asks before deleting).
//  4. "Need help? Ask me anything" bubble: first sign-in on a device only.
//  5. Rider dashboard: three big buttons at the top (New request, My devices, My tools).
//  6. Settings: a search box above the Settings list (type "backup", "regions", "logo"…).
// TO REMOVE IT: delete this file (fh-tidy.js) and its line in index.html.
// =====================================================================================
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const isDark = () => document.documentElement.classList.contains('fh-dark');
  const st = () => { try { return state; } catch (_e) { return null; } };   // app.js global
  const role = () => { const s = st(); return (s && s.profile && s.profile.role) || ''; };
  const view = () => { const s = st(); return (s && s.view) || ''; };

  // ---------------------------------------------------------------- 4. help bubble: first sign-in only
  try { if (localStorage.getItem('fh_bot_hint_seen')) sessionStorage.setItem('fh_bot_hint', '1'); else localStorage.setItem('fh_bot_hint_seen', '1'); } catch (_e) {}

  // ---------------------------------------------------------------- styles
  const css = document.createElement('style'); css.id = 'fh-tidy-css';
  css.textContent = `
    .top-ribbon-actions #fh3d-btn,.top-ribbon-actions #fhl-open{display:none!important}
    #fhl-sb-foot .row.lk{display:none!important}
    #fh-appear-btn{font-size:16px!important;min-width:40px;justify-content:center}
    @media (max-width:760px){
      .top-ribbon-actions #fh-appear-btn{display:inline-flex!important;align-items:center;justify-content:center;width:44px!important;height:44px!important;min-width:44px!important;padding:0!important;border-radius:12px!important;font-size:19px!important;line-height:1!important;background:rgba(255,255,255,.12)!important}
    }
    @media (max-width:600px){ #app-shell .top-ribbon-brand > div:not(:first-child){display:none!important} }
    #fh-appear-menu{position:fixed;z-index:10060;width:290px;max-width:calc(100vw - 16px);background:#fff;color:#151C3F;border:1px solid #e3e7f2;border-radius:14px;box-shadow:0 18px 40px rgba(20,28,80,.28);padding:8px;font-size:14px}
    html.fh-dark #fh-appear-menu{background:#171e46;color:#e8ecff;border-color:#273066}
    #fh-appear-menu h2{font-size:15px;margin:4px 8px 8px;font-weight:700}
    #fh-appear-menu .ap-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 8px;border-radius:10px}
    #fh-appear-menu .ap-lbl{font-weight:600} #fh-appear-menu small{display:block;font-weight:400;font-size:12px;opacity:.75;margin-top:2px}
    #fh-appear-menu .ap-sw{all:unset;cursor:pointer;width:46px;height:26px;border-radius:13px;background:#c9cfe2;position:relative;flex:0 0 46px}
    #fh-appear-menu .ap-sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:left .2s}
    #fh-appear-menu .ap-sw[aria-checked=true]{background:#1E2A6E} html.fh-dark #fh-appear-menu .ap-sw[aria-checked=true]{background:#8da0ff}
    #fh-appear-menu .ap-sw[aria-checked=true]::after{left:23px}
    #fh-appear-menu .ap-seg{display:flex;gap:4px;background:rgba(30,42,110,.07);border-radius:10px;padding:3px} html.fh-dark #fh-appear-menu .ap-seg{background:rgba(255,255,255,.08)}
    #fh-appear-menu .ap-seg button{all:unset;cursor:pointer;padding:5px 11px;border-radius:8px;font-size:13px;font-weight:600}
    #fh-appear-menu .ap-seg button[aria-checked=true]{background:#1E2A6E;color:#fff} html.fh-dark #fh-appear-menu .ap-seg button[aria-checked=true]{background:#8da0ff;color:#0d1233}
    #fh-appear-menu .ap-link{all:unset;box-sizing:border-box;display:block;width:100%;cursor:pointer;padding:10px 8px;border-radius:10px;font-weight:600;border-top:1px solid rgba(30,42,110,.1);margin-top:4px}
    html.fh-dark #fh-appear-menu .ap-link{border-top-color:rgba(255,255,255,.1)}
    #fh-appear-menu .ap-link:hover,#fh-appear-menu .ap-link:focus-visible,#fh-appear-menu .ap-seg button:focus-visible,#fh-appear-menu .ap-sw:focus-visible{outline:2px solid #4a63ff;outline-offset:2px}
    #fh-appear-menu .ap-note{font-size:11.5px;opacity:.75;padding:4px 8px 2px}

    .fh-more-wrap{position:relative;display:inline-flex}
    .fh-more-pan{position:absolute;top:calc(100% + 6px);left:0;z-index:60;min-width:230px;background:#fff;border:1px solid #e3e7f2;border-radius:12px;box-shadow:0 14px 34px rgba(20,28,80,.22);padding:6px;display:none;flex-direction:column;gap:2px}
    .fh-more-pan.open{display:flex}
    html.fh-dark .fh-more-pan{background:#171e46;border-color:#273066}
    #main-content .fh-more-pan > button.fh-mi{all:unset!important;opacity:1!important;transform:none!important;box-sizing:border-box!important;display:block!important;width:100%!important;cursor:pointer!important;padding:9px 12px!important;border-radius:9px!important;font-size:14px!important;font-weight:600!important;color:#1E2A6E!important;white-space:nowrap!important}
    html.fh-dark #main-content .fh-more-pan > button.fh-mi{color:#e8ecff!important}
    #main-content .fh-more-pan > button.fh-mi:hover,#main-content .fh-more-pan > button.fh-mi:focus-visible{background:rgba(30,42,110,.08)!important} html.fh-dark #main-content .fh-more-pan > button.fh-mi:hover{background:rgba(255,255,255,.08)!important}
    html body #app-shell #main-content button[data-bulk="del"],html body #app-shell #main-content button[data-bulk="del"]:hover{background:#c0392b!important;background-image:none!important;color:#fff!important;border-color:#c0392b!important;text-shadow:none!important}
    html.fh-dark body #app-shell #main-content button[data-bulk="del"]{background:#d9443a!important}

    #fh-rider-quick{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 16px}
    #fh-rider-quick button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:84px;padding:12px 8px;border-radius:16px;background:#1E2A6E;color:#fff;font-weight:700;font-size:14px;text-align:center;box-shadow:0 6px 16px rgba(30,42,110,.25)}
    #fh-rider-quick button .qi{font-size:24px;line-height:1}
    #fh-rider-quick button:nth-child(2){background:#245c8f} #fh-rider-quick button:nth-child(3){background:#1d6b5a}
    #fh-rider-quick button:focus-visible{outline:3px solid #e0b23b;outline-offset:2px}
    #fh-rider-quick button:active{transform:scale(.97)}
    @media (max-width:380px){#fh-rider-quick button{font-size:13px;min-height:76px}}

    #fh-set-search{width:100%;box-sizing:border-box;margin:0 0 14px;padding:9px 12px;border-radius:10px;border:1px solid #cfd5e8;font-size:14px;background:#fff;color:#151C3F}
    html.fh-dark #fh-set-search{background:#141a3f;color:#e8ecff;border-color:#2c356e}
    #fh-set-none{font-size:13px;padding:4px 4px 12px;opacity:.8;display:none}
  `;
  document.head.appendChild(css);

  // ---------------------------------------------------------------- 1. Appearance menu
  function threeD() { const b = $('#fh3d-btn'); return (b && b.dataset.m) || (localStorage.getItem('fh_3d') || 'auto'); }
  function set3D(v) {
    const b = $('#fh3d-btn'); if (!b) return;
    b.click();                                            // opens the 3D menu (hidden button)
    const it = $('#fh3d-menu [data-v="' + v + '"]'); if (it) it.click(); else { const m = $('#fh3d-menu'); if (m) m.remove(); }
  }
  function toggleNight() {
    const t = $('#ribbon-theme');
    if (t) t.click(); else if (typeof window.fhToggleTheme === 'function') window.fhToggleTheme();
  }
  function closeAppear() {
    const m = $('#fh-appear-menu'); if (m) m.remove();
    const b = $('#fh-appear-btn'); if (b) b.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', esc, true);
  }
  function outside(e) { if (!e.target.closest('#fh-appear-menu,#fh-appear-btn')) closeAppear(); }
  function esc(e) { if (e.key === 'Escape') { closeAppear(); const b = $('#fh-appear-btn'); if (b) b.focus(); } }
  function paintAppear(m) {
    const d = isDark(), t = threeD(), has3D = !!$('#fh3d-btn');
    const seg = (v, l) => '<button type="button" role="radio" data-3d="' + v + '" aria-checked="' + (t === v) + '">' + l + '</button>';
    m.innerHTML = '<h2>Appearance</h2>' +
      '<div class="ap-row"><span class="ap-lbl" id="ap-n">Night mode<small>Dark colours, easier at night</small></span><button type="button" class="ap-sw" role="switch" aria-labelledby="ap-n" aria-checked="' + d + '"></button></div>' +
      (has3D ? '<div class="ap-row"><span class="ap-lbl" id="ap-3">3D look<small>Auto switches off on weak phones</small></span><div class="ap-seg" role="radiogroup" aria-labelledby="ap-3">' + seg('auto', 'Auto') + seg('on', 'On') + seg('off', 'Off') + '</div></div>' : '') +
      (typeof window.fhLookPicker === 'function' ? '<button type="button" class="ap-link" data-look>🎨 Style, buttons &amp; switches…</button>' : '') +
      '<div class="ap-note">Saved on this device only. Your data is not touched.</div>';
  }
  function openAppear(b) {
    if ($('#fh-appear-menu')) { closeAppear(); return; }
    try { const mm = $('#fh-more-menu'); if (mm) mm.remove(); } catch (_e) {}
    const m = document.createElement('div'); m.id = 'fh-appear-menu'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Appearance');
    paintAppear(m); document.body.appendChild(m);
    const r = b.getBoundingClientRect(), w = Math.min(290, window.innerWidth - 16);
    m.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px'; m.style.top = Math.round(r.bottom + 6) + 'px';
    b.setAttribute('aria-expanded', 'true');
    m.addEventListener('click', (e) => {
      if (e.target.closest('.ap-sw')) { toggleNight(); setTimeout(() => { const mm = $('#fh-appear-menu'); if (mm) paintAppear(mm); }, 120); return; }
      const s = e.target.closest('[data-3d]'); if (s) { set3D(s.dataset['3d']); const mm = $('#fh-appear-menu'); if (mm) paintAppear(mm); return; }
      if (e.target.closest('[data-look]')) { closeAppear(); window.fhLookPicker(); }
    });
    setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', esc, true); const f = m.querySelector('button'); if (f) f.focus(); }, 0);
  }
  function appearButton() {
    if (!document.body.classList.contains('fh-app')) return;
    const act = $('#app-shell .top-ribbon-actions'); if (!act) return;
    let b = $('#fh-appear-btn');
    if (!b) {
      const ref = $('#fhl-open') || $('#notif-bell-btn') || $('#ribbon-profile-btn'); if (!ref) return;
      b = document.createElement('button'); b.id = 'fh-appear-btn'; b.type = 'button'; b.className = 'ribbon-link';
      b.title = 'Appearance: night mode, 3D look, style'; b.setAttribute('aria-label', 'Appearance'); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
      b.textContent = '🎨';
      b.onclick = (e) => { e.stopPropagation(); openAppear(b); };
    }
    const bell = $('#notif-bell-btn', act), anchor = bell || $('#ribbon-profile-btn', act);
    if (anchor && b.nextElementSibling !== anchor) act.insertBefore(b, anchor);
    else if (!b.parentNode) act.appendChild(b);
  }

  // ---------------------------------------------------------------- 3. POS and printer buttons
  function moreMenu(bar, main, ids, label) {
    if (!bar || bar.dataset.fhTidy) return;
    const items = ids.map((id) => $('#' + id, bar)).filter(Boolean); if (items.length < 2 || !main) return;
    bar.dataset.fhTidy = '1';
    const wrap = document.createElement('span'); wrap.className = 'fh-more-wrap';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = main.className.replace(/\bbtn\b(?![-\w])/, 'btn') + ' outline';
    btn.textContent = label + ' ▾'; btn.setAttribute('aria-haspopup', 'menu'); btn.setAttribute('aria-expanded', 'false');
    const pan = document.createElement('div'); pan.className = 'fh-more-pan'; pan.setAttribute('role', 'menu');
    items.forEach((x) => { x.dataset.fhCls = x.className; x.className = 'fh-mi'; x.setAttribute('role', 'menuitem'); pan.appendChild(x); });   // plain menu rows (the look styles for .btn no longer apply)
    wrap.appendChild(btn); wrap.appendChild(pan); main.insertAdjacentElement('afterend', wrap);
    const close = () => { pan.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', out, true); };
    const out = (e) => { if (!wrap.contains(e.target)) close(); };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pan.classList.contains('open')) { close(); return; }
      pan.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
      const r = pan.getBoundingClientRect(); pan.style.left = r.right > window.innerWidth - 8 ? 'auto' : ''; pan.style.right = r.right > window.innerWidth - 8 ? '0' : '';
      setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
    });
    pan.addEventListener('click', () => setTimeout(close, 0));   // the item's own action runs first, as before
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); btn.focus(); } });
  }
  function tidyTools() {
    const pi = $('#ps-issue'); if (pi) moreMenu(pi.parentNode, pi, ['ps-add', 'ps-up', 'ps-tpl', 'ps-dl', 'ps-link'], 'More');
    const ri = $('#pr-issue'); if (ri) moreMenu(ri.parentNode, ri, ['pr-add', 'pr-up', 'pr-imp', 'pr-dl'], 'More');
  }

  // ---------------------------------------------------------------- 5. rider quick buttons
  function go(v, then) {
    if (typeof navigateTo !== 'function') return;
    Promise.resolve(navigateTo(v)).then(() => { if (then) then(); }).catch(() => {});
  }
  function riderQuick() {
    if (role() !== 'rider' || view() !== 'dashboard') return;
    const main = $('#main-content'); if (!main || $('#fh-rider-quick', main) || $('.fh-skel', main) || !main.firstElementChild) return;
    let allowed = []; try { allowed = getAllowedViews(); } catch (_e) {}
    const q = document.createElement('div'); q.id = 'fh-rider-quick'; q.setAttribute('role', 'group'); q.setAttribute('aria-label', 'Quick actions');
    const btns = [];
    if (allowed.includes('requests')) btns.push(['req', '＋', 'New request']);
    if (allowed.includes('my_pos')) btns.push(['pos', '📱', 'My devices']);
    if (allowed.includes('tools')) btns.push(['tools', '✅', 'My tools &amp; acknowledge']);
    if (!btns.length) return;
    q.style.gridTemplateColumns = 'repeat(' + btns.length + ',1fr)';
    q.innerHTML = btns.map(([k, i, l]) => '<button type="button" data-q="' + k + '"><span class="qi" aria-hidden="true">' + i + '</span><span>' + l + '</span></button>').join('');
    q.addEventListener('click', (e) => {
      const b = e.target.closest('[data-q]'); if (!b) return;
      if (b.dataset.q === 'req') {
        if (typeof openNewRequestModal === 'function') { go('requests', () => { try { openNewRequestModal(); } catch (_e) {} }); }
        else go('requests', () => { const n = $('#new-request-btn'); if (n) n.click(); });
      } else if (b.dataset.q === 'pos') go('my_pos');
      else go('tools');
    });
    main.insertBefore(q, main.firstElementChild);
  }

  // ---------------------------------------------------------------- 6. Settings search
  const WORDS = {
    health: 'backup restore privacy health email zip key', storage: 'space usage storage size free tier', trash: 'delete deleted restore bin undo',
    permissions: 'access permission who can rights role', appupdate: 'apk android app update phone version', branding: 'logo login sign-in page picture brand',
    homebanner: 'banner picture home', welcome: 'banner greeting text welcome', popups: 'popup announcement message', notice: 'notice home message',
    subregions: 'city cities region regions area sub-region', hotspots: 'hotspot area region regions map', fv_centers: 'field visit center centre location gps',
    maintenance: 'maintenance word limit lock', shortcuts: 'keyboard shortcut keys', chatbot: 'chatbot bot ask fieldhub questions log',
    menuicons: 'menu icon icons sidebar', designations: 'designation job title people', categories: 'request category categories',
    requestrouting: 'routing auto route assign request', circularcategories: 'circular category', posfaults: 'pos fault repair',
    warningtypes: 'warning type', expirytypes: 'expiry vial type', tooltypes: 'tool type device', compliancetypes: 'compliance item', shifttypes: 'shift roster type'
  };
  let setQ = '';
  function filterSettings() {
    const nav = $('.fh-set-nav'); if (!nav) return;
    const q = setQ.trim().toLowerCase(); let shown = 0;
    $$('.fh-set-grp', nav).forEach((g) => {
      let n = 0;
      $$('[data-settings-tab]', g).forEach((b) => {
        const hay = (b.textContent + ' ' + (WORDS[b.dataset.settingsTab] || '') + ' ' + ((($('.fh-set-lbl', g) || {}).textContent) || '')).toLowerCase();
        const ok = !q || q.split(/\s+/).every((w) => hay.includes(w));
        b.style.display = ok ? '' : 'none'; if (ok) n++;
      });
      g.style.display = n ? '' : 'none'; shown += n;
    });
    const none = $('#fh-set-none'); if (none) none.style.display = shown ? 'none' : 'block';
  }
  function settingsSearch() {
    const nav = $('.fh-set-nav'); if (!nav || $('#fh-set-search', nav)) return;
    if ($$('[data-settings-tab]', nav).length < 6) return;   // short lists need no search
    const i = document.createElement('input'); i.type = 'search'; i.id = 'fh-set-search'; i.placeholder = 'Search settings… e.g. backup';
    i.setAttribute('aria-label', 'Search settings'); i.value = setQ; i.autocomplete = 'off';
    const none = document.createElement('div'); none.id = 'fh-set-none'; none.textContent = 'No setting matches. Try another word.';
    nav.insertBefore(none, nav.firstChild); nav.insertBefore(i, nav.firstChild);
    i.addEventListener('input', () => { setQ = i.value; filterSettings(); });
    i.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const b = $$('[data-settings-tab]', nav).find((x) => x.style.display !== 'none'); if (b) { e.preventDefault(); b.click(); } }
      if (e.key === 'Escape') { i.value = ''; setQ = ''; filterSettings(); }
    });
    if (setQ) { filterSettings(); if (document.activeElement === document.body) { i.focus(); try { i.setSelectionRange(setQ.length, setQ.length); } catch (_e) {} } }
  }

  // ---------------------------------------------------------------- run
  let t = 0;
  function tick() {
    t = 0;
    try { appearButton(); } catch (_e) {}
    try { tidyTools(); } catch (_e) {}
    try { riderQuick(); } catch (_e) {}
    try { settingsSearch(); } catch (_e) {}
  }
  function soon() { if (!t) t = setTimeout(tick, 80); }
  function start() {
    tick();
    try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } catch (_e) {}
    window.addEventListener('resize', () => closeAppear());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.fhTidy = { version: 170, openAppearance: () => { const b = $('#fh-appear-btn'); if (b) openAppear(b); } };
})();
