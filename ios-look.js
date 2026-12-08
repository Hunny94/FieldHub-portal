// v173 (Pack 5 step 2c): flat colours folded onto the FieldHub colour set. Glossy button gradients kept on purpose.
/* =====================================================================
   ios-look.js  (v154)  —  iOS-style look for the whole portal
   ---------------------------------------------------------------------
   What it does (looks only, no data, no database):
     • iOS system font, soft grey "grouped" page background,
       rounded white cards, frosted-glass top bar and page header,
       iOS-style inputs, segmented controls, tabs, chips and sheets.
     • Skeuomorphic buttons: glossy gradient, light top edge,
       darker bottom edge, soft drop shadow, and they press in
       when tapped. Colours of every button stay the same
       (navy stays navy, red stays red, green stays green).
     • Works in light and dark mode. Navy theme is kept.
     • The sign-in page is NOT touched.
   Personal switch (no admin setting needed):
     • Anyone can type  ?ios=off  at the end of the address once to
       turn it off on that device, and  ?ios=on  to turn it back on.
   TO REMOVE IT FOR EVERYONE: delete this file and its <script> line
   in index.html. Nothing else depends on it.
   ===================================================================== */
(function () {
  'use strict';
  var KEY = 'fh_ios';
  try {
    var q = (location.search.match(/[?&]ios=(on|off)/) || [])[1];
    if (q) localStorage.setItem(KEY, q);
    if (localStorage.getItem(KEY) === 'off') return;
  } catch (_e) {}

  document.documentElement.classList.add('fh-ios');

  var A = 'html.fh-ios body.fh-app ';
  var S = A + '#app-shell ';            // inside the portal (not sign-in)
  var M = A + '.modal-overlay ';        // pop-up windows
  var BTN = ':is(.btn,.btn-primary,.btn-secondary,.fv-btn)';
  var FIELD = ':is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]),select,textarea)';
  var both = function (sel) { return S + sel + ',' + M + sel; };

  var css = [
    /* ---------- type ---------- */
    A + '{--ios-font:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI Variable","Segoe UI",Inter,Roboto,system-ui,sans-serif;--ios-disp:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI Variable Display","Segoe UI",Inter,system-ui,sans-serif;--ios-bg:#EEF1F8;--ios-sep:rgba(60,60,67,.14);--ios-fill:rgba(118,118,128,.12);--ios-label2:#5C6480}',
    S + ',' + M + '{font-family:var(--ios-font);letter-spacing:-.005em}',
    both(':is(h1,h2,h3,#view-title,.stat-number,.ribbon-title)') + '{font-family:var(--ios-disp);letter-spacing:-.02em}',
    both(':is(button,input,select,textarea)') + '{font-family:var(--ios-font)}',

    /* ---------- page background ---------- */
    S + '.main-area{background:var(--ios-bg)!important}',

    /* ---------- frosted top bar ---------- */
    S + '.top-ribbon{background:rgba(30,42,110,.86)!important;-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);box-shadow:0 .5px 0 rgba(0,0,0,.25)}',
    S + '.ribbon-logo{border-radius:10px;box-shadow:0 1px 2px rgba(0,0,0,.25)}',
    S + '.topbar{background:rgba(255,255,255,.72)!important;-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);border-bottom:.5px solid var(--ios-sep)!important}',
    S + '#view-title{font-weight:700;font-size:28px;line-height:1.1}',

    /* ---------- sidebar (iOS list style) ---------- */
    S + '.nav-link{border-radius:10px!important;border-left:0!important;padding-left:12px!important;transition:background .15s ease}',
    S + '.nav-link.active{background:rgba(255,255,255,.18)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 1px 3px rgba(0,0,0,.25)}',
    S + '.nav-badge{border-radius:999px;font-weight:700}',

    /* ---------- cards (inset grouped) ---------- */
    S + ':is(.card,.stat-card,.fhi-card){border-radius:16px!important;border:0!important;box-shadow:0 0 0 .5px rgba(60,60,67,.08),0 1px 2px rgba(0,0,0,.04),0 6px 20px -6px rgba(30,42,110,.10)!important}',
    S + '.stat-card .stat-label{color:var(--ios-label2)}',
    S + '.empty-state{color:var(--ios-label2)}',

    /* ---------- tables ---------- */
    S + 'th{color:#5C6480!important;font-weight:600;letter-spacing:.02em;border-bottom:.5px solid var(--ios-sep)!important}',
    S + 'td{border-bottom:.5px solid var(--ios-sep)!important}',
    S + 'tbody tr:last-child td{border-bottom:0!important}',
    S + 'tbody tr{transition:background .12s ease}',
    S + 'tbody tr:hover{background:rgba(118,118,128,.06)}',

    /* ---------- inputs ---------- */
    both(FIELD) + '{background-color:#fff;border:.5px solid rgba(60,60,67,.22)!important;border-radius:10px!important;min-height:38px;box-shadow:inset 0 1px 2px rgba(0,0,0,.06)!important;transition:box-shadow .15s ease,border-color .15s ease}',
    both(FIELD + ':focus') + '{outline:none;border-color:#1E2A6E!important;box-shadow:0 0 0 3.5px rgba(30,42,110,.18),inset 0 1px 2px rgba(0,0,0,.05)!important}',
    both('textarea') + '{min-height:70px}',
    both(':is(input[type=checkbox],input[type=radio],input[type=range])') + '{accent-color:#1E2A6E}',

    /* ---------- badges & chips ---------- */
    S + '.badge{border-radius:999px;letter-spacing:.02em}',
    S + '.rq-chips button{box-shadow:0 1px 1px rgba(0,0,0,.05)}',

    /* ---------- segmented controls & tabs ---------- */
    S + '.fhi-tog{background:var(--ios-fill)!important;border-radius:9px!important;padding:2px!important}',
    S + '.fhi-tog button{border-radius:7px!important;color:#151C3F!important;padding:5px 14px!important}',
    S + '.fhi-tog button.on{background:#fff!important;color:#151C3F!important;box-shadow:0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04),0 0 0 .5px rgba(0,0,0,.04)}',
    S + '.tabs{display:inline-flex!important;flex-wrap:wrap;gap:2px!important;background:var(--ios-fill);border:0!important;border-radius:10px;padding:3px;max-width:100%}',
    S + '.tab{border:0!important;border-radius:8px!important;padding:7px 14px!important;color:#151C3F!important}',
    S + '.tab.active{background:#fff!important;color:#1E2A6E!important;box-shadow:0 3px 8px rgba(0,0,0,.12),0 3px 1px rgba(0,0,0,.04)}',

    /* ---------- pop-ups as iOS sheets ---------- */
    A + '.modal-overlay{background:rgba(0,0,0,.32)!important;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}',
    M + '.modal{border-radius:22px!important;box-shadow:0 0 0 .5px rgba(0,0,0,.06),0 30px 80px rgba(0,0,0,.30)!important}',
    '@media (max-width:760px){' + M + '.modal{border-radius:14px 14px 0 0!important;padding-top:30px!important;position:relative}' +
      M + '.modal:before{content:"";position:absolute;top:9px;left:50%;width:38px;height:5px;margin-left:-19px;border-radius:3px;background:rgba(60,60,67,.3)}}',

    /* =========== SKEUOMORPHIC BUTTONS =========== */
    /* gloss layer sits on top of each button's own colour, so every colour is kept */
    both(BTN) + '{border:1px solid rgba(0,0,0,.22)!important;border-top-color:rgba(0,0,0,.10)!important;border-bottom-color:rgba(0,0,0,.38)!important;border-radius:11px!important;' +
      'text-shadow:0 -1px 0 rgba(0,0,0,.25);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.42),inset 0 -1px 0 rgba(0,0,0,.10),0 1px 1px rgba(0,0,0,.16),0 3px 8px -2px rgba(20,28,80,.32)!important;' +
      'transition:transform .1s ease,box-shadow .12s ease,filter .12s ease!important}',
    /* the gloss is a see-through layer on top, so the button keeps its own colour */
    both(BTN + ':after') + '{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;' +
      'background:linear-gradient(180deg,rgba(255,255,255,.26) 0%,rgba(255,255,255,.08) 48%,rgba(255,255,255,0) 52%,rgba(0,0,0,.08) 100%)}',
    both(BTN + ':active:after') + '{background:linear-gradient(180deg,rgba(0,0,0,.14) 0%,rgba(0,0,0,0) 45%,rgba(255,255,255,.05) 100%)}',
    both(BTN + ':hover') + '{filter:brightness(1.06)}',
    both(BTN + ':active') + '{transform:translateY(1px)!important;filter:brightness(.94);' +
      'box-shadow:inset 0 2px 5px rgba(0,0,0,.32),inset 0 0 0 1px rgba(0,0,0,.06),0 1px 0 rgba(255,255,255,.35)!important}',
    both(BTN + ':disabled') + '{filter:saturate(.4) opacity(.7);transform:none!important}',
    both(BTN + ':focus-visible') + '{outline:none;box-shadow:0 0 0 3.5px rgba(30,42,110,.25),inset 0 1px 0 rgba(255,255,255,.42),0 1px 1px rgba(0,0,0,.16)!important}',

    /* light (white) buttons: outline + secondary — brushed silver look */
    both(':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{background-color:#fbfbfd!important;color:#1E2A6E!important;text-shadow:0 1px 0 #fff;' +
      'background-image:linear-gradient(180deg,#ffffff 0%,#f6f7fa 48%,#eceef4 52%,#e3e6ee 100%)!important;' +
      'border-color:rgba(30,42,110,.20)!important;border-top-color:rgba(30,42,110,.12)!important;border-bottom-color:rgba(30,42,110,.32)!important;' +
      'box-shadow:inset 0 1px 0 #fff,0 1px 1px rgba(0,0,0,.08),0 3px 8px -3px rgba(20,28,80,.20)!important}',
    both(':is(.btn.outline,.btn-secondary):not([style*="background"]):active') + '{background-image:linear-gradient(180deg,#dfe2ea 0%,#e9ebf1 60%,#eef0f5 100%)!important;' +
      'box-shadow:inset 0 2px 4px rgba(20,28,80,.20),0 1px 0 #fff!important}',

    /* buttons in the navy top bar: glass pills */
    S + '.ribbon-link{border-radius:10px!important;background:linear-gradient(180deg,rgba(255,255,255,.20),rgba(255,255,255,.06))!important;border:1px solid rgba(255,255,255,.14)!important;border-bottom-color:rgba(0,0,0,.25)!important;' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 1px 2px rgba(0,0,0,.25)!important;text-shadow:0 -1px 0 rgba(0,0,0,.3)}',
    S + '.ribbon-link:active{transform:translateY(1px);box-shadow:inset 0 2px 4px rgba(0,0,0,.35)!important}',

    /* ============================ DARK MODE ============================ */
    'html.fh-dark.fh-ios body.fh-app{--ios-sep:rgba(84,84,120,.45);--ios-fill:rgba(118,118,160,.22);--ios-label2:#AAB3D6}',
    'html.fh-dark.fh-ios body.fh-app #app-shell .main-area{background:#0D1230!important}',
    'html.fh-dark.fh-ios body.fh-app #app-shell .topbar{background:rgba(16,21,56,.72)!important}',
    'html.fh-dark.fh-ios body.fh-app #app-shell .top-ribbon{background:rgba(14,19,54,.84)!important}',
    'html.fh-dark.fh-ios body.fh-app #app-shell :is(.card,.stat-card,.fhi-card){box-shadow:0 0 0 .5px rgba(140,150,220,.14),0 8px 24px -8px rgba(0,0,0,.6)!important}',
    'html.fh-dark.fh-ios body.fh-app #app-shell tbody tr:hover{background:rgba(255,255,255,.04)}',
    'html.fh-dark.fh-ios body.fh-app :is(#app-shell,.modal-overlay) ' + FIELD + '{background-color:rgba(118,118,160,.16)!important;border-color:rgba(140,150,220,.22)!important;color:#E8ECFF;box-shadow:inset 0 1px 2px rgba(0,0,0,.35)!important}',
    'html.fh-dark.fh-ios body.fh-app :is(#app-shell,.modal-overlay) ' + FIELD + ':focus{border-color:#8DA0FF!important;box-shadow:0 0 0 3.5px rgba(143,160,255,.22)!important}',
    'html.fh-dark.fh-ios body.fh-app :is(#app-shell,.modal-overlay) :is(input[type=checkbox],input[type=radio],input[type=range]){accent-color:#8DA0FF}',
    'html.fh-dark.fh-ios body.fh-app #app-shell .fhi-tog button{color:#dfe5ff!important}',
    'html.fh-dark.fh-ios body.fh-app #app-shell .fhi-tog button.on{background:#3a4590!important;color:#fff!important}',
    'html.fh-dark.fh-ios body.fh-app #app-shell .tab{color:#AAB3D6!important}',
    'html.fh-dark.fh-ios body.fh-app #app-shell .tab.active{background:#3a4590!important;color:#fff!important}',
    'html.fh-dark.fh-ios body.fh-app :is(#app-shell,.modal-overlay) ' + BTN + '{border-color:rgba(0,0,0,.45)!important;border-top-color:rgba(255,255,255,.10)!important;border-bottom-color:rgba(0,0,0,.6)!important;' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1px 1px rgba(0,0,0,.4),0 4px 10px -3px rgba(0,0,0,.6)!important}',
    'html.fh-dark.fh-ios body.fh-app :is(#app-shell,.modal-overlay) :is(.btn.outline,.btn-secondary):not([style*="background"]){background-color:#2a3478!important;color:#E8ECFF!important;text-shadow:0 -1px 0 rgba(0,0,0,.4);' +
      'background-image:linear-gradient(180deg,#3a4590 0%,#2f3a80 48%,#27316f 52%,#1f2860 100%)!important;border-color:rgba(0,0,0,.45)!important;border-top-color:rgba(255,255,255,.12)!important}',
    'html.fh-dark.fh-ios body.fh-app :is(#app-shell,.modal-overlay) :is(.btn.outline,.btn-secondary):not([style*="background"]):active{background-image:linear-gradient(180deg,#1b2358,#27316f)!important;box-shadow:inset 0 2px 5px rgba(0,0,0,.5)!important}',

    /* ---------- reduce motion ---------- */
    '@media (prefers-reduced-motion:reduce){' + both(BTN) + '{transition:none!important}}'
  ].join('\n');

  function put() {
    var el = document.getElementById('fh-ios-style');
    if (!el) { el = document.createElement('style'); el.id = 'fh-ios-style'; el.textContent = css; }
    // keep this style last so it wins over styles other files add later
    if (el !== document.head.lastElementChild) document.head.appendChild(el);
  }
  put();
  document.addEventListener('DOMContentLoaded', put);
  window.addEventListener('load', put);
  try {
    new MutationObserver(function () { put(); }).observe(document.head, { childList: true });
  } catch (_e) {}
})();
