/* =====================================================================
   fh-look.js  (v156)  —  "Look & feel" studio for the whole portal
   ---------------------------------------------------------------------
   Looks only. No database, no SQL, nothing stored online.
   1) ALWAYS ON — readable titles: graph titles and table headings are
      never cut with "..." any more; long titles wrap onto two lines.
   2) LOOKS (each person picks one with the 🎨 button in the top bar):
        • Glass     – frosted-glass floating side panel and cards
        • Glossy    – classic skeuomorphic: glossy buttons, leather-like
                      navy side panel with stitching, embossed text
        • Soft      – soft "pillow" (neumorphic) surfaces that press in
        • Tactile   – 3D key-cap buttons with a thick edge
        • Classic   – the portal as it was before
   3) BUTTONS (Glossy / Soft / Key-cap / Glass) and SWITCHES
      (default for everyone: Glass look, Glossy buttons, iOS switches)
      (iOS elastic / 3D rocker / plain tick boxes) can be mixed freely.
   4) Side panel extras (all looks except Classic): search box at the
      top, Day/Night switch and your name card at the bottom.
   5) Code boxes: any 6-digit code field (2-step sign-in, forgot
      password) shows 6 glass boxes, an animation while checking, a
      shake if the code is wrong and a green tick when it is right.
   The sign-in page is not touched.  Choice is saved on each device.
   TO REMOVE IT FOR EVERYONE: delete this file and its <script> line
   in index.html. Nothing else depends on it.
   ===================================================================== */
