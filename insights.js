// FieldHub — summary cards and charts at the top of pages (v125). LOOK ONLY: it reads data the page has already loaded
// (or the same data the person is allowed to see) and never changes anything. Lists, filters, buttons and the details
// pop-ups of every page stay exactly as they were.
//   Dashboard (staff) : "Requests by day" coloured bars (Opened / Closed) + Regions cards (On target / Watch / Behind)
//   Field Visits → Add Visit : Visits per week (on-site / online) + Coverage by region; the 3 plan cards keep their pop-ups
//   Fuel Trends       : 5 number cards + Fuel by month (Rs / KM / Litres) + Regions this month ("Rising fast")
//   Requests          : 5 number cards + Requests by day + Regions
//   Tool Issuance     : 4 number cards + Tools issued by month + Tools (overdue share)
//   Settings → Health : 4 number cards + Page visits by week
// Each section has a small "Hide summary" link (remembered on this device). TO REMOVE IT: delete insights.js on GitHub.
(function () {
  'use strict';
  if (window.__fhIns) return; window.__fhIns = true;

  const css = document.createElement('style'); css.id = 'fhi-css';
  css.textContent = `
  .fhi{margin:0 0 14px} .fhi *{box-sizing:border-box}
  .fhi-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:12px;margin-bottom:12px}
  .fhi-k{background:#fff;border:1px solid #e8ebf4;border-radius:16px;padding:15px 17px 9px;box-shadow:0 1px 2px rgba(20,28,80,.05),0 8px 22px -12px rgba(20,28,80,.20);display:flex;flex-direction:column;gap:2px;min-width:0}
  .fhi-k.hero{background:linear-gradient(160deg,#26357F,#1E2A6E);color:#fff;border-color:transparent}
  .fhi-k small{font-size:11px;letter-spacing:1px;font-weight:700;color:#6a7397;text-transform:uppercase} .fhi-k.hero small{color:#c8d0ff}
  .fhi-k b{font-family:'Space Grotesk',Inter,sans-serif;font-size:26px;line-height:1.12;color:#151C3F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .fhi-k.hero b{color:#fff}
  .fhi-k .d{font-size:12.5px;color:#4a537a;line-height:1.35} .fhi-k.hero .d{color:#dfe4ff}
  .fhi .up{color:#1E8A5A;font-weight:700} .fe-strip .up{color:#1E8A5A} .fe-strip .dn{color:#c0392b} html.fh-dark .fe-strip .up{color:#5fe39b} html.fh-dark .fe-strip .dn{color:#ff9a9a} .fhi .dn{color:#c0392b;font-weight:700} .fhi-k.hero .up{color:#9ef0c0} .fhi-k.hero .dn{color:#ffb8b8}
  .fhi-k svg{width:100%;height:30px;margin-top:4px;display:block}
  .fhi-row{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:16px}
  .fhi-row.one{grid-template-columns:minmax(0,1fr)}
  @media(max-width:980px){.fhi-row{grid-template-columns:minmax(0,1fr)}}
  .fhi-card{background:#fff;border:1px solid #e8ebf4;border-radius:16px;padding:17px 19px;box-shadow:0 1px 2px rgba(20,28,80,.05),0 8px 22px -12px rgba(20,28,80,.20);min-width:0}
  .fhi-h{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap} .fhi-h h3{margin:0;font-size:17px;color:#151C3F} .fhi-h p{margin:2px 0 0;color:#6a7397;font-size:12.5px}
  .fhi-fbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px;padding:8px 10px;background:rgba(255,255,255,.65);border:1px solid #e8ebf4;border-radius:14px}
  .fhi-fbar .l{font-size:12px;font-weight:700;color:#6a7397;text-transform:uppercase;letter-spacing:.6px;margin-right:2px}
  .fhi-fbar .fhi-tog{margin-left:0} .fhi-fbar .fhi-tog button{padding:5px 10px;font-size:12.5px}
  .fhi-rng{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#6a7397} .fhi-rng input{height:32px;border:1px solid #dfe3ee;border-radius:9px;padding:0 8px;font:inherit;font-size:12.5px;background:#fff;color:#151C3F}
  .fhi-lnk{all:unset;cursor:pointer;font-size:12.5px;font-weight:600;color:#1E2A6E;padding:5px 10px;border-radius:99px;background:#EEF1FA;border:1px solid rgba(30,42,110,.16)} .fhi-lnk:hover{background:#E2E7F7}
  .fhi-fbar .fb-set{margin-left:auto}
  .fhi-rows{max-height:330px;overflow:auto;padding-right:4px}
  html.fh-dark .fhi-fbar{background:#141a42;border-color:#273066} html.fh-dark .fhi-rng input{background:#0f1538;border-color:#273066;color:#e8ecff} html.fh-dark .fhi-lnk{background:#222A5E;color:#E8ECFF;border-color:rgba(255,255,255,.16)}
  .fhi-tog{margin-left:auto;display:inline-flex;background:#f0f2f8;border-radius:10px;padding:3px} .fhi-tog button{all:unset;padding:6px 13px;border-radius:8px;font-size:13px;font-weight:600;color:#4a537a;cursor:pointer} .fhi-tog button.on{background:#151C3F;color:#fff}
  .fhi-leg{display:flex;flex-wrap:wrap;gap:5px 14px;margin:10px 0 2px;font-size:12.5px;color:#33395c} .fhi-leg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px}
  .fhi-svg{width:100%;height:auto;display:block} .fhi-svg .g{stroke:#eef0f6} .fhi-svg .a{fill:#8a93b0;font-size:11px} .fhi-svg .t{fill:#151C3F;font-size:12px;font-weight:700}
  .fhi-reg{border-top:1px solid #eef0f6;padding:10px 0} .fhi-reg:first-of-type{border-top:0}
  .fhi-reg .t{display:flex;justify-content:space-between;align-items:baseline;gap:8px} .fhi-reg .t span{font-weight:700;color:#151C3F;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap} .fhi-reg .t b{font-family:'Space Grotesk',Inter,sans-serif;font-size:20px;color:#151C3F;white-space:nowrap}
  .fhi-bar{height:7px;border-radius:99px;background:#e9ecf6;margin:7px 0;overflow:hidden} .fhi-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#4a5bc2,#7b6cf0)}
  .fhi-reg .s{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;color:#4a537a}
  .fhi-chip{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:99px;font-size:12px;font-weight:600;border:1px solid #e3e7f2;white-space:nowrap}
  .fhi-chip::before{display:inline-grid;place-items:center;width:15px;height:15px;border-radius:50%;color:#fff;font-size:10px}
  .fhi-chip.ok{color:#1e6b43} .fhi-chip.ok::before{content:'✓';background:#1E8A5A}
  .fhi-chip.w{color:#8a5200} .fhi-chip.w::before{content:'!';background:#E0A020}
  .fhi-chip.b{color:#a32d2d} .fhi-chip.b::before{content:'!';background:#D9534F}
  .fhi-empty{color:#6a7397;font-size:13px;padding:14px 0}
  .fhi-card{padding:14px 16px}.fhi-h h3{font-size:16px}
  .fhi-list{display:flex;flex-direction:column} .fhi-rows{overflow:auto;max-height:236px;margin-right:-6px;padding-right:6px}
  .fhi-list .fhi-reg{padding:6px 0}.fhi-list .fhi-reg .t span{font-size:13.5px}.fhi-list .fhi-reg .t b{font-size:16px}.fhi-list .fhi-bar{height:5px;margin:4px 0}.fhi-list .fhi-reg .s{font-size:12px}
  .fhi-list .fhi-chip{padding:1px 8px;font-size:11px}.fhi-list .fhi-chip::before{width:13px;height:13px;font-size:9px}
  .fhi-key{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;font-size:11.5px;color:#6a7397;margin:6px 0 4px;padding:6px 8px;border-radius:9px;background:#f6f7fc}
  .fhi-key .fhi-chip{padding:0 7px;font-size:10.5px;margin-left:4px}.fhi-key .fhi-chip::before{width:12px;height:12px;font-size:8.5px}
  html.fh-dark .fhi-key{background:#0f1538;color:#9aa6d6}
  .fhi-svg{max-height:200px}
  .fhi-fold{background:#fff;border:1px solid #e8ebf4;border-radius:14px;padding:9px 14px;box-shadow:0 1px 2px rgba(20,28,80,.05)}
  .fhi-fold summary{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;cursor:pointer;list-style:none;font-size:13px;color:#4a537a}
  .fhi-fold summary::-webkit-details-marker{display:none}.fhi-fold summary b{color:#151C3F}.fhi-fold summary em{margin-left:auto;font-style:normal;color:#4a5bc2;font-weight:600}
  .fhi-fold[open] summary em{font-size:0}.fhi-fold[open] summary em::after{content:'Hide charts ▴';font-size:13px}
  html.fh-dark .fhi-fold{background:#171e46;border-color:#273066}html.fh-dark .fhi-fold summary{color:#c3cae8}html.fh-dark .fhi-fold summary b{color:#eef1ff}
  .fhi-hide{all:unset;cursor:pointer;font-size:12px;color:#6a7397;margin-left:auto} .fhi-hide:hover{text-decoration:underline}
  .fhi-show{display:flex;justify-content:flex-end;margin:-6px 0 10px} .fhi-show button{all:unset;cursor:pointer;font-size:12.5px;color:#4a5bc2;font-weight:600}
  .fhi-top{display:flex;align-items:center;margin:0 0 8px}
  html.fh-dark .fhi-k,html.fh-dark .fhi-card{background:#171e46;border-color:#273066;box-shadow:0 10px 26px -12px rgba(0,0,0,.6)}
  html.fh-dark .fhi-k.hero{background:linear-gradient(160deg,#2c3a8f,#1b2560)}
  html.fh-dark .fhi-k b,html.fh-dark .fhi-h h3,html.fh-dark .fhi-reg .t span,html.fh-dark .fhi-reg .t b{color:#eef1ff}
  html.fh-dark .fhi-k small,html.fh-dark .fhi-h p,html.fh-dark .fhi-empty,html.fh-dark .fhi-hide{color:#9aa6d6} html.fh-dark .fhi-k .d,html.fh-dark .fhi-reg .s,html.fh-dark .fhi-leg{color:#c3cae8}
  html.fh-dark .fhi .up{color:#5fe39b} html.fh-dark .fhi .dn{color:#ff9a9a}
  html.fh-dark .fhi-tog{background:#0f1538} html.fh-dark .fhi-tog button{color:#c3cae8} html.fh-dark .fhi-tog button.on{background:#E0B23B;color:#151C3F}
  html.fh-dark .fhi-svg .g{stroke:#273066} html.fh-dark .fhi-svg .a{fill:#8a93bf} html.fh-dark .fhi-svg .t{fill:#eef1ff}
  html.fh-dark .fhi-reg{border-color:#273066} html.fh-dark .fhi-bar{background:#0f1538} html.fh-dark .fhi-bar i{background:linear-gradient(90deg,#c99a2e,#f5d27a)}
  html.fh-dark .fhi-chip{border-color:#2f3a7a} html.fh-dark .fhi-chip.ok{color:#7ee2a8} html.fh-dark .fhi-chip.w{color:#ffd27a} html.fh-dark .fhi-chip.b{color:#ff9a9a}
  @media(max-width:560px){.fhi-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.fhi-k{padding:12px 12px 6px}.fhi-k b{font-size:23px}.fhi-k .d{font-size:11.5px}}
  /* plan cards on Add Visit: first one navy */
  .fv-plan button:first-child{background:linear-gradient(160deg,#26357F,#1E2A6E)!important;border-color:transparent!important} .fv-plan button:first-child b,.fv-plan button:first-child span{color:#fff!important} .fv-plan button:first-child small{color:#c8d0ff!important}
  `;
  document.head.appendChild(css);

  // ---------------------------------------------------------------- small helpers
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const COL = ['#2E7BD8', '#E8743B', '#1EAE7E', '#E0A020', '#E27AA8', '#1E8A2A', '#6A4FD8', '#8a93bf', '#0FA3B1', '#B5651D', '#C2185B', '#5D6D7E'];
  const SP = [['#c8d0ff', 'rgba(200,208,255,.18)'], ['#1E8A5A', 'rgba(30,138,90,.13)'], ['#E8743B', 'rgba(232,116,59,.13)'], ['#3B6FD8', 'rgba(59,111,216,.15)'], ['#6A4FD8', 'rgba(106,79,216,.13)']];
  const pk = (d) => { const x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' }); };   // Pakistan date
  const today = () => pk(new Date());
  const lastDays = (n) => [...Array(n)].map((_, i) => pk(new Date(Date.now() - (n - 1 - i) * 864e5)));
  const monthKey = (off) => { const d = new Date(today() + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() + (off || 0)); return d.toISOString().slice(0, 7); };
  const mName = (m, long) => new Date(m + '-01T12:00:00').toLocaleDateString('en-GB', long ? { month: 'long', year: 'numeric' } : { month: 'short' });
  const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString();
  const money = (n) => n >= 1e6 ? 'Rs ' + fmt(n / 1e6) + 'M' : n >= 1e3 ? 'Rs ' + Math.round(n / 1e3).toLocaleString() + 'k' : 'Rs ' + Math.round(n).toLocaleString();
  const spark = (vals, i) => { if (!vals || vals.length < 2) return ''; const w = 200, h = 42, mx = Math.max(1, ...vals), st = w / (vals.length - 1);
    const d = vals.map((v, j) => (j ? 'L' : 'M') + (j * st).toFixed(1) + ' ' + (h - 4 - (v / mx) * (h - 10)).toFixed(1)).join(' ');
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d} L${w} ${h} L0 ${h}Z" fill="${SP[i % 5][1]}"/><path d="${d}" fill="none" stroke="${SP[i % 5][0]}" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg>`; };
  // change vs before: goodUp = is a rise good news?
  const delta = (a, b, goodUp, unit, what) => { const d = Math.round((a - b) * 10) / 10, cls = d === 0 ? '' : (d > 0) === goodUp ? 'up' : 'dn';
    return `<span class="${cls}">${d > 0 ? '▲ +' : d < 0 ? '▼ ' : '● '}${fmt(Math.abs(d) === d ? d : d)}${unit || ''}</span> vs ${what} (${fmt(b)}${unit || ''})`; };
  const kpis = (list) => '<div class="fhi-kpis">' + list.map((k, i) => `<div class="fhi-k ${i ? '' : 'hero'}" title="${esc(k.tip || '')}"><small>${esc(k.label)}</small><b>${esc(k.value)}</b><div class="d">${k.d || ''}</div>${spark(k.spark, i)}</div>`).join('') + '</div>';
  const legend = (names) => '<div class="fhi-leg">' + names.map((n, i) => `<span><i style="background:${COL[i % 12]}"></i>${esc(n)}</span>`).join('') + '</div>';
  // chart width in real pixels (so the chart stays short on wide screens)
  const chartW = () => { const m = document.getElementById('main-content'); const w = m ? m.clientWidth - 40 : 760; return Math.max(300, Math.round(window.innerWidth > 980 ? (w - 16) * 0.64 - 40 : w - 36)); };
  const bars = (labels, series, names) => {
    const W = chartW(), H = 190, L = 38, B = 22, bw = (W - L) / Math.max(1, labels.length);
    try { if (typeof fvTipInit === 'function') fvTipInit(); } catch (_e) {}
    const tot = labels.map((_, i) => series.reduce((a, s) => a + (s[i] || 0), 0));
    if (!tot.some(Boolean)) return '<div class="fhi-empty">Nothing in this period yet.</div>';
    const mx = Math.max(4, ...tot), top = Math.ceil(mx / 4) * 4, mi = tot.indexOf(Math.max(...tot));
    let s = `<svg class="fhi-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart">`;
    for (let g = 0; g <= 4; g++) { const y = H - B - (H - B - 16) * g / 4; s += `<line class="g" x1="${L}" x2="${W}" y1="${y}" y2="${y}"/><text class="a" x="${L - 8}" y="${y + 4}" text-anchor="end">${(top * g / 4) >= 1000 ? fmt(top * g / 4 / 1000) + 'k' : fmt(top * g / 4)}</text>`; }
    labels.forEach((lb, i) => { let y = H - B; const x = L + i * bw + bw * 0.18, w = bw * 0.64;
      series.forEach((ser, j) => { const v = ser[i] || 0; if (!v) return; const hh = v / top * (H - B - 16); s += `<rect x="${x.toFixed(1)}" y="${(y - hh).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1, hh - 1).toFixed(1)}" rx="2" fill="${COL[j % 12]}"/>`; y -= hh; });
      if (tot[i] && (labels.length <= 31 || i === mi)) s += `<text class="t" x="${(x + w / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" style="${i === mi ? '' : 'font-weight:600;opacity:.75;font-size:10.5px'}">${tot[i] >= 10000 ? fmt(tot[i] / 1000) + 'k' : tot[i].toLocaleString()}</text>`;
      if (labels.length <= 16 || i % 2 === 0) s += `<text class="a" x="${(x + w / 2).toFixed(1)}" y="${H - 5}" text-anchor="middle">${esc(lb)}</text>`;
      const tipT = esc(lb) + '&#10;' + series.map((ser, j) => (ser[i] ? (names && names[j] ? esc(names[j]) : 'Series ' + (j + 1)) + ': ' + ser[i].toLocaleString() : '')).filter(Boolean).join('&#10;') + (series.length > 1 ? '&#10;Total: ' + tot[i].toLocaleString() : '');
      s += `<rect class="fv-hit" x="${(L + i * bw).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H - B}" fill="transparent" data-fvtip="${tipT}"><title>${typeof fvTipInit === 'function' ? '' : tipT}</title></rect>`; });
    return s.replace('viewBox="0 0', `style="max-width:${W}px" viewBox="0 0`) + '</svg>';
  };
  const chartCard = (title, sub, toggles, draw) => {
    const id = 'fhic' + Math.random().toString(36).slice(2, 8);
    setTimeout(() => { const c = document.getElementById(id); if (!c) return; c.querySelectorAll('.fhi-tog button').forEach((b) => b.onclick = () => { c.querySelectorAll('.fhi-tog button').forEach((x) => x.classList.toggle('on', x === b)); c.querySelector('.fhi-body').innerHTML = draw(b.dataset.m); }); }, 0);
    return `<div class="fhi-card" id="${id}"><div class="fhi-h"><div><h3>${esc(title)}</h3><p>${esc(sub)}</p></div>${toggles ? '<div class="fhi-tog">' + toggles.map((t, i) => `<button type="button" data-m="${t[0]}" class="${i ? '' : 'on'}">${esc(t[1])}</button>`).join('') + '</div>' : ''}</div><div class="fhi-body">${draw(toggles ? toggles[0][0] : null)}</div></div>`;
  };
  const chip = (pct, okAt, wAt, labels) => { labels = labels || ['On target', 'Watch', 'Behind']; return pct >= okAt ? `<span class="fhi-chip ok">${labels[0]}</span>` : pct >= wAt ? `<span class="fhi-chip w">${labels[1]}</span>` : `<span class="fhi-chip b">${labels[2]}</span>`; };
  const listCard = (title, sub, rows, key) => `<div class="fhi-card fhi-list"><div class="fhi-h"><div><h3>${esc(title)}</h3><p>${esc(sub)}</p></div></div>` + (key ? `<div class="fhi-key">${key}</div>` : '') +
    (rows.length ? '<div class="fhi-rows">' + rows.map((x) => `<div class="fhi-reg"><div class="t"><span title="${esc(x.name)}">${esc(x.name)}</span><b>${esc(x.big)}</b></div><div class="fhi-bar"><i style="width:${Math.max(2, Math.min(100, x.pct))}%"></i></div><div class="s"><span>${x.line}</span>${x.chip}</div></div>`).join('') + '</div>' : '<div class="fhi-empty">Nothing to show yet.</div>') + '</div>';
  const regionName = (id) => { try { const r = ((typeof fhRegAll === 'function' ? fhRegAll() : state.regions) || []).find((x) => x.id === id); return r ? r.name : 'No region'; } catch (_e) { return 'Region'; } };
  const isOpenReq = (r) => !['closed', 'resolved', 'rejected', 'cancelled'].includes(r.status);
  const role = () => { try { return state.profile.role; } catch (_e) { return ''; } };
  const HKEY = 'fh_ins_hide';
  const hidden = (k) => { try { return (JSON.parse(localStorage.getItem(HKEY) || '[]')).includes(k); } catch (_e) { return false; } };
  const setHidden = (k, on) => { try { let a = JSON.parse(localStorage.getItem(HKEY) || '[]'); a = a.filter((x) => x !== k); if (on) a.push(k); localStorage.setItem(HKEY, JSON.stringify(a)); } catch (_e) {} };
  // v187: the Super Admin's settings (days shown, On target / Watch %) and this person's filters for this sign-in
  const S = { days: 14, ok: 80, watch: 60 };
  let sLoad = null;
  const loadS = () => sLoad || (sLoad = (async () => {
    try { const r = await sb.from('system_settings').select('insight_settings').eq('id', 1).maybeSingle(); const v = r.data && r.data.insight_settings; if (v && typeof v === 'object') { Object.assign(S, v); return; } } catch (_e) { /* column not there yet */ }
    try { const l = JSON.parse(localStorage.getItem('fh_ins_set') || 'null'); if (l) Object.assign(S, l); } catch (_e) { /* */ }
  })());
  const F = { days: 0, from: '', to: '', reg: '' };
  const periodDays = () => {
    if (F.from && F.to && F.from <= F.to) { const out = []; let d = new Date(F.from + 'T12:00:00'); const end = new Date(F.to + 'T12:00:00'); while (d <= end && out.length < 400) { out.push(pk(d)); d = new Date(d.getTime() + 864e5); } return out; }
    return lastDays(F.days || S.days || 14);
  };
  const periodText = (days) => (F.from && F.to ? `${new Date(days[0] + 'T12:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} – ${new Date(days[days.length - 1] + 'T12:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}` : `the last ${days.length} days`);
  const regionsInScope = (R) => {
    const all = ((typeof fhRegAll === 'function' ? fhRegAll() : state.regions) || []).filter((r) => r.active !== false);
    if (['super_admin', 'admin'].includes(role())) return all.map((r) => r.id);
    const ids = new Set([...(state.myRegionIds || []), ...R.map((r) => r.region_id).filter(Boolean)]);
    return [...ids];
  };
  // the filter line above the chart and the regions card
  const filterBar = (R) => {
    const regs = regionsInScope(R).map((id) => [id, regionName(id)]).sort((a, b) => a[1].localeCompare(b[1]));
    const d = F.days || S.days || 14;
    return `<div class="fhi-fbar"><span class="l">Period</span><div class="fhi-tog fb-d">${[7, 14, 30, 60, 90].map((n) => `<button type="button" data-n="${n}" class="${!F.from && d === n ? 'on' : ''}">${n} days</button>`).join('')}</div>
      <span class="fhi-rng"><input type="date" class="fb-from" value="${esc(F.from)}" max="${today()}" aria-label="From"><span>to</span><input type="date" class="fb-to" value="${esc(F.to)}" max="${today()}" aria-label="To"></span>
      <select class="fb-reg" aria-label="Region"><option value="">All regions</option>${regs.map(([id, n]) => `<option value="${id}" ${F.reg === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      ${F.days || F.from || F.reg ? '<button type="button" class="fhi-lnk fb-clr">✕ Reset</button>' : ''}
      ${role() === 'super_admin' ? '<button type="button" class="fhi-lnk fb-set" title="Days shown and On target / Watch percentages, for everyone">⚙ Targets & days</button>' : ''}</div>`;
  };
  const wireBar = (w) => {
    const again = () => { if (window.fhInsights) window.fhInsights.refresh(); };
    w.querySelectorAll('.fb-d button').forEach((b) => { b.onclick = () => { F.days = +b.dataset.n; F.from = F.to = ''; again(); }; });
    const fr = w.querySelector('.fb-from'), to = w.querySelector('.fb-to');
    const rng = () => { if (fr.value && to.value) { if (fr.value > to.value) { toast('“From” must be before “to”'); return; } F.from = fr.value; F.to = to.value; again(); } };
    if (fr) fr.onchange = rng; if (to) to.onchange = rng;
    const rg = w.querySelector('.fb-reg'); if (rg) rg.onchange = () => { F.reg = rg.value; again(); };
    const cl = w.querySelector('.fb-clr'); if (cl) cl.onclick = () => { F.days = 0; F.from = F.to = F.reg = ''; again(); };
    const st = w.querySelector('.fb-set'); if (st) st.onclick = editTargets;
  };
  function editTargets() {
    openModal(`<h2 style="margin-top:0">Summary targets & days</h2><p class="hint" style="margin-top:0">Used on the Dashboard and Requests summaries, for everyone.</p>
      <form id="fhi-tf"><div class="form-row"><label>Days shown by default</label><input type="number" id="fhi-td" min="3" max="180" value="${S.days}" required></div>
      <div class="form-row"><label>“On target” when this % or more are closed</label><input type="number" id="fhi-to" min="1" max="100" value="${S.ok}" required></div>
      <div class="form-row"><label>“Watch” from this % (below it = “Behind”)</label><input type="number" id="fhi-tw" min="0" max="100" value="${S.watch}" required></div>
      <button class="btn-primary" type="submit">Save</button></form>`);
    document.getElementById('fhi-tf').onsubmit = async (ev) => {
      ev.preventDefault();
      const v = { days: Math.max(3, Math.min(180, +document.getElementById('fhi-td').value || 14)), ok: Math.max(1, Math.min(100, +document.getElementById('fhi-to').value || 80)), watch: Math.max(0, Math.min(100, +document.getElementById('fhi-tw').value || 60)) };
      if (v.watch >= v.ok) { toast('“Watch” must be lower than “On target”'); return; }
      const { error } = await sb.from('system_settings').update({ insight_settings: v }).eq('id', 1);
      Object.assign(S, v); F.days = 0;
      if (error) { try { localStorage.setItem('fh_ins_set', JSON.stringify(v)); } catch (_e) { /* */ } toast(/insight_settings|column/i.test(error.message || '') ? 'Saved on this device only — run migration_86.sql to save it for everyone' : 'Could not save: ' + error.message); }
      else toast('Saved for everyone');
      closeModal(); if (window.fhInsights) window.fhInsights.refresh();
    };
  }

  // wraps a section with its "Hide summary" / "Show summary" link
  function block(key, html, noHide) {
    const w = document.createElement('div'); w.className = 'fhi'; w.dataset.fhi = key;
    if (noHide) { w.innerHTML = html; return w; }
    if (hidden(key)) { w.innerHTML = '<div class="fhi-show"><button type="button">Show summary ▾</button></div>'; w.querySelector('button').onclick = () => { setHidden(key, false); w.remove(); tick(true); }; return w; }
    w.innerHTML = `<div class="fhi-top"><button type="button" class="fhi-hide" title="Hide these cards on this page (this device only)">Hide summary ▴</button></div>` + html;
    w.querySelector('.fhi-hide').onclick = () => { setHidden(key, true); w.remove(); tick(true); };
    return w;
  }

  // ---------------------------------------------------------------- the sections
  const requestParts = (R, days) => {
    const inReg = (r) => !F.reg || r.region_id === F.reg;
    const Rf = R.filter(inReg);
    const cats = [...new Set(Rf.map((r) => r.category || 'Other'))].sort();
    // up to 35 days: one bar per day; longer: one bar per week
    const groups = days.length <= 35 ? days.map((d) => [d]) : days.reduce((a, d, i) => { if (i % 7 === 0) a.push([]); a[a.length - 1].push(d); return a; }, []);
    const lab = (g) => { const f = (d) => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }); return g.length > 1 ? f(g[0]) : f(g[0]); };
    const byDay = (m) => cats.map((c) => groups.map((g) => Rf.filter((r) => (r.category || 'Other') === c && (m === 'o' ? g.includes(pk(r.created_at)) : (r.closed_at || r.resolved_at) && g.includes(pk(r.closed_at || r.resolved_at)))).length));
    const per = groups.length === days.length ? 'each bar is a day' : 'each bar is a week';
    const chart = chartCard('Requests by ' + (groups.length === days.length ? 'day' : 'week'), `${periodText(days)[0].toUpperCase() + periodText(days).slice(1)}, ${per}, each colour is a request type${F.reg ? ' · ' + regionName(F.reg) : ''}`, [['o', 'Opened'], ['c', 'Closed']], (m) => legend(cats) + bars(groups.map(lab), byDay(m), cats));
    const g = {}; regionsInScope(R).forEach((id) => { g[id] = { n: 0, c: 0 }; });
    R.filter((r) => days.includes(pk(r.created_at))).forEach((r) => { const k = r.region_id || '-'; (g[k] = g[k] || { n: 0, c: 0 }).n++; if (!isOpenReq(r)) g[k].c++; });
    const rows = Object.entries(g).filter(([id]) => !F.reg || id === F.reg).map(([id, x]) => { const p = x.n ? Math.round(x.c / x.n * 100) : 0;
      return { name: id === '-' ? 'No region' : regionName(id), big: x.n, pct: x.n ? p : 0, line: x.n ? `${p}% closed · ${x.n - x.c} still open` : 'No requests in this period', chip: x.n ? chip(p, S.ok, S.watch) : '<span class="fhi-chip">—</span>' }; })
      .sort((a, b) => b.big - a.big || a.name.localeCompare(b.name));
    return { chart, regions: listCard('Regions', `Requests made in ${periodText(days)}, and how many are closed`, rows, `<span class="fhi-chip ok">On target</span> ${S.ok}%+ closed <span class="fhi-chip w">Watch</span> ${S.watch}–${S.ok - 1}% <span class="fhi-chip b">Behind</span> under ${S.watch}%`) };
  };

  async function dashboard(main) {
    if (role() === 'rider') return null;
    const row = main.querySelector('.fh-row'); if (!row) return null;
    await loadS();
    const days = periodDays(), since = days[0], until = days[days.length - 1];
    const sinceIso = new Date(since + 'T00:00:00+05:00').toISOString();
    const { data, error } = await sb.from('requests').select('region_id, category, status, created_at, closed_at, resolved_at, assigned_poc_id, rider_id').is('deleted_at', null)
      .or(`created_at.gte.${sinceIso},closed_at.gte.${sinceIso},resolved_at.gte.${sinceIso}`).lte('created_at', new Date(until + 'T23:59:59+05:00').toISOString()).limit(10000);
    if (error) return null;
    const R = (data || []).filter((r) => role() !== 'inventory_coordinator' || r.assigned_poc_id === state.user.id || r.rider_id === state.user.id || !r.assigned_poc_id);
    const p = requestParts(R, days);
    const w = block('dashboard', filterBar(R) + `<div class="fhi-row">${p.chart}${p.regions}</div>`);
    wireBar(w);
    w._place = () => { row.parentNode.insertBefore(w, row); const old = row.firstElementChild; if (old && row.children.length > 1 && /Requests this week/i.test(old.textContent || '')) { old.style.display = 'none'; row.style.gridTemplateColumns = '1fr'; } };
    return w;
  }

  async function requests(main) {
    if (role() === 'rider') return null;
    const R = (typeof currentRequestsList !== 'undefined' && currentRequestsList) || [];
    if (!R.length || !main.querySelector('.rq-bar')) return null;
    const d14 = lastDays(14), wk = d14.slice(7), pw = d14.slice(0, 7);
    const op = (ds) => R.filter((r) => ds.includes(pk(r.created_at))).length;
    const clAt = (r) => r.closed_at || r.resolved_at;
    const cl = (ds) => R.filter((r) => clAt(r) && ds.includes(pk(clAt(r)))).length;
    const ttc = (ds) => { const a = R.filter((r) => clAt(r) && ds.includes(pk(clAt(r)))).map((r) => (new Date(clAt(r)) - new Date(r.created_at)) / 864e5).filter((x) => x >= 0); return a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : 0; };
    const dow = {}; R.forEach((r) => { const k = new Date(r.created_at).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'Asia/Karachi' }); dow[k] = (dow[k] || 0) + 1; });
    const busy = Object.entries(dow).sort((a, b) => b[1] - a[1])[0];
    await loadS();
    const p = requestParts(R, periodDays());
    const w = block('requests', kpis([
      { label: 'Open requests', value: R.filter(isOpenReq).length, d: delta(op(wk), op(pw), false, '', 'last week') + ' new', spark: d14.map((d) => op([d])), tip: 'Open + in progress now. Below: new requests this week compared with last week.' },
      { label: 'In progress', value: R.filter((r) => r.status === 'in_progress').length, d: (() => { const k = R.filter((r) => r.store_pending && isOpenReq(r)).length; return k ? `Being worked on now · <b>${k}</b> pending from store` : 'Being worked on now'; })() },
      { label: 'Closed this week', value: cl(wk), d: delta(cl(wk), cl(pw), true, '', 'last week'), spark: d14.map((d) => cl([d])) },
      { label: 'Average time to close', value: ttc(wk) + ' days', d: delta(ttc(wk), ttc(pw), false, ' d', 'last week'), tip: 'From the request being made to it being closed or resolved, for requests closed this week.' },
      { label: 'Busiest day', value: busy ? busy[0] : '—', d: busy ? busy[1] + ' requests in total on this weekday' : '' }
    ]) + filterBar(R) + `<div class="fhi-row">${p.chart}${p.regions}</div>`);
    wireBar(w);
    w._place = () => main.insertBefore(w, main.querySelector('.rq-bar'));
    return w;
  }

  async function tools(main) {
    if (role() === 'rider') return null;
    const T = window.__fhToolList || [];
    if (!T.length) return null;
    const t = today(), soonEnd = pk(new Date(Date.now() + 14 * 864e5)), mk = monthKey(0), pmk = monthKey(-1);
    const iss = (m) => T.filter((r) => String(r.issued_date || '').slice(0, 7) === m).length;
    const over = T.filter((r) => r.next_due_date && r.next_due_date < t).length;
    const soon = T.filter((r) => r.next_due_date && r.next_due_date >= t && r.next_due_date <= soonEnd).length;
    const tn = (r) => (r.tool_types && r.tool_types.name) || 'Other';
    const types = [...new Set(T.map(tn))].sort();
    const months = [-5, -4, -3, -2, -1, 0].map(monthKey);
    const d30 = lastDays(30);
    const rows = types.map((x) => { const all = T.filter((r) => tn(r) === x), o = all.filter((r) => r.next_due_date && r.next_due_date < t).length, p = all.length ? Math.round((all.length - o) / all.length * 100) : 100;
      return { name: x, big: all.length, pct: p, line: `${o} overdue for reissue`, chip: chip(p, 90, 75) }; }).sort((a, b) => b.big - a.big).slice(0, 6);
    const w = block('tools', kpis([
      { label: 'Issued this month', value: iss(mk), d: delta(iss(mk), iss(pmk), true, '', 'last month'), spark: d30.map((d) => T.filter((r) => r.issued_date === d).length) },
      { label: 'Overdue for reissue', value: over, d: 'Past the next due date' },
      { label: 'Due in the next 14 days', value: soon, d: 'Plan these next' },
      { label: 'Tools issued (shown)', value: T.length.toLocaleString(), d: 'Active people only, as in the list below' }
    ]) + `<div class="fhi-row">${chartCard('Tools issued by month', 'Last 6 months, each colour is a tool', null, () => legend(types) + bars(months.map((m) => mName(m)), types.map((x) => months.map((m) => T.filter((r) => String(r.issued_date || '').slice(0, 7) === m && tn(r) === x).length)), types))}
      ${listCard('Tools', 'Most issued, and how many are not overdue for reissue', rows, '<span class="fhi-chip ok">On target</span> 90%+ on time <span class="fhi-chip w">Watch</span> 75–89% <span class="fhi-chip b">Behind</span> under 75%')}</div>`);
    w._place = () => main.insertBefore(w, main.firstChild);
    return w;
  }

  async function fuel(main) {
    const F = (typeof FT !== 'undefined' && FT && FT.rows) || null;
    if (!F || !F.length) return null;
    const mo = (r) => r.m || String(r.month || '').slice(0, 7);
    // v128: slim line + "Executive dashboard" button (fuel-exec.js); the big cards moved into that dashboard
    if (window.fhFuelExec) {
      window.fhFuelExec.css();
      const ms = [...new Set(F.map(mo))].filter(Boolean).sort(), m1 = ms[ms.length - 1], m0 = ms[ms.length - 2];
      const S2 = (m, k) => F.reduce((a2, r) => a2 + (mo(r) === m ? (+r[k] || 0) : 0), 0);
      const amt = S2(m1, 'amount'), km = S2(m1, 'km'), lt = S2(m1, 'approved_liters'), pa = m0 ? S2(m0, 'amount') : 0, ch = pa ? Math.round((amt - pa) / pa * 1000) / 10 : null;
      const mil = (n) => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + ' million' : n >= 1e3 ? Math.round(n / 1e3) + ' thousand' : Math.round(n);
      const w = document.createElement('div'); w.className = 'fhi'; w.dataset.fhi = 'fuel';
      w.innerHTML = `<div class="fe-strip"><span>⛽ <b>${mName(m1, true)}</b></span><span title="Rs ${Math.round(amt).toLocaleString()}">Fuel cost <b>Rs ${mil(amt)}</b>${ch == null ? '' : ` <span class="${ch > 0 ? 'dn' : 'up'}" style="font-weight:700">${ch > 0 ? '▲ +' : '▼ '}${ch}%</span> vs ${mName(m0)}`}</span><span>KM <b>${Math.round(km).toLocaleString()}</b></span><span>Litres <b>${Math.round(lt).toLocaleString()}</b></span><span>Rs per KM <b>${km ? Math.round(amt / km * 10) / 10 : '—'}</b></span>
        <button type="button" class="fe-btn">📊 Executive dashboard</button></div>`;
      w.querySelector('.fe-btn').onclick = () => window.fhFuelExec.open();
      w._place = () => main.insertBefore(w, main.firstChild);
      return w;
    }
    const months = [...new Set(F.map(mo))].filter(Boolean).sort().slice(-12);
    if (!months.length) return null;
    const m1 = months[months.length - 1], m0 = months[months.length - 2];
    const sum = (m, k, f) => F.reduce((a, r) => a + (mo(r) === m && (!f || f(r)) ? (+r[k] || 0) : 0), 0);
    const rpk = (m) => { const km = sum(m, 'km'); return km ? Math.round(sum(m, 'amount') / km * 10) / 10 : 0; };
    const cats = [...new Set(F.map((r) => r.category || 'Other'))].sort();
    const regs = [...new Set(F.filter((r) => mo(r) === m1).map((r) => r.region_name || 'No region'))];
    const big = regs.map((g) => [g, sum(m1, 'amount', (r) => (r.region_name || 'No region') === g)]).sort((a, b) => b[1] - a[1]);
    const rows = big.slice(0, 6).map(([g, amt]) => { const prev = m0 ? sum(m0, 'amount', (r) => (r.region_name || 'No region') === g) : 0, ch = prev ? Math.round((amt - prev) / prev * 100) : 0;
      return { name: g, big: money(amt), pct: Math.round(amt / Math.max(1, big[0][1]) * 100), line: m0 ? `${ch > 0 ? '▲ +' : ch < 0 ? '▼ ' : '● '}${ch}% vs ${mName(m0)}` : '', chip: !m0 || ch <= 5 ? '<span class="fhi-chip ok">Normal</span>' : ch <= 15 ? '<span class="fhi-chip w">Watch</span>' : '<span class="fhi-chip b">Rising fast</span>' }; });
    const what = m0 ? mName(m0) : 'before';
    const w = block('fuel', kpis([
      { label: 'Fuel cost · ' + mName(m1, true), value: money(sum(m1, 'amount')), d: m0 ? delta(Math.round(sum(m1, 'amount')), Math.round(sum(m0, 'amount')), false, '', what) : '', spark: months.map((m) => sum(m, 'amount')) },
      { label: 'KM covered', value: Math.round(sum(m1, 'km')).toLocaleString(), d: m0 ? delta(Math.round(sum(m1, 'km')), Math.round(sum(m0, 'km')), true, '', what) : '', spark: months.map((m) => sum(m, 'km')) },
      { label: 'Litres approved', value: Math.round(sum(m1, 'approved_liters')).toLocaleString(), d: m0 ? delta(Math.round(sum(m1, 'approved_liters')), Math.round(sum(m0, 'approved_liters')), false, '', what) : '', spark: months.map((m) => sum(m, 'approved_liters')) },
      { label: 'Rs per KM', value: 'Rs ' + rpk(m1), d: m0 ? delta(rpk(m1), rpk(m0), false, '', what) : '', spark: months.map(rpk) },
      { label: 'Biggest region', value: big[0] ? big[0][0] : '—', d: big[0] ? money(big[0][1]) + ' in ' + mName(m1) : '' }
    ]) + `<div class="fhi-row">${chartCard('Fuel by month', 'Last 12 months, each colour is a category', [['amount', 'Rs'], ['km', 'KM'], ['approved_liters', 'Litres']], (k) => legend(cats) + bars(months.map((m) => mName(m)), cats.map((c) => months.map((m) => Math.round(sum(m, k, (r) => (r.category || 'Other') === c)))), cats))}
      ${listCard('Regions · ' + mName(m1, true), 'Fuel cost, biggest first, and the change from the month before', rows, '<span class="fhi-chip ok">Normal</span> up to +5% <span class="fhi-chip w">Watch</span> +6 to +15% <span class="fhi-chip b">Rising fast</span> over +15%')}</div>`);
    w._place = () => main.insertBefore(w, main.firstChild);
    return w;
  }

  async function fieldVisits(main) {
    const P = window.__fvPlan, V = window.__fvRows || [], plan = main.querySelector('#fv-a-plan');
    if (!P || !plan || P.lastErr) return null;
    const ids = new Set(P.allowed.map((r) => r.id));
    const vis = V.filter((v) => ids.has(v.rider_id));
    const weeks = [...Array(8)].map((_, i) => { const e = new Date(today() + 'T12:00:00'); e.setDate(e.getDate() - (7 - i) * 7); const s = new Date(e); s.setDate(s.getDate() - 6); return [pk(s), pk(e)]; });
    const on = weeks.map((w) => vis.filter((v) => v.visit_date >= w[0] && v.visit_date <= w[1] && v.visit_type !== 'Online').length);
    const onl = weeks.map((w) => vis.filter((v) => v.visit_date >= w[0] && v.visit_date <= w[1] && v.visit_type === 'Online').length);
    const g = {}; P.allowed.forEach((r) => { const k = r.region_name || 'No team'; (g[k] = g[k] || { n: 0, d: 0 }).n++; if (P.monthMap.has(r.id)) g[k].d++; });
    const rows = Object.entries(g).map(([name, x]) => { const p = Math.round(x.d / x.n * 100); return { name, big: x.n, pct: p, line: `${p}% inspected · ${x.n - x.d} still to visit`, chip: chip(p, 60, 35) }; }).sort((a, b) => a.pct - b.pct).slice(0, 8);
    const mk = monthKey(0), sc = vis.filter((v) => String(v.visit_date).slice(0, 7) === mk && v.score != null);
    const avg = sc.length ? Math.round(sc.reduce((a, v) => a + +v.score, 0) / sc.length) : null;
    const done = P.allowed.filter((r) => P.monthMap.has(r.id)).length;
    const pc = P.allowed.length ? Math.round(done / P.allowed.length * 100) : 0;
    const w = block('fv', `<details class="fhi-fold"><summary><b>Team overview</b><span>Coverage this month <b>${pc}%</b> (${done} of ${P.allowed.length})</span><span>Average score <b>${avg == null ? '—' : avg + '%'}</b></span><span>Visits this week <b>${on[7] + onl[7]}</b></span><em>Show charts ▾</em></summary>
      <div class="fhi-row" style="margin-top:12px">${chartCard('Visits per week', 'Last 8 weeks, on-site and online, riders in my teams', null, () => '<div class="fhi-leg"><span><i style="background:' + COL[0] + '"></i>On-site</span><span><i style="background:' + COL[1] + '"></i>Online</span></div>' + bars(weeks.map((x) => x[1].slice(8) + '/' + x[1].slice(5, 7)), [on, onl], ['On-site', 'Online']))}
      ${listCard('Coverage by team', 'Riders inspected this month, lowest first', rows, '<span class="fhi-chip ok">On target</span> 60%+ <span class="fhi-chip w">Watch</span> 35–59% <span class="fhi-chip b">Behind</span> under 35%')}</div></details>`, true);
    w._place = () => plan.after(w);
    return w;
  }

  async function health(main) {
    const h4 = [...main.querySelectorAll('h4')].find((x) => /Page visits/i.test(x.textContent || '')); if (!h4) return null;
    const since = pk(new Date(Date.now() - 28 * 864e5));
    const [{ data: u }, er, dl] = await Promise.all([
      sb.from('usage_daily').select('day, view, hits').gte('day', since).limit(6000),
      sb.from('error_logs').select('id, created_at').gte('created_at', new Date(Date.now() - 28 * 864e5).toISOString()).limit(2000),
      sb.from('account_deletion_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending')
    ]);
    const U = u || [], E = (er && er.data) || [];
    const weeks = [...Array(4)].map((_, i) => { const e = new Date(Date.now() - (3 - i) * 7 * 864e5); const s = new Date(e - 6 * 864e5); return [pk(s), pk(e)]; });
    const byV = {}; U.forEach((x) => { byV[x.view] = (byV[x.view] || 0) + x.hits; });
    const top = Object.entries(byV).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x[0]);
    const label = (v) => (typeof NAV_LABEL !== 'undefined' && NAV_LABEL[v]) || String(v || '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
    const wk = (w, v) => U.filter((x) => x.day >= w[0] && x.day <= w[1] && (!v || x.view === v)).reduce((a, x) => a + x.hits, 0);
    const tot = weeks.map((w) => wk(w)), all = tot.reduce((a, b) => a + b, 0);
    const e14 = E.filter((x) => new Date(x.created_at) > Date.now() - 14 * 864e5).length, e14b = E.length - e14;
    const w = block('health', kpis([
      { label: 'Page views · 4 weeks', value: all.toLocaleString(), d: delta(tot[3], tot[2], true, '', 'the week before') + ' this week', spark: tot },
      { label: 'Most used page', value: top[0] ? label(top[0]) : '—', d: top[0] && all ? Math.round(byV[top[0]] / Object.values(byV).reduce((a, b) => a + b, 0) * 100) + '% of all views' : '' },
      { label: 'Errors · 14 days', value: e14, d: delta(e14, e14b, false, '', 'the 14 days before') },
      { label: 'Deletion requests', value: (dl && dl.count) || 0, d: (dl && dl.count) ? 'Waiting for your decision (below)' : 'Nothing waiting' }
    ]) + `<div class="fhi-row one">${chartCard('Page visits by week', 'Last 4 weeks, each colour is a page', null, () => legend(top.map(label)) + bars(weeks.map((x) => new Date(x[1] + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })), top.map((v) => weeks.map((x) => wk(x, v))), top.map(label)))}</div>`);
    w._place = () => h4.parentNode.insertBefore(w, h4);
    return w;
  }

  // ---------------------------------------------------------------- when to draw
  const PAGES = { dashboard, requests, tools, ft_trend: fuel, fv_add: fieldVisits, settings: health };
  let busy = false;
  async function tick(force) {
    if (busy) return;
    let v; try { if (typeof state === 'undefined' || !state.user || !document.body.classList.contains('fh-app')) return; v = state.view; } catch (_e) { return; }
    const fn = PAGES[v]; if (!fn) return;
    const main = document.getElementById('main-content'); if (!main || !main.firstElementChild) return;
    if (main.querySelector('.fhi')) return;
    if (v === 'settings' && !/Health, Backup/i.test(main.textContent || '')) return;
    busy = true;
    try {
      const w = await fn(main);
      if (w && state.view === v && !main.querySelector('.fhi') && main.contains(main.firstElementChild)) w._place();
    } catch (e) { try { console.warn('[insights]', e); } catch (_e) {} }
    busy = false;
  }
  setInterval(() => tick(false), 700);
  window.fhInsights = { refresh: () => { document.querySelectorAll('.fhi').forEach((x) => x.remove()); tick(true); } };
})();
