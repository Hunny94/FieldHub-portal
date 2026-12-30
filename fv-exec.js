// FieldHub — Field Visits → Executive Dashboard (v126). READ ONLY: it reads visits, issues, the Roster and KPI targets
// (the same data the Visit Report already reads, with the same access rules) and never changes anything.
// One page: headline numbers, visits and issues over time, top issues (selected dates / this month / last month / all time),
// month-wise KPIs and issues, team-wise and Area Incharge-wise tables, riders with most issues, and plain-language suggestions.
// Uses helpers from app.js (fvListShell, fvLoadRiders, fvLoadTargets, fvLoadAiMap, fvTargetFor, fvRange, fvVisitCount, fvMultiLine, fvTipInit …).
// TO REMOVE: delete fv-exec.js on GitHub — the menu item then shows a short note instead.
(function () {
  'use strict';
  const EX = { cache: null, at: 0, ui: { gran: 'auto', vMode: 'visits', vType: '', sMode: 'time', iMode: 'status', iPoint: '' } };
  const css = `
  .fx *{box-sizing:border-box} .fx{--fx-line:#e8ebf4}
  .fx-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:14px}
  .fx-k{background:#fff;border:1px solid var(--fx-line);border-radius:14px;padding:12px 14px;box-shadow:0 1px 2px rgba(20,28,80,.05),0 8px 20px -14px rgba(20,28,80,.25);min-width:0}
  .fx-k.hero{background:linear-gradient(160deg,#26357F,#1E2A6E);color:#fff;border-color:transparent}
  .fx-k small{display:block;font-size:10.5px;letter-spacing:.8px;font-weight:700;color:#6a7397;text-transform:uppercase} .fx-k.hero small{color:#c8d0ff}
  .fx-k b{display:block;font-family:'Space Grotesk',Inter,sans-serif;font-size:26px;line-height:1.15;color:#151C3F;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .fx-k.hero b{color:#fff}
  .fx-k .d{font-size:12px;color:#4a537a;margin-top:2px;line-height:1.35} .fx-k.hero .d{color:#dfe4ff}
  .fx .up{color:#1E8A5A;font-weight:700} .fx .dn{color:#c0392b;font-weight:700} .fx-k.hero .up{color:#9ef0c0} .fx-k.hero .dn{color:#ffb8b8}
  .fx-row{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:14px;margin-bottom:14px} .fx-row.three{grid-template-columns:repeat(3,minmax(0,1fr))} .fx-row.four{grid-template-columns:repeat(4,minmax(0,1fr))}
  @media(max-width:1100px){.fx-row,.fx-row.three{grid-template-columns:minmax(0,1fr)} .fx-row.four{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .fx-card{background:#fff;border:1px solid var(--fx-line);border-radius:14px;padding:14px 16px;box-shadow:0 1px 2px rgba(20,28,80,.05),0 8px 20px -14px rgba(20,28,80,.25);min-width:0;margin-bottom:14px}
  .fx-row>.fx-card{margin-bottom:0}
  .fx-card h3{margin:0;font-size:15px;color:#151C3F} .fx-card .s{font-size:12px;color:#6a7397;margin:2px 0 8px}
  .fx-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:#33395c;margin-top:4px} .fx-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
  .fx-svg{width:100%;height:auto;display:block} .fx-svg .g{stroke:#eef0f6} .fx-svg .a{fill:#8a93b0;font-size:10px} .fx-svg .t{fill:#151C3F;font-size:11px;font-weight:700;paint-order:stroke;stroke:#fff;stroke-width:3px}
  .fx-svg .in{fill:#fff;font-size:9.5px;font-weight:700}
  .fx-hb{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 10px;align-items:center;font-size:13px;margin:7px 0}
  .fx-hb span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#1c2b6e} .fx-hb b{color:#c0392b;font-variant-numeric:tabular-nums}
  .fx-hb i{grid-column:1/-1;height:6px;border-radius:9px;background:#f1f2f8;overflow:hidden} .fx-hb i em{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#d9534f,#f08a5d)}
  .fx-hb small{grid-column:1/-1;color:#6a7397;font-size:11.5px;margin-top:-2px}
  .fx-hl{border-radius:14px;padding:12px 14px;border:1px solid var(--fx-line);background:#fff;min-width:0}
  .fx-hl small{display:block;font-size:10.5px;letter-spacing:.8px;font-weight:700;color:#6a7397;text-transform:uppercase}
  .fx-hl b{display:block;font-size:15px;color:#151C3F;margin:4px 0 2px;line-height:1.3} .fx-hl .d{font-size:12px;color:#4a537a}
  .fx-hl.r{border-left:4px solid #d9534f} .fx-hl.a{border-left:4px solid #e0a020} .fx-hl.n{border-left:4px solid #3b5bd8} .fx-hl.g{border-left:4px solid #1E8A5A}
  .fx-t{width:100%;border-collapse:separate;border-spacing:0;font-size:12.5px}
  .fx-t th{background:#eef1fb;color:#1c2b6e;font-size:10.5px;letter-spacing:.04em;text-transform:uppercase;padding:8px 10px;text-align:left;font-weight:700;white-space:nowrap;position:sticky;top:0}
  .fx-t th:first-child{border-top-left-radius:9px} .fx-t th:last-child{border-top-right-radius:9px}
  .fx-t td{padding:8px 10px;border-bottom:1px solid #eef0f6;vertical-align:middle;white-space:nowrap} .fx-t td.w{white-space:normal;min-width:160px}
  .fx-t .c{text-align:center} .fx-t tbody tr:hover td{background:#f8f9fd} .fx-t tr.cur td{background:#f4f6ff}
  .fx-t tfoot td{font-weight:700;background:#eef1fb}
  .fx-n{font-weight:700;font-variant-numeric:tabular-nums} .fx-n.z{color:#b6bccf;font-weight:500} .fx-n.red{color:#c0392b} .fx-n.green{color:#1e8a5a} .fx-n.amber{color:#b9770e}
  .fx-cov{display:inline-flex;align-items:center;gap:8px;min-width:120px} .fx-cov i{flex:1;height:6px;border-radius:9px;background:#eceff7;overflow:hidden;min-width:60px} .fx-cov em{display:block;height:100%;border-radius:9px}
  .fx-cov em.ok{background:#2e9d61} .fx-cov em.w{background:#e0a020} .fx-cov em.b{background:#d9534f}
  .fx-pill{display:inline-block;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:600;white-space:nowrap}
  .fx-pill.g{background:#e0f3e6;color:#1f6b3a} .fx-pill.a{background:#fdf0d5;color:#9a6a0a} .fx-pill.r{background:#fde7e1;color:#b0391b} .fx-pill.x{background:#eef0f6;color:#6a7397}
  .fx-sug{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:8px}@media(max-width:560px){.fx-sug{grid-template-columns:minmax(0,1fr)}} .fx-sug li{display:flex;gap:10px;align-items:flex-start;padding:8px 11px;border-radius:12px;background:#f6f7fc;font-size:13px;line-height:1.45;color:#1c2b6e}
  .fx-sug li i{flex:0 0 auto;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font-style:normal;font-size:12px;font-weight:700;margin-top:1px}
  .fx-sug li.r i{background:#d9534f} .fx-sug li.a i{background:#e0a020} .fx-sug li.g i{background:#1E8A5A} .fx-sug li.n i{background:#3b5bd8}
  .fx-note{font-size:11.5px;color:#6a7397;margin-top:8px;line-height:1.45}
  .fx-scroll{overflow-x:auto} .fx-scroll.tall{max-height:420px;overflow:auto}
  .fx-empty{color:#6a7397;font-size:13px;padding:16px 0}
  .fx-ch{display:flex;align-items:flex-start;gap:8px 12px;flex-wrap:wrap;margin-bottom:6px} .fx-ch>div:first-child{flex:1 1 220px;min-width:0} .fx-ch .s{margin:2px 0 0}
  .fx-ctl{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
  .fx-seg{display:inline-flex;background:#f0f2f8;border-radius:9px;padding:2px} .fx-seg button{all:unset;cursor:pointer;padding:4px 10px;border-radius:7px;font-size:12px;font-weight:600;color:#4a537a;white-space:nowrap} .fx-seg button.on{background:#151C3F;color:#fff}
  .fx-sel{height:28px;border:1px solid #dfe3ee;border-radius:8px;font:inherit;font-size:12px;padding:0 6px;max-width:200px;background:#fff;color:#1c2b6e}
  .fx-sum{display:flex;flex-wrap:wrap;gap:4px 8px;margin:4px 0 6px} .fx-sum span{background:#f4f6fc;border-radius:8px;padding:3px 9px;font-size:12px;color:#4a537a} .fx-sum b{color:#151C3F}
  .fx-gran{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px;font-size:12.5px;color:#4a537a;font-weight:600}
  .fx-hb.sc span{color:#1c2b6e} .fx-hb.sc i em{background:none}
  html.fh-dark .fx-seg{background:#0f1538} html.fh-dark .fx-seg button{color:#c3cae8} html.fh-dark .fx-seg button.on{background:#E0B23B;color:#151C3F}
  html.fh-dark .fx-sel{background:#0f1538;border-color:#273066;color:#e8ecff} html.fh-dark .fx-sum span{background:#0f1538;color:#c3cae8} html.fh-dark .fx-sum b{color:#eef1ff} html.fh-dark .fx-gran{color:#c3cae8}
  .fx-print{margin-left:auto}
  html.fh-dark .fx{--fx-line:#273066;--fx-bg:#171e46}
  html.fh-dark .fx-k,html.fh-dark .fx-card,html.fh-dark .fx-hl{background:#171e46} html.fh-dark .fx-k.hero{background:linear-gradient(160deg,#2c3a8f,#1b2560)}
  html.fh-dark .fx-k b,html.fh-dark .fx-card h3,html.fh-dark .fx-hl b,html.fh-dark .fx-hb span{color:#eef1ff}
  html.fh-dark .fx-k small,html.fh-dark .fx-card .s,html.fh-dark .fx-hl small,html.fh-dark .fx-note,html.fh-dark .fx-hb small{color:#9aa6d6} html.fh-dark .fx-k .d,html.fh-dark .fx-hl .d,html.fh-dark .fx-leg{color:#c3cae8}
  html.fh-dark .fx .up{color:#5fe39b} html.fh-dark .fx .dn{color:#ff9a9a} html.fh-dark .fx-hb b,html.fh-dark .fx-n.red{color:#ff9a9a} html.fh-dark .fx-n.green{color:#7ee2a8}
  html.fh-dark .fx-svg .g{stroke:#273066} html.fh-dark .fx-svg .t{fill:#eef1ff;stroke:#171e46}
  html.fh-dark .fx-hb i,html.fh-dark .fx-cov i{background:#0f1538}
  html.fh-dark .fx-t th{background:#1d2558;color:#dfe5ff} html.fh-dark .fx-t td{border-color:#273066;color:#dfe5ff} html.fh-dark .fx-t tbody tr:hover td,html.fh-dark .fx-t tr.cur td{background:#1d2558} html.fh-dark .fx-t tfoot td{background:#1d2558}
  html.fh-dark .fx-sug li{background:#1d2558;color:#e8ecff}
  @media(max-width:560px){.fx-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.fx-k{padding:10px}.fx-k b{font-size:21px}.fx-row.four{grid-template-columns:minmax(0,1fr)}}
  @media print{.sidebar,.topbar,#fv-tip,.fv-fh,.fx-print{display:none!important} .fx-card,.fx-k{break-inside:avoid;box-shadow:none}}
  `;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const N = (n) => Math.round(Number(n || 0) * 10) / 10;
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const addD = (iso, k) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + k); return fvIso(d); };
  const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
  const mLabel = (m, long) => new Date(m + '-01T12:00:00').toLocaleDateString('en-GB', long ? { month: 'long', year: 'numeric' } : { month: 'short', year: '2-digit' });
  const monthAdd = (m, k) => { const d = new Date(m + '-01T12:00:00'); d.setMonth(d.getMonth() + k); return d.toISOString().slice(0, 7); };
  const num = (n, cls) => n ? `<span class="fx-n ${cls || ''}">${Number(n).toLocaleString()}</span>` : '<span class="fx-n z">0</span>';
  const scoreTxt = (a) => a === null || a === undefined ? '<span class="fx-n z">—</span>' : `<span class="fx-n ${a >= 90 ? 'green' : a >= 75 ? 'amber' : 'red'}">${N(a)}%</span>`;
  const cov = (p) => `<span class="fx-cov"><i><em class="${p >= 60 ? 'ok' : p >= 35 ? 'w' : 'b'}" style="width:${Math.min(100, p)}%"></em></i><b class="fx-n">${p}%</b></span>`;
  const delta = (a, b, goodUp, unit, what) => {
    if (b === null || b === undefined || a === null || a === undefined) return '';
    const d = N(a - b), cls = d === 0 ? '' : (d > 0) === goodUp ? 'up' : 'dn';
    return `<span class="${cls}">${d > 0 ? '▲ +' : d < 0 ? '▼ ' : '● '}${d}${unit || ''}</span> vs ${what}`;
  };
  const avgScore = (rows) => rows.length ? rows.reduce((s, v) => s + Number(v.score || 0), 0) / rows.length : null;
  const riders = (rows) => new Set(rows.map((v) => v.rider_id || v.rider_name)).size;
  const topOf = (issues, n) => { const m = new Map(); issues.forEach((i) => { const k = i.checkpoint_text || 'Other'; m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n || 99); };
  const COL = { on: '#2f4fd0', onl: '#1EAE7E', open: '#d9534f', res: '#1E8A5A' };

  // stacked bars: numbers on top of every bar, hover box with the detail
  function bars(labels, series, opt) {
    opt = opt || {};
    const W = 760, H = opt.h || 210, L = 34, B = 22, T = 16, n = labels.length, bw = (W - L) / Math.max(1, n);
    const tot = labels.map((_, i) => series.reduce((a, s) => a + (s.values[i] || 0), 0));
    if (!tot.some(Boolean)) return '<div class="fx-empty">Nothing in these dates.</div>';
    const top = opt.max || fvNiceMax(Math.max(...tot) * 1.12), sfx = opt.suffix || '';
    const Y = (v) => (H - B - T) * v / top;
    let s = `<svg class="fx-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart">`;
    for (let g = 0; g <= 4; g++) { const y = H - B - Y(top * g / 4); s += `<line class="g" x1="${L}" x2="${W}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/><text class="a" x="${L - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end">${N(top * g / 4)}${sfx}</text>`; }
    if (opt.ref) { const y = H - B - Y(opt.ref.v); s += `<line x1="${L}" x2="${W}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#1E8A5A" stroke-dasharray="5 4" stroke-width="1.4"/><text x="${W - 4}" y="${(y - 4).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="700" fill="#1E8A5A" style="paint-order:stroke;stroke:var(--fx-bg,#fff);stroke-width:4px">${esc(opt.ref.label)}</text>`; }
    const step = Math.max(1, Math.ceil(n / 12));
    labels.forEach((lb, i) => {
      let y = H - B; const w = Math.max(3, bw * 0.66), x = L + i * bw + (bw - w) / 2;
      series.forEach((ser) => {
        const v = ser.values[i] || 0; if (!v) return; const hh = Y(v);
        s += `<rect x="${x.toFixed(1)}" y="${(y - hh).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1, hh - 1).toFixed(1)}" rx="2" fill="${opt.colorOf ? opt.colorOf(v) : ser.color}"/>`;
        if (series.length > 1 && hh >= 14 && w >= 16) s += `<text class="in" x="${(x + w / 2).toFixed(1)}" y="${(y - hh / 2 + 3.5).toFixed(1)}" text-anchor="middle">${v}</text>`;
        y -= hh;
      });
      if (tot[i] && (n <= 45)) s += `<text class="t" x="${(x + w / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="${n > 24 ? 9.5 : 11}">${N(tot[i])}${sfx}</text>`;
      else if (!tot[i] && opt.none && n <= 45) s += `<text class="a" x="${(x + w / 2).toFixed(1)}" y="${(H - B - 4).toFixed(1)}" text-anchor="middle" font-size="9">–</text>`;
      if (i === n - 1 || (i % step === 0 && n - 1 - i >= step * 0.6)) s += `<text class="a" x="${(x + w / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(lb)}</text>`;
      s += `<rect class="fv-hit" data-bi="${i}" x="${(L + i * bw).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H - B}" data-fvtip="${esc(opt.tip ? opt.tip(i) : lb + '\n' + series.map((x2) => x2.name + ': ' + N(x2.values[i] || 0) + sfx).join('\n') + (series.length > 1 ? '\nTotal: ' + tot[i] : ''))}"/>`;
    });
    return s + '</svg>' + (series.length > 1 ? '<div class="fx-leg">' + series.map((x2) => `<span><i style="background:${x2.color}"></i>${esc(x2.name)}</span>`).join('') + '</div>' : '');
  }
  const hbars = (list, total, sub) => list.length ? list.map(([k, n]) => `<div class="fx-hb"><span title="${esc(k)}">${esc(k)}</span><b>${n}</b><i><em style="width:${pct(n, list[0][1])}%"></em></i>${sub ? `<small>${pct(n, total)}% of all issues${sub(k)}</small>` : ''}</div>`).join('') : '<div class="fx-empty">No issues in these dates. 🎉</div>';

  // buckets: day / week / month depending on how long the dates are
  function buckets(from, to, want) {
    const span = daysBetween(from, to);
    let gran = want && want !== 'auto' ? want : (span <= 45 ? 'day' : span <= 200 ? 'week' : 'month');
    if (gran === 'day' && span > 120) gran = 'week';   // too many bars to read
    const key = (iso) => { if (gran === 'day') return iso; if (gran === 'month') return iso.slice(0, 7); const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return fvIso(d); };
    const keys = []; let c = from;
    while (c <= to && keys.length < 400) { const k = key(c); if (keys[keys.length - 1] !== k) keys.push(k); c = addD(c, 1); }
    const label = (k) => gran === 'month' ? mLabel(k) : new Date(k + 'T12:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    const long = (k) => gran === 'month' ? mLabel(k, true) : gran === 'week' ? 'Week of ' + new Date(k + 'T12:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : new Date(k + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' });
    return { gran, key, keys, labels: keys.map(label), long: keys.map(long), unit: gran, word: gran === 'day' ? 'per day' : gran === 'week' ? 'per week (Mon–Sun)' : 'per month' };
  }

  async function loadAll() {
    if (EX.cache && Date.now() - EX.at < 120000) return EX.cache;
    const vCols = 'id, rider_id, rider_name, rider_employee_id, region_id, region_name, submitted_by, submitted_by_name, visit_date, visit_type, score, issue_count';
    const iCols = 'id, visit_id, rider_id, rider_name, rider_employee_id, region_id, region_name, checkpoint_text, status, visit_date, resolved_at';
    const all = (t, cols) => fvFetchAll(() => sb.from(t).select(cols).order('visit_date', { ascending: false }).order('id'));
    const safe = async (t, cols) => { try { return await all(t, cols); } catch (_e) { return all(t, '*'); } };
    let [visits, issues, riderList, targets, ai] = await Promise.all([safe('fv_visits', vCols), safe('fv_issues', iCols),
      fvLoadRiders().catch(() => []), fvLoadTargets().catch(() => []), fvLoadAiMap().catch(() => [])]);
    if (issues.length && !issues.some((i) => i.checkpoint_text)) issues = await all('fv_issues', '*');   // older layouts
    issues.forEach((i) => { if (!i.checkpoint_text && i.cp_text) i.checkpoint_text = i.cp_text; if (!i.region_name) { const r = ((typeof fhRegAll === 'function' ? fhRegAll() : state.regions) || []).find((x) => x.id === i.region_id); if (r) i.region_name = r.name; } });   // demo data names
    EX.cache = { visits, issues, riderList, targets, ai }; EX.at = Date.now();
    return EX.cache;
  }

  function draw(d, f, res) {
    const today = fvToday();
    let r = fvRange(f);
    const firstEver = d.visits.length ? d.visits[d.visits.length - 1].visit_date : today;
    const from = r.from === '2000-01-01' ? firstEver : r.from, to = r.to > today ? today : r.to;
    if (to < from) { res.innerHTML = emptyState('These dates are in the future.'); return; }
    const len = daysBetween(from, to) + 1, pFrom = addD(from, -len), pTo = addD(from, -1);
    // what this person may see: their teams (all teams for Admin / Field Visit managers), and the Team filter
    const myRegions = new Set(fvRegionOptions(true).map((x) => x.id));
    const okRegion = (id) => (f.region ? id === f.region : (fvSeesAllAreas() || myRegions.has(id)));
    const V = d.visits.filter((v) => okRegion(v.region_id)), I = d.issues.filter((i) => okRegion(i.region_id));
    const active = d.riderList.filter((x) => (f.region ? x.region_id === f.region : (fvSeesAllAreas() ? true : myRegions.has(x.region_id))) && x.region_active !== false);
    const inR = (x) => x.visit_date >= from && x.visit_date <= to, inP = (x) => x.visit_date >= pFrom && x.visit_date <= pTo;
    const v = V.filter(inR), vp = V.filter(inP), iss = I.filter(inR), issP = I.filter(inP);
    // v253: every number that can be clicked gets data-fxd="<n>" → DR[n]() opens its list in a pop-up (fv-drill.js)
    const DR = [], CH = {}, HAS = typeof window.FVD === 'object';
    const reg = (fn) => DR.push(fn) - 1;
    const L = (fn, html) => HAS ? `<span class="fvd-dl" data-fxd="${reg(fn)}" title="Click to see the list">${html}</span>` : html;
    const ais = (state.profile.role === 'team_lead' ? d.ai.filter((a) => a.id === state.user.id) : d.ai).filter((a) => !f.region || a.regionIds.includes(f.region));
    const what = len === 1 ? 'the day before' : `the ${len} days before`;

    // ---- headline numbers
    const on = fvVisitCount(v.filter((x) => x.visit_type === 'Onsite')), onl = fvVisitCount(v.filter((x) => x.visit_type !== 'Onsite'));
    const activeIds = new Set(active.map((x) => x.id));
    const inspected = new Set(v.filter((x) => activeIds.has(x.rider_id)).map((x) => x.rider_id)).size;
    const lastVisit = new Map(); V.forEach((x) => { const l = lastVisit.get(x.rider_id); if (!l || x.visit_date > l) lastVisit.set(x.rider_id, x.visit_date); });
    const stale = active.filter((x) => { const l = lastVisit.get(x.id); return !l || daysBetween(l, today) > 30; });
    const never = active.filter((x) => !lastVisit.has(x.id));
    const RL = new Map(d.riderList.map((x) => [x.id, x]));
    const mkR = (ids, rows, irows, flag) => [...ids].map((id) => { const p = RL.get(id) || {}, rs = rows.filter((x) => x.rider_id === id), ri = (irows || []).filter((i) => i.rider_id === id), f0 = rs[0] || ri[0] || {};
      return { id, name: p.name || f0.rider_name, emp: p.emp || f0.rider_employee_id, team: p.region_name || f0.region_name, checks: rs.length, last: lastVisit.get(id) || null, avg: rs.length ? avgScore(rs) : null, it: ri.length, op: ri.filter((i) => i.status === 'open').length, flag: flag ? flag.has(id) : undefined }; })
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    const insSet = new Set(v.filter((x) => activeIds.has(x.rider_id)).map((x) => x.rider_id));
    const period0 = `${fvFmtDate(from)} – ${fvFmtDate(to)}`;
    const openNow = iss.filter((i) => i.status === 'open'), resolved = iss.filter((i) => i.status === 'resolved');
    const ttr = resolved.filter((i) => i.resolved_at).map((i) => daysBetween(i.visit_date, String(i.resolved_at).slice(0, 10))).filter((x) => x >= 0);
    const avgTtr = ttr.length ? N(ttr.reduce((a, b) => a + b, 0) / ttr.length) : null;
    const oldestOpen = openNow.length ? Math.max(...openNow.map((i) => daysBetween(i.visit_date, today))) : 0;
    const curM = today.slice(0, 7), curEnd = fvMonthEnd(curM);
    // v252: two separate KPIs — Visits (on-site visits per month) and Coverage (≥ X% of the AI's team riders checked in the month)
    const need = typeof fvCoveragePct === 'function' ? fvCoveragePct() : 80;
    const covOf = (a, m) => { const tm = new Set(d.riderList.filter((x) => a.regionIds.includes(x.region_id)).map((x) => x.id)); if (!tm.size) return null;
      const c = new Set(V.filter((x) => tm.has(x.rider_id) && x.visit_date.slice(0, 7) === m).map((x) => x.rider_id)).size; return { c, n: tm.size, p: c / tm.size * 100 }; };
    const kpiFor = (m) => { const end = fvMonthEnd(m), ev = end < today ? end : today; let met = 0, withT = 0, metC = 0, withC = 0;
      ais.forEach((a) => { const cv = covOf(a, m); if (cv) { withC++; if (cv.p >= need) metC++; }
        const t = fvTargetFor(d.targets, a.id, ev).onsite_kpi; if (!t) return; withT++; const c = fvVisitCount(V.filter((x) => x.submitted_by === a.id && x.visit_type === 'Onsite' && x.visit_date.slice(0, 7) === m)); if (c >= t) met++; });
      return { met, withT, metC, withC }; };
    const kNow = kpiFor(curM), daysLeft = daysBetween(today, curEnd);
    const aiKpiPop = (which) => {
      const list = ais.map((a) => { const t = fvTargetFor(d.targets, a.id, today).onsite_kpi, mon = fvVisitCount(V.filter((x) => x.submitted_by === a.id && x.visit_type === 'Onsite' && x.visit_date.slice(0, 7) === curM)), cv = covOf(a, curM); return { a, t, mon, cv }; });
      if (which === 'cov') {
        const ids = new Set(); ais.forEach((a) => d.riderList.filter((x) => a.regionIds.includes(x.region_id)).forEach((x) => ids.add(x.id)));
        const chk = new Set(V.filter((x) => ids.has(x.rider_id) && x.visit_date.slice(0, 7) === curM).map((x) => x.rider_id));
        return FVD.riders(`Coverage KPI · ${mLabel(curM, true)} — riders of the Area Incharges' teams`, mkR(ids, V.filter((x) => x.visit_date.slice(0, 7) === curM), I.filter((x) => x.visit_date.slice(0, 7) === curM), chk),
          { tabs: [['All'], ['Checked this month', (r) => r.flag], ['Not checked yet', (r) => !r.flag]], sub: list.map((x) => `${esc(x.a.name)}: <b>${x.cv ? Math.round(x.cv.p) + '%' : '—'}</b>${x.cv ? ` (${x.cv.c}/${x.cv.n})` : ''}`).join(' · ') + ` — KPI ≥ ${need}%` });
      }
      const P = FVD.pop(`Visits KPI · ${mLabel(curM, true)}`, `On-site visits this month against each Area Incharge's KPI · ${daysLeft} day(s) left`);
      FVD.table(P, list, [{ h: 'Area Incharge', c: (x) => `<b>${esc(x.a.name)}</b> <span class="fvd-s">${esc(x.a.emp)}</span>`, x: (x) => x.a.name },
        { h: 'On-site visits', c: (x) => `<b>${x.mon}</b> / ${x.t || '—'}`, x: (x) => x.mon, cls: 'c' },
        { h: 'Visits KPI', c: (x) => !x.t ? '<span class="fvd-s">No KPI</span>' : x.mon >= x.t ? '<span class="fvd-pill r">Met</span>' : '<span class="fvd-pill o">' + (x.t - x.mon) + ' to go</span>', x: (x) => !x.t ? 'No KPI' : x.mon >= x.t ? 'Met' : (x.t - x.mon) + ' to go' },
        { h: 'Coverage', c: (x) => x.cv ? `${Math.round(x.cv.p)}% <span class="fvd-s">${x.cv.c} of ${x.cv.n}</span>` : '—', x: (x) => x.cv ? Math.round(x.cv.p) : '' }],
        { file: 'field-visits-kpi', tabs: [['All'], ['Below KPI', (x) => x.t && x.mon < x.t], ['Met', (x) => x.t && x.mon >= x.t]] });
      return P;
    };
    const avgNow = avgScore(v), avgPrev = avgScore(vp);
    const kp = [
      { go: () => FVD.visits('Visits · ' + period0, v, iss), hero: 1, l: 'Visits', b: fvVisitCount(v), d: `${on} on-site · ${onl} online<br>${delta(fvVisitCount(v), fvVisitCount(vp), true, '', what)}` },
      { go: () => FVD.riders('Riders inspected · ' + period0, mkR(activeIds, v, iss, insSet), { tabs: [['All active'], ['Inspected', (r) => r.flag], ['Not inspected', (r) => !r.flag]] }), l: 'Riders inspected', b: `${inspected}<span style="font-size:15px;opacity:.6"> / ${active.length}</span>`, d: `${pct(inspected, active.length)}% of active riders in these dates` },
      { go: () => FVD.riders('Riders checked — lowest score first · ' + period0, mkR(new Set(v.map((x) => x.rider_id).filter(Boolean)), v, iss).sort((a, b) => (a.avg == null ? 999 : a.avg) - (b.avg == null ? 999 : b.avg)), { tabs: [['All'], ['Under 75%', (r) => r.avg != null && r.avg < 75], ['75–89%', (r) => r.avg >= 75 && r.avg < 90], ['90%+', (r) => r.avg >= 90]] }), l: 'Average score', b: avgNow === null ? '—' : N(avgNow) + '%', d: delta(avgNow === null ? null : N(avgNow), avgPrev === null ? null : N(avgPrev), true, ' pts', what) },
      { go: () => FVD.issues('Issues found · ' + period0, iss), l: 'Issues found', b: iss.length, d: `${v.length ? N(iss.length / Math.max(1, fvVisitCount(v))) : 0} per visit · ${delta(iss.length, issP.length, false, '', what)}` },
      { go: () => FVD.issues('Open issues (now)', openNow), l: 'Open issues', b: openNow.length, d: openNow.length ? `oldest open for ${oldestOpen} days` : 'all closed' },
      { go: () => FVD.issues('Resolved issues · ' + period0, resolved), l: 'Resolved', b: pct(resolved.length, iss.length) + '%', d: avgTtr === null ? `${resolved.length} of ${iss.length}` : `${resolved.length} of ${iss.length} · ${avgTtr} days on average to resolve` },
      { go: () => aiKpiPop('visits'), l: 'Visits KPI · ' + mLabel(curM, true).split(' ')[0], b: `${kNow.met} / ${kNow.withT}`, d: `Area Incharges at their on-site visits KPI · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left` },
      { go: () => aiKpiPop('cov'), l: 'Coverage KPI · ' + mLabel(curM, true).split(' ')[0], b: `${kNow.metC} / ${kNow.withC}`, d: `Area Incharges with ≥ ${need}% of their riders checked this month` },
      ...(HAS ? [(() => { const fq = FVD.frequent(v, iss); const fc = FVD.freqCfg(); return { go: () => FVD.freqPop('Frequently checked riders · ' + period0, fq), l: 'Frequently checked', b: fq.length, d: `riders checked ${fc.min}+ times within ${fc.days} days in these dates` }; })()] : []),
      { go: () => FVD.riders('Not inspected for 30+ days', mkR(new Set(stale.map((x) => x.id)), V, I), { tabs: [['All'], ['Never inspected', (r) => !r.last], ['Inspected before', (r) => !!r.last]], sub: `${stale.length} active rider(s) not checked in the last 30 days · ${never.length} never` }), l: 'Not inspected 30+ days', b: stale.length, d: `${never.length} never inspected · out of ${active.length} active` }
    ];
    const kpiHtml = '<div class="fx-kpis">' + kp.map((k) => `<div class="fx-k ${k.hero ? 'hero' : ''}${HAS && k.go ? ' fvd-click' : ''}"${HAS && k.go ? ` data-fxd="${reg(k.go)}" title="Click to see the list"` : ''}><small>${esc(k.l)}</small><b>${k.b}</b><div class="d">${k.d}</div></div>`).join('') + '</div>';

    // ---- over time (charts have their own small filters; they redraw only their own card)
    const tops = topOf(iss, 8);
    const regionOfTop = (k) => { const t = topOf(iss.filter((i) => i.checkpoint_text === k).map((i) => ({ checkpoint_text: i.region_name || '—' })), 1)[0]; return t ? ` · most in ${t[0]} (${t[1]})` : ''; };
    const U = EX.ui;
    const rName = (id) => (((typeof fhRegAll === 'function' ? fhRegAll() : state.regions) || []).find((x) => x.id === id) || {}).name || (v.find((x) => x.region_id === id) || {}).region_name || '—';
    const seg = (key, opts) => `<div class="fx-seg">${opts.map(([v2, l]) => `<button type="button" data-fxk="${key}" data-fxv="${v2}" class="${U[key] === v2 ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const sumLine = (parts) => `<div class="fx-sum">${parts.filter(Boolean).map((p) => `<span>${p}</span>`).join('')}</div>`;
    const bandCol = (x) => x >= 90 ? '#1E8A5A' : x >= 75 ? '#E0A020' : '#D9534F';
    const charts = {
      visits() {
        const bk = buckets(from, to, U.gran), per = (rows, fn) => bk.keys.map((k) => fn(rows.filter((x) => bk.key(x.visit_date) === k)));
        const vv = U.vType ? v.filter((x) => (U.vType === 'Onsite') === (x.visit_type === 'Onsite')) : v;
        let series, total, what2;
        if (U.vMode === 'riders') { const vals = per(vv, (rs) => riders(rs)); series = [{ name: 'Riders inspected', color: '#6A4FD8', values: vals }]; total = riders(vv); what2 = 'riders inspected'; }
        else { series = [{ name: 'On-site', color: COL.on, values: per(vv, (rs) => fvVisitCount(rs.filter((x) => x.visit_type === 'Onsite'))) }, { name: 'Online', color: COL.onl, values: per(vv, (rs) => fvVisitCount(rs.filter((x) => x.visit_type !== 'Onsite'))) }].filter((x) => x.values.some(Boolean) || !U.vType); total = fvVisitCount(vv); what2 = 'visits'; }
        const tot = bk.keys.map((_, i) => series.reduce((a, x) => a + (x.values[i] || 0), 0)), mx = Math.max(0, ...tot), bi = tot.indexOf(mx), zero = tot.filter((x) => !x).length;
        CH.visits = { title: U.vMode === 'riders' ? 'Riders inspected' : 'Visits', labels: bk.long, series, stack: true, bk, rows: vv };
        return `<div class="fx-ch"><div><h3>${U.vMode === 'riders' ? 'Riders inspected' : 'Visits'} ${HAS ? FVD.tools('visits') : ''}</h3><div class="s">${U.vMode === 'riders' ? `Different riders checked ${bk.word}` : `Visits made ${bk.word}. One visit = one Area Incharge on one date, however many riders he checked`}</div></div>
          <div class="fx-ctl">${seg('vMode', [['visits', 'Visits'], ['riders', 'Riders']])}${seg('vType', [['', 'All'], ['Onsite', 'On-site'], ['Online', 'Online']])}</div></div>
          ${sumLine([`<b>${total}</b> ${what2} in total`, mx ? `busiest: <b>${esc(bk.long[bi])}</b> (${mx})` : '', `about <b>${N(total / Math.max(1, bk.keys.length))}</b> ${bk.word}`, zero ? `<b>${zero}</b> ${bk.unit}${zero === 1 ? '' : 's'} with none` : ''])}
          ${bars(bk.labels, series, { none: true, tip: (i) => bk.long[i] + '\n' + series.map((x) => x.name + ': ' + (x.values[i] || 0)).join('\n') + (series.length > 1 ? '\nTotal: ' + tot[i] : '') })}`;
      },
      score() {
        const head = (sub) => `<div class="fx-ch"><div><h3>Average score ${HAS && U.sMode === 'time' ? FVD.tools('score') : ''}</h3><div class="s">${sub}</div></div><div class="fx-ctl">${seg('sMode', [['time', 'Over time'], ['team', 'By team'], ['ai', 'By Area Incharge']])}</div></div>`;
        const key = `<div class="fx-leg"><span><i style="background:#1E8A5A"></i>Good 90%+</span><span><i style="background:#E0A020"></i>Fair 75–89%</span><span><i style="background:#D9534F"></i>Poor under 75%</span></div>`;
        if (!v.length) return head('Checklist score of each visit') + '<div class="fx-empty">No visits in these dates.</div>';
        if (U.sMode === 'time') {
          const bk = buckets(from, to, U.gran), vals = bk.keys.map((k) => { const rs = v.filter((x) => bk.key(x.visit_date) === k); return rs.length ? N(avgScore(rs)) : 0; });
          const cnt = bk.keys.map((k) => v.filter((x) => bk.key(x.visit_date) === k).length);
          CH.score = { title: 'Average score', labels: bk.long, series: [{ name: 'Average score', color: '#E0A020', colors: vals.map(bandCol), values: vals }], suffix: '%', max: 100, bk, rows: v };
          const withD = vals.map((x, i) => [x, i]).filter(([, i]) => cnt[i]), lo = withD.slice().sort((a, b) => a[0] - b[0])[0], hi = withD.slice().sort((a, b) => b[0] - a[0])[0];
          return head(`Average checklist score of the riders checked, ${bk.word}. “–” = no visit`) + sumLine([`overall <b>${N(avgScore(v))}%</b>`, hi ? `best: <b>${esc(bk.long[hi[1]])}</b> (${hi[0]}%)` : '', lo ? `lowest: <b>${esc(bk.long[lo[1]])}</b> (${lo[0]}%)` : '', `${v.filter((x) => Number(x.score) < 75).length} rider check${v.filter((x) => Number(x.score) < 75).length === 1 ? '' : 's'} under 75%`]) +
            bars(bk.labels, [{ name: 'Average score', color: '#E0A020', values: vals }], { max: 100, suffix: '%', ref: { v: 90, label: 'Good = 90%' }, colorOf: bandCol, none: true, tip: (i) => cnt[i] ? `${bk.long[i]}\nAverage score: ${vals[i]}%\nRiders checked: ${cnt[i]}` : `${bk.long[i]}\nNo visit` }) + key;
        }
        const groups = new Map(); v.forEach((x) => { const k = U.sMode === 'team' ? (x.region_name || rName(x.region_id)) : (x.submitted_by_name || 'Unknown'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); });
        const list = [...groups.entries()].map(([k, rs]) => ({ k, a: N(avgScore(rs)), n: rs.length, go: reg(() => FVD.visits(`${k} · visits · ${period0}`, rs, iss)) })).sort((a, b) => a.a - b.a);
        return head(`Average checklist score in these dates, lowest first`) + sumLine([`overall <b>${N(avgScore(v))}%</b>`, `${list.filter((x) => x.a < 75).length} below 75%`]) +
          `<div class="fx-scroll" style="max-height:250px">${list.map((x) => `<div class="fx-hb sc${HAS ? ' fvd-dl' : ''}" data-fxd="${x.go}"><span title="${esc(x.k)}">${esc(x.k)} <small style="display:inline;color:#8a93b0">· ${x.n} checked</small></span><b style="color:${bandCol(x.a)}">${x.a}%</b><i><em style="width:${x.a}%;background:${bandCol(x.a)}"></em></i></div>`).join('')}</div>` + key;
      },
      issues() {
        const points = topOf(iss, 99).map((x) => x[0]);
        const ii = U.iPoint ? iss.filter((x) => x.checkpoint_text === U.iPoint) : iss;
        const bk = buckets(from, to, U.gran), per = (rows, fn) => bk.keys.map((k) => fn(rows.filter((x) => bk.key(x.visit_date) === k)));
        let series;
        if (U.iMode === 'point' && !U.iPoint) { const t5 = topOf(ii, 5).map((x) => x[0]), PAL = ['#D9534F', '#E8743B', '#E0A020', '#6A4FD8', '#2E7BD8'];
          series = t5.map((p, k) => ({ name: p, color: PAL[k], values: per(ii, (rs) => rs.filter((x) => x.checkpoint_text === p).length) }));
          if (ii.length > series.reduce((a, x) => a + x.values.reduce((b, c) => b + c, 0), 0)) series.push({ name: 'Other', color: '#9aa1bb', values: per(ii, (rs) => rs.filter((x) => !t5.includes(x.checkpoint_text)).length) }); }
        else series = [{ name: 'Still open', color: COL.open, values: per(ii, (rs) => rs.filter((i) => i.status === 'open').length) }, { name: 'Resolved', color: COL.res, values: per(ii, (rs) => rs.filter((i) => i.status !== 'open').length) }];
        const tot = bk.keys.map((_, i) => series.reduce((a, x) => a + (x.values[i] || 0), 0)), mx = Math.max(0, ...tot), bi = tot.indexOf(mx);
        const op = ii.filter((x) => x.status === 'open').length;
        CH.issues = { title: 'Issues found', labels: bk.long, series, stack: true, bk, rows: ii };
        return `<div class="fx-ch"><div><h3>Issues found ${HAS ? FVD.tools('issues') : ''}</h3><div class="s">Issues raised on visits ${bk.word}${U.iMode === 'point' && !U.iPoint ? ', each colour is an issue point' : ', and whether they are still open today'}</div></div>
          <div class="fx-ctl">${seg('iMode', [['status', 'Open / resolved'], ['point', 'By issue point']])}<select data-fxk="iPoint" class="fx-sel"><option value="">All issue points</option>${points.map((p) => `<option value="${esc(p)}" ${U.iPoint === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div></div>
          ${sumLine([`<b>${ii.length}</b> issue${ii.length === 1 ? '' : 's'}`, `<b style="color:#c0392b">${op}</b> still open`, `<b style="color:#1e8a5a">${ii.length - op}</b> resolved`, mx ? `most: <b>${esc(bk.long[bi])}</b> (${mx})` : ''])}
          ${bars(bk.labels, series, { none: true, tip: (i) => bk.long[i] + '\n' + series.filter((x) => x.values[i]).map((x) => x.name + ': ' + x.values[i]).join('\n') + '\nTotal: ' + tot[i] })}`;
      }
    };
    const gSeg = `<div class="fx-gran"><span>Charts show</span>${seg('gran', [['auto', 'Auto'], ['day', 'Day'], ['week', 'Week'], ['month', 'Month']])}<span class="fx-note" style="margin:0">Tip: hover or tap a bar to see its numbers.</span></div>`;

    // ---- highlights
    const tThis = topOf(I.filter((i) => i.visit_date.slice(0, 7) === curM), 1)[0];
    const tLast = topOf(I.filter((i) => i.visit_date.slice(0, 7) === monthAdd(curM, -1)), 1)[0];
    const tAll = topOf(I, 1)[0];
    const hl = (cls, label, t, extra, rows) => `<div class="fx-hl ${cls}${HAS && t ? ' fvd-click' : ''}"${HAS && t ? ` data-fxd="${reg(() => FVD.issues(`“${t[0]}” · ${label.replace('Top issue · ', '')}`, (rows || []).filter((i) => (i.checkpoint_text || 'Other') === t[0])))}" title="Click to see these issues"` : ''}><small>${esc(label)}</small><b>${t ? esc(t[0]) : 'No issues'}</b><div class="d">${t ? t[1] + ' time' + (t[1] === 1 ? '' : 's') + (extra || '') : '—'}</div></div>`;

    // ---- month-wise (12 months ending with the last month of the dates)
    const endM = to.slice(0, 7), months = [...Array(12)].map((_, i) => monthAdd(endM, i - 11)).filter((m) => m >= firstEver.slice(0, 7));
    const mRows = months.map((m) => {
      const mv = V.filter((x) => x.visit_date.slice(0, 7) === m), mi = I.filter((x) => x.visit_date.slice(0, 7) === m), k = kpiFor(m);
      const t = topOf(mi, 1)[0];
      return { m, on: fvVisitCount(mv.filter((x) => x.visit_type === 'Onsite')), onl: fvVisitCount(mv.filter((x) => x.visit_type !== 'Onsite')), tv: fvVisitCount(mv),
        rid: new Set(mv.filter((x) => activeIds.has(x.rider_id)).map((x) => x.rider_id)).size, avg: avgScore(mv), it: mi.length,
        op: mi.filter((x) => x.status === 'open').length, rs: mi.filter((x) => x.status !== 'open').length, top: t, k, mv, mi };
    }).reverse();
    const kpiCell = (k, m) => !k.withT ? '<span class="fx-pill x">No KPI</span>' : `<span class="fx-pill ${k.met === k.withT ? 'g' : m === curM ? 'a' : k.met / k.withT >= .7 ? 'a' : 'r'}">${k.met} / ${k.withT} met</span>`;
    const monthTable = `<div class="fx-scroll"><table class="fx-t"><thead><tr><th>Month</th><th class="c">On-site</th><th class="c">Online</th><th class="c">Total visits</th><th class="c">Riders inspected</th><th>Coverage</th><th class="c">Avg score</th><th class="c">Issues</th><th class="c">Open</th><th class="c">Resolved</th><th>Top issue</th><th class="c">KPI (Area Incharges)</th></tr></thead>
      <tbody>${mRows.map((x) => `<tr class="${x.m === curM ? 'cur' : ''}"><td><strong>${mLabel(x.m, true)}</strong>${x.m === curM ? ' <span class="fx-pill a">so far</span>' : ''}</td><td class="c">${L(() => FVD.visits('On-site visits · ' + mLabel(x.m, true), x.mv.filter((y) => y.visit_type === 'Onsite'), x.mi), num(x.on))}</td><td class="c">${L(() => FVD.visits('Online visits · ' + mLabel(x.m, true), x.mv.filter((y) => y.visit_type !== 'Onsite'), x.mi), num(x.onl))}</td><td class="c">${L(() => FVD.visits('Visits · ' + mLabel(x.m, true), x.mv, x.mi), num(x.tv))}</td><td class="c">${L(() => FVD.riders('Riders inspected · ' + mLabel(x.m, true), mkR(activeIds, x.mv, x.mi, new Set(x.mv.map((y) => y.rider_id))), { tabs: [['All active'], ['Inspected', (r) => r.flag], ['Not inspected', (r) => !r.flag]] }), num(x.rid))}</td><td>${cov(pct(x.rid, active.length))}</td><td class="c">${scoreTxt(x.avg)}</td><td class="c">${L(() => FVD.issues('Issues · ' + mLabel(x.m, true), x.mi), num(x.it))}</td><td class="c">${L(() => FVD.issues('Open issues · ' + mLabel(x.m, true), x.mi.filter((i) => i.status === 'open')), num(x.op, 'red'))}</td><td class="c">${L(() => FVD.issues('Resolved issues · ' + mLabel(x.m, true), x.mi.filter((i) => i.status !== 'open')), num(x.rs, 'green'))}</td><td class="w">${x.top ? L(() => FVD.issues(`“${x.top[0]}” · ${mLabel(x.m, true)}`, x.mi.filter((i) => (i.checkpoint_text || 'Other') === x.top[0])), esc(x.top[0]) + ` <span class="fx-note">(${x.top[1]})</span>`) : '<span class="fx-n z">—</span>'}</td><td class="c">${kpiCell(x.k, x.m)}</td></tr>`).join('')}</tbody></table></div>
      <div class="fx-note">Coverage = riders inspected that month ÷ riders active on the Roster today (${active.length}). KPI = Area Incharges who reached their monthly on-site visit KPI, using the targets in force that month.</div>`;

    // ---- team-wise
    const regIds = [...new Set([...active.map((x) => x.region_id), ...v.map((x) => x.region_id)])].filter(Boolean).filter(okRegion);
    const tRows = regIds.map((id) => {
      const act = active.filter((x) => x.region_id === id), rv = v.filter((x) => x.region_id === id), ri = iss.filter((x) => x.region_id === id);
      const ins = new Set(rv.filter((x) => activeIds.has(x.rider_id)).map((x) => x.rider_id)).size;
      const st = act.filter((x) => { const l = lastVisit.get(x.id); return !l || daysBetween(l, today) > 30; }).length;
      return { id, name: rName(id), act: act.length, ins, c: pct(ins, act.length), tv: fvVisitCount(rv), avg: avgScore(rv), it: ri.length, op: ri.filter((x) => x.status === 'open').length, rs: ri.filter((x) => x.status !== 'open').length, top: topOf(ri, 1)[0], st, actL: act, rv, ri };
    }).sort((a, b) => a.c - b.c || b.op - a.op);
    const teamTable = tRows.length ? `<div class="fx-scroll"><table class="fx-t"><thead><tr><th>Team</th><th class="c">Active riders</th><th class="c">Inspected</th><th>Coverage</th><th class="c">Visits</th><th class="c">Avg score</th><th class="c">Issues</th><th class="c">Open</th><th class="c">Resolved</th><th>Top issue</th><th class="c">Not inspected 30+ days</th></tr></thead>
      <tbody>${tRows.map((x) => `<tr><td><strong>${esc(x.name)}</strong></td><td class="c">${L(() => FVD.riders(`${x.name} · active riders`, mkR(new Set(x.actL.map((y) => y.id)), x.rv, x.ri, insSet), { tabs: [['All'], ['Inspected', (r) => r.flag], ['Not inspected', (r) => !r.flag]] }), num(x.act))}</td><td class="c">${L(() => FVD.riders(`${x.name} · riders inspected · ${period0}`, mkR(new Set(x.actL.map((y) => y.id).filter((id) => insSet.has(id))), x.rv, x.ri)), num(x.ins))}</td><td>${cov(x.c)}</td><td class="c">${L(() => FVD.visits(`${x.name} · visits · ${period0}`, x.rv, x.ri), num(x.tv))}</td><td class="c">${scoreTxt(x.avg)}</td><td class="c">${L(() => FVD.issues(`${x.name} · issues · ${period0}`, x.ri), num(x.it))}</td><td class="c">${L(() => FVD.issues(`${x.name} · open issues`, x.ri.filter((i) => i.status === 'open')), num(x.op, 'red'))}</td><td class="c">${x.it ? `<span class="fx-n green">${pct(x.rs, x.it)}%</span>` : '<span class="fx-n z">—</span>'}</td><td class="w">${x.top ? esc(x.top[0]) + ` <span class="fx-note">(${x.top[1]})</span>` : '<span class="fx-n z">—</span>'}</td><td class="c">${L(() => FVD.riders(`${x.name} · not inspected 30+ days`, mkR(new Set(x.actL.filter((y) => { const l = lastVisit.get(y.id); return !l || daysBetween(l, today) > 30; }).map((y) => y.id)), V, I)), num(x.st, 'amber'))}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Total</td><td class="c">${active.length}</td><td class="c">${inspected}</td><td>${cov(pct(inspected, active.length))}</td><td class="c">${fvVisitCount(v)}</td><td class="c">${scoreTxt(avgNow)}</td><td class="c">${iss.length}</td><td class="c">${openNow.length}</td><td class="c">${iss.length ? pct(resolved.length, iss.length) + '%' : '—'}</td><td></td><td class="c">${stale.length}</td></tr></tfoot></table></div>
      <div class="fx-note">Lowest coverage first. Coverage = active riders inspected in these dates ÷ active riders in the team.</div>` : '<div class="fx-empty">No teams to show.</div>';

    // ---- Area Incharges
    const aRows = ais.map((a) => {
      const av = v.filter((x) => x.submitted_by === a.id), mon = fvVisitCount(V.filter((x) => x.submitted_by === a.id && x.visit_type === 'Onsite' && x.visit_date.slice(0, 7) === curM));
      const t = fvTargetFor(d.targets, a.id, today).onsite_kpi;
      const cv = covOf(a, curM);
      return { a, cv, av, on: fvVisitCount(av.filter((x) => x.visit_type === 'Onsite')), onl: fvVisitCount(av.filter((x) => x.visit_type !== 'Onsite')), rid: riders(av), it: iss.filter((i) => av.some((x) => x.id === i.visit_id)).length, avg: avgScore(av), mon, t };
    }).sort((x, y) => (y.on + y.onl) - (x.on + x.onl) || x.a.name.localeCompare(y.a.name));
    const aiTable = aRows.length ? `<div class="fx-scroll tall"><table class="fx-t"><thead><tr><th>Area Incharge</th><th class="c">On-site</th><th class="c">Online</th><th class="c">Riders checked</th><th class="c">Issues raised</th><th class="c">Avg score</th><th>Visits KPI this month</th><th>Coverage KPI (≥ ${need}%)</th></tr></thead>
      <tbody>${aRows.map((x) => `<tr><td><strong>${esc(x.a.name)}</strong> <span class="fx-note">${esc(x.a.emp)}</span></td><td class="c">${L(() => FVD.visits(`${x.a.name} · on-site visits · ${period0}`, x.av.filter((y) => y.visit_type === 'Onsite'), iss), num(x.on))}</td><td class="c">${L(() => FVD.visits(`${x.a.name} · online visits · ${period0}`, x.av.filter((y) => y.visit_type !== 'Onsite'), iss), num(x.onl))}</td><td class="c">${L(() => FVD.riders(`${x.a.name} · riders checked · ${period0}`, mkR(new Set(x.av.map((y) => y.rider_id).filter(Boolean)), x.av, iss.filter((i) => x.av.some((y) => y.id === i.visit_id)))), num(x.rid))}</td><td class="c">${L(() => FVD.issues(`${x.a.name} · issues raised · ${period0}`, iss.filter((i) => x.av.some((y) => y.id === i.visit_id))), num(x.it, 'red'))}</td><td class="c">${scoreTxt(x.avg)}</td><td class="${HAS && x.t ? 'fvd-dl' : ''}" data-fxd="${x.t ? reg(() => FVD.visits(`${x.a.name} · on-site visits · ${mLabel(curM, true)}`, V.filter((y) => y.submitted_by === x.a.id && y.visit_type === 'Onsite' && y.visit_date.slice(0, 7) === curM), I)) : ''}">${x.t ? `<span class="fx-cov"><i><em class="${x.mon >= x.t ? 'ok' : x.mon / x.t >= .5 ? 'w' : 'b'}" style="width:${Math.min(100, pct(x.mon, x.t))}%"></em></i><b class="fx-n">${x.mon} / ${x.t}</b></span>` : '<span class="fx-pill x">No KPI</span>'}</td><td class="${HAS && x.cv ? 'fvd-dl' : ''}" data-fxd="${x.cv ? reg(() => { const tm = new Set(d.riderList.filter((y) => x.a.regionIds.includes(y.region_id)).map((y) => y.id)); const mv = V.filter((y) => y.visit_date.slice(0, 7) === curM); return FVD.riders(`${x.a.name} · coverage · ${mLabel(curM, true)}`, mkR(tm, mv, I.filter((y) => y.visit_date.slice(0, 7) === curM), new Set(mv.filter((y) => tm.has(y.rider_id)).map((y) => y.rider_id))), { tabs: [['All'], ['Checked this month', (r) => r.flag], ['Not checked yet', (r) => !r.flag]] }); }) : ''}">${x.cv ? `<span class="fx-cov"><i><em class="${x.cv.p >= need ? 'ok' : x.cv.p >= need / 2 ? 'w' : 'b'}" style="width:${Math.min(100, Math.round(x.cv.p))}%"></em></i><b class="fx-n">${Math.round(x.cv.p)}%</b></span><div class="fx-note">${x.cv.c} of ${x.cv.n} riders</div>` : '<span class="fx-pill x">—</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="fx-empty">No Area Incharges to show.</div>';

    // ---- riders with most issues
    const byRider = new Map(); iss.forEach((i) => { const k = i.rider_id || i.rider_name; if (!byRider.has(k)) byRider.set(k, { k, name: i.rider_name, emp: i.rider_employee_id, team: i.region_name, n: 0, op: 0, cps: new Map() }); const o = byRider.get(k); o.n++; if (i.status === 'open') o.op++; o.cps.set(i.checkpoint_text, (o.cps.get(i.checkpoint_text) || 0) + 1); });
    const rTop = [...byRider.values()].sort((a, b) => b.n - a.n).slice(0, 8);
    const riderTable = rTop.length ? `<div class="fx-scroll"><table class="fx-t"><thead><tr><th>Rider</th><th>Team</th><th class="c">Issues</th><th class="c">Open</th><th>Most common</th></tr></thead><tbody>${rTop.map((x) => { const c = [...x.cps.entries()].sort((a, b) => b[1] - a[1])[0]; return `<tr class="${HAS ? 'fvd-dl' : ''}" data-fxd="${reg(() => FVD.issues(`${x.name || '—'} · issues · ${period0}`, iss.filter((i) => (i.rider_id || i.rider_name) === x.k)))}" title="Click to see this rider's issues"><td><strong>${esc(x.name || '—')}</strong> <span class="fx-note">${esc(x.emp || '')}</span></td><td>${esc(x.team || '—')}</td><td class="c">${num(x.n, 'red')}</td><td class="c">${num(x.op, 'red')}</td><td class="w">${c ? esc(c[0]) + ` <span class="fx-note">(${c[1]})</span>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="fx-empty">No issues in these dates. 🎉</div>';

    // ---- suggestions (simple rules on the numbers above)
    const sug = [];
    const goPage = (v2) => () => { document.querySelectorAll('.fvd-ov').forEach((o) => o.remove()); if (typeof navigateTo === 'function') navigateTo(v2); };
    const rp = HAS ? FVD.repeats(iss) : [];
    const low = tRows.filter((x) => x.act >= 3 && x.c < 35);
    if (low.length) sug.push(['r', `<b>${low.map((x) => esc(x.name)).slice(0, 4).join(', ')}</b> ${low.length === 1 ? 'has' : 'have'} inspected less than 35% of riders in these dates. Plan the next visits there first.`, { list: () => FVD.riders('Riders not inspected in these teams', mkR(new Set(active.filter((x) => low.some((t) => t.id === x.region_id) && !insSet.has(x.id)).map((x) => x.id)), V, I)), recs: ['Plan the next on-site visits in these teams first.', 'Use “Not inspected yet” on the Add Visit page to pick riders.', 'Consider an online check for riders who are far away.'], acts: [['Open Add Visit', goPage('fv_add')]] }]);
    if (stale.length) sug.push([stale.length > active.length * .4 ? 'r' : 'a', `<b>${stale.length} rider${stale.length === 1 ? '' : 's'}</b> not inspected for more than 30 days${never.length ? ` (${never.length} never inspected)` : ''}. The <b>Add Visit</b> page lists them under “Not inspected yet”.`, { list: () => FVD.riders('Not inspected for 30+ days', mkR(new Set(stale.map((x) => x.id)), V, I), { tabs: [['All'], ['Never inspected', (r) => !r.last], ['Inspected before', (r) => !!r.last]] }), recs: ['Start with riders who were never inspected.', 'Share the list with each Area Incharge (⬇ Excel in the list).', 'Aim for every rider at least once a month.'], acts: [['Open Add Visit', goPage('fv_add')]] }]);
    if (kNow.withT && kNow.met < kNow.withT) sug.push([daysLeft <= 7 ? 'r' : 'a', `<b>${kNow.withT - kNow.met} of ${kNow.withT} Area Incharges</b> are below this month's on-site KPI with ${daysLeft} day${daysLeft === 1 ? '' : 's'} left.`, { list: () => aiKpiPop('visits'), recs: [`Remind the Area Incharges below KPI — ${daysLeft} day(s) left this month.`, 'Plan on-site visits for the remaining days.', 'Check whether any of them was on leave (set a lower KPI in Targets & KPI if agreed).'], acts: [['Open Targets & KPI', goPage('fv_targets')]] }]);
    if (tops[0] && iss.length >= 5 && tops[0][1] / iss.length >= .2) sug.push(['a', `“<b>${esc(tops[0][0])}</b>” is ${pct(tops[0][1], iss.length)}% of all issues in these dates. A short refresher for riders on this point would help most.`, { list: () => FVD.issues(`“${tops[0][0]}” · ${period0}`, iss.filter((i) => (i.checkpoint_text || 'Other') === tops[0][0])), recs: ['Hold a short refresher for riders on this point.', 'Share a circular with the correct practice.', 'Re-check the riders who had it on the next visit.'], acts: [['Open Circulars', goPage('circulars')], ['Open Issues Summary', goPage('fv_issues')]] }]);
    if (tAll && tops[0] && tAll[0] === tops[0][0]) sug.push(['n', `“<b>${esc(tAll[0])}</b>” is also the top issue of all time (${tAll[1]} times): it keeps coming back, so check the cause (training, supplies or the checklist wording).`, { list: () => FVD.issues(`“${tAll[0]}” · all time`, I.filter((i) => (i.checkpoint_text || 'Other') === tAll[0])), recs: ['Find the root cause: training, supplies or unclear checklist wording.', 'If supplies: talk to the store about stock.', 'If wording: improve the point in Checklist Form.'], acts: [['Open Checklist Form', goPage('fv_checklist')]] }]);
    const oldOpen = openNow.filter((i) => daysBetween(i.visit_date, today) > 7);
    if (oldOpen.length) { const t = topOf(oldOpen.map((i) => ({ checkpoint_text: i.region_name || '—' })), 1)[0]; sug.push(['r', `<b>${oldOpen.length} issue${oldOpen.length === 1 ? ' is' : 's are'} still open after 7 days</b>${t ? `, most in ${esc(t[0])} (${t[1]})` : ''}. Ask the Area Incharge to resolve or update them.`, { list: () => FVD.issues('Open for more than 7 days', oldOpen), recs: ['Ask each Area Incharge to resolve or update these issues.', 'Close issues that are already fixed.', 'Look at the oldest ones first.'], acts: [['Open Issues Summary', goPage('fv_issues')]] }]); }
    if (avgNow !== null && avgPrev !== null && avgNow < avgPrev - 3) sug.push(['a', `The average score fell from ${N(avgPrev)}% to ${N(avgNow)}% compared with ${what}.`, { list: () => FVD.riders('Riders checked — lowest score first', mkR(new Set(v.map((x) => x.rider_id).filter(Boolean)), v, iss).sort((a, b) => (a.avg == null ? 999 : a.avg) - (b.avg == null ? 999 : b.avg))), recs: ['Look at the riders with the lowest scores.', 'Check which issue points pulled the score down (Top issues).'], acts: [] }]);
    else if (avgNow !== null && avgPrev !== null && avgNow > avgPrev + 3) sug.push(['g', `The average score rose from ${N(avgPrev)}% to ${N(avgNow)}% compared with ${what}. Well done.`]);
    const rep = rTop.filter((x) => x.n >= 3);
    if (rep.length) sug.push(['a', `<b>${rep.length} rider${rep.length === 1 ? '' : 's'}</b> had 3 or more issues in these dates (see “Riders with most issues”). A one-to-one talk may help.`, { list: () => FVD.riders('Riders with 3 or more issues', mkR(new Set(rep.map((x) => x.k).filter((k) => RL.has(k) || true)), v, iss).filter((r) => r.it >= 3).sort((a, b) => b.it - a.it)), recs: ['Have a one-to-one talk with each rider.', 'Re-check them on the next visit.', 'Repeated issues may need a warning (Warnings page).'], acts: [['Open Warnings', goPage('warnings')]] }]);
    if (fvVisitCount(v) && !onl) sug.push(['n', 'No <b>online</b> visits were recorded in these dates. Online checks are a quick way to cover riders who are far away.']);
    if (iss.length && pct(resolved.length, iss.length) >= 90) sug.push(['g', `${pct(resolved.length, iss.length)}% of issues in these dates are resolved.`]);
    if (rp.length) sug.push([rp.some((o) => o.times >= 3) ? 'r' : 'a', `<b>${rp.length} rider${rp.length === 1 ? '' : 's'}</b> got the <b>same issue again</b> on 2 or more visits${rp[0] ? ` (e.g. ${esc(rp[0].name || '')}: “${esc(rp[0].point)}” ${rp[0].times}×)` : ''}. The first talk did not fix it.`, { list: () => FVD.repeatPop('Same issue again and again · ' + period0, rp), recs: ['Talk to the rider again, this time with his Area Incharge.', 'Check if the cause is outside the rider (stock, supplies, bike).', 'If it keeps happening, consider a warning.'], acts: [['Open Warnings', goPage('warnings')], ['Open Issues Summary', goPage('fv_issues')]] }]);
    if (!sug.length) sug.push(['g', 'Everything looks on track for these dates.']);
    const icon = { r: '!', a: '!', g: '✓', n: 'i' };
    const sugPop = (c, t, x) => { const P = FVD.pop('Suggestion', ''); P.bar.remove();
      P.body.innerHTML = `<div class="fvd-rec" style="font-size:14px">${t}</div>${x.recs && x.recs.length ? `<div class="fvd-rec"><b>What you can do</b><ul>${x.recs.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>` : ''}<div class="fvd-acts">${x.list ? '<button type="button" class="fvd-btn pri" data-sl>📋 See the list</button>' : ''}${(x.acts || []).map((a, i) => `<button type="button" class="fvd-btn" data-sa="${i}">${esc(a[0])} →</button>`).join('')}</div>`;
      const sl = P.body.querySelector('[data-sl]'); if (sl) sl.onclick = () => x.list();
      P.body.querySelectorAll('[data-sa]').forEach((b) => (b.onclick = () => x.acts[+b.dataset.sa][1]()));
    };
    const sugHtml = '<ul class="fx-sug">' + sug.map(([c, t, x]) => `<li class="${c}${HAS && x ? ' fvd-click' : ''}"${HAS && x ? ` data-fxd="${reg(() => sugPop(c, t, x))}" title="Click for details and what to do"` : ''}><i>${icon[c]}</i><span>${t}${HAS && x ? ' <b style="white-space:nowrap;color:#1E2A6E">› more</b>' : ''}</span></li>`).join('') + '</ul>';
    // v253: repeat issues card
    const repHtml = !HAS ? '' : `<div class="fx-card"><h3>🔁 Same issue again and again</h3><div class="s">Riders who got the same issue point on 2 or more visits · ${period0}</div>${rp.length ? `<div class="fx-scroll"><table class="fx-t"><thead><tr><th>Rider</th><th>Team</th><th>Same issue</th><th class="c">Times</th><th>Last</th><th class="c">Open</th></tr></thead><tbody>${rp.slice(0, 8).map((o) => `<tr class="fvd-dl" data-fxd="${reg(() => FVD.issues(`${o.name || '—'} · “${o.point}”`, o.rows))}"><td><strong>${esc(o.name || '—')}</strong> <span class="fx-note">${esc(o.emp || '')}</span></td><td>${esc(o.team || '—')}</td><td class="w">${esc(o.point)}</td><td class="c">${num(o.times, 'red')}</td><td>${esc(FVD.fd(o.last))}</td><td class="c">${num(o.op, 'red')}</td></tr>`).join('')}</tbody></table></div>${rp.length > 8 ? `<p style="margin:8px 0 0"><button type="button" class="fvd-btn" data-fxd="${reg(() => FVD.repeatPop('Same issue again and again · ' + period0, rp))}">See all ${rp.length} →</button></p>` : ''}` : '<div class="fx-empty">No rider had the same issue twice in these dates. 🎉</div>'}</div>`;

    const period = `${fvFmtDate(from)} – ${fvFmtDate(to)}`;
    res.innerHTML = `<div class="fx">
      <div style="display:flex;align-items:center;gap:10px;margin:0 0 10px;flex-wrap:wrap"><div class="fx-note" style="margin:0">Showing <b>${period}</b> (${len} day${len === 1 ? '' : 's'}), compared with the ${len} days before. Tables and charts below follow the dates and Team chosen above, except where they say otherwise.</div><button type="button" class="fv-btn ghost fx-print" style="height:32px">🖨 Print / Save PDF</button></div>
      ${kpiHtml}
      <div class="fx-card"><h3>Suggestions</h3><div class="s">Worked out from the numbers on this page</div>${sugHtml}</div>
      ${gSeg}
      <div class="fx-row"><div class="fx-card" data-fxc="visits">${charts.visits()}</div>
        <div class="fx-card" data-fxc="score">${charts.score()}</div></div>
      <div class="fx-row"><div class="fx-card" data-fxc="issues">${charts.issues()}</div>
        <div class="fx-card" data-fxtop="1"><h3>Top issues</h3><div class="s">In these dates · ${iss.length} issue${iss.length === 1 ? '' : 's'} in total</div><div class="fx-scroll tall" style="max-height:260px">${hbars(tops, iss.length, regionOfTop)}</div></div></div>
      <div class="fx-row four" style="margin-bottom:14px">${hl('r', 'Top issue · ' + mLabel(curM, true), tThis, '', I.filter((i) => i.visit_date.slice(0, 7) === curM))}${hl('a', 'Top issue · ' + mLabel(monthAdd(curM, -1), true), tLast, '', I.filter((i) => i.visit_date.slice(0, 7) === monthAdd(curM, -1)))}${hl('n', 'Top issue · all time', tAll, I.length ? ` of ${I.length.toLocaleString()} issues ever` : '', I)}${hl('g', 'Top issue · these dates', tops[0], '', iss)}</div>
      <div class="fx-card"><h3>Month by month</h3><div class="s">Last 12 months up to ${mLabel(endM, true)} (Team filter applies)</div>${monthTable}</div>
      <div class="fx-card"><h3>By team</h3><div class="s">${period}</div>${teamTable}</div>
      <div class="fx-row"><div class="fx-card"><h3>By Area Incharge</h3><div class="s">${period} · KPI column is this month</div>${aiTable}</div>
        <div class="fx-card"><h3>Riders with most issues</h3><div class="s">${period}</div>${riderTable}</div></div>
      ${repHtml}
    </div>`;
    res.querySelector('.fx-print').onclick = () => window.print();
    if (HAS) {
      if (res.__fvdH) res.removeEventListener('click', res.__fvdH);
      res.addEventListener('click', res.__fvdH = (e) => {   // v253: clickable numbers / tiles / rows → pop-up
        if (e.target.closest('[data-fvdt]') || e.target.closest('button[data-fxk]') || e.target.closest('select')) return;
        const el = e.target.closest('[data-fxd]'); if (el && el.dataset.fxd !== '' && DR[+el.dataset.fxd]) { e.preventDefault(); DR[+el.dataset.fxd](); return; }
        const hb = e.target.closest('[data-fxtop] .fx-hb'); if (hb) { const k = (hb.querySelector('span') || {}).title; if (k) FVD.issues(`“${k}” · ${period0}`, iss.filter((i) => (i.checkpoint_text || 'Other') === k)); return; }
        const hit = e.target.closest('.fv-hit[data-bi]'), card = e.target.closest('[data-fxc]');
        if (hit && card && CH[card.dataset.fxc]) { const c = CH[card.dataset.fxc], k = c.bk.keys[+hit.dataset.bi], lab = c.bk.long[+hit.dataset.bi], rows = c.rows.filter((x) => c.bk.key(x.visit_date) === k);
          if (card.dataset.fxc === 'issues') FVD.issues('Issues · ' + lab, rows); else if (card.dataset.fxc === 'score') FVD.riders('Riders checked · ' + lab, mkR(new Set(rows.map((x) => x.rider_id).filter(Boolean)), rows, iss)); else FVD.visits('Visits · ' + lab, rows, iss); }
      });
      FVD.bindTools(res, (k) => CH[k] && Object.assign({ id: 'field-visits-' + k }, CH[k]));
      const rebind = () => FVD.bindTools(res, (k) => CH[k] && Object.assign({ id: 'field-visits-' + k }, CH[k]));
      res.__fvdRebind = rebind;
    }
    // chart filters: redraw only the cards they belong to
    const redraw = (k) => { const names = k === 'gran' ? ['visits', 'score', 'issues'] : [k.startsWith('v') ? 'visits' : k.startsWith('s') ? 'score' : 'issues'];
      names.forEach((nm) => { const c = res.querySelector(`[data-fxc="${nm}"]`); if (c) c.innerHTML = charts[nm](); });
      if (res.__fvdRebind) res.__fvdRebind();
      res.querySelectorAll('.fx-gran [data-fxk]').forEach((b) => b.classList.toggle('on', U.gran === b.dataset.fxv)); };
    res.onclick = (e) => { const b = e.target.closest('button[data-fxk]'); if (!b) return; U[b.dataset.fxk] = b.dataset.fxv; if (b.dataset.fxk === 'iMode' && b.dataset.fxv === 'point') U.iPoint = ''; redraw(b.dataset.fxk); };
    res.onchange = (e) => { const sel = e.target.closest('select[data-fxk]'); if (!sel) return; U[sel.dataset.fxk] = sel.value; if (sel.value) U.iMode = 'status'; redraw(sel.dataset.fxk); };
    try { fvTipInit(); } catch (_e) {}
  }

  window.fvPageExec = async function (host) {
    if (!document.getElementById('fx-css')) { const s = document.createElement('style'); s.id = 'fx-css'; s.textContent = css; document.head.appendChild(s); }
    if (fvIsRider()) { host.innerHTML = emptyState('This page is for managers.'); return; }
    EX.cache = null;
    await fvListShell(host, {
      filters: { region: true },
      load: async () => loadAll(),
      draw: (d, f, res) => draw(d, f, res)
    });
  };
})();
