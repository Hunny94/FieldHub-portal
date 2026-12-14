/* Top performers (v83): Super Admin marks a rider as top performer for a month, with an expiry date and an optional small photo.
   Shown on the home page; removed automatically after the expiry date (database job + this page). */
(function () {
  const esc = (s) => escapeHtml(s == null ? '' : String(s));
  const monthLabel = (d) => { try { return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); } catch (_e) { return d; } };
  const initials = (n) => (n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

  // picture adjuster (v94): choose / re-frame a picture inside a rounded-square frame. Zoom in or OUT (white fills the gaps),
  // drag it anywhere, or use the − / + and arrow buttons for small steps. The result is a small square JPEG (about 15-25 KB).
  function adjuster(file, size) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That file is not a picture')); };
      img.onload = () => {
        const V = 260, base = Math.max(V / img.width, V / img.height), fitZ = Math.min(V / img.width, V / img.height) / base;
        const ZMIN = Math.min(0.5, fitZ), ZMAX = 4, st = { z: 1, ox: 0, oy: 0 };
        const box = document.getElementById('tp-adj'); box.style.display = 'block';
        const b = (id, txt, title) => `<button type="button" class="btn small outline" id="${id}" title="${title}" aria-label="${title}" style="min-width:38px;padding:5px 9px">${txt}</button>`;
        box.innerHTML = `<div style="text-align:center"><canvas id="tp-cv" width="${V}" height="${V}" style="width:${V}px;max-width:100%;border-radius:22px;border:3px solid #f0c24b;touch-action:none;cursor:grab;background:#fff"></canvas></div>
          <div class="hint" style="text-align:center;margin:6px 0">Drag the picture to move it. Zoom out to show more (white fills the empty space).</div>
          <div style="display:flex;align-items:center;gap:8px;margin:6px 0">${b('tp-zout', '−', 'Zoom out')}<input type="range" id="tp-zoom" min="${ZMIN.toFixed(2)}" max="${ZMAX}" step="0.01" value="1" style="flex:1" aria-label="Zoom">${b('tp-zin', '+', 'Zoom in')}</div>
          <div style="display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap">${b('tp-l', '←', 'Move left')}${b('tp-u', '↑', 'Move up')}${b('tp-d', '↓', 'Move down')}${b('tp-r', '→', 'Move right')}
            <button type="button" class="btn small outline" id="tp-fit" title="Show the whole picture">Whole picture</button><button type="button" class="btn small outline" id="tp-reset">Reset</button></div>`;
        const cv = document.getElementById('tp-cv'), cx = cv.getContext('2d'), zr = document.getElementById('tp-zoom');
        // the picture may move until only a third of it is still inside the frame (so it can never get lost)
        const clamp = () => { const w = img.width * base * st.z, h = img.height * base * st.z, lx = Math.max(Math.abs(w - V) / 2, (w + V) / 2 - Math.min(w, V) / 3), ly = Math.max(Math.abs(h - V) / 2, (h + V) / 2 - Math.min(h, V) / 3); st.ox = Math.min(Math.max(st.ox, -lx), lx); st.oy = Math.min(Math.max(st.oy, -ly), ly); };
        const paint = (c, S) => { const k = S / V; clamp(); const w = img.width * base * st.z * k, h = img.height * base * st.z * k; c.fillStyle = '#fff'; c.fillRect(0, 0, S, S); c.imageSmoothingQuality = 'high'; c.drawImage(img, (S - w) / 2 + st.ox * k, (S - h) / 2 + st.oy * k, w, h); };
        const draw = () => paint(cx, V);
        const setZ = (z) => { st.z = Math.min(ZMAX, Math.max(ZMIN, +z)); zr.value = st.z; draw(); };
        const move = (dx, dy) => { st.ox += dx; st.oy += dy; draw(); };
        draw();
        zr.oninput = (e) => setZ(e.target.value);
        document.getElementById('tp-zin').onclick = () => setZ(st.z + 0.1);
        document.getElementById('tp-zout').onclick = () => setZ(st.z - 0.1);
        document.getElementById('tp-l').onclick = () => move(-8, 0);
        document.getElementById('tp-r').onclick = () => move(8, 0);
        document.getElementById('tp-u').onclick = () => move(0, -8);
        document.getElementById('tp-d').onclick = () => move(0, 8);
        document.getElementById('tp-fit').onclick = () => { st.ox = st.oy = 0; setZ(fitZ); };
        document.getElementById('tp-reset').onclick = () => { st.ox = st.oy = 0; setZ(1); };
        cv.addEventListener('wheel', (e) => { e.preventDefault(); setZ(st.z * (e.deltaY < 0 ? 1.06 : 1 / 1.06)); }, { passive: false });
        let drag = null;
        cv.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, ox: st.ox, oy: st.oy }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; };
        cv.onpointermove = (e) => { if (!drag) return; const r = V / cv.getBoundingClientRect().width; st.ox = drag.ox + (e.clientX - drag.x) * r; st.oy = drag.oy + (e.clientY - drag.y) * r; draw(); };
        cv.onpointerup = cv.onpointercancel = () => { drag = null; cv.style.cursor = 'grab'; };
        res({ render: () => { const o = document.createElement('canvas'); o.width = o.height = size; paint(o.getContext('2d'), size); let q = 0.8, out = o.toDataURL('image/jpeg', q); while (out.length > 40000 && q > 0.3) { q -= 0.1; out = o.toDataURL('image/jpeg', q); } return out; } });
      };
      img.src = url;
    });
  }
  // v92: compact card (photo left, details right) so the home page stays short; Super Admin gets Edit + Revert
  const TP_CSS = `.tp-card{width:290px;display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;background:#fff;border:1px solid #e6e9f2;box-shadow:0 2px 8px rgba(20,30,70,.06);text-align:left;box-sizing:border-box}
.tp-card.me{background:linear-gradient(160deg,#fff4cf,#ffe39a);border-color:#f0c24b}
.tp-av{width:92px;height:92px;flex:0 0 auto;border-radius:16px;object-fit:cover;object-position:center top;border:3px solid #f0c24b;box-sizing:border-box;background:#eef1fb}
.tp-ini{background:#2f6a95;color:#fff;font-size:28px;font-weight:700;display:flex;align-items:center;justify-content:center}
.tp-tx{min-width:0;display:flex;flex-direction:column;gap:1px;line-height:1.25}
.tp-tx b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tp-tx .s{font-size:12px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tp-tx .m{font-size:11.5px;color:#8a5a00;font-weight:600}
.tp-act{display:flex;gap:6px;margin-top:4px}
.tp-act button{font-size:11px;padding:2px 8px;border-radius:8px;background:transparent;cursor:pointer;line-height:1.5}
.tp-act .e{border:1px solid #1E2A6E;color:#1E2A6E}.tp-act .r{border:1px solid #c0392b;color:#c0392b}
html.fh-dark .tp-card{background:#171e46;border-color:#2b3470;box-shadow:none}html.fh-dark .tp-card.me{background:linear-gradient(160deg,#3a3210,#5a4a12);border-color:#b8942f}
html.fh-dark .tp-tx .m{color:#f0c24b}html.fh-dark .tp-act .e{border-color:#8da0ff;color:#8da0ff}html.fh-dark .tp-act .r{border-color:#ff9b8f;color:#ff9b8f}
#tp-wrap{padding:10px 14px 8px!important}#tp-wrap h3{font-size:15px}#tp-wrap>div:nth-child(2),#tp-wrap>div[style*="position:relative"]{margin-top:4px!important}#tp-strip{padding:4px 2px 6px!important}#tp-dots{margin-top:0!important}
@media (hover:hover) and (min-width:701px){#tp-hint{display:none}}
@media (max-width:700px){.tp-card{width:268px}.tp-av{width:84px;height:84px}}`;
  if (!document.getElementById('tp-css')) { const st = document.createElement('style'); st.id = 'tp-css'; st.textContent = TP_CSS; document.head.appendChild(st); }
  const card = (t, me, sa) => `<div class="tp-card ${me ? 'me' : ''}">
    ${t.photo ? `<img class="tp-av" src="${t.photo}" alt="">` : `<div class="tp-av tp-ini">${esc(initials(t.rider_name))}</div>`}
    <div class="tp-tx"><b title="${esc(t.rider_name)}">${esc(t.rider_name)}</b><span class="s">${esc(t.employee_id || '')}${t.region_name ? ' · ' + esc(t.region_name) : ''}</span><span class="m">⭐ ${esc(monthLabel(t.perf_month))}</span>
    ${sa ? `<span class="tp-act"><button type="button" class="e" data-edit-tp="${t.id}">✎ Edit</button><button type="button" class="r" data-revert="${t.id}">↩ Revert</button></span>` : ''}</div></div>`;

  // home-page block (everyone sees the current top performers; the person himself gets a congratulation line)
  // v185: "Spotlight" home block — one star shown large (photo with a gold ring and crown), the others as small
  // round pictures to tap; it moves to the next star every few seconds (stops while the mouse is on it). Short height.
  const SPOT_CSS = `
  #tp-wrap.tp-spot{position:relative;overflow:hidden;padding:14px 18px!important;border:0!important;
    background:radial-gradient(120% 140% at 0% 0%,#fff7dc 0%,#fff 46%,#f3f5ff 100%)!important;box-shadow:0 1px 0 rgba(240,194,75,.5) inset,0 10px 28px -14px rgba(160,110,0,.45)!important}
  #tp-wrap.tp-spot::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;background:linear-gradient(120deg,#f0c24b,#fff1c2 30%,#d99a1e 60%,#f7d77c);
    -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}
  .tp-sh{display:flex;align-items:center;gap:10px;margin-bottom:10px}
  .tp-tr{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;font-size:19px;background:linear-gradient(160deg,#ffd970,#e9a91c);box-shadow:0 4px 10px -4px rgba(200,140,0,.7)}
  .tp-sh h3{margin:0!important;font-size:16px!important;color:#5a3d00!important;letter-spacing:.1px} .tp-sh small{display:block;font-size:12px;color:#8a6a2a}
  .tp-nav{margin-left:auto;display:flex;align-items:center;gap:6px} .tp-nav button{all:unset;cursor:pointer;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#1E2A6E;color:#fff;font-size:16px;line-height:1}
  .tp-nav button:hover{background:#2c3c96} .tp-nav span{font-size:12px;color:#8a6a2a;min-width:34px;text-align:center;font-variant-numeric:tabular-nums}
  .tp-stage{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:16px;align-items:center}
  .tp-stage.solo{grid-template-columns:1fr}
  .tp-feat{display:flex;align-items:center;gap:16px;min-width:0;animation:tpIn .45s ease both}
  @keyframes tpIn{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}
  .tp-ring{position:relative;flex:0 0 auto;width:100px;height:100px;border-radius:50%;padding:4px;background:conic-gradient(from var(--a,0deg),#f0c24b,#fff3c4,#d99a1e,#f7d77c,#f0c24b);animation:tpSpin 6s linear infinite}
  @property --a{syntax:'<angle>';initial-value:0deg;inherits:false}
  @keyframes tpSpin{to{--a:360deg}}
  .tp-ring img,.tp-ring .ini{width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:center top;display:block;border:3px solid #fff;box-sizing:border-box;background:#eef1fb}
  .tp-ring .ini{display:grid;place-items:center;background:linear-gradient(160deg,#2f6a95,#1E2A6E);color:#fff;font:800 30px var(--font-display,'Space Grotesk',sans-serif)}
  .tp-crown{position:absolute;top:-10px;right:-8px;left:auto;transform:rotate(22deg);font-size:24px;line-height:1;z-index:2;filter:drop-shadow(0 2px 3px rgba(150,100,0,.45))}
  .tp-badge{position:absolute;bottom:-4px;left:50%;transform:translateX(-50%);background:#1E2A6E;color:#ffd970;font-size:10px;font-weight:800;letter-spacing:.6px;padding:2px 8px;border-radius:99px;white-space:nowrap;border:2px solid #fff}
  .tp-ft{min-width:0;display:flex;flex-direction:column;gap:2px}
  .tp-ft .n{font:800 21px var(--font-display,'Space Grotesk',sans-serif);color:#151C3F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tp-ft .s{font-size:12.5px;color:#5c6480;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tp-ft .m{align-self:flex-start;margin-top:4px;font-size:12px;font-weight:700;color:#7a4f00;background:linear-gradient(90deg,#ffe8a3,#ffd36b);padding:3px 10px;border-radius:99px}
  .tp-ft .tp-act{margin-top:6px}
  .tp-ava{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding:6px 2px;-webkit-overflow-scrolling:touch} .tp-ava::-webkit-scrollbar{display:none}
  .tp-av2{all:unset;cursor:pointer;flex:0 0 auto;width:84px;display:flex;flex-direction:column;align-items:center;gap:4px;opacity:.72;transition:opacity .2s,transform .2s}
  .tp-av2:first-child{margin-left:auto}.tp-av2:last-child{margin-right:auto}
  .tp-av2:hover,.tp-av2:focus-visible{opacity:1;transform:translateY(-2px)} .tp-av2.on{opacity:1}
  .tp-av2 i{width:68px;height:68px;border-radius:50%;overflow:hidden;display:grid;place-items:center;border:2.5px solid #e6d3a0;background:linear-gradient(160deg,#2f6a95,#1E2A6E);color:#fff;font:700 15px var(--font-display,'Space Grotesk',sans-serif);box-sizing:border-box;font-style:normal}
  .tp-av2.on i{border-color:#e9a91c;box-shadow:0 0 0 3px rgba(240,194,75,.35)}
  .tp-av2 i img{width:100%;height:100%;object-fit:cover;object-position:center top}
  .tp-av2 span{font-size:12px;color:#3a426a;max-width:84px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tp-me{margin:-4px 0 10px;font-weight:700;color:#8a5a00;font-size:13px}
  .tp-bar{position:absolute;left:0;bottom:0;height:3px;background:linear-gradient(90deg,#f0c24b,#d99a1e);width:0}
  .tp-bar.run{animation:tpBar var(--t,5s) linear forwards} @keyframes tpBar{to{width:100%}}
  /* v192: everyone equal — one card per star, same size; a soft gold light moves from one to the next */
  .tp-eq{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
  .tp-eq.scroll{display:flex;overflow-x:auto;scrollbar-width:thin;padding-bottom:4px} .tp-eq.scroll .tp-ec{flex:0 0 190px}
  .tp-ec{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px;padding:16px 10px 12px;border-radius:16px;background:rgba(255,255,255,.75);border:1px solid #f0dfae;
    transition:transform .5s cubic-bezier(.2,.8,.2,1),box-shadow .5s,border-color .5s,background .5s;min-width:0}
  .tp-ec.lit{transform:translateY(-3px);border-color:#e9a91c;background:linear-gradient(170deg,#fff8de,#fff);box-shadow:0 12px 26px -14px rgba(200,140,0,.65)}
  .tp-ec .tp-ring{width:96px;height:96px;margin-bottom:8px;animation-play-state:paused} .tp-ec.lit .tp-ring{animation-play-state:running}
  .tp-ec .tp-crown{font-size:21px;top:-8px;right:-6px;opacity:.55;transition:opacity .5s,transform .5s} .tp-ec.lit .tp-crown{opacity:1;transform:rotate(22deg) scale(1.12)}
  .tp-ec .n{font:800 15px var(--font-display,'Space Grotesk',sans-serif);color:#151C3F;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tp-ec .s{font-size:12px;color:#5c6480;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tp-ec .m{margin-top:3px;font-size:11px;font-weight:700;color:#7a4f00;background:linear-gradient(90deg,#ffe8a3,#ffd36b);padding:2px 9px;border-radius:99px}
  .tp-ec .tp-act{margin-top:6px;justify-content:center}
  html.fh-dark .tp-ec{background:rgba(23,30,70,.7);border-color:#4a3f1a} html.fh-dark .tp-ec.lit{background:linear-gradient(170deg,#3a3210,#1b2152);border-color:#d6a93a}
  html.fh-dark .tp-ec .n{color:#fff} html.fh-dark .tp-ec .s{color:#c3cae8}
  @media (max-width:700px){.tp-eq{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.tp-ec .tp-ring{width:72px;height:72px;margin-bottom:6px}.tp-ec{padding:12px 6px 10px}.tp-av2{width:64px}.tp-av2 i{width:54px;height:54px}.tp-av2 span{max-width:64px}}
  @media (prefers-reduced-motion:reduce){.tp-ec{transition:none}}
  html.fh-dark #tp-wrap.tp-spot{background:radial-gradient(120% 140% at 0% 0%,#3a2f0c 0%,#1a2150 50%,#141a42 100%)!important;box-shadow:0 10px 28px -14px rgba(0,0,0,.7)!important}
  html.fh-dark .tp-sh h3{color:#ffe08a!important} html.fh-dark .tp-sh small,html.fh-dark .tp-nav span{color:#d9c48a} html.fh-dark .tp-ft .n{color:#fff} html.fh-dark .tp-ft .s{color:#c3cae8}
  html.fh-dark .tp-av2 span{color:#c3cae8} html.fh-dark .tp-me{color:#ffd36b} html.fh-dark .tp-nav button{background:#E0B23B;color:#151C3F}
  @media (max-width:700px){.tp-stage{grid-template-columns:1fr;gap:8px}.tp-ring{width:84px;height:84px}.tp-ft .n{font-size:18px}#tp-wrap.tp-spot{padding:12px 14px!important}}
  @media (prefers-reduced-motion:reduce){.tp-ring{animation:none}.tp-feat{animation:none}.tp-bar.run{animation:none}}`;
  window.fhTopHomeHtml = async function () {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const { data } = await sb.from('top_performers').select('*').gte('expires_on', today).order('perf_month', { ascending: false }).order('created_at', { ascending: false }).limit(40);
      if (!data || !data.length) return '';
      if (!document.getElementById('tp-spot-css')) { const st = document.createElement('style'); st.id = 'tp-spot-css'; st.textContent = SPOT_CSS; document.head.appendChild(st); }
      const me = state.user && state.user.id, mine = data.find((t) => t.rider_id === me), many = data.length > 1;
      // the person himself is shown first
      const list = mine ? [mine, ...data.filter((t) => t !== mine)] : data;
      window.__tpList = list;
      const months = [...new Set(list.map((t) => monthLabel(t.perf_month)))];
      // v192: a top performer who is signed in sees himself large; everybody else sees all stars the same size
      if (many && !mine) { setTimeout(wireEqual, 0); return eqHtml(list, months); }
      setTimeout(wireSpot, 0);
      return `<div class="card tp-spot" id="tp-wrap" aria-roledescription="carousel" aria-label="Top performers">
        <div class="tp-sh"><span class="tp-tr" aria-hidden="true">🏆</span><div><h3>Our top performers</h3><small>${esc(months.slice(0, 2).join(' · '))} · ${list.length} ${list.length === 1 ? 'star' : 'stars'}</small></div>
          ${many ? `<div class="tp-nav"><button type="button" id="tp-prev" aria-label="Previous">‹</button><span id="tp-count">1 / ${list.length}</span><button type="button" id="tp-next" aria-label="Next">›</button></div>` : ''}</div>
        ${mine ? `<p class="tp-me">🎉 Congratulations ${esc((mine.rider_name || '').split(' ')[0])}! You were a top performer in ${esc(monthLabel(mine.perf_month))}.</p>` : ''}
        <div class="tp-stage ${many ? '' : 'solo'}"><div id="tp-feat" aria-live="polite"></div>
          ${many ? `<div class="tp-ava" id="tp-ava" role="tablist">${list.map((t, i) => `<button type="button" class="tp-av2" role="tab" data-i="${i}" title="${esc(t.rider_name)}"><i>${t.photo ? `<img src="${t.photo}" alt="">` : esc(initials(t.rider_name))}</i><span>${esc((t.rider_name || '').split(' ')[0])}</span></button>`).join('')}</div>` : ''}</div>
        ${many ? '<i class="tp-bar" id="tp-bar"></i>' : ''}</div>`;
    } catch (_e) { return ''; }
  };
  const ring = (t) => `<div class="tp-ring"><span class="tp-crown" aria-hidden="true">👑</span>${t.photo ? `<img src="${t.photo}" alt="">` : `<div class="ini">${esc(initials(t.rider_name))}</div>`}<span class="tp-badge">TOP ${esc(new Date(t.perf_month + 'T00:00:00').toLocaleDateString('en-GB', { month: 'short' }).toUpperCase())}</span></div>`;
  function eqHtml(list, months) {
    const sa = isSuperAdmin();
    return `<div class="card tp-spot" id="tp-wrap" aria-label="Top performers">
      <div class="tp-sh"><span class="tp-tr" aria-hidden="true">🏆</span><div><h3>Our top performers</h3><small>${esc(months.slice(0, 2).join(' · '))} · ${list.length} stars</small></div></div>
      <div class="tp-eq ${list.length > 6 ? 'scroll' : ''}" id="tp-eq">${list.map((t, i) => `<div class="tp-ec" data-i="${i}">${ring(t)}
        <span class="n" title="${esc(t.rider_name)}">${esc(t.rider_name)}</span><span class="s">${esc(t.employee_id || '')}${t.region_name ? ' · ' + esc(t.region_name) : ''}</span>
        <span class="m">⭐ ${esc(monthLabel(t.perf_month))}</span>
        ${sa ? `<span class="tp-act"><button type="button" class="e" data-edit-tp="${t.id}">✎ Edit</button><button type="button" class="r" data-revert="${t.id}">↩ Revert</button></span>` : ''}</div>`).join('')}</div></div>`;
  }
  async function tpClick(e, wrap) {
    const ed = e.target.closest('[data-edit-tp]'); if (ed) { window.fhTopEdit(ed.dataset.editTp); return; }
    const b = e.target.closest('[data-revert]'); if (!b) return;
    if (!confirm('Revert this top performer? The entry and its picture are removed from every home page.')) return;
    const r = await sb.from('top_performers').delete().eq('id', b.dataset.revert);
    toast(r.error ? 'Could not revert: ' + r.error.message : 'Top performer reverted');
    if (!r.error) { if (typeof renderDashboard === 'function' && state.view === 'dashboard') renderDashboard(); else wrap.remove(); }
  }
  function wireEqual() {
    const wrap = document.getElementById('tp-wrap'); if (!wrap) return;
    const cards = [...wrap.querySelectorAll('.tp-ec')]; if (!cards.length) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let i = 0, paused = false;
    const lite = (k) => { i = (k + cards.length) % cards.length; cards.forEach((c, j) => c.classList.toggle('lit', j === i));
      const box = document.getElementById('tp-eq'); const c = cards[i]; if (box && box.classList.contains('scroll') && (c.offsetLeft < box.scrollLeft || c.offsetLeft + c.offsetWidth > box.scrollLeft + box.clientWidth)) box.scrollTo({ left: c.offsetLeft - 8, behavior: 'smooth' }); };
    lite(0);
    if (!reduce && cards.length > 1) { const tm = setInterval(() => { if (!document.body.contains(wrap)) { clearInterval(tm); return; } if (!paused && !document.hidden) lite(i + 1); }, 3500); }
    cards.forEach((c, j) => { c.addEventListener('mouseenter', () => { paused = true; lite(j); }); });
    wrap.addEventListener('mouseleave', () => { paused = false; });
    wrap.addEventListener('click', (e) => tpClick(e, wrap));
  }
  function wireSpot() {
    const wrap = document.getElementById('tp-wrap'), feat = document.getElementById('tp-feat'), list = window.__tpList || [];
    if (!wrap || !feat || !list.length) return;
    const me = state.user && state.user.id, sa = isSuperAdmin(), T = 5000;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let i = 0, timer = null, paused = false;
    const show = (k) => {
      i = (k + list.length) % list.length; const t = list[i];
      feat.innerHTML = `<div class="tp-feat"><div class="tp-ring"><span class="tp-crown" aria-hidden="true">👑</span>${t.photo ? `<img src="${t.photo}" alt="">` : `<div class="ini">${esc(initials(t.rider_name))}</div>`}<span class="tp-badge">TOP ${esc(new Date(t.perf_month + 'T00:00:00').toLocaleDateString('en-GB', { month: 'short' }).toUpperCase())}</span></div>
        <div class="tp-ft"><span class="n" title="${esc(t.rider_name)}">${esc(t.rider_name)}${t.rider_id === me ? ' · You' : ''}</span><span class="s">${esc(t.employee_id || '')}${t.region_name ? ' · ' + esc(t.region_name) : ''}</span>
          <span class="m">⭐ Top performer · ${esc(monthLabel(t.perf_month))}</span>
          ${sa ? `<span class="tp-act"><button type="button" class="e" data-edit-tp="${t.id}">✎ Edit</button><button type="button" class="r" data-revert="${t.id}">↩ Revert</button></span>` : ''}</div></div>`;
      wrap.querySelectorAll('.tp-av2').forEach((b) => { const on = +b.dataset.i === i; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); if (on && b.parentElement) { const p = b.parentElement; if (b.offsetLeft < p.scrollLeft || b.offsetLeft + b.offsetWidth > p.scrollLeft + p.clientWidth) p.scrollTo({ left: b.offsetLeft - 8, behavior: reduce ? 'auto' : 'smooth' }); } });
      const c = document.getElementById('tp-count'); if (c) c.textContent = (i + 1) + ' / ' + list.length;
      const bar = document.getElementById('tp-bar'); if (bar) { bar.classList.remove('run'); void bar.offsetWidth; if (!paused && !reduce && !list.some((x) => x.rider_id === me)) { bar.style.setProperty('--t', T + 'ms'); bar.classList.add('run'); } }
    };
    const play = () => { clearInterval(timer); if (list.length < 2 || reduce) return; timer = setInterval(() => { if (!document.body.contains(wrap)) { clearInterval(timer); return; } if (!paused && !document.hidden) show(i + 1); }, T); };
    show(0); if (!list.some((t) => t.rider_id === me)) play();   // v192: a signed-in top performer stays in front (arrows still work)
    const prev = document.getElementById('tp-prev'), next = document.getElementById('tp-next');
    const mineIn = list.some((t) => t.rider_id === me), again = () => { if (!mineIn) play(); };
    if (prev) prev.onclick = () => { show(i - 1); again(); };
    if (next) next.onclick = () => { show(i + 1); again(); };
    wrap.querySelectorAll('.tp-av2').forEach((b) => { b.onclick = () => { show(+b.dataset.i); again(); }; });
    const pause = (on) => { paused = on; const bar = document.getElementById('tp-bar'); if (bar) { if (on || mineIn) bar.classList.remove('run'); else { bar.classList.remove('run'); void bar.offsetWidth; if (!reduce) bar.classList.add('run'); } } if (!on) again(); };
    wrap.addEventListener('mouseenter', () => pause(true)); wrap.addEventListener('mouseleave', () => pause(false));
    wrap.addEventListener('focusin', () => pause(true)); wrap.addEventListener('focusout', () => pause(false));
    // swipe on phones
    let x0 = null;
    feat.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    feat.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { show(i + (dx < 0 ? 1 : -1)); play(); } }, { passive: true });
    wrap.addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-edit-tp]'); if (ed) { window.fhTopEdit(ed.dataset.editTp); return; }
      const b = e.target.closest('[data-revert]'); if (!b) return;
      if (!confirm('Revert this top performer? The entry and its picture are removed from every home page.')) return;
      const r = await sb.from('top_performers').delete().eq('id', b.dataset.revert);
      toast(r.error ? 'Could not revert: ' + r.error.message : 'Top performer reverted');
      if (!r.error) { if (typeof renderDashboard === 'function' && state.view === 'dashboard') renderDashboard(); else wrap.remove(); }
    });
  }

  // Super Admin: roster row action
  window.fhTopModal = async function (entry) {
    if (!isSuperAdmin()) return;
    const p = entry.profiles || {}, today = new Date(), mon = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0');
    const lastD = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate(), exp = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(lastD).padStart(2, '0');   // end of this month by default
    const { data: ex } = await sb.from('top_performers').select('*').eq('rider_id', entry.rider_id).order('perf_month', { ascending: false });
    openModal(`<div style="max-width:480px"><h2>⭐ Top performer</h2>
      <p><b>${esc(p.full_name)}</b> <span class="mono">${esc(p.employee_id)}</span> · ${esc(entry.regions && entry.regions.name)}</p>
      ${ex && ex.length ? `<div class="hint">Already added (Remove = revert):</div>${ex.map((t) => `<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><span style="flex:1">${esc(monthLabel(t.perf_month))} · till ${esc(t.expires_on)}</span><button class="btn small outline" type="button" data-tpedit="${t.id}">✎ Edit</button><button class="btn small danger" type="button" data-del="${t.id}">Remove</button></div>`).join('')}<hr>` : ''}
      <form id="tp-form">
        <div class="form-row"><label>Month he was top performer *</label><input type="month" id="tp-month" value="${mon}" required></div>
        <div class="form-row"><label>Show on home page until *</label><input type="date" id="tp-exp" value="${exp}" required><div class="hint">The entry and its picture are deleted automatically after this date.</div></div>
        <div class="form-row"><label>Picture (optional)</label><input type="file" id="tp-photo" accept="image/*"><div class="hint">You can move and zoom it before saving. It is shrunk automatically (small file), so it takes almost no storage.</div><div id="tp-adj" style="display:none;margin-top:8px"></div></div>
        <button class="btn" type="submit" id="tp-save">Save</button></form></div>`);
    document.querySelectorAll('[data-tpedit]').forEach((b) => { b.onclick = () => window.fhTopEdit(b.dataset.tpedit); });
    document.querySelectorAll('[data-del]').forEach((b) => { b.onclick = async () => { if (!confirm('Remove this top-performer entry?')) return; const r = await sb.from('top_performers').delete().eq('id', b.dataset.del); toast(r.error ? 'Could not remove: ' + r.error.message : 'Removed'); closeModal(); }; });
    let adj = null;
    document.getElementById('tp-photo').onchange = async (ev) => { const f = ev.target.files[0]; adj = null; const box = document.getElementById('tp-adj'); box.style.display = 'none'; if (!f) return; try { adj = await adjuster(f, 300); } catch (err) { toast(err.message || 'Could not open the picture'); } };
    document.getElementById('tp-form').onsubmit = async (ev) => {
      ev.preventDefault();
      const m = document.getElementById('tp-month').value + '-01', e = document.getElementById('tp-exp').value;
      if (e < new Date().toISOString().slice(0, 10)) { toast('Expiry date is already past'); return; }
      const btn = document.getElementById('tp-save'); btn.disabled = true;
      try {
        const photo = adj ? adj.render() : null;
        const row = { rider_id: entry.rider_id, employee_id: p.employee_id, rider_name: p.full_name, region_name: (entry.regions && entry.regions.name) || '', perf_month: m, expires_on: e, created_by: state.user.id };
        if (photo) row.photo = photo;
        const r = await sb.from('top_performers').upsert(row, { onConflict: 'rider_id,perf_month' });
        if (r.error) throw new Error(/relation .*top_performers|schema cache/i.test(r.error.message) ? 'Please run migration_61.sql first' : r.error.message);
        toast('Saved. Shows on the home page until ' + e); closeModal();
      } catch (err) { toast(err.message || 'Could not save'); btn.disabled = false; }
    };
  };
  // v92 Super Admin: edit a top performer (name, employee ID, region, month, show-until date, picture: replace, adjust or remove)
  window.fhTopEdit = async function (id) {
    if (!isSuperAdmin()) return;
    const { data: t, error } = await sb.from('top_performers').select('*').eq('id', id).maybeSingle();
    if (error || !t) { toast('Could not open this entry' + (error ? ': ' + error.message : '')); return; }
    const pic = (src) => src ? `<img src="${src}" alt="" style="width:96px;height:96px;border-radius:16px;object-fit:cover;object-position:center top;border:3px solid #f0c24b">` : `<div style="width:96px;height:96px;border-radius:16px;background:#2f6a95;color:#fff;font-size:28px;font-weight:700;display:flex;align-items:center;justify-content:center;border:3px solid #f0c24b">${esc(initials(t.rider_name))}</div>`;
    openModal(`<div style="max-width:480px"><h2>✎ Edit top performer</h2>
      <div style="display:flex;align-items:center;gap:14px;margin:4px 0 12px"><span id="tpe-now">${pic(t.photo)}</span><div class="hint" style="margin:0">Fix any mistake below. The change shows on every home page straight away.</div></div>
      <form id="tpe-form">
        <div class="form-row"><label>Name shown *</label><input type="text" id="tpe-name" value="${esc(t.rider_name || '')}" required maxlength="80"></div>
        <div class="two-col"><div class="form-row"><label>Employee ID</label><input type="text" id="tpe-emp" value="${esc(t.employee_id || '')}" maxlength="20"></div>
        <div class="form-row"><label>Region shown</label><input type="text" id="tpe-reg" value="${esc(t.region_name || '')}" maxlength="60"></div></div>
        <div class="two-col"><div class="form-row"><label>Month he was top performer *</label><input type="month" id="tpe-month" value="${esc(String(t.perf_month || '').slice(0, 7))}" required></div>
        <div class="form-row"><label>Show until *</label><input type="date" id="tpe-exp" value="${esc(t.expires_on || '')}" required></div></div>
        <div class="form-row"><label>Picture</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn outline" style="margin:0;cursor:pointer">🖼 Choose new picture<input type="file" id="tpe-photo" accept="image/*" style="display:none"></label>${t.photo ? `<button type="button" class="btn outline" id="tpe-adjust">✂ Adjust current picture</button>` : ''}</div>
          <div class="hint">Move and zoom the picture inside the frame, then Save. It is shrunk automatically (about 15 KB).</div><div id="tp-adj" style="display:none;margin-top:8px"></div></div>
        ${t.photo ? `<label style="display:flex;align-items:center;gap:8px;font-size:13px;margin:-4px 0 12px"><input type="checkbox" id="tpe-nopic" style="width:auto"> Remove the picture (show initials instead)</label>` : ''}
        <button class="btn" type="submit" id="tpe-save">Save changes</button></form></div>`);
    let adj = null;
    const adjBtn = document.getElementById('tpe-adjust');
    if (adjBtn) adjBtn.onclick = async () => {   // re-frame the picture already saved (no new file needed)
      try { const bl = await (await fetch(t.photo)).blob(); adj = await adjuster(new File([bl], 'current.jpg', { type: bl.type || 'image/jpeg' }), 300); const nb = document.getElementById('tpe-nopic'); if (nb) nb.checked = false; }
      catch (err) { toast('Could not open the current picture. Please choose a new one.'); }
    };
    document.getElementById('tpe-photo').onchange = async (ev) => { const f = ev.target.files[0]; adj = null; document.getElementById('tp-adj').style.display = 'none'; if (!f) return; try { adj = await adjuster(f, 300); const nb = document.getElementById('tpe-nopic'); if (nb) nb.checked = false; } catch (err) { toast(err.message || 'Could not open the picture'); } };
    document.getElementById('tpe-form').onsubmit = async (ev) => {
      ev.preventDefault();
      const name = document.getElementById('tpe-name').value.trim(), m = document.getElementById('tpe-month').value, e = document.getElementById('tpe-exp').value;
      if (!name || !m || !e) { toast('Please fill the name, month and show-until date'); return; }
      if (e < new Date().toISOString().slice(0, 10)) { toast('The show-until date is already past. Use Revert to remove an entry.'); return; }
      const row = { rider_name: name, employee_id: document.getElementById('tpe-emp').value.trim() || null, region_name: document.getElementById('tpe-reg').value.trim(), perf_month: m + '-01', expires_on: e };
      const nb = document.getElementById('tpe-nopic');
      if (adj) row.photo = adj.render(); else if (nb && nb.checked) row.photo = null;
      const btn = document.getElementById('tpe-save'); btn.disabled = true;
      const r = await sb.from('top_performers').update(row).eq('id', id);
      if (r.error) { btn.disabled = false; toast(/duplicate|unique/i.test(r.error.message) ? 'This person is already a top performer for that month. Choose another month.' : 'Could not save: ' + r.error.message); return; }
      toast('Top performer updated'); closeModal();
      try { if (state.view === 'dashboard') navigateTo('dashboard'); } catch (_e) {}
    };
  };
  // Super Admin: tidy expired rows when the home page opens (the daily database job does the same)
  window.fhTopTidy = function () { if (isSuperAdmin()) sb.rpc('fh_top_cleanup').then(() => {}, () => {}); };
})();
