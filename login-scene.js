// FieldHub — sign-in page city scene (v148). LOOK ONLY: it never touches what is typed, signing in, or any data.
//   The navy panel of the sign-in page shows a calm 3D aerial view of a whole city, drawn in code (three.js):
//   - Main Boulevard with a green median and traffic lights, the Lahore Canal with a one-way Canal Road on each bank
//     and tree-lined banks, secondary roads, hundreds of homes in residential lanes, offices, a hospital, and the
//     Chughtai Lab head office standing on the Main Boulevard with the riders' parking beside it
//   - riders with the Chughtai Lab bag ride out across the city, park at a home, open the big bag, take the small
//     bag, ring the bell, greet ("Assalam-o-Alaikum"), go in, come out, thank, put the small bag back and ride away;
//     the camera glides down to the doorstep for a close look and back up to the whole city
//   - everyday Lahore traffic: cars, motorbikes, rickshaws, vans and buses; everyone keeps left, keeps a safe gap,
//     stops at red lights and gives way at crossings
//   - a sun / moon button (top right) switches the sign-in page between light and dark (night: street lights and headlights)
//   Phones and tablets get a lighter version; slow devices (2 cores or less, data saver) and devices without 3D keep the
//   original photo; "reduce motion" shows one still picture; it stops as soon as someone signs in.
// TO REMOVE IT: delete this file (login-// FieldHub — sign-in page city scene (v149). LOOK ONLY: it never touches what is typed, signing in, or any data.
//   The navy panel of the sign-in page shows a calm 3D aerial view of a whole city, drawn in code (three.js):
//   - Main Boulevard with a green median and traffic lights, the Lahore Canal with a one-way Canal Road on each bank
//     and tree-lined banks, secondary roads, hundreds of homes in residential lanes, offices, a hospital, and the
//     Chughtai Lab head office standing on the Main Boulevard with the riders' parking beside it
//   - riders with the Chughtai Lab bag ride out across the city, park at a home, open the big bag, take the small
//     bag, ring the bell, greet ("Assalam-o-Alaikum"), go in, come out, thank, put the small bag back and ride away;
//     the camera glides down to the doorstep for a close look and back up to the whole city
//   - everyday Lahore traffic: cars, motorbikes, rickshaws, vans and buses; everyone keeps left, keeps a safe gap,
//     stops at red lights and gives way at crossings
//   - a sun / moon button (top right) switches the sign-in page between light and dark (night: street lights and headlights)
//   Phones and tablets get a lighter version; slow devices (2 cores or less, data saver) and devices without 3D keep the
//   original photo; "reduce motion" shows one still picture; it stops as soon as someone signs in.
// TO REMOVE IT: delete this file (login-scene.js) on GitHub and its line in index.html; the page works exactly as before.
(function () {
  'use strict';
  if (window.__fhLoginScene) return; window.__fhLoginScene = true;
  // ---------- light / dark on the sign-in page ----------
  const getTheme = () => { try { return localStorage.getItem('fh_theme') === 'dark' ? 'dark' : 'light'; } catch (_e) { return 'light'; } };
  const css = document.createElement('style'); css.id = 'fh-scene-css';
  css.textContent = `
    html:not(.fhs-early) #auth-screen .auth-left.fhs-on{background:#1E2A6E!important}
    #auth-screen .auth-left.fhs-on::before{display:none!important}
    #auth-screen .auth-left.fhs-on::after,html.fhs-early #auth-screen .auth-left::after{opacity:.3}
    #fhs-canvas,#fhs-gl{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block}
    #fhs-gl{display:none;opacity:0;transition:opacity .9s ease}
    #fhs-gl.fhs-ready{opacity:1}
    #auth-screen .auth-left-inner{position:relative;z-index:1}
    #auth-screen .auth-left-inner h1,#auth-screen .auth-left-inner p{text-shadow:0 2px 14px rgba(8,12,40,.55)}
    #fhs-theme{position:absolute;top:16px;right:16px;z-index:5;width:44px;height:44px;border-radius:50%;border:1px solid #dfe3ee;background:#fff;color:#1E2A6E;
      display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(20,28,80,.12);padding:0}
    #fhs-theme svg{width:22px;height:22px;display:block}
    #fhs-theme:focus-visible{outline:3px solid #E0B23B;outline-offset:2px}
    #auth-screen.fhs-dark,#auth-screen.fhs-dark .auth-split{background:#0f1436!important}
    #auth-screen .auth-left.fhs-ui .auth-logo-box{width:118px!important;height:118px!important;padding:12px!important;margin:0 auto 16px!important;border-radius:22px!important;box-shadow:0 10px 28px rgba(0,0,0,.35)!important}
    #auth-screen .auth-left.fhs-ui #auth-tagline{display:inline-block;background:rgba(20,28,80,.78);padding:9px 20px;border-radius:14px;border:1px solid rgba(255,255,255,.16);box-shadow:0 8px 24px rgba(0,0,0,.25);font-size:24px;line-height:1.3;margin:0;text-shadow:none}
    #auth-screen.fhs-dark .auth-left.fhs-ui #auth-tagline{background:rgba(8,12,40,.82);border-color:rgba(224,178,59,.25)}
    #auth-screen .fhs-secure{display:flex!important;align-items:center;gap:6px;font-size:12.5px;color:#5b6690;margin:0 0 14px!important;font-weight:600;letter-spacing:.2px}
    #auth-screen .fhs-secure svg{width:14px;height:14px;flex:none}
    #auth-screen.fhs-dark .fhs-secure{color:#9aa4dd}
    #auth-screen.fhs-dark .auth-right{background:#0f1436!important;color:#e6e9ff}
    #auth-screen.fhs-dark .auth-right :is(.auth-form h2,.auth-form label,.auth-form p:not(.fhd-card p),.auth-switch,.auth-form-sub,.field-hint){color:#dfe5ff!important}
    #auth-screen.fhs-dark .auth-right .auth-form-sub,#auth-screen.fhs-dark .auth-right .field-hint{color:#9aa4dd!important}
    #auth-screen.fhs-dark .auth-right :is(input,select,textarea){background:#171e46!important;border-color:#2b3470!important;color:#e6e9ff!important}
    #auth-screen.fhs-dark .auth-right input::placeholder{color:#7d87c4}
    #auth-screen.fhs-dark .auth-right .password-toggle{color:#8da0ff!important;background:transparent!important}
    #auth-screen.fhs-dark .auth-right a{color:#5fd0c4!important}
    #auth-screen.fhs-dark .auth-form input:focus{border-color:#8da0ff!important;box-shadow:0 0 0 4px rgba(141,160,255,.18)!important}
    #auth-screen.fhs-dark .auth-message{filter:brightness(.92)}
    #auth-screen.fhs-dark #fhs-theme{background:#171e46;border-color:#2b3470;color:#E0B23B;box-shadow:0 4px 14px rgba(0,0,0,.4)}
    #auth-screen .auth-left.fhs-kb{overflow:hidden}
    #fhs-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;opacity:0;transition:opacity .8s ease}
    #fhs-video.fhs-ready{opacity:1}
    #fhs-poster{position:absolute;inset:-5%;z-index:0;pointer-events:none;background:url('login-city.jpg?v=1') center/cover no-repeat;animation:fhsKB 48s ease-in-out infinite alternate;will-change:transform}
    html.fhs-early-dark #fhs-poster{background-image:url('login-city-dark.jpg?v=1')}
    @keyframes fhsKB{from{transform:scale(1.02) translate(0,0)}to{transform:scale(1.14) translate(-2.5%,-1.6%)}}
    @media (prefers-reduced-motion:reduce){#fhs-poster{animation:none}}
    @media (max-width:860px){
      /* phone: a taller window onto the city, a smaller logo, and a tighter form so it all fits without scrolling */
      #auth-screen .auth-left.fhs-ui{min-height:47vh!important;padding:16px 18px 44px!important;align-items:flex-start!important}
      #auth-screen .auth-left.fhs-ui .auth-logo-box{width:52px!important;height:52px!important;padding:5px!important;margin-bottom:7px!important;border-radius:12px!important}
      #auth-screen .auth-left.fhs-ui #auth-tagline{font-size:13.5px!important;padding:4px 10px;border-radius:10px}
      #auth-screen .auth-left.fhs-ui #auth-subtitle{font-size:11px!important;margin-top:5px!important;opacity:.9}
      #auth-screen .auth-left.fhs-ui ~ .auth-right{padding:20px 20px 16px!important;align-items:flex-start!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .auth-form h2{font-size:17px!important;margin-bottom:2px!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .auth-form-sub{font-size:12px!important;margin-bottom:10px!important;line-height:1.35}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .auth-form label{margin-bottom:8px!important;font-size:12.5px!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .auth-form input{padding:9px 12px!important;margin-top:4px!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .field-hint{font-size:10.5px!important;margin-top:2px!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .auth-switch{margin:6px 0!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .btn-primary{margin-top:4px!important}
      #fhs-theme{top:12px;right:12px;width:40px;height:40px;background:rgba(255,255,255,.92)}
      #auth-screen.fhs-dark .auth-right{box-shadow:0 -8px 24px rgba(0,0,0,.35)}}
  `;
  document.head.appendChild(css);
  const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>';
  const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z" fill="currentColor"/></svg>';
  function applyTheme() {
    const scr = document.getElementById('auth-screen'); if (!scr) return;
    const dark = getTheme() === 'dark';
    scr.classList.toggle('fhs-dark', dark);
    document.documentElement.classList.toggle('fhs-early-dark', dark);   // the matching city picture shows while the 3D redraws
    let b = document.getElementById('fhs-theme');
    if (!b) {
      b = document.createElement('button'); b.id = 'fhs-theme'; b.type = 'button';
      b.addEventListener('click', () => {
        try { localStorage.setItem('fh_theme', getTheme() === 'dark' ? 'light' : 'dark'); } catch (_e) {}
        applyTheme(); if (typeof window.fhApplyTheme === 'function') { try { window.fhApplyTheme(); } catch (_e) {} }
        L = null; if (POSTER) posterMode('theme');
      });
      scr.appendChild(b);
    }
    b.innerHTML = dark ? SUN : MOON;
    b.title = dark ? 'Switch to light mode' : 'Switch to dark mode'; b.setAttribute('aria-label', b.title);
  }



  // ---------- helpers ----------
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp01((t - a) / (b - a));
  const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const logo = new Image(); logo.src = 'logo.jpg';
  const logoOk = () => logo.complete && logo.naturalWidth > 0;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // ---------- the city (world units: 4 units = 1 metre; x east, y south) ----------
  // A 10 × 10 grid of blocks: a main boulevard each way with a green median, secondary roads, residential lanes,
  // the Lahore Canal with a one-way Canal Road on each bank, the hospital, offices, and the Chughtai Lab head office
  // facing the main boulevard.
  const S = 320, NB = 10, WX = S * NB, WY = S * NB;
  const MAINX = 5 * S, MAINY = 5 * S;                 // Main Boulevard (north-south) and the cross boulevard (east-west)
  const CANAL = 2 * S, CW = 30, CR_W = CANAL - 64, CR_E = CANAL + 64;   // canal centre, half width, west and east Canal Road
  const RW = { main: 72, sec: 30, canal: 30, lane: 22, drive: 14 };
  const NODES = {}, EDGES = [];   // EDGES: {a, b, type, oneway}
  const key = (x, y) => Math.round(x) + ',' + Math.round(y);
  const node = (x, y) => { const k = key(x, y); if (!NODES[k]) NODES[k] = { k, x, y, out: [], signal: false, occ: new Map() }; return k; };
  function addRoad(pts, type, oneway) { for (let i = 0; i < pts.length - 1; i++) { const a = node(pts[i][0], pts[i][1]), b = node(pts[i + 1][0], pts[i + 1][1]); EDGES.push({ a, b, type, oneway }); NODES[a].out.push({ to: b, type }); if (!oneway) NODES[b].out.push({ to: a, type }); } }
  const COLX = [], ROWY = [];
  for (let i = 0; i <= NB; i++) { if (i !== 2) COLX.push(i * S); ROWY.push(i * S); }
  // which blocks hold what
  const BLOCK = {};   // 'i,j' -> 'res' | 'office' | 'hq' | 'hosp' | 'park'
  for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
    const ci = Math.abs(i + 0.5 - 5), cj = Math.abs(j + 0.5 - 5);
    BLOCK[i + ',' + j] = (i === 1 || i === 2) && (j === 3 || j === 7) ? 'park' : 'res';
  }
  // shopping streets along the boulevards (shops below, flats above), away from the head office's front
  for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) if (((i === 4 || i === 5) && (j <= 2 || j >= 7)) || ((j === 4 || j === 5) && (i <= 1 || i >= 8))) BLOCK[i + ',' + j] = 'market';
  BLOCK['5,5'] = 'hq'; BLOCK['6,4'] = 'hosp'; ['5,4', '6,5', '6,6', '6,3', '7,4', '7,5', '4,4'].forEach((b) => { BLOCK[b] = 'office'; });   // the commercial area: behind the head office and around the hospital
  const LANES = [];   // residential lanes: {y, x0, x1, i, j}
  (function buildGraph() {
    // vertical roads (with lane-end nodes inserted along them)
    const laneYs = []; for (let j = 0; j < NB; j++) laneYs.push(j * S + S / 3, j * S + 2 * S / 3);
    const colStops = (x) => { const ys = ROWY.slice(); for (let j = 0; j < NB; j++) { [j * S + S / 3, j * S + 2 * S / 3].forEach((y) => ys.push(y)); } return ys.sort((a, b) => a - b).map((y) => [x, y]); };
    COLX.forEach((x) => addRoad(colStops(x), x === MAINX ? 'main' : 'sec'));
    // the Canal Road: one way on each bank (west bank southbound, east bank northbound), with lane-end nodes
    const bank = (x) => colStops(x);
    addRoad(bank(CR_W), 'canal', true); addRoad(bank(CR_E).reverse(), 'canal', true);
    // horizontal roads cross everything, bridging the canal
    ROWY.forEach((y) => { const xs = COLX.concat([CR_W, CR_E]).sort((a, b) => a - b).map((x) => [x, y]); addRoad(xs, y === MAINY ? 'main' : 'sec'); });
    // residential lanes run east-west through their blocks
    for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
      if (BLOCK[i + ',' + j] !== 'res') continue;
      const xl = i === 2 ? CR_E : i * S, xr = i === 1 ? CR_W : (i + 1) * S;
      [j * S + S / 3, j * S + 2 * S / 3].forEach((y) => { addRoad([[xl, y], [xr, y]], 'lane'); LANES.push({ y, x0: xl, x1: xr, i, j }); });
    }
    // traffic lights on the two boulevards
    Object.values(NODES).forEach((n) => { if ((n.x === MAINX || n.y === MAINY) && ROWY.includes(n.y) && (COLX.includes(n.x) || n.x === CR_W || n.x === CR_E)) n.signal = true; });
  })();
  Object.values(NODES).forEach((n) => { n.r = 0; EDGES.forEach((e) => { if (e.a === n.k || e.b === n.k) { const o = NODES[e.a === n.k ? e.b : e.a]; if (o.x === n.x) n.rx = Math.max(n.rx || 0, RW[e.type] / 2); else n.ry = Math.max(n.ry || 0, RW[e.type] / 2); } }); n.rx = n.rx || 0; n.ry = n.ry || 0; n.r = Math.max(n.rx, n.ry); });

  // homes along the lanes: two rows, doors facing the lane, a paved apron where the rider parks
  const HOMES = [];
  LANES.forEach((ln, li) => {
    for (let x = ln.x0 + 36; x < ln.x1 - 30; x += 44) {
      [-1, 1].forEach((side) => HOMES.push({ x, lane: ln.y, side, li, cy: ln.y + side * 41, door: [x, ln.y + side * 21], park: [x - 9, ln.y + side * 14] }));
    }
  });
  // the head office faces the Main Boulevard (its front is the west face); riders park on its south forecourt
  const HQ = { x: MAINX + 44, y: MAINY + 52, w: 120, d: 168, H: 195 };   // the tallest building around, so it is the landmark
  HQ.front = [HQ.x, HQ.y + HQ.d / 2];
  HQ.side = [HQ.x + 42, HQ.y + HQ.d];                 // the staff door on the south side, next to the riders' parking
  const LOT = { x: HQ.x, y: HQ.y + HQ.d + 6, w: 150, d: 40 };
  const SPOTS = []; for (let k = 0; k < 8; k++) SPOTS.push([LOT.x + 12 + k * 17, LOT.y + 22]);
  const HQDRIVE = node(LOT.x + 75, (6) * S);   // the forecourt opens onto the road along the block's south side
  (function () { const yk = 6 * S; const xs = Object.values(NODES).filter((n) => n.y === yk && n.x < LOT.x + 75).map((n) => n.x), xe = Object.values(NODES).filter((n) => n.y === yk && n.x > LOT.x + 75).map((n) => n.x);
    const a = key(Math.max(...xs), yk), b = key(Math.min(...xe), yk);
    // split the road so the driveway joins it in the middle
    const ix = EDGES.findIndex((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
    if (ix >= 0) { const e = EDGES[ix]; EDGES.splice(ix, 1); NODES[a].out = NODES[a].out.filter((o) => o.to !== b); NODES[b].out = NODES[b].out.filter((o) => o.to !== a); addRoad([[NODES[a].x, yk], [LOT.x + 75, yk], [NODES[b].x, yk]], e.type); }
    addRoad([[LOT.x + 75, yk], [LOT.x + 75, LOT.y + 22]], 'drive'); })();
  const LOTNODE = key(LOT.x + 75, LOT.y + 22);
  // Chughtai Lab collection points around the city: riders drop samples at the nearest one or at the head office.
  // Each stands on the north edge of a shopping block, facing the road; riders park on the pavement in front.
  function splitH(x, y) {
    const k = key(x, y); if (NODES[k]) return k;
    const e = EDGES.find((q) => { const a = NODES[q.a], b = NODES[q.b]; return a.y === y && b.y === y && Math.min(a.x, b.x) < x && Math.max(a.x, b.x) > x; });
    if (!e) return null;
    const a = NODES[e.a], b = NODES[e.b]; EDGES.splice(EDGES.indexOf(e), 1); a.out = a.out.filter((o) => o.to !== e.b); b.out = b.out.filter((o) => o.to !== e.a);
    addRoad([[a.x, y], [x, y], [b.x, y]], e.type, e.oneway); return k;
  }
  const CENTERS = [[4, 1], [8, 4], [1, 4], [5, 8], [4, 7], [9, 5], [0, 5]].map(([i, j]) => {
    const cx = i * S + S / 2, y0 = j * S, fy = y0 + 36 + (y0 === MAINY ? 22 : 0);   // on a boulevard the pavement starts further back
    return { cx, y0, fy, box: { x: cx - 32, y: fy, w: 64, d: 46, H: 34 }, node: splitH(cx - 16, y0), door: [cx, fy], park: (n) => [cx - 30 + (n % 5) * 9, fy - 11] };
  });
  Object.values(NODES).forEach((n) => { n.rx = 0; n.ry = 0; EDGES.forEach((e) => { if (e.a === n.k || e.b === n.k) { const o = NODES[e.a === n.k ? e.b : e.a]; if (o.x === n.x) n.rx = Math.max(n.rx, RW[e.type] / 2); else n.ry = Math.max(n.ry, RW[e.type] / 2); } }); n.r = Math.max(n.rx, n.ry); });
  NODES[LOTNODE].r = 0; NODES[HQDRIVE].r = 6;

  // ---------- routes and driving lines (traffic keeps LEFT) ----------
  function route(from, to, types) {
    const dist = {}, prev = {}, done = new Set(); dist[from] = 0; const Q = [from];
    while (Q.length) {
      let bi = 0; for (let i = 1; i < Q.length; i++) if (dist[Q[i]] < dist[Q[bi]]) bi = i;
      const u = Q.splice(bi, 1)[0]; if (done.has(u)) continue; done.add(u); if (u === to) break;
      NODES[u].out.forEach((o) => { if (!types.includes(o.type)) return; const v = o.to, w = Math.hypot(NODES[v].x - NODES[u].x, NODES[v].y - NODES[u].y) * (o.type === 'main' || o.type === 'canal' ? 0.8 : o.type === 'lane' ? 1.4 : 1);
        if (dist[v] === undefined || dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; Q.push(v); } });
    }
    if (dist[to] === undefined) return null;
    const out = [to]; while (out[0] !== from) out.unshift(prev[out[0]]); return out;
  }
  const edgeType = (a, b) => { const o = NODES[a].out.find((q) => q.to === b); return o ? o.type : 'lane'; };
  // left offsets: slower traffic and bikes keep to the kerb
  const LANE_OFF = { main: { car: 15, slow: 28 }, sec: { car: 7.5, slow: 9 }, canal: { car: -7, slow: 7 }, lane: { car: 5.5, slow: 5.5 }, drive: { car: 0, slow: 0 } };
  function buildPath(pts, offs) {
    const P = [], u = [], nrm = [];
    for (let i = 0; i < pts.length - 1; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy) || 1; u.push([dx / l, dy / l]); nrm.push([dy / l, -dx / l]); }
    P.push([pts[0][0] + nrm[0][0] * offs[0], pts[0][1] + nrm[0][1] * offs[0]]);
    for (let i = 1; i < pts.length - 1; i++) {
      const a = u[i - 1], b = u[i], dot = a[0] * b[0] + a[1] * b[1], p = pts[i];
      if (dot > 0.95) { P.push([p[0] + nrm[i][0] * offs[i], p[1] + nrm[i][1] * offs[i]]); continue; }
      const C = [p[0] + nrm[i - 1][0] * offs[i - 1] + nrm[i][0] * offs[i], p[1] + nrm[i - 1][1] * offs[i - 1] + nrm[i][1] * offs[i]], R = Math.min(22, 8 + Math.abs(offs[i]));
      const p1 = [C[0] - a[0] * R, C[1] - a[1] * R], p2 = [C[0] + b[0] * R, C[1] + b[1] * R];
      for (let k = 0; k <= 8; k++) { const q = k / 8; P.push([(1 - q) * (1 - q) * p1[0] + 2 * (1 - q) * q * C[0] + q * q * p2[0], (1 - q) * (1 - q) * p1[1] + 2 * (1 - q) * q * C[1] + q * q * p2[1]]); }
    }
    const L = pts.length - 1; P.push([pts[L][0] + nrm[L - 1][0] * offs[L - 1], pts[L][1] + nrm[L - 1][1] * offs[L - 1]]);
    const SS = [0]; for (let i = 1; i < P.length; i++) SS.push(SS[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P, S: SS, len: SS[SS.length - 1], keys: null };
  }
  function at(path, s) {
    s = Math.max(0, Math.min(path.len, s)); let lo = 0, hi = path.S.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path.S[m] <= s) lo = m; else hi = m; }
    const a = path.P[lo], b = path.P[hi], d = (path.S[hi] - path.S[lo]) || 1, k = (s - path.S[lo]) / d;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, hx: (b[0] - a[0]) / d, hy: (b[1] - a[1]) / d };
  }
  function nodePath(keys, kind, pre, post) {
    const pts = keys.map((k) => [NODES[k].x, NODES[k].y]), offs = [];
    for (let i = 0; i < keys.length - 1; i++) offs.push(LANE_OFF[edgeType(keys[i], keys[i + 1])][kind]);
    if (pre) { pts.unshift(pre); offs.unshift(0); }
    if (post) { pts.push(post); offs.push(0); }
    const p = buildPath(pts, offs); p.keys = keys; return p;
  }

  // ---------- the riders' work and the city's traffic ----------
  // Everyone keeps left, keeps a safe gap to whoever is in front, stops at red lights, and only enters a crossing
  // when no one is crossing it the other way.
  const KIND = {
    car: { len: 18, wid: 8, v: 70 }, van: { len: 20, wid: 8.5, v: 62 }, bus: { len: 44, wid: 10, v: 52 }, auto: { len: 12, wid: 6, v: 48 },
    bike: { len: 8, wid: 3, v: 72 }, rider: { len: 8, wid: 3, v: 64 },
  };
  const VISIT = 28.5, DROP = 13.4;
  let agents = [], nextId = 1, spawnT = 0, simT = 0, hr = rng(31);
  const sigGreen = (n, axis, t) => { const ph = ((t + (n.x * 7 + n.y * 3) % 16) % 16); return axis === 'v' ? ph < 7 : ph >= 8 && ph < 15; };
  // where riders start from and bring samples back to: the head office, or the nearest collection point
  const BASES = [{ hq: true, node: LOTNODE, park: (n) => SPOTS[n % SPOTS.length], door: [HQ.side[0], HQ.side[1] + 4], inside: [HQ.side[0], HQ.side[1] - 3], face: [0, -1] }]
    .concat(CENTERS.map((c) => ({ hq: false, c, node: c.node, park: c.park, door: [c.cx, c.fy - 4], inside: [c.cx, c.fy + 3], face: [0, 1] })));
  function homeTrip(a) {
    const B = BASES[a.base], from = B.park(a.spot);
    // a home anywhere in the city, but not absurdly far from where the rider is
    // most visits are in the part of the city the camera is passing over, so there is always someone arriving somewhere
    const hc = hint(), near = hr() < 0.8;
    let h = null; for (let k = 0; k < 60 && !h; k++) { const c = HOMES[Math.floor(hr() * HOMES.length)], d = Math.hypot(c.x - from[0], c.lane - from[1]);
      if (d < 2200 && d > 220 && (!near || Math.hypot(c.x - hc[0], c.lane - hc[1]) < 700)) h = c; }
    if (!h) return false;
    a.home = h; const ln = LANES[h.li];
    // enter the lane from whichever end is reachable, ride to the home, then leave by the far end
    const ends = [key(ln.x0, ln.y), key(ln.x1, ln.y)];
    let best = null;
    ends.forEach((e, k) => { const r = route(B.node, e, ['main', 'sec', 'canal', 'drive']); if (r && (!best || r.length < best.r.length)) best = { r, e, k }; });
    if (!best) return false;
    a.enter = best.k; a.path = nodePath(best.r, 'slow', from, h.park); a.s = 0; a.phase = 'go'; return true;
  }
  function backTrip(a) {
    const h = a.home, ln = LANES[h.li], exitKey = a.enter === 0 ? key(ln.x1, ln.y) : key(ln.x0, ln.y);
    // every other trip goes to the head office; otherwise the nearest collection point
    a.trips = (a.trips || 0) + 1;
    let bi = 0, bd = 1e9; BASES.forEach((B, i) => { const d = Math.hypot(B.door[0] - h.x, B.door[1] - h.lane) - (B.hq ? 350 : 0); if (d < bd) { bd = d; bi = i; } });   // the nearest lab (the head office counts as a little nearer)
    a.base = bi; const B = BASES[bi];
    const r = route(exitKey, B.node, ['main', 'sec', 'canal', 'drive']) || [exitKey, B.node];
    a.path = nodePath(r, 'slow', [h.park[0], ln.y + (a.enter === 0 ? -5.5 : 5.5)], B.park(a.spot)); a.s = 0; a.phase = 'back';
  }
  function addRider(i) {
    const base = i % BASES.length, p = BASES[base].park(i);
    const a = { id: nextId++, kind: 'rider', len: KIND.rider.len, wid: KIND.rider.wid, vmax: KIND.rider.v, v: 0, spot: i, base, phase: 'drop', u: DROP - 1 - i * 4.5, x: p[0], y: p[1], hx: BASES[base].face[0], hy: BASES[base].face[1], moving: false };
    agents.push(a);
  }
  const EDGE_ENDS = () => Object.values(NODES).filter((n) => n.x === 0 || n.y === 0 || n.x === WX || n.y === WY).map((n) => n.k);
  let ENDS = null;
  // everyday traffic is kept busy around where the camera is; far-away vehicles quietly leave
  let ROADN = null, BUSN = null;
  function spawnTraffic(max) {
    if (agents.filter((a) => a.kind !== 'rider').length >= max) return;
    if (!ROADN) { ROADN = Object.values(NODES).filter((n) => n.out.some((o) => o.type === 'main' || o.type === 'sec' || o.type === 'canal')).map((n) => n.k); BUSN = ROADN.filter((k) => NODES[k].out.some((o) => o.type === 'main' || o.type === 'canal')); }
    const roll = hr(); const kind = roll < 0.4 ? 'car' : roll < 0.65 ? 'bike' : roll < 0.84 ? 'auto' : roll < 0.94 ? 'van' : 'bus';
    const pool = kind === 'bus' ? BUSN : ROADN, hc = hint(), pick = (ok) => { for (let k = 0; k < 25; k++) { const c = pool[Math.floor(hr() * pool.length)]; if (ok(NODES[c])) return c; } return null; };
    const from = pick((n) => { const d = Math.hypot(n.x - hc[0], n.y - hc[1]); return d > 420 && d < 1350; }); if (!from) return;
    const F = NODES[from], to = pick((n) => { const d = Math.hypot(n.x - F.x, n.y - F.y); return d > 700 && d < 2400; }); if (!to) return;
    const types = kind === 'bus' ? ['main', 'canal'] : ['main', 'sec', 'canal'];
    const keys = route(from, to, types); if (!keys || keys.length < 3) return;
    const path = nodePath(keys, kind === 'car' || kind === 'van' ? 'car' : 'slow'), st = at(path, 0);
    if (agents.some((o) => Math.hypot(o.x - st.x, o.y - st.y) < 40)) return;
    const K = KIND[kind];
    agents.push({ id: nextId++, kind, len: K.len, wid: K.wid, vmax: K.v * (0.85 + hr() * 0.25), v: K.v * 0.7, path, s: 0, phase: 'go', x: st.x, y: st.y, hx: st.hx, hy: st.hy, ci: Math.floor(hr() * 8), moving: true });
  }
  // the crossing a vehicle is heading into next, and how far it is
  function nextNode(a) {
    const keys = a.path.keys; if (!keys) return null;
    let best = null, bd = 1e9;
    for (const k of keys) { const n = NODES[k], dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy), along = dx * a.hx + dy * a.hy; if (d < 1e-3) continue; if (along > 0.5 * d && along < bd) { bd = along; best = n; } }
    return best ? { n: best, d: bd } : null;
  }
  function step(dt, maxTraffic) {
    simT += dt; spawnT -= dt; if (spawnT <= 0) { spawnTraffic(maxTraffic); spawnT = 0.18; }
    for (const a of agents) {
      if (a.kind === 'rider' && (a.phase === 'visit' || a.phase === 'drop')) {
        a.u += dt; a.moving = false;
        const ready = a.phase === 'visit' ? a.u > VISIT : a.u > DROP;
        if (ready) {   // look both ways before pulling out
          const bn = NODES[BASES[a.base].node], jx = a.phase === 'visit' ? a.x : bn.x, jy = a.phase === 'visit' ? a.y : bn.y;
          const busy = agents.some((o) => o !== a && o.moving && Math.hypot(o.x - jx, o.y - jy) < 50);
          if (busy) a.u -= dt; else if (a.phase === 'visit') backTrip(a); else if (!homeTrip(a)) a.u = 0;
        }
        continue;
      }
      let target = a.vmax;
      if (a.kind === 'rider') { const left = a.path.len - a.s; if (left < 50) target = Math.max(6, a.vmax * left / 50); }
      if (a.ghost > 0) { a.ghost -= dt; target = a.vmax * 0.5; }
      const axis = Math.abs(a.hy) > Math.abs(a.hx) ? 'v' : 'h';
      // crossings: red lights, and nobody crossing the other way
      const nn = nextNode(a);
      if (nn && nn.n.r > 8 && !(a.ghost > 0)) {
        const n = nn.n, rIn = (axis === 'v' ? n.ry : n.rx) + 4, inside = nn.d < rIn;
        if (!inside && nn.d < rIn + 26) {
          let stop = false;
          if (n.signal && !sigGreen(n, axis, simT)) stop = true;
          n.occ.forEach((ax, id) => { if (id !== a.id && ax !== axis) stop = true; });
          if (stop) target = Math.min(target, Math.max(0, (nn.d - rIn - 3) * 2));
          // claim the crossing only when it is free (one at a time decides, so two can never claim it together)
          if (!stop && nn.d < rIn + 6) n.occ.set(a.id, axis);
        }
      }
      if (a.inNode && (!nn || nn.n !== a.inNode)) { a.inNode.occ.delete(a.id); }
      a.inNode = nn && nn.d < (nn.n.r + 10) ? nn.n : null;
      if (a.inNode && !a.inNode.occ.has(a.id) && a.v > 1) a.inNode.occ.set(a.id, axis);
      // a safe gap to whoever is ahead in the same lane
      if (!(a.ghost > 0)) for (const o of agents) {
        if (o === a || (o.kind === 'rider' && (o.phase === 'visit' || o.phase === 'drop'))) continue;
        const rx = o.x - a.x, ry = o.y - a.y, ahead = rx * a.hx + ry * a.hy; if (ahead <= 0 || ahead > 80) continue;
        const lat = Math.abs(rx * a.hy - ry * a.hx), same = a.hx * o.hx + a.hy * o.hy, gap = ahead - (a.len + o.len) / 2;
        if (lat < (a.wid + o.wid) / 2 + 2.5 && same > 0.2) { if (gap < 5) target = 0; else if (gap < 34) target = Math.min(target, o.v * (gap - 5) / 29); }
        else if (same < 0.3 && lat < 14 && gap < 12 && !((a.wait || 0) > 4)) target = 0;   // something across the path: wait (but never forever)
      }
      a.v += Math.max(-140 * dt, Math.min(45 * dt, target - a.v)); if (a.v < 0) a.v = 0;
      a.s += a.v * dt; a.moving = a.v > 1.5;
      const q = at(a.path, a.s); a.x = q.x; a.y = q.y; if (Math.hypot(q.hx, q.hy) > 0.1) { a.hx = q.hx; a.hy = q.hy; }
      if (a.s >= a.path.len - 0.3) {
        if (a.inNode) a.inNode.occ.delete(a.id);
        if (a.kind !== 'rider') a.dead = true;
        else if (a.phase === 'go') { a.phase = 'visit'; a.u = 0; a.moving = false; a.hx = a.enter === 0 ? 1 : -1; a.hy = 0; }
        else { a.phase = 'drop'; a.u = 0; a.moving = false; a.hx = BASES[a.base].face[0]; a.hy = BASES[a.base].face[1]; }
      }
    }
    agents = agents.filter((a) => { if (a.dead) Object.values(NODES).forEach((n) => n.occ.delete(a.id)); return !a.dead; });
    // a vehicle stuck too long in a crossing queue lets go of its claims (no gridlock, ever)
    agents.forEach((a) => { const parked = a.kind === 'rider' && (a.phase === 'visit' || a.phase === 'drop'); a.wait = !parked && a.v < 3 ? (a.wait || 0) + dt : 0; if (a.wait > 9 && a.wait - dt <= 9) Object.values(NODES).forEach((n) => n.occ.delete(a.id));
      // last resort, so nothing is ever stuck on screen: traffic leaves the scene, a rider eases through
      if (a.wait > 16) { if (a.kind === 'rider') { a.ghost = 2.5; a.wait = 0; } else a.dead = true; }
      if (a.kind !== 'rider' && Math.hypot(a.x - CAM.tx, a.y - CAM.tz) > 2500) a.dead = true; });
    // claims left behind by anyone who has moved on are cleared
    const byId = new Map(agents.map((a) => [a.id, a]));
    Object.values(NODES).forEach((n) => { if (!n.occ.size) return; n.occ.forEach((ax, id) => { const o = byId.get(id); if (!o || o.dead || Math.hypot(o.x - n.x, o.y - n.y) > n.r + 34 || (o.wait > 3 && (Math.abs(o.x - n.x) > n.rx + 2 || Math.abs(o.y - n.y) > n.ry + 2))) n.occ.delete(id); }); });
    agents = agents.filter((a) => !a.dead);
  }

  // ---------- the 3D city (three.js, kept in the portal; jsDelivr as a spare) ----------
  const THREE_SRC = ['./three.module.min.js?v=160', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'];
  let G = null, gl = null, threeP = null;
  // A computer with graphics acceleration switched off draws 3D on the processor (very slow): it gets the gentle
  // moving picture instead. (localStorage fh_force3d=1 forces the 3D, for testing.)
  function softwareGL() {
    try { if (localStorage.getItem('fh_force3d') === '1') return false; } catch (_e) {}
    try { const c = document.createElement('canvas'), g = c.getContext('webgl') || c.getContext('experimental-webgl'); if (!g) return false;
      const e = g.getExtension('WEBGL_debug_renderer_info'), r = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL) || '') : '';
      return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r); } catch (_e) { return false; }
  }
  // For computers that cannot draw the 3D smoothly (graphics acceleration off, no 3D, a failure, too slow):
  // a recorded loop of this same city plays instead (a video is decoded by the computer's media chip, so it is smooth
  // everywhere). Data saver / reduced motion: the still picture, gently drifting.
  function vidSrc() { return getTheme() === 'dark' ? 'login-city-dark.mp4?v=1' : 'login-city.mp4?v=1'; }
  function posterMode(why) {
    const left = document.querySelector('#auth-screen .auth-left'); if (!left) return;
    if (raf) cancelAnimationFrame(raf); raf = 0; drop3D(); if (gl) gl.style.display = 'none'; if (ctx) ctx.clearRect(0, 0, 9999, 9999);
    document.documentElement.classList.add('fhs-early'); left.classList.add('fhs-kb');
    if (!POSTER) { try { console.info('FHS sign-in city: recorded loop (' + (why || 'fallback') + ')'); } catch (_e) {} }
    POSTER = true;
    if (!document.getElementById('fhs-poster')) { const d = document.createElement('div'); d.id = 'fhs-poster'; d.setAttribute('aria-hidden', 'true'); left.insertBefore(d, left.firstChild); }
    let saveData = false; try { saveData = !!(navigator.connection && navigator.connection.saveData); } catch (_e) {}
    if (saveData || reduce() || loginStyle() === 'city_still') return;
    let v = document.getElementById('fhs-video');
    if (!v) {
      v = document.createElement('video'); v.id = 'fhs-video'; v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.preload = 'auto';
      v.addEventListener('playing', () => v.classList.add('fhs-ready'));
      // never go blank: if the video ever stops with an error, the last good copy is loaded again
      v.addEventListener('error', () => { v.classList.remove('fhs-ready'); setTimeout(() => { const u = VBLOB[v.dataset.src]; if (u) { v.src = u; const q = v.play(); if (q && q.catch) q.catch(() => {}); } }, 800); });
      const pp = document.getElementById('fhs-poster'); left.insertBefore(v, pp ? pp.nextSibling : left.firstChild);
    }
    const want = vidSrc();
    if (v.dataset.src !== want) {
      v.dataset.src = want;
      // the whole video is downloaded once and played from memory, so it loops perfectly with no waiting on the internet
      const use = (u) => { if (v.dataset.src !== want) return; v.classList.remove('fhs-ready'); v.src = u; const q = v.play(); if (q && q.catch) q.catch(() => {}); };
      if (VBLOB[want]) use(VBLOB[want]);
      else fetch(want).then((r) => { if (!r.ok) throw new Error('video ' + r.status); return r.blob(); }).then((bl) => { VBLOB[want] = URL.createObjectURL(bl); use(VBLOB[want]); }).catch(() => { /* the drifting picture stays */ });
    } else if (v.paused && v.src) { const q = v.play(); if (q && q.catch) q.catch(() => {}); }
  }
  const VBLOB = {};
  let POSTER = false;
  function canWebGL() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (_e) { return false; } }
  function loadThree() { if (!threeP) threeP = (async () => { for (const u of THREE_SRC) { try { const m = await import(u); if (m && m.WebGLRenderer) return m; } catch (_e) { /* next copy */ } } return null; })(); return threeP; }
  function ctex(T, w, h, draw, rep) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }
  function radialTex(T, rgb, soft) { return ctex(T, 64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(soft || 0.35, 'rgba(' + rgb + ',.55)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }); }
  // flat pieces of ground merged into one mesh per material (roads, markings, pavements)
  function QB() {
    const pos = [], uv = [], idx = [];
    return {
      add(x0, z0, x1, z1, y, ru, rv, along) { const i = pos.length / 3; pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
        if (along === 'z') uv.push(0, 0, rv, 0, rv, ru, 0, ru); else uv.push(0, 0, ru, 0, ru, rv, 0, rv); idx.push(i, i + 2, i + 1, i, i + 3, i + 2); },
      mesh(T, mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.receiveShadow = true; return m; },
    };
  }
  const PAL3 = {
    light: { sky: '#2b3266', fog: '#2e3568', hemiS: '#c4cbe6', hemiG: '#3a3c48', hemi: 0.8, sun: '#ffe2c0', sunI: 1.2, land: '#323936', pave: '#545853', road: '#32353e', lane: '#3c3f46', mark: '#c9ccd4', median: '#4b6650', water: '#3d5878', bank: '#465c48',
      roofs: ['#b8ab92', '#a59f94', '#c2b59b', '#9c968c', '#b0a48a'], wall: '#d9d0bd', office: '#9aa0b2', officeRoof: '#7e8292', glassA: '#4d5878', glassB: '#5f6a8a', hosp: '#e4e6ee', hq: '#dcc89c', hqDark: '#a4916a', band: '#2a3a92', glass: '#6688dd',
      tree: '#55755a', tree2: '#62825f', trunk: '#5a4632', tank: '#23263a', lampOn: 0, win: 0, cars: ['#c9ccd6', '#8e96b0', '#e6e6ea', '#6b7698', '#b23a3a', '#2f3550', '#c7a250', '#476a8c'], bus: '#2f7f74', busTop: '#e9ecf2', auto: '#2f7a46', autoTop: '#e2b93b', van: '#e8e8ec',
      grade: 'rgba(20,28,80,.12)', top: 'rgba(20,28,80,' },
    dark: { sky: '#111733', fog: '#141a36', hemiS: '#a3abcc', hemiG: '#2a2d3c', hemi: 1.15, sun: '#c2ccec', sunI: 0.75, land: '#1b1e28', pave: '#2e313b', road: '#20222a', lane: '#282a32', mark: '#c9b06a', median: '#24443a', water: '#1d3b6e', bank: '#24402f',
      roofs: ['#8a8578', '#7f7b80', '#8e8676', '#76747a', '#857e70'], wall: '#a09886', office: '#55649c', officeRoof: '#4a5380', glassA: '#2c3b7c', glassB: '#36488c', hosp: '#b8bcd6', hq: '#cbb68a', hqDark: '#8d7c58', band: '#1f2c78', glass: '#f0c25c',
      tree: '#2f4a3a', tree2: '#385443', trunk: '#3a2e22', tank: '#14172a', lampOn: 1, win: 1, cars: ['#9ea3b8', '#5e6684', '#c4c5cc', '#465074', '#8a2f2f', '#262b44', '#9c8040', '#36506c'], bus: '#24615a', busTop: '#aeb4c6', auto: '#245e38', autoTop: '#b99a33', van: '#bfc0c8',
      grade: 'rgba(6,9,32,.10)', top: 'rgba(6,9,32,' },
  };
  function windowTex(T, kind, lit, q) {
    return ctex(T, 128, 128, (c, w, h) => {
      const r = rng(kind.length * 13 + (lit ? 5 : 0));
      if (kind === 'office') { c.fillStyle = lit ? '#000' : q.office; c.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 32) for (let x = 4; x < w; x += 21) { c.fillStyle = lit ? (r() < 0.36 ? '#ffd78a' : '#000') : (r() < 0.5 ? q.glassA : q.glassB); c.fillRect(x, y, 17, 21); } }
      else if (kind === 'hosp') { c.fillStyle = lit ? '#000' : q.hosp; c.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 32) for (let x = 6; x < w; x += 25) { c.fillStyle = lit ? (r() < 0.6 ? '#fff0c8' : '#000') : '#5d70b5'; c.fillRect(x, y, 15, 14); } }
      else { c.fillStyle = lit ? '#000' : q.wall; c.fillRect(0, 0, w, h); for (let y = 16; y < h; y += 64) for (let x = 14; x < w; x += 64) { c.fillStyle = lit ? (r() < 0.45 ? '#ffc96b' : '#000') : '#4f5c8c'; c.fillRect(x, y, 22, 28); if (!lit) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 2, y + 28, 26, 3); } } }
    }, true);
  }
  // plastered house fronts: windows with frames, a sunshade over each, a little weathering (2 x 2 windows per tile)
  function houseTex(T, lit, q) {
    return ctex(T, 256, 256, (c, w, h) => {
      const r = rng(lit ? 77 : 41);
      c.fillStyle = lit ? '#000' : '#f2eee6'; c.fillRect(0, 0, w, h);
      if (!lit) { for (let k = 0; k < 500; k++) { c.fillStyle = 'rgba(90,80,60,' + (r() * 0.05) + ')'; c.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 6); } c.fillStyle = 'rgba(0,0,0,.06)'; c.fillRect(0, h / 2 - 3, w, 3); c.fillRect(0, h - 3, w, 3); }
      for (let fy = 0; fy < 2; fy++) for (let fx = 0; fx < 2; fx++) {
        const x = fx * 128 + 36, y = fy * 128 + 36, ww = 56, wh = 62;
        if (lit) { c.fillStyle = r() < 0.5 ? '#ffcf7a' : '#000'; c.fillRect(x + 6, y + 6, ww - 12, wh - 12); continue; }
        c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - 6, y - 14, ww + 12, 10);            // sunshade shadow
        c.fillStyle = '#d8d2c6'; c.fillRect(x - 8, y - 18, ww + 16, 6);                      // the sunshade
        c.fillStyle = '#6b5a48'; c.fillRect(x, y, ww, wh);                                     // frame
        c.fillStyle = r() < 0.5 ? '#5e6f96' : '#6f7fa3'; c.fillRect(x + 5, y + 5, ww - 10, wh - 10);   // glass
        c.fillStyle = '#6b5a48'; c.fillRect(x + ww / 2 - 2, y, 4, wh); c.fillRect(x, y + wh / 2 - 2, ww, 4);
        c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 7, y + 7, 10, wh - 14);
        c.fillStyle = '#cfc8bb'; c.fillRect(x - 4, y + wh, ww + 8, 5);                        // sill
      }
    }, true);
  }
  // shops below, flats above: shutters, signboards, awnings
  function shopTex(T, lit, q) {
    return ctex(T, 256, 256, (c, w, h) => {
      const r = rng(lit ? 9 : 5), signs = ['#c8402f', '#2f6cf0', '#2f8f5a', '#e0a020', '#7a3fb0', '#d0662a'];
      c.fillStyle = lit ? '#000' : '#ebe4d6'; c.fillRect(0, 0, w, h);
      for (let fl = 0; fl < 2; fl++) for (let k = 0; k < 3; k++) { const x = 14 + k * 82, y = 14 + fl * 72;
        if (lit) { c.fillStyle = r() < 0.55 ? '#ffd27c' : '#000'; c.fillRect(x + 6, y + 6, 50, 40); continue; }
        c.fillStyle = '#d6cdbd'; c.fillRect(x - 4, y - 6, 66, 5); c.fillStyle = '#5d6c92'; c.fillRect(x, y, 58, 48); c.fillStyle = '#e9e2d4'; c.fillRect(x + 27, y, 4, 48); }
      // ground floor: a signboard over each of two shops, shutters / lit shop fronts
      for (let k = 0; k < 2; k++) { const x = 6 + k * 126;
        c.fillStyle = signs[Math.floor(r() * signs.length)]; c.fillRect(x, 160, 118, 26);
        c.fillStyle = 'rgba(255,255,255,.85)'; for (let t = 0; t < 5; t++) c.fillRect(x + 12 + t * 20, 168, 12, 8);
        c.fillStyle = lit ? '#ffe0a0' : (r() < 0.5 ? '#8a8f9c' : '#4b5676'); c.fillRect(x + 4, 190, 110, 64);
        if (!lit) { c.fillStyle = 'rgba(0,0,0,.12)'; for (let yy = 192; yy < 254; yy += 5) c.fillRect(x + 4, yy, 110, 1); } }
    }, true);
  }
  // boxes merged into one shape: group 0 = walls with the facade picture, group 1 = plain (roof, parapet, slabs)
  function mergeBoxes(T, parts) {
    const pos = [], nor = [], uv = [], ia = [], ib = []; let base = 0;
    parts.forEach((pt) => {
      const [w, h, d] = pt.s, g = new T.BoxGeometry(w, h, d), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index.array;
      for (let i = 0; i < P.count; i++) { const f = Math.floor(i / 4), side = f !== 2 && f !== 3;
        pos.push(P.getX(i) + pt.p[0], P.getY(i) + pt.p[1], P.getZ(i) + pt.p[2]); nor.push(N.getX(i), N.getY(i), N.getZ(i));
        uv.push(U.getX(i) * (side ? (f < 2 ? d : w) / (pt.tu || 34) : 1), U.getY(i) * (side ? h / (pt.tv || 22) : 1)); }
      for (let f = 0; f < 6; f++) { const arr = (f !== 2 && f !== 3 && !pt.plain) ? ia : ib; for (let k = f * 6; k < f * 6 + 6; k++) arr.push(I[k] + base); }
      base += P.count; g.dispose();
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(ia.concat(ib)); geo.addGroup(0, ia.length, 0); geo.addGroup(ia.length, ib.length, 1); return geo;
  }
  const parapet = (w, d, y, hgt) => [{ s: [w, hgt, 1], p: [0, y, d / 2 - 0.5], plain: true }, { s: [w, hgt, 1], p: [0, y, -d / 2 + 0.5], plain: true }, { s: [1, hgt, d - 2], p: [w / 2 - 0.5, y, 0], plain: true }, { s: [1, hgt, d - 2], p: [-w / 2 + 0.5, y, 0], plain: true }];
  // three kinds of Lahore house (front = +z, towards the lane) and a shop-house; [parts, roof height]
  const HOUSE = [
    [[{ s: [34, 22, 32], p: [0, 11, 0] }, ...parapet(34, 32, 23.4, 2.8), { s: [11, 8, 10], p: [-9, 26, -8], plain: true }, { s: [32, 0.6, 2.4], p: [0, 10.6, 17.2], plain: true }], 22],
    [[{ s: [30, 33, 32], p: [0, 16.5, 0] }, ...parapet(30, 32, 34.4, 2.8), { s: [10, 8, 10], p: [8, 37, -8], plain: true },
      { s: [22, 0.8, 4.4], p: [-2, 11, 18.2], plain: true }, { s: [22, 0.8, 4.4], p: [-2, 22, 18.2], plain: true }, { s: [22, 2.8, 0.4], p: [-2, 12.8, 20.2], plain: true }, { s: [22, 2.8, 0.4], p: [-2, 23.8, 20.2], plain: true }], 33],
    [[{ s: [36, 12, 32], p: [0, 6, 0] }, ...parapet(36, 32, 13.2, 2.4), { s: [13, 0.8, 7], p: [10, 9.6, 19.5], plain: true }, { s: [0.9, 9.4, 0.9], p: [4.5, 4.7, 22.4], plain: true }, { s: [0.9, 9.4, 0.9], p: [15.5, 4.7, 22.4], plain: true }], 12],
  ];
  const SHOP = [[{ s: [30, 33, 30], p: [0, 16.5, 0], tu: 30, tv: 33 }, ...parapet(30, 30, 34.4, 2.6), { s: [28, 0.7, 4], p: [0, 11.4, 17], plain: true }], 33];
  const WALLS = { light: ['#d9d0bf', '#dcc6b6', '#d4cba8', '#dedad2', '#c6cdbd', '#d6bca8', '#cbc6bd', '#d2bb98', '#c3cad2'], dark: ['#b8ae9a', '#bba190', '#b2a888', '#c2bfb8', '#a3ad9a', '#b8987e', '#a8a29a', '#b0946c', '#9ea8b2'] };
  // big instanced meshes are cut into tiles, so whatever is outside the camera's view is skipped (much faster)
  function splitInstances(T, scene) {
    const TILE = 900, M = new T.Matrix4(), C = new T.Color(), todo = [];
    scene.traverse((o) => { if (o.isInstancedMesh && o.count > 240 && !o.userData.noSplit) todo.push(o); });
    todo.forEach((o) => {
      const groups = new Map();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const k = Math.floor(M.elements[12] / TILE) + ',' + Math.floor(M.elements[14] / TILE); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
      groups.forEach((ids) => {
        const m = new T.InstancedMesh(o.geometry, o.material, ids.length);
        ids.forEach((id, j) => { o.getMatrixAt(id, M); m.setMatrixAt(j, M); if (o.instanceColor) { o.getColorAt(id, C); m.setColorAt(j, C); } });
        m.renderOrder = o.renderOrder; m.computeBoundingSphere(); o.parent.add(m);
      });
      o.parent.remove(o);
    });
  }
  // a vehicle made of many little parts is baked into one shape (one draw instead of dozens); shapes are shared
  const BAKED = new Map();
  function bakeParts(T, root, skip) {
    root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(), rel = new T.Matrix4(), list = [];
    const blocked = (o) => { for (let p = o; p && p !== root; p = p.parent) if (skip && skip.has(p)) return true; return false; };
    root.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.material.map && !o.material.transparent && !blocked(o)) list.push(o); });
    if (!list.length) return null;
    const pos = [], nor = [], col = [];
    list.forEach((o) => {
      rel.multiplyMatrices(inv, o.matrixWorld); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(rel);
      const P = g.attributes.position, N = g.attributes.normal, c = o.material.color;
      for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c.r, c.g, c.b); }
      g.dispose(); o.parent.remove(o);
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.computeBoundingSphere(); return geo;
  }
  let BAKEMAT = null;
  function bakedMesh(T, geo) { if (!BAKEMAT) BAKEMAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 }); return new T.Mesh(geo, BAKEMAT); }
  function scaleUV(geo, w, h, d, tile) { const uv = geo.attributes.uv; for (let f = 0; f < 6; f++) { if (f === 2 || f === 3) continue; const sx = (f < 2 ? d : w) / tile, sy = h / tile; for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); } uv.needsUpdate = true; }

  function build3D(T, L, dark) {
    const q = PAL3[dark ? 'dark' : 'light'];
    const renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25) * (Q.scale || 1)); renderer.setSize(L.W, L.H, false);
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = dark ? 1.0 : 0.8;
    const shadows = false; renderer.shadowMap.enabled = false;   // v146: no shadow pass (it doubled the work and made slower computers stutter) renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(); scene.background = new T.Color(q.sky); scene.fog = new T.Fog(q.fog, 900, 3400);   // a soft haze: the city fades into the distance
    const camera = new T.PerspectiveCamera(38, L.W / L.H, 2, 4200);
    scene.add(new T.HemisphereLight(q.hemiS, q.hemiG, q.hemi)); const fill = new T.DirectionalLight(dark ? '#9fb0ff' : '#fff1de', dark ? 0.55 : 0.6); scene.add(fill, fill.target);
    const sun = new T.DirectionalLight(q.sun, q.sunI); scene.add(sun, sun.target);
    if (shadows) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.8; }
    const M = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.9 }, o));
    // ground, pavements, roads, markings
    const land = new T.Mesh(new T.PlaneGeometry(30000, 30000), M({ color: q.land, roughness: 1 })); land.rotation.x = -Math.PI / 2; land.position.set(WX / 2, -0.4, WY / 2); land.receiveShadow = true; scene.add(land);
    const pave = QB(), asph = QB(), lanes = QB(), dash = QB(), solid = QB(), med = QB(), kerb = QB(), zeb = QB(), water = QB(), bank = QB();
    for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
      const x0 = i === 2 ? CR_E + 15 : i * S + (i * S === MAINX ? 36 : 15), x1 = i === 1 ? CR_W - 15 : (i + 1) * S - ((i + 1) * S === MAINX ? 36 : 15);
      const z0 = j * S + (j * S === MAINY ? 36 : 15), z1 = (j + 1) * S - ((j + 1) * S === MAINY ? 36 : 15);
      pave.add(x0, z0, x1, z1, 0.05, (x1 - x0) / 40, (z1 - z0) / 40);
    }
    // the city carries on past the streets the riders use: more neighbourhoods all the way to the horizon
    const XT = L.phone ? 3 : 4, E0 = -XT * S, E1 = WX + XT * S, EXTH = [];
    water.add(CANAL - CW, E0, CANAL + CW, E1, -0.6, 1, (E1 - E0) / 120, 'z');
    bank.add(CR_W + 15, E0, CANAL - CW, E1, 0.02, 1, 1); bank.add(CANAL + CW, E0, CR_E - 15, E1, 0.02, 1, 1);
    for (let i = -XT; i < NB + XT; i++) for (let j = -XT; j < NB + XT; j++) {
      if (i >= 0 && i < NB && j >= 0 && j < NB) continue;
      const x0 = i === 2 ? CR_E + 15 : i * S + 15, x1 = i === 1 ? CR_W - 15 : (i + 1) * S - 15, z0 = j * S + 15, z1 = (j + 1) * S - 15;
      pave.add(x0, z0, x1, z1, 0.05, (x1 - x0) / 40, (z1 - z0) / 40);
      [j * S + S / 3, j * S + 2 * S / 3].forEach((ly) => { lanes.add(x0 - 15, ly - 11, x1 + 15, ly + 11, 0.12, 1, 1);
        for (let x = x0 + 21; x < x1 - 15; x += 44) [-1, 1].forEach((sd) => EXTH.push({ x, cy: ly + sd * 41, side: sd })); });
    }
    const roadAt = (c, w, along, lo, hi) => { if (along === 'x') asph.add(lo, c - w / 2, hi, c + w / 2, 0.1, (hi - lo) / 30, w / 30); else asph.add(c - w / 2, lo, c + w / 2, hi, 0.1, w / 30, (hi - lo) / 30, 'z'); };
    for (let j = -XT; j <= NB + XT; j++) { const y = j * S, w = y === MAINY ? 72 : 30; if (j < 0 || j > NB) roadAt(y, w, 'x', E0, E1); else { roadAt(y, w, 'x', E0, -w / 2); roadAt(y, w, 'x', WX + w / 2, E1); } }
    COLX.concat([CR_W, CR_E]).concat(Array.from({ length: XT }, (_, k) => -(k + 1) * S)).concat(Array.from({ length: XT }, (_, k) => WX + (k + 1) * S)).forEach((x) => {
      const w = x === MAINX ? 72 : 30; if (x < 0 || x > WX) roadAt(x, w, 'z', E0, E1); else { roadAt(x, w, 'z', E0, -w / 2); roadAt(x, w, 'z', WY + w / 2, E1); } });
    const NR = (k) => NODES[k];
    EDGES.forEach((e) => {
      const a = NR(e.a), b = NR(e.b), w = RW[e.type], vert = a.x === b.x;
      const lo = vert ? Math.min(a.y, b.y) : Math.min(a.x, b.x), hi = vert ? Math.max(a.y, b.y) : Math.max(a.x, b.x), c = vert ? a.x : a.y;
      const ra = vert ? (a.y < b.y ? a : b).ry : (a.x < b.x ? a : b).rx, rb = vert ? (a.y < b.y ? b : a).ry : (a.x < b.x ? b : a).rx;
      const Q = e.type === 'lane' || e.type === 'drive' ? lanes : asph, y = e.type === 'lane' || e.type === 'drive' ? 0.12 : 0.1;
      const ext = (e.type === 'lane' || e.type === 'drive') ? 0 : w / 2;
      if (vert) Q.add(c - w / 2, lo - ext, c + w / 2, hi + ext, y, w / 30, (hi - lo) / 30, 'z'); else Q.add(lo - ext, c - w / 2, hi + ext, c + w / 2, y, (hi - lo) / 30, w / 30);
      const m0 = lo + Math.max(ra, 6) + 6, m1 = hi - Math.max(rb, 6) - 6; if (m1 - m0 < 10 || e.type === 'lane' || e.type === 'drive') return;
      const line = (off, wd, Qm, rep) => { if (vert) Qm.add(c + off - wd / 2, m0, c + off + wd / 2, m1, 0.18, 1, (m1 - m0) / rep, 'z'); else Qm.add(m0, c + off - wd / 2, m1, c + off + wd / 2, 0.18, (m1 - m0) / rep, 1); };
      if (e.type === 'main') { line(0, 8, med, 40); line(-4.5, 1.2, kerb, 6); line(4.5, 1.2, kerb, 6); line(-21, 0.9, dash, 20); line(21, 0.9, dash, 20); line(-34, 0.7, solid, 20); line(34, 0.7, solid, 20); }
      else { line(0, 0.9, dash, 20); line(-14, 0.6, solid, 20); line(14, 0.6, solid, 20); }
    });
    Object.values(NODES).forEach((n) => { if (!n.signal) return; [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => { const rx = n.rx || 15, ry = n.ry || 15;
      if (dx === 0) zeb.add(n.x - rx, n.y + dy * (ry + 2) - (dy > 0 ? 0 : 9), n.x + rx, n.y + dy * (ry + 2) + (dy > 0 ? 9 : 0), 0.2, rx / 3, 1); else zeb.add(n.x + dx * (rx + 2) - (dx > 0 ? 0 : 9), n.y - ry, n.x + dx * (rx + 2) + (dx > 0 ? 9 : 0), n.y + ry, 0.2, 1, ry / 3, 'z'); }); });
    const asphT = ctex(T, 128, 128, (c, w, h) => { c.fillStyle = q.road; c.fillRect(0, 0, w, h); const r = rng(3); for (let k = 0; k < 900; k++) { c.fillStyle = 'rgba(255,255,255,' + (r() * 0.05) + ')'; c.fillRect(r() * w, r() * h, 1.5, 1.5); } }, true);
    const paveT = ctex(T, 128, 128, (c, w, h) => { c.fillStyle = q.pave; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < w; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, h); c.moveTo(0, k); c.lineTo(w, k); c.stroke(); } }, true);
    const dashT = ctex(T, 16, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = q.mark; c.fillRect(0, 0, w, h * 0.5); }, true);
    const kerbT = ctex(T, 16, 32, (c, w, h) => { c.fillStyle = '#f0c63b'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#1a1a1a'; c.fillRect(0, h / 2, w, h / 2); }, true);
    const zebT = ctex(T, 32, 16, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = q.mark; c.fillRect(0, 0, w * 0.5, h); }, true);
    const waterT = ctex(T, 128, 128, (c, w, h) => { c.fillStyle = q.water; c.fillRect(0, 0, w, h); const r = rng(8); for (let k = 0; k < 60; k++) { c.fillStyle = 'rgba(255,255,255,' + (0.04 + r() * 0.07) + ')'; c.fillRect(r() * w, r() * h, 8 + r() * 26, 1.5); } }, true);
    scene.add(pave.mesh(T, M({ map: paveT })), asph.mesh(T, M({ map: asphT })), lanes.mesh(T, M({ color: q.lane })), bank.mesh(T, M({ color: q.bank })));
    const tm = (map, o) => M(Object.assign({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }, o || {}));
    scene.add(dash.mesh(T, tm(dashT)), solid.mesh(T, M({ color: q.mark, polygonOffset: true, polygonOffsetFactor: -2 })), med.mesh(T, M({ color: q.median })), kerb.mesh(T, M({ map: kerbT, polygonOffset: true, polygonOffsetFactor: -3 })), zeb.mesh(T, tm(zebT)));
    const waterMesh = water.mesh(T, M({ map: waterT, roughness: 0.25, metalness: 0.15 })); scene.add(waterMesh);
    // buildings
    const homeWin = windowTex(T, 'home', false, q), offWin = windowTex(T, 'office', false, q), hospWin = windowTex(T, 'hosp', false, q);
    const lit = (base, kind) => { if (!q.win) return base; base.emissive = new T.Color('#ffffff'); base.emissiveMap = windowTex(T, kind, true, q); base.emissiveIntensity = 0.75; return base; };
    const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V3 = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), YAX = new T.Vector3(0, 1, 0), col = new T.Color(), r = rng(21);
    const facadeMat = (tex, litTex) => { const m = M({ map: tex, roughness: 0.92 }); if (litTex) { m.emissive = new T.Color('#ffffff'); m.emissiveMap = litTex; m.emissiveIntensity = 0.85; } return m; };
    const hMat = [facadeMat(houseTex(T, false, q), q.win ? houseTex(T, true, q) : null), M({ color: '#f4f0e8', roughness: 0.95 })];
    const sMat = [facadeMat(shopTex(T, false, q), q.win ? shopTex(T, true, q) : null), M({ color: '#efe9de', roughness: 0.95 })];
    const walls = WALLS[dark ? 'dark' : 'light'];
    // every home, its style, colour and roof tank
    const ALLH = HOMES.concat(EXTH), lists = [[], [], []], tankAt = [];
    const gardens = [];
    ALLH.forEach((h, i) => { const k = r(), st = k < 0.46 ? 0 : k < 0.74 ? 1 : 2; h.style = st; h.jx = (r() - 0.5) * 4; h.sy = 0.88 + r() * 0.3;
      if (h.li === undefined && r() < 0.1) { gardens.push(h); return; }   // an empty plot: a garden with trees
      lists[st].push(h); tankAt.push([h, st]); });
    const SC = new T.Vector3(); const place = (m, i, x, z, rot, sy) => { Q4.setFromAxisAngle(YAX, rot); M4.compose(V3.set(x, 0, z), Q4, SC.set(1, sy || 1, 1)); m.setMatrixAt(i, M4); };
    HOUSE.forEach(([parts], st) => { const L2 = lists[st]; if (!L2.length) return; const m = new T.InstancedMesh(mergeBoxes(T, parts), hMat, L2.length);
      L2.forEach((h, i) => { place(m, i, h.x + (h.li === undefined ? h.jx : 0), h.cy, h.side > 0 ? Math.PI : 0, h.sy); m.setColorAt(i, col.set(walls[(i * 7 + st * 3) % walls.length])); });
      m.castShadow = shadows; m.receiveShadow = shadows; scene.add(m); });
    // every house has its front door (and a step) facing the lane; a visited house swaps in a door that opens
    const housed = lists[0].concat(lists[1], lists[2]).filter((h) => h.li !== undefined);   // doors on the city's own streets (the far suburbs are too small to see them)
    const dGeo = new T.BoxGeometry(4.8, 8.8, 0.6), dFrame = new T.BoxGeometry(6.2, 9.8, 0.3), dStep = new T.BoxGeometry(7, 0.8, 2.2);
    const doorsI = new T.InstancedMesh(dGeo, M({ color: dark ? '#5a3e26' : '#6e4b2c', roughness: 0.7 }), housed.length), framesI = new T.InstancedMesh(dFrame, M({ color: dark ? '#6a6458' : '#cfc7b8' }), housed.length), stepsI = new T.InstancedMesh(dStep, M({ color: dark ? '#55534e' : '#bdb6a8' }), housed.length);
    housed.forEach((h, i) => { const x = h.x + (h.li === undefined ? h.jx : 0), f = h.cy - h.side * 16; h.dIdx = i;
      M4.makeTranslation(x, 4.4, f - h.side * 0.32); doorsI.setMatrixAt(i, M4); M4.makeTranslation(x, 4.9, f - h.side * 0.16); framesI.setMatrixAt(i, M4); M4.makeTranslation(x, 0.4, f - h.side * 1.1); stepsI.setMatrixAt(i, M4); });
    [doorsI, framesI, stepsI].forEach((m) => { m.userData.noSplit = true; scene.add(m); });
    // shopping streets: shop-houses round the edge of each market block, facing the roads
    const shops = [];
    for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
      if (BLOCK[i + ',' + j] !== 'market') continue;
      const ex0 = (i === 2 ? CR_E + 15 : i * S + (i * S === MAINX ? 36 : 15)) + 24, ex1 = (i === 1 ? CR_W - 15 : (i + 1) * S - ((i + 1) * S === MAINX ? 36 : 15)) - 24;
      const ez0 = j * S + (j * S === MAINY ? 36 : 15) + 24, ez1 = (j + 1) * S - ((j + 1) * S === MAINY ? 36 : 15) - 24;
      const ctr = CENTERS.find((c) => c.cx > i * S && c.cx < (i + 1) * S && c.y0 === j * S);
      for (let x = ex0 + 16; x <= ex1 - 16; x += 32) { if (!ctr || Math.abs(x - ctr.cx) > 52) shops.push([x, ez0 - 2, Math.PI]); shops.push([x, ez1 + 2, 0]); }
      for (let z = ez0 + 46; z <= ez1 - 46; z += 32) { shops.push([ex0 - 2, z, -Math.PI / 2]); shops.push([ex1 + 2, z, Math.PI / 2]); }
      const mz = (ez0 + ez1) / 2; for (let x = ex0 + 52; x <= ex1 - 52; x += 32) { shops.push([x, mz - 16, Math.PI]); shops.push([x, mz + 16, 0]); }   // a back row too, so no block stands empty
    }
    if (shops.length) { const m = new T.InstancedMesh(mergeBoxes(T, SHOP[0]), sMat, shops.length); shops.forEach((sp, i) => { place(m, i, sp[0], sp[1], sp[2]); m.setColorAt(i, col.set(walls[(i * 5) % walls.length])); }); m.castShadow = shadows; m.receiveShadow = shadows; scene.add(m); }
    const tanks = new T.InstancedMesh(new T.CylinderGeometry(1.9, 1.9, 3.4, 8), M({ color: q.tank, roughness: 0.6 }), tankAt.length);
    tankAt.forEach(([h, st], i) => { const ht = HOUSE[st][1], f = h.side > 0 ? -1 : 1; M4.makeTranslation(h.x + 8 * f, ht * h.sy + 3.2, h.cy - 8 * f); tanks.setMatrixAt(i, M4); });
    tanks.castShadow = shadows; scene.add(tanks);
    const trees = [];
    const offSide = lit(M({ map: offWin, roughness: 0.4, metalness: 0.2 }), 'office'), offRoof = M({ color: q.officeRoof }); if (offSide.emissiveMap) offSide.emissiveIntensity = 0.45;
    const podMat = M({ color: dark ? '#7a7f96' : '#c9cbd4', roughness: 0.8 });
    const office = (x, z, w, d, h) => { const pod = new T.Mesh(new T.BoxGeometry(w + 10, 12, d + 10), podMat); pod.position.set(x + w / 2, 6, z + d / 2); pod.receiveShadow = shadows; scene.add(pod);
      const g = new T.BoxGeometry(w, h, d); scaleUV(g, w, h, d, 20); const m = new T.Mesh(g, [offSide, offSide, offRoof, offRoof, offSide, offSide]); m.position.set(x + w / 2, h / 2, z + d / 2); m.castShadow = shadows; m.receiveShadow = shadows; scene.add(m);
      if (h > 120) { const top = new T.Mesh(new T.BoxGeometry(w * 0.4, 12, d * 0.35), M({ color: q.officeRoof })); top.position.set(x + w * 0.6, h + 6, z + d * 0.4); scene.add(top); } };
    for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
      const kind = BLOCK[i + ',' + j], x0 = i * S + 30, z0 = j * S + 30, x1 = (i + 1) * S - 30, z1 = (j + 1) * S - 30, rr2 = rng(i * 31 + j * 7);
      if (kind === 'office') { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const w = 90 + rr2() * 30, d = 90 + rr2() * 30; office(x0 + a * 135 + 4, z0 + b * 135 + 4, w, d, 40 + rr2() * 95); } }
      else if (kind === 'park') { for (let k = 0; k < 40; k++) trees.push([x0 + rr2() * (x1 - x0), z0 + rr2() * (z1 - z0), 7 + rr2() * 5]); }
      else if (kind === 'hosp') {
        const g = new T.BoxGeometry(220, 70, 140); scaleUV(g, 220, 70, 140, 22); const hm = lit(M({ map: hospWin, roughness: 0.7 }), 'hosp');
        const m = new T.Mesh(g, [hm, hm, M({ color: q.hosp }), hm, hm, hm]); m.position.set(x0 + 130, 35, z0 + 100); m.castShadow = shadows; scene.add(m);
        const sign = ctex(T, 512, 128, (c, w, h) => { c.fillStyle = '#2d48c0'; rr(c, 0, 0, w, h, 18); c.fill(); c.fillStyle = '#fff'; c.font = '700 74px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HOSPITAL', w / 2 + 40, h / 2 + 4);
          c.fillRect(46, 38, 52, 18); c.fillRect(63, 21, 18, 52); });
        const sp = new T.Mesh(new T.PlaneGeometry(90, 22), new T.MeshBasicMaterial({ map: sign })); sp.position.set(x0 + 130, 58, z0 + 170.6); scene.add(sp);
        office(x0 + 10, z0 + 200, 100, 50, 60); office(x0 + 140, z0 + 205, 100, 45, 90);
      }
    }
    // the canal's banks are thick with trees, as on Canal Road; trees line the boulevards and the homes' gardens
    for (let z = E0; z < E1; z += 16) { trees.push([CR_W + 22 + (z % 3), z, 8]); trees.push([CANAL - CW - 6, z + 8, 7]); trees.push([CANAL + CW + 6, z, 7]); trees.push([CR_E - 22, z + 8, 8]); }
    for (let v = 40; v < WX; v += 34) { if (Math.abs(v - MAINY) > 60) trees.push([MAINX, v, 5]); if (Math.abs(v - MAINX) > 60) trees.push([v, MAINY, 5]); }
    const tr = rng(5);
    ALLH.forEach((h) => { if (tr() < (L.phone ? 0.45 : 0.75)) trees.push([h.x + 22, h.cy - h.side * 19, 4.5 + tr() * 2.5]); });   // street trees between the houses
    gardens.forEach((h) => { for (let k = 0; k < 3; k++) trees.push([h.x + (tr() - 0.5) * 26, h.cy + (tr() - 0.5) * 26, 5 + tr() * 3]); });
    const trunk = new T.InstancedMesh(new T.CylinderGeometry(0.7, 1, 7, 5), M({ color: q.trunk }), trees.length), crown = new T.InstancedMesh(new T.IcosahedronGeometry(1, L.phone ? 0 : 1), M({ color: q.tree, flatShading: true }), trees.length);
    trees.forEach((t, i) => { M4.makeTranslation(t[0], 3.5, t[1]); trunk.setMatrixAt(i, M4); M4.makeScale(t[2], t[2] * 0.9, t[2]); M4.setPosition(t[0], 6 + t[2] * 0.8, t[1]); crown.setMatrixAt(i, M4); crown.setColorAt(i, col.set(i % 3 ? q.tree : q.tree2)); });
    crown.castShadow = shadows; scene.add(trunk, crown);
    G = { sdoors: [] };   // filled in below; the full G is set at the end
    buildHQ(T, scene, q, shadows, lit);
    CENTERS.forEach((c) => buildCenter(T, scene, q, shadows, c));
    // bridge railings where roads cross the canal
    ROWY.forEach((y) => { [-1, 1].forEach((s) => { const rail = new T.Mesh(new T.BoxGeometry(CR_E - CR_W - 30, 3, 1.2), M({ color: '#c8ccd8' })); rail.position.set(CANAL, 1.5, y + s * (y === MAINY ? 37 : 16)); scene.add(rail); }); });
    // street lamps, and at night the pools of light they throw on the road
    const lamps = []; EDGES.forEach((e) => { if (e.type === 'lane' || e.type === 'drive' || e.type === 'sec') return; const a = NR(e.a), b = NR(e.b), l = Math.hypot(b.x - a.x, b.y - a.y);
      for (let s = 40; s < l - 20; s += 80) { const x = a.x + (b.x - a.x) * s / l, y = a.y + (b.y - a.y) * s / l, vert = a.x === b.x, off = RW[e.type] / 2 + 3; lamps.push(vert ? [x - off, y, 1] : [x, y - off, 0]); lamps.push(vert ? [x + off, y, -1] : [x, y + off, 0]); } });
    const pole = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.7, 22, 5), M({ color: '#3a3f55' }), lamps.length), head = new T.InstancedMesh(new T.BoxGeometry(5, 1, 2), new T.MeshBasicMaterial({ color: q.lampOn ? '#ffe2a0' : '#8a90a8' }), lamps.length);
    lamps.forEach((l, i) => { M4.makeTranslation(l[0], 11, l[1]); pole.setMatrixAt(i, M4); M4.makeTranslation(l[0], 22, l[1]); head.setMatrixAt(i, M4); }); scene.add(pole, head);
    if (q.lampOn) { const pool = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: radialTex(T, '255,210,130', 0.25), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.42 }), lamps.length);
      lamps.forEach((l, i) => { const m = new T.Matrix4().makeRotationX(-Math.PI / 2); m.scale(new T.Vector3(l[2] ? 34 : 70, l[2] ? 70 : 34, 1)); m.setPosition(l[0] + (l[2] ? l[2] * 10 : 0), 0.3, l[1] + (l[2] ? 0 : (l[1] % 2 ? 1 : -1) * 0)); pool.setMatrixAt(i, m); }); pool.renderOrder = 2; scene.add(pool); }
    // traffic lights
    const sigs = []; Object.values(NODES).forEach((n) => { if (!n.signal) return; const rx = n.rx + 4, ry = n.ry + 4;
      [[-rx, -ry, 'h'], [rx, ry, 'h'], [rx, -ry, 'v'], [-rx, ry, 'v']].forEach(([dx, dy, ax]) => { const p = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 13, 5), M({ color: '#25283a' })); p.position.set(n.x + dx, 6.5, n.y + dy); scene.add(p);
        const bulb = new T.Mesh(new T.SphereGeometry(1.5, 10, 8), new T.MeshBasicMaterial({ color: '#4fd08a' })); bulb.position.set(n.x + dx, 14, n.y + dy); scene.add(bulb); sigs.push({ bulb, n, ax }); }); });
    G = { sdoors: G.sdoors, doorsI, framesI, stepsI, T, renderer, scene, camera, sun, fill, q, dark, shadows, sigs, waterT, veh: new Map(), cast: new Map(), glow: radialTex(T, '255,214,120'), cone: null, pinTex: null, logoTex: null, cam: null };
    if (logoOk()) { G.logoTex = new T.Texture(logo); G.logoTex.colorSpace = T.SRGBColorSpace; G.logoTex.needsUpdate = true; }
    splitInstances(T, scene);
    G.pinTex = ctex(T, 128, 128, (c, w) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 4, 0, 7); c.fill(); c.strokeStyle = '#2f52d2'; c.lineWidth = 9; c.stroke(); if (logoOk()) c.drawImage(logo, w * 0.24, w * 0.24, w * 0.52, w * 0.52); });
    G.cone = ctex(T, 64, 128, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(255,236,190,.85)'); g.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(w * 0.42, h); c.lineTo(0, 0); c.lineTo(w, 0); c.lineTo(w * 0.58, h); c.fill(); });
  }
  // Chughtai Lab head office, after the photos: beige stone, blue window bands, the logo high on the front,
  // a glass ground floor with blue frames and the CHUGHTAI LAB sign; the front faces the Main Boulevard (west).
  function buildHQ(T, scene, q, shadows, lit) {
    const { x, y, w, d, H } = HQ;
    const face = (cw, ch, main) => ctex(T, cw, ch, (c) => {
      c.fillStyle = q.hq; c.fillRect(0, 0, cw, ch); for (let yy = 0; yy < ch; yy += 16) { c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(0, yy, cw, 1); }
      const bands = main ? 6 : 7;
      for (let k = 0; k < bands; k++) { const yy = ch * (0.26 + k * 0.08); c.fillStyle = q.band; c.fillRect(cw * (main ? 0.3 : 0.1), yy, cw * (main ? 0.62 : 0.8), ch * 0.05); c.fillStyle = q.glass; c.fillRect(cw * (main ? 0.312 : 0.112), yy + ch * 0.007, cw * (main ? 0.596 : 0.776), ch * 0.036); }
      if (main) {
        c.fillStyle = q.hqDark; c.fillRect(cw * 0.08, ch * 0.2, cw * 0.14, ch * 0.6);
        c.fillStyle = q.hqDark; c.fillRect(cw * 0.16, ch * 0.03, cw * 0.68, ch * 0.08); for (let k = 0; k < 4; k++) { c.fillStyle = q.band; c.fillRect(cw * (0.2 + k * 0.155), ch * 0.045, cw * 0.1, ch * 0.05); }
        const ls = cw * 0.2; c.fillStyle = '#fff'; c.fillRect(cw / 2 - ls / 2 - 8, ch * 0.125, ls + 16, ls + 16); if (logoOk()) c.drawImage(logo, cw / 2 - ls / 2, ch * 0.125 + 8, ls, ls);
        c.fillStyle = '#1E2A6E'; c.fillRect(cw * 0.26, ch * 0.79, cw * 0.48, ch * 0.05); if (logoOk()) c.drawImage(logo, cw * 0.27, ch * 0.795, ch * 0.04, ch * 0.04);
        c.fillStyle = '#fff'; c.font = '700 ' + Math.round(ch * 0.032) + 'px system-ui,sans-serif'; c.textBaseline = 'middle'; c.fillText('CHUGHTAI LAB', cw * 0.27 + ch * 0.05, ch * 0.817);
      }
      c.fillStyle = q.band; c.fillRect(0, ch * 0.86, cw, ch * 0.14); c.fillStyle = q.glass; c.fillRect(cw * 0.02, ch * 0.87, cw * 0.96, ch * 0.13);
      c.fillStyle = q.band; for (let xx = cw * 0.02; xx < cw; xx += cw * 0.08) c.fillRect(xx, ch * 0.86, 3, ch * 0.14);
    });
    const roof = ctex(T, 256, 256, (c, cw, ch) => { c.fillStyle = q.hq; c.fillRect(0, 0, cw, ch); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 10; c.strokeRect(5, 5, cw - 10, ch - 10);
      const ls = cw * 0.4; c.fillStyle = '#fff'; c.fillRect(cw / 2 - ls / 2 - 8, ch / 2 - ls / 2 - 8, ls + 16, ls + 16); if (logoOk()) c.drawImage(logo, cw / 2 - ls / 2, ch / 2 - ls / 2, ls, ls); });
    const mat = (t) => { const m = new T.MeshStandardMaterial({ map: t, roughness: 0.75 }); if (q.win) { m.emissive = new T.Color("#ffffff"); m.emissiveMap = t; m.emissiveIntensity = 0.42; } return m; };
    const front = mat(face(512, 640, true)), side = mat(face(512, 640, false)), top = mat(roof);
    // box faces: +x, -x (front, on the boulevard), +y (roof), -y, +z (south), -z
    const body = new T.Mesh(new T.BoxGeometry(w, H, d), [side, front, top, top, side, side]); body.position.set(x + w / 2, H / 2, y + d / 2); body.castShadow = shadows; body.receiveShadow = shadows; scene.add(body);
    const canopy = new T.Mesh(new T.BoxGeometry(10, 2, d * 0.6), new T.MeshStandardMaterial({ color: q.hqDark })); canopy.position.set(x - 5, 20, y + d / 2); scene.add(canopy);
    slideDoor(T, scene, q, HQ.side[0], HQ.side[1], 1, 16, 11);
    // forecourt parking with painted bays
    const lot = new T.Mesh(new T.PlaneGeometry(LOT.w, LOT.d), new T.MeshStandardMaterial({ color: q.road })); lot.rotation.x = -Math.PI / 2; lot.position.set(LOT.x + LOT.w / 2, 0.15, LOT.y + LOT.d / 2); lot.receiveShadow = true; scene.add(lot);
    SPOTS.forEach((s) => { const l = new T.Mesh(new T.PlaneGeometry(0.8, 18), new T.MeshBasicMaterial({ color: q.mark })); l.rotation.x = -Math.PI / 2; l.position.set(s[0] - 8.5, 0.2, s[1]); scene.add(l); });
  }

  // a sliding glass door on a building face (dir = which way the face looks along z: +1 south, -1 north)
  function slideDoor(T, scene, q, x, z, dir, w, h) {
    const g = new T.Group(); g.position.set(x, 0, z + dir * 0.06); scene.add(g);
    const glow = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: q.win ? '#ffd889' : '#cdb894' })); glow.position.set(0, h / 2, 0); if (dir < 0) glow.rotation.y = Math.PI; g.add(glow);
    const fm = new T.MeshStandardMaterial({ color: '#2a3a92', roughness: 0.4 }), gm = new T.MeshStandardMaterial({ color: '#8fb0e8', roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.55 });
    [[0, h + 0.6, w + 2, 1.2], [-(w / 2 + 0.6), h / 2, 1.2, h], [w / 2 + 0.6, h / 2, 1.2, h]].forEach(([px, py, sx, sy]) => { const f = new T.Mesh(new T.BoxGeometry(sx, sy, 0.8), fm); f.position.set(px, py, dir * 0.4); g.add(f); });
    const leaves = [-1, 1].map((sd) => { const l = new T.Mesh(new T.BoxGeometry(w / 2, h, 0.3), gm); l.position.set(sd * w / 4, h / 2, dir * 0.5); g.add(l); return l; });
    G.sdoors.push({ x, z, w, leaves, open: 0 });
  }
  // a Chughtai Lab collection point: a two-storey shop with the blue fascia, the logo and a sliding glass door
  function buildCenter(T, scene, q, shadows, c) {
    const b = c.box, front = ctex(T, 512, 272, (cx, w, h) => {
      cx.fillStyle = q.hq; cx.fillRect(0, 0, w, h); cx.fillStyle = q.band; cx.fillRect(0, h * 0.44, w, h * 0.17);
      if (logoOk()) { cx.fillStyle = '#fff'; cx.fillRect(10, h * 0.45, h * 0.15, h * 0.15); cx.drawImage(logo, 12, h * 0.455, h * 0.14, h * 0.14); }
      cx.fillStyle = '#fff'; cx.font = '700 34px system-ui,sans-serif'; cx.textBaseline = 'middle'; cx.fillText('CHUGHTAI LAB', h * 0.2, h * 0.505); cx.font = '600 20px system-ui,sans-serif'; cx.fillText('Collection Point', 330, h * 0.51);
      cx.fillStyle = q.glass; for (let k = 0; k < 4; k++) cx.fillRect(24 + k * 124, h * 0.08, 96, h * 0.28);
      cx.fillStyle = q.band; cx.fillRect(0, h * 0.64, w, h * 0.36); cx.fillStyle = q.glass; cx.fillRect(8, h * 0.67, w - 16, h * 0.33);
      cx.fillStyle = q.band; for (let xx = 8; xx < w; xx += 64) cx.fillRect(xx, h * 0.66, 4, h * 0.34);
    });
    const fm = new T.MeshStandardMaterial({ map: front, roughness: 0.7 }); if (q.win) { fm.emissive = new T.Color('#ffffff'); fm.emissiveMap = front; fm.emissiveIntensity = 0.25; }
    const side = new T.MeshStandardMaterial({ map: shopTex(T, false, q), roughness: 0.9 }), top = new T.MeshStandardMaterial({ color: '#e8e2d6' });
    const m = new T.Mesh(new T.BoxGeometry(b.w, b.H, b.d), [side, side, top, top, side, fm]); m.position.set(b.x + b.w / 2, b.H / 2, b.y + b.d / 2); m.castShadow = shadows; m.receiveShadow = shadows; scene.add(m);
    slideDoor(T, scene, q, c.cx, b.y, -1, 12, 11);
  }
  // ---------- people, bikes and traffic (built from simple shapes, to scale: 4 units = 1 m) ----------
  const GEO = new Map(), MATS = new Map();
  function geo(T, kind, a, b, c, d) { const k = kind + a + ',' + b + ',' + c + ',' + d; let g = GEO.get(k); if (!g) { g = kind === 'box' ? new T.BoxGeometry(a, b, c) : kind === 'cyl' ? new T.CylinderGeometry(a, b, c, d || 12) : kind === 'tor' ? new T.TorusGeometry(a, b, 8, d || 20) : new T.SphereGeometry(a, b || 12, c || 10); GEO.set(k, g); } return g; }
  function mat(T, color, o) { const k = color + JSON.stringify(o || {}); let m = MATS.get(k); if (!m) { m = new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.6 }, o || {})); MATS.set(k, m); } return m; }
  function box(T, g, sx, sy, sz, m, x, y, z) { const b = new T.Mesh(geo(T, 'box', sx, sy, sz), m); b.position.set(x || 0, y || 0, z || 0); b.castShadow = G.shadows; g.add(b); return b; }
  const UP = { x: 0, y: 1, z: 0 };
  function limb(T, g, A, B, th, m) {   // a box from point A to point B
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz), b = new T.Mesh(geo(T, 'box', th, l, th), m);
    b.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); b.quaternion.setFromUnitVectors(new T.Vector3(UP.x, UP.y, UP.z), new T.Vector3(dx / l, dy / l, dz / l)); b.castShadow = G.shadows; g.add(b); return b;
  }
  function wheel(T, g, x, r, list) {   // tyre, rim and hub
    const w = new T.Group(); w.position.set(x, r, 0); g.add(w);
    w.add(new T.Mesh(geo(T, 'tor', r - 0.32, 0.34, 0, 22), mat(T, '#15161b', { roughness: 0.9 })));
    w.add(new T.Mesh(geo(T, 'tor', r - 0.62, 0.07, 0, 18), mat(T, '#c9ced9', { metalness: 0.7, roughness: 0.3 })));
    const hub = new T.Mesh(geo(T, 'cyl', 0.32, 0.32, 0.9, 10), mat(T, '#9aa0ad', { metalness: 0.6 })); hub.rotation.x = Math.PI / 2; w.add(hub);
    for (let k = 0; k < 6; k++) { const sp = new T.Mesh(geo(T, 'box', 0.06, (r - 0.62) * 2, 0.06), mat(T, '#c9ced9', { metalness: 0.7 })); sp.rotation.z = k * Math.PI / 6; w.add(sp); }
    if (list) list.push(w); return w;
  }
  function lightsFor(T, g, len, wid) {   // at night: the beam of the headlight on the road ahead, and red tail lights
    if (!G.q.lampOn) return;
    const cone = new T.Mesh(new T.PlaneGeometry(wid * 3.4, 46), new T.MeshBasicMaterial({ map: G.cone, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.7 }));
    cone.rotation.x = -Math.PI / 2; cone.rotation.z = -Math.PI / 2; cone.position.set(len / 2 + 23, 0.35, 0); g.add(cone);
    const red = new T.MeshBasicMaterial({ color: '#ff4a3a' }); [-1, 1].forEach((sd) => box(T, g, 0.4, 0.9, 1, red, -len / 2, 3, sd * (wid / 2 - 0.8)));
    if (wid > 4) { const wh = new T.MeshBasicMaterial({ color: '#fff6dc' }); [-1, 1].forEach((sd) => box(T, g, 0.4, 0.8, 1.1, wh, len / 2 + 0.05, 3.2, sd * (wid / 2 - 1))); }
  }
  // the rider on the bike: sitting on the seat, feet on the pegs, hands on the handlebar (facing +x)
  function seated(T, g, jacket, helmet) {
    const j = mat(T, jacket), pants = mat(T, '#4a5068'), shoe = mat(T, '#1b1c22'), skin = mat(T, '#b98663');
    [-1, 1].forEach((sd) => { const z = sd * 0.75; limb(T, g, [-0.8, 5.5, z], [1.3, 5.4, z * 1.4], 1.1, pants); limb(T, g, [1.3, 5.4, z * 1.4], [0.9, 2.6, z * 1.5], 0.9, pants); box(T, g, 1.3, 0.6, 0.7, shoe, 1.2, 2.4, z * 1.5);
      limb(T, g, [-0.6, 8.4, sd * 1.15], [1.1, 6.9, sd * 1.4], 0.7, j); limb(T, g, [1.1, 6.9, sd * 1.4], [2.2, 6.3, sd * 1.7], 0.6, j); box(T, g, 0.5, 0.5, 0.5, skin, 2.35, 6.3, sd * 1.75); });
    limb(T, g, [-1.0, 5.6, 0], [-0.4, 8.7, 0], 2.2, j);
    box(T, g, 1.2, 0.8, 2.6, j, -0.45, 8.5, 0);
    const h = new T.Mesh(geo(T, 'sph', 1.15, 14, 12), mat(T, helmet, { roughness: 0.3 })); h.position.set(-0.25, 9.9, 0); h.castShadow = G.shadows; g.add(h);
    const visor = new T.Mesh(geo(T, 'box', 0.3, 0.7, 1.6), mat(T, '#1b2348', { roughness: 0.2 })); visor.position.set(0.82, 9.8, 0); g.add(visor);
  }
  // a Honda 70-style motorbike, the city's workhorse (facing +x, 2 m long)
  function makeBike(T, a) {
    const g = new T.Group(), body = new T.Group(); g.add(body); g.rotation.order = 'YXZ';
    const paint = mat(T, a.kind === 'rider' ? '#c8302a' : ['#c8302a', '#1d1f2a', '#2a4ab0', '#c8302a', '#6a6f80'][a.ci % 5], { roughness: 0.35, metalness: 0.2 });
    const black = mat(T, '#1d1f28'), chrome = mat(T, '#cfd4de', { metalness: 0.75, roughness: 0.25 }), engine = mat(T, '#8d929e', { metalness: 0.4 });
    const wheels = []; wheel(T, body, 2.85, 1.75, wheels); wheel(T, body, -2.75, 1.75, wheels);
    [-1, 1].forEach((sd) => { limb(T, body, [2.85, 1.75, sd * 0.55], [2.15, 5.7, sd * 0.55], 0.32, chrome); limb(T, body, [-2.75, 1.75, sd * 0.5], [0.1, 2.5, sd * 0.5], 0.35, black); limb(T, body, [-2.75, 1.75, sd * 0.55], [-1.6, 4.5, sd * 0.55], 0.3, chrome); });
    limb(T, body, [2.1, 5.6, 0], [0.2, 4.3, 0], 0.55, black); limb(T, body, [0.2, 4.3, 0], [0.2, 2.7, 0], 0.55, black);
    const tank = new T.Mesh(geo(T, 'sph', 1, 14, 10), paint); tank.scale.set(1.45, 0.62, 0.78); tank.position.set(1.05, 5.15, 0); body.add(tank);
    box(T, body, 3.2, 0.55, 1.35, black, -1.15, 5.15); box(T, body, 1.7, 1.1, 1.0, paint, -0.9, 4.3);
    box(T, body, 1.8, 1.5, 1.1, engine, 0.55, 2.75); for (let k = 0; k < 4; k++) box(T, body, 0.12, 1.3, 1.3, engine, 0.95 + k * 0.25, 3.7);
    limb(T, body, [0.2, 2.3, 0.75], [-3.4, 2.6, 0.85], 0.55, chrome);
    const fg = box(T, body, 2.2, 0.2, 1.0, paint, 3.0, 3.75); fg.rotation.z = -0.35;
    box(T, body, 2.6, 0.22, 1.1, paint, -2.6, 4.0); box(T, body, 2.4, 0.18, 1.6, black, -2.7, 4.7);
    const lamp = new T.Mesh(geo(T, 'cyl', 0.62, 0.5, 0.7, 14), chrome); lamp.rotation.z = Math.PI / 2; lamp.position.set(2.65, 5.7, 0); body.add(lamp);
    const lens = new T.Mesh(geo(T, 'cyl', 0.5, 0.5, 0.05, 14), new T.MeshBasicMaterial({ color: G.q.lampOn ? '#fff7d8' : '#e8edf5' })); lens.rotation.z = Math.PI / 2; lens.position.set(3.02, 5.7, 0); body.add(lens);
    limb(T, body, [2.2, 6.3, -1.8], [2.2, 6.3, 1.8], 0.28, chrome); [-1, 1].forEach((sd) => box(T, body, 0.4, 0.4, 0.9, black, 2.2, 6.3, sd * 1.9));
    [-1, 1].forEach((sd) => limb(T, body, [2.25, 6.3, sd * 0.8], [2.0, 7.3, sd * 1.15], 0.12, chrome));
    box(T, body, 0.3, 0.5, 0.9, mat(T, '#ff4a3a'), -3.85, 4.4);
    if (a.kind === 'rider') {   // the big blue Chughtai Lab carrier bag on the rack; its lid swings up
      const lm = G.logoTex ? new T.MeshStandardMaterial({ map: G.logoTex, roughness: 0.5 }) : mat(T, '#2f52d2'), bm = mat(T, '#2f52d2', { roughness: 0.5 });
      const bag = new T.Mesh(geo(T, 'box', 3.0, 2.8, 2.9), [bm, lm, bm, bm, lm, lm]); bag.position.set(-2.95, 6.25, 0); bag.castShadow = G.shadows; body.add(bag);
      const hinge = new T.Group(); hinge.position.set(-4.45, 7.7, 0); body.add(hinge); box(T, hinge, 3.1, 0.3, 3.0, mat(T, '#2443ab'), 1.55, 0, 0);
      const rider = new T.Group(); seated(T, rider, '#3b62cc', '#f1f3f8'); body.add(rider);
      const pin = new T.Sprite(new T.SpriteMaterial({ map: G.pinTex, sizeAttenuation: false, depthTest: false, transparent: true })); pin.position.set(0, 26, 0); pin.scale.set(0.013, 0.013, 1); pin.renderOrder = 10; g.add(pin);
      // bake the bike and the seated rider into one shape each (the lid, the logo bag and the pin stay separate)
      const bg = bakeParts(T, body, new Set([hinge, rider])); if (bg) body.add(bakedMesh(T, bg));
      const rg = bakeParts(T, rider, null); if (rg) rider.add(bakedMesh(T, rg));
      g.userData = { lid: hinge, rider, pin, wheels: [], body };
    } else { const rider = new T.Group(); seated(T, rider, ['#6b6f86', '#8a5a4a', '#4d5a7a', '#5e6b52'][a.ci % 4], ['#2a2e45', '#8a1f1f', '#e6e6ea'][a.ci % 3]); body.add(rider); g.userData = { wheels, body }; }
    lightsFor(T, g, 8, 3);
    return g;
  }
  // everyday traffic: each kind and colour is built once and baked; every vehicle after that reuses the shape
  function trafficVehicle(T, a) {
    const key = a.kind + ':' + (a.ci % 8);
    let b = BAKED.get(key);
    if (!b) {
      const g = makeVehicle(T, a); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
      const std = bakeParts(T, g, null);
      // the little lamps (always lit) baked too; the night beam stays a separate soft shape
      const inv = new T.Matrix4().copy(g.matrixWorld).invert(), pos = [], col = [], rel = new T.Matrix4(); let cone = null;
      g.traverse((o) => { if (!o.isMesh || !o.material.isMeshBasicMaterial) return; if (o.material.map) { cone = { geo: o.geometry, mat: o.material, p: o.position.clone(), r: o.rotation.clone() }; return; }
        rel.multiplyMatrices(inv, o.matrixWorld); const q = o.geometry.toNonIndexed(); q.applyMatrix4(rel); const P = q.attributes.position, c = o.material.color;
        for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); col.push(c.r, c.g, c.b); } });
      let lamps = null; if (pos.length) { lamps = new T.BufferGeometry(); lamps.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); lamps.setAttribute('color', new T.Float32BufferAttribute(col, 3)); }
      b = { std, lamps, cone }; BAKED.set(key, b);
      if (!BAKED.lampMat) BAKED.lampMat = new T.MeshBasicMaterial({ vertexColors: true });
    }
    const v = new T.Group();
    if (b.std) v.add(bakedMesh(T, b.std));
    if (b.lamps) v.add(new T.Mesh(b.lamps, BAKED.lampMat));
    if (b.cone) { const c = new T.Mesh(b.cone.geo, b.cone.mat); c.position.copy(b.cone.p); c.rotation.copy(b.cone.r); v.add(c); }
    v.userData = { wheels: [] };
    return v;
  }
  function makeVehicle(T, a) {
    if (a.kind === 'bike' || a.kind === 'rider') return makeBike(T, a);
    const g = new T.Group(), L = a.len, W = a.wid, q = G.q, glass = mat(T, '#1b2348', { roughness: 0.15, metalness: 0.4 }), wheels = [];
    const wh = (x, r, z) => { const w = wheel(T, g, x, r, wheels); w.position.z = z; };
    if (a.kind === 'car' || a.kind === 'van') {
      const body = mat(T, a.kind === 'van' ? q.van : q.cars[a.ci % 8], { roughness: 0.3, metalness: 0.35 }), hgt = a.kind === 'van' ? 6.5 : 3.2;
      box(T, g, L, hgt, W, body, 0, 1.9 + hgt / 2);
      if (a.kind === 'car') { box(T, g, L * 0.5, 2.5, W * 0.92, glass, -L * 0.06, 1.9 + hgt + 1.25); box(T, g, L * 0.44, 0.3, W * 0.9, body, -L * 0.08, 1.9 + hgt + 2.6); [-1, 1].forEach((sd) => box(T, g, L * 0.08, 2.6, 0.3, body, sd * L * 0.2 - L * 0.06, 1.9 + hgt + 1.25, W * 0.46)); }
      else { box(T, g, L * 0.18, 3, W * 0.94, glass, L * 0.4, 6.4); box(T, g, L * 0.75, 1.8, W * 1.01, glass, -L * 0.08, 6.6); }
      box(T, g, 0.3, 0.8, W * 0.7, mat(T, '#e9edf5'), L / 2, 3.2); box(T, g, 0.5, 1, W + 0.2, mat(T, '#2a2d38'), L / 2 - 0.2, 2.2); box(T, g, 0.5, 1, W + 0.2, mat(T, '#2a2d38'), -L / 2 + 0.2, 2.2);
      [L * 0.32, -L * 0.32].forEach((x) => [-1, 1].forEach((sd) => wh(x, 1.6, sd * (W / 2 - 0.3))));
    } else if (a.kind === 'bus') {
      box(T, g, L, 9.6, W, mat(T, q.bus), 0, 7.2); box(T, g, L * 0.94, 2.8, W * 1.01, glass, -L * 0.01, 8.6); box(T, g, 0.3, 4.5, W * 0.9, glass, L / 2, 8.4); box(T, g, L, 0.8, W, mat(T, q.busTop), 0, 12.4);
      box(T, g, L * 0.98, 0.6, W * 1.02, mat(T, '#e8e8ee'), 0, 5.6);
      [L * 0.34, -L * 0.3].forEach((x) => [-1, 1].forEach((sd) => wh(x, 2.1, sd * (W / 2 - 0.4))));
    } else {   // the Lahore auto rickshaw: green body, yellow canopy, one wheel in front
      box(T, g, L * 0.72, 3.6, W, mat(T, q.auto), -L * 0.12, 3.6); box(T, g, L * 0.82, 0.45, W * 1.06, mat(T, q.autoTop), -L * 0.08, 8.8);
      box(T, g, 0.4, 3.6, W * 1.04, mat(T, q.autoTop), -L * 0.47, 7);
      [-1, 1].forEach((sd) => limb(T, g, [L * 0.3, 5.4, sd * (W / 2 - 0.4)], [L * 0.24, 8.6, sd * (W / 2 - 0.4)], 0.35, mat(T, '#222'))); box(T, g, L * 0.24, 2.6, W * 0.5, mat(T, q.auto), L * 0.36, 3.2);
      box(T, g, 0.25, 2.2, W * 0.8, glass, L * 0.3, 6.6);
      wh(L * 0.42, 1.25, 0); [-1, 1].forEach((sd) => wh(-L * 0.3, 1.35, sd * (W / 2 - 0.2)));
    }
    g.userData = { wheels };
    lightsFor(T, g, L, W);
    return g;
  }
  // a person standing or walking, facing +x; resident = the person at the door. Each has its own materials so
  // they can fade gently into a doorway.
  function makePerson(T, resident) {
    const g = new T.Group(), M2 = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, transparent: true }), skin = M2('#b98663'), cloth = M2(resident ? '#efeadc' : '#3b62cc'), pants = M2(resident ? '#e4dfd0' : '#7a8096'), shoe = M2('#1b1c22');
    const own = (gg, sx, sy, sz, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); b.castShadow = G.shadows; gg.add(b); return b; };
    const leg = (z) => { const p = new T.Group(); p.position.set(0, 3.7, z); g.add(p); own(p, 0.85, 3.5, 0.85, pants, 0, -1.75, 0); own(p, 1.3, 0.5, 0.8, shoe, 0.25, -3.5, 0); return p; };
    const l1 = leg(0.55), l2 = leg(-0.55);
    own(g, 1.3, resident ? 4.6 : 3.2, 2.3, cloth, 0, resident ? 4.9 : 5.3, 0);
    const arm = (z) => { const p = new T.Group(); p.position.set(0, 6.6, z); g.add(p); own(p, 0.65, 2.9, 0.65, cloth, 0, -1.45, 0); own(p, 0.55, 0.55, 0.55, skin, 0, -3.0, 0); return p; };
    const a1 = arm(1.5), a2 = arm(-1.5);
    const head = new T.Mesh(new T.SphereGeometry(0.95, 14, 12), skin); head.position.set(0, 7.75, 0); g.add(head);
    const hair = new T.Mesh(new T.SphereGeometry(resident ? 1.02 : 1.18, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M2(resident ? '#2a2420' : '#f1f3f8')); hair.position.set(-0.05, 7.85, 0); g.add(hair);   // the rider keeps the white helmet on
    const bag = new T.Group(); a2.add(bag); bag.position.set(0, -3.2, 0);
    own(bag, 2.3, 1.8, 1.4, M2('#2f6cf0'), 0, -0.9, 0); own(bag, 1.0, 0.9, 1.46, M2('#ffffff'), 0, -0.9, 0); own(bag, 0.2, 0.7, 0.2, M2('#1e2a6e'), 0, 0.25, 0); bag.visible = false;
    const mats = []; g.traverse((o) => { if (o.material && !mats.includes(o.material)) mats.push(o.material); });
    g.userData = { l1, l2, a1, a2, bag, mats, op: 1 };
    return g;
  }
  function fade(p, o) { const u = p.userData; if (Math.abs(u.op - o) < 0.01) return; u.op = o; u.mats.forEach((m) => { m.opacity = o; m.depthWrite = o > 0.98; }); }
  function pose(p, walking, t, ring) {
    const s = walking ? Math.sin(t * 7.5) * 0.5 : 0, u = p.userData;
    u.l1.rotation.z = s; u.l2.rotation.z = -s; u.a1.rotation.z = ring ? 2.1 : -s * 0.7; u.a2.rotation.z = u.bag.visible ? s * 0.25 : s * 0.7;
  }
  function makeDoor(T, h) {   // the front door of the home, on the lane side; opens inward, with warm light behind it
    const g = new T.Group(), face = h.lane + h.side * 25;
    g.position.set(h.x, 0, face - h.side * 0.04); g.rotation.y = h.side < 0 ? 0 : Math.PI;
    const glow = new T.Mesh(new T.PlaneGeometry(4.6, 8.6), new T.MeshBasicMaterial({ color: G.q.win ? '#ffd889' : '#d8c49a' })); glow.position.set(0, 4.3, 0.02); g.add(glow);
    const fm = new T.MeshStandardMaterial({ color: '#4a3a2a' });
    [[0, 8.9, 5.8, 0.6], [-2.6, 4.3, 0.6, 8.6], [2.6, 4.3, 0.6, 8.6]].forEach(([x, y, sx, sy]) => { const f = new T.Mesh(new T.BoxGeometry(sx, sy, 0.5), fm); f.position.set(x, y, 0.25); g.add(f); });
    const hinge = new T.Group(); hinge.position.set(-2.3, 0, 0.2); g.add(hinge);
    const leaf = new T.Mesh(new T.BoxGeometry(4.6, 8.6, 0.3), new T.MeshStandardMaterial({ color: '#7a5530' })); leaf.position.set(2.3, 4.3, 0); hinge.add(leaf);
    const bell = new T.Mesh(new T.SphereGeometry(0.35, 8, 6), new T.MeshBasicMaterial({ color: '#E0B23B' })); bell.position.set(3.4, 5, 0.4); g.add(bell);
    const step = new T.Mesh(new T.BoxGeometry(7, 0.8, 2.4), new T.MeshStandardMaterial({ color: '#c9c2b4' })); step.position.set(0, 0.4, 1.2); g.add(step);
    G.scene.add(g); g.userData = { hinge, bell };
    // hide the closed door drawn for this house, so the real one can open
    if (h.dIdx >= 0 && G.doorsI) { const z = new G.T.Matrix4().makeScale(0, 0, 0); [G.doorsI, G.framesI, G.stepsI].forEach((m) => { m.setMatrixAt(h.dIdx, z); m.instanceMatrix.needsUpdate = true; }); }
    return g;
  }
  // ---------- what each rider is doing at a doorstep or at a lab ----------
  // VISIT (seconds): the rider steps off the bike, opens the big bag and takes the small bag, walks to the door and
  // rings. The door opens, the person of the house comes to the door; greetings; they step back inside and the rider
  // follows them in. Later the rider comes out first, the person of the house comes to the door after; thanks; the
  // door closes; the rider walks back, puts the small bag back in the big bag, gets on the bike and rides away.
  const SAY = [
    { a: 9.0, b: 11.6, who: 'r', text: 'Assalam-o-Alaikum! Chughtai Lab home sampling.' },
    { a: 11.8, b: 14.0, who: 'h', text: 'Wa Alaikum Assalam, please come in.' },
    { a: 21.0, b: 23.8, who: 'r', text: 'Thank you! Your report will come on your phone.' },
    { a: 24.0, b: 25.8, who: 'h', text: 'JazakAllah, Allah Hafiz.' },
  ];
  const walkTo = (A, B, k) => [lerp(A[0], B[0], ease(k)), lerp(A[1], B[1], ease(k))];
  // getting off (k 0 -> 1) or on (1 -> 0) the bike: the rider swings a leg over and steps down beside it
  // first the rider stands up on the pegs and leans to that side, then swings off and steps down beside the bike
  function offBike(a, side, k) {
    const sx = a.x - a.hx * 0.6, sy = a.y - a.hy * 0.6, px = -a.hy * side, py = a.hx * side;
    if (k < 0.32) return { standing: false, rise: ease(k / 0.32), p: [sx, sy], y: 0, face: [a.hx, a.hy] };
    const e = ease((k - 0.32) / 0.68);
    return { standing: true, rise: 1, p: [sx + px * (1.5 + 2.7 * e), sy + py * (1.5 + 2.7 * e)], y: 2.3 * (1 - e), face: [a.hx, a.hy] };
  }
  const vclock = (u) => u < 1.6 ? u * 0.875 : u < 6.4 ? 1.4 + (u - 1.6) * 1.583 : u + 2.6;
  function visitPose(a, u) {
    // the first part is brisk (someone may only look at this page for a few seconds): off the bike, bag out, a few
    // steps and the bell in 5 seconds; the greeting starts at 6 s. The timings below are on the original slower clock.
    u = vclock(u);
    const h = a.home, sd = h.side, P = {}, F = 25;
    const side = sd * (a.hx >= 0 ? 1 : -1);   // step off on the house side
    const off = offBike(a, side, 1), p0 = off.p, door = [h.x - 1.2, h.lane + sd * (F - 6.5)], step = [h.x - 0.6, h.lane + sd * (F - 1.4)], inside = [h.x - 0.6, h.lane + sd * (F + 3)];
    P.seated = u < 0.2 || u > 30.9;
    P.lid = Math.max(seg(u, 1.7, 2.3) * (1 - seg(u, 3.2, 3.7)), seg(u, 27.9, 28.5) * (1 - seg(u, 29.2, 29.7)));
    P.bag = u > 2.6 && u < 28.8;
    P.door = Math.max(seg(u, 7.4, 8.6) * (1 - seg(u, 19.0, 19.6)), seg(u, 19.0, 19.6) * 0.55 * (1 - seg(u, 26.2, 27.2)));
    // the person of the house: comes to the door, steps back to let the rider in, comes out again after the rider
    const rIn = [h.x + 1.2, h.lane + sd * (F + 3.5)], rOut = [h.x + 2.0, h.lane + sd * (F - 1.8)];
    if (u > 7.9 && u < 15.4) { const k1 = seg(u, 7.9, 9.0), k2 = seg(u, 14.2, 15.4); P.resPos = walkTo(walkTo(rIn, rOut, k1), rIn, k2); P.resFade = Math.min(seg(u, 7.9, 8.6), 1 - seg(u, 14.8, 15.4)); P.resWalk = (k1 > 0 && k1 < 1) || (k2 > 0 && k2 < 1); }
    else if (u > 19.6 && u < 26.6) { const k1 = seg(u, 19.6, 20.8), k2 = seg(u, 25.8, 26.6); P.resPos = walkTo(walkTo(rIn, rOut, k1), rIn, k2); P.resFade = Math.min(seg(u, 19.6, 20.2), 1 - seg(u, 26.1, 26.6)); P.resWalk = (k1 > 0 && k1 < 1) || (k2 > 0 && k2 < 1); }
    P.res = !!P.resPos;
    P.fade = 1;
    if (u < 0.2) P.p = null;
    else if (u < 1.4) { const o = offBike(a, side, seg(u, 0.2, 1.4)); P.p = o.standing ? o.p : null; P.y = o.y; P.face = o.face; P.seated = !o.standing; P.rise = o.rise; P.side = side; }
    else if (u < 3.9) { P.p = p0; P.face = [-a.hx, -a.hy]; }
    else if (u < 7.0) { P.p = walkTo(p0, door, seg(u, 3.9, 7.0)); P.face = [door[0] - p0[0], door[1] - p0[1]]; P.walk = true; }
    else if (u < 14.6) { P.p = door; P.face = [0, sd]; P.ring = u > 7.1 && u < 7.7; }
    else if (u < 16.6) { const k = seg(u, 14.6, 16.6); P.p = k < 0.6 ? walkTo(door, step, k / 0.6) : walkTo(step, inside, (k - 0.6) / 0.4); P.face = [0, sd]; P.walk = true; P.fade = 1 - seg(u, 15.6, 16.6); }
    else if (u < 18.4) P.p = null;
    else if (u < 19.8) { const k = seg(u, 18.4, 19.8); P.p = k < 0.4 ? walkTo(inside, step, k / 0.4) : walkTo(step, door, (k - 0.4) / 0.6); P.face = [0, -sd]; P.walk = true; P.fade = seg(u, 18.4, 19.2); }
    else if (u < 20.3) { P.p = door; P.face = [0, -sd]; }
    else if (u < 26.6) { P.p = door; P.face = [0, sd]; }
    else if (u < 28.0) { P.p = walkTo(door, p0, seg(u, 26.6, 28.0)); P.face = [p0[0] - door[0], p0[1] - door[1]]; P.walk = true; }
    else if (u < 29.4) { P.p = p0; P.face = [-a.hx, -a.hy]; }
    else if (u < 30.9) { const o = offBike(a, side, 1 - seg(u, 29.4, 30.9)); P.p = o.standing ? o.p : null; P.y = o.y; P.face = o.face; P.seated = !o.standing; P.rise = o.rise; P.side = side; }
    else P.p = null;
    P.say = SAY.find((x) => u >= x.a && u < x.b) || null;
    return P;
  }
  function dropPose(a, u) {
    const B = BASES[a.base], P = { fade: 1 }, side = -1;
    const off = offBike(a, side, 1), p0 = off.p, door = B.door, inside = B.inside;
    P.seated = u < 0.2 || u > DROP - 0.1;
    P.lid = Math.max(seg(u, 1.4, 1.9) * (1 - seg(u, 2.5, 2.9)), seg(u, DROP - 3.0, DROP - 2.5) * (1 - seg(u, DROP - 2.0, DROP - 1.6)));
    P.bag = u > 2.1 && u < DROP - 2.2;
    if (u < 0.2) P.p = null;
    else if (u < 1.7) { const o = offBike(a, side, seg(u, 0.2, 1.7)); P.p = o.standing ? o.p : null; P.y = o.y; P.face = o.face; P.seated = !o.standing; P.rise = o.rise; P.side = side; }
    else if (u < 3.2) { P.p = p0; P.face = [-a.hy, a.hx]; }
    else if (u < 5.4) { P.p = walkTo(p0, door, seg(u, 3.2, 5.4)); P.face = [door[0] - p0[0], door[1] - p0[1]]; P.walk = true; }
    else if (u < 6.6) { P.p = walkTo(door, inside, seg(u, 5.4, 6.6)); P.face = [inside[0] - door[0], inside[1] - door[1]]; P.walk = true; P.fade = 1 - seg(u, 6.0, 6.6); }
    else if (u < 7.8) P.p = null;
    else if (u < 9.0) { P.p = walkTo(inside, door, seg(u, 7.8, 9.0)); P.face = [door[0] - inside[0], door[1] - inside[1]]; P.walk = true; P.fade = seg(u, 7.8, 8.3); }
    else if (u < DROP - 3.0) { P.p = walkTo(door, p0, seg(u, 9.0, DROP - 3.0)); P.face = [p0[0] - door[0], p0[1] - door[1]]; P.walk = true; }
    else if (u < DROP - 1.7) { P.p = p0; P.face = [-a.hy, a.hx]; }
    else if (u < DROP - 0.1) { const o = offBike(a, side, 1 - seg(u, DROP - 1.7, DROP - 0.1)); P.p = o.standing ? o.p : null; P.y = o.y; P.face = o.face; P.seated = !o.standing; P.rise = o.rise; P.side = side; }
    else P.p = null;
    return P;
  }

  // ---------- the camera: a slow aerial over the whole city, gliding down to a doorstep now and then ----------
  // A drone drifts slowly over the city (neighbourhoods, Canal Road, the head office, the markets). When a rider is
  // pulling up at a home or a lab close to where it is, it eases gently down to watch, then eases back up and carries on.
  const TOUR = [[MAINX - 180, MAINY + 380], [MAINX - 560, MAINY + 820], [CANAL + 260, 2050], [MAINX - 120, MAINY + 120], [2250, 1250], [2480, 2050], [MAINX + 260, MAINY + 420], [CANAL + 240, 1050], [1250, 820], [MAINX - 300, MAINY - 40]];   // the head office comes round every few stops
  const CAM = { focus: null, kind: '', k: 0, since: 0, alt: 0, tour: 0, tx: TOUR[0][0], tz: TOUR[0][1] };
  function tourAt(u) {
    const n = TOUR.length, i = Math.floor(u) % n, f = u - Math.floor(u), P = (k) => TOUR[(k + n) % n];
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), f2 = f * f, f3 = f2 * f;
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f2 + (-a + 3 * b - 3 * c + d) * f3);
    return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
  }
  function hint() { return [CAM.tx, CAM.tz]; }
  const smooth = (k) => k * k * k * (k * (k * 6 - 15) + 10);
  function wideShot(L, t) {
    return { tx: CAM.tx, tz: CAM.tz, R: L.phone ? 820 : 740, el: 0.6, az: -0.42 + Math.sin(t * 0.018) * 0.32, fov: 38 };
  }
  function dest(a) { return a.phase === 'go' || a.phase === 'visit' ? (a.home ? a.home.park : null) : BASES[a.base].park(a.spot); }
  function closeShot(a) {
    if (CAM.kind === 'visit') { const h = a.home, sd = h.side; return { tx: h.x - 3, tz: h.lane + sd * 14, R: 112, el: 0.62, az: Math.atan2(0.75, -sd * 0.9), fov: 38 }; }
    const B = BASES[a.base], fx = B.face[0], fy = B.face[1], c = Math.cos(0.5), sn = Math.sin(0.5), vx = -fx * c + fy * sn, vy = -fx * sn - fy * c;
    const pk = B.park(a.spot); return { tx: (pk[0] + B.door[0]) / 2, tz: (pk[1] + B.door[1]) / 2, R: 175, el: 0.58, az: Math.atan2(vx, vy), fov: 38 };
  }
  // The opening (every time the sign-in page appears): a rider is just turning into a lane near the camera; after a
  // moment the camera eases down and arrives with them, so even a 10-second look shows the doorstep and the salam.
  function stageOpening() {
    CAM.focus = null; CAM.k = 0; CAM.since = 0; CAM.alt = 1; CAM.quick = false;
    const hc = hint(), r = agents.find((a) => a.kind === 'rider' && a.phase !== 'visit'); if (!r) return;
    // homes in front of the camera, nearest first; the rider turns in about 150 units away
    const cands = HOMES.map((h) => ({ h, d: Math.hypot(h.x - hc[0], h.lane - hc[1] + 40) })).filter((c) => c.d < 520).sort((p, q) => p.d - q.d);
    for (const { h } of cands) {
      if (agents.some((o) => o.kind === 'rider' && o.home === h && o.phase === 'visit')) continue;
      const ln = LANES[h.li], ends = [[ln.x0, 0], [ln.x1, 1]].map(([x, k]) => ({ x, k, d: Math.abs(x - h.x) })).filter((e) => e.d > 110 && e.d < 300 && NODES[key(e.x, ln.y)]);
      if (!ends.length) continue;
      const e = ends.sort((p, q) => Math.abs(p.d - 175) - Math.abs(q.d - 175))[0];
      Object.values(NODES).forEach((n) => n.occ.delete(r.id));
      r.home = h; r.enter = e.k; r.path = nodePath([key(e.x, ln.y)], 'slow', [e.x + (e.k === 0 ? -30 : 30), ln.y], h.park); r.s = 0; r.phase = 'go'; r.v = r.vmax * 0.7; r.u = 0; r.moving = true; r.wait = 0;
      const st = at(r.path, 0); r.x = st.x; r.y = st.y; r.hx = st.hx; r.hy = st.hy;
      CAM.focus = r; CAM.kind = 'visit'; CAM.hold = 2.0; CAM.quick = true;   // ~2 s of the city and the head office first
      return;
    }
  }
  function director(dt, t) {
    CAM.since += dt;
    // the tour pauses while the camera is down at a doorstep
    CAM.tour = (CAM.tour + dt * (1 - Math.min(1, CAM.k * 1.5)) / 26) % TOUR.length;
    const c = tourAt(CAM.tour); CAM.tx = c[0]; CAM.tz = c[1];
    const f = CAM.focus;
    if (f) {
      const arriving = f.phase === (CAM.kind === 'visit' ? 'go' : 'back'), live = f.phase === CAM.kind || arriving, u = arriving ? 0 : f.u || 0, end = CAM.kind === 'visit' ? 27.0 : DROP - 0.3;
      if (CAM.hold > 0) CAM.hold -= dt;
      const want = live && u < end && !(CAM.hold > 0) ? 1 : 0;
      CAM.k = Math.max(0, Math.min(1, CAM.k + (want ? dt / (CAM.quick ? 3.6 : 5.5) : -dt / 6)));
      if (!want && CAM.k <= 0) CAM.quick = false;
      if (!want && CAM.k <= 0 && !(CAM.hold > 0)) { CAM.focus = null; CAM.since = 0; }
    } else if (!calm() && CAM.since > (CAM.alt ? 8 : 12)) {   // open on the city first (no close-ups in the calm look)
      const pref = CAM.alt % 2 === 1 ? 'back' : 'go';
      const ok = (a, ph) => { if (a.kind !== 'rider' || a.phase !== ph) return false; const left = a.path.len - a.s, d = dest(a); return left < 260 && left > 120 && d && Math.hypot(d[0] - CAM.tx, d[1] - CAM.tz) < 520; };
      let c2 = agents.find((a) => ok(a, pref)), ph = pref; if (!c2) { ph = pref === 'go' ? 'back' : 'go'; c2 = agents.find((a) => ok(a, ph)); }
      if (c2) { CAM.focus = c2; CAM.kind = ph === 'go' ? 'visit' : 'drop'; CAM.alt++; }
    }
    return CAM.k;
  }
  function placeCamera(L, cam, t) {
    const W = wideShot(L, t), k = smooth(CAM.k);
    let s = W;
    if (CAM.focus && CAM.k > 0) {
      const C = closeShot(CAM.focus); let daz = C.az - W.az; while (daz > Math.PI) daz -= 2 * Math.PI; while (daz < -Math.PI) daz += 2 * Math.PI;
      const kt = smooth(Math.min(1, CAM.k * 1.15));
      s = { tx: lerp(W.tx, C.tx, kt), tz: lerp(W.tz, C.tz, kt), R: Math.exp(lerp(Math.log(W.R), Math.log(C.R), k)), el: lerp(W.el, C.el, k), az: W.az + daz * k, fov: lerp(W.fov, C.fov, k) };
    }
    const ce = Math.cos(s.el);
    cam.position.set(s.tx + Math.sin(s.az) * s.R * ce, s.R * Math.sin(s.el), s.tz + Math.cos(s.az) * s.R * ce);
    cam.fov = s.fov; cam.near = Math.max(1, s.R * 0.04); cam.far = 3600; cam.updateProjectionMatrix();
    cam.lookAt(s.tx, 0, s.tz);
    // keep the scene's subject below the logo and words
    const ty = Math.min(0.86, (L.text.cy + L.text.h / 2) / L.H + (1 - (L.text.cy + L.text.h / 2) / L.H) * 0.55), ndc = 1 - 2 * ty;
    cam.rotateX(Math.atan(-ndc * Math.tan(s.fov * Math.PI / 360)));
    return s;
  }

  // ---------- drawing a frame ----------
  function heading(o, hx, hy) { o.rotation.y = Math.atan2(-hy, hx); }
  function render3D(T, now, c2, dt) {
    const g = G, t = now / 1000, q = g.q;
    director(dt, t);
    const s = placeCamera(L, g.camera, t), k = smooth(CAM.k);
    // light and shadow follow what the camera looks at
    g.sun.position.set(s.tx - 700, 1800, s.tz + 500); g.sun.target.position.set(s.tx, 0, s.tz); g.fill.position.copy(g.camera.position); g.fill.target.position.set(s.tx, 0, s.tz);
    if (g.shadows) { const hs = Math.max(140, s.R * 0.75), sc = g.sun.shadow.camera; sc.left = -hs; sc.right = hs; sc.top = hs; sc.bottom = -hs; sc.near = 10; sc.far = 4200; sc.updateProjectionMatrix(); }
    g.waterT.offset.y -= dt * 0.03;
    g.sigs.forEach((sg) => sg.bulb.material.color.set(sigGreen(sg.n, sg.ax, simT) ? '#4fd08a' : '#ff5a4a'));
    const seen = new Set();
    for (const a of agents) {
      seen.add(a.id);
      let m = g.veh.get(a.id); if (!m) { m = a.kind === 'rider' ? makeVehicle(T, a) : trafficVehicle(T, a); g.scene.add(m); g.veh.set(a.id, m); }
      m.position.set(a.x, 0, a.y); heading(m, a.hx, a.hy);
      // a touch larger from high up so the traffic reads; true size up close
      const ud = m.userData, mv = a.v * dt;
      if (ud.wheels && mv) ud.wheels.forEach((w) => { w.rotation.z -= mv / 1.7; });
      if (a.kind !== 'rider') continue;
      if (ud.pin) { ud.pin.material.opacity = 1 - k; ud.pin.visible = k < 0.98 && a.phase !== 'drop'; }
      let P = null;
      if (a.phase === 'visit' && a.home) P = visitPose(a, a.u); else if (a.phase === 'drop') P = dropPose(a, a.u);
      ud.rider.visible = !P || P.seated;
      const rise = P && P.rise && P.seated ? P.rise : 0, rs = P && P.side ? P.side : 1;
      ud.rider.position.set(-0.2 * rise, 0.9 * rise, rs * 0.9 * rise); ud.rider.rotation.x = rs * 0.22 * rise;
      ud.lid.rotation.z = P ? P.lid * 1.7 : 0;
      // parked on the side stand: the bike leans a little while the rider is off it
      const lean = P && !P.seated ? 0.13 : 0; m.userData.lean = lerp(m.userData.lean || 0, lean, Math.min(1, dt * 3)); ud.body.rotation.x = m.userData.lean;
      let per = g.cast.get(a.id); if (!per) { per = { p: makePerson(T, false) }; g.scene.add(per.p); g.cast.set(a.id, per); }
      const pp = per.p; pp.visible = !!(P && P.p);
      if (pp.visible) { pp.position.set(P.p[0], P.y || 0, P.p[1]); if (P.face && Math.hypot(P.face[0], P.face[1]) > 0.01) heading(pp, P.face[0], P.face[1]); pose(pp, P.walk || P.y > 0.05, t, P.ring); pp.userData.bag.visible = !!P.bag; fade(pp, P.fade === undefined ? 1 : P.fade); }
      // the door and the person who answers it
      if (a.phase === 'visit' && a.home) {
        const hk = a.home.x + ',' + a.home.lane + ',' + a.home.side;
        if (!g.doors) g.doors = new Map(); let d = g.doors.get(hk); if (!d) { d = makeDoor(T, a.home); g.doors.set(hk, d); }
        d.userData.hinge.rotation.y = P.door * 1.45;
        if (!per.res) { per.res = makePerson(T, true); g.scene.add(per.res); }
        per.res.visible = P.res; if (P.res) { per.res.position.set(P.resPos[0], 0, P.resPos[1]); heading(per.res, 0, -a.home.side); pose(per.res, P.resWalk, t, false); fade(per.res, Math.max(0, Math.min(1, P.resFade))); }
        per.say = P.say; per.home = a.home;
      } else { if (per.res) per.res.visible = false; per.say = null; }
    }
    g.veh.forEach((m, id) => { if (!seen.has(id)) { g.scene.remove(m); g.veh.delete(id); const c = g.cast.get(id); if (c) { g.scene.remove(c.p); if (c.res) g.scene.remove(c.res); g.cast.delete(id); } } });
    g.sdoors.forEach((d) => { let near = false; g.cast.forEach((c) => { if (c.p.visible && Math.abs(c.p.position.x - d.x) < d.w && Math.abs(c.p.position.z - d.z) < 9) near = true; });
      d.open = lerp(d.open, near ? 1 : 0, Math.min(1, dt * 2.5)); d.leaves[0].position.x = -d.w / 4 - d.open * d.w * 0.45; d.leaves[1].position.x = d.w / 4 + d.open * d.w * 0.45; });
    g.renderer.render(g.scene, g.camera);
    if (!g.ready) { g.ready = true; gl.classList.add('fhs-ready'); }
    // the conversation, typed out as it is spoken, only when the camera is down at the door
    c2.clearRect(0, 0, L.W, L.H);
    const f = CAM.focus, per = f && g.cast.get(f.id);
    if (per && per.say && k > 0.75) {
      const sy = per.say, h = per.home, u = vclock(f.u), who = sy.who === 'r' ? per.p : per.res; if (!who || !who.visible) return;
      const v = new T.Vector3(who.position.x, 8.5, who.position.z).project(g.camera), x = (v.x + 1) / 2 * L.W, y = (1 - v.y) / 2 * L.H;
      const n = Math.max(1, Math.floor((u - sy.a) * 24)), text = sy.text.slice(0, n), alpha = Math.min(1, (u - sy.a) * 4, (sy.b - u) * 3) * (k - 0.75) * 4;
      drawBubble(c2, L, x, y, sy.text, text, sy.who === 'h', Math.max(0, Math.min(1, alpha)));
      void h;
    }
  }
  function drawBubble(c, L, x, y, full, shown, right, alpha) {
    const fs = L.phone ? 12 : 14; c.save(); c.globalAlpha = alpha; c.font = '600 ' + fs + 'px system-ui,-apple-system,Segoe UI,sans-serif';
    // the bubble is sized for the whole sentence so it never jumps while the words appear
    const maxW = Math.min(L.W * 0.42, 230), words = full.split(' '), lines = []; let cur = '';
    words.forEach((w) => { const tst = cur ? cur + ' ' + w : w; if (c.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; }); lines.push(cur);
    const lw = Math.max(...lines.map((l) => c.measureText(l).width)), pad = 10, lh = fs * 1.35, bw = lw + pad * 2, bh = lines.length * lh + pad * 1.4;
    // beside the speaker's head (the rider's words on one side, the reply on the other), never over the logo and words
    let bx = right ? x + 18 : x - bw - 18, by = y - bh / 2 - 6;
    const tb = L.text.cy + L.text.h / 2 + 8; if (by < tb && tb + bh < L.H - 8) by = tb;
    const rmax = L.phone ? L.W - 8 : L.W * 0.8;   // the panel's right edge is slanted on a computer
    if (bx + bw > rmax) bx = x - bw - 18;
    bx = Math.max(8, Math.min(rmax - bw, bx)); by = Math.max(8, Math.min(L.H - bh - 8, by));
    const dark = L.dark;
    c.shadowColor = 'rgba(0,0,0,.28)'; c.shadowBlur = 12; c.fillStyle = dark ? 'rgba(23,30,70,.95)' : 'rgba(255,255,255,.97)';
    rr(c, bx, by, bw, bh, 12); c.fill(); c.shadowBlur = 0;
    const ty = Math.max(by + 10, Math.min(by + bh - 10, y)), ex = right ? bx + 1 : bx + bw - 1;
    c.beginPath(); c.moveTo(ex, ty - 7); c.lineTo(ex, ty + 7); c.lineTo(right ? x + 4 : x - 4, y); c.closePath(); c.fill();
    c.strokeStyle = right ? 'rgba(224,178,59,.85)' : 'rgba(47,108,240,.8)'; c.lineWidth = 1.5; rr(c, bx, by, bw, bh, 12); c.stroke();
    c.fillStyle = dark ? '#e8ecff' : '#1E2A6E'; c.textBaseline = 'top';
    let left = shown.length; lines.forEach((l, i) => { const part = l.slice(0, Math.max(0, left)); left -= l.length + 1; c.fillText(part, bx + pad, by + pad * 0.8 + i * lh); });
    c.restore();
  }
  function drop3D() {
    if (!G) return;
    try { G.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => { if (!m) return; ['map', 'emissiveMap'].forEach((p) => m[p] && m[p].dispose()); m.dispose(); }); }); G.renderer.dispose(); } catch (_e) {}
    G = null; GEO.clear(); MATS.clear(); BAKED.clear(); BAKEMAT = null; if (gl) gl.classList.remove('fhs-ready');
  }

  // ---------- layout, sizing, running ----------
  // The moving city runs only on devices that can carry it (WebGL, more than 2 cores); everyone else keeps the
  // original photo. It stops as soon as the person has signed in.
  // the city watches its own speed: on a slower computer it lowers the sharpness and the traffic until it runs smoothly
  const Q = { scale: 1, traffic: 1, ema: 16, seen: 0, lvl: 0 };
  let canvas = null, ctx = null, L = null, raf = 0, lastStep = 0, T3 = null, failed = false, hiddenAt = 0;
  const lowEnd = () => { try { return (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.connection && navigator.connection.saveData); } catch (_e) { return false; } };
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_e) { return false; } };
  // the look chosen by the Super Admin (Settings → Login Page Branding): city | city_calm | city_still | photo
  function loginStyle() {
    let v = window.__fhLoginStyle;
    if (!v) { try { v = (JSON.parse(localStorage.getItem('fh_branding') || '{}') || {}).login_style; } catch (_e) { v = null; } }
    return ['city', 'city_calm', 'city_still', 'photo'].includes(v) ? v : 'city';
  }
  const still = () => reduce() || loginStyle() === 'city_still';
  const calm = () => loginStyle() !== 'city';
  // switching to the static picture (or back) without reloading
  let styleSeen = loginStyle();
  document.addEventListener('fh-login-style', () => {
    const left = document.querySelector('#auth-screen .auth-left');
    const cur = loginStyle(); if (styleSeen === cur) return; styleSeen = cur;
    if (loginStyle() === 'photo') { document.documentElement.classList.remove('fhs-early'); const pp = document.getElementById('fhs-poster'); if (pp) pp.remove(); POSTER = false; if (raf) cancelAnimationFrame(raf); raf = 0; drop3D(); if (gl) gl.style.display = 'none'; if (ctx) ctx.clearRect(0, 0, 9999, 9999); if (left) left.classList.remove('fhs-on'); }
    else { const pv = document.getElementById('fhs-video'); if (POSTER) { posterMode('style'); return; } if (pv) pv.remove(); L = null; drop3D(); if (!raf) start(); }
  });
  function layout() {
    const left = document.querySelector('#auth-screen .auth-left'); if (!left || !canvas) return false;
    const W = left.clientWidth, H = left.clientHeight; if (W < 50 || H < 50) return false;
    const phone = window.innerWidth <= 860, dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    const inner = left.querySelector('.auth-left-inner'), lr = left.getBoundingClientRect(), ir = inner ? inner.getBoundingClientRect() : { left: lr.left + W * 0.25, top: lr.top + H * 0.3, width: W * 0.5, height: H * 0.35 };
    L = { W, H, dpr, phone, dark: getTheme() === 'dark', text: { cx: ir.left - lr.left + ir.width / 2, cy: ir.top - lr.top + ir.height / 2, w: ir.width, h: ir.height } };
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }
  function warmUp() {   // start with a living city: riders already out, traffic already flowing
    if (agents.length) return;
    const ph = window.innerWidth <= 860; for (let i = 0; i < (ph ? 12 : 20); i++) addRider(i);
    const max = ph ? 32 : 60;
    for (let k = 0; k < 900; k++) step(1 / 15, max);
  }
  function visible() { const s = document.getElementById('auth-screen'); return !!(s && s.offsetParent !== null && (!document.body.classList.contains('fh-app') || s.classList.contains('fh-handoff')) && !document.hidden); }
  function tick() {
    raf = 0; const now = performance.now();
    if (!visible() || !T3 || failed || POSTER || loginStyle() === 'photo') { lastStep = 0; if (!hiddenAt) hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 1500 && G && !calm()) stageOpening();   // back on the sign-in page (signed out): the opening plays again
    hiddenAt = 0;
    const dark = getTheme() === 'dark';
    if (!L || L.dark !== dark) { drop3D(); if (!layout()) { raf = requestAnimationFrame(tick); return; } }
    if (!G) { try { build3D(T3, L, dark); gl.style.display = "block"; canvas.parentNode.classList.add("fhs-on"); } catch (e) { console.error("FHS", e && e.stack); fail(); return; } }
    const raw = lastStep ? now - lastStep : 16, dt = lastStep ? Math.min(0.1, raw / 1000) : 0; lastStep = now;
    if (!Q.t0) Q.t0 = now;
    if (Q.fast === undefined) { Q.fn = (Q.fn || 0) + 1; if (Q.fn > 6 && raw < 1000) { Q.fs = (Q.fs || 0) + raw; Q.fc = (Q.fc || 0) + 1; }
      if (Q.fc >= 36 || (Q.fc >= 4 && now - Q.t0 > 3000)) { Q.fast = Q.fs / Q.fc < 45; if (!Q.fast) { posterMode('too slow (' + Math.round(Q.fs / Q.fc) + ' ms per frame)'); return; } } }
    if (raw < 500 && now - Q.t0 > 4000) { Q.ema = Q.ema * 0.95 + raw * 0.05; Q.seen += raw; }   // judged only after the first 4 s (start-up is always a little slow)
    if (Q.seen > 2500 && Q.lvl < 3 && Q.ema > (Q.lvl ? 50 : 45)) {
      Q.lvl++; Q.seen = 0; Q.scale = [1, 0.85, 0.75, 0.75][Q.lvl]; Q.traffic = [1, 0.6, 0.4, 0.3][Q.lvl];
      try { G.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25) * Q.scale); G.renderer.setSize(L.W, L.H, false); } catch (_e) {}
      agents = agents.filter((a, i) => a.kind === 'rider' || i % 3 !== 0 || Q.lvl < 2);
    }
    if (Q.lvl >= 3 && Q.seen > 3000 && Q.ema > 60) { posterMode('too slow'); return; }
    const max = Math.round((L.phone ? 32 : 60) * Q.traffic);
    let left = dt; while (left > 0) { const d = Math.min(left, 1 / 30); step(d, max); left -= d; }
    try { render3D(T3, now, ctx, dt); } catch (e) { console.error("FHS", e && e.stack); fail(); return; }
    if (!still()) raf = requestAnimationFrame(tick);
  }
  function fail() { failed = true; posterMode('3D stopped'); return; drop3D(); if (gl) gl.style.display = 'none'; if (ctx) ctx.clearRect(0, 0, 9999, 9999); const left = document.querySelector('#auth-screen .auth-left'); if (left) left.classList.remove('fhs-on'); }
  function start() {
    const left = document.querySelector('#auth-screen .auth-left'); if (!left) return;
    left.classList.add('fhs-ui');
    applyTheme();
    const sub = document.getElementById('auth-subtitle'), host = document.querySelector('#auth-screen .auth-right-inner');
    if (sub && host && !sub.classList.contains('fhs-secure') && window.innerWidth > 860) {   // on a phone it stays in the navy part, so the form (and the fingerprint button) is not pushed down
      sub.classList.add('fhs-secure');
      const ic = document.createElement('span'); ic.setAttribute('aria-hidden', 'true');
      ic.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor"/></svg>';
      const txt = document.createElement('span'); txt.textContent = sub.textContent; sub.textContent = ''; sub.appendChild(ic); sub.appendChild(txt);
      // branding can rename it later: keep the icon, follow the text
      new MutationObserver(() => { if (sub.firstChild !== ic) { const t = sub.textContent; sub.textContent = ''; sub.appendChild(ic); txt.textContent = t; sub.appendChild(txt); } }).observe(sub, { childList: true });
      host.insertBefore(sub, host.firstChild);
    }
    if (loginStyle() === 'photo') { document.documentElement.classList.remove('fhs-early'); return; }   // the Super Admin chose the original photo
    if (failed || POSTER || lowEnd() || !canWebGL() || softwareGL()) { posterMode(failed ? '3D stopped' : lowEnd() ? 'light device' : !canWebGL() ? 'no 3D' : 'graphics acceleration off'); return; }
   // the original photo stays   // the original photo stays
    if (!canvas) {
      canvas = document.createElement('canvas'); canvas.id = 'fhs-canvas'; canvas.setAttribute('aria-hidden', 'true');
      ctx = canvas.getContext('2d'); if (!ctx) return;
      gl = document.createElement('canvas'); gl.id = 'fhs-gl'; gl.setAttribute('aria-hidden', 'true');
      left.insertBefore(canvas, left.firstChild); left.insertBefore(gl, canvas);
      loadThree().then((m) => { if (m) { T3 = m; warmUp(); if (!calm()) stageOpening(); if (!raf && visible()) raf = requestAnimationFrame(tick); } else fail(); });
    }
    if (T3 && !raf && visible()) { L = null; raf = requestAnimationFrame(tick); }
  }
  let rsz = 0;
  window.addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { L = null; drop3D(); if (!raf) start(); }, 150); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  logo.addEventListener('load', () => { L = null; drop3D(); });
  // signed in: the city is kept for a while (signing out again shows it straight away), then let go to free memory
  setInterval(() => {
    // the recorded loop rests while the portal is open, and carries on when the sign-in page shows again
    const fv = document.getElementById('fhs-video'); if (fv) { if (visible()) { if (fv.paused) { const pr = fv.play(); if (pr && pr.catch) pr.catch(() => {}); } } else if (!fv.paused) fv.pause(); }
    if (G && hiddenAt && !visible() && Date.now() - hiddenAt > 90000) drop3D();
    if (!raf && visible()) start();
    if (L && visible()) { const left = document.querySelector('#auth-screen .auth-left'), inner = left && left.querySelector('.auth-left-inner');
      if (inner) { const ir = inner.getBoundingClientRect(), lr = left.getBoundingClientRect(); if (Math.abs((ir.top - lr.top + ir.height / 2) - L.text.cy) > 6) { L.text.cy = ir.top - lr.top + ir.height / 2; L.text.h = ir.height; } } }
  }, 1500);
  try { document.fonts && document.fonts.ready.then(() => { L = null; }); } catch (_e) {}
  // back on the sign-in page (signed out): carry on at once
  try { new MutationObserver(() => { if (!raf && visible()) start(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); } catch (_e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();scene.js) on GitHub and its line in index.html; the page works exactly as before.
(function () {
  'use strict';
  if (window.__fhLoginScene) return; window.__fhLoginScene = true;
  // ---------- light / dark on the sign-in page ----------
  const getTheme = () => { try { return localStorage.getItem('fh_theme') === 'dark' ? 'dark' : 'light'; } catch (_e) { return 'light'; } };
  const css = document.createElement('style'); css.id = 'fh-scene-css';
  css.textContent = `
    html:not(.fhs-early) #auth-screen .auth-left.fhs-on{background:#1E2A6E!important}
    #auth-screen .auth-left.fhs-on::before{display:none!important}
    #auth-screen .auth-left.fhs-on::after,html.fhs-early #auth-screen .auth-left::after{opacity:.3}
    #fhs-canvas,#fhs-gl{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block}
    #fhs-gl{display:none;opacity:0;transition:opacity .9s ease}
    #fhs-gl.fhs-ready{opacity:1}
    #auth-screen .auth-left-inner{position:relative;z-index:1}
    #auth-screen .auth-left-inner h1,#auth-screen .auth-left-inner p{text-shadow:0 2px 14px rgba(8,12,40,.55)}
    #fhs-theme{position:absolute;top:16px;right:16px;z-index:5;width:44px;height:44px;border-radius:50%;border:1px solid #dfe3ee;background:#fff;color:#1E2A6E;
      display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 14px rgba(20,28,80,.12);padding:0}
    #fhs-theme svg{width:22px;height:22px;display:block}
    #fhs-theme:focus-visible{outline:3px solid #E0B23B;outline-offset:2px}
    #auth-screen.fhs-dark,#auth-screen.fhs-dark .auth-split{background:#0f1436!important}
    #auth-screen .auth-left.fhs-ui .auth-logo-box{width:118px!important;height:118px!important;padding:12px!important;margin:0 auto 16px!important;border-radius:22px!important;box-shadow:0 10px 28px rgba(0,0,0,.35)!important}
    #auth-screen .auth-left.fhs-ui #auth-tagline{display:inline-block;background:rgba(20,28,80,.78);padding:9px 20px;border-radius:14px;border:1px solid rgba(255,255,255,.16);box-shadow:0 8px 24px rgba(0,0,0,.25);font-size:24px;line-height:1.3;margin:0;text-shadow:none}
    #auth-screen.fhs-dark .auth-left.fhs-ui #auth-tagline{background:rgba(8,12,40,.82);border-color:rgba(224,178,59,.25)}
    #auth-screen .fhs-secure{display:flex!important;align-items:center;gap:6px;font-size:12.5px;color:#5b6690;margin:0 0 14px!important;font-weight:600;letter-spacing:.2px}
    #auth-screen .fhs-secure svg{width:14px;height:14px;flex:none}
    #auth-screen.fhs-dark .fhs-secure{color:#9aa4dd}
    #auth-screen.fhs-dark .auth-right{background:#0f1436!important;color:#e6e9ff}
    #auth-screen.fhs-dark .auth-right :is(.auth-form h2,.auth-form label,.auth-form p:not(.fhd-card p),.auth-switch,.auth-form-sub,.field-hint){color:#dfe5ff!important}
    #auth-screen.fhs-dark .auth-right .auth-form-sub,#auth-screen.fhs-dark .auth-right .field-hint{color:#9aa4dd!important}
    #auth-screen.fhs-dark .auth-right :is(input,select,textarea){background:#171e46!important;border-color:#2b3470!important;color:#e6e9ff!important}
    #auth-screen.fhs-dark .auth-right input::placeholder{color:#7d87c4}
    #auth-screen.fhs-dark .auth-right .password-toggle{color:#8da0ff!important;background:transparent!important}
    #auth-screen.fhs-dark .auth-right a{color:#5fd0c4!important}
    #auth-screen.fhs-dark .auth-form input:focus{border-color:#8da0ff!important;box-shadow:0 0 0 4px rgba(141,160,255,.18)!important}
    #auth-screen.fhs-dark .auth-message{filter:brightness(.92)}
    #auth-screen.fhs-dark #fhs-theme{background:#171e46;border-color:#2b3470;color:#E0B23B;box-shadow:0 4px 14px rgba(0,0,0,.4)}
    #auth-screen .auth-left.fhs-kb{overflow:hidden}
    #fhs-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;opacity:0;transition:opacity .8s ease}
    #fhs-video.fhs-ready{opacity:1}
    #fhs-poster{position:absolute;inset:-5%;z-index:0;pointer-events:none;background:url('login-city.jpg?v=1') center/cover no-repeat;animation:fhsKB 48s ease-in-out infinite alternate;will-change:transform}
    html.fhs-early-dark #fhs-poster{background-image:url('login-city-dark.jpg?v=1')}
    @keyframes fhsKB{from{transform:scale(1.02) translate(0,0)}to{transform:scale(1.14) translate(-2.5%,-1.6%)}}
    @media (prefers-reduced-motion:reduce){#fhs-poster{animation:none}}
    @media (max-width:860px){
      /* phone: a taller window onto the city, a smaller logo, and a tighter form so it all fits without scrolling */
      #auth-screen .auth-left.fhs-ui{min-height:47vh!important;padding:16px 18px 44px!important;align-items:flex-start!important}
      #auth-screen .auth-left.fhs-ui .auth-logo-box{width:52px!important;height:52px!important;padding:5px!important;margin-bottom:7px!important;border-radius:12px!important}
      #auth-screen .auth-left.fhs-ui #auth-tagline{font-size:13.5px!important;padding:4px 10px;border-radius:10px}
      #auth-screen .auth-left.fhs-ui #auth-subtitle{font-size:11px!important;margin-top:5px!important;opacity:.9}
      #auth-screen .auth-left.fhs-ui ~ .auth-right{padding:20px 20px 16px!important;align-items:flex-start!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .auth-form h2{font-size:17px!important;margin-bottom:2px!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .auth-form-sub{font-size:12px!important;margin-bottom:10px!important;line-height:1.35}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .auth-form label{margin-bottom:8px!important;font-size:12.5px!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .auth-form input{padding:9px 12px!important;margin-top:4px!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .field-hint{font-size:10.5px!important;margin-top:2px!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .auth-switch{margin:6px 0!important}
      #auth-screen .auth-left.fhs-ui ~ .auth-right .btn-primary{margin-top:4px!important}
      #fhs-theme{top:12px;right:12px;width:40px;height:40px;background:rgba(255,255,255,.92)}
      #auth-screen.fhs-dark .auth-right{box-shadow:0 -8px 24px rgba(0,0,0,.35)}}
  `;
  document.head.appendChild(css);
  const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>';
  const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z" fill="currentColor"/></svg>';
  function applyTheme() {
    const scr = document.getElementById('auth-screen'); if (!scr) return;
    const dark = getTheme() === 'dark';
    scr.classList.toggle('fhs-dark', dark);
    document.documentElement.classList.toggle('fhs-early-dark', dark);   // the matching city picture shows while the 3D redraws
    let b = document.getElementById('fhs-theme');
    if (!b) {
      b = document.createElement('button'); b.id = 'fhs-theme'; b.type = 'button';
      b.addEventListener('click', () => {
        try { localStorage.setItem('fh_theme', getTheme() === 'dark' ? 'light' : 'dark'); } catch (_e) {}
        applyTheme(); if (typeof window.fhApplyTheme === 'function') { try { window.fhApplyTheme(); } catch (_e) {} }
        L = null; if (POSTER) posterMode('theme');
      });
      scr.appendChild(b);
    }
    b.innerHTML = dark ? SUN : MOON;
    b.title = dark ? 'Switch to light mode' : 'Switch to dark mode'; b.setAttribute('aria-label', b.title);
  }



  // ---------- helpers ----------
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => clamp01((t - a) / (b - a));
  const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const logo = new Image(); logo.src = 'logo.jpg';
  const logoOk = () => logo.complete && logo.naturalWidth > 0;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // ---------- the city (world units: 4 units = 1 metre; x east, y south) ----------
  // A 10 × 10 grid of blocks: a main boulevard each way with a green median, secondary roads, residential lanes,
  // the Lahore Canal with a one-way Canal Road on each bank, the hospital, offices, and the Chughtai Lab head office
  // facing the main boulevard.
  const S = 320, NB = 10, WX = S * NB, WY = S * NB;
  const MAINX = 5 * S, MAINY = 5 * S;                 // Main Boulevard (north-south) and the cross boulevard (east-west)
  const CANAL = 2 * S, CW = 30, CR_W = CANAL - 64, CR_E = CANAL + 64;   // canal centre, half width, west and east Canal Road
  const RW = { main: 72, sec: 30, canal: 30, lane: 22, drive: 14 };
  const NODES = {}, EDGES = [];   // EDGES: {a, b, type, oneway}
  const key = (x, y) => Math.round(x) + ',' + Math.round(y);
  const node = (x, y) => { const k = key(x, y); if (!NODES[k]) NODES[k] = { k, x, y, out: [], signal: false, occ: new Map() }; return k; };
  function addRoad(pts, type, oneway) { for (let i = 0; i < pts.length - 1; i++) { const a = node(pts[i][0], pts[i][1]), b = node(pts[i + 1][0], pts[i + 1][1]); EDGES.push({ a, b, type, oneway }); NODES[a].out.push({ to: b, type }); if (!oneway) NODES[b].out.push({ to: a, type }); } }
  const COLX = [], ROWY = [];
  for (let i = 0; i <= NB; i++) { if (i !== 2) COLX.push(i * S); ROWY.push(i * S); }
  // which blocks hold what
  const BLOCK = {};   // 'i,j' -> 'res' | 'office' | 'hq' | 'hosp' | 'park'
  for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
    const ci = Math.abs(i + 0.5 - 5), cj = Math.abs(j + 0.5 - 5);
    BLOCK[i + ',' + j] = (i === 1 || i === 2) && (j === 3 || j === 7) ? 'park' : 'res';
  }
  // shopping streets along the boulevards (shops below, flats above), away from the head office's front
  for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) if (((i === 4 || i === 5) && (j <= 2 || j >= 7)) || ((j === 4 || j === 5) && (i <= 1 || i >= 8))) BLOCK[i + ',' + j] = 'market';
  BLOCK['5,5'] = 'hq'; BLOCK['6,4'] = 'hosp'; ['5,4', '6,5', '6,6', '6,3', '7,4', '7,5', '4,4'].forEach((b) => { BLOCK[b] = 'office'; });   // the commercial area: behind the head office and around the hospital
  const LANES = [];   // residential lanes: {y, x0, x1, i, j}
  (function buildGraph() {
    // vertical roads (with lane-end nodes inserted along them)
    const laneYs = []; for (let j = 0; j < NB; j++) laneYs.push(j * S + S / 3, j * S + 2 * S / 3);
    const colStops = (x) => { const ys = ROWY.slice(); for (let j = 0; j < NB; j++) { [j * S + S / 3, j * S + 2 * S / 3].forEach((y) => ys.push(y)); } return ys.sort((a, b) => a - b).map((y) => [x, y]); };
    COLX.forEach((x) => addRoad(colStops(x), x === MAINX ? 'main' : 'sec'));
    // the Canal Road: one way on each bank (west bank southbound, east bank northbound), with lane-end nodes
    const bank = (x) => colStops(x);
    addRoad(bank(CR_W), 'canal', true); addRoad(bank(CR_E).reverse(), 'canal', true);
    // horizontal roads cross everything, bridging the canal
    ROWY.forEach((y) => { const xs = COLX.concat([CR_W, CR_E]).sort((a, b) => a - b).map((x) => [x, y]); addRoad(xs, y === MAINY ? 'main' : 'sec'); });
    // residential lanes run east-west through their blocks
    for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
      if (BLOCK[i + ',' + j] !== 'res') continue;
      const xl = i === 2 ? CR_E : i * S, xr = i === 1 ? CR_W : (i + 1) * S;
      [j * S + S / 3, j * S + 2 * S / 3].forEach((y) => { addRoad([[xl, y], [xr, y]], 'lane'); LANES.push({ y, x0: xl, x1: xr, i, j }); });
    }
    // traffic lights on the two boulevards
    Object.values(NODES).forEach((n) => { if ((n.x === MAINX || n.y === MAINY) && ROWY.includes(n.y) && (COLX.includes(n.x) || n.x === CR_W || n.x === CR_E)) n.signal = true; });
  })();
  Object.values(NODES).forEach((n) => { n.r = 0; EDGES.forEach((e) => { if (e.a === n.k || e.b === n.k) { const o = NODES[e.a === n.k ? e.b : e.a]; if (o.x === n.x) n.rx = Math.max(n.rx || 0, RW[e.type] / 2); else n.ry = Math.max(n.ry || 0, RW[e.type] / 2); } }); n.rx = n.rx || 0; n.ry = n.ry || 0; n.r = Math.max(n.rx, n.ry); });

  // homes along the lanes: two rows, doors facing the lane, a paved apron where the rider parks
  const HOMES = [];
  LANES.forEach((ln, li) => {
    for (let x = ln.x0 + 36; x < ln.x1 - 30; x += 44) {
      [-1, 1].forEach((side) => HOMES.push({ x, lane: ln.y, side, li, cy: ln.y + side * 41, door: [x, ln.y + side * 21], park: [x - 9, ln.y + side * 14] }));
    }
  });
  // the head office faces the Main Boulevard (its front is the west face); riders park on its south forecourt
  const HQ = { x: MAINX + 44, y: MAINY + 52, w: 120, d: 168, H: 195 };   // the tallest building around, so it is the landmark
  HQ.front = [HQ.x, HQ.y + HQ.d / 2];
  HQ.side = [HQ.x + 42, HQ.y + HQ.d];                 // the staff door on the south side, next to the riders' parking
  const LOT = { x: HQ.x, y: HQ.y + HQ.d + 6, w: 150, d: 40 };
  const SPOTS = []; for (let k = 0; k < 8; k++) SPOTS.push([LOT.x + 12 + k * 17, LOT.y + 22]);
  const HQDRIVE = node(LOT.x + 75, (6) * S);   // the forecourt opens onto the road along the block's south side
  (function () { const yk = 6 * S; const xs = Object.values(NODES).filter((n) => n.y === yk && n.x < LOT.x + 75).map((n) => n.x), xe = Object.values(NODES).filter((n) => n.y === yk && n.x > LOT.x + 75).map((n) => n.x);
    const a = key(Math.max(...xs), yk), b = key(Math.min(...xe), yk);
    // split the road so the driveway joins it in the middle
    const ix = EDGES.findIndex((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
    if (ix >= 0) { const e = EDGES[ix]; EDGES.splice(ix, 1); NODES[a].out = NODES[a].out.filter((o) => o.to !== b); NODES[b].out = NODES[b].out.filter((o) => o.to !== a); addRoad([[NODES[a].x, yk], [LOT.x + 75, yk], [NODES[b].x, yk]], e.type); }
    addRoad([[LOT.x + 75, yk], [LOT.x + 75, LOT.y + 22]], 'drive'); })();
  const LOTNODE = key(LOT.x + 75, LOT.y + 22);
  // Chughtai Lab collection points around the city: riders drop samples at the nearest one or at the head office.
  // Each stands on the north edge of a shopping block, facing the road; riders park on the pavement in front.
  function splitH(x, y) {
    const k = key(x, y); if (NODES[k]) return k;
    const e = EDGES.find((q) => { const a = NODES[q.a], b = NODES[q.b]; return a.y === y && b.y === y && Math.min(a.x, b.x) < x && Math.max(a.x, b.x) > x; });
    if (!e) return null;
    const a = NODES[e.a], b = NODES[e.b]; EDGES.splice(EDGES.indexOf(e), 1); a.out = a.out.filter((o) => o.to !== e.b); b.out = b.out.filter((o) => o.to !== e.a);
    addRoad([[a.x, y], [x, y], [b.x, y]], e.type, e.oneway); return k;
  }
  const CENTERS = [[4, 1], [8, 4], [1, 4], [5, 8], [4, 7], [9, 5], [0, 5]].map(([i, j]) => {
    const cx = i * S + S / 2, y0 = j * S, fy = y0 + 36 + (y0 === MAINY ? 22 : 0);   // on a boulevard the pavement starts further back
    return { cx, y0, fy, box: { x: cx - 32, y: fy, w: 64, d: 46, H: 34 }, node: splitH(cx - 16, y0), door: [cx, fy], park: (n) => [cx - 30 + (n % 5) * 9, fy - 11] };
  });
  Object.values(NODES).forEach((n) => { n.rx = 0; n.ry = 0; EDGES.forEach((e) => { if (e.a === n.k || e.b === n.k) { const o = NODES[e.a === n.k ? e.b : e.a]; if (o.x === n.x) n.rx = Math.max(n.rx, RW[e.type] / 2); else n.ry = Math.max(n.ry, RW[e.type] / 2); } }); n.r = Math.max(n.rx, n.ry); });
  NODES[LOTNODE].r = 0; NODES[HQDRIVE].r = 6;

  // ---------- routes and driving lines (traffic keeps LEFT) ----------
  function route(from, to, types) {
    const dist = {}, prev = {}, done = new Set(); dist[from] = 0; const Q = [from];
    while (Q.length) {
      let bi = 0; for (let i = 1; i < Q.length; i++) if (dist[Q[i]] < dist[Q[bi]]) bi = i;
      const u = Q.splice(bi, 1)[0]; if (done.has(u)) continue; done.add(u); if (u === to) break;
      NODES[u].out.forEach((o) => { if (!types.includes(o.type)) return; const v = o.to, w = Math.hypot(NODES[v].x - NODES[u].x, NODES[v].y - NODES[u].y) * (o.type === 'main' || o.type === 'canal' ? 0.8 : o.type === 'lane' ? 1.4 : 1);
        if (dist[v] === undefined || dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; Q.push(v); } });
    }
    if (dist[to] === undefined) return null;
    const out = [to]; while (out[0] !== from) out.unshift(prev[out[0]]); return out;
  }
  const edgeType = (a, b) => { const o = NODES[a].out.find((q) => q.to === b); return o ? o.type : 'lane'; };
  // left offsets: slower traffic and bikes keep to the kerb
  const LANE_OFF = { main: { car: 15, slow: 28 }, sec: { car: 7.5, slow: 9 }, canal: { car: -7, slow: 7 }, lane: { car: 5.5, slow: 5.5 }, drive: { car: 0, slow: 0 } };
  function buildPath(pts, offs) {
    const P = [], u = [], nrm = [];
    for (let i = 0; i < pts.length - 1; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy) || 1; u.push([dx / l, dy / l]); nrm.push([dy / l, -dx / l]); }
    P.push([pts[0][0] + nrm[0][0] * offs[0], pts[0][1] + nrm[0][1] * offs[0]]);
    for (let i = 1; i < pts.length - 1; i++) {
      const a = u[i - 1], b = u[i], dot = a[0] * b[0] + a[1] * b[1], p = pts[i];
      if (dot > 0.95) { P.push([p[0] + nrm[i][0] * offs[i], p[1] + nrm[i][1] * offs[i]]); continue; }
      const C = [p[0] + nrm[i - 1][0] * offs[i - 1] + nrm[i][0] * offs[i], p[1] + nrm[i - 1][1] * offs[i - 1] + nrm[i][1] * offs[i]], R = Math.min(22, 8 + Math.abs(offs[i]));
      const p1 = [C[0] - a[0] * R, C[1] - a[1] * R], p2 = [C[0] + b[0] * R, C[1] + b[1] * R];
      for (let k = 0; k <= 8; k++) { const q = k / 8; P.push([(1 - q) * (1 - q) * p1[0] + 2 * (1 - q) * q * C[0] + q * q * p2[0], (1 - q) * (1 - q) * p1[1] + 2 * (1 - q) * q * C[1] + q * q * p2[1]]); }
    }
    const L = pts.length - 1; P.push([pts[L][0] + nrm[L - 1][0] * offs[L - 1], pts[L][1] + nrm[L - 1][1] * offs[L - 1]]);
    const SS = [0]; for (let i = 1; i < P.length; i++) SS.push(SS[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P, S: SS, len: SS[SS.length - 1], keys: null };
  }
  function at(path, s) {
    s = Math.max(0, Math.min(path.len, s)); let lo = 0, hi = path.S.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path.S[m] <= s) lo = m; else hi = m; }
    const a = path.P[lo], b = path.P[hi], d = (path.S[hi] - path.S[lo]) || 1, k = (s - path.S[lo]) / d;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, hx: (b[0] - a[0]) / d, hy: (b[1] - a[1]) / d };
  }
  function nodePath(keys, kind, pre, post) {
    const pts = keys.map((k) => [NODES[k].x, NODES[k].y]), offs = [];
    for (let i = 0; i < keys.length - 1; i++) offs.push(LANE_OFF[edgeType(keys[i], keys[i + 1])][kind]);
    if (pre) { pts.unshift(pre); offs.unshift(0); }
    if (post) { pts.push(post); offs.push(0); }
    const p = buildPath(pts, offs); p.keys = keys; return p;
  }

  // ---------- the riders' work and the city's traffic ----------
  // Everyone keeps left, keeps a safe gap to whoever is in front, stops at red lights, and only enters a crossing
  // when no one is crossing it the other way.
  const KIND = {
    car: { len: 18, wid: 8, v: 70 }, van: { len: 20, wid: 8.5, v: 62 }, bus: { len: 44, wid: 10, v: 52 }, auto: { len: 12, wid: 6, v: 48 },
    bike: { len: 8, wid: 3, v: 72 }, rider: { len: 8, wid: 3, v: 64 },
  };
  const VISIT = 28.5, DROP = 13.4;
  let agents = [], nextId = 1, spawnT = 0, simT = 0, hr = rng(31);
  const sigGreen = (n, axis, t) => { const ph = ((t + (n.x * 7 + n.y * 3) % 16) % 16); return axis === 'v' ? ph < 7 : ph >= 8 && ph < 15; };
  // where riders start from and bring samples back to: the head office, or the nearest collection point
  const BASES = [{ hq: true, node: LOTNODE, park: (n) => SPOTS[n % SPOTS.length], door: [HQ.side[0], HQ.side[1] + 4], inside: [HQ.side[0], HQ.side[1] - 3], face: [0, -1] }]
    .concat(CENTERS.map((c) => ({ hq: false, c, node: c.node, park: c.park, door: [c.cx, c.fy - 4], inside: [c.cx, c.fy + 3], face: [0, 1] })));
  function homeTrip(a) {
    const B = BASES[a.base], from = B.park(a.spot);
    // a home anywhere in the city, but not absurdly far from where the rider is
    // most visits are in the part of the city the camera is passing over, so there is always someone arriving somewhere
    const hc = hint(), near = hr() < 0.8;
    let h = null; for (let k = 0; k < 60 && !h; k++) { const c = HOMES[Math.floor(hr() * HOMES.length)], d = Math.hypot(c.x - from[0], c.lane - from[1]);
      if (d < 2200 && d > 220 && (!near || Math.hypot(c.x - hc[0], c.lane - hc[1]) < 700)) h = c; }
    if (!h) return false;
    a.home = h; const ln = LANES[h.li];
    // enter the lane from whichever end is reachable, ride to the home, then leave by the far end
    const ends = [key(ln.x0, ln.y), key(ln.x1, ln.y)];
    let best = null;
    ends.forEach((e, k) => { const r = route(B.node, e, ['main', 'sec', 'canal', 'drive']); if (r && (!best || r.length < best.r.length)) best = { r, e, k }; });
    if (!best) return false;
    a.enter = best.k; a.path = nodePath(best.r, 'slow', from, h.park); a.s = 0; a.phase = 'go'; return true;
  }
  function backTrip(a) {
    const h = a.home, ln = LANES[h.li], exitKey = a.enter === 0 ? key(ln.x1, ln.y) : key(ln.x0, ln.y);
    // every other trip goes to the head office; otherwise the nearest collection point
    a.trips = (a.trips || 0) + 1;
    let bi = 0, bd = 1e9; BASES.forEach((B, i) => { const d = Math.hypot(B.door[0] - h.x, B.door[1] - h.lane) - (B.hq ? 350 : 0); if (d < bd) { bd = d; bi = i; } });   // the nearest lab (the head office counts as a little nearer)
    a.base = bi; const B = BASES[bi];
    const r = route(exitKey, B.node, ['main', 'sec', 'canal', 'drive']) || [exitKey, B.node];
    a.path = nodePath(r, 'slow', [h.park[0], ln.y + (a.enter === 0 ? -5.5 : 5.5)], B.park(a.spot)); a.s = 0; a.phase = 'back';
  }
  function addRider(i) {
    const base = i % BASES.length, p = BASES[base].park(i);
    const a = { id: nextId++, kind: 'rider', len: KIND.rider.len, wid: KIND.rider.wid, vmax: KIND.rider.v, v: 0, spot: i, base, phase: 'drop', u: DROP - 1 - i * 4.5, x: p[0], y: p[1], hx: BASES[base].face[0], hy: BASES[base].face[1], moving: false };
    agents.push(a);
  }
  const EDGE_ENDS = () => Object.values(NODES).filter((n) => n.x === 0 || n.y === 0 || n.x === WX || n.y === WY).map((n) => n.k);
  let ENDS = null;
  // everyday traffic is kept busy around where the camera is; far-away vehicles quietly leave
  let ROADN = null, BUSN = null;
  function spawnTraffic(max) {
    if (agents.filter((a) => a.kind !== 'rider').length >= max) return;
    if (!ROADN) { ROADN = Object.values(NODES).filter((n) => n.out.some((o) => o.type === 'main' || o.type === 'sec' || o.type === 'canal')).map((n) => n.k); BUSN = ROADN.filter((k) => NODES[k].out.some((o) => o.type === 'main' || o.type === 'canal')); }
    const roll = hr(); const kind = roll < 0.4 ? 'car' : roll < 0.65 ? 'bike' : roll < 0.84 ? 'auto' : roll < 0.94 ? 'van' : 'bus';
    const pool = kind === 'bus' ? BUSN : ROADN, hc = hint(), pick = (ok) => { for (let k = 0; k < 25; k++) { const c = pool[Math.floor(hr() * pool.length)]; if (ok(NODES[c])) return c; } return null; };
    const from = pick((n) => { const d = Math.hypot(n.x - hc[0], n.y - hc[1]); return d > 420 && d < 1350; }); if (!from) return;
    const F = NODES[from], to = pick((n) => { const d = Math.hypot(n.x - F.x, n.y - F.y); return d > 700 && d < 2400; }); if (!to) return;
    const types = kind === 'bus' ? ['main', 'canal'] : ['main', 'sec', 'canal'];
    const keys = route(from, to, types); if (!keys || keys.length < 3) return;
    const path = nodePath(keys, kind === 'car' || kind === 'van' ? 'car' : 'slow'), st = at(path, 0);
    if (agents.some((o) => Math.hypot(o.x - st.x, o.y - st.y) < 40)) return;
    const K = KIND[kind];
    agents.push({ id: nextId++, kind, len: K.len, wid: K.wid, vmax: K.v * (0.85 + hr() * 0.25), v: K.v * 0.7, path, s: 0, phase: 'go', x: st.x, y: st.y, hx: st.hx, hy: st.hy, ci: Math.floor(hr() * 8), moving: true });
  }
  // the crossing a vehicle is heading into next, and how far it is
  function nextNode(a) {
    const keys = a.path.keys; if (!keys) return null;
    let best = null, bd = 1e9;
    for (const k of keys) { const n = NODES[k], dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy), along = dx * a.hx + dy * a.hy; if (d < 1e-3) continue; if (along > 0.5 * d && along < bd) { bd = along; best = n; } }
    return best ? { n: best, d: bd } : null;
  }
  function step(dt, maxTraffic) {
    simT += dt; spawnT -= dt; if (spawnT <= 0) { spawnTraffic(maxTraffic); spawnT = 0.18; }
    for (const a of agents) {
      if (a.kind === 'rider' && (a.phase === 'visit' || a.phase === 'drop')) {
        a.u += dt; a.moving = false;
        const ready = a.phase === 'visit' ? a.u > VISIT : a.u > DROP;
        if (ready) {   // look both ways before pulling out
          const bn = NODES[BASES[a.base].node], jx = a.phase === 'visit' ? a.x : bn.x, jy = a.phase === 'visit' ? a.y : bn.y;
          const busy = agents.some((o) => o !== a && o.moving && Math.hypot(o.x - jx, o.y - jy) < 50);
          if (busy) a.u -= dt; else if (a.phase === 'visit') backTrip(a); else if (!homeTrip(a)) a.u = 0;
        }
        continue;
      }
      let target = a.vmax;
      if (a.kind === 'rider') { const left = a.path.len - a.s; if (left < 50) target = Math.max(6, a.vmax * left / 50); }
      if (a.ghost > 0) { a.ghost -= dt; target = a.vmax * 0.5; }
      const axis = Math.abs(a.hy) > Math.abs(a.hx) ? 'v' : 'h';
      // crossings: red lights, and nobody crossing the other way
      const nn = nextNode(a);
      if (nn && nn.n.r > 8 && !(a.ghost > 0)) {
        const n = nn.n, rIn = (axis === 'v' ? n.ry : n.rx) + 4, inside = nn.d < rIn;
        if (!inside && nn.d < rIn + 26) {
          let stop = false;
          if (n.signal && !sigGreen(n, axis, simT)) stop = true;
          n.occ.forEach((ax, id) => { if (id !== a.id && ax !== axis) stop = true; });
          if (stop) target = Math.min(target, Math.max(0, (nn.d - rIn - 3) * 2));
          // claim the crossing only when it is free (one at a time decides, so two can never claim it together)
          if (!stop && nn.d < rIn + 6) n.occ.set(a.id, axis);
        }
      }
      if (a.inNode && (!nn || nn.n !== a.inNode)) { a.inNode.occ.delete(a.id); }
      a.inNode = nn && nn.d < (nn.n.r + 10) ? nn.n : null;
      if (a.inNode && !a.inNode.occ.has(a.id) && a.v > 1) a.inNode.occ.set(a.id, axis);
      // a safe gap to whoever is ahead in the same lane
      if (!(a.ghost > 0)) for (const o of agents) {
        if (o === a || (o.kind === 'rider' && (o.phase === 'visit' || o.phase === 'drop'))) continue;
        const rx = o.x - a.x, ry = o.y - a.y, ahead = rx * a.hx + ry * a.hy; if (ahead <= 0 || ahead > 80) continue;
        const lat = Math.abs(rx * a.hy - ry * a.hx), same = a.hx * o.hx + a.hy * o.hy, gap = ahead - (a.len + o.len) / 2;
        if (lat < (a.wid + o.wid) / 2 + 2.5 && same > 0.2) { if (gap < 5) target = 0; else if (gap < 34) target = Math.min(target, o.v * (gap - 5) / 29); }
        else if (same < 0.3 && lat < 14 && gap < 12 && !((a.wait || 0) > 4)) target = 0;   // something across the path: wait (but never forever)
      }
      a.v += Math.max(-140 * dt, Math.min(45 * dt, target - a.v)); if (a.v < 0) a.v = 0;
      a.s += a.v * dt; a.moving = a.v > 1.5;
      const q = at(a.path, a.s); a.x = q.x; a.y = q.y; if (Math.hypot(q.hx, q.hy) > 0.1) { a.hx = q.hx; a.hy = q.hy; }
      if (a.s >= a.path.len - 0.3) {
        if (a.inNode) a.inNode.occ.delete(a.id);
        if (a.kind !== 'rider') a.dead = true;
        else if (a.phase === 'go') { a.phase = 'visit'; a.u = 0; a.moving = false; a.hx = a.enter === 0 ? 1 : -1; a.hy = 0; }
        else { a.phase = 'drop'; a.u = 0; a.moving = false; a.hx = BASES[a.base].face[0]; a.hy = BASES[a.base].face[1]; }
      }
    }
    agents = agents.filter((a) => { if (a.dead) Object.values(NODES).forEach((n) => n.occ.delete(a.id)); return !a.dead; });
    // a vehicle stuck too long in a crossing queue lets go of its claims (no gridlock, ever)
    agents.forEach((a) => { const parked = a.kind === 'rider' && (a.phase === 'visit' || a.phase === 'drop'); a.wait = !parked && a.v < 3 ? (a.wait || 0) + dt : 0; if (a.wait > 9 && a.wait - dt <= 9) Object.values(NODES).forEach((n) => n.occ.delete(a.id));
      // last resort, so nothing is ever stuck on screen: traffic leaves the scene, a rider eases through
      if (a.wait > 16) { if (a.kind === 'rider') { a.ghost = 2.5; a.wait = 0; } else a.dead = true; }
      if (a.kind !== 'rider' && Math.hypot(a.x - CAM.tx, a.y - CAM.tz) > 2500) a.dead = true; });
    // claims left behind by anyone who has moved on are cleared
    const byId = new Map(agents.map((a) => [a.id, a]));
    Object.values(NODES).forEach((n) => { if (!n.occ.size) return; n.occ.forEach((ax, id) => { const o = byId.get(id); if (!o || o.dead || Math.hypot(o.x - n.x, o.y - n.y) > n.r + 34 || (o.wait > 3 && (Math.abs(o.x - n.x) > n.rx + 2 || Math.abs(o.y - n.y) > n.ry + 2))) n.occ.delete(id); }); });
    agents = agents.filter((a) => !a.dead);
  }

  // ---------- the 3D city (three.js, kept in the portal; jsDelivr as a spare) ----------
  const THREE_SRC = ['./three.module.min.js?v=160', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'];
  let G = null, gl = null, threeP = null;
  // A computer with graphics acceleration switched off draws 3D on the processor (very slow): it gets the gentle
  // moving picture instead. (localStorage fh_force3d=1 forces the 3D, for testing.)
  function softwareGL() {
    try { if (localStorage.getItem('fh_force3d') === '1') return false; } catch (_e) {}
    try { const c = document.createElement('canvas'), g = c.getContext('webgl') || c.getContext('experimental-webgl'); if (!g) return false;
      const e = g.getExtension('WEBGL_debug_renderer_info'), r = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL) || '') : '';
      return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r); } catch (_e) { return false; }
  }
  // For computers that cannot draw the 3D smoothly (graphics acceleration off, no 3D, a failure, too slow):
  // a recorded loop of this same city plays instead (a video is decoded by the computer's media chip, so it is smooth
  // everywhere). Data saver / reduced motion: the still picture, gently drifting.
  function vidSrc() { return getTheme() === 'dark' ? 'login-city-dark.mp4?v=1' : 'login-city.mp4?v=1'; }
  function posterMode(why) {
    const left = document.querySelector('#auth-screen .auth-left'); if (!left) return;
    if (raf) cancelAnimationFrame(raf); raf = 0; drop3D(); if (gl) gl.style.display = 'none'; if (ctx) ctx.clearRect(0, 0, 9999, 9999);
    document.documentElement.classList.add('fhs-early'); left.classList.add('fhs-kb');
    if (!POSTER) { try { console.info('FHS sign-in city: recorded loop (' + (why || 'fallback') + ')'); } catch (_e) {} }
    POSTER = true;
    if (!document.getElementById('fhs-poster')) { const d = document.createElement('div'); d.id = 'fhs-poster'; d.setAttribute('aria-hidden', 'true'); left.insertBefore(d, left.firstChild); }
    let saveData = false; try { saveData = !!(navigator.connection && navigator.connection.saveData); } catch (_e) {}
    if (saveData || reduce() || loginStyle() === 'city_still') return;
    let v = document.getElementById('fhs-video');
    if (!v) {
      v = document.createElement('video'); v.id = 'fhs-video'; v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.preload = 'auto';
      v.addEventListener('playing', () => v.classList.add('fhs-ready'));
      v.addEventListener('error', () => { v.remove(); });   // the drifting picture stays
      const pp = document.getElementById('fhs-poster'); left.insertBefore(v, pp ? pp.nextSibling : left.firstChild);
    }
    if (v.dataset.src !== vidSrc()) { v.classList.remove('fhs-ready'); v.dataset.src = vidSrc(); v.src = vidSrc(); }
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  }
  let POSTER = false;
  function canWebGL() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (_e) { return false; } }
  function loadThree() { if (!threeP) threeP = (async () => { for (const u of THREE_SRC) { try { const m = await import(u); if (m && m.WebGLRenderer) return m; } catch (_e) { /* next copy */ } } return null; })(); return threeP; }
  function ctex(T, w, h, draw, rep) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; }
  function radialTex(T, rgb, soft) { return ctex(T, 64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(soft || 0.35, 'rgba(' + rgb + ',.55)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }); }
  // flat pieces of ground merged into one mesh per material (roads, markings, pavements)
  function QB() {
    const pos = [], uv = [], idx = [];
    return {
      add(x0, z0, x1, z1, y, ru, rv, along) { const i = pos.length / 3; pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
        if (along === 'z') uv.push(0, 0, rv, 0, rv, ru, 0, ru); else uv.push(0, 0, ru, 0, ru, rv, 0, rv); idx.push(i, i + 2, i + 1, i, i + 3, i + 2); },
      mesh(T, mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.receiveShadow = true; return m; },
    };
  }
  const PAL3 = {
    light: { sky: '#2b3266', fog: '#2e3568', hemiS: '#c4cbe6', hemiG: '#3a3c48', hemi: 0.8, sun: '#ffe2c0', sunI: 1.2, land: '#323936', pave: '#545853', road: '#32353e', lane: '#3c3f46', mark: '#c9ccd4', median: '#4b6650', water: '#3d5878', bank: '#465c48',
      roofs: ['#b8ab92', '#a59f94', '#c2b59b', '#9c968c', '#b0a48a'], wall: '#d9d0bd', office: '#9aa0b2', officeRoof: '#7e8292', glassA: '#4d5878', glassB: '#5f6a8a', hosp: '#e4e6ee', hq: '#dcc89c', hqDark: '#a4916a', band: '#2a3a92', glass: '#6688dd',
      tree: '#55755a', tree2: '#62825f', trunk: '#5a4632', tank: '#23263a', lampOn: 0, win: 0, cars: ['#c9ccd6', '#8e96b0', '#e6e6ea', '#6b7698', '#b23a3a', '#2f3550', '#c7a250', '#476a8c'], bus: '#2f7f74', busTop: '#e9ecf2', auto: '#2f7a46', autoTop: '#e2b93b', van: '#e8e8ec',
      grade: 'rgba(20,28,80,.12)', top: 'rgba(20,28,80,' },
    dark: { sky: '#111733', fog: '#141a36', hemiS: '#a3abcc', hemiG: '#2a2d3c', hemi: 1.15, sun: '#c2ccec', sunI: 0.75, land: '#1b1e28', pave: '#2e313b', road: '#20222a', lane: '#282a32', mark: '#c9b06a', median: '#24443a', water: '#1d3b6e', bank: '#24402f',
      roofs: ['#8a8578', '#7f7b80', '#8e8676', '#76747a', '#857e70'], wall: '#a09886', office: '#55649c', officeRoof: '#4a5380', glassA: '#2c3b7c', glassB: '#36488c', hosp: '#b8bcd6', hq: '#cbb68a', hqDark: '#8d7c58', band: '#1f2c78', glass: '#f0c25c',
      tree: '#2f4a3a', tree2: '#385443', trunk: '#3a2e22', tank: '#14172a', lampOn: 1, win: 1, cars: ['#9ea3b8', '#5e6684', '#c4c5cc', '#465074', '#8a2f2f', '#262b44', '#9c8040', '#36506c'], bus: '#24615a', busTop: '#aeb4c6', auto: '#245e38', autoTop: '#b99a33', van: '#bfc0c8',
      grade: 'rgba(6,9,32,.10)', top: 'rgba(6,9,32,' },
  };
  function windowTex(T, kind, lit, q) {
    return ctex(T, 128, 128, (c, w, h) => {
      const r = rng(kind.length * 13 + (lit ? 5 : 0));
      if (kind === 'office') { c.fillStyle = lit ? '#000' : q.office; c.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 32) for (let x = 4; x < w; x += 21) { c.fillStyle = lit ? (r() < 0.36 ? '#ffd78a' : '#000') : (r() < 0.5 ? q.glassA : q.glassB); c.fillRect(x, y, 17, 21); } }
      else if (kind === 'hosp') { c.fillStyle = lit ? '#000' : q.hosp; c.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 32) for (let x = 6; x < w; x += 25) { c.fillStyle = lit ? (r() < 0.6 ? '#fff0c8' : '#000') : '#5d70b5'; c.fillRect(x, y, 15, 14); } }
      else { c.fillStyle = lit ? '#000' : q.wall; c.fillRect(0, 0, w, h); for (let y = 16; y < h; y += 64) for (let x = 14; x < w; x += 64) { c.fillStyle = lit ? (r() < 0.45 ? '#ffc96b' : '#000') : '#4f5c8c'; c.fillRect(x, y, 22, 28); if (!lit) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 2, y + 28, 26, 3); } } }
    }, true);
  }
  // plastered house fronts: windows with frames, a sunshade over each, a little weathering (2 x 2 windows per tile)
  function houseTex(T, lit, q) {
    return ctex(T, 256, 256, (c, w, h) => {
      const r = rng(lit ? 77 : 41);
      c.fillStyle = lit ? '#000' : '#f2eee6'; c.fillRect(0, 0, w, h);
      if (!lit) { for (let k = 0; k < 500; k++) { c.fillStyle = 'rgba(90,80,60,' + (r() * 0.05) + ')'; c.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 6); } c.fillStyle = 'rgba(0,0,0,.06)'; c.fillRect(0, h / 2 - 3, w, 3); c.fillRect(0, h - 3, w, 3); }
      for (let fy = 0; fy < 2; fy++) for (let fx = 0; fx < 2; fx++) {
        const x = fx * 128 + 36, y = fy * 128 + 36, ww = 56, wh = 62;
        if (lit) { c.fillStyle = r() < 0.5 ? '#ffcf7a' : '#000'; c.fillRect(x + 6, y + 6, ww - 12, wh - 12); continue; }
        c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - 6, y - 14, ww + 12, 10);            // sunshade shadow
        c.fillStyle = '#d8d2c6'; c.fillRect(x - 8, y - 18, ww + 16, 6);                      // the sunshade
        c.fillStyle = '#6b5a48'; c.fillRect(x, y, ww, wh);                                     // frame
        c.fillStyle = r() < 0.5 ? '#5e6f96' : '#6f7fa3'; c.fillRect(x + 5, y + 5, ww - 10, wh - 10);   // glass
        c.fillStyle = '#6b5a48'; c.fillRect(x + ww / 2 - 2, y, 4, wh); c.fillRect(x, y + wh / 2 - 2, ww, 4);
        c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 7, y + 7, 10, wh - 14);
        c.fillStyle = '#cfc8bb'; c.fillRect(x - 4, y + wh, ww + 8, 5);                        // sill
      }
    }, true);
  }
  // shops below, flats above: shutters, signboards, awnings
  function shopTex(T, lit, q) {
    return ctex(T, 256, 256, (c, w, h) => {
      const r = rng(lit ? 9 : 5), signs = ['#c8402f', '#2f6cf0', '#2f8f5a', '#e0a020', '#7a3fb0', '#d0662a'];
      c.fillStyle = lit ? '#000' : '#ebe4d6'; c.fillRect(0, 0, w, h);
      for (let fl = 0; fl < 2; fl++) for (let k = 0; k < 3; k++) { const x = 14 + k * 82, y = 14 + fl * 72;
        if (lit) { c.fillStyle = r() < 0.55 ? '#ffd27c' : '#000'; c.fillRect(x + 6, y + 6, 50, 40); continue; }
        c.fillStyle = '#d6cdbd'; c.fillRect(x - 4, y - 6, 66, 5); c.fillStyle = '#5d6c92'; c.fillRect(x, y, 58, 48); c.fillStyle = '#e9e2d4'; c.fillRect(x + 27, y, 4, 48); }
      // ground floor: a signboard over each of two shops, shutters / lit shop fronts
      for (let k = 0; k < 2; k++) { const x = 6 + k * 126;
        c.fillStyle = signs[Math.floor(r() * signs.length)]; c.fillRect(x, 160, 118, 26);
        c.fillStyle = 'rgba(255,255,255,.85)'; for (let t = 0; t < 5; t++) c.fillRect(x + 12 + t * 20, 168, 12, 8);
        c.fillStyle = lit ? '#ffe0a0' : (r() < 0.5 ? '#8a8f9c' : '#4b5676'); c.fillRect(x + 4, 190, 110, 64);
        if (!lit) { c.fillStyle = 'rgba(0,0,0,.12)'; for (let yy = 192; yy < 254; yy += 5) c.fillRect(x + 4, yy, 110, 1); } }
    }, true);
  }
  // boxes merged into one shape: group 0 = walls with the facade picture, group 1 = plain (roof, parapet, slabs)
  function mergeBoxes(T, parts) {
    const pos = [], nor = [], uv = [], ia = [], ib = []; let base = 0;
    parts.forEach((pt) => {
      const [w, h, d] = pt.s, g = new T.BoxGeometry(w, h, d), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index.array;
      for (let i = 0; i < P.count; i++) { const f = Math.floor(i / 4), side = f !== 2 && f !== 3;
        pos.push(P.getX(i) + pt.p[0], P.getY(i) + pt.p[1], P.getZ(i) + pt.p[2]); nor.push(N.getX(i), N.getY(i), N.getZ(i));
        uv.push(U.getX(i) * (side ? (f < 2 ? d : w) / (pt.tu || 34) : 1), U.getY(i) * (side ? h / (pt.tv || 22) : 1)); }
      for (let f = 0; f < 6; f++) { const arr = (f !== 2 && f !== 3 && !pt.plain) ? ia : ib; for (let k = f * 6; k < f * 6 + 6; k++) arr.push(I[k] + base); }
      base += P.count; g.dispose();
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(ia.concat(ib)); geo.addGroup(0, ia.length, 0); geo.addGroup(ia.length, ib.length, 1); return geo;
  }
  const parapet = (w, d, y, hgt) => [{ s: [w, hgt, 1], p: [0, y, d / 2 - 0.5], plain: true }, { s: [w, hgt, 1], p: [0, y, -d / 2 + 0.5], plain: true }, { s: [1, hgt, d - 2], p: [w / 2 - 0.5, y, 0], plain: true }, { s: [1, hgt, d - 2], p: [-w / 2 + 0.5, y, 0], plain: true }];
  // three kinds of Lahore house (front = +z, towards the lane) and a shop-house; [parts, roof height]
  const HOUSE = [
    [[{ s: [34, 22, 32], p: [0, 11, 0] }, ...parapet(34, 32, 23.4, 2.8), { s: [11, 8, 10], p: [-9, 26, -8], plain: true }, { s: [32, 0.6, 2.4], p: [0, 10.6, 17.2], plain: true }], 22],
    [[{ s: [30, 33, 32], p: [0, 16.5, 0] }, ...parapet(30, 32, 34.4, 2.8), { s: [10, 8, 10], p: [8, 37, -8], plain: true },
      { s: [22, 0.8, 4.4], p: [-2, 11, 18.2], plain: true }, { s: [22, 0.8, 4.4], p: [-2, 22, 18.2], plain: true }, { s: [22, 2.8, 0.4], p: [-2, 12.8, 20.2], plain: true }, { s: [22, 2.8, 0.4], p: [-2, 23.8, 20.2], plain: true }], 33],
    [[{ s: [36, 12, 32], p: [0, 6, 0] }, ...parapet(36, 32, 13.2, 2.4), { s: [13, 0.8, 7], p: [10, 9.6, 19.5], plain: true }, { s: [0.9, 9.4, 0.9], p: [4.5, 4.7, 22.4], plain: true }, { s: [0.9, 9.4, 0.9], p: [15.5, 4.7, 22.4], plain: true }], 12],
  ];
  const SHOP = [[{ s: [30, 33, 30], p: [0, 16.5, 0], tu: 30, tv: 33 }, ...parapet(30, 30, 34.4, 2.6), { s: [28, 0.7, 4], p: [0, 11.4, 17], plain: true }], 33];
  const WALLS = { light: ['#d9d0bf', '#dcc6b6', '#d4cba8', '#dedad2', '#c6cdbd', '#d6bca8', '#cbc6bd', '#d2bb98', '#c3cad2'], dark: ['#b8ae9a', '#bba190', '#b2a888', '#c2bfb8', '#a3ad9a', '#b8987e', '#a8a29a', '#b0946c', '#9ea8b2'] };
  // big instanced meshes are cut into tiles, so whatever is outside the camera's view is skipped (much faster)
  function splitInstances(T, scene) {
    const TILE = 900, M = new T.Matrix4(), C = new T.Color(), todo = [];
    scene.traverse((o) => { if (o.isInstancedMesh && o.count > 240 && !o.userData.noSplit) todo.push(o); });
    todo.forEach((o) => {
      const groups = new Map();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const k = Math.floor(M.elements[12] / TILE) + ',' + Math.floor(M.elements[14] / TILE); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); }
      groups.forEach((ids) => {
        const m = new T.InstancedMesh(o.geometry, o.material, ids.length);
        ids.forEach((id, j) => { o.getMatrixAt(id, M); m.setMatrixAt(j, M); if (o.instanceColor) { o.getColorAt(id, C); m.setColorAt(j, C); } });
        m.renderOrder = o.renderOrder; m.computeBoundingSphere(); o.parent.add(m);
      });
      o.parent.remove(o);
    });
  }
  // a vehicle made of many little parts is baked into one shape (one draw instead of dozens); shapes are shared
  const BAKED = new Map();
  function bakeParts(T, root, skip) {
    root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(), rel = new T.Matrix4(), list = [];
    const blocked = (o) => { for (let p = o; p && p !== root; p = p.parent) if (skip && skip.has(p)) return true; return false; };
    root.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial && !o.material.map && !o.material.transparent && !blocked(o)) list.push(o); });
    if (!list.length) return null;
    const pos = [], nor = [], col = [];
    list.forEach((o) => {
      rel.multiplyMatrices(inv, o.matrixWorld); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(rel);
      const P = g.attributes.position, N = g.attributes.normal, c = o.material.color;
      for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c.r, c.g, c.b); }
      g.dispose(); o.parent.remove(o);
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.computeBoundingSphere(); return geo;
  }
  let BAKEMAT = null;
  function bakedMesh(T, geo) { if (!BAKEMAT) BAKEMAT = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 }); return new T.Mesh(geo, BAKEMAT); }
  function scaleUV(geo, w, h, d, tile) { const uv = geo.attributes.uv; for (let f = 0; f < 6; f++) { if (f === 2 || f === 3) continue; const sx = (f < 2 ? d : w) / tile, sy = h / tile; for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); } uv.needsUpdate = true; }

  function build3D(T, L, dark) {
    const q = PAL3[dark ? 'dark' : 'light'];
    const renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25) * (Q.scale || 1)); renderer.setSize(L.W, L.H, false);
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = dark ? 1.0 : 0.8;
    const shadows = false; renderer.shadowMap.enabled = false;   // v146: no shadow pass (it doubled the work and made slower computers stutter) renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(); scene.background = new T.Color(q.sky); scene.fog = new T.Fog(q.fog, 900, 3400);   // a soft haze: the city fades into the distance
    const camera = new T.PerspectiveCamera(38, L.W / L.H, 2, 4200);
    scene.add(new T.HemisphereLight(q.hemiS, q.hemiG, q.hemi)); const fill = new T.DirectionalLight(dark ? '#9fb0ff' : '#fff1de', dark ? 0.55 : 0.6); scene.add(fill, fill.target);
    const sun = new T.DirectionalLight(q.sun, q.sunI); scene.add(sun, sun.target);
    if (shadows) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.8; }
    const M = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.9 }, o));
    // ground, pavements, roads, markings
    const land = new T.Mesh(new T.PlaneGeometry(30000, 30000), M({ color: q.land, roughness: 1 })); land.rotation.x = -Math.PI / 2; land.position.set(WX / 2, -0.4, WY / 2); land.receiveShadow = true; scene.add(land);
    const pave = QB(), asph = QB(), lanes = QB(), dash = QB(), solid = QB(), med = QB(), kerb = QB(), zeb = QB(), water = QB(), bank = QB();
    for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
      const x0 = i === 2 ? CR_E + 15 : i * S + (i * S === MAINX ? 36 : 15), x1 = i === 1 ? CR_W - 15 : (i + 1) * S - ((i + 1) * S === MAINX ? 36 : 15);
      const z0 = j * S + (j * S === MAINY ? 36 : 15), z1 = (j + 1) * S - ((j + 1) * S === MAINY ? 36 : 15);
      pave.add(x0, z0, x1, z1, 0.05, (x1 - x0) / 40, (z1 - z0) / 40);
    }
    // the city carries on past the streets the riders use: more neighbourhoods all the way to the horizon
    const XT = L.phone ? 3 : 4, E0 = -XT * S, E1 = WX + XT * S, EXTH = [];
    water.add(CANAL - CW, E0, CANAL + CW, E1, -0.6, 1, (E1 - E0) / 120, 'z');
    bank.add(CR_W + 15, E0, CANAL - CW, E1, 0.02, 1, 1); bank.add(CANAL + CW, E0, CR_E - 15, E1, 0.02, 1, 1);
    for (let i = -XT; i < NB + XT; i++) for (let j = -XT; j < NB + XT; j++) {
      if (i >= 0 && i < NB && j >= 0 && j < NB) continue;
      const x0 = i === 2 ? CR_E + 15 : i * S + 15, x1 = i === 1 ? CR_W - 15 : (i + 1) * S - 15, z0 = j * S + 15, z1 = (j + 1) * S - 15;
      pave.add(x0, z0, x1, z1, 0.05, (x1 - x0) / 40, (z1 - z0) / 40);
      [j * S + S / 3, j * S + 2 * S / 3].forEach((ly) => { lanes.add(x0 - 15, ly - 11, x1 + 15, ly + 11, 0.12, 1, 1);
        for (let x = x0 + 21; x < x1 - 15; x += 44) [-1, 1].forEach((sd) => EXTH.push({ x, cy: ly + sd * 41, side: sd })); });
    }
    const roadAt = (c, w, along, lo, hi) => { if (along === 'x') asph.add(lo, c - w / 2, hi, c + w / 2, 0.1, (hi - lo) / 30, w / 30); else asph.add(c - w / 2, lo, c + w / 2, hi, 0.1, w / 30, (hi - lo) / 30, 'z'); };
    for (let j = -XT; j <= NB + XT; j++) { const y = j * S, w = y === MAINY ? 72 : 30; if (j < 0 || j > NB) roadAt(y, w, 'x', E0, E1); else { roadAt(y, w, 'x', E0, -w / 2); roadAt(y, w, 'x', WX + w / 2, E1); } }
    COLX.concat([CR_W, CR_E]).concat(Array.from({ length: XT }, (_, k) => -(k + 1) * S)).concat(Array.from({ length: XT }, (_, k) => WX + (k + 1) * S)).forEach((x) => {
      const w = x === MAINX ? 72 : 30; if (x < 0 || x > WX) roadAt(x, w, 'z', E0, E1); else { roadAt(x, w, 'z', E0, -w / 2); roadAt(x, w, 'z', WY + w / 2, E1); } });
    const NR = (k) => NODES[k];
    EDGES.forEach((e) => {
      const a = NR(e.a), b = NR(e.b), w = RW[e.type], vert = a.x === b.x;
      const lo = vert ? Math.min(a.y, b.y) : Math.min(a.x, b.x), hi = vert ? Math.max(a.y, b.y) : Math.max(a.x, b.x), c = vert ? a.x : a.y;
      const ra = vert ? (a.y < b.y ? a : b).ry : (a.x < b.x ? a : b).rx, rb = vert ? (a.y < b.y ? b : a).ry : (a.x < b.x ? b : a).rx;
      const Q = e.type === 'lane' || e.type === 'drive' ? lanes : asph, y = e.type === 'lane' || e.type === 'drive' ? 0.12 : 0.1;
      const ext = (e.type === 'lane' || e.type === 'drive') ? 0 : w / 2;
      if (vert) Q.add(c - w / 2, lo - ext, c + w / 2, hi + ext, y, w / 30, (hi - lo) / 30, 'z'); else Q.add(lo - ext, c - w / 2, hi + ext, c + w / 2, y, (hi - lo) / 30, w / 30);
      const m0 = lo + Math.max(ra, 6) + 6, m1 = hi - Math.max(rb, 6) - 6; if (m1 - m0 < 10 || e.type === 'lane' || e.type === 'drive') return;
      const line = (off, wd, Qm, rep) => { if (vert) Qm.add(c + off - wd / 2, m0, c + off + wd / 2, m1, 0.18, 1, (m1 - m0) / rep, 'z'); else Qm.add(m0, c + off - wd / 2, m1, c + off + wd / 2, 0.18, (m1 - m0) / rep, 1); };
      if (e.type === 'main') { line(0, 8, med, 40); line(-4.5, 1.2, kerb, 6); line(4.5, 1.2, kerb, 6); line(-21, 0.9, dash, 20); line(21, 0.9, dash, 20); line(-34, 0.7, solid, 20); line(34, 0.7, solid, 20); }
      else { line(0, 0.9, dash, 20); line(-14, 0.6, solid, 20); line(14, 0.6, solid, 20); }
    });
    Object.values(NODES).forEach((n) => { if (!n.signal) return; [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => { const rx = n.rx || 15, ry = n.ry || 15;
      if (dx === 0) zeb.add(n.x - rx, n.y + dy * (ry + 2) - (dy > 0 ? 0 : 9), n.x + rx, n.y + dy * (ry + 2) + (dy > 0 ? 9 : 0), 0.2, rx / 3, 1); else zeb.add(n.x + dx * (rx + 2) - (dx > 0 ? 0 : 9), n.y - ry, n.x + dx * (rx + 2) + (dx > 0 ? 9 : 0), n.y + ry, 0.2, 1, ry / 3, 'z'); }); });
    const asphT = ctex(T, 128, 128, (c, w, h) => { c.fillStyle = q.road; c.fillRect(0, 0, w, h); const r = rng(3); for (let k = 0; k < 900; k++) { c.fillStyle = 'rgba(255,255,255,' + (r() * 0.05) + ')'; c.fillRect(r() * w, r() * h, 1.5, 1.5); } }, true);
    const paveT = ctex(T, 128, 128, (c, w, h) => { c.fillStyle = q.pave; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < w; k += 16) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, h); c.moveTo(0, k); c.lineTo(w, k); c.stroke(); } }, true);
    const dashT = ctex(T, 16, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = q.mark; c.fillRect(0, 0, w, h * 0.5); }, true);
    const kerbT = ctex(T, 16, 32, (c, w, h) => { c.fillStyle = '#f0c63b'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#1a1a1a'; c.fillRect(0, h / 2, w, h / 2); }, true);
    const zebT = ctex(T, 32, 16, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = q.mark; c.fillRect(0, 0, w * 0.5, h); }, true);
    const waterT = ctex(T, 128, 128, (c, w, h) => { c.fillStyle = q.water; c.fillRect(0, 0, w, h); const r = rng(8); for (let k = 0; k < 60; k++) { c.fillStyle = 'rgba(255,255,255,' + (0.04 + r() * 0.07) + ')'; c.fillRect(r() * w, r() * h, 8 + r() * 26, 1.5); } }, true);
    scene.add(pave.mesh(T, M({ map: paveT })), asph.mesh(T, M({ map: asphT })), lanes.mesh(T, M({ color: q.lane })), bank.mesh(T, M({ color: q.bank })));
    const tm = (map, o) => M(Object.assign({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }, o || {}));
    scene.add(dash.mesh(T, tm(dashT)), solid.mesh(T, M({ color: q.mark, polygonOffset: true, polygonOffsetFactor: -2 })), med.mesh(T, M({ color: q.median })), kerb.mesh(T, M({ map: kerbT, polygonOffset: true, polygonOffsetFactor: -3 })), zeb.mesh(T, tm(zebT)));
    const waterMesh = water.mesh(T, M({ map: waterT, roughness: 0.25, metalness: 0.15 })); scene.add(waterMesh);
    // buildings
    const homeWin = windowTex(T, 'home', false, q), offWin = windowTex(T, 'office', false, q), hospWin = windowTex(T, 'hosp', false, q);
    const lit = (base, kind) => { if (!q.win) return base; base.emissive = new T.Color('#ffffff'); base.emissiveMap = windowTex(T, kind, true, q); base.emissiveIntensity = 0.75; return base; };
    const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), V3 = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), YAX = new T.Vector3(0, 1, 0), col = new T.Color(), r = rng(21);
    const facadeMat = (tex, litTex) => { const m = M({ map: tex, roughness: 0.92 }); if (litTex) { m.emissive = new T.Color('#ffffff'); m.emissiveMap = litTex; m.emissiveIntensity = 0.85; } return m; };
    const hMat = [facadeMat(houseTex(T, false, q), q.win ? houseTex(T, true, q) : null), M({ color: '#f4f0e8', roughness: 0.95 })];
    const sMat = [facadeMat(shopTex(T, false, q), q.win ? shopTex(T, true, q) : null), M({ color: '#efe9de', roughness: 0.95 })];
    const walls = WALLS[dark ? 'dark' : 'light'];
    // every home, its style, colour and roof tank
    const ALLH = HOMES.concat(EXTH), lists = [[], [], []], tankAt = [];
    const gardens = [];
    ALLH.forEach((h, i) => { const k = r(), st = k < 0.46 ? 0 : k < 0.74 ? 1 : 2; h.style = st; h.jx = (r() - 0.5) * 4; h.sy = 0.88 + r() * 0.3;
      if (h.li === undefined && r() < 0.1) { gardens.push(h); return; }   // an empty plot: a garden with trees
      lists[st].push(h); tankAt.push([h, st]); });
    const SC = new T.Vector3(); const place = (m, i, x, z, rot, sy) => { Q4.setFromAxisAngle(YAX, rot); M4.compose(V3.set(x, 0, z), Q4, SC.set(1, sy || 1, 1)); m.setMatrixAt(i, M4); };
    HOUSE.forEach(([parts], st) => { const L2 = lists[st]; if (!L2.length) return; const m = new T.InstancedMesh(mergeBoxes(T, parts), hMat, L2.length);
      L2.forEach((h, i) => { place(m, i, h.x + (h.li === undefined ? h.jx : 0), h.cy, h.side > 0 ? Math.PI : 0, h.sy); m.setColorAt(i, col.set(walls[(i * 7 + st * 3) % walls.length])); });
      m.castShadow = shadows; m.receiveShadow = shadows; scene.add(m); });
    // every house has its front door (and a step) facing the lane; a visited house swaps in a door that opens
    const housed = lists[0].concat(lists[1], lists[2]).filter((h) => h.li !== undefined);   // doors on the city's own streets (the far suburbs are too small to see them)
    const dGeo = new T.BoxGeometry(4.8, 8.8, 0.6), dFrame = new T.BoxGeometry(6.2, 9.8, 0.3), dStep = new T.BoxGeometry(7, 0.8, 2.2);
    const doorsI = new T.InstancedMesh(dGeo, M({ color: dark ? '#5a3e26' : '#6e4b2c', roughness: 0.7 }), housed.length), framesI = new T.InstancedMesh(dFrame, M({ color: dark ? '#6a6458' : '#cfc7b8' }), housed.length), stepsI = new T.InstancedMesh(dStep, M({ color: dark ? '#55534e' : '#bdb6a8' }), housed.length);
    housed.forEach((h, i) => { const x = h.x + (h.li === undefined ? h.jx : 0), f = h.cy - h.side * 16; h.dIdx = i;
      M4.makeTranslation(x, 4.4, f - h.side * 0.32); doorsI.setMatrixAt(i, M4); M4.makeTranslation(x, 4.9, f - h.side * 0.16); framesI.setMatrixAt(i, M4); M4.makeTranslation(x, 0.4, f - h.side * 1.1); stepsI.setMatrixAt(i, M4); });
    [doorsI, framesI, stepsI].forEach((m) => { m.userData.noSplit = true; scene.add(m); });
    // shopping streets: shop-houses round the edge of each market block, facing the roads
    const shops = [];
    for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
      if (BLOCK[i + ',' + j] !== 'market') continue;
      const ex0 = (i === 2 ? CR_E + 15 : i * S + (i * S === MAINX ? 36 : 15)) + 24, ex1 = (i === 1 ? CR_W - 15 : (i + 1) * S - ((i + 1) * S === MAINX ? 36 : 15)) - 24;
      const ez0 = j * S + (j * S === MAINY ? 36 : 15) + 24, ez1 = (j + 1) * S - ((j + 1) * S === MAINY ? 36 : 15) - 24;
      const ctr = CENTERS.find((c) => c.cx > i * S && c.cx < (i + 1) * S && c.y0 === j * S);
      for (let x = ex0 + 16; x <= ex1 - 16; x += 32) { if (!ctr || Math.abs(x - ctr.cx) > 52) shops.push([x, ez0 - 2, Math.PI]); shops.push([x, ez1 + 2, 0]); }
      for (let z = ez0 + 46; z <= ez1 - 46; z += 32) { shops.push([ex0 - 2, z, -Math.PI / 2]); shops.push([ex1 + 2, z, Math.PI / 2]); }
      const mz = (ez0 + ez1) / 2; for (let x = ex0 + 52; x <= ex1 - 52; x += 32) { shops.push([x, mz - 16, Math.PI]); shops.push([x, mz + 16, 0]); }   // a back row too, so no block stands empty
    }
    if (shops.length) { const m = new T.InstancedMesh(mergeBoxes(T, SHOP[0]), sMat, shops.length); shops.forEach((sp, i) => { place(m, i, sp[0], sp[1], sp[2]); m.setColorAt(i, col.set(walls[(i * 5) % walls.length])); }); m.castShadow = shadows; m.receiveShadow = shadows; scene.add(m); }
    const tanks = new T.InstancedMesh(new T.CylinderGeometry(1.9, 1.9, 3.4, 8), M({ color: q.tank, roughness: 0.6 }), tankAt.length);
    tankAt.forEach(([h, st], i) => { const ht = HOUSE[st][1], f = h.side > 0 ? -1 : 1; M4.makeTranslation(h.x + 8 * f, ht * h.sy + 3.2, h.cy - 8 * f); tanks.setMatrixAt(i, M4); });
    tanks.castShadow = shadows; scene.add(tanks);
    const trees = [];
    const offSide = lit(M({ map: offWin, roughness: 0.4, metalness: 0.2 }), 'office'), offRoof = M({ color: q.officeRoof }); if (offSide.emissiveMap) offSide.emissiveIntensity = 0.45;
    const podMat = M({ color: dark ? '#7a7f96' : '#c9cbd4', roughness: 0.8 });
    const office = (x, z, w, d, h) => { const pod = new T.Mesh(new T.BoxGeometry(w + 10, 12, d + 10), podMat); pod.position.set(x + w / 2, 6, z + d / 2); pod.receiveShadow = shadows; scene.add(pod);
      const g = new T.BoxGeometry(w, h, d); scaleUV(g, w, h, d, 20); const m = new T.Mesh(g, [offSide, offSide, offRoof, offRoof, offSide, offSide]); m.position.set(x + w / 2, h / 2, z + d / 2); m.castShadow = shadows; m.receiveShadow = shadows; scene.add(m);
      if (h > 120) { const top = new T.Mesh(new T.BoxGeometry(w * 0.4, 12, d * 0.35), M({ color: q.officeRoof })); top.position.set(x + w * 0.6, h + 6, z + d * 0.4); scene.add(top); } };
    for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
      const kind = BLOCK[i + ',' + j], x0 = i * S + 30, z0 = j * S + 30, x1 = (i + 1) * S - 30, z1 = (j + 1) * S - 30, rr2 = rng(i * 31 + j * 7);
      if (kind === 'office') { for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const w = 90 + rr2() * 30, d = 90 + rr2() * 30; office(x0 + a * 135 + 4, z0 + b * 135 + 4, w, d, 40 + rr2() * 95); } }
      else if (kind === 'park') { for (let k = 0; k < 40; k++) trees.push([x0 + rr2() * (x1 - x0), z0 + rr2() * (z1 - z0), 7 + rr2() * 5]); }
      else if (kind === 'hosp') {
        const g = new T.BoxGeometry(220, 70, 140); scaleUV(g, 220, 70, 140, 22); const hm = lit(M({ map: hospWin, roughness: 0.7 }), 'hosp');
        const m = new T.Mesh(g, [hm, hm, M({ color: q.hosp }), hm, hm, hm]); m.position.set(x0 + 130, 35, z0 + 100); m.castShadow = shadows; scene.add(m);
        const sign = ctex(T, 512, 128, (c, w, h) => { c.fillStyle = '#2d48c0'; rr(c, 0, 0, w, h, 18); c.fill(); c.fillStyle = '#fff'; c.font = '700 74px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HOSPITAL', w / 2 + 40, h / 2 + 4);
          c.fillRect(46, 38, 52, 18); c.fillRect(63, 21, 18, 52); });
        const sp = new T.Mesh(new T.PlaneGeometry(90, 22), new T.MeshBasicMaterial({ map: sign })); sp.position.set(x0 + 130, 58, z0 + 170.6); scene.add(sp);
        office(x0 + 10, z0 + 200, 100, 50, 60); office(x0 + 140, z0 + 205, 100, 45, 90);
      }
    }
    // the canal's banks are thick with trees, as on Canal Road; trees line the boulevards and the homes' gardens
    for (let z = E0; z < E1; z += 16) { trees.push([CR_W + 22 + (z % 3), z, 8]); trees.push([CANAL - CW - 6, z + 8, 7]); trees.push([CANAL + CW + 6, z, 7]); trees.push([CR_E - 22, z + 8, 8]); }
    for (let v = 40; v < WX; v += 34) { if (Math.abs(v - MAINY) > 60) trees.push([MAINX, v, 5]); if (Math.abs(v - MAINX) > 60) trees.push([v, MAINY, 5]); }
    const tr = rng(5);
    ALLH.forEach((h) => { if (tr() < (L.phone ? 0.45 : 0.75)) trees.push([h.x + 22, h.cy - h.side * 19, 4.5 + tr() * 2.5]); });   // street trees between the houses
    gardens.forEach((h) => { for (let k = 0; k < 3; k++) trees.push([h.x + (tr() - 0.5) * 26, h.cy + (tr() - 0.5) * 26, 5 + tr() * 3]); });
    const trunk = new T.InstancedMesh(new T.CylinderGeometry(0.7, 1, 7, 5), M({ color: q.trunk }), trees.length), crown = new T.InstancedMesh(new T.IcosahedronGeometry(1, L.phone ? 0 : 1), M({ color: q.tree, flatShading: true }), trees.length);
    trees.forEach((t, i) => { M4.makeTranslation(t[0], 3.5, t[1]); trunk.setMatrixAt(i, M4); M4.makeScale(t[2], t[2] * 0.9, t[2]); M4.setPosition(t[0], 6 + t[2] * 0.8, t[1]); crown.setMatrixAt(i, M4); crown.setColorAt(i, col.set(i % 3 ? q.tree : q.tree2)); });
    crown.castShadow = shadows; scene.add(trunk, crown);
    G = { sdoors: [] };   // filled in below; the full G is set at the end
    buildHQ(T, scene, q, shadows, lit);
    CENTERS.forEach((c) => buildCenter(T, scene, q, shadows, c));
    // bridge railings where roads cross the canal
    ROWY.forEach((y) => { [-1, 1].forEach((s) => { const rail = new T.Mesh(new T.BoxGeometry(CR_E - CR_W - 30, 3, 1.2), M({ color: '#c8ccd8' })); rail.position.set(CANAL, 1.5, y + s * (y === MAINY ? 37 : 16)); scene.add(rail); }); });
    // street lamps, and at night the pools of light they throw on the road
    const lamps = []; EDGES.forEach((e) => { if (e.type === 'lane' || e.type === 'drive' || e.type === 'sec') return; const a = NR(e.a), b = NR(e.b), l = Math.hypot(b.x - a.x, b.y - a.y);
      for (let s = 40; s < l - 20; s += 80) { const x = a.x + (b.x - a.x) * s / l, y = a.y + (b.y - a.y) * s / l, vert = a.x === b.x, off = RW[e.type] / 2 + 3; lamps.push(vert ? [x - off, y, 1] : [x, y - off, 0]); lamps.push(vert ? [x + off, y, -1] : [x, y + off, 0]); } });
    const pole = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.7, 22, 5), M({ color: '#3a3f55' }), lamps.length), head = new T.InstancedMesh(new T.BoxGeometry(5, 1, 2), new T.MeshBasicMaterial({ color: q.lampOn ? '#ffe2a0' : '#8a90a8' }), lamps.length);
    lamps.forEach((l, i) => { M4.makeTranslation(l[0], 11, l[1]); pole.setMatrixAt(i, M4); M4.makeTranslation(l[0], 22, l[1]); head.setMatrixAt(i, M4); }); scene.add(pole, head);
    if (q.lampOn) { const pool = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: radialTex(T, '255,210,130', 0.25), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.42 }), lamps.length);
      lamps.forEach((l, i) => { const m = new T.Matrix4().makeRotationX(-Math.PI / 2); m.scale(new T.Vector3(l[2] ? 34 : 70, l[2] ? 70 : 34, 1)); m.setPosition(l[0] + (l[2] ? l[2] * 10 : 0), 0.3, l[1] + (l[2] ? 0 : (l[1] % 2 ? 1 : -1) * 0)); pool.setMatrixAt(i, m); }); pool.renderOrder = 2; scene.add(pool); }
    // traffic lights
    const sigs = []; Object.values(NODES).forEach((n) => { if (!n.signal) return; const rx = n.rx + 4, ry = n.ry + 4;
      [[-rx, -ry, 'h'], [rx, ry, 'h'], [rx, -ry, 'v'], [-rx, ry, 'v']].forEach(([dx, dy, ax]) => { const p = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 13, 5), M({ color: '#25283a' })); p.position.set(n.x + dx, 6.5, n.y + dy); scene.add(p);
        const bulb = new T.Mesh(new T.SphereGeometry(1.5, 10, 8), new T.MeshBasicMaterial({ color: '#4fd08a' })); bulb.position.set(n.x + dx, 14, n.y + dy); scene.add(bulb); sigs.push({ bulb, n, ax }); }); });
    G = { sdoors: G.sdoors, doorsI, framesI, stepsI, T, renderer, scene, camera, sun, fill, q, dark, shadows, sigs, waterT, veh: new Map(), cast: new Map(), glow: radialTex(T, '255,214,120'), cone: null, pinTex: null, logoTex: null, cam: null };
    if (logoOk()) { G.logoTex = new T.Texture(logo); G.logoTex.colorSpace = T.SRGBColorSpace; G.logoTex.needsUpdate = true; }
    splitInstances(T, scene);
    G.pinTex = ctex(T, 128, 128, (c, w) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 4, 0, 7); c.fill(); c.strokeStyle = '#2f52d2'; c.lineWidth = 9; c.stroke(); if (logoOk()) c.drawImage(logo, w * 0.24, w * 0.24, w * 0.52, w * 0.52); });
    G.cone = ctex(T, 64, 128, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(255,236,190,.85)'); g.addColorStop(1, 'rgba(255,236,190,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(w * 0.42, h); c.lineTo(0, 0); c.lineTo(w, 0); c.lineTo(w * 0.58, h); c.fill(); });
  }
  // Chughtai Lab head office, after the photos: beige stone, blue window bands, the logo high on the front,
  // a glass ground floor with blue frames and the CHUGHTAI LAB sign; the front faces the Main Boulevard (west).
  function buildHQ(T, scene, q, shadows, lit) {
    const { x, y, w, d, H } = HQ;
    const face = (cw, ch, main) => ctex(T, cw, ch, (c) => {
      c.fillStyle = q.hq; c.fillRect(0, 0, cw, ch); for (let yy = 0; yy < ch; yy += 16) { c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(0, yy, cw, 1); }
      const bands = main ? 6 : 7;
      for (let k = 0; k < bands; k++) { const yy = ch * (0.26 + k * 0.08); c.fillStyle = q.band; c.fillRect(cw * (main ? 0.3 : 0.1), yy, cw * (main ? 0.62 : 0.8), ch * 0.05); c.fillStyle = q.glass; c.fillRect(cw * (main ? 0.312 : 0.112), yy + ch * 0.007, cw * (main ? 0.596 : 0.776), ch * 0.036); }
      if (main) {
        c.fillStyle = q.hqDark; c.fillRect(cw * 0.08, ch * 0.2, cw * 0.14, ch * 0.6);
        c.fillStyle = q.hqDark; c.fillRect(cw * 0.16, ch * 0.03, cw * 0.68, ch * 0.08); for (let k = 0; k < 4; k++) { c.fillStyle = q.band; c.fillRect(cw * (0.2 + k * 0.155), ch * 0.045, cw * 0.1, ch * 0.05); }
        const ls = cw * 0.2; c.fillStyle = '#fff'; c.fillRect(cw / 2 - ls / 2 - 8, ch * 0.125, ls + 16, ls + 16); if (logoOk()) c.drawImage(logo, cw / 2 - ls / 2, ch * 0.125 + 8, ls, ls);
        c.fillStyle = '#1E2A6E'; c.fillRect(cw * 0.26, ch * 0.79, cw * 0.48, ch * 0.05); if (logoOk()) c.drawImage(logo, cw * 0.27, ch * 0.795, ch * 0.04, ch * 0.04);
        c.fillStyle = '#fff'; c.font = '700 ' + Math.round(ch * 0.032) + 'px system-ui,sans-serif'; c.textBaseline = 'middle'; c.fillText('CHUGHTAI LAB', cw * 0.27 + ch * 0.05, ch * 0.817);
      }
      c.fillStyle = q.band; c.fillRect(0, ch * 0.86, cw, ch * 0.14); c.fillStyle = q.glass; c.fillRect(cw * 0.02, ch * 0.87, cw * 0.96, ch * 0.13);
      c.fillStyle = q.band; for (let xx = cw * 0.02; xx < cw; xx += cw * 0.08) c.fillRect(xx, ch * 0.86, 3, ch * 0.14);
    });
    const roof = ctex(T, 256, 256, (c, cw, ch) => { c.fillStyle = q.hq; c.fillRect(0, 0, cw, ch); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 10; c.strokeRect(5, 5, cw - 10, ch - 10);
      const ls = cw * 0.4; c.fillStyle = '#fff'; c.fillRect(cw / 2 - ls / 2 - 8, ch / 2 - ls / 2 - 8, ls + 16, ls + 16); if (logoOk()) c.drawImage(logo, cw / 2 - ls / 2, ch / 2 - ls / 2, ls, ls); });
    const mat = (t) => { const m = new T.MeshStandardMaterial({ map: t, roughness: 0.75 }); if (q.win) { m.emissive = new T.Color("#ffffff"); m.emissiveMap = t; m.emissiveIntensity = 0.42; } return m; };
    const front = mat(face(512, 640, true)), side = mat(face(512, 640, false)), top = mat(roof);
    // box faces: +x, -x (front, on the boulevard), +y (roof), -y, +z (south), -z
    const body = new T.Mesh(new T.BoxGeometry(w, H, d), [side, front, top, top, side, side]); body.position.set(x + w / 2, H / 2, y + d / 2); body.castShadow = shadows; body.receiveShadow = shadows; scene.add(body);
    const canopy = new T.Mesh(new T.BoxGeometry(10, 2, d * 0.6), new T.MeshStandardMaterial({ color: q.hqDark })); canopy.position.set(x - 5, 20, y + d / 2); scene.add(canopy);
    slideDoor(T, scene, q, HQ.side[0], HQ.side[1], 1, 16, 11);
    // forecourt parking with painted bays
    const lot = new T.Mesh(new T.PlaneGeometry(LOT.w, LOT.d), new T.MeshStandardMaterial({ color: q.road })); lot.rotation.x = -Math.PI / 2; lot.position.set(LOT.x + LOT.w / 2, 0.15, LOT.y + LOT.d / 2); lot.receiveShadow = true; scene.add(lot);
    SPOTS.forEach((s) => { const l = new T.Mesh(new T.PlaneGeometry(0.8, 18), new T.MeshBasicMaterial({ color: q.mark })); l.rotation.x = -Math.PI / 2; l.position.set(s[0] - 8.5, 0.2, s[1]); scene.add(l); });
  }

  // a sliding glass door on a building face (dir = which way the face looks along z: +1 south, -1 north)
  function slideDoor(T, scene, q, x, z, dir, w, h) {
    const g = new T.Group(); g.position.set(x, 0, z + dir * 0.06); scene.add(g);
    const glow = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: q.win ? '#ffd889' : '#cdb894' })); glow.position.set(0, h / 2, 0); if (dir < 0) glow.rotation.y = Math.PI; g.add(glow);
    const fm = new T.MeshStandardMaterial({ color: '#2a3a92', roughness: 0.4 }), gm = new T.MeshStandardMaterial({ color: '#8fb0e8', roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.55 });
    [[0, h + 0.6, w + 2, 1.2], [-(w / 2 + 0.6), h / 2, 1.2, h], [w / 2 + 0.6, h / 2, 1.2, h]].forEach(([px, py, sx, sy]) => { const f = new T.Mesh(new T.BoxGeometry(sx, sy, 0.8), fm); f.position.set(px, py, dir * 0.4); g.add(f); });
    const leaves = [-1, 1].map((sd) => { const l = new T.Mesh(new T.BoxGeometry(w / 2, h, 0.3), gm); l.position.set(sd * w / 4, h / 2, dir * 0.5); g.add(l); return l; });
    G.sdoors.push({ x, z, w, leaves, open: 0 });
  }
  // a Chughtai Lab collection point: a two-storey shop with the blue fascia, the logo and a sliding glass door
  function buildCenter(T, scene, q, shadows, c) {
    const b = c.box, front = ctex(T, 512, 272, (cx, w, h) => {
      cx.fillStyle = q.hq; cx.fillRect(0, 0, w, h); cx.fillStyle = q.band; cx.fillRect(0, h * 0.44, w, h * 0.17);
      if (logoOk()) { cx.fillStyle = '#fff'; cx.fillRect(10, h * 0.45, h * 0.15, h * 0.15); cx.drawImage(logo, 12, h * 0.455, h * 0.14, h * 0.14); }
      cx.fillStyle = '#fff'; cx.font = '700 34px system-ui,sans-serif'; cx.textBaseline = 'middle'; cx.fillText('CHUGHTAI LAB', h * 0.2, h * 0.505); cx.font = '600 20px system-ui,sans-serif'; cx.fillText('Collection Point', 330, h * 0.51);
      cx.fillStyle = q.glass; for (let k = 0; k < 4; k++) cx.fillRect(24 + k * 124, h * 0.08, 96, h * 0.28);
      cx.fillStyle = q.band; cx.fillRect(0, h * 0.64, w, h * 0.36); cx.fillStyle = q.glass; cx.fillRect(8, h * 0.67, w - 16, h * 0.33);
      cx.fillStyle = q.band; for (let xx = 8; xx < w; xx += 64) cx.fillRect(xx, h * 0.66, 4, h * 0.34);
    });
    const fm = new T.MeshStandardMaterial({ map: front, roughness: 0.7 }); if (q.win) { fm.emissive = new T.Color('#ffffff'); fm.emissiveMap = front; fm.emissiveIntensity = 0.25; }
    const side = new T.MeshStandardMaterial({ map: shopTex(T, false, q), roughness: 0.9 }), top = new T.MeshStandardMaterial({ color: '#e8e2d6' });
    const m = new T.Mesh(new T.BoxGeometry(b.w, b.H, b.d), [side, side, top, top, side, fm]); m.position.set(b.x + b.w / 2, b.H / 2, b.y + b.d / 2); m.castShadow = shadows; m.receiveShadow = shadows; scene.add(m);
    slideDoor(T, scene, q, c.cx, b.y, -1, 12, 11);
  }
  // ---------- people, bikes and traffic (built from simple shapes, to scale: 4 units = 1 m) ----------
  const GEO = new Map(), MATS = new Map();
  function geo(T, kind, a, b, c, d) { const k = kind + a + ',' + b + ',' + c + ',' + d; let g = GEO.get(k); if (!g) { g = kind === 'box' ? new T.BoxGeometry(a, b, c) : kind === 'cyl' ? new T.CylinderGeometry(a, b, c, d || 12) : kind === 'tor' ? new T.TorusGeometry(a, b, 8, d || 20) : new T.SphereGeometry(a, b || 12, c || 10); GEO.set(k, g); } return g; }
  function mat(T, color, o) { const k = color + JSON.stringify(o || {}); let m = MATS.get(k); if (!m) { m = new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.6 }, o || {})); MATS.set(k, m); } return m; }
  function box(T, g, sx, sy, sz, m, x, y, z) { const b = new T.Mesh(geo(T, 'box', sx, sy, sz), m); b.position.set(x || 0, y || 0, z || 0); b.castShadow = G.shadows; g.add(b); return b; }
  const UP = { x: 0, y: 1, z: 0 };
  function limb(T, g, A, B, th, m) {   // a box from point A to point B
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz), b = new T.Mesh(geo(T, 'box', th, l, th), m);
    b.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); b.quaternion.setFromUnitVectors(new T.Vector3(UP.x, UP.y, UP.z), new T.Vector3(dx / l, dy / l, dz / l)); b.castShadow = G.shadows; g.add(b); return b;
  }
  function wheel(T, g, x, r, list) {   // tyre, rim and hub
    const w = new T.Group(); w.position.set(x, r, 0); g.add(w);
    w.add(new T.Mesh(geo(T, 'tor', r - 0.32, 0.34, 0, 22), mat(T, '#15161b', { roughness: 0.9 })));
    w.add(new T.Mesh(geo(T, 'tor', r - 0.62, 0.07, 0, 18), mat(T, '#c9ced9', { metalness: 0.7, roughness: 0.3 })));
    const hub = new T.Mesh(geo(T, 'cyl', 0.32, 0.32, 0.9, 10), mat(T, '#9aa0ad', { metalness: 0.6 })); hub.rotation.x = Math.PI / 2; w.add(hub);
    for (let k = 0; k < 6; k++) { const sp = new T.Mesh(geo(T, 'box', 0.06, (r - 0.62) * 2, 0.06), mat(T, '#c9ced9', { metalness: 0.7 })); sp.rotation.z = k * Math.PI / 6; w.add(sp); }
    if (list) list.push(w); return w;
  }
  function lightsFor(T, g, len, wid) {   // at night: the beam of the headlight on the road ahead, and red tail lights
    if (!G.q.lampOn) return;
    const cone = new T.Mesh(new T.PlaneGeometry(wid * 3.4, 46), new T.MeshBasicMaterial({ map: G.cone, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.7 }));
    cone.rotation.x = -Math.PI / 2; cone.rotation.z = -Math.PI / 2; cone.position.set(len / 2 + 23, 0.35, 0); g.add(cone);
    const red = new T.MeshBasicMaterial({ color: '#ff4a3a' }); [-1, 1].forEach((sd) => box(T, g, 0.4, 0.9, 1, red, -len / 2, 3, sd * (wid / 2 - 0.8)));
    if (wid > 4) { const wh = new T.MeshBasicMaterial({ color: '#fff6dc' }); [-1, 1].forEach((sd) => box(T, g, 0.4, 0.8, 1.1, wh, len / 2 + 0.05, 3.2, sd * (wid / 2 - 1))); }
  }
  // the rider on the bike: sitting on the seat, feet on the pegs, hands on the handlebar (facing +x)
  function seated(T, g, jacket, helmet) {
    const j = mat(T, jacket), pants = mat(T, '#4a5068'), shoe = mat(T, '#1b1c22'), skin = mat(T, '#b98663');
    [-1, 1].forEach((sd) => { const z = sd * 0.75; limb(T, g, [-0.8, 5.5, z], [1.3, 5.4, z * 1.4], 1.1, pants); limb(T, g, [1.3, 5.4, z * 1.4], [0.9, 2.6, z * 1.5], 0.9, pants); box(T, g, 1.3, 0.6, 0.7, shoe, 1.2, 2.4, z * 1.5);
      limb(T, g, [-0.6, 8.4, sd * 1.15], [1.1, 6.9, sd * 1.4], 0.7, j); limb(T, g, [1.1, 6.9, sd * 1.4], [2.2, 6.3, sd * 1.7], 0.6, j); box(T, g, 0.5, 0.5, 0.5, skin, 2.35, 6.3, sd * 1.75); });
    limb(T, g, [-1.0, 5.6, 0], [-0.4, 8.7, 0], 2.2, j);
    box(T, g, 1.2, 0.8, 2.6, j, -0.45, 8.5, 0);
    const h = new T.Mesh(geo(T, 'sph', 1.15, 14, 12), mat(T, helmet, { roughness: 0.3 })); h.position.set(-0.25, 9.9, 0); h.castShadow = G.shadows; g.add(h);
    const visor = new T.Mesh(geo(T, 'box', 0.3, 0.7, 1.6), mat(T, '#1b2348', { roughness: 0.2 })); visor.position.set(0.82, 9.8, 0); g.add(visor);
  }
  // a Honda 70-style motorbike, the city's workhorse (facing +x, 2 m long)
  function makeBike(T, a) {
    const g = new T.Group(), body = new T.Group(); g.add(body); g.rotation.order = 'YXZ';
    const paint = mat(T, a.kind === 'rider' ? '#c8302a' : ['#c8302a', '#1d1f2a', '#2a4ab0', '#c8302a', '#6a6f80'][a.ci % 5], { roughness: 0.35, metalness: 0.2 });
    const black = mat(T, '#1d1f28'), chrome = mat(T, '#cfd4de', { metalness: 0.75, roughness: 0.25 }), engine = mat(T, '#8d929e', { metalness: 0.4 });
    const wheels = []; wheel(T, body, 2.85, 1.75, wheels); wheel(T, body, -2.75, 1.75, wheels);
    [-1, 1].forEach((sd) => { limb(T, body, [2.85, 1.75, sd * 0.55], [2.15, 5.7, sd * 0.55], 0.32, chrome); limb(T, body, [-2.75, 1.75, sd * 0.5], [0.1, 2.5, sd * 0.5], 0.35, black); limb(T, body, [-2.75, 1.75, sd * 0.55], [-1.6, 4.5, sd * 0.55], 0.3, chrome); });
    limb(T, body, [2.1, 5.6, 0], [0.2, 4.3, 0], 0.55, black); limb(T, body, [0.2, 4.3, 0], [0.2, 2.7, 0], 0.55, black);
    const tank = new T.Mesh(geo(T, 'sph', 1, 14, 10), paint); tank.scale.set(1.45, 0.62, 0.78); tank.position.set(1.05, 5.15, 0); body.add(tank);
    box(T, body, 3.2, 0.55, 1.35, black, -1.15, 5.15); box(T, body, 1.7, 1.1, 1.0, paint, -0.9, 4.3);
    box(T, body, 1.8, 1.5, 1.1, engine, 0.55, 2.75); for (let k = 0; k < 4; k++) box(T, body, 0.12, 1.3, 1.3, engine, 0.95 + k * 0.25, 3.7);
    limb(T, body, [0.2, 2.3, 0.75], [-3.4, 2.6, 0.85], 0.55, chrome);
    const fg = box(T, body, 2.2, 0.2, 1.0, paint, 3.0, 3.75); fg.rotation.z = -0.35;
    box(T, body, 2.6, 0.22, 1.1, paint, -2.6, 4.0); box(T, body, 2.4, 0.18, 1.6, black, -2.7, 4.7);
    const lamp = new T.Mesh(geo(T, 'cyl', 0.62, 0.5, 0.7, 14), chrome); lamp.rotation.z = Math.PI / 2; lamp.position.set(2.65, 5.7, 0); body.add(lamp);
    const lens = new T.Mesh(geo(T, 'cyl', 0.5, 0.5, 0.05, 14), new T.MeshBasicMaterial({ color: G.q.lampOn ? '#fff7d8' : '#e8edf5' })); lens.rotation.z = Math.PI / 2; lens.position.set(3.02, 5.7, 0); body.add(lens);
    limb(T, body, [2.2, 6.3, -1.8], [2.2, 6.3, 1.8], 0.28, chrome); [-1, 1].forEach((sd) => box(T, body, 0.4, 0.4, 0.9, black, 2.2, 6.3, sd * 1.9));
    [-1, 1].forEach((sd) => limb(T, body, [2.25, 6.3, sd * 0.8], [2.0, 7.3, sd * 1.15], 0.12, chrome));
    box(T, body, 0.3, 0.5, 0.9, mat(T, '#ff4a3a'), -3.85, 4.4);
    if (a.kind === 'rider') {   // the big blue Chughtai Lab carrier bag on the rack; its lid swings up
      const lm = G.logoTex ? new T.MeshStandardMaterial({ map: G.logoTex, roughness: 0.5 }) : mat(T, '#2f52d2'), bm = mat(T, '#2f52d2', { roughness: 0.5 });
      const bag = new T.Mesh(geo(T, 'box', 3.0, 2.8, 2.9), [bm, lm, bm, bm, lm, lm]); bag.position.set(-2.95, 6.25, 0); bag.castShadow = G.shadows; body.add(bag);
      const hinge = new T.Group(); hinge.position.set(-4.45, 7.7, 0); body.add(hinge); box(T, hinge, 3.1, 0.3, 3.0, mat(T, '#2443ab'), 1.55, 0, 0);
      const rider = new T.Group(); seated(T, rider, '#3b62cc', '#f1f3f8'); body.add(rider);
      const pin = new T.Sprite(new T.SpriteMaterial({ map: G.pinTex, sizeAttenuation: false, depthTest: false, transparent: true })); pin.position.set(0, 26, 0); pin.scale.set(0.013, 0.013, 1); pin.renderOrder = 10; g.add(pin);
      // bake the bike and the seated rider into one shape each (the lid, the logo bag and the pin stay separate)
      const bg = bakeParts(T, body, new Set([hinge, rider])); if (bg) body.add(bakedMesh(T, bg));
      const rg = bakeParts(T, rider, null); if (rg) rider.add(bakedMesh(T, rg));
      g.userData = { lid: hinge, rider, pin, wheels: [], body };
    } else { const rider = new T.Group(); seated(T, rider, ['#6b6f86', '#8a5a4a', '#4d5a7a', '#5e6b52'][a.ci % 4], ['#2a2e45', '#8a1f1f', '#e6e6ea'][a.ci % 3]); body.add(rider); g.userData = { wheels, body }; }
    lightsFor(T, g, 8, 3);
    return g;
  }
  // everyday traffic: each kind and colour is built once and baked; every vehicle after that reuses the shape
  function trafficVehicle(T, a) {
    const key = a.kind + ':' + (a.ci % 8);
    let b = BAKED.get(key);
    if (!b) {
      const g = makeVehicle(T, a); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
      const std = bakeParts(T, g, null);
      // the little lamps (always lit) baked too; the night beam stays a separate soft shape
      const inv = new T.Matrix4().copy(g.matrixWorld).invert(), pos = [], col = [], rel = new T.Matrix4(); let cone = null;
      g.traverse((o) => { if (!o.isMesh || !o.material.isMeshBasicMaterial) return; if (o.material.map) { cone = { geo: o.geometry, mat: o.material, p: o.position.clone(), r: o.rotation.clone() }; return; }
        rel.multiplyMatrices(inv, o.matrixWorld); const q = o.geometry.toNonIndexed(); q.applyMatrix4(rel); const P = q.attributes.position, c = o.material.color;
        for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); col.push(c.r, c.g, c.b); } });
      let lamps = null; if (pos.length) { lamps = new T.BufferGeometry(); lamps.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); lamps.setAttribute('color', new T.Float32BufferAttribute(col, 3)); }
      b = { std, lamps, cone }; BAKED.set(key, b);
      if (!BAKED.lampMat) BAKED.lampMat = new T.MeshBasicMaterial({ vertexColors: true });
    }
    const v = new T.Group();
    if (b.std) v.add(bakedMesh(T, b.std));
    if (b.lamps) v.add(new T.Mesh(b.lamps, BAKED.lampMat));
    if (b.cone) { const c = new T.Mesh(b.cone.geo, b.cone.mat); c.position.copy(b.cone.p); c.rotation.copy(b.cone.r); v.add(c); }
    v.userData = { wheels: [] };
    return v;
  }
  function makeVehicle(T, a) {
    if (a.kind === 'bike' || a.kind === 'rider') return makeBike(T, a);
    const g = new T.Group(), L = a.len, W = a.wid, q = G.q, glass = mat(T, '#1b2348', { roughness: 0.15, metalness: 0.4 }), wheels = [];
    const wh = (x, r, z) => { const w = wheel(T, g, x, r, wheels); w.position.z = z; };
    if (a.kind === 'car' || a.kind === 'van') {
      const body = mat(T, a.kind === 'van' ? q.van : q.cars[a.ci % 8], { roughness: 0.3, metalness: 0.35 }), hgt = a.kind === 'van' ? 6.5 : 3.2;
      box(T, g, L, hgt, W, body, 0, 1.9 + hgt / 2);
      if (a.kind === 'car') { box(T, g, L * 0.5, 2.5, W * 0.92, glass, -L * 0.06, 1.9 + hgt + 1.25); box(T, g, L * 0.44, 0.3, W * 0.9, body, -L * 0.08, 1.9 + hgt + 2.6); [-1, 1].forEach((sd) => box(T, g, L * 0.08, 2.6, 0.3, body, sd * L * 0.2 - L * 0.06, 1.9 + hgt + 1.25, W * 0.46)); }
      else { box(T, g, L * 0.18, 3, W * 0.94, glass, L * 0.4, 6.4); box(T, g, L * 0.75, 1.8, W * 1.01, glass, -L * 0.08, 6.6); }
      box(T, g, 0.3, 0.8, W * 0.7, mat(T, '#e9edf5'), L / 2, 3.2); box(T, g, 0.5, 1, W + 0.2, mat(T, '#2a2d38'), L / 2 - 0.2, 2.2); box(T, g, 0.5, 1, W + 0.2, mat(T, '#2a2d38'), -L / 2 + 0.2, 2.2);
      [L * 0.32, -L * 0.32].forEach((x) => [-1, 1].forEach((sd) => wh(x, 1.6, sd * (W / 2 - 0.3))));
    } else if (a.kind === 'bus') {
      box(T, g, L, 9.6, W, mat(T, q.bus), 0, 7.2); box(T, g, L * 0.94, 2.8, W * 1.01, glass, -L * 0.01, 8.6); box(T, g, 0.3, 4.5, W * 0.9, glass, L / 2, 8.4); box(T, g, L, 0.8, W, mat(T, q.busTop), 0, 12.4);
      box(T, g, L * 0.98, 0.6, W * 1.02, mat(T, '#e8e8ee'), 0, 5.6);
      [L * 0.34, -L * 0.3].forEach((x) => [-1, 1].forEach((sd) => wh(x, 2.1, sd * (W / 2 - 0.4))));
    } else {   // the Lahore auto rickshaw: green body, yellow canopy, one wheel in front
      box(T, g, L * 0.72, 3.6, W, mat(T, q.auto), -L * 0.12, 3.6); box(T, g, L * 0.82, 0.45, W * 1.06, mat(T, q.autoTop), -L * 0.08, 8.8);
      box(T, g, 0.4, 3.6, W * 1.04, mat(T, q.autoTop), -L * 0.47, 7);
      [-1, 1].forEach((sd) => limb(T, g, [L * 0.3, 5.4, sd * (W / 2 - 0.4)], [L * 0.24, 8.6, sd * (W / 2 - 0.4)], 0.35, mat(T, '#222'))); box(T, g, L * 0.24, 2.6, W * 0.5, mat(T, q.auto), L * 0.36, 3.2);
      box(T, g, 0.25, 2.2, W * 0.8, glass, L * 0.3, 6.6);
      wh(L * 0.42, 1.25, 0); [-1, 1].forEach((sd) => wh(-L * 0.3, 1.35, sd * (W / 2 - 0.2)));
    }
    g.userData = { wheels };
    lightsFor(T, g, L, W);
    return g;
  }
  // a person standing or walking, facing +x; resident = the person at the door. Each has its own materials so
  // they can fade gently into a doorway.
  function makePerson(T, resident) {
    const g = new T.Group(), M2 = (c) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, transparent: true }), skin = M2('#b98663'), cloth = M2(resident ? '#efeadc' : '#3b62cc'), pants = M2(resident ? '#e4dfd0' : '#7a8096'), shoe = M2('#1b1c22');
    const own = (gg, sx, sy, sz, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); b.castShadow = G.shadows; gg.add(b); return b; };
    const leg = (z) => { const p = new T.Group(); p.position.set(0, 3.7, z); g.add(p); own(p, 0.85, 3.5, 0.85, pants, 0, -1.75, 0); own(p, 1.3, 0.5, 0.8, shoe, 0.25, -3.5, 0); return p; };
    const l1 = leg(0.55), l2 = leg(-0.55);
    own(g, 1.3, resident ? 4.6 : 3.2, 2.3, cloth, 0, resident ? 4.9 : 5.3, 0);
    const arm = (z) => { const p = new T.Group(); p.position.set(0, 6.6, z); g.add(p); own(p, 0.65, 2.9, 0.65, cloth, 0, -1.45, 0); own(p, 0.55, 0.55, 0.55, skin, 0, -3.0, 0); return p; };
    const a1 = arm(1.5), a2 = arm(-1.5);
    const head = new T.Mesh(new T.SphereGeometry(0.95, 14, 12), skin); head.position.set(0, 7.75, 0); g.add(head);
    const hair = new T.Mesh(new T.SphereGeometry(resident ? 1.02 : 1.18, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M2(resident ? '#2a2420' : '#f1f3f8')); hair.position.set(-0.05, 7.85, 0); g.add(hair);   // the rider keeps the white helmet on
    const bag = new T.Group(); a2.add(bag); bag.position.set(0, -3.2, 0);
    own(bag, 2.3, 1.8, 1.4, M2('#2f6cf0'), 0, -0.9, 0); own(bag, 1.0, 0.9, 1.46, M2('#ffffff'), 0, -0.9, 0); own(bag, 0.2, 0.7, 0.2, M2('#1e2a6e'), 0, 0.25, 0); bag.visible = false;
    const mats = []; g.traverse((o) => { if (o.material && !mats.includes(o.material)) mats.push(o.material); });
    g.userData = { l1, l2, a1, a2, bag, mats, op: 1 };
    return g;
  }
  function fade(p, o) { const u = p.userData; if (Math.abs(u.op - o) < 0.01) return; u.op = o; u.mats.forEach((m) => { m.opacity = o; m.depthWrite = o > 0.98; }); }
  function pose(p, walking, t, ring) {
    const s = walking ? Math.sin(t * 7.5) * 0.5 : 0, u = p.userData;
    u.l1.rotation.z = s; u.l2.rotation.z = -s; u.a1.rotation.z = ring ? 2.1 : -s * 0.7; u.a2.rotation.z = u.bag.visible ? s * 0.25 : s * 0.7;
  }
  function makeDoor(T, h) {   // the front door of the home, on the lane side; opens inward, with warm light behind it
    const g = new T.Group(), face = h.lane + h.side * 25;
    g.position.set(h.x, 0, face - h.side * 0.04); g.rotation.y = h.side < 0 ? 0 : Math.PI;
    const glow = new T.Mesh(new T.PlaneGeometry(4.6, 8.6), new T.MeshBasicMaterial({ color: G.q.win ? '#ffd889' : '#d8c49a' })); glow.position.set(0, 4.3, 0.02); g.add(glow);
    const fm = new T.MeshStandardMaterial({ color: '#4a3a2a' });
    [[0, 8.9, 5.8, 0.6], [-2.6, 4.3, 0.6, 8.6], [2.6, 4.3, 0.6, 8.6]].forEach(([x, y, sx, sy]) => { const f = new T.Mesh(new T.BoxGeometry(sx, sy, 0.5), fm); f.position.set(x, y, 0.25); g.add(f); });
    const hinge = new T.Group(); hinge.position.set(-2.3, 0, 0.2); g.add(hinge);
    const leaf = new T.Mesh(new T.BoxGeometry(4.6, 8.6, 0.3), new T.MeshStandardMaterial({ color: '#7a5530' })); leaf.position.set(2.3, 4.3, 0); hinge.add(leaf);
    const bell = new T.Mesh(new T.SphereGeometry(0.35, 8, 6), new T.MeshBasicMaterial({ color: '#E0B23B' })); bell.position.set(3.4, 5, 0.4); g.add(bell);
    const step = new T.Mesh(new T.BoxGeometry(7, 0.8, 2.4), new T.MeshStandardMaterial({ color: '#c9c2b4' })); step.position.set(0, 0.4, 1.2); g.add(step);
    G.scene.add(g); g.userData = { hinge, bell };
    // hide the closed door drawn for this house, so the real one can open
    if (h.dIdx >= 0 && G.doorsI) { const z = new G.T.Matrix4().makeScale(0, 0, 0); [G.doorsI, G.framesI, G.stepsI].forEach((m) => { m.setMatrixAt(h.dIdx, z); m.instanceMatrix.needsUpdate = true; }); }
    return g;
  }
  // ---------- what each rider is doing at a doorstep or at a lab ----------
  // VISIT (seconds): the rider steps off the bike, opens the big bag and takes the small bag, walks to the door and
  // rings. The door opens, the person of the house comes to the door; greetings; they step back inside and the rider
  // follows them in. Later the rider comes out first, the person of the house comes to the door after; thanks; the
  // door closes; the rider walks back, puts the small bag back in the big bag, gets on the bike and rides away.
  const SAY = [
    { a: 9.0, b: 11.6, who: 'r', text: 'Assalam-o-Alaikum! Chughtai Lab home sampling.' },
    { a: 11.8, b: 14.0, who: 'h', text: 'Wa Alaikum Assalam, please come in.' },
    { a: 21.0, b: 23.8, who: 'r', text: 'Thank you! Your report will come on your phone.' },
    { a: 24.0, b: 25.8, who: 'h', text: 'JazakAllah, Allah Hafiz.' },
  ];
  const walkTo = (A, B, k) => [lerp(A[0], B[0], ease(k)), lerp(A[1], B[1], ease(k))];
  // getting off (k 0 -> 1) or on (1 -> 0) the bike: the rider swings a leg over and steps down beside it
  // first the rider stands up on the pegs and leans to that side, then swings off and steps down beside the bike
  function offBike(a, side, k) {
    const sx = a.x - a.hx * 0.6, sy = a.y - a.hy * 0.6, px = -a.hy * side, py = a.hx * side;
    if (k < 0.32) return { standing: false, rise: ease(k / 0.32), p: [sx, sy], y: 0, face: [a.hx, a.hy] };
    const e = ease((k - 0.32) / 0.68);
    return { standing: true, rise: 1, p: [sx + px * (1.5 + 2.7 * e), sy + py * (1.5 + 2.7 * e)], y: 2.3 * (1 - e), face: [a.hx, a.hy] };
  }
  const vclock = (u) => u < 1.6 ? u * 0.875 : u < 6.4 ? 1.4 + (u - 1.6) * 1.583 : u + 2.6;
  function visitPose(a, u) {
    // the first part is brisk (someone may only look at this page for a few seconds): off the bike, bag out, a few
    // steps and the bell in 5 seconds; the greeting starts at 6 s. The timings below are on the original slower clock.
    u = vclock(u);
    const h = a.home, sd = h.side, P = {}, F = 25;
    const side = sd * (a.hx >= 0 ? 1 : -1);   // step off on the house side
    const off = offBike(a, side, 1), p0 = off.p, door = [h.x - 1.2, h.lane + sd * (F - 6.5)], step = [h.x - 0.6, h.lane + sd * (F - 1.4)], inside = [h.x - 0.6, h.lane + sd * (F + 3)];
    P.seated = u < 0.2 || u > 30.9;
    P.lid = Math.max(seg(u, 1.7, 2.3) * (1 - seg(u, 3.2, 3.7)), seg(u, 27.9, 28.5) * (1 - seg(u, 29.2, 29.7)));
    P.bag = u > 2.6 && u < 28.8;
    P.door = Math.max(seg(u, 7.4, 8.6) * (1 - seg(u, 19.0, 19.6)), seg(u, 19.0, 19.6) * 0.55 * (1 - seg(u, 26.2, 27.2)));
    // the person of the house: comes to the door, steps back to let the rider in, comes out again after the rider
    const rIn = [h.x + 1.2, h.lane + sd * (F + 3.5)], rOut = [h.x + 2.0, h.lane + sd * (F - 1.8)];
    if (u > 7.9 && u < 15.4) { const k1 = seg(u, 7.9, 9.0), k2 = seg(u, 14.2, 15.4); P.resPos = walkTo(walkTo(rIn, rOut, k1), rIn, k2); P.resFade = Math.min(seg(u, 7.9, 8.6), 1 - seg(u, 14.8, 15.4)); P.resWalk = (k1 > 0 && k1 < 1) || (k2 > 0 && k2 < 1); }
    else if (u > 19.6 && u < 26.6) { const k1 = seg(u, 19.6, 20.8), k2 = seg(u, 25.8, 26.6); P.resPos = walkTo(walkTo(rIn, rOut, k1), rIn, k2); P.resFade = Math.min(seg(u, 19.6, 20.2), 1 - seg(u, 26.1, 26.6)); P.resWalk = (k1 > 0 && k1 < 1) || (k2 > 0 && k2 < 1); }
    P.res = !!P.resPos;
    P.fade = 1;
    if (u < 0.2) P.p = null;
    else if (u < 1.4) { const o = offBike(a, side, seg(u, 0.2, 1.4)); P.p = o.standing ? o.p : null; P.y = o.y; P.face = o.face; P.seated = !o.standing; P.rise = o.rise; P.side = side; }
    else if (u < 3.9) { P.p = p0; P.face = [-a.hx, -a.hy]; }
    else if (u < 7.0) { P.p = walkTo(p0, door, seg(u, 3.9, 7.0)); P.face = [door[0] - p0[0], door[1] - p0[1]]; P.walk = true; }
    else if (u < 14.6) { P.p = door; P.face = [0, sd]; P.ring = u > 7.1 && u < 7.7; }
    else if (u < 16.6) { const k = seg(u, 14.6, 16.6); P.p = k < 0.6 ? walkTo(door, step, k / 0.6) : walkTo(step, inside, (k - 0.6) / 0.4); P.face = [0, sd]; P.walk = true; P.fade = 1 - seg(u, 15.6, 16.6); }
    else if (u < 18.4) P.p = null;
    else if (u < 19.8) { const k = seg(u, 18.4, 19.8); P.p = k < 0.4 ? walkTo(inside, step, k / 0.4) : walkTo(step, door, (k - 0.4) / 0.6); P.face = [0, -sd]; P.walk = true; P.fade = seg(u, 18.4, 19.2); }
    else if (u < 20.3) { P.p = door; P.face = [0, -sd]; }
    else if (u < 26.6) { P.p = door; P.face = [0, sd]; }
    else if (u < 28.0) { P.p = walkTo(door, p0, seg(u, 26.6, 28.0)); P.face = [p0[0] - door[0], p0[1] - door[1]]; P.walk = true; }
    else if (u < 29.4) { P.p = p0; P.face = [-a.hx, -a.hy]; }
    else if (u < 30.9) { const o = offBike(a, side, 1 - seg(u, 29.4, 30.9)); P.p = o.standing ? o.p : null; P.y = o.y; P.face = o.face; P.seated = !o.standing; P.rise = o.rise; P.side = side; }
    else P.p = null;
    P.say = SAY.find((x) => u >= x.a && u < x.b) || null;
    return P;
  }
  function dropPose(a, u) {
    const B = BASES[a.base], P = { fade: 1 }, side = -1;
    const off = offBike(a, side, 1), p0 = off.p, door = B.door, inside = B.inside;
    P.seated = u < 0.2 || u > DROP - 0.1;
    P.lid = Math.max(seg(u, 1.4, 1.9) * (1 - seg(u, 2.5, 2.9)), seg(u, DROP - 3.0, DROP - 2.5) * (1 - seg(u, DROP - 2.0, DROP - 1.6)));
    P.bag = u > 2.1 && u < DROP - 2.2;
    if (u < 0.2) P.p = null;
    else if (u < 1.7) { const o = offBike(a, side, seg(u, 0.2, 1.7)); P.p = o.standing ? o.p : null; P.y = o.y; P.face = o.face; P.seated = !o.standing; P.rise = o.rise; P.side = side; }
    else if (u < 3.2) { P.p = p0; P.face = [-a.hy, a.hx]; }
    else if (u < 5.4) { P.p = walkTo(p0, door, seg(u, 3.2, 5.4)); P.face = [door[0] - p0[0], door[1] - p0[1]]; P.walk = true; }
    else if (u < 6.6) { P.p = walkTo(door, inside, seg(u, 5.4, 6.6)); P.face = [inside[0] - door[0], inside[1] - door[1]]; P.walk = true; P.fade = 1 - seg(u, 6.0, 6.6); }
    else if (u < 7.8) P.p = null;
    else if (u < 9.0) { P.p = walkTo(inside, door, seg(u, 7.8, 9.0)); P.face = [door[0] - inside[0], door[1] - inside[1]]; P.walk = true; P.fade = seg(u, 7.8, 8.3); }
    else if (u < DROP - 3.0) { P.p = walkTo(door, p0, seg(u, 9.0, DROP - 3.0)); P.face = [p0[0] - door[0], p0[1] - door[1]]; P.walk = true; }
    else if (u < DROP - 1.7) { P.p = p0; P.face = [-a.hy, a.hx]; }
    else if (u < DROP - 0.1) { const o = offBike(a, side, 1 - seg(u, DROP - 1.7, DROP - 0.1)); P.p = o.standing ? o.p : null; P.y = o.y; P.face = o.face; P.seated = !o.standing; P.rise = o.rise; P.side = side; }
    else P.p = null;
    return P;
  }

  // ---------- the camera: a slow aerial over the whole city, gliding down to a doorstep now and then ----------
  // A drone drifts slowly over the city (neighbourhoods, Canal Road, the head office, the markets). When a rider is
  // pulling up at a home or a lab close to where it is, it eases gently down to watch, then eases back up and carries on.
  const TOUR = [[MAINX - 180, MAINY + 380], [MAINX - 560, MAINY + 820], [CANAL + 260, 2050], [MAINX - 120, MAINY + 120], [2250, 1250], [2480, 2050], [MAINX + 260, MAINY + 420], [CANAL + 240, 1050], [1250, 820], [MAINX - 300, MAINY - 40]];   // the head office comes round every few stops
  const CAM = { focus: null, kind: '', k: 0, since: 0, alt: 0, tour: 0, tx: TOUR[0][0], tz: TOUR[0][1] };
  function tourAt(u) {
    const n = TOUR.length, i = Math.floor(u) % n, f = u - Math.floor(u), P = (k) => TOUR[(k + n) % n];
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), f2 = f * f, f3 = f2 * f;
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f2 + (-a + 3 * b - 3 * c + d) * f3);
    return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
  }
  function hint() { return [CAM.tx, CAM.tz]; }
  const smooth = (k) => k * k * k * (k * (k * 6 - 15) + 10);
  function wideShot(L, t) {
    return { tx: CAM.tx, tz: CAM.tz, R: L.phone ? 820 : 740, el: 0.6, az: -0.42 + Math.sin(t * 0.018) * 0.32, fov: 38 };
  }
  function dest(a) { return a.phase === 'go' || a.phase === 'visit' ? (a.home ? a.home.park : null) : BASES[a.base].park(a.spot); }
  function closeShot(a) {
    if (CAM.kind === 'visit') { const h = a.home, sd = h.side; return { tx: h.x - 3, tz: h.lane + sd * 14, R: 112, el: 0.62, az: Math.atan2(0.75, -sd * 0.9), fov: 38 }; }
    const B = BASES[a.base], fx = B.face[0], fy = B.face[1], c = Math.cos(0.5), sn = Math.sin(0.5), vx = -fx * c + fy * sn, vy = -fx * sn - fy * c;
    const pk = B.park(a.spot); return { tx: (pk[0] + B.door[0]) / 2, tz: (pk[1] + B.door[1]) / 2, R: 175, el: 0.58, az: Math.atan2(vx, vy), fov: 38 };
  }
  // The opening (every time the sign-in page appears): a rider is just turning into a lane near the camera; after a
  // moment the camera eases down and arrives with them, so even a 10-second look shows the doorstep and the salam.
  function stageOpening() {
    CAM.focus = null; CAM.k = 0; CAM.since = 0; CAM.alt = 1; CAM.quick = false;
    const hc = hint(), r = agents.find((a) => a.kind === 'rider' && a.phase !== 'visit'); if (!r) return;
    // homes in front of the camera, nearest first; the rider turns in about 150 units away
    const cands = HOMES.map((h) => ({ h, d: Math.hypot(h.x - hc[0], h.lane - hc[1] + 40) })).filter((c) => c.d < 520).sort((p, q) => p.d - q.d);
    for (const { h } of cands) {
      if (agents.some((o) => o.kind === 'rider' && o.home === h && o.phase === 'visit')) continue;
      const ln = LANES[h.li], ends = [[ln.x0, 0], [ln.x1, 1]].map(([x, k]) => ({ x, k, d: Math.abs(x - h.x) })).filter((e) => e.d > 110 && e.d < 300 && NODES[key(e.x, ln.y)]);
      if (!ends.length) continue;
      const e = ends.sort((p, q) => Math.abs(p.d - 175) - Math.abs(q.d - 175))[0];
      Object.values(NODES).forEach((n) => n.occ.delete(r.id));
      r.home = h; r.enter = e.k; r.path = nodePath([key(e.x, ln.y)], 'slow', [e.x + (e.k === 0 ? -30 : 30), ln.y], h.park); r.s = 0; r.phase = 'go'; r.v = r.vmax * 0.7; r.u = 0; r.moving = true; r.wait = 0;
      const st = at(r.path, 0); r.x = st.x; r.y = st.y; r.hx = st.hx; r.hy = st.hy;
      CAM.focus = r; CAM.kind = 'visit'; CAM.hold = 2.0; CAM.quick = true;   // ~2 s of the city and the head office first
      return;
    }
  }
  function director(dt, t) {
    CAM.since += dt;
    // the tour pauses while the camera is down at a doorstep
    CAM.tour = (CAM.tour + dt * (1 - Math.min(1, CAM.k * 1.5)) / 26) % TOUR.length;
    const c = tourAt(CAM.tour); CAM.tx = c[0]; CAM.tz = c[1];
    const f = CAM.focus;
    if (f) {
      const arriving = f.phase === (CAM.kind === 'visit' ? 'go' : 'back'), live = f.phase === CAM.kind || arriving, u = arriving ? 0 : f.u || 0, end = CAM.kind === 'visit' ? 27.0 : DROP - 0.3;
      if (CAM.hold > 0) CAM.hold -= dt;
      const want = live && u < end && !(CAM.hold > 0) ? 1 : 0;
      CAM.k = Math.max(0, Math.min(1, CAM.k + (want ? dt / (CAM.quick ? 3.6 : 5.5) : -dt / 6)));
      if (!want && CAM.k <= 0) CAM.quick = false;
      if (!want && CAM.k <= 0 && !(CAM.hold > 0)) { CAM.focus = null; CAM.since = 0; }
    } else if (!calm() && CAM.since > (CAM.alt ? 8 : 12)) {   // open on the city first (no close-ups in the calm look)
      const pref = CAM.alt % 2 === 1 ? 'back' : 'go';
      const ok = (a, ph) => { if (a.kind !== 'rider' || a.phase !== ph) return false; const left = a.path.len - a.s, d = dest(a); return left < 260 && left > 120 && d && Math.hypot(d[0] - CAM.tx, d[1] - CAM.tz) < 520; };
      let c2 = agents.find((a) => ok(a, pref)), ph = pref; if (!c2) { ph = pref === 'go' ? 'back' : 'go'; c2 = agents.find((a) => ok(a, ph)); }
      if (c2) { CAM.focus = c2; CAM.kind = ph === 'go' ? 'visit' : 'drop'; CAM.alt++; }
    }
    return CAM.k;
  }
  function placeCamera(L, cam, t) {
    const W = wideShot(L, t), k = smooth(CAM.k);
    let s = W;
    if (CAM.focus && CAM.k > 0) {
      const C = closeShot(CAM.focus); let daz = C.az - W.az; while (daz > Math.PI) daz -= 2 * Math.PI; while (daz < -Math.PI) daz += 2 * Math.PI;
      const kt = smooth(Math.min(1, CAM.k * 1.15));
      s = { tx: lerp(W.tx, C.tx, kt), tz: lerp(W.tz, C.tz, kt), R: Math.exp(lerp(Math.log(W.R), Math.log(C.R), k)), el: lerp(W.el, C.el, k), az: W.az + daz * k, fov: lerp(W.fov, C.fov, k) };
    }
    const ce = Math.cos(s.el);
    cam.position.set(s.tx + Math.sin(s.az) * s.R * ce, s.R * Math.sin(s.el), s.tz + Math.cos(s.az) * s.R * ce);
    cam.fov = s.fov; cam.near = Math.max(1, s.R * 0.04); cam.far = 3600; cam.updateProjectionMatrix();
    cam.lookAt(s.tx, 0, s.tz);
    // keep the scene's subject below the logo and words
    const ty = Math.min(0.86, (L.text.cy + L.text.h / 2) / L.H + (1 - (L.text.cy + L.text.h / 2) / L.H) * 0.55), ndc = 1 - 2 * ty;
    cam.rotateX(Math.atan(-ndc * Math.tan(s.fov * Math.PI / 360)));
    return s;
  }

  // ---------- drawing a frame ----------
  function heading(o, hx, hy) { o.rotation.y = Math.atan2(-hy, hx); }
  function render3D(T, now, c2, dt) {
    const g = G, t = now / 1000, q = g.q;
    director(dt, t);
    const s = placeCamera(L, g.camera, t), k = smooth(CAM.k);
    // light and shadow follow what the camera looks at
    g.sun.position.set(s.tx - 700, 1800, s.tz + 500); g.sun.target.position.set(s.tx, 0, s.tz); g.fill.position.copy(g.camera.position); g.fill.target.position.set(s.tx, 0, s.tz);
    if (g.shadows) { const hs = Math.max(140, s.R * 0.75), sc = g.sun.shadow.camera; sc.left = -hs; sc.right = hs; sc.top = hs; sc.bottom = -hs; sc.near = 10; sc.far = 4200; sc.updateProjectionMatrix(); }
    g.waterT.offset.y -= dt * 0.03;
    g.sigs.forEach((sg) => sg.bulb.material.color.set(sigGreen(sg.n, sg.ax, simT) ? '#4fd08a' : '#ff5a4a'));
    const seen = new Set();
    for (const a of agents) {
      seen.add(a.id);
      let m = g.veh.get(a.id); if (!m) { m = a.kind === 'rider' ? makeVehicle(T, a) : trafficVehicle(T, a); g.scene.add(m); g.veh.set(a.id, m); }
      m.position.set(a.x, 0, a.y); heading(m, a.hx, a.hy);
      // a touch larger from high up so the traffic reads; true size up close
      const ud = m.userData, mv = a.v * dt;
      if (ud.wheels && mv) ud.wheels.forEach((w) => { w.rotation.z -= mv / 1.7; });
      if (a.kind !== 'rider') continue;
      if (ud.pin) { ud.pin.material.opacity = 1 - k; ud.pin.visible = k < 0.98 && a.phase !== 'drop'; }
      let P = null;
      if (a.phase === 'visit' && a.home) P = visitPose(a, a.u); else if (a.phase === 'drop') P = dropPose(a, a.u);
      ud.rider.visible = !P || P.seated;
      const rise = P && P.rise && P.seated ? P.rise : 0, rs = P && P.side ? P.side : 1;
      ud.rider.position.set(-0.2 * rise, 0.9 * rise, rs * 0.9 * rise); ud.rider.rotation.x = rs * 0.22 * rise;
      ud.lid.rotation.z = P ? P.lid * 1.7 : 0;
      // parked on the side stand: the bike leans a little while the rider is off it
      const lean = P && !P.seated ? 0.13 : 0; m.userData.lean = lerp(m.userData.lean || 0, lean, Math.min(1, dt * 3)); ud.body.rotation.x = m.userData.lean;
      let per = g.cast.get(a.id); if (!per) { per = { p: makePerson(T, false) }; g.scene.add(per.p); g.cast.set(a.id, per); }
      const pp = per.p; pp.visible = !!(P && P.p);
      if (pp.visible) { pp.position.set(P.p[0], P.y || 0, P.p[1]); if (P.face && Math.hypot(P.face[0], P.face[1]) > 0.01) heading(pp, P.face[0], P.face[1]); pose(pp, P.walk || P.y > 0.05, t, P.ring); pp.userData.bag.visible = !!P.bag; fade(pp, P.fade === undefined ? 1 : P.fade); }
      // the door and the person who answers it
      if (a.phase === 'visit' && a.home) {
        const hk = a.home.x + ',' + a.home.lane + ',' + a.home.side;
        if (!g.doors) g.doors = new Map(); let d = g.doors.get(hk); if (!d) { d = makeDoor(T, a.home); g.doors.set(hk, d); }
        d.userData.hinge.rotation.y = P.door * 1.45;
        if (!per.res) { per.res = makePerson(T, true); g.scene.add(per.res); }
        per.res.visible = P.res; if (P.res) { per.res.position.set(P.resPos[0], 0, P.resPos[1]); heading(per.res, 0, -a.home.side); pose(per.res, P.resWalk, t, false); fade(per.res, Math.max(0, Math.min(1, P.resFade))); }
        per.say = P.say; per.home = a.home;
      } else { if (per.res) per.res.visible = false; per.say = null; }
    }
    g.veh.forEach((m, id) => { if (!seen.has(id)) { g.scene.remove(m); g.veh.delete(id); const c = g.cast.get(id); if (c) { g.scene.remove(c.p); if (c.res) g.scene.remove(c.res); g.cast.delete(id); } } });
    g.sdoors.forEach((d) => { let near = false; g.cast.forEach((c) => { if (c.p.visible && Math.abs(c.p.position.x - d.x) < d.w && Math.abs(c.p.position.z - d.z) < 9) near = true; });
      d.open = lerp(d.open, near ? 1 : 0, Math.min(1, dt * 2.5)); d.leaves[0].position.x = -d.w / 4 - d.open * d.w * 0.45; d.leaves[1].position.x = d.w / 4 + d.open * d.w * 0.45; });
    g.renderer.render(g.scene, g.camera);
    if (!g.ready) { g.ready = true; gl.classList.add('fhs-ready'); }
    // the conversation, typed out as it is spoken, only when the camera is down at the door
    c2.clearRect(0, 0, L.W, L.H);
    const f = CAM.focus, per = f && g.cast.get(f.id);
    if (per && per.say && k > 0.75) {
      const sy = per.say, h = per.home, u = vclock(f.u), who = sy.who === 'r' ? per.p : per.res; if (!who || !who.visible) return;
      const v = new T.Vector3(who.position.x, 8.5, who.position.z).project(g.camera), x = (v.x + 1) / 2 * L.W, y = (1 - v.y) / 2 * L.H;
      const n = Math.max(1, Math.floor((u - sy.a) * 24)), text = sy.text.slice(0, n), alpha = Math.min(1, (u - sy.a) * 4, (sy.b - u) * 3) * (k - 0.75) * 4;
      drawBubble(c2, L, x, y, sy.text, text, sy.who === 'h', Math.max(0, Math.min(1, alpha)));
      void h;
    }
  }
  function drawBubble(c, L, x, y, full, shown, right, alpha) {
    const fs = L.phone ? 12 : 14; c.save(); c.globalAlpha = alpha; c.font = '600 ' + fs + 'px system-ui,-apple-system,Segoe UI,sans-serif';
    // the bubble is sized for the whole sentence so it never jumps while the words appear
    const maxW = Math.min(L.W * 0.42, 230), words = full.split(' '), lines = []; let cur = '';
    words.forEach((w) => { const tst = cur ? cur + ' ' + w : w; if (c.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; }); lines.push(cur);
    const lw = Math.max(...lines.map((l) => c.measureText(l).width)), pad = 10, lh = fs * 1.35, bw = lw + pad * 2, bh = lines.length * lh + pad * 1.4;
    // beside the speaker's head (the rider's words on one side, the reply on the other), never over the logo and words
    let bx = right ? x + 18 : x - bw - 18, by = y - bh / 2 - 6;
    const tb = L.text.cy + L.text.h / 2 + 8; if (by < tb && tb + bh < L.H - 8) by = tb;
    const rmax = L.phone ? L.W - 8 : L.W * 0.8;   // the panel's right edge is slanted on a computer
    if (bx + bw > rmax) bx = x - bw - 18;
    bx = Math.max(8, Math.min(rmax - bw, bx)); by = Math.max(8, Math.min(L.H - bh - 8, by));
    const dark = L.dark;
    c.shadowColor = 'rgba(0,0,0,.28)'; c.shadowBlur = 12; c.fillStyle = dark ? 'rgba(23,30,70,.95)' : 'rgba(255,255,255,.97)';
    rr(c, bx, by, bw, bh, 12); c.fill(); c.shadowBlur = 0;
    const ty = Math.max(by + 10, Math.min(by + bh - 10, y)), ex = right ? bx + 1 : bx + bw - 1;
    c.beginPath(); c.moveTo(ex, ty - 7); c.lineTo(ex, ty + 7); c.lineTo(right ? x + 4 : x - 4, y); c.closePath(); c.fill();
    c.strokeStyle = right ? 'rgba(224,178,59,.85)' : 'rgba(47,108,240,.8)'; c.lineWidth = 1.5; rr(c, bx, by, bw, bh, 12); c.stroke();
    c.fillStyle = dark ? '#e8ecff' : '#1E2A6E'; c.textBaseline = 'top';
    let left = shown.length; lines.forEach((l, i) => { const part = l.slice(0, Math.max(0, left)); left -= l.length + 1; c.fillText(part, bx + pad, by + pad * 0.8 + i * lh); });
    c.restore();
  }
  function drop3D() {
    if (!G) return;
    try { G.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => { if (!m) return; ['map', 'emissiveMap'].forEach((p) => m[p] && m[p].dispose()); m.dispose(); }); }); G.renderer.dispose(); } catch (_e) {}
    G = null; GEO.clear(); MATS.clear(); BAKED.clear(); BAKEMAT = null; if (gl) gl.classList.remove('fhs-ready');
  }

  // ---------- layout, sizing, running ----------
  // The moving city runs only on devices that can carry it (WebGL, more than 2 cores); everyone else keeps the
  // original photo. It stops as soon as the person has signed in.
  // the city watches its own speed: on a slower computer it lowers the sharpness and the traffic until it runs smoothly
  const Q = { scale: 1, traffic: 1, ema: 16, seen: 0, lvl: 0 };
  let canvas = null, ctx = null, L = null, raf = 0, lastStep = 0, T3 = null, failed = false, hiddenAt = 0;
  const lowEnd = () => { try { return (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.connection && navigator.connection.saveData); } catch (_e) { return false; } };
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_e) { return false; } };
  // the look chosen by the Super Admin (Settings → Login Page Branding): city | city_calm | city_still | photo
  function loginStyle() {
    let v = window.__fhLoginStyle;
    if (!v) { try { v = (JSON.parse(localStorage.getItem('fh_branding') || '{}') || {}).login_style; } catch (_e) { v = null; } }
    return ['city', 'city_calm', 'city_still', 'photo'].includes(v) ? v : 'city';
  }
  const still = () => reduce() || loginStyle() === 'city_still';
  const calm = () => loginStyle() !== 'city';
  // switching to the static picture (or back) without reloading
  let styleSeen = loginStyle();
  document.addEventListener('fh-login-style', () => {
    const left = document.querySelector('#auth-screen .auth-left');
    const cur = loginStyle(); if (styleSeen === cur) return; styleSeen = cur;
    if (loginStyle() === 'photo') { document.documentElement.classList.remove('fhs-early'); const pp = document.getElementById('fhs-poster'); if (pp) pp.remove(); POSTER = false; if (raf) cancelAnimationFrame(raf); raf = 0; drop3D(); if (gl) gl.style.display = 'none'; if (ctx) ctx.clearRect(0, 0, 9999, 9999); if (left) left.classList.remove('fhs-on'); }
    else { const pv = document.getElementById('fhs-video'); if (POSTER) { posterMode('style'); return; } if (pv) pv.remove(); L = null; drop3D(); if (!raf) start(); }
  });
  function layout() {
    const left = document.querySelector('#auth-screen .auth-left'); if (!left || !canvas) return false;
    const W = left.clientWidth, H = left.clientHeight; if (W < 50 || H < 50) return false;
    const phone = window.innerWidth <= 860, dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    const inner = left.querySelector('.auth-left-inner'), lr = left.getBoundingClientRect(), ir = inner ? inner.getBoundingClientRect() : { left: lr.left + W * 0.25, top: lr.top + H * 0.3, width: W * 0.5, height: H * 0.35 };
    L = { W, H, dpr, phone, dark: getTheme() === 'dark', text: { cx: ir.left - lr.left + ir.width / 2, cy: ir.top - lr.top + ir.height / 2, w: ir.width, h: ir.height } };
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }
  function warmUp() {   // start with a living city: riders already out, traffic already flowing
    if (agents.length) return;
    const ph = window.innerWidth <= 860; for (let i = 0; i < (ph ? 12 : 20); i++) addRider(i);
    const max = ph ? 32 : 60;
    for (let k = 0; k < 900; k++) step(1 / 15, max);
  }
  function visible() { const s = document.getElementById('auth-screen'); return !!(s && s.offsetParent !== null && (!document.body.classList.contains('fh-app') || s.classList.contains('fh-handoff')) && !document.hidden); }
  function tick() {
    raf = 0; const now = performance.now();
    if (!visible() || !T3 || failed || POSTER || loginStyle() === 'photo') { lastStep = 0; if (!hiddenAt) hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 1500 && G && !calm()) stageOpening();   // back on the sign-in page (signed out): the opening plays again
    hiddenAt = 0;
    const dark = getTheme() === 'dark';
    if (!L || L.dark !== dark) { drop3D(); if (!layout()) { raf = requestAnimationFrame(tick); return; } }
    if (!G) { try { build3D(T3, L, dark); gl.style.display = "block"; canvas.parentNode.classList.add("fhs-on"); } catch (e) { console.error("FHS", e && e.stack); fail(); return; } }
    const raw = lastStep ? now - lastStep : 16, dt = lastStep ? Math.min(0.1, raw / 1000) : 0; lastStep = now;
    if (!Q.t0) Q.t0 = now;
    if (raw < 500 && now - Q.t0 > 4000) { Q.ema = Q.ema * 0.95 + raw * 0.05; Q.seen += raw; }   // judged only after the first 4 s (start-up is always a little slow)
    if (Q.seen > 2500 && Q.lvl < 3 && Q.ema > (Q.lvl ? 50 : 45)) {
      Q.lvl++; Q.seen = 0; Q.scale = [1, 0.85, 0.75, 0.75][Q.lvl]; Q.traffic = [1, 0.6, 0.4, 0.3][Q.lvl];
      try { G.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25) * Q.scale); G.renderer.setSize(L.W, L.H, false); } catch (_e) {}
      agents = agents.filter((a, i) => a.kind === 'rider' || i % 3 !== 0 || Q.lvl < 2);
    }
    if (Q.lvl >= 3 && Q.seen > 3000 && Q.ema > 60) { posterMode('too slow'); return; }
    const max = Math.round((L.phone ? 32 : 60) * Q.traffic);
    let left = dt; while (left > 0) { const d = Math.min(left, 1 / 30); step(d, max); left -= d; }
    try { render3D(T3, now, ctx, dt); } catch (e) { console.error("FHS", e && e.stack); fail(); return; }
    if (!still()) raf = requestAnimationFrame(tick);
  }
  function fail() { failed = true; posterMode('3D stopped'); return; drop3D(); if (gl) gl.style.display = 'none'; if (ctx) ctx.clearRect(0, 0, 9999, 9999); const left = document.querySelector('#auth-screen .auth-left'); if (left) left.classList.remove('fhs-on'); }
  function start() {
    const left = document.querySelector('#auth-screen .auth-left'); if (!left) return;
    left.classList.add('fhs-ui');
    applyTheme();
    const sub = document.getElementById('auth-subtitle'), host = document.querySelector('#auth-screen .auth-right-inner');
    if (sub && host && !sub.classList.contains('fhs-secure') && window.innerWidth > 860) {   // on a phone it stays in the navy part, so the form (and the fingerprint button) is not pushed down
      sub.classList.add('fhs-secure');
      const ic = document.createElement('span'); ic.setAttribute('aria-hidden', 'true');
      ic.innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor"/></svg>';
      const txt = document.createElement('span'); txt.textContent = sub.textContent; sub.textContent = ''; sub.appendChild(ic); sub.appendChild(txt);
      // branding can rename it later: keep the icon, follow the text
      new MutationObserver(() => { if (sub.firstChild !== ic) { const t = sub.textContent; sub.textContent = ''; sub.appendChild(ic); txt.textContent = t; sub.appendChild(txt); } }).observe(sub, { childList: true });
      host.insertBefore(sub, host.firstChild);
    }
    if (loginStyle() === 'photo') { document.documentElement.classList.remove('fhs-early'); return; }   // the Super Admin chose the original photo
    if (failed || POSTER || lowEnd() || !canWebGL() || softwareGL()) { posterMode(failed ? '3D stopped' : lowEnd() ? 'light device' : !canWebGL() ? 'no 3D' : 'graphics acceleration off'); return; }
   // the original photo stays   // the original photo stays
    if (!canvas) {
      canvas = document.createElement('canvas'); canvas.id = 'fhs-canvas'; canvas.setAttribute('aria-hidden', 'true');
      ctx = canvas.getContext('2d'); if (!ctx) return;
      gl = document.createElement('canvas'); gl.id = 'fhs-gl'; gl.setAttribute('aria-hidden', 'true');
      left.insertBefore(canvas, left.firstChild); left.insertBefore(gl, canvas);
      loadThree().then((m) => { if (m) { T3 = m; warmUp(); if (!calm()) stageOpening(); if (!raf && visible()) raf = requestAnimationFrame(tick); } else fail(); });
    }
    if (T3 && !raf && visible()) { L = null; raf = requestAnimationFrame(tick); }
  }
  let rsz = 0;
  window.addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { L = null; drop3D(); if (!raf) start(); }, 150); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  logo.addEventListener('load', () => { L = null; drop3D(); });
  // signed in: the city is kept for a while (signing out again shows it straight away), then let go to free memory
  setInterval(() => {
    // the recorded loop rests while the portal is open, and carries on when the sign-in page shows again
    const fv = document.getElementById('fhs-video'); if (fv) { if (visible()) { if (fv.paused) { const pr = fv.play(); if (pr && pr.catch) pr.catch(() => {}); } } else if (!fv.paused) fv.pause(); }
    if (G && hiddenAt && !visible() && Date.now() - hiddenAt > 90000) drop3D();
    if (!raf && visible()) start();
    if (L && visible()) { const left = document.querySelector('#auth-screen .auth-left'), inner = left && left.querySelector('.auth-left-inner');
      if (inner) { const ir = inner.getBoundingClientRect(), lr = left.getBoundingClientRect(); if (Math.abs((ir.top - lr.top + ir.height / 2) - L.text.cy) > 6) { L.text.cy = ir.top - lr.top + ir.height / 2; L.text.h = ir.height; } } }
  }, 1500);
  try { document.fonts && document.fonts.ready.then(() => { L = null; }); } catch (_e) {}
  // back on the sign-in page (signed out): carry on at once
  try { new MutationObserver(() => { if (!raf && visible()) start(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); } catch (_e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
