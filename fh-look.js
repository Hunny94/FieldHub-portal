// v174 (Pack 5 step 2d): text, menu and status colours folded onto the FieldHub colour set. Each look's own surfaces, shadows and gradients kept on purpose.
/* =====================================================================
   fh-look.js  (v163)  —  "Look & feel" studio for the whole portal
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
   5) Code pages: EVERY code page (2-step for Fuel pages, Super Admin
      sign-in code, 2-step setup, forgot password) uses one design:
      dark navy + gold glass card, 6 glowing boxes, boxes fly into a
      turning ring while checking, shake if wrong, "Verified
      Successfully" card when right. Same in light and night mode.
   6) Night mode: tiny sky switch (clouds + sun by day, stars + moon by
      night, glossy knob). The knob slides first, then the whole page
      fades softly into the other theme (1 s), one change at a time.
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
    '.fhl-day{position:relative;flex:0 0 46px;width:46px;height:24px;border-radius:12px;overflow:hidden;cursor:pointer;isolation:isolate;' +
      'background:linear-gradient(180deg,#8fd2ff 0%,#4fa3ee 55%,#3a86da 100%);box-shadow:inset 0 2px 4px rgba(0,0,0,.28),inset 0 -1px 0 rgba(255,255,255,.35),0 1px 0 rgba(255,255,255,.35),0 2px 6px rgba(20,40,120,.28);transition:box-shadow .6s ease}',
    '.fhl-day i{position:absolute;display:block;pointer-events:none}',
    '.fhl-day .sn{inset:0;z-index:0;opacity:0;transition:opacity .7s cubic-bezier(.45,.05,.25,1);background:radial-gradient(1px 1px at 9px 6px,#fff 98%,transparent),radial-gradient(1px 1px at 17px 14px,#fff 98%,transparent),radial-gradient(1.3px 1.3px at 26px 5px,#fff 98%,transparent),radial-gradient(1px 1px at 33px 11px,#fff 98%,transparent),radial-gradient(1px 1px at 6px 15px,#fff 98%,transparent),radial-gradient(1px 1px at 22px 9px,#cfd8ff 98%,transparent),linear-gradient(180deg,#232a72 0%,#141a4e 60%,#0b1036 100%)}',
    '.fhl-day.on .sn{opacity:1;animation:fhlStars 3s ease-in-out infinite}',
    '@keyframes fhlStars{0%,100%{filter:brightness(1)}50%{filter:brightness(1.35)}}',
    '.fhl-day .cl{left:-3px;right:-3px;bottom:-5px;height:13px;z-index:1;transition:transform .8s cubic-bezier(.45,.05,.25,1),opacity .7s ease,filter .7s ease;' +
      'background:radial-gradient(circle at 8% 90%,#fff 6px,transparent 6.5px),radial-gradient(circle at 27% 80%,#fff 6.5px,transparent 7px),radial-gradient(circle at 48% 95%,#fff 7px,transparent 7.5px),radial-gradient(circle at 70% 85%,#fff 6px,transparent 6.5px),radial-gradient(circle at 90% 95%,#fff 6.5px,transparent 7px);opacity:.97}',
    '.fhl-day .cl2{left:-2px;right:-2px;bottom:-3px;height:12px;z-index:1;opacity:.55;transform:translateX(3px);background:radial-gradient(circle at 18% 70%,#fff 5px,transparent 5.5px),radial-gradient(circle at 40% 60%,#fff 5px,transparent 5.5px),radial-gradient(circle at 62% 70%,#fff 5px,transparent 5.5px),radial-gradient(circle at 84% 60%,#fff 5px,transparent 5.5px);transition:transform .8s cubic-bezier(.45,.05,.25,1),opacity .7s ease}',
    '.fhl-day.on .cl{opacity:.5;filter:brightness(.75) hue-rotate(200deg);transform:translateY(2px)}.fhl-day.on .cl2{opacity:.25;transform:translate(-3px,2px)}',
    '.fhl-day .ic{top:7px;left:30px;width:10px;height:10px;border-radius:50%;z-index:1;background:radial-gradient(circle at 40% 38%,#fff9c8,#ffd23f 58%,#f4a300);box-shadow:0 0 8px 2px rgba(255,214,80,.75);transition:left .7s cubic-bezier(.5,1.25,.4,1),background .5s ease,box-shadow .6s ease}',
    '.fhl-day.on .ic{left:7px;background:transparent;box-shadow:inset -3px -2px 0 0 #f4f6ff,0 0 6px 1px rgba(210,220,255,.35)}',
    '.fhl-day:before{content:"";position:absolute;z-index:2;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 34% 28%,#fff 0%,#f3f5fb 45%,#d3d9e8 100%);box-shadow:0 2px 4px rgba(0,0,0,.35),inset 0 -1px 2px rgba(0,0,0,.12),inset 0 1px 0 #fff;transition:transform .7s cubic-bezier(.5,1.35,.4,1)}',
    '.fhl-day.on:before{transform:translateX(22px)}',
    '.fhl-day.on{box-shadow:inset 0 2px 4px rgba(0,0,0,.45),inset 0 -1px 0 rgba(255,255,255,.12),0 1px 0 rgba(255,255,255,.2),0 2px 8px rgba(10,14,50,.45)}',
    '#fhl-sb-foot .dn:hover .fhl-day:before{box-shadow:0 2px 5px rgba(0,0,0,.4),0 0 0 3px rgba(255,255,255,.25),inset 0 -1px 2px rgba(0,0,0,.12)}',
    '#fhl-sb-foot .dn{cursor:pointer;user-select:none}#fhl-sb-foot .dn:hover{background:rgba(255,255,255,.08)}html.fhl-glass:not(.fh-dark) #fhl-sb-foot .dn:hover,html.fhl-soft:not(.fh-dark) #fhl-sb-foot .dn:hover{background:rgba(30,42,110,.06)}',
    '#fhl-sb-foot .dico{flex:0 0 32px;height:32px;display:grid;place-items:center}#fhl-sb-foot .dico svg{width:18px;height:18px;transition:transform .6s cubic-bezier(.4,1.4,.5,1)}html.fh-dark #fhl-sb-foot .dico svg{transform:rotate(-30deg)}',
    '#fhl-sb-foot .dico .sun{display:inline}#fhl-sb-foot .dico .moon{display:none}html.fh-dark #fhl-sb-foot .dico .sun{display:none}html.fh-dark #fhl-sb-foot .dico .moon{display:inline}',

    /* rail (thin side panel on computers): hide extras' text while closed */
    '@media (min-width:901px){body.fh-rail:not(.fh-rail-open) .sidebar:not(:hover) :is(#fhl-sb-search input,#fhl-sb-search kbd,#fhl-sb-foot .lbl,#fhl-sb-foot .me div){opacity:0}' +
      
      'body.fh-rail :is(#fhl-sb-search,#fhl-sb-foot .row){white-space:nowrap;overflow:hidden}}',

    /* ===== 2b. GLASS look ===== */
    L('glass', '#app-shell .app-body') + '{background:radial-gradient(900px 640px at 6% -4%,rgba(98,120,255,.42),transparent 68%),radial-gradient(760px 620px at 104% 36%,rgba(27,170,150,.34),transparent 68%),radial-gradient(760px 600px at 40% 112%,rgba(196,110,255,.30),transparent 68%),#e9edf8!important}',
    L('glass', '#app-shell .main-area') + '{background:transparent!important}',
    L('glass', '#app-shell .sidebar') + '{background:rgba(255,255,255,.55)!important;-webkit-backdrop-filter:saturate(180%) blur(26px);backdrop-filter:saturate(180%) blur(26px);color:#1E2A6E!important;' +
      'border:10px solid transparent!important;background-clip:padding-box!important;border-radius:28px!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.9),0 18px 40px -12px rgba(30,42,110,.28)!important}',
    L('glass', '#app-shell .sidebar #nav-links :is(.nav-link,.nav-group-header)') + '{color:#1E2A6E!important}',
    L('glass', '#app-shell .sidebar #nav-links .nav-group-header') + '{color:#151C3F!important}',
    L('glass', '#app-shell .sidebar #nav-links .nav-link:hover') + '{background:rgba(30,42,110,.07)!important;color:#1E2A6E!important}',
    L('glass', '#app-shell .sidebar #nav-links .nav-link.active') + '{background:linear-gradient(180deg,#fff,#eef1fb)!important;color:#1E2A6E!important;font-weight:700;box-shadow:0 1px 2px rgba(30,42,110,.12),0 4px 12px -4px rgba(30,42,110,.25),inset 0 1px 0 #fff!important}',
    L('glass', '#app-shell .sidebar .nav-ico') + '{color:#1E2A6E!important}',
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
    D('.fhl-glass body.fh-app #app-shell .sidebar') + '{background:rgba(24,30,78,.55)!important;color:#E8ECFF!important;box-shadow:inset 0 0 0 1px rgba(160,175,255,.16),0 18px 40px -12px rgba(0,0,0,.6)!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar #nav-links :is(.nav-link,.nav-group-header)') + '{color:#E8ECFF!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar #nav-links .nav-group-header') + '{color:#AAB3D6!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar #nav-links .nav-link:hover') + '{background:rgba(255,255,255,.07)!important;color:#fff!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar #nav-links .nav-link.active') + '{background:linear-gradient(180deg,rgba(130,145,255,.35),rgba(90,105,220,.25))!important;color:#fff!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 4px 14px -4px rgba(0,0,0,.5)!important}',
    D('.fhl-glass body.fh-app #app-shell .sidebar .nav-ico') + '{color:#8DA0FF!important}',
    D('.fhl-glass body.fh-app #app-shell :is(#fhl-sb-search,.sidebar #fh-rail-pin,.sidebar .fh-drawer-user)') + '{background:rgba(255,255,255,.08)!important;border-color:rgba(255,255,255,.1)!important;color:#E8ECFF!important}',
    D('.fhl-glass body.fh-app #app-shell #fhl-sb-foot') + '{border-top-color:rgba(255,255,255,.1)!important;color:#E8ECFF}',
    D('.fhl-glass body.fh-app #app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:rgba(26,32,80,.55)!important;border-color:rgba(160,175,255,.14)!important;box-shadow:0 12px 30px -10px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.06)!important}',
    D('.fhl-glass body.fh-app #app-shell .topbar') + '{background:rgba(12,16,46,.45)!important}',
    D('.fhl-glass body.fh-app .modal-overlay .modal') + '{background:rgba(22,28,72,.85)!important}',

    /* ===== 2c. GLOSSY look (classic skeuomorphism) ===== */
    L('gloss', '#app-shell .main-area') + '{background-color:#e8ebf2!important;background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.35) 0 1px,transparent 1px 4px),repeating-linear-gradient(-45deg,rgba(30,42,110,.025) 0 1px,transparent 1px 4px)!important}',
    L('gloss', '#app-shell .sidebar') + '{background:linear-gradient(90deg,rgba(0,0,0,.18),transparent 12px),repeating-linear-gradient(135deg,rgba(255,255,255,.025) 0 2px,transparent 2px 5px),linear-gradient(180deg,#2a3888,#1a245e 60%,#141c4c)!important;' +
      'box-shadow:inset -1px 0 0 rgba(255,255,255,.08),inset 0 0 0 6px transparent,4px 0 12px rgba(0,0,0,.25)!important;outline:1px dashed rgba(255,255,255,.22);outline-offset:-7px}',
    L('gloss', '#app-shell .sidebar #nav-links .nav-link') + '{text-shadow:0 -1px 0 rgba(0,0,0,.45)}',
    L('gloss', '#app-shell .sidebar #nav-links .nav-link.active') + '{background:linear-gradient(180deg,#4b6fd6 0%,#3456c0 50%,#2847ad 51%,#2a4cb5 100%)!important;color:#fff!important;border:1px solid rgba(0,0,0,.35)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 1px 0 rgba(255,255,255,.12)!important}',
    L('gloss', '#app-shell .sidebar #nav-links .nav-group-header') + '{color:#AAB3D6!important;text-shadow:0 -1px 0 rgba(0,0,0,.5)}',
    L('gloss', '#app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:linear-gradient(180deg,#ffffff,#f7f8fb)!important;border:1px solid #c7cdda!important;border-radius:12px!important;box-shadow:inset 0 1px 0 #fff,0 1px 0 rgba(255,255,255,.9),0 2px 6px rgba(30,42,110,.10)!important}',
    L('gloss', '#app-shell :is(.card h2,.card h3,.ft-card h4,#view-title)') + '{text-shadow:0 1px 0 #fff}',
    L('gloss', '#app-shell .topbar') + '{background:linear-gradient(180deg,rgba(255,255,255,.92),rgba(232,235,242,.92))!important;box-shadow:inset 0 -1px 0 #c4cad8,0 1px 0 #fff}',
    L('gloss', '#app-shell .top-ribbon') + '{background:linear-gradient(180deg,#34449c 0%,#24318a 50%,#1c2775 51%,#1E2A6E 100%)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 1px 3px rgba(0,0,0,.35)!important}',
    D('.fhl-gloss body.fh-app #app-shell .main-area') + '{background-color:#0D1230!important;background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.025) 0 1px,transparent 1px 4px)!important}',
    D('.fhl-gloss body.fh-app #app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:linear-gradient(180deg,#1f2760,#171e4a)!important;border-color:#0a0e2c!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 2px 8px rgba(0,0,0,.5)!important}',
    D('.fhl-gloss body.fh-app #app-shell :is(.card h2,.card h3,.ft-card h4,#view-title)') + '{text-shadow:0 -1px 0 rgba(0,0,0,.6)}',
    D('.fhl-gloss body.fh-app #app-shell .topbar') + '{background:linear-gradient(180deg,rgba(30,38,90,.92),rgba(18,24,64,.92))!important;box-shadow:inset 0 -1px 0 #070a24,0 1px 0 rgba(255,255,255,.05)}',

    /* ===== 2d. SOFT look (neumorphic) ===== */
    L('soft', '#app-shell :is(.main-area,.topbar)') + '{background:#e6e9f1!important;-webkit-backdrop-filter:none;backdrop-filter:none}',
    L('soft', '#app-shell .topbar') + '{border-bottom:0!important}',
    L('soft', '#app-shell .sidebar') + '{background:#e6e9f1!important;color:#1E2A6E!important;box-shadow:inset -10px 0 18px -14px rgba(163,170,196,.9)!important}',
    L('soft', '#app-shell .sidebar #nav-links :is(.nav-link,.nav-group-header)') + '{color:#151C3F!important}',
    L('soft', '#app-shell .sidebar #nav-links .nav-group-header') + '{color:#5C6480!important}',
    L('soft', '#app-shell .sidebar .nav-ico') + '{color:#1E2A6E!important}',
    L('soft', '#app-shell .sidebar #nav-links .nav-link:hover') + '{background:transparent!important;box-shadow:4px 4px 8px #c9cedb,-4px -4px 8px #fff!important}',
    L('soft', '#app-shell .sidebar #nav-links .nav-link.active') + '{background:#e6e9f1!important;color:#1E2A6E!important;font-weight:700;box-shadow:inset 4px 4px 8px #c5cad8,inset -4px -4px 8px #fff!important}',
    L('soft', '#app-shell :is(#fhl-sb-search,.sidebar #fh-rail-pin,.sidebar .fh-drawer-user)') + '{background:#e6e9f1!important;border:0!important;color:#1E2A6E!important;box-shadow:inset 3px 3px 6px #c5cad8,inset -3px -3px 6px #fff!important}',
    L('soft', '#app-shell #fhl-sb-foot') + '{border-top:0!important;color:#1E2A6E}',
    L('soft', '#app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:#e6e9f1!important;border:0!important;border-radius:22px!important;box-shadow:9px 9px 20px #c8ccd9,-9px -9px 20px #ffffff!important}',
    L('soft', IN + ':is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]),select,textarea)') + '{background-color:#e6e9f1!important;border:0!important;box-shadow:inset 3px 3px 7px #c5cad8,inset -3px -3px 7px #fff!important}',
    L('soft', '#app-shell table') + '{background:transparent!important}',
    D('.fhl-soft body.fh-app #app-shell :is(.main-area,.topbar,.sidebar)') + '{background:#171E46!important}',
    D('.fhl-soft body.fh-app #app-shell .sidebar #nav-links :is(.nav-link,.nav-group-header)') + '{color:#E8ECFF!important}',
    D('.fhl-soft body.fh-app #app-shell .sidebar .nav-ico') + '{color:#8DA0FF!important}',
    D('.fhl-soft body.fh-app #app-shell .sidebar') + '{box-shadow:inset -10px 0 18px -14px #0b0e26!important;color:#E8ECFF!important}',
    D('.fhl-soft body.fh-app #app-shell .sidebar #nav-links .nav-link:hover') + '{box-shadow:4px 4px 8px #0d1130,-4px -4px 8px #222a58!important}',
    D('.fhl-soft body.fh-app #app-shell .sidebar #nav-links .nav-link.active') + '{background:#171E46!important;color:#fff!important;box-shadow:inset 4px 4px 8px #0c1030,inset -4px -4px 8px #232b5c!important}',
    D('.fhl-soft body.fh-app #app-shell ' + SURF) + ':not([style*="background"]):not(.fh-hero):not(.hero){background:#171E46!important;box-shadow:9px 9px 20px #0b0e28,-9px -9px 20px #232b5c!important}',
    D('.fhl-soft body.fh-app ' + IN + ':is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]),select,textarea)') + '{background-color:#171E46!important;color:#E8ECFF;box-shadow:inset 3px 3px 7px #0b0e28,inset -3px -3px 7px #232b5c!important}',
    D('.fhl-soft body.fh-app #app-shell :is(#fhl-sb-search,.sidebar #fh-rail-pin,.sidebar .fh-drawer-user)') + '{background:#171E46!important;color:#E8ECFF!important;box-shadow:inset 3px 3px 6px #0b0e28,inset -3px -3px 6px #232b5c!important}',
    D('.fhl-soft body.fh-app #app-shell #fhl-sb-foot') + '{color:#E8ECFF}',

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
    /* v250: the shine (:after) always stays inside its own button — even a button whose page CSS removed position:relative
       (Add Visit's "Download report" buttons showed a big blurry white shape over the page) */
    B('gloss', BTN) + '{contain:paint}', B('soft', BTN) + '{contain:paint}', B('keys', BTN) + '{contain:paint}', B('glass', BTN) + '{contain:paint}',
    B('glass', BTN + ':active') + '{transform:scale(.96)!important}',
    /* white / outline buttons in each style */
    B('soft', ':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{background-image:none!important;background-color:#eceff6!important;color:#1E2A6E!important;box-shadow:5px 5px 12px #c5cad8,-5px -5px 12px #fff!important}',
    B('soft', ':is(.btn.outline,.btn-secondary):not([style*="background"]):active') + '{box-shadow:inset 4px 4px 9px #c5cad8,inset -4px -4px 9px #fff!important}',
    D('.fhb-soft body.fh-app ' + IN + ':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{background-color:#1d2350!important;color:#E8ECFF!important;box-shadow:5px 5px 12px #0b0e28,-4px -4px 10px #2a336a!important}',
    B('keys', ':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{box-shadow:0 4px 0 #b9c0d4,0 7px 12px -4px rgba(30,42,110,.25),inset 0 1px 0 #fff!important}',
    B('keys', ':is(.btn.outline,.btn-secondary):not([style*="background"]):active') + '{box-shadow:0 0 0 #b9c0d4,inset 0 2px 3px rgba(30,42,110,.2)!important}',
    B('glass', ':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{background-image:none!important;background-color:rgba(255,255,255,.55)!important;color:#1E2A6E!important}',
    D('.fhb-glass body.fh-app ' + IN + ':is(.btn.outline,.btn-secondary):not([style*="background"])') + '{background-color:rgba(255,255,255,.08)!important;color:#E8ECFF!important;border-color:rgba(255,255,255,.2)!important}',

    /* ===== 4. SWITCHES (tick boxes become switches; tables & lists keep tick boxes) ===== */
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick])' + ',html.fhs-rocker body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick])' +
      '{-webkit-appearance:none;appearance:none;position:relative;flex:0 0 auto;margin:0 6px 0 0;vertical-align:middle;cursor:pointer;outline:none}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick])' +
      '{width:44px;height:26px;border-radius:13px;background:#d7dae3;box-shadow:inset 0 1px 3px rgba(0,0,0,.18);transition:background .3s ease}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):before' +
      '{content:"";position:absolute;top:2px;left:2px;width:22px;height:22px;border-radius:11px;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.25),0 0 0 .5px rgba(0,0,0,.06);transition:left .35s cubic-bezier(.5,1.7,.45,.9),width .2s ease}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):active:before{width:28px}',
    'html.fhs-ios body.fh-app ' + IN + 'input[type=checkbox]:not(table input):not(.ft-dd-p input):not([data-tick]):checked{background:#1E7A4C}',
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

    /* ===== 5. CODE PAGES (all of them look the same: 2-step, Super Admin sign-in, forgot password) ===== */
    '.fhl-otp{position:relative;display:flex;justify-content:center;gap:10px;margin:14px auto 8px;width:max-content;max-width:100%;transition:margin .45s cubic-bezier(.5,1.3,.4,1)}',
    '.fhl-otp .bx{position:relative;width:46px;height:56px;border-radius:14px;display:grid;place-items:center;font:700 24px/1 var(--ios-disp,"Space Grotesk",Inter,sans-serif);color:#fff;' +
      'background:linear-gradient(180deg,rgba(255,255,255,.15),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.24);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 10px 20px -10px rgba(0,0,0,.7);' +
      'transition:transform .6s cubic-bezier(.5,1.45,.4,1),border-color .25s,box-shadow .25s,color .25s}',
    '.fhl-otp .bx.cur{border-color:#E0B23B;box-shadow:0 0 0 3px rgba(240,180,58,.22),0 0 22px rgba(240,180,58,.45),inset 0 1px 0 rgba(255,255,255,.25)}',
    '.fhl-otp .bx.cur:after{content:"";width:2px;height:24px;background:#F0C24B;border-radius:2px;animation:fhlBlink 1s steps(1) infinite}',
    '.fhl-otp .bx.fill{animation:fhlPop .28s cubic-bezier(.4,1.6,.5,1)}',
    '.fhl-otp>input{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;opacity:0!important;font-size:16px!important;cursor:text;border:0!important;padding:0!important;margin:0!important;min-height:0!important;box-shadow:none!important;letter-spacing:0!important}',
    /* checking: the boxes fly into a turning ring */
    '.fhl-otp.busy{margin-top:58px;margin-bottom:58px;animation:fhlRingSpin 2.4s linear infinite}',
    '.fhl-otp.busy .bx{transform:translate(var(--tx,0),var(--ty,0)) rotate(45deg) scale(.82);border-color:#E0B23B;box-shadow:0 0 16px rgba(240,180,58,.45)}',
    '.fhl-otp.bad{animation:fhlShake .5s ease}.fhl-otp.bad .bx{border-color:#FF9B8F;color:#FF9B8F;box-shadow:0 0 0 3px rgba(255,107,94,.2)}',
    '.fhl-otp.good .bx{border-color:#5FE39B;color:#5FE39B;box-shadow:0 0 14px rgba(56,211,159,.5)}',
    '@keyframes fhlBlink{50%{opacity:0}}',
    '@keyframes fhlPop{0%{transform:scale(.8)}60%{transform:scale(1.1)}100%{transform:scale(1)}}',
    '@keyframes fhlRingSpin{to{transform:rotate(360deg)}}',
    '@keyframes fhlShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-10px)}40%{transform:translateX(9px)}60%{transform:translateX(-6px)}80%{transform:translateX(3px)}}',
    '@keyframes fhlSpin{to{transform:rotate(360deg)}}',
    '@keyframes fhlGlow{0%,100%{box-shadow:0 0 18px rgba(240,180,58,.28),inset 0 1px 0 rgba(255,255,255,.3)}50%{box-shadow:0 0 34px rgba(240,180,58,.55),inset 0 1px 0 rgba(255,255,255,.3)}}',
    /* the card — same dark navy + gold glass on every code page, in light and night mode */
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard{position:relative;overflow:hidden;color:#E8ECFF!important;' +
      'background:repeating-linear-gradient(118deg,transparent 0 54px,rgba(255,200,90,.055) 54px 56px,transparent 56px 150px),radial-gradient(520px 280px at 0% 0%,rgba(224,165,38,.30),transparent 60%),radial-gradient(480px 320px at 100% 100%,rgba(70,95,255,.38),transparent 62%),linear-gradient(160deg,#1d2768,#0a0f35)!important;' +
      'border:1px solid rgba(255,255,255,.14)!important;border-radius:26px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 0 0 1px rgba(224,165,38,.16),0 34px 80px -24px rgba(8,12,40,.75)!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard.f2-wrap:before{content:"";position:absolute;inset:-40% -10% auto;height:70%;background:linear-gradient(115deg,transparent 35%,rgba(255,214,120,.16) 45%,transparent 55%);pointer-events:none;animation:fhlSheen 7s ease-in-out infinite}',
    '@keyframes fhlSheen{0%,100%{transform:translateX(-30%) rotate(-8deg)}50%{transform:translateX(30%) rotate(-8deg)}}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(h2,h3,b,strong,li){color:#fff!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(h2,h3){text-align:center;font-size:22px;letter-spacing:-.01em}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(p,.hint,label,.field-hint,small,ol){color:rgba(225,231,255,.78)!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard a{color:#F0C24B!important;font-weight:600}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(input,select,textarea):not(.fhl-otp input){background-color:rgba(255,255,255,.08)!important;border:1px solid rgba(255,255,255,.2)!important;color:#fff!important;border-radius:12px!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.35)!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(input,select,textarea):not(.fhl-otp input):focus{border-color:#E0B23B!important;box-shadow:0 0 0 3px rgba(240,180,58,.22)!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard select option{color:#111}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(.f2-btn,.btn-primary,button[type=submit]){position:relative;background:linear-gradient(180deg,#ffd77a 0%,#f0b43a 48%,#e0a526 52%,#c88c12 100%)!important;color:#1d1300!important;text-shadow:0 1px 0 rgba(255,255,255,.45)!important;' +
      'border:1px solid rgba(120,80,0,.55)!important;border-radius:14px!important;font-weight:800!important;min-height:46px;min-width:200px;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 0 rgba(0,0,0,.12),0 10px 24px -8px rgba(224,165,38,.7)!important;transition:transform .12s,filter .2s,box-shadow .2s!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(.f2-btn,.btn-primary,button[type=submit]):hover{filter:brightness(1.06)}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(.f2-btn,.btn-primary,button[type=submit]):active{transform:translateY(1px)!important;box-shadow:inset 0 3px 6px rgba(0,0,0,.3)!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(.f2-btn,.btn-primary,button[type=submit]):disabled{filter:saturate(.85);opacity:1}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(.f2-btn,.btn-primary,button[type=submit]):disabled:before{content:"";display:inline-block;width:14px;height:14px;margin-right:9px;vertical-align:-2px;border:2px solid rgba(29,19,0,.3);border-top-color:#1d1300;border-radius:50%;animation:fhlSpin .8s linear infinite}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(.btn.outline,.btn-secondary,.password-field button){background:rgba(255,255,255,.08)!important;color:#fff!important;border:1px solid rgba(255,255,255,.22)!important;text-shadow:none!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard .modal-close{color:#fff!important;background:rgba(255,255,255,.12)!important;border-radius:50%!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard :is(.f2-qr,.f2-key){background:#fff!important;color:#1E2A6E!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard .f2-ic{display:none!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard .hint{background:rgba(255,255,255,.06)!important;border:1px solid rgba(255,255,255,.12)!important;border-radius:12px!important}',
    'html body :is(.modal-overlay,#fh-login-2fa,#app-shell,body) .fhl-otpcard.fhl-otpcard.fhl-otpcard.f2-wrap{max-width:440px;margin:28px auto;padding:26px 24px;text-align:center}',
    '#fh-login-2fa .fhl-otpcard.f2-wrap{margin-top:8vh}',

    '.fhl-oic{width:60px;height:60px;margin:0 auto 12px;border-radius:18px;display:grid;place-items:center;background:linear-gradient(180deg,rgba(255,214,120,.22),rgba(224,165,38,.06));border:1px solid rgba(240,180,58,.55);animation:fhlGlow 3s ease-in-out infinite}',
    '.fhl-oic svg{width:28px;height:28px;stroke:#F0C24B}',
    '.fhl-acc{background:linear-gradient(90deg,#ffd77a,#f0b43a);-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent}',
    'html body #fh-login-2fa{background:radial-gradient(700px 500px at 10% 0%,rgba(224,165,38,.18),transparent 60%),radial-gradient(700px 600px at 100% 100%,rgba(70,95,255,.28),transparent 60%),#070b2a!important}',
    /* "Verified successfully" */
    '#fhl-ok{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;pointer-events:none;background:rgba(6,10,36,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);animation:fhlFade .3s ease}',
    '#fhl-ok .k{width:min(360px,86vw);padding:30px 24px 26px;text-align:center;border-radius:26px;color:#fff;background:radial-gradient(400px 220px at 50% 0%,rgba(56,211,159,.25),transparent 65%),linear-gradient(160deg,#1d2768,#0a0f35);border:1px solid rgba(255,255,255,.14);box-shadow:0 0 0 1px rgba(56,211,159,.25),0 34px 80px -20px rgba(0,0,0,.7);animation:fhlRise2 .5s cubic-bezier(.3,1.5,.5,1)}',
    '#fhl-ok .c{width:96px;height:96px;margin:0 auto 14px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,rgba(56,211,159,.35),rgba(56,211,159,.05) 70%);box-shadow:0 0 0 2px rgba(56,211,159,.7),0 0 44px rgba(56,211,159,.55);animation:fhlRing .6s cubic-bezier(.3,1.6,.5,1)}',
    '#fhl-ok svg{width:48px;height:48px}',
    '#fhl-ok path{stroke:#fff;stroke-width:7;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:60;stroke-dashoffset:60;animation:fhlTick .45s .3s ease forwards}',
    '#fhl-ok h3{margin:0;font:800 22px/1.2 var(--ios-disp,Inter,sans-serif)}#fhl-ok h3 span{color:#5FE39B}',
    '#fhl-ok p{margin:8px 0 16px;font-size:13px;color:rgba(225,231,255,.75)}',
    '#fhl-ok .pill{display:inline-flex;align-items:center;gap:6px;padding:10px 22px;border-radius:14px;font-weight:800;font-size:14px;color:#03261a;background:linear-gradient(180deg,#6af0c2,#2fbf8c);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 10px 22px -8px rgba(56,211,159,.7)}',
    '@keyframes fhlRing{from{transform:scale(.4);opacity:0}}@keyframes fhlTick{to{stroke-dashoffset:0}}@keyframes fhlFade{from{opacity:0}}@keyframes fhlRise2{from{opacity:0;transform:translateY(16px) scale(.96)}}',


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
      'html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-foot .dn .dico{display:none!important}html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-foot .fhl-day{flex:0 0 42px;width:42px;height:22px}html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-foot .fhl-day:before{width:16px;height:16px}html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-foot .fhl-day.on:before{transform:translateX(20px)}html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-foot .fhl-day .ic{top:6px;left:27px}html:not(.fhl-classic) body.fh-rail:not(.fh-rail-open) #fhl-sb-foot .fhl-day.on .ic{left:6px}' +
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
    '#fhl-tip b{margin-left:8px;padding:2px 7px;border-radius:9px;background:#9B1C1C;font-size:11px}',
    '#fhl-fly{position:fixed;z-index:100000;min-width:230px;max-width:300px;max-height:70vh;overflow:auto;padding:10px;border-radius:18px;color:#1E2A6E;background:rgba(255,255,255,.78);-webkit-backdrop-filter:saturate(180%) blur(24px);backdrop-filter:saturate(180%) blur(24px);' +
      'box-shadow:0 0 0 1px rgba(255,255,255,.9),0 24px 50px -12px rgba(20,28,80,.45);transform-origin:left top;animation:fhlFly .32s cubic-bezier(.2,1.3,.4,1)}',
    '#fhl-fly h4{margin:2px 8px 8px;font:700 11px var(--ios-font,Inter);letter-spacing:.06em;text-transform:uppercase;opacity:.6}',
    '#fhl-fly a{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:11px;color:inherit;text-decoration:none;font:600 13.5px var(--ios-font,Inter);animation:fhlNameIn .3s ease both}',
    '#fhl-fly a:hover{background:rgba(30,42,110,.08)}#fhl-fly a.active{background:#1E2A6E;color:#fff}',
    '#fhl-fly a .nav-badge{margin-left:auto}',
    'html.fh-dark #fhl-fly{color:#E8ECFF;background:rgba(24,30,78,.82);box-shadow:0 0 0 1px rgba(160,175,255,.18),0 24px 50px -12px rgba(0,0,0,.7)}html.fh-dark #fhl-fly a:hover{background:rgba(255,255,255,.08)}html.fh-dark #fhl-fly a.active{background:#4a5ad0}',
    '@keyframes fhlFly{from{opacity:0;transform:translateX(-10px) scale(.94)}}',

    /* ===== 8. night-mode change: calm cross-fade of the whole page (0.75 s) ===== */
    'html.fhl-vt::view-transition-group(root){animation-duration:1.05s}',
    'html.fhl-vt::view-transition-old(root){mix-blend-mode:normal;animation:none}',
    'html.fhl-vt::view-transition-new(root){mix-blend-mode:normal;animation:fhlVtIn 1.05s cubic-bezier(.45,.05,.25,1) both}',
    '@keyframes fhlVtOut{from{opacity:1}to{opacity:0}}@keyframes fhlVtIn{from{opacity:0}to{opacity:1}}',
    'html.fhl-theming,html.fhl-theming *,html.fhl-theming *:before,html.fhl-theming *:after{transition:background-color 1s cubic-bezier(.45,.05,.25,1),color 1s cubic-bezier(.45,.05,.25,1),border-color 1s cubic-bezier(.45,.05,.25,1),box-shadow 1s cubic-bezier(.45,.05,.25,1),fill 1s ease,stroke 1s ease!important}',
    '#fhl-veil{position:fixed;inset:0;z-index:2147483500;pointer-events:none;opacity:0;transition:opacity .35s ease}',
    /* the switch itself: twinkling stars, drifting cloud, sun glow */

    /* ===== 6. the Look picker ===== */
    '#fhl-open{font-size:15px!important}',
    '#fhl-pick .modal{max-width:640px!important}',
    '#fhl-pick h2{margin:0 0 4px}',
    '#fhl-pick .hint{margin:0 0 14px;color:#5C6480;font-size:13px}',
    '#fhl-pick .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:10px;margin-bottom:16px}',
    '#fhl-pick .opt{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:6px;align-items:center;padding:8px;border-radius:16px;border:2px solid transparent;text-align:center;font:600 12.5px/1.2 var(--ios-font,Inter);color:#1E2A6E}',
    '#fhl-pick .opt.on{border-color:#1E2A6E;background:rgba(30,42,110,.06)}',
    '#fhl-pick .opt small{font-weight:500;color:#5C6480;font-size:11px}',
    '#fhl-pick .th{width:100%;height:64px;border-radius:12px;position:relative;overflow:hidden;border:1px solid rgba(30,42,110,.12)}',
    '#fhl-pick .th i{position:absolute;display:block}',
    '#fhl-pick .sg{display:flex;flex-wrap:wrap;gap:4px;padding:3px;border-radius:12px;background:rgba(118,118,128,.12);margin-bottom:14px}',
    '#fhl-pick .sg button{all:unset;cursor:pointer;flex:1;text-align:center;padding:8px 10px;border-radius:9px;font:600 12.5px var(--ios-font,Inter);color:#151C3F}',
    '#fhl-pick .sg button.on{background:#fff;color:#1E2A6E;box-shadow:0 3px 8px rgba(0,0,0,.12)}',
    '#fhl-pick .lb{font:700 11px var(--ios-font,Inter);letter-spacing:.06em;text-transform:uppercase;color:#5C6480;margin:0 0 6px}',
    'html.fh-dark #fhl-pick :is(.opt,h2){color:#E8ECFF}html.fh-dark #fhl-pick .sg button{color:#E8ECFF}html.fh-dark #fhl-pick .sg button.on{background:#3a4590;color:#fff}',
    '@media (prefers-reduced-motion:reduce){.fhl-otp *,.fhl-otp,.f2-wrap:before{animation:none!important;transition:none!important}}'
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
      f.innerHTML = '<div class="row dn" role="switch" tabindex="0" aria-label="Night mode" title="Night mode"><span class="dico"><svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></span><span class="lbl">Night mode</span><span class="fhl-day"><i class="sn"></i><i class="cl2"></i><i class="cl"></i><i class="ic"></i></span></div>' +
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
  function syncDay() { if (themeBusy) return; var d = document.querySelector('#fhl-sb-foot .fhl-day'), r = document.querySelector('#fhl-sb-foot .dn'), on = H.classList.contains('fh-dark'); if (d) d.classList.toggle('on', on); if (r) r.setAttribute('aria-checked', on ? 'true' : 'false'); }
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
    if (tip && tip.classList.contains('on') && tip.__for === el) return;   // v192d: same button — leave the label alone (no blinking)
    if (tip) tip.__for = el;
    var txt = el.id === 'fhl-sb-search' ? 'Search menu' : ((el.querySelector('.nav-txt,.nav-ghead,.lbl') || el).textContent || '').replace(/\d+\+?$/, '').trim();
    var bd = el.querySelector('.nav-badge');
    showTip(el, txt, bd ? bd.textContent : '');
  }, true);
  document.addEventListener('mouseout', function (e) {
    if (!(e.target.closest && e.target.closest('#nav-links, #fhl-sb-search, #fhl-sb-foot'))) return;
    // v192d: moving between the icon and its label inside the SAME button is not leaving it (this made the label blink)
    var from = e.target.closest('#nav-links .nav-link, #nav-links .nav-group-header, #fhl-sb-search, #fhl-sb-foot .row');
    if (from && e.relatedTarget && from.contains(e.relatedTarget)) return;
    if (tip) tip.__for = null; hideTip();
  }, true);
  document.addEventListener('click', function (e) {
    if (fly && !e.target.closest('#fhl-fly')) { var keep = e.target.closest('#nav-links .nav-group-header'); closeFly(); if (keep && isClosedRail()) { e.preventDefault(); e.stopImmediatePropagation(); return; } }
    if (!isClosedRail()) return;
    var hdr = e.target.closest && e.target.closest('#nav-links .nav-group-header');
    if (hdr) { e.preventDefault(); e.stopImmediatePropagation(); openFly(hdr); return; }
    if (e.target.closest && e.target.closest('#fhl-sb-search')) { e.preventDefault(); setRail(true); setTimeout(function () { var i = document.querySelector('#fhl-sb-search input'); if (i) i.focus(); }, 320); }
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeFly(); hideTip(); } if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('#fhl-sb-foot .dn')) { e.preventDefault(); e.target.click(); } });
  window.addEventListener('resize', function () { hideTip(); closeFly(); });

  /* ---------------------------------------- night mode: circle reveal */
  var lastXY = null;
  var themeBusy = false;
  function themeAnimated(orig, x, y) {
    // A gentle cross-fade is used even when Windows/phone "reduce animations" is on (it is a fade, not motion).
    var done = function () { H.classList.remove('fhl-vt'); themeBusy = false; syncDay(); };
    themeBusy = true;
    if (document.startViewTransition) {
      try {
        H.classList.add('fhl-vt');
        var vt = document.startViewTransition(function () { orig(); });
        vt.finished.then(done, done);
        setTimeout(done, 2500);   // safety
        return;
      } catch (_e) { H.classList.remove('fhl-vt'); }
    }
    // browsers without that feature: every colour fades over 1 s
    H.classList.add('fhl-theming'); void H.offsetWidth; orig();
    setTimeout(function () { H.classList.remove('fhl-theming'); themeBusy = false; syncDay(); }, 1150);
  }
  function wrapTheme() {
    if (typeof window.fhToggleTheme !== 'function' || window.fhToggleTheme._fhl) return;
    var orig = window.fhToggleTheme;
    var wrapped = function () { var p = lastXY; lastXY = null; themeAnimated(orig, p && p[0], p && p[1]); setTimeout(syncDay, 50); setTimeout(syncDay, 900); };
    wrapped._fhl = true; window.fhToggleTheme = wrapped;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#ribbon-theme, #fhl-sb-foot .dn');
    if (!t) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (themeBusy) return;   // one change at a time, so it never jumps
    themeBusy = true;
    var r = t.getBoundingClientRect(); lastXY = [r.left + r.width / 2, r.top + r.height / 2];
    var sw = t.querySelector && t.querySelector('.fhl-day'); if (sw) sw.classList.toggle('on', !H.classList.contains('fh-dark'));   // the switch slides first
    wrapTheme();
    setTimeout(function () { if (window.fhToggleTheme) window.fhToggleTheme(); }, sw ? 420 : 0);   // then the page fades
  }, true);

  /* ---------------------------------------------------------- code boxes */
  var KEY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 20 3M16 7l3 3M18 5l2 2"/></svg>';
  function accent(h) {
    if (!h || h.dataset.fhlAcc) return; h.dataset.fhlAcc = '1';
    var t = h.textContent.trim(), i = t.lastIndexOf(' '); if (i < 1) return;
    h.textContent = t.slice(0, i + 1); var sp = document.createElement('span'); sp.className = 'fhl-acc'; sp.textContent = t.slice(i + 1); h.appendChild(sp);
  }
  function decorateCards() {
    document.querySelectorAll('.f2-wrap').forEach(function (w) {
      w.classList.add('fhl-otpcard');
      if (!w.querySelector('.fhl-oic')) { var ic = document.createElement('div'); ic.className = 'fhl-oic'; ic.innerHTML = KEY_SVG; w.insertBefore(ic, w.firstChild); }
      accent(w.querySelector('h3'));
    });
    document.querySelectorAll('.modal').forEach(function (m) {
      var on = !!m.querySelector('#fp-body'); m.classList.toggle('fhl-otpcard', on);
      if (on) {
        if (!m.querySelector('.fhl-oic')) { var h = m.querySelector('h2'); var ic = document.createElement('div'); ic.className = 'fhl-oic'; ic.innerHTML = KEY_SVG; if (h) h.parentNode.insertBefore(ic, h); }
        accent(m.querySelector('h2'));
      } else { var o = m.querySelector(':scope > .fhl-oic'); if (o) o.remove(); }
    });
  }
  function ring(w, on) {
    var bx = w.querySelectorAll('.bx'), n = bx.length; if (!n) return;
    var step = bx[0].offsetWidth + 10, R = 50;
    for (var k = 0; k < n; k++) {
      if (!on) { bx[k].style.removeProperty('--tx'); bx[k].style.removeProperty('--ty'); continue; }
      var a = (k / n) * Math.PI * 2 - Math.PI / 2, dx = ((n - 1) / 2 - k) * step;
      bx[k].style.setProperty('--tx', (dx + R * Math.cos(a)) + 'px'); bx[k].style.setProperty('--ty', (R * Math.sin(a)) + 'px');
    }
  }
  function enhanceOtp(inp) {
    if (inp.dataset.fhlOtp || inp.closest('#auth-screen')) return;
    inp.dataset.fhlOtp = '1';
    var n = +inp.getAttribute('maxlength') || 6; if (n < 4 || n > 8) n = 6;
    var w = document.createElement('div'); w.className = 'fhl-otp';
    for (var i = 0; i < n; i++) { var b = document.createElement('span'); b.className = 'bx'; w.appendChild(b); }
    inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    inp.setAttribute('aria-label', inp.getAttribute('aria-label') || n + '-digit code');
    var last = '', form = inp.form;
    function stop(bad) {
      if (!w.classList.contains('busy')) return;
      w.classList.remove('busy'); ring(w, false);
      if (bad) { setTimeout(function () { w.classList.add('bad'); setTimeout(function () { w.classList.remove('bad'); }, 900); }, 380); }
    }
    function paint() {
      var v = (inp.value || '').replace(/\D/g, '').slice(0, n), bx = w.children, focus = document.activeElement === inp;
      for (var k = 0; k < n; k++) {
        bx[k].textContent = v[k] || '';
        bx[k].classList.toggle('cur', focus && k === Math.min(v.length, n - 1) && !w.classList.contains('busy'));
        if (v.length > last.length && k === v.length - 1) { bx[k].classList.remove('fill'); void bx[k].offsetWidth; bx[k].classList.add('fill'); }
      }
      if (w.classList.contains('busy') && !v.length && last.length) stop(true);
      last = v;
    }
    ['input', 'focus', 'blur', 'keyup'].forEach(function (ev) { inp.addEventListener(ev, function () { setTimeout(paint, 0); }); });
    var vt = setInterval(function () {
      if (!document.contains(w)) { clearInterval(vt); if (w.classList.contains('busy')) success(); return; }
      if (inp.value !== last) paint();
      if (w.classList.contains('busy')) { var btn = form && form.querySelector('[type=submit]'); if (btn && !btn.disabled && Date.now() - w._t > 1500) stop(false); }
    }, 120);
    if (form) form.addEventListener('submit', function () { if ((inp.value || '').replace(/\D/g, '').length === n) { w.classList.add('busy'); w._t = Date.now(); ring(w, true); paint(); } }, true);
    paint();
  }
  function success() {
    if (document.getElementById('fhl-ok')) return;
    var o = document.createElement('div'); o.id = 'fhl-ok';
    o.innerHTML = '<div class="k"><div class="c"><svg viewBox="0 0 64 64"><path d="M16 33l11 11 22-24"/></svg></div><h3>Verified <span>Successfully</span></h3><p>Your security code has been confirmed.</p><span class="pill">✓ Verified &amp; Secured</span></div>';
    document.body.appendChild(o); setTimeout(function () { o.style.transition = 'opacity .4s'; o.style.opacity = '0'; }, 1700); setTimeout(function () { o.remove(); }, 2150);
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
    if (!document.body) return;
    document.querySelectorAll('input[autocomplete="one-time-code"]').forEach(enhanceOtp);
    decorateCards();
    if (!document.body.classList.contains('fh-app')) return;
    addPickerButton();
    sideExtras(); railHead(); wrapTheme();
    syncDay();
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