(function () {
  'use strict';
  var DEF = { look: 'glass', btn: 'gloss', sw: 'ios' };   // agreed default: Glass look + Glossy buttons + iOS switches   // what everybody gets until they choose
  var KEY = 'fh_look_v1';
  var LOOKS = ['glass', 'gloss', 'soft', 'keys', 'classic'];
  var BTNS = ['auto', 'gloss', 'soft', 'keys', 'glass'];
  var SWS = ['ios', 'rocker', 'off'];
  var LOOK_BTN = { glass: 'glass', gloss: 'gloss', soft: 'soft', keys: 'keys', classic: 'gloss' };

  function get() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_e) {}
    try { var q = location.search.match(/[?&]look=([a-z]+)/); if (q && LOOKS.indexOf(q[1]) > -1) o.look = q[1]; } catch (_e) {}
    return {
      look: LOOKS.indexOf(o.look) > -1 ? o.look : DEF.look,
      btn: BTNS.indexOf(o.btn) > -1 ? o.btn : DEF.btn,
      sw: SWS.indexOf(o.sw) > -1 ? o.sw : DEF.sw
    };
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_e) {} }

  var H = document.documentElement;
  function apply() {
    var o = get(), cl = H.classList;
    LOOKS.forEach(function (l) { cl.remove('fhl-' + l); });
    BTNS.forEach(function (b) { cl.remove('fhb-' + b); });
    SWS.forEach(function (s) { cl.remove('fhs-' + s); });
    cl.add('fhl-' + o.look);
    if (o.look === 'classic') { cl.remove('fh-ios'); }
    else {
      cl.add('fh-ios');
      cl.add('fhb-' + (o.btn === 'auto' ? LOOK_BTN[o.look] : o.btn));
      cl.add('fhs-' + o.sw);
    }
    try { sideExtras(); syncDay(); } catch (_e) {}
  }

  /* ------------------------------------------------------------------ CSS */
  var A = 'html body.fh-app ';
  var S = A + '#app-shell ';
  var BTN = ':is(.btn,.btn-primary,.btn-secondary,.fv-btn,.f2-btn)';
  var IN = ':is(#app-shell,.modal-overlay) ';
  var SURF = ':is(.card,.stat-card,.fhi-card,.fhi-k,.fhi-fold,.ft-card,.fv-card2,.fv-panel,.ft-bar,.ft-kpi,.fh-qf,.rq-bar,.fh-rowcard,.fx-k,.fx-card,.fx-hl,.fe-k,.fe-card,.fe-bar,.tp-card)';
  var L = function (look, rest) { return 'html.fhl-' + look + ' body.fh-app ' + rest; };
  var B = function (b, rest) { return 'html.fhb-' + b + ' body.fh-app ' + IN + rest; };
  var D = function (rest) { return 'html.fh-dark' + rest; };   // use as D('.fhl-glass body.fh-app …')

  var css = [
    /* ===== 1. readable titles (always on) ===== */
    S + '.ft-ch{flex-wrap:wrap;row-gap:2px}',
    S + '.ft-card .ft-ch h4{flex:1 1 calc(100% - 40px)!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.3;overflow-wrap:anywhere}',
    S + '.ft-ch small{flex:1 1 auto;min-width:0;line-height:1.3}',
    S + '.fx-hb span{white-space:normal!important;overflow:visible!important;text-overflow:clip!important}',
    S + '#main-content table th{white-space:normal!important;overflow:visible!important;text-overflow:clip!important}',
    S + ':is(.tp-tx b,.fhi-reg .t span,.fhn .tt,.hl-vname,.fv-hbar span.lb){white-space:normal!important;overflow:hidden;text-overflow:clip!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',

    /* ===== 2a. side panel extras (search, footer) ===== */
    '#fhl-sb-search,#fhl-sb-foot{display:none}',
    'html:not(.fhl-classic) body.fh-app #fhl-sb-search{display:flex;align-items:center;gap:8px;margin:0 0 10px;height:38px;padding:0 12px;border-radius:12px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.14);flex:0 0 auto}',
    'html body.fh-app #app-shell #fhl-sb-search input{all:unset;flex:1;min-width:0;font-size:13px;color:inherit;border:0!important;background:transparent!important;box-shadow:none!important;min-height:0!important;padding:0!important}',
    '#fhl-sb-search input::placeholder{color:currentColor;opacity:.6}',
    '#fhl-sb-search kbd{font:600 10px/1 var(--ios-font,Inter);padding:3px 6px;border-radius:6px;background:rgba(255,255,255,.16);opacity:.8}',
    'html:not(.fhl-classic) body.fh-app #fhl-sb-foot{display:flex;flex-direction:column;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.12);flex:0 0 auto}',
    '#fhl-sb-foot .row{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:12px;white-space:nowrap}',
    '#fhl-sb-foot .row .lbl{flex:1;font-size:13px;font-weight:600}',
    '#fhl-sb-foot :is(.me,.lk){cursor:pointer}','#fhl-sb-foot .lk:hover{background:rgba(255,255,255,.08)}',
    '@media (max-width:900px){#fhl-open{display:none!important}html:not(.fhl-classic) body.fh-app #fhl-sb-foot{position:sticky;bottom:-18px;z-index:3;margin:10px -14px -18px;padding:10px 14px 18px;background:inherit;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border-radius:0 0 18px 18px}html.fhl-glass body.fh-app #fhl-sb-foot{background:rgba(255,255,255,.72)}html.fh-dark.fhl-glass body.fh-app #fhl-sb-foot{background:rgba(24,30,78,.8)}}',
    'html.fhl-classic body.fh-app #fhl-sb-foot{display:flex;flex-direction:column;margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.12)}html.fhl-classic body.fh-app #fhl-sb-foot .row:not(.lk){display:none}',
    '#fhl-sb-foot .me:hover{background:rgba(255,255,255,.08)}',
    '#fhl-sb-foot .av{flex:0 0 32px;height:32px;border-radius:50%;display:grid;place-items:center;font:700 12px/1 var(--ios-font,Inter);color:#1E2A6E;background:linear-gradient(180deg,#fff,#dfe5f7);box-shadow:0 1px 2px rgba(0,0,0,.25),inset 0 -1px 0 rgba(0,0,0,.08)}',
    '#fhl-sb-foot .me small{display:block;font-weight:500;font-size:11px;opacity:.7}',
    '#app-shell .nav-link.fhl-hide,#app-shell .nav-group-header.fhl-hide{display:none!important}',
    /* day / night switch */
    '.fhl-day{position:relative;flex:0 0 52px;height:28px;border-radius:14px;border:0;cursor:pointer;padding:0;background:linear-gradient(180deg,#8fd3ff,#4aa7ee);box-shadow:inset 0 2px 4px rgba(0,0,0,.25),0 1px 0 rgba(255,255,255,.25);transition:background .4s ease;overflow:hidden}',
    '.fhl-day:before{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff7c2,#ffd23f 60%,#f2a900);box-shadow:0 2px 4px rgba(0,0,0,.3);transition:transform .45s cubic-bezier(.5,1.6,.4,1),background .4s ease}',
    '.fhl-day:after{content:"";position:absolute;top:8px;right:8px;width:12px;height:5px;border-radius:4px;background:#fff;opacity:.85;box-shadow:-6px 6px 0 -1px #fff;transition:opacity .3s}',
    '.fhl-day.on{background:linear-gradient(180deg,#1b2155,#0b0f2e)}',
    '.fhl-day.on:before{transform:translateX(24px);background:radial-gradient(circle at 60% 40%,#f4f6ff,#c9cfe6 70%);box-shadow:inset -5px -2px 0 0 #a3abc9,0 2px 4px rgba(0,0,0,.4)}',
    '.fhl-day.on:after{left:9px;right:auto;top:7px;width:2px;height:2px;border-radius:50%;box-shadow:6px 8px 0 #fff,12px 2px 0 #fff;opacity:1}',

    /* rail (thin side panel on computers): hide extras' text while closed */
    '@media (min-width:901px){body.fh-rail:not(.fh-rail-open) .sidebar:not(:hover) :is(#fhl-sb-search input,#fhl-sb-search kbd,#fhl-sb-foot .lbl,#fhl-sb-foot .me div){opacity:0}' +
      
      'body.fh-rail :is(#fhl-sb-search,#fhl-sb-foot .row){white-space:nowrap;overflow:hidden}}',

    /* ===== 2b. GLASS look ===== */
    L('glass', '#app-shell .app-body') + '{background:radial-gradient(900px 640px at 6% -4%,rgba(98,120,255,.42),transparent 68%),radial-gradient(760px 620px at 104% 36%,rgba(27,170,150,.34),transparent 68%),radial-gradient(760px 600px at 40% 112%,rgba(196,110,255,.30),transparent 68%),#e9edf8!important}',
    L('glass', '#app-shell .main-area') + '{background:transparent!important}',
    L('glass', '#app-shell .sidebar') + '{background:rgba(255,255,255,.55)!important;-webkit-backdrop-filter:saturate(180%) blur(26px);backdrop-filter:saturate(180%) blur(26px);color:#1E2A6E!important;' +
      'border:10px solid transparent!important;background-clip:padding-box!important;border-radius:28px!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.9),0 18px 40px -12px rgba(30,42,110,.28)!important}',
    L('glass', '#app-shell .sidebar #nav-links :is(.nav-link,.nav-group-header)') + '{color:#2a356f!important}',
    L('glass', '#app-shell .sidebar #nav-links .nav-group-header') + '{color:#3a4578!important}',
    L('glass', '#app-shell .sidebar #nav-links .nav-link:hover') + '{background:rgba(30,42,110,.07)!important;color:#1E2A6E!important}',
    L('glass', '#app-shell .sidebar #nav-links .nav-link.active') + '{background:linear-gradient(180deg,#fff,#eef1fb)!important;color:#1E2A6E!important;font-weight:700;box-shadow:0 1px 2px rgba(30,42,110,.12),0 4px 12px -4px rgba(30,42,110,.25),inset 0 1px 0 #fff!important}',
    L('glass', '#app-shell .sidebar .nav-ico') + '{color:#3b4aa0!important}',
    L('glass', '#app-shell .sidebar #nav-links .nav-group-items .nav-link .nav-ico') + '{opacity:.9}',
    L('glass', '#app-shell .sidebar :is(#fh-rail-pin,.fh-drawer-user)') + '{background:rgba(30,42,110,.07)!important;color:#1E2A6E!important}',
    L('glass', '#app-shell #fhl-sb-search') + '{background:rgba(255,255,255,.75)!important;border-color:rgba(30,42,110,.10)!important;color:#1E2A6E;box-shadow:inset 0 1px 2px rgba(30,42,110,.08)}',
    L('glass', '#app-shell #fhl-sb-search kbd') + '{background:rgba(30,42,110,.08)}',
    L('glass', '#app-shell #fhl-sb-foot') + '{border-top-color:rgba(30,42,110,.10)!important;color:#1E2A6E}',
    L('glass', '#app-shell #fhl-sb-foot .me:hover') + '{background:rgba(30,42,110,.06)}',
    L('glass', '#app-shell #fhl-sb-foot .av') + '{background:linear-gradient(180deg,#3a4aa8,#1E2A6E);color:#fff}',
    L('glass', '#app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:rgba(255,255,255,.52)!important;-webkit-backdrop-filter:saturate(180%) blur(18px);backdrop-filter:saturate(180%) blur(18px);' +
      'border:1px solid rgba(255,255,255,.85)!important;box-shadow:0 10px 30px -10px rgba(30,42,110,.22),inset 0 1px 0 rgba(255,255,255,.9)!important}',
    L('glass', '#app-shell .topbar') + '{background:rgba(255,255,255,.30)!important}',
    L('glass', '.modal-overlay .modal') + '{background:rgba(255,255,255,.82)!important;-webkit-backdrop-filter:saturate(180%) blur(24px);backdrop-filter:saturate(180%) blur(24px)}',
    /* glass – dark */
    D('.fhl-glass body.fh-app #app-shell .app-body') + '{background:radial-gradient(700px 520px at 8% 0%,rgba(80,100,230,.35),transparent 70%),radial-gradient(640px 520px at 100% 40%,rgba(27,158,138,.22),transparent 70%),radial-gradient(600px 500px at 40% 110%,rgba(160,90,240,.18),transparent 70%),#090d26!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar') + '{background:rgba(24,30,78,.55)!important;color:#e6eaff!important;box-shadow:inset 0 0 0 1px rgba(160,175,255,.16),0 18px 40px -12px rgba(0,0,0,.6)!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar #nav-links :is(.nav-link,.nav-group-header)') + '{color:#d7ddff!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar #nav-links .nav-group-header') + '{color:#8f99c8!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar #nav-links .nav-link:hover') + '{background:rgba(255,255,255,.07)!important;color:#fff!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar #nav-links .nav-link.active') + '{background:linear-gradient(180deg,rgba(130,145,255,.35),rgba(90,105,220,.25))!important;color:#fff!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 4px 14px -4px rgba(0,0,0,.5)!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar .nav-ico') + '{color:#aab6ff!important}',
    D('.fhl-glass body.fh-app #app-shell :is(#fhl-sb-search,.sidebar #fh-rail-pin,.sidebar .fh-drawer-user)') + '{background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.1)!important;color:#e6eaff!important}',
    D('.fhl-glass body.fh-app #app-shell #fhl-sb-foot') + '{border-top-color:rgba(255,255,255,.1)!important;color:#e6eaff}',
    D('.fhl-glass body.fh-app #app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:rgba(26,32,80,.55)!important;border-color:rgba(160,175,255,.14)!important;box-shadow:0 12px 30px -10px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.06)!important}',
    D('.fhl-glass body.fh-app #app-shell .topbar') + '{background:rgba(12,16,46,.45)!important}',
    D('.fhl-glass body.fh-app .modal-overlay .modal') + '{background:rgba(22,28,72,.85)!important}',

    /* ===== 2c. GLOSSY look (classic skeuomorphism) ===== */
    L('gloss', '#app-shell .main-area') + '{background-color:#e8ebf2!important;background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.35) 0 1px,transparent 1px 4px),repeating-linear-gradient(-45deg,rgba(30,42,110,.025) 0 1px,transparent 1px 4px)!important}',
    L('gloss', '#app-shell .sidebar') + '{background:linear-gradient(90deg,rgba(0,0,0,.18),transparent 12px),repeating-linear-gradient(135deg,rgba(255,255,255,.025) 0 2px,transparent 2px 5px),linear-gradient(180deg,#2a3888,#1a245e 60%,#141c4c)!important;' +
      'box-shadow:inset -1px 0 0 rgba(255,255,255,.08),inset 0 0 0 6px transparent,4px 0 12px rgba(0,0,0,.25)!important;outline:1px dashed rgba(255,255,255,.22);outline-offset:-7px}',
    L('gloss', '#app-shell .sidebar #nav-links .nav-link') + '{text-shadow:0 -1px 0 rgba(0,0,0,.45)}',
    L('gloss', '#app-shell .sidebar #nav-links .nav-link.active') + '{background:linear-gradient(180deg,#4b6fd6 0%,#3456c0 50%,#2847ad 51%,#2a4cb5 100%)!important;color:#fff!important;border:1px solid rgba(0,0,0,.35)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 1px 0 rgba(255,255,255,.12)!important}',
    L('gloss', '#app-shell .sidebar #nav-links .nav-group-header') + '{color:#aebbe8!important;text-shadow:0 -1px 0 rgba(0,0,0,.5)}',
    L('gloss', '#app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:linear-gradient(180deg,#ffffff,#f7f8fb)!important;border:1px solid #c7cdda!important;border-radius:12px!important;box-shadow:inset 0 1px 0 #fff,0 1px 0 rgba(255,255,255,.9),0 2px 6px rgba(30,42,110,.10)!important}',
    L('gloss', '#app-shell :is(.card h2,.card h3,.ft-card h4,#view-title)') + '{text-shadow:0 1px 0 #fff}',
    L('gloss', '#app-shell .topbar') + '{background:linear-gradient(180deg,rgba(255,255,255,.92),rgba(232,235,242,.92))!important;box-shadow:inset 0 -1px 0 #c4cad8,0 1px 0 #fff}',
    L('gloss', '#app-shell .top-ribbon') + '{background:linear-gradient(180deg,#34449c 0%,#24318a 50%,#1c2775 51%,#1E2A6E 100%)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 1px 3px rgba(0,0,0,.35)!important}',
    D('.fhl-gloss body.fh-app #app-shell .main-area') + '{background-color:#0d1232!important;background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.025) 0 1px,transparent 1px 4px)!important}',
    D('.fhl-gloss body.fh-app #app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:linear-gradient(180deg,#1f2760,#171e4a)!important;border-color:#0a0e2c!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 2px 8px rgba(0,0,0,.5)!important}',
    D('.fhl-gloss body.fh-app #app-shell :is(.card h2,.card h3,.ft-card h4,#view-title)') + '{text-shadow:0 -1px 0 rgba(0,0,0,.6)}',
    D('.fhl-gloss body.fh-app #app-shell .topbar') + '{background:linear-gradient(180deg,rgba(30,38,90,.92),rgba(18,24,64,.92))!important;box-shadow:inset 0 -1px 0 #070a24,0 1px 0 rgba(255,255,255,.05)}',

    /* ===== 2d. SOFT look (neumorphic) ===== */
    L('soft', '#app-shell :is(.main-area,.topbar)') + '{background:#e6e9f1!important;-webkit-backdrop-filter:none;backdrop-filter:none}',
    L('soft', '#app-shell .topbar') + '{border-bottom:0!important}',
    L('soft', '#app-shell .sidebar') + '{background:#e6e9f1!important;color:#2a356f!important;box-shadow:inset -10px 0 18px -14px rgba(163,170,196,.9)!important}',
    L('soft', '#app-shell .sidebar #nav-links :is(.nav-link,.nav-group-header)') + '{color:#3a4578!important}',
    L('soft', '#app-shell .sidebar #nav-links .nav-group-header') + '{color:#4a5585!important}',
    L('soft', '#app-shell .sidebar .nav-ico') + '{color:#3b4aa0!important}',
    L('soft', '#app-shell .sidebar #nav-links .nav-link:hover') + '{background:transparent!important;box-shadow:4px 4px 8px #c9cedb,-4px -4px 8px #fff!important}',
    L('soft', '#app-shell .sidebar #nav-links .nav-link.active') + '{background:#e6e9f1!important;color:#1E2A6E!important;font-weight:700;box-shadow:inset 4px 4px 8px #c5cad8,inset -4px -4px 8px #fff!important}',
    L('soft', '#app-shell :is(#fhl-sb-search,.sidebar #fh-rail-pin,.sidebar .fh-drawer-user)') + '{background:#e6e9f1!important;border:0!important;color:#2a356f!important;box-shadow:inset 3px 3px 6px #c5cad8,inset -3px -3px 6px #fff!important}',
    L('soft', '#app-shell #fhl-sb-foot') + '{border-top:0!important;color:#2a356f}',
    L('soft', '#app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:#e6e9f1!important;border:0!important;border-radius:22px!important;box-shadow:9px 9px 20px #c8ccd9,-9px -9px 20px #ffffff!important}',
    L('soft', IN + ':is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]),select,textarea)') + '{background-color:#e6e9f1!important;border:0!important;box-shadow:inset 3px 3px 7px #c5cad8,inset -3px -3px 7px #fff!important}',
    L('soft', '#app-shell table') + '{background:transparent!important}',
    D('.fhl-soft body.fh-app #app-shell :is(.main-area,.topbar,.sidebar)') + '{background:#171c40!important}',
    D('.fhl-soft body.fh-app #app-shell .sidebar #nav-links :is(.nav-link,.nav-group-header)') + '{color:#cfd6ff!important}',
    D('.fhl-soft body.fh-app #app-shell .sidebar .nav-ico') + '{color:#aab6ff!important}',
    D('.fhl-soft body.fh-app #app-shell .sidebar') + '{box-shadow:inset -10px 0 18px -14px #0b0e26!important;color:#cfd6ff!important}',
    D('.fhl-soft body.fh-app #app-shell .sidebar #nav-links .nav-link:hover') + '{box-shadow:4px 4px 8px #0d1130,-4px -4px 8px #222a58!important}',
    D('.fhl-soft body.fh-app #app-shell .sidebar #nav-links .nav-link.active') + '{background:#171c40!important;color:#fff!important;box-shadow:inset 4px 4px 8px #0c1030,inset -4px -4px 8px #232b5c!important}',
    D('.fhl-soft body.fh-app #app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:#171c40!important;box-shadow:9px 9px 20px #0b0e28,-9px -9px 20px #232b5c!important}',
    D('.fhl-soft body.fh-app ' + IN + ':is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]),select,textarea)') + '{background-color:#171c40!important;color:#e6eaff;box-shadow:inset 3px 3px 7px #0b0e28,inset -3px -3px 7px #232b5c!important}',
    D('.fhl-soft body.fh-app #app-shell :is(#fhl-sb-search,.sidebar #fh-rail-pin,.sidebar .fh-drawer-user)') + '{background:#171c40!important;color:#cfd6ff!important;box-shadow:inset 3px 3px 6px #0b0e28,inset -3px -3px 6px #232b5c!important}',
    D('.fhl-soft body.fh-app #app-shell #fhl-sb-foot') + '{color:#cfd6ff}',

    /* ===== 2e. TACTILE look ===== */
    L('keys', '#app-shell .main-area') + '{background:#eceef4!important}',
    L('keys', '#app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){border:1px solid #d6dae6!important;border-radius:16px!important;box-shadow:0 4px 0 #d3d8e6,0 10px 20px -8px rgba(30,42,110,.18)!important}',
    L('keys', '#app-shell .sidebar #nav-links .nav-link.active') + '{background:linear-gradient(180deg,#3f50b5,#2c3a94)!important;color:#fff!important;border:0!important;box-shadow:0 3px 0 #141b4f,inset 0 1px 0 rgba(255,255,255,.3)!important;transform:translateY(-1px)}',
    L('keys', '#app-shell .sidebar #nav-links .nav-link:active') + '{transform:translateY(2px);box-shadow:0 1px 0 #141b4f!important}',
    D('.fhl-keys body.fh-app #app-shell .main-area') + '{background:#0c1030!important}',
    D('.fhl-keys body.fh-app #app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){border-color:#242c62!important;box-shadow:0 4px 0 #070a22,0 10px 20px -8px rgba(0,0,0,.6)!important}',

    /* ===== 3. BUTTON styles (colour of each button is kept) ===== */
    /* glossy */
    B('gloss', BTN) + '{border:1px solid rgba(0,0,0,.25)!important;border-top-color:rgba(0,0,0,.12)!important;border-bottom-color:rgba(0,0,0,.45)!important;border-radius:12px!important;text-shadow:0 -1px 0 rgba(0,0,0,.3);' +
      'box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 0 -2px 0 rgba(0,0,0,.12),0 1px 1px rgba(0,0,0,.2),0 4px 10px -2px rgba(20,28,80,.38)!important}',
    B('gloss', BTN + ':after') + '{content:"";position:absolute;inset:1px 1px 50% 1px;border-radius:11px 11px 40% 40%/11px 11px 8px 8px;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,.12))}',
    B('gloss', BTN + ':active') + '{transform:translateY(1px)!important;box-shadow:inset 0 3px 6px rgba(0,0,0,.35),0 1px 0 rgba(255,255,255,.4)!important}',
    B('gloss', BTN + ':active:after') + '{opacity:.35}',
    /* soft (pillow) */
    B('soft', BTN) + '{border:0!important;border-radius:14px!important;text-shadow:none;' +
      'box-shadow:6px 6px 14px rgba(30,42,110,.28),-5px -5px 12px rgba(255,255,255,.95),inset 0 1px 0 rgba(255,255,255,.25),inset 0 -2px 6px rgba(0,0,0,.12)!important}',
    B('soft', BTN + ':after') + '{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(120% 90% at 30% 0%,rgba(255,255,255,.28),transparent 60%)}',
    B('soft', BTN + ':active') + '{transform:scale(.97)!important;box-shadow:inset 5px 5px 10px rgba(0,0,0,.30),inset -4px -4px 9px rgba(255,255,255,.18),2px 2px 5px rgba(30,42,110,.15)!important}',
    D('.fhb-soft body.fh-app ' + IN + BTN) + '{box-shadow:6px 6px 14px rgba(0,0,0,.55),-4px -4px 10px rgba(70,85,170,.25),inset 0 1px 0 rgba(255,255,255,.2)!important}',
    /* key-cap */
    B('keys', BTN) + '{border:0!important;border-radius:12px!important;text-shadow:0 -1px 0 rgba(0,0,0,.25);transform:translateY(-2px);' +
      'box-shadow:0 4px 0 rgba(8,12,45,.55),0 7px 14px -4px rgba(8,12,45,.45),inset 0 1px 0 rgba(255,255,255,.35),inset 0 -2px 0 rgba(0,0,0,.15)!important;transition:transform .08s ease,box-shadow .08s ease!important}',
    B('keys', BTN + ':after') + '{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,0) 60%)}',
    B('keys', BTN + ':active') + '{transform:translateY(2px)!important;box-shadow:0 0 0 rgba(8,12,45,.55),0 2px 4px rgba(8,12,45,.3),inset 0 2px 3px rgba(0,0,0,.25)!important}',
    /* glass */
    B('glass', BTN) + '{border:1px solid rgba(255,255,255,.55)!important;border-radius:999px!important;text-shadow:none;-webkit-backdrop-filter:blur(12px) saturate(180%);backdrop-filter:blur(12px) saturate(180%);' +
      'box-shadow:inset 0 1px 1px rgba(255,255,255,.7),inset 0 -6px 12px rgba(255,255,255,.12),0 6px 16px -6px rgba(20,28,80,.45)!important}',
    B('glass', BTN + ':after') + '{content:"";position:absolute;left:12%;right:12%;top:2px;height:45%;border-radius:999px;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0))}',
    B('glass', BTN + ':active') + '{transform:scale(.96)!important}',
    /* white / outline buttons in each style */
    B('soft', ':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{background-image:none!important;background-color:#eceff6!important;color:#1E2A6E!important;box-shadow:5px 5px 12px #c5cad8,-5px -5px 12px #fff!important}',
    B('soft', ':is(.btn.outline,.btn-secondary):not([style*="background"]):active') + '{box-shadow:inset 4px 4px 9px #c5cad8,inset -4px -4px 9px #fff!important}',
    D('.fhb-soft body.fh-app ' + IN + ':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{background-color:#1d2350!important;color:#e6eaff!important;box-shadow:5px 5px 12px #0b0e28,-4px -4px 10px #2a336a!important}',
    B('keys', ':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{box-shadow:0 4px 0 #b9c0d4,0 7px 12px -4px rgba(30,42,110,.25),inset 0 1px 0 #fff!important}',
    B('keys', ':is(.btn.outline,.btn-secondary):not([style*="background"]):active') + '{box-shadow:0 0 0 #b9c0d4,inset 0 2px 3px rgba(30,42,110,.2)!important}',
    B('glass', ':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{background-image:none!important;background-color:rgba(255,255,255,.55)!important;color:#1E2A6E!important}',
    D('.fhb-glass body.fh-app ' + IN + ':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{background-color:rgba(255,255,255,.08)!important;color:#e6eaff!important;border-color:rgba(255,255,255,.2)!important}',

    /* ===== 4. SWITCHES (tick boxes become switches; tables & lists keep tick boxes) ===== */
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick])' + ',html.fhs-rocker body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick])' +
      '{-webkit-appearance:none;appearance:none;position:relative;flex:0 0 auto;margin:0 6px 0 0;vertical-align:middle;cursor:pointer;outline:none}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick])' +
      '{width:44px;height:26px;border-radius:13px;background:#d7dae3;box-shadow:inset 0 1px 3px rgba(0,0,0,.18);transition:background .3s ease}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):before' +
      '{content:"";position:absolute;top:2px;left:2px;width:22px;height:22px;border-radius:11px;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.25),0 0 0 .5px rgba(0,0,0,.06);transition:left .35s cubic-bezier(.5,1.7,.45,.9),width .2s ease}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):active:before{width:28px}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):checked{background:#1b9e8a}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):checked:before{left:20px}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):checked:active:before{left:14px}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):focus-visible{box-shadow:0 0 0 3px rgba(30,42,110,.25)}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:disabled{opacity:.5}',
    /* 3D rocker */
    'html.fhs-rocker body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick])' +
      '{width:46px;height:26px;border-radius:7px;background:linear-gradient(180deg,#3a3f55,#23273a);box-shadow:inset 0 2px 4px rgba(0,0,0,.5),0 1px 0 rgba(255,255,255,.6)}',
    'html.fhs-rocker body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):before' +
      '{content:"";position:absolute;top:2px;left:2px;width:21px;height:22px;border-radius:5px;background:linear-gradient(90deg,#e9ebf2,#fff 40%,#d5d9e4);box-shadow:3px 0 0 #aab0c2,0 2px 3px rgba(0,0,0,.4);transition:left .18s ease,box-shadow .18s ease}',
    'html.fhs-rocker body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):checked{background:linear-gradient(180deg,#1f8a78,#13685a)}',
    'html.fhs-rocker body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):checked:before{left:23px;background:linear-gradient(270deg,#e9ebf2,#fff 40%,#d5d9e4);box-shadow:-3px 0 0 #aab0c2,0 2px 3px rgba(0,0,0,.4)}',

    /* ===== 5. CODE BOXES ===== */
    '.fhl-otp{position:relative;display:flex;justify-content:center;gap:10px;margin:10px auto 6px;width:max-content;max-width:100%;perspective:600px}',
    '.fhl-otp .bx{width:46px;height:56px;border-radius:14px;display:grid;place-items:center;font:700 24px/1 var(--ios-disp,"Space Grotesk",Inter,sans-serif);color:#1E2A6E;' +
      'background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(236,239,248,.85));border:1px solid rgba(30,42,110,.16);box-shadow:inset 0 1px 0 #fff,0 6px 14px -6px rgba(30,42,110,.35);transition:border-color .2s,box-shadow .2s,transform .3s}',
    '.fhl-otp .bx.cur{border-color:#e0a526;box-shadow:0 0 0 3px rgba(224,165,38,.25),0 0 18px rgba(224,165,38,.35),inset 0 1px 0 #fff}',
    '.fhl-otp .bx.cur:after{content:"";width:2px;height:24px;background:#e0a526;border-radius:2px;animation:fhlBlink 1s steps(1) infinite}',
    '.fhl-otp .bx.fill{animation:fhlPop .25s ease}',
    '.fhl-otp>input{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;opacity:0!important;font-size:16px!important;cursor:text;border:0!important;padding:0!important;margin:0!important;min-height:0!important;box-shadow:none!important;letter-spacing:0!important}',
    '.fhl-otp.busy .bx{animation:fhlOrbit 1.1s cubic-bezier(.6,0,.4,1) infinite;border-color:#e0a526}',
    '.fhl-otp.busy .bx:nth-child(2){animation-delay:.08s}.fhl-otp.busy .bx:nth-child(3){animation-delay:.16s}.fhl-otp.busy .bx:nth-child(4){animation-delay:.24s}.fhl-otp.busy .bx:nth-child(5){animation-delay:.32s}.fhl-otp.busy .bx:nth-child(6){animation-delay:.40s}',
    '.fhl-otp.bad{animation:fhlShake .45s ease}.fhl-otp.bad .bx{border-color:#d9483b;color:#d9483b;box-shadow:0 0 0 3px rgba(217,72,59,.18)}',
    '.fhl-otp.good .bx{border-color:#2fb37a;color:#1f8a5b;box-shadow:0 0 0 3px rgba(47,179,122,.22)}',
    '@keyframes fhlBlink{50%{opacity:0}}',
    '@keyframes fhlPop{0%{transform:scale(.85)}60%{transform:scale(1.08)}100%{transform:scale(1)}}',
    '@keyframes fhlOrbit{0%{transform:translateY(0) rotate(0)}35%{transform:translateY(-10px) rotate(12deg)}70%{transform:translateY(4px) rotate(-8deg)}100%{transform:translateY(0) rotate(0)}}',
    '@keyframes fhlShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-9px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(3px)}}',
    'html.fh-dark .fhl-otp .bx{color:#eef0ff;background:linear-gradient(180deg,rgba(60,70,140,.55),rgba(30,36,90,.55));border-color:rgba(160,175,255,.25);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 6px 14px -6px rgba(0,0,0,.6)}',
    /* glassy code card (2-step sign-in page) */
    'html:not(.fhl-classic) body.fh-app .f2-wrap{position:relative;overflow:hidden;color:#eef0ff;background:radial-gradient(420px 220px at 0% 0%,rgba(224,165,38,.30),transparent 60%),radial-gradient(380px 260px at 100% 100%,rgba(90,110,255,.35),transparent 60%),linear-gradient(160deg,#1d2766,#0e1440)!important;' +
      'border:1px solid rgba(255,255,255,.16)!important;border-radius:26px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 30px 60px -20px rgba(14,20,64,.6)!important}',
    'html:not(.fhl-classic) body.fh-app .f2-wrap:before{content:"";position:absolute;inset:-40% -10% auto;height:70%;background:linear-gradient(115deg,transparent 35%,rgba(255,214,120,.18) 45%,transparent 55%);transform:rotate(-8deg);pointer-events:none;animation:fhlSheen 6s ease-in-out infinite}',
    '@keyframes fhlSheen{0%,100%{transform:translateX(-30%) rotate(-8deg)}50%{transform:translateX(30%) rotate(-8deg)}}',
    'html:not(.fhl-classic) body.fh-app .f2-wrap :is(h3,p,li,b){color:#eef0ff!important}',
    'html:not(.fhl-classic) body.fh-app .f2-wrap p{opacity:.82}',
    'html:not(.fhl-classic) body.fh-app .f2-wrap .f2-ic{background:rgba(224,165,38,.16)!important;border:1px solid rgba(224,165,38,.45);box-shadow:0 0 22px rgba(224,165,38,.35)}',
    'html:not(.fhl-classic) body.fh-app .f2-wrap .f2-btn{background-color:#e0a526!important;color:#1b1400!important;text-shadow:none!important;min-width:200px}',
    'html:not(.fhl-classic) body.fh-app .f2-wrap .fhl-otp .bx{color:#fff;background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.04));border-color:rgba(255,255,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 8px 18px -8px rgba(0,0,0,.6)}',
    '#fhl-ok{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;pointer-events:none;background:rgba(10,14,44,.35);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);animation:fhlFade .25s ease}',
    '#fhl-ok .c{width:140px;height:140px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,rgba(47,179,122,.35),rgba(47,179,122,.05) 70%);box-shadow:0 0 0 2px rgba(47,179,122,.6),0 0 50px rgba(47,179,122,.5);animation:fhlRing .6s cubic-bezier(.3,1.6,.5,1)}',
    '#fhl-ok svg{width:64px;height:64px}',
    '#fhl-ok path{stroke:#fff;stroke-width:7;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:60;stroke-dashoffset:60;animation:fhlTick .45s .25s ease forwards}',
    '#fhl-ok p{margin:14px 0 0;text-align:center;color:#fff;font:700 18px/1.2 var(--ios-disp,Inter,sans-serif);text-shadow:0 2px 8px rgba(0,0,0,.4)}',
    '@keyframes fhlRing{from{transform:scale(.4);opacity:0}}@keyframes fhlTick{to{stroke-dashoffset:0}}@keyframes fhlFade{from{opacity:0}}',


    /* ===== 7. side panel behaviour like the reference video (computers) ===== */
    '#fhl-sb-head{display:none}',
    '@media (min-width:901px){' +
      'html:not(.fhl-classic) body.fh-app.fh-rail #fh-rail-pin{display:none!important}' +
      'html:not(.fhl-classic) body.fh-app.fh-rail #fhl-sb-head{display:flex;align-items:center;justify-content:flex-end;height:30px;margin:0 0 6px;flex:0 0 auto}' +
      'html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-head{justify-content:center}' +
      '#fhl-sb-tog{all:unset;cursor:pointer;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;color:inherit;background:rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 2px 6px rgba(0,0,0,.18);transition:transform .45s cubic-bezier(.5,1.6,.4,1),background .2s}' +
      '#fhl-sb-tog:hover{background:rgba(255,255,255,.26)}' +
      '#fhl-sb-tog svg{transition:transform .45s cubic-bezier(.5,1.6,.4,1)}' +
      'body.fh-rail:not(.fh-rail-open) #fhl-sb-tog svg{transform:rotate(180deg)}' +
      /* closed = icons only, NO slide-out on hover (names come as tooltips instead) */
      'html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) .sidebar:hover{width:76px!important;box-shadow:none!important}' +
      'html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) .sidebar :is(.nav-txt,.nav-ghead>span:not(.nav-ico),.nav-group-arrow,.fh-drawer-user,#fhl-sb-search input,#fhl-sb-search kbd,#fhl-sb-foot .lbl,#fhl-sb-foot .me div){opacity:0!important;pointer-events:none}' +
      'html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) .sidebar #nav-links .nav-badge{position:absolute!important;margin:0!important;left:30px!important;top:3px!important;min-width:0!important;width:9px!important;height:9px!important;padding:0!important;font-size:0!important;border-radius:50%!important;box-shadow:0 0 0 2px rgba(255,255,255,.9)}' +
      'html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) .sidebar #nav-links .nav-group-items{display:none!important}' +
      'html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) :is(#fhl-sb-search input,#fhl-sb-search kbd,#fhl-sb-foot .lbl,#fhl-sb-foot .me>div){display:none!important}' +
      'html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-foot .fhl-day{flex-basis:44px;width:44px;height:24px}html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-foot .fhl-day.on:before{transform:translateX(20px)}' +
      'html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-search{cursor:pointer;justify-content:center;padding:0}' +
      'html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-foot .row{justify-content:center;padding:6px 0}' +
      'html.fhl-glass body.fh-rail:not(.fh-rail-open) #app-shell .sidebar{padding-left:5px!important;padding-right:5px!important}' +
      /* names slide in one after another when the panel opens */
      'html:not(.fhl-classic) body.fh-rail.fh-rail-open .sidebar :is(.nav-txt,.nav-ghead>span:not(.nav-ico)){animation:fhlNameIn .42s cubic-bezier(.2,.9,.3,1.2) both}' +
      'html:not(.fhl-classic) body.fh-rail.fh-rail-open #nav-links>*:nth-child(2) :is(.nav-txt,.nav-ghead>span){animation-delay:.03s}html:not(.fhl-classic) body.fh-rail.fh-rail-open #nav-links>*:nth-child(3) :is(.nav-txt,.nav-ghead>span){animation-delay:.06s}html:not(.fhl-classic) body.fh-rail.fh-rail-open #nav-links>*:nth-child(4) :is(.nav-txt,.nav-ghead>span){animation-delay:.09s}html:not(.fhl-classic) body.fh-rail.fh-rail-open #nav-links>*:nth-child(5) :is(.nav-txt,.nav-ghead>span){animation-delay:.12s}html:not(.fhl-classic) body.fh-rail.fh-rail-open #nav-links>*:nth-child(6) :is(.nav-txt,.nav-ghead>span){animation-delay:.15s}html:not(.fhl-classic) body.fh-rail.fh-rail-open #nav-links>*:nth-child(n+7) :is(.nav-txt,.nav-ghead>span){animation-delay:.18s}' +
    '}',
    '@keyframes fhlNameIn{from{opacity:0;transform:translateX(-10px);filter:blur(3px)}to{opacity:1;transform:none;filter:none}}',
    /* sub-pages: a soft guide line with dots, like the video */
    'html:not(.fhl-classic) body.fh-app #nav-links .nav-group-items{position:relative;margin-left:21px;padding-left:8px;border-left:1.5px solid rgba(255,255,255,.16)}',
    'html.fhl-glass body.fh-app:not(.x) #nav-links .nav-group-items,html.fhl-soft body.fh-app #nav-links .nav-group-items{border-left-color:rgba(30,42,110,.14)}',
    'html.fh-dark.fhl-glass body.fh-app #nav-links .nav-group-items,html.fh-dark.fhl-soft body.fh-app #nav-links .nav-group-items{border-left-color:rgba(255,255,255,.14)}',
    'html:not(.fhl-classic) body.fh-app #nav-links .nav-group-items .nav-link{position:relative;font-size:13px}',
    'html:not(.fhl-classic) body.fh-app #nav-links .nav-group-items .nav-link:before{content:"";position:absolute;left:-12.5px;top:50%;width:7px;height:7px;margin-top:-3.5px;border-radius:50%;background:currentColor;opacity:.35;transition:opacity .2s,transform .3s cubic-bezier(.5,1.8,.4,1)}',
    'html:not(.fhl-classic) body.fh-app #nav-links .nav-group-items .nav-link.active:before{opacity:1;transform:scale(1.25);background:#2fd3b5;box-shadow:0 0 8px #2fd3b5}',
    'html:not(.fhl-classic) body.fh-app #nav-links .nav-group-items:not(.collapsed) .nav-link{animation:fhlNameIn .35s ease both}',
    'html:not(.fhl-classic) body.fh-app #nav-links .nav-link.active{animation:fhlActive .45s cubic-bezier(.3,1.6,.5,1)}',
    '@keyframes fhlActive{0%{transform:scale(.96)}100%{transform:none}}',
    /* tooltip and fly-out for the closed panel */
    '#fhl-tip{position:fixed;z-index:100001;pointer-events:none;padding:7px 12px;border-radius:10px;font:600 12.5px/1 var(--ios-font,Inter,sans-serif);color:#fff;background:rgba(20,26,70,.88);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 8px 22px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.15);opacity:0;transform:translateX(-6px) scale(.96);transition:opacity .16s ease,transform .22s cubic-bezier(.3,1.5,.5,1);white-space:nowrap}',
    '#fhl-tip.on{opacity:1;transform:none}',
    '#fhl-tip:before{content:"";position:absolute;left:-5px;top:50%;margin-top:-5px;border:5px solid transparent;border-left:0;border-right-color:rgba(20,26,70,.88)}',
    '#fhl-tip b{margin-left:8px;padding:2px 7px;border-radius:9px;background:#e0674c;font-size:11px}',
    '#fhl-fly{position:fixed;z-index:100000;min-width:230px;max-width:300px;max-height:70vh;overflow:auto;padding:10px;border-radius:18px;color:#1E2A6E;background:rgba(255,255,255,.78);-webkit-backdrop-filter:saturate(180%) blur(24px);backdrop-filter:saturate(180%) blur(24px);' +
      'box-shadow:0 0 0 1px rgba(255,255,255,.9),0 24px 50px -12px rgba(20,28,80,.45);transform-origin:left top;animation:fhlFly .32s cubic-bezier(.2,1.3,.4,1)}',
    '#fhl-fly h4{margin:2px 8px 8px;font:700 11px var(--ios-font,Inter);letter-spacing:.06em;text-transform:uppercase;opacity:.6}',
    '#fhl-fly a{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:11px;color:inherit;text-decoration:none;font:600 13.5px var(--ios-font,Inter);animation:fhlNameIn .3s ease both}',
    '#fhl-fly a:hover{background:rgba(30,42,110,.08)}#fhl-fly a.active{background:#1E2A6E;color:#fff}',
    '#fhl-fly a .nav-badge{margin-left:auto}',
    'html.fh-dark #fhl-fly{color:#e6eaff;background:rgba(24,30,78,.82);box-shadow:0 0 0 1px rgba(160,175,255,.18),0 24px 50px -12px rgba(0,0,0,.7)}html.fh-dark #fhl-fly a:hover{background:rgba(255,255,255,.08)}html.fh-dark #fhl-fly a.active{background:#4a5ad0}',
    '@keyframes fhlFly{from{opacity:0;transform:translateX(-10px) scale(.94)}}',

    /* ===== 8. night-mode change: circle reveal from the switch ===== */
    '::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}',
    'html.fhl-vt-back::view-transition-old(root){z-index:2}html.fhl-vt-back::view-transition-new(root){z-index:1}',
    'html.fhl-theming,html.fhl-theming *,html.fhl-theming *:before,html.fhl-theming *:after{transition:background-color .55s ease,color .55s ease,border-color .55s ease,box-shadow .55s ease,fill .55s ease!important}',
    '#fhl-wipe{position:fixed;z-index:100002;pointer-events:none;border-radius:50%;width:20px;height:20px;margin:-10px 0 0 -10px;transform:scale(0);opacity:.95;transition:transform .7s cubic-bezier(.6,0,.2,1),opacity .45s ease .55s}',
    /* the switch itself: twinkling stars, drifting cloud, sun glow */
    '.fhl-day:hover:before{box-shadow:0 0 0 4px rgba(255,210,63,.25),0 2px 4px rgba(0,0,0,.3)}',
    '.fhl-day.on:hover:before{box-shadow:inset -5px -2px 0 0 #a3abc9,0 0 0 4px rgba(200,210,255,.18),0 2px 4px rgba(0,0,0,.4)}',
    '.fhl-day.on:after{animation:fhlTwinkle 2.4s ease-in-out infinite}',
    '.fhl-day:not(.on):after{animation:fhlCloud 4s ease-in-out infinite}',
    '@keyframes fhlTwinkle{0%,100%{opacity:1}50%{opacity:.35}}@keyframes fhlCloud{0%,100%{transform:translateX(0)}50%{transform:translateX(-3px)}}',

    /* ===== 6. the Look picker ===== */
    '#fhl-open{font-size:15px!important}',
    '#fhl-pick .modal{max-width:640px!important}',
    '#fhl-pick h2{margin:0 0 4px}',
    '#fhl-pick .hint{margin:0 0 14px;color:#6c7192;font-size:13px}',
    '#fhl-pick .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;margin-bottom:16px}',
    '#fhl-pick .opt{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:6px;align-items:center;padding:8px;border-radius:16px;border:2px solid transparent;text-align:center;font:600 12.5px/1.2 var(--ios-font,Inter);color:#1E2A6E}',
    '#fhl-pick .opt.on{border-color:#1E2A6E;background:rgba(30,42,110,.06)}',
    '#fhl-pick .opt small{font-weight:500;color:#7a80a0;font-size:11px}',
    '#fhl-pick .th{width:100%;height:64px;border-radius:12px;position:relative;overflow:hidden;border:1px solid rgba(30,42,110,.12)}',
    '#fhl-pick .th i{position:absolute;display:block}',
    '#fhl-pick .sg{display:flex;flex-wrap:wrap;gap:4px;padding:3px;border-radius:12px;background:rgba(118,118,128,.12);margin-bottom:14px}',
    '#fhl-pick .sg button{all:unset;cursor:pointer;flex:1;text-align:center;padding:8px 10px;border-radius:9px;font:600 12.5px var(--ios-font,Inter);color:#3c3c55}',
    '#fhl-pick .sg button.on{background:#fff;color:#1E2A6E;box-shadow:0 3px 8px rgba(0,0,0,.12)}',
    '#fhl-pick .lb{font:700 11px var(--ios-font,Inter);letter-spacing:.06em;text-transform:uppercase;color:#7a80a0;margin:0 0 6px}',
    'html.fh-dark #fhl-pick :is(.opt,h2){color:#eef0ff}html.fh-dark #fhl-pick .sg button{color:#cfd6ff}html.fh-dark #fhl-pick .sg button.on{background:#3a4590;color:#fff}',
    '@media (prefers-reduced-motion:reduce){.fhl-otp *,.fhl-otp,.fhl-day:before,.f2-wrap:before{animation:none!important;transition:none!important}}'
  ].join('\n').replace(/(^|[,}\n])html([.:\s])/g, '$1html:not(#fhl0)$2');   // one step stronger than ios-look.js

  var st = document.createElement('style'); st.id = 'fh-look-style'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
  apply();

  /* ------------------------------------------------- side panel extras */
  function sideExtras() {
    var sb = document.querySelector('#app-shell .sidebar'), nav = document.getElementById('nav-links');
    if (!sb || !nav) return;
    if (!document.getElementById('fhl-sb-search')) {
      var s = document.createElement('label'); s.id = 'fhl-sb-search';
      s.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="Search menu" aria-label="Search the menu"><kbd>/</kbd>';
      sb.insertBefore(s, nav);
      var inp = s.querySelector('input');
      inp.addEventListener('input', function () { filterNav(inp.value); });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { inp.value = ''; filterNav(''); inp.blur(); }
        if (e.key === 'Enter') { var a = nav.querySelector('.nav-link:not(.fhl-hide)'); if (a) { a.click(); inp.value = ''; filterNav(''); } }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && !document.activeElement.isContentEditable && document.body.classList.contains('fh-app')) { e.preventDefault(); inp.focus(); }
      });
    }
    if (!document.getElementById('fhl-sb-foot')) {
      var f = document.createElement('div'); f.id = 'fhl-sb-foot';
      f.innerHTML = '<div class="row"><button type="button" class="fhl-day" aria-label="Night mode"></button><span class="lbl">Night mode</span></div>' +
        '<div class="row lk" role="button" tabindex="0" title="Look & feel"><span class="av" style="font-size:15px">🎨</span><span class="lbl">Look &amp; feel</span></div>' +
        '<div class="row me" role="button" tabindex="0" title="My profile"><span class="av"></span><div><span class="lbl nm"></span><small class="rl"></small></div></div>';
      sb.appendChild(f);
      f.querySelector('.lk').onclick = function () { try { if (typeof fhCloseDrawer === 'function') fhCloseDrawer(); } catch (_e) {} openPicker(); };
      f.querySelector('.me').onclick = function () { var b = document.getElementById('ribbon-profile-btn'); if (b) b.click(); };
    }
    syncMe();
  }
  function filterNav(q) {
    var nav = document.getElementById('nav-links'); if (!nav) return;
    q = (q || '').trim().toLowerCase();
    nav.querySelectorAll('.nav-link').forEach(function (a) { a.classList.toggle('fhl-hide', !!q && a.textContent.toLowerCase().indexOf(q) < 0); });
    nav.querySelectorAll('.nav-group-items').forEach(function (g) {
      var hdr = nav.querySelector('[data-group-toggle="' + g.id + '"]');
      var any = !!g.querySelector('.nav-link:not(.fhl-hide)');
      if (q) { g.dataset.fhlWas = g.dataset.fhlWas || (g.classList.contains('collapsed') ? 'c' : 'o'); g.classList.toggle('collapsed', !any); if (hdr) { hdr.classList.toggle('fhl-hide', !any); hdr.classList.toggle('collapsed', !any); } }
      else if (g.dataset.fhlWas) { var c = g.dataset.fhlWas === 'c'; g.classList.toggle('collapsed', c); if (hdr) { hdr.classList.remove('fhl-hide'); hdr.classList.toggle('collapsed', c); } delete g.dataset.fhlWas; }
    });
  }
  function syncDay() { var d = document.querySelector('#fhl-sb-foot .fhl-day'); if (d) d.classList.toggle('on', H.classList.contains('fh-dark')); }
  function syncMe() {
    var f = document.getElementById('fhl-sb-foot'); if (!f) return;
    var nmEl = document.getElementById('ribbon-profile-name'), nm = (nmEl && nmEl.textContent || '').trim();
    var role = '';
    try { var p = (typeof state !== 'undefined' && state) ? state.profile : null; if (p) { nm = p.full_name || nm; role = String(p.role || '').replace('team_lead', 'Area Incharge').replace(/_/g, ' '); } } catch (_e) {}
    var ini = nm.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase() || '👤';
    f.querySelector('.me .av').textContent = ini; f.querySelector('.nm').textContent = nm || 'My profile';
    f.querySelector('.rl').textContent = role ? role.charAt(0).toUpperCase() + role.slice(1) : 'My profile';
  }


  /* ---------------------------------------- side panel: handle, tooltips, fly-outs */
  function isClosedRail() { var b = document.body; return window.innerWidth > 900 && b.classList.contains('fh-rail') && !b.classList.contains('fh-rail-open') && !H.classList.contains('fhl-classic'); }
  function setRail(open) { try { localStorage.setItem('fh_rail', open ? 'open' : 'line'); } catch (_e) {} hideTip(); closeFly(); window.dispatchEvent(new Event('resize')); }
  function railHead() {
    var sb = document.querySelector('#app-shell .sidebar'); if (!sb || document.getElementById('fhl-sb-head')) return;
    var h = document.createElement('div'); h.id = 'fhl-sb-head';
    h.innerHTML = '<button type="button" id="fhl-sb-tog" aria-label="Close the side panel"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>';
    sb.insertBefore(h, sb.firstChild);
    var t = h.querySelector('button');
    t.onclick = function (e) { e.stopPropagation(); setRail(isClosedRail()); };
    t.addEventListener('mouseenter', function () { if (isClosedRail()) showTip(t, 'Expand'); else showTip(t, 'Collapse'); });
    t.addEventListener('mouseleave', hideTip);
  }
  var tip = null, tipT = 0;
  function showTip(el, text, badge) {
    if (!tip) { tip = document.createElement('div'); tip.id = 'fhl-tip'; document.body.appendChild(tip); }
    var r = el.getBoundingClientRect();
    tip.innerHTML = ''; tip.appendChild(document.createTextNode(text)); if (badge) { var b = document.createElement('b'); b.textContent = badge; tip.appendChild(b); }
    tip.style.left = (r.right + 12) + 'px'; tip.style.top = (r.top + r.height / 2 - 14) + 'px';
    clearTimeout(tipT); requestAnimationFrame(function () { tip.classList.add('on'); });
  }
  function hideTip() { if (tip) { tip.classList.remove('on'); } }
  var fly = null;
  function closeFly() { if (fly) { fly.remove(); fly = null; } }
  function openFly(hdr) {
    closeFly(); hideTip();
    var g = document.getElementById(hdr.dataset.groupToggle); if (!g) return;
    var r = hdr.getBoundingClientRect();
    fly = document.createElement('div'); fly.id = 'fhl-fly';
    var title = (hdr.querySelector('.nav-ghead') || hdr).textContent.trim();
    fly.innerHTML = '<h4></h4>'; fly.querySelector('h4').textContent = title;
    g.querySelectorAll('.nav-link').forEach(function (a, i) {
      var c = document.createElement('a'); c.href = a.getAttribute('href'); c.className = a.classList.contains('active') ? 'active' : '';
      c.innerHTML = a.innerHTML; c.style.animationDelay = (i * 0.03) + 's';
      c.onclick = function (e) { e.preventDefault(); closeFly(); a.click(); };
      fly.appendChild(c);
    });
    document.body.appendChild(fly);
    var top = Math.max(70, Math.min(r.top - 8, window.innerHeight - fly.offsetHeight - 12));
    fly.style.left = (r.right + 14) + 'px'; fly.style.top = top + 'px';
  }
  document.addEventListener('mouseover', function (e) {
    if (!isClosedRail()) return;
    var el = e.target.closest && e.target.closest('#nav-links .nav-link, #nav-links .nav-group-header, #fhl-sb-search, #fhl-sb-foot .row');
    if (!el || (fly && el.closest('#fhl-fly'))) return;
    var txt = el.id === 'fhl-sb-search' ? 'Search menu' : ((el.querySelector('.nav-txt,.nav-ghead,.lbl') || el).textContent || '').replace(/\d+\+?$/, '').trim();
    var bd = el.querySelector('.nav-badge');
    showTip(el, txt, bd ? bd.textContent : '');
  }, true);
  document.addEventListener('mouseout', function (e) { if (e.target.closest && e.target.closest('#nav-links, #fhl-sb-search, #fhl-sb-foot')) hideTip(); }, true);
  document.addEventListener('click', function (e) {
    if (fly && !e.target.closest('#fhl-fly')) { var keep = e.target.closest('#nav-links .nav-group-header'); closeFly(); if (keep && isClosedRail()) { e.preventDefault(); e.stopImmediatePropagation(); return; } }
    if (!isClosedRail()) return;
    var hdr = e.target.closest && e.target.closest('#nav-links .nav-group-header');
    if (hdr) { e.preventDefault(); e.stopImmediatePropagation(); openFly(hdr); return; }
    if (e.target.closest && e.target.closest('#fhl-sb-search')) { e.preventDefault(); setRail(true); setTimeout(function () { var i = document.querySelector('#fhl-sb-search input'); if (i) i.focus(); }, 320); }
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeFly(); hideTip(); } });
  window.addEventListener('resize', function () { hideTip(); closeFly(); });

  /* ---------------------------------------- night mode: circle reveal */
  var lastXY = null;
  function themeAnimated(orig, x, y) {
    var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_e) {}
    if (reduce || H.classList.contains('fhl-classic')) { orig(); return; }
    if (x == null) { x = window.innerWidth - 60; y = 30; }
    var R = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    var toDark = !H.classList.contains('fh-dark');
    if (document.startViewTransition) {
      try {
        var vt = document.startViewTransition(function () { orig(); });
        vt.ready.then(function () {
          H.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] },
            { duration: 750, easing: 'cubic-bezier(.65,0,.25,1)', pseudoElement: '::view-transition-new(root)' });
        }).catch(function () {});
        return;
      } catch (_e) {}
    }
    // older phones: colour ripple + smooth colour change
    var w = document.createElement('div'); w.id = 'fhl-wipe'; w.style.left = x + 'px'; w.style.top = y + 'px';
    w.style.background = toDark ? '#0b0f2a' : '#eef1f8'; document.body.appendChild(w);
    var sc = (R / 10) * 1.05;
    requestAnimationFrame(function () { requestAnimationFrame(function () { w.style.transform = 'scale(' + sc + ')'; }); });
    setTimeout(function () { H.classList.add('fhl-theming'); orig(); w.style.opacity = '0'; }, 420);
    setTimeout(function () { H.classList.remove('fhl-theming'); w.remove(); }, 1300);
  }
  function wrapTheme() {
    if (typeof window.fhToggleTheme !== 'function' || window.fhToggleTheme._fhl) return;
    var orig = window.fhToggleTheme;
    var wrapped = function () { var p = lastXY; lastXY = null; themeAnimated(orig, p && p[0], p && p[1]); setTimeout(syncDay, 50); setTimeout(syncDay, 900); };
    wrapped._fhl = true; window.fhToggleTheme = wrapped;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#ribbon-theme, #fhl-sb-foot .fhl-day');
    if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var r = t.getBoundingClientRect(); lastXY = [r.left + r.width / 2, r.top + r.height / 2];
    if (t.classList.contains('fhl-day')) t.classList.toggle('on', !H.classList.contains('fh-dark'));   // switch moves at once
    wrapTheme(); if (window.fhToggleTheme) window.fhToggleTheme();
  }, true);

  /* ---------------------------------------------------------- code boxes */
  function enhanceOtp(inp) {
    if (inp.dataset.fhlOtp || inp.closest('#auth-screen')) return;
    inp.dataset.fhlOtp = '1';
    var n = +inp.getAttribute('maxlength') || 6; if (n < 4 || n > 8) n = 6;
    var w = document.createElement('div'); w.className = 'fhl-otp';
    for (var i = 0; i < n; i++) { var b = document.createElement('span'); b.className = 'bx'; w.appendChild(b); }
    inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    inp.setAttribute('aria-label', inp.getAttribute('aria-label') || n + '-digit code');
    var last = '', form = inp.form;
    function paint() {
      var v = (inp.value || '').replace(/\D/g, '').slice(0, n), bx = w.children, focus = document.activeElement === inp;
      for (var k = 0; k < n; k++) {
        bx[k].textContent = v[k] || '';
        bx[k].classList.toggle('cur', focus && k === Math.min(v.length, n - 1) && !w.classList.contains('busy'));
        if (v.length > last.length && k === v.length - 1) { bx[k].classList.remove('fill'); void bx[k].offsetWidth; bx[k].classList.add('fill'); }
      }
      if (w.classList.contains('busy') && !v.length && last.length) { w.classList.remove('busy'); w.classList.add('bad'); setTimeout(function () { w.classList.remove('bad'); }, 900); }
      last = v;
    }
    ['input', 'focus', 'blur', 'keyup'].forEach(function (ev) { inp.addEventListener(ev, function () { setTimeout(paint, 0); }); });
    var vt = setInterval(function () { if (!document.contains(w)) { clearInterval(vt); if (w.classList.contains('busy')) success(); return; } if (inp.value !== last) paint(); if (w.classList.contains('busy')) { var btn = form && form.querySelector('[type=submit]'); if (btn && !btn.disabled && Date.now() - w._t > 1500) w.classList.remove('busy'); } }, 120);
    if (form) form.addEventListener('submit', function () { if ((inp.value || '').replace(/\D/g, '').length === n) { w.classList.add('busy'); w._t = Date.now(); paint(); } }, true);
    paint();
  }
  function success() {
    if (document.getElementById('fhl-ok')) return;
    var o = document.createElement('div'); o.id = 'fhl-ok';
    o.innerHTML = '<div><div class="c"><svg viewBox="0 0 64 64"><path d="M16 33l11 11 22-24"/></svg></div><p>Verified successfully</p></div>';
    document.body.appendChild(o); setTimeout(function () { o.style.transition = 'opacity .35s'; o.style.opacity = '0'; }, 1300); setTimeout(function () { o.remove(); }, 1700);
  }
  window.fhLookSuccess = success;

  /* --------------------------------------------------------- the picker */
  var THUMB = {
    glass: '<div class="th" style="background:radial-gradient(60px 50px at 10% 0,#a9b5ff,transparent),radial-gradient(60px 60px at 100% 80%,#8fe0d2,transparent),#eef1f8"><i style="left:6px;top:6px;bottom:6px;width:26px;border-radius:9px;background:rgba(255,255,255,.65);box-shadow:inset 0 0 0 1px #fff"></i><i style="left:38px;right:6px;top:8px;height:22px;border-radius:8px;background:rgba(255,255,255,.7)"></i><i style="left:38px;width:34px;bottom:8px;height:16px;border-radius:999px;background:#1E2A6E;box-shadow:inset 0 1px 0 rgba(255,255,255,.5)"></i></div>',
    gloss: '<div class="th" style="background:#e8ebf2"><i style="left:0;top:0;bottom:0;width:30px;background:linear-gradient(#2a3888,#141c4c);outline:1px dashed rgba(255,255,255,.35);outline-offset:-4px"></i><i style="left:38px;right:6px;top:8px;height:22px;border-radius:8px;background:#fff;border:1px solid #c7cdda"></i><i style="left:38px;width:40px;bottom:8px;height:16px;border-radius:8px;background:linear-gradient(#4b6fd6 0,#3456c0 50%,#2847ad 51%);border:1px solid #13205e"></i></div>',
    soft: '<div class="th" style="background:#e6e9f1"><i style="left:8px;right:8px;top:9px;height:22px;border-radius:12px;background:#e6e9f1;box-shadow:4px 4px 8px #c8ccd9,-4px -4px 8px #fff"></i><i style="left:8px;width:40px;bottom:9px;height:16px;border-radius:10px;background:#1E2A6E;box-shadow:3px 3px 6px #b6bccf,-3px -3px 6px #fff"></i><i style="left:58px;width:30px;bottom:9px;height:16px;border-radius:10px;box-shadow:inset 2px 2px 4px #c5cad8,inset -2px -2px 4px #fff"></i></div>',
    keys: '<div class="th" style="background:#eceef4"><i style="left:8px;right:8px;top:8px;height:22px;border-radius:9px;background:#fff;box-shadow:0 3px 0 #d3d8e6"></i><i style="left:8px;width:40px;bottom:11px;height:15px;border-radius:7px;background:#1E2A6E;box-shadow:0 4px 0 #0a0f38"></i><i style="left:56px;width:30px;bottom:11px;height:15px;border-radius:7px;background:#c1502e;box-shadow:0 4px 0 #6d2614"></i></div>',
    classic: '<div class="th" style="background:#f5f7fa"><i style="left:0;top:0;bottom:0;width:30px;background:#1B2560"></i><i style="left:38px;right:6px;top:8px;height:22px;border-radius:8px;background:#fff;border:1px solid #e3e8f2"></i><i style="left:38px;width:40px;bottom:8px;height:16px;border-radius:7px;background:#1E2A6E"></i></div>'
  };
  var NAMES = { glass: ['Glass', 'frosted, airy'], gloss: ['Glossy', 'classic skeuo'], soft: ['Soft', 'pillow surfaces'], keys: ['Tactile', '3D key buttons'], classic: ['Classic', 'as before'] };
  function openPicker() {
    var old = document.getElementById('fhl-pick'); if (old) old.remove();
    var o = get();
    var ov = document.createElement('div'); ov.className = 'modal-overlay'; ov.id = 'fhl-pick';
    ov.innerHTML = '<div class="modal" role="dialog" aria-label="Look and feel"><h2>Look &amp; feel</h2><p class="hint">Only changes how the portal looks on this device. Your data is not touched.</p>' +
      '<div class="lb">Style</div><div class="g">' + LOOKS.map(function (l) { return '<button type="button" class="opt' + (o.look === l ? ' on' : '') + '" data-look="' + l + '">' + THUMB[l] + NAMES[l][0] + '<small>' + NAMES[l][1] + '</small></button>'; }).join('') + '</div>' +
      '<div class="lb">Buttons</div><div class="sg" data-k="btn">' + [['auto', 'Match style'], ['gloss', 'Glossy'], ['soft', 'Soft'], ['keys', 'Key-cap'], ['glass', 'Glass']].map(function (x) { return '<button type="button" data-v="' + x[0] + '" class="' + (o.btn === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="lb">Switches</div><div class="sg" data-k="sw">' + [['ios', 'iOS switch'], ['rocker', '3D rocker'], ['off', 'Tick boxes']].map(function (x) { return '<button type="button" data-v="' + x[0] + '" class="' + (o.sw === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><label style="display:flex;align-items:center;gap:6px;margin-right:auto;font-size:13px"><input type="checkbox" checked> Example switch</label><button type="button" class="btn outline" data-x>Close</button><button type="button" class="btn" data-x>Done</button></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-x]')) { ov.remove(); return; }
      var lk = e.target.closest('[data-look]');
      if (lk) { o.look = lk.dataset.look; save(o); apply(); ov.querySelectorAll('[data-look]').forEach(function (b) { b.classList.toggle('on', b === lk); }); return; }
      var sv = e.target.closest('.sg button');
      if (sv) { o[sv.parentNode.dataset.k] = sv.dataset.v; save(o); apply(); sv.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === sv); }); }
    });
  }
  window.fhLookPicker = openPicker;
  window.fhLookSet = function (o) { var c = get(); for (var k in o) c[k] = o[k]; save(c); apply(); };
  function addPickerButton() {
    if (document.getElementById('fhl-open')) return;
    var act = document.querySelector('#app-shell .top-ribbon-actions'), pb = document.getElementById('ribbon-profile-btn');
    if (!act || !pb) return;
    var b = document.createElement('button'); b.id = 'fhl-open'; b.type = 'button'; b.className = pb.className; b.title = 'Look & feel'; b.setAttribute('aria-label', 'Look and feel'); b.textContent = '🎨';
    b.onclick = openPicker; act.insertBefore(b, pb);
  }

  /* ------------------------------------------------------------ watcher */
  var tm = 0;
  function tick() {
    tm = 0;
    if (!document.body || !document.body.classList.contains('fh-app')) return;
    addPickerButton();
    sideExtras(); railHead(); wrapTheme();
    syncDay();
    document.querySelectorAll('input[autocomplete="one-time-code"]').forEach(enhanceOtp);
  }
  function soon() { if (!tm) tm = setTimeout(tick, 60); }
  function start() {
    tick();
    try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } catch (_e) {}
    try { new MutationObserver(function () { syncDay(); }).observe(H, { attributes: true, attributeFilter: ['class'] }); } catch (_e) {}
    setInterval(function () { syncMe(); }, 4000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
