// FieldHub — Fuel Trends → Executive dashboard (v128). READ ONLY: uses the fuel rows the Fuel Trends page has already
// loaded (FT.rows, with the same access rules) and never changes anything.
// Opens full-screen from the "Executive dashboard" button at the top of Fuel Trends (insights.js draws the button).
// Filters: months (pick any, several or all), region, category, Regional Lead / HOD — each can take several values.
// Shows: 6 number cards compared with the months just before, Fuel by month (Rs / KM / Litres / Rs per KM, coloured by
// category or region), and one table of ALL regions (or categories / leads / cities) with the change and a status.
// TO REMOVE: delete fuel-exec.js on GitHub — the button then disappears.
(function () {
  'use strict';
  if (window.fhFuelExec) return;
  const S = { months: null, region: null, cat: null, lead: null, metric: 'amount', colorBy: 'category', group: 'region', sort: 'amount', dir: -1 };
  const css = `
  #fe-ov{position:fixed;inset:0;z-index:9000;background:#f3f5fb;overflow:auto;-webkit-overflow-scrolling:touch;font-family:Inter,system-ui,sans-serif;color:#1c2b6e}
  #fe-ov *{box-sizing:border-box}
  .fe-top{position:sticky;top:0;z-index:5;background:linear-gradient(90deg,#1E2A6E,#26357F);color:#fff;display:flex;align-items:center;gap:12px;padding:12px 18px;box-shadow:0 4px 14px rgba(20,28,80,.25)}
  .fe-top h2{margin:0;font-size:17px;font-weight:700;color:#fff} .fe-top small{color:#c8d0ff;font-size:12px}
  .fe-top button{all:unset;cursor:pointer;margin-left:auto;background:rgba(255,255,255,.16);border-radius:9px;padding:7px 14px;font-weight:700;font-size:13px} .fe-top button:hover{background:rgba(255,255,255,.28)}
  .fe-body{padding:14px 18px 40px;max-width:1500px;margin:0 auto}
  .fe-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:10px 12px;margin-bottom:12px;position:sticky;top:52px;z-index:4;box-shadow:0 6px 16px -10px rgba(20,28,80,.3)}
  .fe-bar .lbl{font-size:12px;font-weight:700;color:#6a7397;margin-right:2px}
  .fe-quick{display:inline-flex;background:#f0f2f8;border-radius:9px;padding:2px} .fe-quick button{all:unset;cursor:pointer;padding:5px 10px;border-radius:7px;font-size:12px;font-weight:600;color:#4a537a;white-space:nowrap} .fe-quick button.on{background:#151C3F;color:#fff}
  .fe-ms{position:relative} .fe-ms>button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 11px;border:1px solid #dfe3ee;border-radius:9px;background:#fff;font-size:12.5px;font-weight:600;color:#1c2b6e;white-space:nowrap;max-width:240px;overflow:hidden;text-overflow:ellipsis}
  .fe-ms>button.on{border-color:#4a5bc2;background:#eef1ff}
  .fe-pop{position:absolute;top:36px;left:0;z-index:10;background:#fff;border:1px solid #dfe3ee;border-radius:12px;box-shadow:0 18px 40px -12px rgba(20,28,80,.35);width:270px;padding:8px;display:none}
  .fe-ms.open .fe-pop{display:block}
  .fe-pop input[type=search]{width:100%;height:30px;border:1px solid #dfe3ee;border-radius:8px;padding:0 8px;font:inherit;font-size:12.5px;margin-bottom:6px}
  .fe-pop .acts{display:flex;gap:6px;margin-bottom:6px} .fe-pop .acts button{all:unset;cursor:pointer;font-size:12px;font-weight:700;color:#4a5bc2;padding:3px 6px;border-radius:6px} .fe-pop .acts button:hover{background:#eef1ff}
  .fe-pop .list{max-height:260px;overflow:auto} .fe-pop label{display:flex;gap:8px;align-items:center;padding:5px 6px;border-radius:7px;font-size:13px;cursor:pointer} .fe-pop label:hover{background:#f4f6fc}
  .fe-reset{all:unset;cursor:pointer;font-size:12.5px;font-weight:700;color:#c0392b;margin-left:auto}
  .fe-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:12px}
  .fe-k{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:12px 14px;min-width:0;box-shadow:0 8px 20px -14px rgba(20,28,80,.25)}
  .fe-k.hero{background:linear-gradient(160deg,#26357F,#1E2A6E);color:#fff;border-color:transparent}
  .fe-k small{display:block;font-size:10.5px;letter-spacing:.8px;font-weight:700;color:#6a7397;text-transform:uppercase} .fe-k.hero small{color:#c8d0ff}
  .fe-k b{display:block;font-family:'Space Grotesk',Inter,sans-serif;font-size:25px;line-height:1.15;color:#151C3F;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .fe-k.hero b{color:#fff}
  .fe-k .full{font-size:11.5px;color:#6a7397} .fe-k.hero .full{color:#c8d0ff}
  .fe-k .d{font-size:12px;color:#4a537a;margin-top:3px;line-height:1.35} .fe-k.hero .d{color:#dfe4ff}
  .fe-k svg{width:100%;height:28px;display:block;margin-top:5px}
  #fe-ov .up{color:#1E8A5A;font-weight:700} #fe-ov .dn{color:#c0392b;font-weight:700} .fe-k.hero .up{color:#9ef0c0} .fe-k.hero .dn{color:#ffb8b8}
  .fe-card{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:14px 16px;margin-bottom:12px;min-width:0;box-shadow:0 8px 20px -14px rgba(20,28,80,.25)}
  .fe-ch{display:flex;align-items:flex-start;gap:8px 12px;flex-wrap:wrap;margin-bottom:6px} .fe-ch>div:first-child{flex:1 1 260px;min-width:0}
  .fe-card h3{margin:0;font-size:16px;color:#151C3F} .fe-card .s{font-size:12px;color:#6a7397;margin-top:2px;line-height:1.4}
  .fe-ctl{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .fe-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:#33395c;margin:6px 0 2px} .fe-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
  .fe-svg{width:100%;display:block} .fe-svg .g{stroke:#eef0f6} .fe-svg .a{fill:#7a819c;font-size:11px} .fe-svg .t{fill:#151C3F;font-size:11px;font-weight:700;paint-order:stroke;stroke:#fff;stroke-width:3px}
  .fe-svg .sel{fill:rgba(74,91,194,.08)}
  .fe-help{font-size:11.5px;color:#6a7397;margin-top:6px;line-height:1.45}
  .fe-tw{overflow:auto;max-height:520px;border-radius:10px}
  .fe-t{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}
  .fe-t th{position:sticky;top:0;z-index:1;background:#eef1fb;color:#1c2b6e;font-size:11px;text-transform:uppercase;letter-spacing:.04em;padding:9px 10px;text-align:right;white-space:nowrap;cursor:pointer;user-select:none}
  .fe-t th:first-child,.fe-t td:first-child{text-align:left} .fe-t th.on{color:#4a5bc2} .fe-t th.on::after{content:attr(data-dir);margin-left:4px}
  .fe-t td{padding:7px 10px;border-bottom:1px solid #eef0f6;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
  .fe-t td:first-child{font-weight:600;max-width:260px;overflow:hidden;text-overflow:ellipsis}
  .fe-t tbody tr:hover td{background:#f8f9fd} .fe-t tfoot td{position:sticky;bottom:0;background:#eef1fb;font-weight:700}
  .fe-share{display:inline-flex;align-items:center;gap:6px} .fe-share i{display:inline-block;width:70px;height:6px;border-radius:9px;background:#eceff7;overflow:hidden} .fe-share em{display:block;height:100%;background:#4a5bc2;border-radius:9px}
  .fe-chip{display:inline-block;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:600}
  .fe-chip.ok{background:#e0f3e6;color:#1f6b3a} .fe-chip.w{background:#fdf0d5;color:#9a6a0a} .fe-chip.b{background:#fde7e1;color:#b0391b} .fe-chip.n{background:#eef0f6;color:#6a7397}
  .fe-dl{all:unset;cursor:pointer;font-size:12.5px;font-weight:700;color:#4a5bc2;padding:5px 10px;border:1px solid #dfe3ee;border-radius:8px;background:#fff}
  .fe-empty{padding:30px 0;text-align:center;color:#6a7397}
  .fe-btn{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:8px;background:linear-gradient(160deg,#26357F,#1E2A6E);color:#fff;font-weight:700;font-size:13.5px;padding:9px 16px;border-radius:11px;box-shadow:0 8px 18px -8px rgba(30,42,110,.6);white-space:nowrap} .fe-btn:hover{filter:brightness(1.12)}
  .fe-strip{display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap;background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:10px 14px;margin:0 0 12px;box-shadow:0 1px 2px rgba(20,28,80,.05)}
  .fe-strip span{font-size:13px;color:#4a537a} .fe-strip b{color:#151C3F;font-size:15px} .fe-strip .fe-btn{margin-left:auto}
  html.fh-dark #fe-ov{background:#0d1233;color:#e8ecff}
  html.fh-dark .fe-bar,html.fh-dark .fe-k,html.fh-dark .fe-card,html.fh-dark .fe-pop,html.fh-dark .fe-strip{background:#171e46;border-color:#273066}
  html.fh-dark .fe-k.hero{background:linear-gradient(160deg,#2c3a8f,#1b2560)}
  html.fh-dark .fe-k b,html.fh-dark .fe-card h3,html.fh-dark .fe-strip b{color:#eef1ff} html.fh-dark .fe-k small,html.fh-dark .fe-card .s,html.fh-dark .fe-help,html.fh-dark .fe-k .full,html.fh-dark .fe-bar .lbl{color:#9aa6d6}
  html.fh-dark .fe-k .d,html.fh-dark .fe-leg,html.fh-dark .fe-strip span{color:#c3cae8}
  html.fh-dark .fe-ms>button,html.fh-dark .fe-dl,html.fh-dark .fe-pop input[type=search]{background:#0f1538;border-color:#273066;color:#e8ecff} html.fh-dark .fe-ms>button.on{background:#1d2558;border-color:#8fa4ff}
  html.fh-dark .fe-pop label:hover{background:#1d2558} html.fh-dark .fe-quick{background:#0f1538} html.fh-dark .fe-quick button{color:#c3cae8} html.fh-dark .fe-quick button.on{background:#E0B23B;color:#151C3F}
  html.fh-dark .fe-svg .g{stroke:#273066} html.fh-dark .fe-svg .t{fill:#eef1ff;stroke:#171e46}
  html.fh-dark .fe-t th,html.fh-dark .fe-t tfoot td{background:#1d2558;color:#dfe5ff} html.fh-dark .fe-t td{border-color:#273066;color:#dfe5ff} html.fh-dark .fe-t tbody tr:hover td{background:#1d2558}
  html.fh-dark #fe-ov .up{color:#5fe39b} html.fh-dark #fe-ov .dn{color:#ff9a9a}
  @media(max-width:600px){.fe-body{padding:10px}.fe-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.fe-k b{font-size:20px}.fe-bar{position:static}.fe-top h2{font-size:15px}}
  `;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const PAL = ['#2E7BD8', '#E8743B', '#1EAE7E', '#E0A020', '#E27AA8', '#1E8A2A', '#6A4FD8', '#0FA3B1', '#B5651D', '#C2185B', '#5D6D7E', '#8a93bf'];
  const mo = (r) => r.m || String(r.month || '').slice(0, 7);
  const mName = (m, long) => new Date(m + '-01T12:00:00').toLocaleDateString('en-GB', long ? { month: 'long', year: 'numeric' } : { month: 'short', year: '2-digit' });
  // easy numbers: "Rs 13.5 million", "Rs 581 thousand" in words on cards; short form "Rs 13.5M" on charts with a key
  const short = (n) => { const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'M' : a >= 1e3 ? (n / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(Math.round(n * 10) / 10); };
  const words = (n) => { const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + ' million' : a >= 1e3 ? (n / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + ' thousand' : String(Math.round(n)); };
  const full = (n) => Math.round(n).toLocaleString('en-US');
  const M = {
    amount: { l: 'Fuel cost', s: (n) => 'Rs ' + short(n), f: (n) => 'Rs ' + full(n), up: false },
    km: { l: 'KM covered', s: (n) => short(n) + ' km', f: (n) => full(n) + ' km', up: true },
    approved_liters: { l: 'Litres approved', s: (n) => short(n) + ' L', f: (n) => full(n) + ' litres', up: false },
    rpk: { l: 'Rs per KM', s: (n) => 'Rs ' + (Math.round(n * 10) / 10), f: (n) => 'Rs ' + (Math.round(n * 100) / 100) + ' per km', up: false }
  };
  const GROUPS = { region: ['region_name', 'Region'], category: ['category', 'Category'], lead: ['lead_name', 'Regional Lead / HOD'], city: ['city', 'City'] };

  const allRows = () => (typeof FT !== 'undefined' && FT && FT.rows) || [];
  const allMonths = () => [...new Set(allRows().map(mo))].filter(Boolean).sort();
  const pass = (r, skipMonth) => (skipMonth || !S.months || S.months.includes(mo(r))) && (!S.region || S.region.includes(r.region_name || '')) && (!S.cat || S.cat.includes(r.category || '')) && (!S.lead || S.lead.includes(r.lead_name || ''));
  const tot = (rows) => { const o = { amount: 0, km: 0, approved_liters: 0, visits: 0, riders: new Set() }; rows.forEach((r) => { o.amount += r.amount || 0; o.km += r.km || 0; o.approved_liters += r.approved_liters || 0; o.visits += r.visits || 0; if (r.employee_id || r.rider_name) o.riders.add(r.employee_id || r.rider_name); }); o.rpk = o.km ? o.amount / o.km : 0; o.lp100 = o.km ? o.approved_liters / o.km * 100 : 0; return o; };
  const selMonths = () => S.months ? S.months.slice().sort() : allMonths();
  const prevMonths = () => { const all = allMonths(), sel = selMonths(); if (!sel.length) return []; const i = all.indexOf(sel[0]); return i <= 0 ? [] : all.slice(Math.max(0, i - sel.length), i); };
  const rangeTxt = (ms) => !ms.length ? '—' : ms.length === 1 ? mName(ms[0], true) : `${mName(ms[0])} – ${mName(ms[ms.length - 1])} (${ms.length} months)`;
  const chg = (a, b) => b ? Math.round((a - b) / b * 1000) / 10 : null;
  const delta = (a, b, goodUp, fmt) => { if (!b) return '<span class="full">no earlier months to compare</span>'; const p = chg(a, b), cls = p === 0 ? '' : (p > 0) === goodUp ? 'up' : 'dn'; return `<span class="${cls}">${p > 0 ? '▲ +' : p < 0 ? '▼ ' : '● '}${p}%</span> vs ${fmt(b)} before`; };
  const spark = (vals, i) => { if (vals.length < 2) return ''; const w = 200, h = 28, mx = Math.max(1, ...vals), st = w / (vals.length - 1); const d = vals.map((v, j) => (j ? 'L' : 'M') + (j * st).toFixed(1) + ' ' + (h - 3 - v / mx * (h - 7)).toFixed(1)).join(' ');
    const c = [['#c8d0ff', 'rgba(200,208,255,.18)'], ['#1E8A5A', 'rgba(30,138,90,.13)'], ['#E8743B', 'rgba(232,116,59,.13)'], ['#3B6FD8', 'rgba(59,111,216,.15)'], ['#6A4FD8', 'rgba(106,79,216,.13)'], ['#0FA3B1', 'rgba(15,163,177,.13)']][i % 6];
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${d} L${w} ${h} L0 ${h}Z" fill="${c[1]}"/><path d="${d}" fill="none" stroke="${c[0]}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`; };

  // ---- multi-select dropdown
  function multi(key, label, values) {
    const cur = S[key], txt = !cur ? `${label}: All` : cur.length === 1 ? `${label}: ${key === 'months' ? mName(cur[0], true) : cur[0]}` : `${label}: ${cur.length} selected`;
    return `<div class="fe-ms" data-ms="${key}"><button type="button" class="${cur ? 'on' : ''}" title="${esc(txt)}">${esc(txt)} ▾</button><div class="fe-pop">
      ${values.length > 8 ? '<input type="search" placeholder="Search…">' : ''}<div class="acts"><button type="button" data-all>Select all</button><button type="button" data-none>Clear</button>${key === 'months' ? '' : ''}</div>
      <div class="list">${values.map((v) => `<label data-v="${esc(v)}"><input type="checkbox" value="${esc(v)}" ${!cur || cur.includes(v) ? 'checked' : ''}> ${esc(key === 'months' ? mName(v, true) : (v || '(blank)'))}</label>`).join('')}</div></div></div>`;
  }

  // ---- stacked bar chart sized to its box
  function chart(box) {
    const W = Math.max(320, box.clientWidth), H = W < 600 ? 230 : 280, L = 64, B = 26, T = 22;
    const all = allMonths(), sel = selMonths();
    let months = sel;
    if (sel.length === 1) { const i = all.indexOf(sel[0]); months = all.slice(Math.max(0, i - 11), i + 1); }
    const rows = allRows().filter((r) => pass(r, true) && months.includes(mo(r)));
    const k = S.metric, fm = M[k];
    let groups = [];
    if (k !== 'rpk' && S.colorBy !== 'none') {
      const f = GROUPS[S.colorBy][0], t = new Map(); rows.forEach((r) => t.set(r[f] || '(blank)', (t.get(r[f] || '(blank)') || 0) + (r[k] || 0)));
      groups = [...t.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
      if (groups.length > 9) groups = [...groups.slice(0, 8), 'Other'];
    }
    const val = (m, g) => { const rs = rows.filter((r) => mo(r) === m && (!g || (g === 'Other' ? !groups.slice(0, 8).includes(r[GROUPS[S.colorBy][0]] || '(blank)') : (r[GROUPS[S.colorBy][0]] || '(blank)') === g))); const o = tot(rs); return k === 'rpk' ? o.rpk : o[k]; };
    const series = groups.length ? groups.map((g, j) => ({ name: g, color: g === 'Other' ? '#9aa1bb' : PAL[j % 12], v: months.map((m) => val(m, g)) })) : [{ name: fm.l, color: '#4a5bc2', v: months.map((m) => val(m)) }];
    const tots = months.map((_, i) => k === 'rpk' ? series[0].v[i] : series.reduce((a, s) => a + s.v[i], 0));
    if (!tots.some(Boolean)) { box.innerHTML = '<div class="fe-empty">No fuel data for these filters.</div>'; return; }
    const nice = (v) => { const p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
    const top = nice(Math.max(...tots) * 1.12), Y = (v) => (H - B - T) * v / top, bw = (W - L) / months.length;
    let s = `<svg class="fe-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
    for (let g = 0; g <= 4; g++) { const y = H - B - Y(top * g / 4); s += `<line class="g" x1="${L}" x2="${W}" y1="${y}" y2="${y}"/><text class="a" x="${L - 8}" y="${y + 4}" text-anchor="end">${fm.s(top * g / 4)}</text>`; }
    months.forEach((m, i) => {
      const w = Math.min(64, bw * 0.62), x = L + i * bw + (bw - w) / 2; let y = H - B;
      if (sel.length === 1 && m === sel[0]) s += `<rect class="sel" x="${L + i * bw}" y="${T - 14}" width="${bw}" height="${H - B - T + 14}" rx="6"/>`;
      series.forEach((ser) => { const hh = Y(ser.v[i] || 0); if (hh <= 0) return; s += `<rect x="${x.toFixed(1)}" y="${(y - hh).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1, hh - 1).toFixed(1)}" rx="2" fill="${ser.color}"/>`; y -= hh; });
      if (k === 'rpk') y = H - B - Y(tots[i]);
      s += `<text class="t" x="${(x + w / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="${months.length > 14 ? 9.5 : 11.5}">${fm.s(tots[i])}</text>`;
      s += `<text class="a" x="${(x + w / 2).toFixed(1)}" y="${H - 7}" text-anchor="middle">${months.length > 12 && i % 2 ? '' : esc(mName(m))}</text>`;
      const tip = mName(m, true) + '\n' + (series.length > 1 ? series.filter((x2) => x2.v[i]).map((x2) => x2.name + ': ' + fm.f(x2.v[i])).join('\n') + '\nTotal: ' : '') + fm.f(tots[i]);
      s += `<rect class="fv-hit" x="${L + i * bw}" y="0" width="${bw}" height="${H - B}" fill="transparent" data-fvtip="${esc(tip)}"><title>${typeof fvTipInit === 'function' ? '' : esc(tip)}</title></rect>`;
    });
    box.innerHTML = (series.length > 1 ? '<div class="fe-leg">' + series.map((x2) => `<span><i style="background:${x2.color}"></i>${esc(x2.name)}</span>`).join('') + '</div>' : '') + s + '</svg>';
    try { if (typeof fvTipInit === 'function') fvTipInit(); } catch (_e) {}
  }

  // ---- table of all regions (or categories / leads / cities)
  function table(rows, prevRows) {
    const [f, label] = GROUPS[S.group];
    const keys = [...new Set([...rows, ...prevRows].map((r) => r[f] || '(blank)'))];
    const all = tot(rows);
    let list = keys.map((k2) => { const a = tot(rows.filter((r) => (r[f] || '(blank)') === k2)), b = tot(prevRows.filter((r) => (r[f] || '(blank)') === k2)); return { k: k2, amount: a.amount, prev: b.amount, ch: chg(a.amount, b.amount), km: a.km, approved_liters: a.approved_liters, rpk: a.rpk, riders: a.riders.size, share: all.amount ? a.amount / all.amount * 100 : 0 }; }).filter((x) => x.amount || x.prev);
    const sk = S.sort; list.sort((a, b) => (sk === 'k' ? String(a.k).localeCompare(String(b.k)) : ((a[sk] == null ? -1e12 : a[sk]) - (b[sk] == null ? -1e12 : b[sk]))) * S.dir);
    const chip = (x) => x.prev === 0 || x.ch == null ? '<span class="fe-chip n">New</span>' : x.ch <= 5 ? '<span class="fe-chip ok">Normal</span>' : x.ch <= 15 ? '<span class="fe-chip w">Watch</span>' : '<span class="fe-chip b">Rising fast</span>';
    const th = (k2, t) => `<th data-sort="${k2}" class="${S.sort === k2 ? 'on' : ''}" data-dir="${S.dir < 0 ? '▼' : '▲'}">${t}</th>`;
    const pm = prevMonths();
    return { list, html: `<div class="fe-tw"><table class="fe-t"><thead><tr>${th('k', label)}${th('amount', 'Fuel cost')}${th('share', 'Share')}${th('prev', pm.length ? 'Before' : 'Before (none)')}${th('ch', 'Change')}<th style="cursor:default">Status</th>${th('km', 'KM')}${th('approved_liters', 'Litres')}${th('rpk', 'Rs per KM')}${th('riders', 'People')}</tr></thead>
      <tbody>${list.map((x) => `<tr><td title="${esc(x.k)}">${esc(x.k)}</td><td title="${M.amount.f(x.amount)}"><b>${M.amount.s(x.amount)}</b></td><td><span class="fe-share"><i><em style="width:${Math.min(100, x.share * 2).toFixed(0)}%"></em></i>${x.share.toFixed(1)}%</span></td><td title="${M.amount.f(x.prev)}">${x.prev ? M.amount.s(x.prev) : '—'}</td>
        <td class="${x.ch == null ? '' : x.ch > 0 ? 'dn' : 'up'}">${x.ch == null ? '—' : (x.ch > 0 ? '▲ +' : x.ch < 0 ? '▼ ' : '') + x.ch + '%'}</td><td>${chip(x)}</td><td title="${M.km.f(x.km)}">${full(x.km)}</td><td>${full(x.approved_liters)}</td><td>${x.km ? 'Rs ' + (Math.round(x.rpk * 10) / 10) : '—'}</td><td>${x.riders}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Total · ${list.length} ${label === 'City' ? 'cities' : label === 'Category' ? 'categories' : label.toLowerCase() + 's'}</td><td>${M.amount.s(all.amount)}</td><td>100%</td><td>${M.amount.s(tot(prevRows).amount) || '—'}</td><td>${chg(all.amount, tot(prevRows).amount) == null ? '—' : chg(all.amount, tot(prevRows).amount) + '%'}</td><td></td><td>${full(all.km)}</td><td>${full(all.approved_liters)}</td><td>Rs ${Math.round(all.rpk * 10) / 10}</td><td>${all.riders.size}</td></tr></tfoot></table></div>` };
  }

  function render(ov) {
    const R = allRows(), months = allMonths();
    if (!R.length) { ov.querySelector('.fe-body').innerHTML = '<div class="fe-empty">No fuel data yet.</div>'; return; }
    const vals = (f) => [...new Set(R.map((r) => r[f] || ''))].sort((a, b) => a.localeCompare(b));
    const sel = selMonths(), pm = prevMonths();
    const rows = R.filter((r) => pass(r)), prevRows = R.filter((r) => pass(r, true) && pm.includes(mo(r)));
    const a = tot(rows), b = tot(prevRows);
    const trend = (k2) => months.slice(-12).map((m) => { const o = tot(R.filter((r) => pass(r, true) && mo(r) === m)); return k2 === 'rpk' ? o.rpk : k2 === 'riders' ? o.riders.size : o[k2]; });
    const what = pm.length ? rangeTxt(pm) : '';
    const quick = [['1', 'Latest month'], ['3', 'Last 3'], ['6', 'Last 6'], ['12', 'Last 12'], ['all', 'All']];
    const qOn = (q) => q === 'all' ? !S.months : S.months && S.months.length === +q && S.months.join() === months.slice(-q).join();
    const T = table(rows, prevRows);
    ov.querySelector('.fe-top small').textContent = rangeTxt(sel) + (pm.length ? ' · compared with ' + rangeTxt(pm) : '');
    ov.querySelector('.fe-body').innerHTML = `
      <div class="fe-bar"><span class="lbl">Months</span><div class="fe-quick">${quick.map(([q, l]) => `<button type="button" data-q="${q}" class="${qOn(q) ? 'on' : ''}">${l}</button>`).join('')}</div>
        ${multi('months', 'Months', months.slice().reverse())}${multi('region', 'Region', vals('region_name'))}${multi('cat', 'Category', vals('category'))}${multi('lead', 'Regional Lead', vals('lead_name'))}
        <button type="button" class="fe-reset">Clear filters</button></div>
      <div class="fe-kpis">
        <div class="fe-k hero"><small>Fuel cost</small><b>${M.amount.s(a.amount)}</b><div class="full">Rs ${words(a.amount)} · ${M.amount.f(a.amount)}</div><div class="d">${delta(a.amount, b.amount, false, M.amount.s)}</div>${spark(trend('amount'), 0)}</div>
        <div class="fe-k"><small>KM covered</small><b>${full(a.km)}</b><div class="full">${words(a.km)} km</div><div class="d">${delta(a.km, b.km, true, (n) => full(n) + ' km')}</div>${spark(trend('km'), 1)}</div>
        <div class="fe-k"><small>Litres approved</small><b>${full(a.approved_liters)}</b><div class="full">${words(a.approved_liters)} litres</div><div class="d">${delta(a.approved_liters, b.approved_liters, false, (n) => full(n) + ' L')}</div>${spark(trend('approved_liters'), 2)}</div>
        <div class="fe-k"><small>Rs per KM</small><b>Rs ${Math.round(a.rpk * 10) / 10}</b><div class="full">fuel cost ÷ KM covered</div><div class="d">${delta(a.rpk, b.rpk, false, (n) => 'Rs ' + Math.round(n * 10) / 10)}</div>${spark(trend('rpk'), 3)}</div>
        <div class="fe-k"><small>Litres per 100 KM</small><b>${Math.round(a.lp100 * 10) / 10}</b><div class="full">litres approved for every 100 km</div><div class="d">${delta(a.lp100, b.lp100, false, (n) => Math.round(n * 10) / 10 + ' L')}</div></div>
        <div class="fe-k"><small>People paid for fuel</small><b>${a.riders.size}</b><div class="full">different employee IDs</div><div class="d">${delta(a.riders.size, b.riders.size, true, (n) => n)}</div>${spark(trend('riders'), 4)}</div>
      </div>
      <div class="fe-card"><div class="fe-ch"><div><h3>Fuel by month</h3><div class="s">${sel.length === 1 ? `The 12 months up to ${mName(sel[0], true)} (shaded). Pick more months above to show only those.` : `${sel.length} selected months`} · hover or tap a bar for the full numbers</div></div>
        <div class="fe-ctl"><div class="fe-quick">${Object.entries(M).map(([k2, m]) => `<button type="button" data-metric="${k2}" class="${S.metric === k2 ? 'on' : ''}">${m.l.replace(' approved', '').replace(' covered', '')}</button>`).join('')}</div>
        ${S.metric === 'rpk' ? '' : `<div class="fe-quick">${[['category', 'By category'], ['region', 'By region'], ['none', 'Total only']].map(([k2, l]) => `<button type="button" data-color="${k2}" class="${S.colorBy === k2 ? 'on' : ''}">${l}</button>`).join('')}</div>`}</div></div>
        <div class="fe-chart"></div><div class="fe-help"><b>How to read the numbers:</b> k = thousand, M = million (10 lakh). For example Rs 13.5M = Rs 1 crore 35 lakh, and 1.27M km = 12.7 lakh km.</div></div>
      <div class="fe-card"><div class="fe-ch"><div><h3>${{ region: 'Regions', category: 'Categories', lead: 'Regional Leads / HODs', city: 'Cities' }[S.group]} · ${rangeTxt(sel)}</h3><div class="s">Every ${GROUPS[S.group][1].toLowerCase()} with fuel in these months${pm.length ? `, compared with ${rangeTxt(pm)}` : ''}. Click a column heading to sort.</div></div>
        <div class="fe-ctl"><div class="fe-quick">${Object.entries(GROUPS).map(([k2, g]) => `<button type="button" data-group="${k2}" class="${S.group === k2 ? 'on' : ''}">${g[1].replace(' / HOD', '')}</button>`).join('')}</div><button type="button" class="fe-dl">⬇ Download (CSV)</button></div></div>
        ${T.list.length ? T.html : '<div class="fe-empty">No data for these filters.</div>'}
        <div class="fe-help"><b>Status</b> compares fuel cost with the same number of months just before: <span class="fe-chip ok">Normal</span> up to +5% · <span class="fe-chip w">Watch</span> +5% to +15% · <span class="fe-chip b">Rising fast</span> more than +15% · <span class="fe-chip n">New</span> nothing before. <b>Share</b> = part of the total fuel cost. <b>People</b> = different employee IDs paid.</div></div>`;
    chart(ov.querySelector('.fe-chart'));
    // events
    ov.querySelectorAll('[data-q]').forEach((x) => x.onclick = () => { const q = x.dataset.q; S.months = q === 'all' ? null : months.slice(-q); render(ov); });
    ov.querySelectorAll('[data-metric]').forEach((x) => x.onclick = () => { S.metric = x.dataset.metric; render(ov); });
    ov.querySelectorAll('[data-color]').forEach((x) => x.onclick = () => { S.colorBy = x.dataset.color; render(ov); });
    ov.querySelectorAll('[data-group]').forEach((x) => x.onclick = () => { S.group = x.dataset.group; render(ov); });
    ov.querySelectorAll('[data-sort]').forEach((x) => x.onclick = () => { const k2 = x.dataset.sort; S.dir = S.sort === k2 ? -S.dir : (k2 === 'k' ? 1 : -1); S.sort = k2; render(ov); });
    ov.querySelector('.fe-reset').onclick = () => { S.months = [months[months.length - 1]]; S.region = S.cat = S.lead = null; render(ov); };
    const dl = ov.querySelector('.fe-dl'); if (dl) dl.onclick = () => {
      const g = GROUPS[S.group][1];
      const out = T.list.map((x) => ({ [g]: x.k, 'Fuel cost (Rs)': Math.round(x.amount), 'Share %': Math.round(x.share * 10) / 10, 'Before (Rs)': Math.round(x.prev), 'Change %': x.ch == null ? '' : x.ch, KM: Math.round(x.km), Litres: Math.round(x.approved_liters), 'Rs per KM': Math.round(x.rpk * 100) / 100, People: x.riders }));
      try { downloadCSV(`fuel-${S.group}-${sel[0] || ''}${sel.length > 1 ? '-to-' + sel[sel.length - 1] : ''}.csv`, toCSV(out)); } catch (e) { alert('Could not make the file: ' + (e.message || e)); }
    };
    ov.querySelectorAll('.fe-ms').forEach((ms) => {
      const key = ms.dataset.ms, btn = ms.querySelector(':scope>button'), pop = ms.querySelector('.fe-pop');
      btn.onclick = (e) => { e.stopPropagation(); const open = ms.classList.contains('open'); ov.querySelectorAll('.fe-ms.open').forEach((o) => o.classList.remove('open')); if (!open) ms.classList.add('open'); };
      pop.onclick = (e) => e.stopPropagation();
      const apply = () => { const boxes = [...pop.querySelectorAll('input[type=checkbox]')], on = boxes.filter((c) => c.checked).map((c) => c.value);
        S[key] = on.length === boxes.length ? null : on; if (key === 'months' && on.length === 0) S[key] = []; render(ov); const again = ov.querySelector(`.fe-ms[data-ms="${key}"]`); if (again) again.classList.add('open'); };
      pop.querySelectorAll('input[type=checkbox]').forEach((c) => c.onchange = apply);
      pop.querySelector('[data-all]').onclick = () => { pop.querySelectorAll('input[type=checkbox]').forEach((c) => { c.checked = true; }); apply(); };
      pop.querySelector('[data-none]').onclick = () => { pop.querySelectorAll('input[type=checkbox]').forEach((c) => { c.checked = false; }); apply(); };
      const q = pop.querySelector('input[type=search]'); if (q) q.oninput = () => { const t = q.value.toLowerCase(); pop.querySelectorAll('label').forEach((l) => { l.style.display = l.textContent.toLowerCase().includes(t) ? '' : 'none'; }); };
    });
  }

  function open() {
    if (!document.getElementById('fe-css')) { const st = document.createElement('style'); st.id = 'fe-css'; st.textContent = css; document.head.appendChild(st); }
    const months = allMonths(); if (!months.length) { try { toast('Fuel data is still loading. Please try again in a moment.'); } catch (_e) {} return; }
    if (S.months === undefined || S.months === null && !S.__set) { S.months = [months[months.length - 1]]; S.__set = true; }
    let ov = document.getElementById('fe-ov'); if (ov) ov.remove();
    ov = document.createElement('div'); ov.id = 'fe-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Fuel executive dashboard');
    ov.innerHTML = `<div class="fe-top"><div><h2>⛽ Fuel · Executive dashboard</h2><small></small></div><button type="button" title="Close (Esc)">✕ Close</button></div><div class="fe-body"></div>`;
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    const close = () => { ov.remove(); document.documentElement.style.overflow = ''; document.removeEventListener('keydown', onKey); window.removeEventListener('resize', onRs); };
    const onKey = (e) => { if (e.key === 'Escape') { if (ov.querySelector('.fe-ms.open')) ov.querySelectorAll('.fe-ms.open').forEach((o) => o.classList.remove('open')); else close(); } };
    let rt = null; const onRs = () => { clearTimeout(rt); rt = setTimeout(() => { const c = ov.querySelector('.fe-chart'); if (c) chart(c); }, 200); };
    ov.querySelector('.fe-top button').onclick = close;
    ov.addEventListener('click', () => ov.querySelectorAll('.fe-ms.open').forEach((o) => o.classList.remove('open')));
    document.addEventListener('keydown', onKey); window.addEventListener('resize', onRs);
    render(ov);
  }
  window.fhFuelExec = { open, css: () => { if (!document.getElementById('fe-css')) { const st = document.createElement('style'); st.id = 'fe-css'; st.textContent = css; document.head.appendChild(st); } } };
})();
