/* refresh.js (v229) — "↻ Refresh" button on every page, next to Logs.
   Reloads ONLY the page you are on (fresh data from the database), not the whole portal:
   - the old page stays visible (dimmed) while the new data loads — no blank screen
   - filters, search text and scroll position stay as they were
   - shows when the page was last loaded ("just now", "3 min ago"); turns orange after 10 minutes
   - shortcut: Alt + R. Not while a window (pop-up) is open, so nothing you are typing is lost. */
(function () {
  'use strict';
  if (window.__fhRefresh) return; window.__fhRefresh = true;
  var loadedAt = Date.now(), busy = false;

  var css = document.createElement('style'); css.id = 'fh-refresh-css';
  var P = 'html:not(#fhp0):not(#fhp1) body #app-shell .topbar';
  css.textContent = [
    P + '>#fh-refresh{order:3;display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px 0 6px;border-radius:999px;border:1px solid rgba(30,42,110,.18);background:linear-gradient(180deg,#fff,#eef1fb);color:#1E2A6E;font:600 13.5px/1 inherit;font-family:inherit;cursor:pointer;white-space:nowrap;box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 2px 6px rgba(30,42,110,.12);transition:transform .18s cubic-bezier(.22,1,.36,1),box-shadow .2s ease;margin-left:8px}',
    P + '>#topbar-actions:empty~#fh-refresh{margin-left:auto}',
    P + '>#fh-refresh:hover{transform:translateY(-1px);box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 6px 14px rgba(30,42,110,.18)}',
    P + '>#fh-refresh:active{transform:translateY(1px)}',
    P + '>#fh-refresh .ic{width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#1E2A6E;color:#fff;flex:none;transition:background .25s}',
    P + '>#fh-refresh .ic svg{width:15px;height:15px}',
    P + '>#fh-refresh .tx{display:flex;flex-direction:column;align-items:flex-start;gap:2px}',
    P + '>#fh-refresh .tx small{font-size:10.5px;font-weight:500;opacity:.65}',
    P + '>#fh-refresh.old .ic{background:#d9822b}',
    P + '>#fh-refresh.old .tx small{color:#b0601a;opacity:1}',
    P + '>#fh-refresh.spin .ic svg{animation:fhRfSpin .8s linear infinite}',
    P + '>#fh-refresh.ok .ic{background:#2e7d4f}',
    P + '>#fh-refresh[disabled]{cursor:progress}',
    '@keyframes fhRfSpin{to{transform:rotate(360deg)}}',
    'html.fh-dark:not(#fhp0):not(#fhp1):not(#fhp2) body #app-shell .topbar>#fh-refresh{background:linear-gradient(180deg,#26306a,#1c2454);color:#e8ecff;border-color:rgba(255,255,255,.16);box-shadow:0 2px 6px rgba(0,0,0,.35)}',
    'html.fh-dark:not(#fhp0):not(#fhp1):not(#fhp2) body #app-shell .topbar>#fh-refresh .ic{background:#8fa2ff;color:#10163a}',
    /* old page stays while the new data loads */
    '.fh-rf-cover{opacity:.55;pointer-events:none;filter:saturate(.7)}',
    '.fh-rf-cover .fh-rf-bar{position:sticky;top:0;z-index:5;height:3px;margin:-3px 0 0;background:linear-gradient(90deg,transparent,#1E2A6E,#5b6fd6,transparent);background-size:50% 100%;background-repeat:no-repeat;animation:fhRfBar 1s ease-in-out infinite}',
    '@keyframes fhRfBar{0%{background-position:-50% 0}100%{background-position:150% 0}}',
    '@media (max-width:600px){' + P + '>#fh-refresh .tx small{display:none}' + P + '>#fh-refresh{padding:0 12px 0 6px}}'
  ].join('\n');
  document.head.appendChild(css);

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';

  function ago() {
    var s = Math.round((Date.now() - loadedAt) / 1000);
    if (s < 45) return 'Updated just now';
    var m = Math.round(s / 60); if (m < 60) return 'Updated ' + m + ' min ago';
    var h = Math.floor(m / 60); return 'Updated ' + h + ' h ago';
  }
  function paint(b) {
    if (!b || busy) return;
    b.classList.toggle('old', Date.now() - loadedAt > 600000);
    var sm = b.querySelector('small'); if (sm) sm.textContent = ago();
    b.title = 'Load this page again with the latest data (Alt + R). ' + ago() + '.';
  }
  function make() {
    var b = document.createElement('button');
    b.id = 'fh-refresh'; b.type = 'button'; b.setAttribute('aria-label', 'Refresh this page');
    b.innerHTML = '<span class="ic">' + ICON + '</span><span class="tx"><span>Refresh</span><small></small></span>';
    b.onclick = function () { refresh(); };
    return b;
  }
  function place() {
    if (typeof state === 'undefined' || !state.profile) return;
    var tb = document.querySelector('#app-shell .topbar, .main-area .topbar'); if (!tb) return;
    var b = document.getElementById('fh-refresh');
    if (!b) b = make();
    var lg = document.getElementById('fh-logbtn');
    if (lg && lg.parentNode === tb) { if (b.nextSibling !== lg || b.parentNode !== tb) tb.insertBefore(b, lg); }
    else if (b.parentNode !== tb || b !== tb.lastElementChild) tb.appendChild(b);
    paint(b);
  }

  // remember when a page was loaded (menu, refresh, anything that opens a page)
  function wrapNav() {
    if (window.__fhRfNav || typeof window.navigateTo !== 'function') return;
    var orig = window.navigateTo; window.__fhRfNav = true;
    window.navigateTo = async function () {
      try { return await orig.apply(this, arguments); }
      finally { loadedAt = Date.now(); place(); }
    };
  }

  function scrollers() {
    var list = [document.scrollingElement || document.documentElement];
    ['.main-area', '#main-content', '.main-content'].forEach(function (s) { var e = document.querySelector(s); if (e && list.indexOf(e) < 0) list.push(e); });
    return list;
  }

  async function refresh() {
    if (busy || typeof state === 'undefined' || !state.view) return;
    var b = document.getElementById('fh-refresh');
    if (document.getElementById('active-modal')) { if (typeof toast === 'function') toast('Please close the open window first, then press Refresh.'); return; }
    var main = document.getElementById('main-content'); if (!main) return;
    wrapNav();
    busy = true;
    var pos = scrollers().map(function (e) { return [e, e.scrollTop]; });
    if (b) { b.disabled = true; b.classList.remove('ok', 'old'); b.classList.add('spin'); var sm = b.querySelector('small'); if (sm) sm.textContent = 'Loading…'; }
    // keep a frozen, dimmed copy of the old page on top while the page is drawn again underneath
    var cover = main.cloneNode(true); cover.removeAttribute('id'); cover.querySelectorAll('[id]').forEach(function (e) { e.removeAttribute('id'); });
    cover.classList.add('fh-rf-cover'); cover.setAttribute('aria-hidden', 'true');
    var par = main.parentNode; if (getComputedStyle(par).position === 'static') { par.dataset.fhRfPos = '1'; par.style.position = 'relative'; }
    cover.style.cssText += ';position:absolute;left:' + main.offsetLeft + 'px;top:' + main.offsetTop + 'px;width:' + main.offsetWidth + 'px;height:' + main.offsetHeight + 'px;overflow:hidden;margin:0;z-index:4';
    cover.insertAdjacentHTML('afterbegin', '<div class="fh-rf-bar"></div>');
    main.after(cover); main.style.visibility = 'hidden';
    var origSkel = window.fhSkeleton; window.fhSkeleton = function () { return ''; };
    var ok = true;
    try { await window.navigateTo(state.view); }
    catch (e) { ok = false; }
    finally {
      window.fhSkeleton = origSkel;
      main.style.visibility = ''; cover.remove(); if (par.dataset.fhRfPos) { par.style.position = ''; delete par.dataset.fhRfPos; }
      // some pages finish drawing a moment later: put the scroll back twice
      var back = function () { pos.forEach(function (p) { try { p[0].scrollTop = p[1]; } catch (_e) {} }); };
      back(); setTimeout(back, 120); setTimeout(back, 450);
      busy = false; loadedAt = Date.now();
      b = document.getElementById('fh-refresh') || b;
      place();
      if (b) {
        b.disabled = false; b.classList.remove('spin');
        if (ok) {
          b.classList.add('ok'); var ic = b.querySelector('.ic'); if (ic) ic.innerHTML = CHECK;
          var smx = b.querySelector('small'); if (smx) smx.textContent = 'Up to date ✓';
          setTimeout(function () { b.classList.remove('ok'); var i2 = b.querySelector('.ic'); if (i2) i2.innerHTML = ICON; paint(b); }, 1600);
        } else paint(b);
      }
    }
  }
  window.fhRefreshPage = refresh;

  document.addEventListener('keydown', function (e) {
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'r' || e.key === 'R' || e.code === 'KeyR')) { e.preventDefault(); refresh(); }
  });
  var q = 0;
  new MutationObserver(function () { if (!q) q = setTimeout(function () { q = 0; wrapNav(); place(); }, 250); }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(function () { paint(document.getElementById('fh-refresh')); }, 30000);
  wrapNav();
})();
