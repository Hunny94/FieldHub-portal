/* fh-version.js v3 (v260): old version → updates by itself on opening (and when the app comes back); if it is still old
   after that, a full-screen "Update now" box stops use until it is updated. While someone is working, a top bar asks.
   fh-version.js (v232: says plainly "✓ latest" or "update available"; bottom name block works on computers too)
   was fh-version.js (v231) — who am I and which version am I using?
   - Side menu (top card and bottom name): Employee ID with the name, and the version:
       "Portal v145 · App 1.4 (12)"  — Portal = the website files this phone is running,
       App = the Android app (only inside the app).
   - If a newer portal is on the server than the one running, the top card says
       "⟳ New version — tap to update" (reloads the page once).
   - Saves the version each person last opened (migration_113) — the Super Admin sees it in Team → Edit.
   The portal version is the number in <meta name="fh-release"> of index.html (same number as the sw.js cache name). */
(function () {
  'use strict';
  if (window.__fhVer) return; window.__fhVer = true;
  var meta = document.querySelector('meta[name="fh-release"]');
  var PORTAL = meta ? String(meta.content || '').trim() : '';
  if (!PORTAL) { var s = document.querySelector('script[src*="app.js?v="]'); var m = s && /v=(\d+)/.exec(s.getAttribute('src')); PORTAL = m ? 'a' + m[1] : '?'; }
  var APP = '', LATEST = '', sent = false, ready = false;
  window.FH_PORTAL_VER = PORTAL;

  var css = document.createElement('style');
  css.textContent = '.fhv-ver{display:block;margin-top:4px;font-size:11px;font-weight:500;opacity:.75;letter-spacing:.01em}' +
    '.fhv-ver b{font-weight:700}.fhv-upd{display:inline-block;margin-top:6px;padding:4px 10px;border-radius:999px;background:#f2b233;color:#1E2A6E;font-weight:700;font-size:11.5px;cursor:pointer;border:0}' +
    '#fhl-sb-foot .fhv-foot{font-size:10.5px;opacity:.75;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#fhl-sb-foot .fhv-foot.old{opacity:1;color:#f2b233;font-weight:700;cursor:pointer}.fhv-ok{color:#22c55e;font-weight:700}' +
    '.fhv-team{margin:6px 0 10px;padding:8px 10px;border-radius:10px;background:#f3f5fb;border:1px solid #e3e7f3;font-size:12.5px;color:#33406e}' +
    'html.fh-dark .fhv-team{background:#1d2558;border-color:#2c3672;color:#d6dcff}';
  document.head.appendChild(css);

  function prof() { try { return (typeof state !== 'undefined' && state && state.profile) || null; } catch (_e) { return null; } }
  function verText() { return 'Portal v' + PORTAL + (APP ? ' · App ' + APP : ''); }
  function isLatest() { return LATEST && /^\d+$/.test(LATEST) && /^\d+$/.test(PORTAL) && +PORTAL >= +LATEST; }
  function newer() { return LATEST && /^\d+$/.test(LATEST) && /^\d+$/.test(PORTAL) && +LATEST > +PORTAL; }

  function paint() {
    var p = prof(); if (!p) return;
    var id = p.employee_id ? String(p.employee_id) : '';
    // top card in the phone menu ("👤 Name")
    var top = document.querySelector('.fh-drawer-user');
    if (top) {
      var want = verText() + (newer() ? ' — new version v' + LATEST + ' available' : isLatest() ? ' latest' : '');
      var v = top.querySelector('.fhv-ver');
      if (!v) { v = document.createElement('span'); v.className = 'fhv-ver'; top.appendChild(v); }
      if (v.dataset.t !== want) {
        v.dataset.t = want;
        v.innerHTML = 'Portal <b>v' + PORTAL + '</b>' + (isLatest() ? ' <span class="fhv-ok">✓ latest</span>' : '') + (APP ? ' · App <b>' + APP + '</b>' : '') + (newer() ? '<br><button type="button" class="fhv-upd">⟳ New version — tap to update</button>' : '');
        var u = v.querySelector('.fhv-upd'); if (u) u.onclick = update;
      }
      if (id && !top.querySelector('.fhv-id')) {
        var first = top.firstChild;   // "👤 Name"
        var sp = document.createElement('span'); sp.className = 'fhv-id'; sp.textContent = ' · ' + id; sp.style.opacity = '.8';
        if (first && first.nextSibling) top.insertBefore(sp, first.nextSibling); else top.insertBefore(sp, v);
      }
    }
    // bottom name block of the side menu
    var me = document.querySelector('#fhl-sb-foot .me .rl');
    if (me && me.parentNode) {
      var f = me.parentNode.querySelector('.fhv-foot');
      if (!f) { f = document.createElement('div'); f.className = 'fhv-foot'; me.parentNode.appendChild(f); }
      var t2 = (id ? 'ID ' + id + ' · ' : '') + 'v' + PORTAL + (isLatest() ? ' ✓ latest' : newer() ? ' · update to v' + LATEST : '') + (APP ? ' · App ' + APP : '');
      if (f.textContent !== t2) {
        f.textContent = t2; f.classList.toggle('old', !!newer());
        f.title = verText() + (isLatest() ? ' — this is the newest version on the server' : newer() ? ' — tap to load the new version v' + LATEST : ' — could not check the server');
        f.onclick = newer() ? function (e) { e.stopPropagation(); update(); } : null;
      }
    }
  }

  async function update() {
    try { if (navigator.serviceWorker) { var regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(function (r) { return r.update().catch(function () {}); })); } } catch (_e) {}
    try { if (window.caches) { var ks = await caches.keys(); await Promise.all(ks.filter(function (k) { return /^fieldhub-shell/.test(k); }).map(function (k) { return caches.delete(k); })); } } catch (_e) {}
    // a new address, so GitHub's 10-minute copy of the page is not used
    try { sessionStorage.setItem('fh_upd_try', LATEST || '?'); } catch (_e) {}
    var h = location.hash || '';
    location.replace(location.pathname + '?fhu=' + (LATEST || Date.now()) + h);
  }
  // remove "?fhu=…" from the address after an update
  try { if (/[?&]fhu=/.test(location.search)) history.replaceState(null, '', location.pathname + (location.hash || '')); } catch (_e) {}

  var LOADED = Date.now(), hiddenAt = 0;
  function busy() {   // someone is typing in a form / pop-up — do not reload under them
    try { var m = document.querySelector('#active-modal .modal, .fnp-ov, .frm-ov, .fvd-ov'); if (!m) return false;
      return !![].slice.call(m.querySelectorAll('input:not([type=search]):not([type=checkbox]):not([type=hidden]), textarea')).some(function (i) { return String(i.value || '').trim() !== ''; }); } catch (_e) { return false; }
  }
  function gate(force) {
    if (!newer()) { var g0 = document.getElementById('fhv-gate'); if (g0) g0.remove(); var b0 = document.getElementById('fhv-bar'); if (b0) b0.remove(); return; }
    var tried = ''; try { tried = sessionStorage.getItem('fh_upd_try') || ''; } catch (_e) {}
    var fresh = force || Date.now() - LOADED < 25000;
    if (fresh && tried !== LATEST && !busy()) { update(); return; }   // updates by itself, once per version
    if (fresh || tried === LATEST) { block(); return; }               // still old after the update → must update first
    bar();                                                               // in the middle of work → ask
  }
  function block() {
    if (document.getElementById('fhv-gate')) return;
    var b = document.getElementById('fhv-bar'); if (b) b.remove();
    var g = document.createElement('div'); g.id = 'fhv-gate';
    g.style.cssText = 'position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(15,20,50,.6);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)';
    g.innerHTML = '<div style="width:min(420px,100%);background:#fff;color:#151C3F;border-radius:20px;padding:24px 22px 18px;text-align:center;box-shadow:0 30px 70px -20px rgba(10,15,45,.6);font-family:inherit">' +
      '<div style="font-size:34px;line-height:1;margin-bottom:8px">⟳</div><h3 style="margin:0 0 6px;font-size:19px;color:#1E2A6E">New version available</h3>' +
      '<p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#3a426a">You are using <b>v' + PORTAL + '</b>. The latest is <b>v' + LATEST + '</b>. Please update first so you have the newest screens and fixes.</p>' +
      '<button type="button" class="btn-primary" data-u style="width:100%;margin-bottom:8px;background:#1E2A6E;border-color:#1E2A6E;color:#fff">Update now</button>' +
      '<button type="button" data-l style="all:unset;cursor:pointer;font-size:12px;color:#6a7397;text-decoration:underline;display:none">Not working? Continue for now</button>' +
      '<p data-m style="margin:8px 0 0;font-size:12px;color:#6a7397"></p></div>';
    document.body.appendChild(g);
    var n = 0;
    g.querySelector('[data-u]').onclick = function () { n++; this.disabled = true; this.textContent = 'Updating…';
      try { sessionStorage.removeItem('fh_upd_try'); } catch (_e) {}
      if (n > 1) g.querySelector('[data-m]').textContent = 'If it stays old, close the app fully (or the browser tab) and open it again.';
      update(); };
    // a way out only after a minute (e.g. the website is still being updated on GitHub, or no internet)
    setTimeout(function () { var l = g.querySelector('[data-l]'); if (l) { l.style.display = 'inline-block'; l.onclick = function () { g.remove(); bar(); }; } }, 60000);
  }
  function bar() {
    if (document.getElementById('fhv-bar') || document.getElementById('fhv-gate')) return;
    var d = document.createElement('div'); d.id = 'fhv-bar';
    d.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:2147483500;display:flex;gap:10px;align-items:center;background:#1E2A6E;color:#fff;border-radius:999px;padding:8px 10px 8px 16px;box-shadow:0 12px 30px -10px rgba(10,15,45,.6);font-size:13px;max-width:calc(100% - 20px)';
    d.innerHTML = '<span>⟳ New version <b>v' + LATEST + '</b> is ready</span><button type="button" style="all:unset;cursor:pointer;background:#f2b233;color:#1E2A6E;font-weight:700;border-radius:999px;padding:6px 14px">Update now</button>';
    d.querySelector('button').onclick = function () { try { sessionStorage.removeItem('fh_upd_try'); } catch (_e) {} update(); };
    document.body.appendChild(d);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 60000) { hiddenAt = 0; check(true); }   // the app came back after a while
  });

  async function check(resumed) {
    try { var r = await fetch('sw.js?fhv=' + Date.now(), { cache: 'no-store' }); if (r.ok) { var m = /fieldhub-shell-v(\d+)/.exec(await r.text()); if (m) LATEST = m[1]; } } catch (_e) {}
    paint();
    try { if (!/\/demo\//.test(location.pathname)) gate(resumed === true); } catch (_e) {}
  }
  async function appInfo() {
    try { if (typeof fhAppInfo === 'function') { var i = await fhAppInfo(); if (i && i.version) APP = i.version + (i.build ? ' (' + i.build + ')' : ''); } } catch (_e) {}
    ready = true; paint();
  }
  async function record() {
    var p = prof(); if (!p || sent || typeof sb === 'undefined') return;
    var key = 'fh_cs_' + p.id, val = PORTAL + '|' + APP + '|' + new Date().toISOString().slice(0, 10);
    try { if (localStorage.getItem(key) === val) { sent = true; return; } } catch (_e) {}
    sent = true;
    try {
      var ua = (navigator.userAgent || ''), dev = /Android/i.test(ua) ? (APP ? 'Android app' : 'Android browser') : /iPhone|iPad/i.test(ua) ? 'iPhone browser' : 'Computer browser';
      var res = await sb.rpc('fh_client_seen_set', { p_portal: PORTAL, p_app: APP || null, p_device: dev });
      if (!res.error) { try { localStorage.setItem(key, val); } catch (_e) {} }
    } catch (_e) {}
  }

  // Team → Edit: when did this person last open FieldHub, and with which version
  function wrapTeam() {
    if (window.__fhvTeam || typeof window.openApproveModal !== 'function') return;
    var orig = window.openApproveModal; window.__fhvTeam = true;
    window.openApproveModal = async function (profileId) {
      var out = await orig.apply(this, arguments);
      try {
        var p = prof(); if (!p || (p.role !== 'super_admin' && p.role !== 'admin')) return out;
        var host = document.querySelector('#active-modal .modal'); if (!host) return out;
        var r = await sb.from('fh_client_seen').select('*').eq('user_id', profileId).maybeSingle();
        if (r.error) return out;
        var x = r.data, box = document.createElement('div'); box.className = 'fhv-team';
        if (!x) box.innerHTML = '📱 Version: not known yet — shown after this person next opens FieldHub.';
        else {
          var old = LATEST && /^\d+$/.test(x.portal_ver || '') && +x.portal_ver < +LATEST;
          box.innerHTML = '📱 Last opened <b>' + new Date(x.seen_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</b> · Portal <b>v' + (x.portal_ver || '?') + '</b>' +
            (x.app_ver ? ' · App <b>' + x.app_ver + '</b>' : '') + (x.device ? ' · ' + x.device : '') +
            (old ? ' — <span style="color:#b3261e;font-weight:700">old version (latest v' + LATEST + ')</span>' : LATEST ? ' — <span style="color:#2e7d4f;font-weight:700">latest</span>' : '');
        }
        var h2 = host.querySelector('h2'); if (h2) h2.after(box); else host.prepend(box);
      } catch (_e) {}
      return out;
    };
  }

  var q = 0;
  new MutationObserver(function () { if (!q) q = setTimeout(function () { q = 0; paint(); wrapTeam(); if (prof() && !sent && ready) record(); }, 300); })
    .observe(document.documentElement, { childList: true, subtree: true });
  check();   // straight away (the app version is filled in later)
  appInfo();
  setInterval(function () { check(); }, 10 * 60 * 1000);
  wrapTeam();
})();
