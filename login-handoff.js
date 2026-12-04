// FieldHub — sign-in hand-off (v142). LOOK ONLY: it never changes how signing in works.
//   After the person presses Sign In, the button shows a turning circle ("Signing in…", then "Opening your dashboard…")
//   and the sign-in page (with its moving city) stays on screen while the portal loads behind it. When the first page
//   is ready, the sign-in page fades away and the portal is already there — no blank page with a loading circle.
//   If anything goes wrong (wrong password, no connection), the button simply comes back.
// TO REMOVE IT: delete this file (login-handoff.js) and its line in index.html; the old behaviour returns.
(function () {
  'use strict';
  if (window.fhHandoff) return;
  const css = document.createElement('style'); css.id = 'fh-handoff-css';
  css.textContent = [
    '#auth-screen.fh-handoff{position:fixed!important;inset:0;z-index:2147482000;overflow:auto;transition:opacity .6s ease}',
    'body.fh-app #auth-screen.fh-handoff{display:flex!important}',
    '#auth-screen.fh-handoff.fh-handoff-out{opacity:0;pointer-events:none}',
    '#login-form button[type=submit].fh-hand-busy{pointer-events:none;opacity:.92;display:inline-flex;align-items:center;justify-content:center;gap:10px}',
    '#login-form button[type=submit].fh-hand-busy::after{display:none!important}',   // one circle only (the portal adds its own small one)
    '#login-form button[type=submit] .fh-ring{width:16px;height:16px;border-radius:50%;border:2.5px solid rgba(255,255,255,.35);border-top-color:#fff;animation:fhRingSpin .8s linear infinite;flex:0 0 auto}',
    '@keyframes fhRingSpin{to{transform:rotate(360deg)}}',
    '@media (prefers-reduced-motion:reduce){#login-form button[type=submit] .fh-ring{animation-duration:2.4s}#auth-screen.fh-handoff{transition:none}}',
  ].join('\n');
  document.head.appendChild(css);

  const btn = () => document.querySelector('#login-form button[type=submit]');
  let label = null, guard = 0, active = false, safety = 0;
  function busy(text) {
    const b = btn(); if (!b) return;
    if (label === null) label = b.textContent;
    b.classList.add('fh-hand-busy'); b.setAttribute('aria-busy', 'true');
    b.innerHTML = '<span class="fh-ring" aria-hidden="true"></span><span></span>'; b.lastChild.textContent = text;
  }
  function idle() {
    const b = btn(); clearTimeout(guard);
    if (!b || label === null) return;
    b.classList.remove('fh-hand-busy'); b.removeAttribute('aria-busy'); b.textContent = label; label = null;
  }
  // the moment Sign In is pressed (runs before the portal's own handler, which it does not touch)
  document.addEventListener('submit', (e) => {
    if (!e.target || e.target.id !== 'login-form') return;
    busy('Signing in…');
    clearTimeout(guard); guard = setTimeout(() => { if (!active) idle(); }, 25000);   // never stuck
  }, true);
  // a message on the sign-in page (wrong password etc.) means we are staying here
  function wrapMsg() {
    if (typeof window.showAuthMessage !== 'function' || window.showAuthMessage.__fh) return;
    const orig = window.showAuthMessage;
    const w = function () { if (!active) idle(); return orig.apply(this, arguments); }; w.__fh = true; window.showAuthMessage = w;
  }
  wrapMsg(); window.addEventListener('load', wrapMsg); setTimeout(wrapMsg, 0);
  // the portal could also stop on another screen (pending approval, code, password change): tidy the button then
  setInterval(() => { const s = document.getElementById('auth-screen'); if (!active && label !== null && s && getComputedStyle(s).display === 'none') idle(); }, 1000);

  window.fhHandoff = {
    // called by the portal just before it shows itself; true = keep the sign-in page on top for now
    begin() {
      const s = document.getElementById('auth-screen');
      if (!s || getComputedStyle(s).display === 'none' || s.offsetParent === null) return false;
      active = true; s.classList.add('fh-handoff'); busy('Opening your dashboard…');
      clearTimeout(safety); safety = setTimeout(() => { if (active) window.fhHandoff.end(null); }, 20000);   // never stuck on top
      return true;
    },
    // fade the sign-in page away once the first page has loaded (or after 12 s at the latest)
    end(firstPage) {
      clearTimeout(safety); const s = document.getElementById('auth-screen'); if (!s) { active = false; return; }
      let done = false;
      const finish = () => {
        if (done) return; done = true;
        if (!s.classList.contains('fh-handoff')) { active = false; idle(); return; }   // signed out again meanwhile: leave the sign-in page alone
        s.classList.add('fh-handoff-out');
        setTimeout(() => { if (s.classList.contains('fh-handoff-out') && document.body.classList.contains('fh-app')) s.style.display = 'none'; s.classList.remove('fh-handoff', 'fh-handoff-out'); active = false; idle(); }, 650);
      };
      Promise.resolve(firstPage).then(() => setTimeout(finish, 150), finish);
      setTimeout(finish, 12000);
    },
  };
})();
