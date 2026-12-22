/* fh-idle.js (v214) — the website's auto sign-out, made friendlier.
   1) 30 seconds before the automatic sign-out (Settings > Maintenance), a box counts down:
      "You'll be signed out in 0:30" with [Keep me signed in] and [Sign out now].
      Any mouse move, key or tap also counts as activity and closes the box.
      The browser tab title shows the countdown too, in case the portal is in another tab.
   2) On any sign-out, menus that live outside the page (the side panel fly-out and its label) are closed,
      so nothing stays on top of the sign-in page.
   Uses app.js's own timer (_fhIdleMs, _fhIdleReset, fh_last_act_<user>); stores nothing new.
   The Android app never signs out automatically, so nothing shows there. */
(function () {
  'use strict';
  if (window.__fhIdleWarn) return; window.__fhIdleWarn = true;
  var WARN_S = 30;

  function signedIn() { try { return typeof state !== 'undefined' && state && !!state.user && document.body.classList.contains('fh-app'); } catch (_e) { return false; } }
  function idleMs() { try { return typeof _fhIdleMs !== 'undefined' ? (+_fhIdleMs || 0) : 0; } catch (_e) { return 0; } }
  function lastAct() {
    var a = +window.__fhLastAct || 0, s = 0;
    try { s = +localStorage.getItem('fh_last_act_' + state.user.id) || 0; } catch (_e) {}
    return Math.max(a, s);
  }
  function minutesText() {
    var m = Math.round(idleMs() / 60000);
    if (m >= 120 && m % 60 === 0) return (m / 60) + ' hours';
    return m === 1 ? '1 minute' : m + ' minutes';
  }

  /* ---------------------------------------------------------------- look */
  var css = [
    '#fh-idle{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(13,18,48,.38);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);opacity:0;transition:opacity .3s ease;font-family:var(--font-body,Inter,sans-serif)}',
    '#fh-idle.on{opacity:1}',
    '#fh-idle .fi-card{width:min(420px,100%);border-radius:20px;background:#FFFFFF;color:#151C3F;border:1px solid #D6DAEC;box-shadow:0 30px 70px rgba(13,18,48,.35);padding:26px 26px 22px;text-align:center;transform:translateY(14px) scale(.97);transition:transform .4s cubic-bezier(.22,1,.36,1)}',
    '#fh-idle.on .fi-card{transform:none}',
    '#fh-idle .fi-ring{position:relative;width:96px;height:96px;margin:0 auto 14px}',
    '#fh-idle .fi-ring svg{width:96px;height:96px;transform:rotate(-90deg)}',
    '#fh-idle .fi-ring circle{fill:none;stroke-width:7}',
    '#fh-idle .fi-ring .bg{stroke:#DFE5FF}',
    '#fh-idle .fi-ring .fg{stroke:#1E2A6E;stroke-linecap:round;transition:stroke-dashoffset 1s linear,stroke .3s}',
    '#fh-idle .fi-ring.late .fg{stroke:#9B1C1C}',
    '#fh-idle .fi-num{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 26px var(--font-display,"Space Grotesk",sans-serif);color:#1E2A6E}',
    '#fh-idle .fi-ring.late .fi-num{color:#9B1C1C}',
    '#fh-idle h3{margin:0 0 6px;font:700 19px var(--font-display,"Space Grotesk",sans-serif);color:#1E2A6E}',
    '#fh-idle p{margin:0 0 18px;font-size:14px;line-height:1.5;color:#5C6480}',
    '#fh-idle .fi-btns{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}',
    '#fh-idle button{all:unset;box-sizing:border-box;cursor:pointer;padding:11px 18px;border-radius:12px;font:600 14px var(--font-body,Inter,sans-serif);text-align:center}',
    '#fh-idle .fi-keep{background:#1E2A6E;color:#FFFFFF;box-shadow:0 6px 16px rgba(30,42,110,.3);min-width:190px}',
    '#fh-idle .fi-keep:hover{background:#2C3B8F}',
    '#fh-idle .fi-out{background:#DFE5FF;color:#1E2A6E}',
    '#fh-idle .fi-out:hover{background:#C8D0FF}',
    '#fh-idle button:focus-visible{outline:2px solid #E0B23B;outline-offset:2px}',
    'html.fh-dark #fh-idle .fi-card{background:#171E46;color:#E8ECFF;border-color:#2B3470;box-shadow:0 30px 70px rgba(0,0,0,.6)}',
    'html.fh-dark #fh-idle h3,html.fh-dark #fh-idle .fi-num{color:#8DA0FF}',
    'html.fh-dark #fh-idle p{color:#AAB3D6}',
    'html.fh-dark #fh-idle .fi-ring .bg{stroke:#27317A}',
    'html.fh-dark #fh-idle .fi-ring .fg{stroke:#8DA0FF}',
    'html.fh-dark #fh-idle .fi-ring.late .fg{stroke:#FF9B8F}html.fh-dark #fh-idle .fi-ring.late .fi-num{color:#FF9B8F}',
    'html.fh-dark #fh-idle .fi-keep{background:#8DA0FF;color:#0D1233}',
    'html.fh-dark #fh-idle .fi-out{background:#27317A;color:#E8ECFF}'
  ].join('\n');
  function addCss() { if (document.getElementById('fh-idle-css')) return; var s = document.createElement('style'); s.id = 'fh-idle-css'; s.textContent = css; document.head.appendChild(s); }

  /* ---------------------------------------------------------------- the box */
  var box = null, shownAt = 0, oldTitle = '', C = 2 * Math.PI * 42;
  function show() {
    if (box) return;
    addCss();
    box = document.createElement('div'); box.id = 'fh-idle';
    box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'fh-idle-h');
    box.innerHTML = '<div class="fi-card"><div class="fi-ring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle class="bg" cx="48" cy="48" r="42"/><circle class="fg" cx="48" cy="48" r="42"/></svg><div class="fi-num" aria-live="polite"></div></div>' +
      '<h3 id="fh-idle-h">Still there?</h3><p class="fi-msg"></p>' +
      '<div class="fi-btns"><button type="button" class="fi-keep">Keep me signed in</button><button type="button" class="fi-out">Sign out now</button></div></div>';
    document.body.appendChild(box);
    box.querySelector('.fi-msg').textContent = 'Nothing has been used for ' + minutesText() + ', so FieldHub will sign you out to keep it safe.';
    var fg = box.querySelector('.fg'); fg.style.strokeDasharray = C; fg.style.strokeDashoffset = 0;
    box.querySelector('.fi-keep').onclick = function () { keep(); };
    box.querySelector('.fi-out').onclick = function () { hide(); try { doLogout(); } catch (_e) {} };
    shownAt = Date.now(); oldTitle = document.title;
    requestAnimationFrame(function () { if (box) box.classList.add('on'); });
    setTimeout(function () { var k = box && box.querySelector('.fi-keep'); if (k) k.focus({ preventScroll: true }); }, 60);
  }
  function hide() {
    if (!box) return;
    var b = box; box = null; b.classList.remove('on');
    setTimeout(function () { b.remove(); }, 320);
    if (oldTitle) { document.title = oldTitle; oldTitle = ''; }
  }
  function keep() {
    window.__fhLastAct = Date.now();
    try { if (typeof _fhIdleReset === 'function') _fhIdleReset(); } catch (_e) {}
    try { localStorage.setItem('fh_last_act_' + state.user.id, String(Date.now())); } catch (_e) {}
    hide();
  }
  function paint(left) {
    if (!box) return;
    var s = Math.max(0, Math.ceil(left / 1000));
    box.querySelector('.fi-num').textContent = '0:' + (s < 10 ? '0' : '') + s;
    box.querySelector('.fg').style.strokeDashoffset = (C * (1 - s / WARN_S)).toFixed(1);
    box.querySelector('.fi-ring').classList.toggle('late', s <= 10);
    document.title = '(0:' + (s < 10 ? '0' : '') + s + ') Signing out… — FieldHub';
  }

  /* ---------------------------------------------------------------- the clock */
  setInterval(function () {
    if (!signedIn()) { hide(); return; }
    var ms = idleMs(); if (!ms) { hide(); return; }
    var last = lastAct(); if (!last) { hide(); return; }
    var left = ms - (Date.now() - last);
    if (left > WARN_S * 1000) { hide(); return; }          // activity happened, or not yet time
    if (left <= 0) {
      // time is up: let app.js sign out now (its own check runs only every 15 s)
      hide();
      try { if (typeof _fhIdleReset === 'function') _fhIdleReset(); } catch (_e) {}
      return;
    }
    // came back from sleep with only seconds left? app.js handles a real expiry; here we only warn
    show(); paint(left);
  }, 1000);

  /* ---------------------------------------------------------------- on sign-out: close menus outside the page */
  function cleanup() {
    hide();
    ['fhl-fly'].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
    var t = document.getElementById('fhl-tip'); if (t) t.classList.remove('on');
  }
  (window.FH_ON_LOGOUT = window.FH_ON_LOGOUT || []).push(cleanup);
  // a safety net, also for an older app.js: if the sign-in page is showing, nothing may float over it
  setInterval(function () {
    var a = document.getElementById('auth-screen');
    if (a && a.style.display !== 'none' && getComputedStyle(a).display !== 'none' && !document.body.classList.contains('fh-app')) cleanup();
  }, 1500);
})();
