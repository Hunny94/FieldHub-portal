// =====================================================================================
// fh-tidy.js — Audit Pack 4 "Tidier screens" (v170, v171). Add-on file: it only rearranges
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
//  7. v171: Delete buttons dark red and Edit buttons navy-tinted everywhere; a second check
//     ("Are you sure?") on the 3 remove actions that had none; smoother side menu; new Appearance menu.
//  8. v178: phone side menu redesigned (navy, compact) and fixed so it scrolls; no blur behind it (faster);
//     alert also put in the notification bar while the app is open, when the app has Local Notifications.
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
    #fh-appear-btn{display:inline-flex!important;align-items:center;justify-content:center;gap:7px;font-weight:700;white-space:nowrap}
    #fh-appear-btn svg{width:19px;height:19px;flex:0 0 19px;transition:transform .5s cubic-bezier(.34,1.56,.64,1)}
    #fh-appear-btn:hover svg,#fh-appear-btn[aria-expanded=true] svg{transform:rotate(-24deg) scale(1.08)}
    #fh-appear-btn .ap-txt{display:none}
    @media (min-width:1180px){#fh-appear-btn .ap-txt{display:inline}#fh-appear-btn{padding:0 12px!important}}
    @media (max-width:760px){
      .top-ribbon-actions #fh-appear-btn{width:44px!important;height:44px!important;min-width:44px!important;padding:0!important;border-radius:12px!important;line-height:1!important;background:rgba(255,255,255,.12)!important}
    }
    @media (max-width:600px){ #app-shell .top-ribbon-brand > div:not(:first-child){display:none!important} }
    #fh-more-menu [data-fh-press="ribbon-theme"]{display:none!important}
    @keyframes fhApIn{from{opacity:0;transform:translateY(-8px) scale(.96)}to{opacity:1;transform:none}}
    #fh-appear-menu{position:fixed;z-index:10060;width:320px;max-width:calc(100vw - 16px);box-sizing:border-box;background:#fff;color:#151C3F;border:1px solid #e3e7f2;border-radius:18px;box-shadow:0 24px 60px rgba(20,28,80,.30),0 2px 6px rgba(20,28,80,.08);padding:14px;font-size:14px;transform-origin:top right;animation:fhApIn .28s cubic-bezier(.2,.9,.3,1.1) both}
    html.fh-dark #fh-appear-menu{background:#161d45;color:#e8ecff;border-color:#2a336c;box-shadow:0 24px 60px rgba(0,0,0,.5)}
    #fh-appear-menu .ap-hd{display:flex;align-items:center;gap:10px;margin:0 0 12px}
    #fh-appear-menu .ap-hd .ap-ic{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(135deg,#1E2A6E,#3b4fb8);color:#fff;flex:0 0 34px}
    #fh-appear-menu .ap-hd .ap-ic svg{width:18px;height:18px}
    #fh-appear-menu .ap-hd h2{font-size:16px;margin:0;font-weight:800;flex:1}
    #fh-appear-menu .ap-x{all:unset;cursor:pointer;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:18px;opacity:.7}
    #fh-appear-menu .ap-x:hover{opacity:1;background:rgba(30,42,110,.08)} html.fh-dark #fh-appear-menu .ap-x:hover{background:rgba(255,255,255,.08)}
    #fh-appear-menu .ap-sec{font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.75;margin:4px 2px 8px}
    #fh-appear-menu .ap-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}
    #fh-appear-menu .ap-tile{all:unset;box-sizing:border-box;cursor:pointer;border-radius:14px;padding:8px;border:2px solid #e1e5f2;text-align:center;font-weight:700;font-size:13px;transition:border-color .2s,transform .2s,box-shadow .2s}
    html.fh-dark #fh-appear-menu .ap-tile{border-color:#2c356e}
    #fh-appear-menu .ap-tile:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(20,28,80,.15)}
    #fh-appear-menu .ap-tile[aria-checked=true]{border-color:#1E2A6E;box-shadow:0 0 0 3px rgba(30,42,110,.15)}
    html.fh-dark #fh-appear-menu .ap-tile[aria-checked=true]{border-color:#8da0ff;box-shadow:0 0 0 3px rgba(141,160,255,.2)}
    #fh-appear-menu .ap-pv{display:block;height:54px;border-radius:9px;margin-bottom:7px;position:relative;overflow:hidden}
    #fh-appear-menu .ap-pv i{position:absolute;border-radius:4px}
    #fh-appear-menu .ap-pv.l{background:#eef1f8} #fh-appear-menu .ap-pv.d{background:#0f1533}
    #fh-appear-menu .ap-pv .sb{left:0;top:0;bottom:0;width:16px;border-radius:0}
    #fh-appear-menu .ap-pv.l .sb{background:#1E2A6E} #fh-appear-menu .ap-pv.d .sb{background:#1a2257}
    #fh-appear-menu .ap-pv .c1{left:22px;right:8px;top:8px;height:14px} #fh-appear-menu .ap-pv .c2{left:22px;width:34px;top:28px;height:18px} #fh-appear-menu .ap-pv .c3{left:62px;right:8px;top:28px;height:18px}
    #fh-appear-menu .ap-pv.l .c1,#fh-appear-menu .ap-pv.l .c2,#fh-appear-menu .ap-pv.l .c3{background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.08)}
    #fh-appear-menu .ap-pv.d .c1,#fh-appear-menu .ap-pv.d .c2,#fh-appear-menu .ap-pv.d .c3{background:#222b62}
    #fh-appear-menu .ap-pv .c2{background:#e0b23b!important}
    #fh-appear-menu .ap-tick{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;margin-right:5px;font-size:10px;vertical-align:-3px;background:#1E2A6E;color:#fff;visibility:hidden}
    html.fh-dark #fh-appear-menu .ap-tick{background:#8da0ff;color:#0d1233}
    #fh-appear-menu .ap-tile[aria-checked=true] .ap-tick{visibility:visible}
    #fh-appear-menu .ap-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:rgba(30,42,110,.07);border-radius:12px;padding:4px;margin-bottom:6px}
    html.fh-dark #fh-appear-menu .ap-seg{background:rgba(255,255,255,.07)}
    #fh-appear-menu .ap-seg button{all:unset;cursor:pointer;text-align:center;padding:8px 4px;border-radius:9px;font-size:13px;font-weight:700;transition:background .2s,color .2s}
    #fh-appear-menu .ap-seg button[aria-checked=true]{background:#1E2A6E;color:#fff;box-shadow:0 2px 6px rgba(30,42,110,.3)}
    html.fh-dark #fh-appear-menu .ap-seg button[aria-checked=true]{background:#8da0ff;color:#0d1233}
    #fh-appear-menu .ap-hint{font-size:12px;opacity:.75;margin:0 2px 14px}
    #fh-appear-menu .ap-link{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;cursor:pointer;padding:11px 12px;border-radius:12px;font-weight:700;background:rgba(30,42,110,.06);transition:background .2s}
    html.fh-dark #fh-appear-menu .ap-link{background:rgba(255,255,255,.06)}
    #fh-appear-menu .ap-link:hover{background:rgba(30,42,110,.12)} html.fh-dark #fh-appear-menu .ap-link:hover{background:rgba(255,255,255,.12)}
    #fh-appear-menu .ap-link small{display:block;font-weight:500;font-size:12px;opacity:.75}
    #fh-appear-menu .ap-link .ap-chev{margin-left:auto;opacity:.6;font-size:18px}
    #fh-appear-menu :is(.ap-tile,.ap-seg button,.ap-link,.ap-x):focus-visible{outline:2px solid #4a63ff;outline-offset:2px}
    #fh-appear-menu .ap-note{font-size:11.5px;opacity:.7;margin:12px 2px 0;text-align:center}
    @media (prefers-reduced-motion:reduce){#fh-appear-menu{animation:none}#fh-appear-btn svg,#fh-appear-menu .ap-tile{transition:none}}

    .fh-more-wrap{position:relative;display:inline-flex}
    .fh-more-pan{position:absolute;top:calc(100% + 6px);left:0;z-index:60;min-width:230px;background:#fff;border:1px solid #e3e7f2;border-radius:12px;box-shadow:0 14px 34px rgba(20,28,80,.22);padding:6px;display:none;flex-direction:column;gap:2px}
    .fh-more-pan.open{display:flex}
    html.fh-dark .fh-more-pan{background:#171e46;border-color:#273066}
    #main-content .fh-more-pan > button.fh-mi{all:unset!important;opacity:1!important;transform:none!important;box-sizing:border-box!important;display:block!important;width:100%!important;cursor:pointer!important;padding:9px 12px!important;border-radius:9px!important;font-size:14px!important;font-weight:600!important;color:#1E2A6E!important;white-space:nowrap!important}
    html.fh-dark #main-content .fh-more-pan > button.fh-mi{color:#e8ecff!important}
    #main-content .fh-more-pan > button.fh-mi:hover,#main-content .fh-more-pan > button.fh-mi:focus-visible{background:rgba(30,42,110,.08)!important} html.fh-dark #main-content .fh-more-pan > button.fh-mi:hover{background:rgba(255,255,255,.08)!important}
    html body #app-shell #main-content button[data-bulk="del"],html body #app-shell #main-content button[data-bulk="del"]:hover{background:#9b1c1c!important;background-image:none!important;color:#fff!important;border-color:#7a1414!important;text-shadow:none!important}
    html.fh-dark body #app-shell #main-content button[data-bulk="del"]{background:#b42323!important}

    /* Delete = dark red, Edit = portal navy tint, everywhere (pages and pop-ups) */
    html body :is(#app-shell,.modal-overlay,#fh-x) button[data-fh-k="del"][data-fh-k][data-fh-k][data-fh-k][data-fh-k]{background:#9b1c1c!important;background-image:none!important;color:#fff!important;border:1px solid #7a1414!important;text-shadow:none!important;box-shadow:0 2px 6px rgba(155,28,28,.28)!important}
    html body :is(#app-shell,.modal-overlay,#fh-x) button[data-fh-k="del"][data-fh-k][data-fh-k][data-fh-k][data-fh-k]:hover{background:#7a1414!important}
    html.fh-dark body :is(#app-shell,.modal-overlay,#fh-x) button[data-fh-k="del"][data-fh-k][data-fh-k][data-fh-k][data-fh-k]{background:#b42323!important;border-color:#d04848!important}
    html body :is(#app-shell,.modal-overlay,#fh-x) button[data-fh-k="edit"][data-fh-k][data-fh-k][data-fh-k][data-fh-k]{background:#dde4fb!important;background-image:none!important;color:#1E2A6E!important;border:1px solid #8e9ee0!important;text-shadow:none!important;box-shadow:0 1px 3px rgba(30,42,110,.12)!important}
    html body :is(#app-shell,.modal-overlay,#fh-x) button[data-fh-k="edit"][data-fh-k][data-fh-k][data-fh-k][data-fh-k]:hover{background:#d6ddf8!important}
    html.fh-dark body :is(#app-shell,.modal-overlay,#fh-x) button[data-fh-k="edit"][data-fh-k][data-fh-k][data-fh-k][data-fh-k]{background:#27317a!important;color:#e3e8ff!important;border-color:#4553a8!important}
    html body :is(#app-shell,.modal-overlay,#fh-x) button[data-fh-k][data-fh-k][data-fh-k][data-fh-k][data-fh-k]::after{display:none!important}

    /* Smooth side menu: computer (rail opens wider) and phone (drawer slides in) */
    @keyframes fhSbItem{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}
    @media (prefers-reduced-motion:no-preference){
      @media (min-width:901px){
        html body.fh-rail #app-shell .sidebar{transition:width .55s cubic-bezier(.16,1,.3,1),box-shadow .45s ease,padding .45s ease!important}
        html body.fh-rail #app-shell .main-area{transition:margin-left .55s cubic-bezier(.16,1,.3,1),padding-left .55s cubic-bezier(.16,1,.3,1),left .55s cubic-bezier(.16,1,.3,1)!important}
        html body.fh-rail.fh-rail-open #app-shell .sidebar #nav-links > *{animation:fhSbItem .5s cubic-bezier(.16,1,.3,1) both}
      }
      @media (max-width:900px){
        html body #app-shell .sidebar{transition:transform .55s cubic-bezier(.16,1,.3,1),box-shadow .55s ease!important}
        html body #fh-backdrop{transition:opacity .45s ease,backdrop-filter .45s ease!important}
        html body.fh-drawer-open #app-shell .sidebar #nav-links > *{animation:fhSbItem .55s cubic-bezier(.16,1,.3,1) both}
        html body.fh-drawer-open #app-shell .sidebar #fhl-sb-foot{animation:fhSbItem .55s .25s cubic-bezier(.16,1,.3,1) both}
      }
      html body #app-shell .sidebar #nav-links > *:nth-child(1){animation-delay:0.07s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(2){animation-delay:0.09s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(3){animation-delay:0.12s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(4){animation-delay:0.14s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(5){animation-delay:0.17s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(6){animation-delay:0.19s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(7){animation-delay:0.22s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(8){animation-delay:0.24s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(9){animation-delay:0.27s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(10){animation-delay:0.29s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(11){animation-delay:0.32s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(12){animation-delay:0.34s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(13){animation-delay:0.36s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(14){animation-delay:0.39s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(15){animation-delay:0.41s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(16){animation-delay:0.44s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(17){animation-delay:0.47s!important}
      html body #app-shell .sidebar #nav-links > *:nth-child(18){animation-delay:0.49s!important}
    }
    /* v178: phone side menu (drawer) — navy, compact, scrolls properly */
    @media (max-width:900px){
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar{display:flex!important;flex-direction:column!important;width:min(84vw,292px)!important;max-width:292px!important;background:linear-gradient(170deg,#1E2A6E 0%,#151C3F 100%)!important;background-image:linear-gradient(170deg,#1E2A6E 0%,#151C3F 100%)!important;color:#E8ECFF!important;border:0!important;border-radius:0 22px 22px 0!important;box-shadow:12px 0 40px rgba(8,12,40,.45)!important;padding:12px 10px 10px!important;overflow:hidden!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
      html.fh-dark:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar{background:linear-gradient(170deg,#171E46 0%,#0D1230 100%)!important;background-image:linear-gradient(170deg,#171E46 0%,#0D1230 100%)!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links{flex:1 1 auto!important;min-height:0!important;overflow-y:auto!important;overscroll-behavior:contain;padding:4px 2px 8px!important;margin:0!important;background:transparent!important;scrollbar-width:none}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links::-webkit-scrollbar{display:none}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fhl-sb-head,html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fh-sb-pin,html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fh-rail-pin{display:none!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fhl-sb-search{flex:0 0 auto;display:flex!important;align-items:center;gap:8px;margin:2px 2px 10px!important;padding:9px 12px!important;border-radius:12px!important;background:rgba(255,255,255,.10)!important;border:1px solid rgba(255,255,255,.14)!important;box-shadow:none!important;color:#E8ECFF!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fhl-sb-search input{background:transparent!important;border:0!important;color:#fff!important;font-size:14px!important;box-shadow:none!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fhl-sb-search input::placeholder{color:#AAB3D6!important;opacity:1}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fhl-sb-search kbd{display:none!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fhl-sb-search svg{color:#AAB3D6!important;stroke:#AAB3D6!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar .fh-drawer-user{background:rgba(255,255,255,.08)!important;color:#E8ECFF!important;border:0!important;border-radius:12px!important;font-size:13px!important;padding:8px 12px!important;margin:0 2px 8px!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-link,html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-group-header{color:#E8ECFF!important;background:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;text-shadow:none!important;border-radius:12px!important;font-size:14.5px!important;font-weight:600!important;letter-spacing:0!important;text-transform:none!important;padding:10px 12px!important;margin:1px 0!important;min-height:44px;display:flex!important;align-items:center;gap:12px;transform:none!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-group-header{font-size:12px!important;font-weight:800!important;letter-spacing:.07em!important;text-transform:uppercase!important;color:#AAB3D6!important;margin-top:6px!important;min-height:40px}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-group-header .nav-ghead{display:flex;align-items:center;gap:12px;flex:1}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-group-arrow{color:#AAB3D6!important;transition:transform .25s ease;font-size:12px}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-group-header.collapsed .nav-group-arrow{transform:rotate(-90deg)}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-group-items .nav-link{padding-left:22px!important;font-weight:500!important;font-size:14px!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-ico,html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-ico svg{color:#AAB3D6!important;stroke:currentColor;width:20px;height:20px;flex:0 0 20px}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-link:active,html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-group-header:active{background:rgba(255,255,255,.08)!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-link.active{background:rgba(255,255,255,.14)!important;color:#fff!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-link.active .nav-ico,html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-link.active .nav-ico svg{color:#E0B23B!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-link:before,html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #nav-links .nav-link:after{display:none!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fhl-sb-foot{flex:0 0 auto;margin:8px 2px 0!important;padding:8px 10px!important;border-radius:16px!important;background:rgba(255,255,255,.08)!important;border:1px solid rgba(255,255,255,.10)!important;box-shadow:none!important;color:#E8ECFF!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fhl-sb-foot *{color:#E8ECFF!important}
      html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fhl-sb-foot small,html:not(#fhx0):not(#fhx1) body #app-shell .app-body > aside.sidebar.sidebar #fhl-sb-foot .sub{color:#AAB3D6!important}
      html body #fh-backdrop{background:rgba(8,12,40,.45)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
    }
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
  const PAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/><circle cx="7.5" cy="10.5" r="1.3" fill="currentColor"/><circle cx="11" cy="6.5" r="1.3" fill="currentColor"/><circle cx="16" cy="7.5" r="1.3" fill="currentColor"/></svg>';
  const LOOKNAME = { glass: 'Glass', gloss: 'Glossy', soft: 'Soft', keys: 'Tactile', classic: 'Classic' };
  function lookName() { try { const o = JSON.parse(localStorage.getItem('fh_look_v1') || '{}') || {}; return LOOKNAME[o.look] || 'Default'; } catch (_e) { return 'Default'; } }
  function paintAppear(m) {
    const d = isDark(), t = threeD(), has3D = !!$('#fh3d-btn');
    const tile = (v, l) => '<button type="button" class="ap-tile" role="radio" data-th="' + v + '" aria-checked="' + (v === 'd' ? d : !d) + '"><span class="ap-pv ' + v + '" aria-hidden="true"><i class="sb"></i><i class="c1"></i><i class="c2"></i><i class="c3"></i></span><span class="ap-tick" aria-hidden="true">✓</span>' + l + '</button>';
    const seg = (v, l) => '<button type="button" role="radio" data-3d="' + v + '" aria-checked="' + (t === v) + '">' + l + '</button>';
    m.innerHTML = '<div class="ap-hd"><span class="ap-ic">' + PAL + '</span><h2>Appearance</h2><button type="button" class="ap-x" aria-label="Close">×</button></div>' +
      '<div class="ap-sec" id="ap-t">Theme</div><div class="ap-tiles" role="radiogroup" aria-labelledby="ap-t">' + tile('l', 'Day') + tile('d', 'Night') + '</div>' +
      (has3D ? '<div class="ap-sec" id="ap-3">3D look</div><div class="ap-seg" role="radiogroup" aria-labelledby="ap-3">' + seg('auto', 'Auto') + seg('on', 'On') + seg('off', 'Off') + '</div><div class="ap-hint">Auto turns 3D off by itself on weak phones and data saver.</div>' : '') +
      (typeof window.fhLookPicker === 'function' ? '<button type="button" class="ap-link" data-look><span class="ap-ic" style="width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:#e0b23b;color:#1E2A6E;flex:0 0 30px">✦</span><span>Style, buttons &amp; switches<small>Now: ' + lookName() + '</small></span><span class="ap-chev" aria-hidden="true">›</span></button>' : '') +
      '<div class="ap-note">Saved on this device only. Your data is not touched.</div>';
  }
  function openAppear(b) {
    if ($('#fh-appear-menu')) { closeAppear(); return; }
    try { const mm = $('#fh-more-menu'); if (mm) mm.remove(); } catch (_e) {}
    const m = document.createElement('div'); m.id = 'fh-appear-menu'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Appearance');
    paintAppear(m); document.body.appendChild(m);
    const r = b.getBoundingClientRect(), w = Math.min(320, window.innerWidth - 16);
    m.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px'; m.style.top = Math.round(r.bottom + 8) + 'px';
    b.setAttribute('aria-expanded', 'true');
    const repaint = (focusSel) => { const mm = $('#fh-appear-menu'); if (!mm) return; paintAppear(mm); mm.style.animation = 'none'; const f = focusSel && mm.querySelector(focusSel); if (f) f.focus(); };
    m.addEventListener('click', (e) => {
      if (e.target.closest('.ap-x')) { closeAppear(); b.focus(); return; }
      const th = e.target.closest('[data-th]');
      if (th) { const want = th.dataset.th === 'd'; if (want !== isDark()) { toggleNight(); setTimeout(() => repaint('[data-th="' + th.dataset.th + '"]'), 150); setTimeout(() => repaint('[data-th="' + th.dataset.th + '"]'), 900); } return; }
      const s = e.target.closest('[data-3d]'); if (s) { set3D(s.dataset['3d']); repaint('[data-3d="' + s.dataset['3d'] + '"]'); return; }
      if (e.target.closest('[data-look]')) { closeAppear(); window.fhLookPicker(); }
    });
    setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', esc, true); const f = m.querySelector('.ap-tile[aria-checked=true]') || m.querySelector('button'); if (f) f.focus(); }, 0);
  }
  function appearButton() {
    if (!document.body.classList.contains('fh-app')) return;
    const act = $('#app-shell .top-ribbon-actions'); if (!act) return;
    let b = $('#fh-appear-btn');
    if (!b) {
      const ref = $('#fhl-open') || $('#notif-bell-btn') || $('#ribbon-profile-btn'); if (!ref) return;
      b = document.createElement('button'); b.id = 'fh-appear-btn'; b.type = 'button'; b.className = 'ribbon-link';
      b.title = 'Appearance: day or night, 3D look, style'; b.setAttribute('aria-label', 'Appearance'); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
      b.innerHTML = PAL + '<span class="ap-txt">Appearance</span>';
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

  // ---------------------------------------------------------------- 7. Delete / Edit colours
  const clean = (x) => (x || '').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  function kindOf(b) {
    if (b.closest('#fh-appear-menu,.fh-more-pan,#fh-more-menu,#nav-links,.top-ribbon,#fh-bot,#fhl-pick,.fh-set-nav')) return '';
    const d = b.dataset, t = clean(b.textContent), isBtn = /\b(btn|fv-btn|btn-primary|btn-secondary)\b/.test(b.className);
    const ti = isBtn ? clean(b.getAttribute('title') || b.getAttribute('aria-label')) : '';   // icon-only buttons count only when they are real buttons, not chip "×"
    if (/filter|search|selection/.test(t)) return '';
    if (d.bulk === 'del' || d.act === 'del' || d.act === 'delete' || 'deleteRequest' in d || 'deleteTask' in d || /^(delete|remove|permanently delete|hard delete)\b/.test(t) || (!t && /^(delete|remove)\b/.test(ti)) || /^🗑/.test((b.textContent || '').trim())) return 'del';
    if (d.act === 'edit' || /^edit\b/.test(t) || (!t && /^edit\b/.test(ti)) || /^[✎✏]/.test((b.textContent || '').trim())) return 'edit';
    return '';
  }
  function colourButtons() {
    $$('#app-shell #main-content button:not([data-fh-s]), .modal-overlay button:not([data-fh-s])').forEach((b) => {
      b.dataset.fhS = '1';
      if ((b.textContent || '').length > 40) return;   // long labels are never plain Delete / Edit buttons
      const k = kindOf(b); if (k) b.dataset.fhK = k;
    });
  }

  // ---------------------------------------------------------------- 8. second check before removing (places that had none)
  const GUARDS = [
    ['#ft-cats [data-cd]', (b) => 'Remove this fuel category?'],
    ['[data-del-no]', () => 'Reject this account deletion request?'],
    ['[data-rm*="|"]', () => 'Remove this picture rule? It goes back to the default.']
  ];
  document.addEventListener('click', (e) => {
    for (const [sel, msg] of GUARDS) {
      const b = e.target.closest && e.target.closest(sel);
      if (b) { if (!confirm(msg(b))) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
    }
  }, true);

  // ---------------------------------------------------------------- 9. v178: phone alert in the notification bar while the app is OPEN
  // Android shows the alert in the bar by itself when the app is closed or in the background. While it is open,
  // the alert goes to the app (a toast). If the app has the Local Notifications part, we also put it in the bar.
  function trayWhileOpen() {
    const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
    const P = C.Plugins || {}, PN = P.PushNotifications, LN = P.LocalNotifications;
    if (!PN || !LN || !PN.addListener || !LN.schedule) return;
    let n = 0;
    PN.addListener('pushNotificationReceived', async (m) => {
      try {
        const perm = LN.checkPermissions ? await LN.checkPermissions() : { display: 'granted' };
        if (perm.display !== 'granted' && LN.requestPermissions) { const r = await LN.requestPermissions(); if (r.display !== 'granted') return; }
        await LN.schedule({ notifications: [{ id: (Date.now() % 2000000000) + (n++), title: m.title || 'FieldHub', body: m.body || '', channelId: 'fieldhub_default', smallIcon: 'ic_stat_fieldhub', iconColor: '#1E2A6E', extra: m.data || {} }] });
      } catch (_e) {}
    });
    if (LN.addListener) LN.addListener('localNotificationActionPerformed', (a) => {
      try { const v = a && a.notification && a.notification.extra && a.notification.extra.view; if (v && typeof getAllowedViews === 'function' && getAllowedViews().includes(v)) navigateTo(v); } catch (_e) {}
    });
  }
  // v179: if this phone has alerts switched off, say so and offer to switch them on (no new APK needed)
  async function alertPermCheck() {
    const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
    const PN = (C.Plugins || {}).PushNotifications; if (!PN || !PN.checkPermissions) return;
    let st = null; try { st = st0(); if (!st || !st.user) return; } catch (_e) { return; }
    let perm; try { perm = await PN.checkPermissions(); } catch (_e) { return; }
    window.__fhAlertPerm = perm && perm.receive;
    if (!perm || perm.receive === 'granted' || document.getElementById('fh-alert-off')) return;
    const d = document.createElement('div'); d.id = 'fh-alert-off'; d.setAttribute('role', 'alert');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:10065;background:#1E2A6E;color:#fff;border-radius:14px;padding:12px 14px;box-shadow:0 12px 30px rgba(8,12,40,.4);font-size:14px;display:flex;gap:10px;align-items:center';
    d.innerHTML = '<span style="flex:1"><b>Phone alerts are off on this phone.</b> Turn them on to get new tasks, requests and circulars in the notification bar.</span><button type="button" data-on style="all:unset;cursor:pointer;background:#E0B23B;color:#151C3F;font-weight:800;padding:9px 14px;border-radius:10px">Turn on</button><button type="button" data-x aria-label="Close" style="all:unset;cursor:pointer;padding:6px 8px;font-size:18px">×</button>';
    d.querySelector('[data-x]').onclick = () => d.remove();
    d.querySelector('[data-on]').onclick = async () => {
      try {
        const r = await PN.requestPermissions();
        if (r.receive === 'granted') { await PN.register(); d.remove(); if (typeof toast === 'function') toast('Phone alerts are on'); }
        else d.querySelector('span').innerHTML = '<b>Android blocked it.</b> Open phone <b>Settings → Apps → FieldHub → Notifications</b> and switch them on, then reopen the app.';
      } catch (_e) {}
    };
    document.body.appendChild(d);
  }
  const st0 = () => { try { return state; } catch (_e) { return null; } };
  window.fhTrayInfo = () => { const P = (window.Capacitor && window.Capacitor.Plugins) || {}; return { app: !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()), push: !!P.PushNotifications, local: !!P.LocalNotifications, permission: window.__fhAlertPerm || 'unknown' }; };

  // ---------------------------------------------------------------- run
  let t = 0;
  function tick() {
    t = 0;
    try { appearButton(); } catch (_e) {}
    try { tidyTools(); } catch (_e) {}
    try { riderQuick(); } catch (_e) {}
    try { settingsSearch(); } catch (_e) {}
    try { colourButtons(); } catch (_e) {}
  }
  function soon() { if (!t) t = setTimeout(tick, 80); }
  function start() {
    try { trayWhileOpen(); } catch (_e) {}
    setTimeout(() => { try { alertPermCheck(); } catch (_e) {} }, 6000);
    try { const A = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (A && A.addListener) A.addListener('appStateChange', (x) => { if (x && x.isActive) setTimeout(() => { try { alertPermCheck(); } catch (_e) {} }, 1500); }); } catch (_e) {}
    tick();
    try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } catch (_e) {}
    window.addEventListener('resize', () => closeAppear());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.fhTidy = { version: 179, openAppearance: () => { const b = $('#fh-appear-btn'); if (b) openAppear(b); } };
})();
