/* nav-row.js (v212) — section row under the page title + hover menus in the closed side panel.
   - When a page belongs to a menu section (E-Bike Project, People, Fuel Reimbursement …), a row of that
     section's pages sits under the page title. On a computer it is tucked up into the title bar, leaving a
     small tab; hovering the tab (or the bar) slides it down, and it slides back up when the mouse leaves.
   - The navy highlight glides to the page you pick. Short names in the row; full names stay in the side panel.
   - Phones / touch screens: the row is always shown as a strip you swipe sideways.
   - Closed side panel (icons only): hovering a section icon opens its fly-out menu (it used to need a click).
   Only pages the person may open are shown (getAllowedViews). Nothing is stored; no database change. */
(function () {
  'use strict';
  if (window.__fhNavRow) return; window.__fhNavRow = true;

  var SHORT = {
    knowledgebase: 'Knowledge Base', resources: 'Links', releasenotes: "What's New",
    team: 'Profiles', roster: 'Roster', rc_requests: 'Requests', roster_ai: 'AI Plan', resigned: 'Resigned', roster_log: 'Change Log', hierarchy: 'My Team',
    queries: 'Queries', circulars: 'Circulars', tasks: 'Tasks', requests: 'Requests', warnings: 'Warnings', compliance: 'Compliance',
    fv_add: 'Add Visit', fv_exec: 'Executive', fv_report: 'Report', fv_riders: 'Riders', fv_issues: 'Issues', fv_visits: 'Visits', fv_teams: 'Teams', fv_checklist: 'Checklist', fv_targets: 'Targets',
    expiries: 'Expiry', tools: 'Tools', my_pos: 'My Devices',
    ft_trend: 'Trends', ft_data: 'Data', ft_upload: 'Upload',
    fr_my: 'My Readings', fr_daily: 'Daily', fr_monthly: 'Monthly', fr_review: 'Review', fr_people: 'People', fr_bikes: 'Bikes', fr_settings: 'Settings',
    eb_my: 'My E-Bike', eb_dash: 'Dashboard', eb_bikes: 'Bikes', eb_faults: 'Repairs', eb_bills: 'Billing', eb_savings: 'Savings', eb_stations: 'Stations', eb_access: 'Access',
    prn_devcov: 'All Devices', pos_dash: 'POS', pos_stock: 'POS Machines', pos_repairs: 'POS Repairs', prn_dash: 'Printers', prn_stock: 'Printer Stock', prn_repairs: 'Printer Repairs',
    regions: 'Regions', settings: 'Settings', reports: 'Reports', activitylog: 'Activity Log'
  };
  var EASE = 'cubic-bezier(.22,1,.36,1)';

  /* ------------------------------------------------------------------ look */
  var css = [
    '#fh-nrow{position:absolute;left:0;right:0;top:100%;height:0;z-index:4;pointer-events:none;font-family:var(--font-body,Inter,sans-serif)}',
    '#fh-nrow .fh-nr-clip{position:absolute;left:0;right:0;top:0;height:64px;overflow:hidden;pointer-events:none}',
    '#fh-nrow .fh-nr-tab{pointer-events:auto;position:absolute;left:32px;top:0;display:flex;align-items:center;gap:7px;height:24px;max-width:calc(100% - 64px);padding:0 10px 0 9px;margin:0;border:1px solid #D6DAEC;border-top:0;border-radius:0 0 11px 11px;background:#FFFFFF;color:#5C6480;font:600 11.5px var(--font-body,Inter,sans-serif);white-space:nowrap;cursor:pointer;box-shadow:0 6px 16px rgba(21,28,63,.10);transition:opacity .22s ease,transform .32s ' + EASE + '}',
    '#fh-nrow .fh-nr-tab b{color:#1E2A6E;font-weight:800;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase}',
    '#fh-nrow .fh-nr-tab .fh-nr-cur{overflow:hidden;text-overflow:ellipsis}',
    '#fh-nrow .fh-nr-tab svg{flex:0 0 auto}',
    '@media (min-width:901px) and (hover:hover){body.fh-nr-on #main-content{margin-top:8px}}',
    '#fh-nrow .fh-nr-tab .fh-nr-chev{transition:transform .32s ' + EASE + '}',
    '#fh-nrow .fh-nr-bar{pointer-events:auto;position:absolute;left:24px;right:24px;top:5px;display:flex;align-items:center;gap:8px;padding:3px;border-radius:12px;background:rgba(255,255,255,.97);border:1px solid #D6DAEC;box-shadow:0 10px 26px rgba(21,28,63,.14);transform:translateY(calc(-100% - 8px));opacity:0;visibility:hidden;transition:transform .5s ' + EASE + ',opacity .45s ease .05s,visibility 0s linear .5s}',
    '#fh-nrow.open .fh-nr-bar{transform:none;opacity:1;visibility:visible;transition:transform .45s ' + EASE + ',opacity .25s ease,visibility 0s}',
    '#fh-nrow .fh-nr-tab{transition-delay:.28s}#fh-nrow.open .fh-nr-tab{opacity:0;transform:translateY(-6px);pointer-events:none;transition-delay:0s}',
    '#fh-nrow .fh-nr-sec{flex:0 0 auto;display:flex;align-items:center;gap:7px;height:32px;padding:0 11px;border-radius:9px;background:#DFE5FF;color:#1E2A6E;font:800 10.5px var(--font-body,Inter,sans-serif);letter-spacing:.08em;text-transform:uppercase;white-space:nowrap}',
    '#fh-nrow .fh-nr-track{position:relative;flex:1 1 auto;min-width:0;display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-behavior:smooth}',
    '#fh-nrow .fh-nr-track::-webkit-scrollbar{display:none}',
    '#fh-nrow .fh-nr-ind{position:absolute;left:0;top:0;height:32px;width:0;border-radius:9px;background:#1E2A6E;box-shadow:0 6px 14px rgba(30,42,110,.28);transition:transform .45s ' + EASE + ',width .45s ' + EASE + ',opacity .2s;opacity:0;pointer-events:none}',
    '#fh-nrow .fh-nr-ind::after{content:"";position:absolute;left:50%;bottom:3px;width:16px;height:2.5px;margin-left:-8px;border-radius:2px;background:#E0B23B}',
    '#fh-nrow .fh-nr-i{position:relative;z-index:1;flex:0 0 auto;display:flex;align-items:center;gap:7px;height:32px;padding:0 12px;border-radius:9px;color:#5C6480;font:600 13px var(--font-body,Inter,sans-serif);text-decoration:none;white-space:nowrap;transition:color .25s ease,background-color .2s ease,opacity .3s ease,transform .35s ' + EASE + '}',
    '#fh-nrow .fh-nr-i .nav-ico{display:inline-flex;width:16px;height:16px;align-items:center;justify-content:center}',
    '#fh-nrow .fh-nr-i .nav-ico svg{width:16px;height:16px}#fh-nrow .fh-nr-sec .nav-ico svg{width:15px;height:15px}',
    '#fh-nrow .fh-nr-i:hover{background:#DFE5FF;color:#1E2A6E}',
    '#fh-nrow .fh-nr-i.on{color:#FFFFFF;background:transparent}',
    '#fh-nrow .fh-nr-i:focus-visible,#fh-nrow .fh-nr-tab:focus-visible{outline:2px solid #E0B23B;outline-offset:2px}',
    '#fh-nrow:not(.open) .fh-nr-i{opacity:0;transform:translateY(-3px)}',
    '#fh-nrow.open .fh-nr-i{transition-delay:calc(var(--i,0) * 22ms)}',
    /* night mode (FieldHub Colours) */
    'html.fh-dark #fh-nrow .fh-nr-tab{background:#171E46;border-color:#2B3470;color:#AAB3D6;box-shadow:0 6px 16px rgba(0,0,0,.35)}',
    'html.fh-dark #fh-nrow .fh-nr-tab b{color:#8DA0FF}',
    'html.fh-dark #fh-nrow .fh-nr-bar{background:rgba(23,30,70,.97);border-color:#2B3470;box-shadow:0 16px 36px rgba(0,0,0,.45)}',
    'html.fh-dark #fh-nrow .fh-nr-sec{background:#27317A;color:#E8ECFF}',
    'html.fh-dark #fh-nrow .fh-nr-i{color:#AAB3D6}',
    'html.fh-dark #fh-nrow .fh-nr-i:hover{background:#27317A;color:#E8ECFF}',
    'html.fh-dark #fh-nrow .fh-nr-ind{background:#8DA0FF;box-shadow:0 6px 14px rgba(0,0,0,.4)}',
    'html.fh-dark #fh-nrow .fh-nr-i.on{color:#0D1233}',
    /* phones and touch screens: an always-visible strip you swipe */
    '@media (max-width:900px),(hover:none){' +
      'body.fh-nr-on #app-shell .topbar{flex-wrap:wrap!important}' +
      '#fh-nrow{position:relative!important;top:auto!important;left:auto!important;right:auto!important;height:auto!important;flex:0 0 100%!important;width:100%!important;min-width:0!important;max-width:100%!important;box-sizing:border-box;order:99;margin:10px 0 0!important;pointer-events:auto}' +
      '#fh-nrow .fh-nr-tab{display:none!important}' +
      '#fh-nrow .fh-nr-clip{position:static;height:auto;overflow:visible}' +
      '#fh-nrow .fh-nr-bar,#fh-nrow.open .fh-nr-bar{position:static;transform:none;opacity:1;visibility:visible;transition:none;padding:3px;gap:6px;box-shadow:none;border-radius:12px}' +
      '#fh-nrow .fh-nr-sec{display:none}' +
      '#fh-nrow .fh-nr-track{-webkit-mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 28px),transparent)}' +
      '#fh-nrow .fh-nr-i,#fh-nrow:not(.open) .fh-nr-i{opacity:1;transform:none;height:34px;padding:0 12px;font-size:13px}' +
      '#fh-nrow .fh-nr-ind{height:34px}' +
    '}',
    
    /* closed side panel: no tooltip on top of an open fly-out */
    'body:has(#fhl-fly) #fhl-tip{opacity:0!important}'
  ].join('\n');

  function addCss() {
    if (document.getElementById('fh-nrow-css')) return;
    var s = document.createElement('style'); s.id = 'fh-nrow-css'; s.textContent = css; document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ helpers */
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function curView() { try { return (typeof state !== 'undefined' && state && state.view) || ''; } catch (_e) { return ''; } }
  function loggedIn() { try { return typeof state !== 'undefined' && state && !!state.profile; } catch (_e) { return false; } }
  function allowed() { try { return typeof getAllowedViews === 'function' ? getAllowedViews() : []; } catch (_e) { return []; } }
  function label(k) { try { return (typeof NAV_LABEL !== 'undefined' && NAV_LABEL[k]) || k; } catch (_e) { return k; } }
  var SV = function (d) { return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var ICO = {
    roster_ai: SV('<path d="M11 3l1.8 4.7L17.5 9.5l-4.7 1.8L11 16l-1.8-4.7L4.5 9.5l4.7-1.8zM18 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'),
    resigned: SV('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6 2 0 3.7.9 4.8 2.4M16 14.5l4.5 4.5M20.5 14.5L16 19"/>'),
    roster_log: SV('<path d="M5 3.5h14v17H5zM8.5 8h7M8.5 12h7M8.5 16h4"/>')
  };
  var DOT = SV('<circle cx="12" cy="12" r="3.5"/>');
  function icon(k) { var h = ''; try { h = typeof navIconHtml === 'function' ? navIconHtml(k) : ''; } catch (_e) {} return (h && h.trim()) ? h : (ICO[k] || DOT); }
  function groupOf(view) {
    var gs = []; try { gs = typeof NAV_GROUPS !== 'undefined' ? NAV_GROUPS : []; } catch (_e) {}
    for (var i = 0; i < gs.length; i++) if (gs[i].label && gs[i].items.indexOf(view) >= 0) return gs[i];
    return null;
  }
  function touchMode() { return window.matchMedia('(max-width:900px),(hover:none)').matches; }
  var CHEV = '<svg class="fh-nr-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

  /* ------------------------------------------------------------------ the row */
  var row = null, lastGroup = '', lastKey = '', lastView = '', closeT = 0, peekT = 0, hovering = false, pinned = false, hush = false;

  function ensureRow() {
    var tb = document.querySelector('#app-shell .topbar') || document.querySelector('.topbar');
    if (!tb) return null;
    if (row && row.parentNode === tb) return row;
    row = document.createElement('div'); row.id = 'fh-nrow';
    row.innerHTML = '<div class="fh-nr-clip"><div class="fh-nr-bar" role="navigation"><div class="fh-nr-sec"></div><div class="fh-nr-track"><span class="fh-nr-ind" aria-hidden="true"></span></div></div></div>' +
      '<button type="button" class="fh-nr-tab" aria-expanded="false"></button>';
    tb.appendChild(row);
    var tab = row.querySelector('.fh-nr-tab'), bar = row.querySelector('.fh-nr-bar');
    [tab, bar].forEach(function (el) {
      el.addEventListener('mouseenter', function () { hovering = true; if (hush) return; clearTimeout(closeT); clearTimeout(peekT); setOpen(true); });
      el.addEventListener('mouseleave', function (e) { if (e.relatedTarget && row.contains(e.relatedTarget)) return; hovering = false; hush = false; scheduleClose(450); });
    });
    tab.addEventListener('click', function () { pinned = !row.classList.contains('open') || !pinned; setOpen(true); if (!pinned) scheduleClose(0); });
    tab.addEventListener('focus', function () { setOpen(true); });
    bar.addEventListener('focusout', function (e) { if (!row.contains(e.relatedTarget)) { pinned = false; scheduleClose(300); } });
    bar.addEventListener('keydown', function (e) { if (e.key === 'Escape') { pinned = false; setOpen(false); tab.focus(); } });
    return row;
  }
  function setOpen(on) {
    if (!row) return;
    row.classList.toggle('open', !!on || touchMode());
    var tab = row.querySelector('.fh-nr-tab'); if (tab) tab.setAttribute('aria-expanded', String(!!on));
    if (on) requestAnimationFrame(function () { placeInd(false); });
  }
  function scheduleClose(ms) {
    clearTimeout(closeT);
    closeT = setTimeout(function () {
      if (hovering || pinned || touchMode()) return;
      var ae = document.activeElement; if (row && row.contains(ae) && ae.classList.contains('fh-nr-i') && ae.matches(':focus-visible')) return;
      setOpen(false);
    }, ms);
  }
  function placeInd(animate) {
    if (!row) return;
    var track = row.querySelector('.fh-nr-track'), ind = row.querySelector('.fh-nr-ind'), on = track && track.querySelector('.fh-nr-i.on');
    if (!ind) return;
    if (!on || !on.offsetWidth) { ind.style.opacity = '0'; return; }
    if (!animate) { var tr = ind.style.transition; ind.style.transition = 'none'; ind.style.transform = 'translateX(' + on.offsetLeft + 'px)'; ind.style.width = on.offsetWidth + 'px'; void ind.offsetWidth; ind.style.transition = tr; }
    else { ind.style.transform = 'translateX(' + on.offsetLeft + 'px)'; ind.style.width = on.offsetWidth + 'px'; }
    ind.style.opacity = '1';
    // keep the open page in view inside the strip
    var l = on.offsetLeft, r = l + on.offsetWidth;
    if (l < track.scrollLeft + 8) track.scrollLeft = Math.max(0, l - 24);
    else if (r > track.scrollLeft + track.clientWidth - 8) track.scrollLeft = r - track.clientWidth + 24;
  }
  // after a page is opened: tuck the row away 2 s later, even if the mouse is still on it
  function autoClose() {
    clearTimeout(peekT); clearTimeout(closeT);
    peekT = setTimeout(function () { if (touchMode()) return; hush = hovering; pinned = false; setOpen(false); }, 2000);
  }
  document.addEventListener('mousemove', function (e) { if ((hush || hovering) && row && !row.contains(e.target)) { hush = false; if (hovering) { hovering = false; scheduleClose(450); } } }, { passive: true });
  function hideRow() {
    if (row) row.style.display = 'none';
    document.body.classList.remove('fh-nr-on');
    lastGroup = ''; lastKey = '';
  }

  function update() {
    if (!loggedIn()) { hideRow(); return; }
    var view = curView(), g = groupOf(view);
    if (view && view !== lastView) { if (lastView) { fadeWait = true; clearTimeout(fadeT); fadeT = setTimeout(function () { fadeWait = false; }, 4000); } lastView = view; }
    var ok = allowed(), items = g ? g.items.filter(function (k) { return ok.indexOf(k) >= 0; }) : [];
    if (!g || items.length < 2 || items.indexOf(view) < 0) { hideRow(); return; }
    if (!ensureRow()) return;
    row.style.display = '';
    document.body.classList.add('fh-nr-on');
    var key = g.id + '|' + items.join(',');
    var bar = row.querySelector('.fh-nr-bar'), track = row.querySelector('.fh-nr-track'), tab = row.querySelector('.fh-nr-tab');
    if (key !== lastKey) {
      bar.setAttribute('aria-label', g.label + ' pages');
      row.querySelector('.fh-nr-sec').innerHTML = '<span class="nav-ico">' + icon(g.id) + '</span><span>' + esc(g.label) + '</span>';
      var ind = track.querySelector('.fh-nr-ind');
      track.innerHTML = '';
      track.appendChild(ind);
      items.forEach(function (k, i) {
        var a = document.createElement('a');
        a.href = '#' + k; a.className = 'fh-nr-i'; a.dataset.view = k; a.style.setProperty('--i', i);
        a.title = label(k);
        a.innerHTML = '<span class="nav-ico">' + icon(k) + '</span><span>' + esc(SHORT[k] || label(k)) + '</span>';
        a.addEventListener('click', function (e) {
          e.preventDefault();
          try { a.blur(); } catch (_e) {}
          pinned = false; autoClose();
          if (k === curView()) return;
          mark(k, true);
          try { navigateTo(k); } catch (_e) { location.hash = '#' + k; }
        });
        track.appendChild(a);
      });
      lastKey = key;
    }
    tab.innerHTML = '<span class="nav-ico" style="display:inline-flex;width:16px;height:16px">' + icon(g.id) + '</span><b>' + esc(g.label) + '</b><span class="fh-nr-cur">· ' + esc(SHORT[view] || label(view)) + ' · ' + items.length + ' pages</span>' + CHEV;
    tab.setAttribute('aria-label', 'Show ' + g.label + ' pages');
    mark(view, row.classList.contains('open'));
    if (touchMode()) { setOpen(true); }
    else if (g.id !== lastGroup) {
      // new section: show its pages for a moment, then tuck the row away
      setOpen(true); autoClose();
    }
    lastGroup = g.id;
  }
  function pageFade() {
    var m = document.getElementById('main-content'); if (!m || !m.animate) return;
    try { m.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.22,1,.36,1)' }); } catch (_e) {}
  }
  var fadeWait = false, fadeT = 0;
  function watchMain() {
    var m = document.getElementById('main-content'); if (!m || m.__fhNr) return; m.__fhNr = true;
    new MutationObserver(function () { if (!fadeWait || m.querySelector('.fh-skel')) return; fadeWait = false; clearTimeout(fadeT); pageFade(); }).observe(m, { childList: true });
  }
  function mark(view, animate) {
    if (!row) return;
    row.querySelectorAll('.fh-nr-i').forEach(function (a) { var on = a.dataset.view === view; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    requestAnimationFrame(function () { placeInd(animate); });
  }

  /* watch for page changes: the title text changes on every page open */
  function watch() {
    var t = document.getElementById('view-title');
    if (t && !t.__fhNr) { t.__fhNr = true; new MutationObserver(function () { setTimeout(update, 0); }).observe(t, { childList: true, characterData: true, subtree: true }); }
    var nav = document.getElementById('nav-links');
    if (nav && !nav.__fhNr) { nav.__fhNr = true; new MutationObserver(function () { lastKey = ''; setTimeout(update, 0); }).observe(nav, { childList: true }); }
  }
  window.addEventListener('hashchange', function () { setTimeout(update, 30); });
  window.addEventListener('resize', function () { if (row && row.style.display !== 'none') { setOpen(row.classList.contains('open')); placeInd(false); } });
  var mq = window.matchMedia('(max-width:900px),(hover:none)');
  if (mq.addEventListener) mq.addEventListener('change', function () { update(); setOpen(touchMode()); });

  /* ------------------------------------------------------------------ closed side panel: hover opens the fly-out */
  function closedRail() { var b = document.body; return window.innerWidth > 900 && b.classList.contains('fh-rail') && !b.classList.contains('fh-rail-open') && !document.documentElement.classList.contains('fhl-classic'); }
  function flyFor(hdr) {
    var f = document.getElementById('fhl-fly'); if (!f) return false;
    var h = f.querySelector('h4'), t = (hdr.querySelector('.nav-ghead') || hdr).textContent.trim();
    return !!(h && h.textContent.trim() === t);
  }
  var flyT = 0, flyCloseT = 0;
  document.addEventListener('mouseover', function (e) {
    if (!closedRail() || touchMode()) return;
    var hdr = e.target.closest && e.target.closest('#nav-links .nav-group-header');
    var inFly = e.target.closest && e.target.closest('#fhl-fly');
    if (hdr || inFly) clearTimeout(flyCloseT);
    if (!hdr || flyFor(hdr)) return;
    clearTimeout(flyT);
    flyT = setTimeout(function () {
      if (!hdr.matches(':hover') || flyFor(hdr)) return;
      if (document.getElementById('fhl-fly')) hdr.click();   // first click closes the other section's fly-out
      if (!flyFor(hdr)) hdr.click();                         // this click opens this section's fly-out
    }, 160);
  });
  document.addEventListener('mouseout', function (e) {
    if (!closedRail()) return;
    var from = e.target.closest && e.target.closest('#nav-links .nav-group-header, #fhl-fly');
    if (!from) return;
    var to = e.relatedTarget;
    if (to && to.closest && to.closest('#nav-links .nav-group-header, #fhl-fly')) return;
    clearTimeout(flyT); clearTimeout(flyCloseT);
    flyCloseT = setTimeout(function () {
      var f = document.getElementById('fhl-fly'); if (!f) return;
      if (f.matches(':hover') || document.querySelector('#nav-links .nav-group-header:hover')) return;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    }, 380);
  });

  /* ------------------------------------------------------------------ start */
  function start() { addCss(); watch(); watchMain(); update(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  setInterval(function () { watch(); watchMain(); }, 2000);
  window.fhNavRowUpdate = function () { lastKey = ''; update(); };
})();
