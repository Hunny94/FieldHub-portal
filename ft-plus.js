/* FieldHub — v204: Fuel Trends extra tabs (loaded after app.js; uses its Fuel Trends helpers: FT, ftDrop, ftRenderCharts …)
   ▲▼ Changes   — pick any months as "Before" and "After" (e.g. Nov vs Dec, Jun 2025 vs Jun 2026, last 3 vs previous 3) and see
                  where KM, amount, litres, visits, team members … went up or down: by region, category, lead, centre, city or team member.
                  Click a row to break it down further. One table per category on request. Excel download.
   📈 Trend lines — one line per category (or region, lead …) for each measure, over all or chosen months; change summary table.
   (v205: e-bike savings are not a tab here — the "🔋 E-bike savings" button at the top opens the E-Bike module's own numbers, ebike.js.) */
(function () {
  'use strict';
  const esc = (s) => escapeHtml(s == null ? '' : String(s));
  const dark = () => document.documentElement.classList.contains('fh-dark');
  const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const GROUPS = [['region', 'Region'], ['cat', 'Category'], ['lead', 'Regional Lead / HOD'], ['location', 'Location / Centre'], ['city', 'City'], ['rider', 'Team member']];
  const gName = (g) => (GROUPS.find(x => x[0] === g) || [g, g])[1];
  const NEXT = { region: 'location', cat: 'region', lead: 'location', location: 'rider', city: 'location', rider: null };
  // measures: dir = +1 means "up is good" (green), -1 "up costs more" (red), 0 neutral
  const MEAS = [
    ['km', 'KM', 0, -1], ['amount', 'Amount (Rs)', 0, -1], ['liters', 'Litres', 0, -1], ['visits', 'Visits', 0, 1], ['members', 'Team members', 0, 0],
    ['kpm', 'KM per team member', 0, -1], ['lpv', 'Litres per visit', 2, -1], ['rskm', 'Rs per KM', 2, -1]];
  const mName = (m) => (MEAS.find(x => x[0] === m) || [m, m])[1];
  const mDec = (m) => (MEAS.find(x => x[0] === m) || [0, 0, 0])[2];
  const mDir = (m) => (MEAS.find(x => x[0] === m) || [0, 0, 0, -1])[3];
  const COL = { km: '#2a8fa8', amount: '#1E2A6E', liters: '#2e7d4f', visits: '#d9962b', members: '#b5483a', kpm: '#6cc3dc', lpv: '#8a4fb3', rskm: '#e07b2a' };
  const upC = (m, d) => d === 0 ? (dark() ? '#c3ccf5' : '#46506e') : (mDir(m) === 0 ? '#4a5fb5' : (d > 0) === (mDir(m) > 0) ? '#2e7d4f' : '#c0532f');
  const pct = (a, b) => (a ? (b - a) / a * 100 : null);
  const sign = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + ftFmt(Math.abs(v), d);
  const lbls = (ms) => ms.length === 0 ? '—' : ms.length === 1 ? ftMonthLabel(ms[0]) : ms.length <= 3 ? ms.map(ftMonthLabel).join(', ') : `${ftMonthLabel(ms[0])} – ${ftMonthLabel(ms[ms.length - 1])} (${ms.length} months)`;

  // totals of a set of rows over some months: sums, distinct members, average members per month
  function agg(rows, nMonths) {
    const t = { km: 0, amount: 0, liters: 0, visits: 0, mem: new Set(), mm: new Map() };
    rows.forEach(r => { t.km += r.km; t.amount += r.amount; t.liters += r.approved_liters; t.visits += ftVT(r.category) ? r.visits : 0; t.mem.add(r.rk); let s = t.mm.get(r.m); if (!s) t.mm.set(r.m, s = new Set()); s.add(r.rk); });
    t.n = nMonths || 1; t.memAvg = [...t.mm.values()].reduce((a, s) => a + s.size, 0) / t.n;
    return t;
  }
  function val(t, m, avg) {
    if (!t) return null;
    const f = avg ? 1 / t.n : 1, mem = avg ? t.memAvg : t.mem.size;
    switch (m) {
      case 'km': return t.km * f; case 'amount': return t.amount * f; case 'liters': return t.liters * f; case 'visits': return t.visits * f;
      case 'members': return mem; case 'kpm': return mem ? t.km * f / mem : null;
      case 'lpv': return t.visits ? t.liters / t.visits : null; case 'rskm': return t.km ? t.amount / t.km : null;
    }
    return null;
  }
  function chips(list, cur, attr, multi) {
    return list.map(([k, l]) => `<button type="button" class="ftp-chip ${(multi ? cur.includes(k) : cur === k) ? 'on' : ''}" data-${attr}="${k}">${esc(l)}</button>`).join('');
  }
  const xlsx = async (sheets, name) => {
    try { await ensureXLSX(); const wb = XLSX.utils.book_new(); sheets.forEach(([n, rows]) => XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{ Note: 'No rows' }]), String(n).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Sheet')); await fhSaveXlsx(wb, name + '.xlsx'); }
    catch (e) { toast(String((e && e.message) || e)); }
  };
  function style() {
    if (document.getElementById('ftp-css')) return;
    const st = document.createElement('style'); st.id = 'ftp-css';
    st.textContent = `.ftp-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px}
.ftp-row>b{font-size:12px;color:#5a6385;margin-right:2px}
.ftp-chip{border:1px solid #d9deee;background:#fff;color:#2b3350;border-radius:999px;padding:4px 11px;font:inherit;font-size:12.5px;cursor:pointer;line-height:1.3}
.ftp-chip:hover{border-color:#1E2A6E}.ftp-chip.on{background:#1E2A6E;border-color:#1E2A6E;color:#fff}
.ftp-sum{background:#fff;border:1px solid rgba(30,42,110,.08);border-left:4px solid #1E2A6E;border-radius:12px;padding:10px 14px;margin:0 0 10px;font-size:13.5px;line-height:1.55;color:#2b3350}
.ftp-sum b{color:#1c2b6e}.ftp-sum .ftp-big{font-size:17px}
.ftp-tw{overflow:auto;max-height:520px;border:1px solid rgba(30,42,110,.08);border-radius:12px;background:#fff}
.ftp-t{width:100%;border-collapse:collapse;font-size:12.8px}
.ftp-t th{position:sticky;top:0;background:#f3f5fb;color:#46506e;font-weight:600;text-align:left;padding:7px 9px;white-space:nowrap;z-index:1;cursor:default}
.ftp-t td{padding:6px 9px;border-top:1px solid #eef0f7;white-space:nowrap}
.ftp-t .n{text-align:right;font-variant-numeric:tabular-nums}
.ftp-t tr.ftp-tot td{font-weight:700;background:#f8f9fd}
.ftp-t tbody tr[data-g]{cursor:pointer}.ftp-t tbody tr[data-g]:hover td{background:#f5f7ff}
.ftp-bar{display:inline-block;height:8px;border-radius:4px;vertical-align:middle;min-width:2px}
.ftp-tag{display:inline-block;font-size:10.5px;padding:1px 6px;border-radius:6px;background:#eef0f7;color:#5a6385;margin-left:4px}
.ftp-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:0 0 10px}
.ftp-k{background:#fff;border:1px solid rgba(30,42,110,.08);border-top:3px solid var(--acc,#1E2A6E);border-radius:12px;padding:9px 12px}
.ftp-k small{display:block;font-size:11.5px;color:#6b7390}.ftp-k b{display:block;font-size:19px;color:#1c2b6e;margin-top:2px}.ftp-k em{font-style:normal;font-size:11.5px;color:#6b7390}
.ftp-k.hero{--acc:#2e7d4f}.ftp-k.hero b{color:#2e7d4f}
.ftp-det{border:1px solid rgba(30,42,110,.08);border-radius:12px;background:#fff;margin:0 0 8px}
.ftp-det>summary{cursor:pointer;padding:9px 12px;font-size:13px;list-style:none}.ftp-det>summary::-webkit-details-marker{display:none}
.ftp-det>summary:before{content:'▸ ';color:#6b7390}.ftp-det[open]>summary:before{content:'▾ '}
.ftp-det .ftp-tw{border:0;border-top:1px solid #eef0f7;border-radius:0 0 12px 12px}
.ftp-note{font-size:12px;color:#6b7390;margin:0 0 8px}
.ftp-form .ftp-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px 12px}
.ftp-form label{font-size:12px;color:#5a6385;display:block;margin-bottom:3px}
.ftp-form input,.ftp-form select{width:100%;box-sizing:border-box}
.ftp-prev{margin-top:10px;padding:9px 12px;border-radius:10px;background:#f3f7f4;font-size:13px;line-height:1.6}
html.fh-dark .ftp-chip{background:#171e46;border-color:#2b3470;color:#c3ccf5}html.fh-dark .ftp-chip.on{background:#4a5fd0;border-color:#4a5fd0;color:#fff}
html.fh-dark .ftp-sum,html.fh-dark .ftp-tw,html.fh-dark .ftp-k,html.fh-dark .ftp-det{background:#171e46;border-color:#262f62;color:#dfe5ff}
html.fh-dark .ftp-sum b,html.fh-dark .ftp-k b{color:#dfe5ff}html.fh-dark .ftp-k.hero b{color:#5fd08a}
html.fh-dark .ftp-t th{background:#1b2350;color:#aab4e6}html.fh-dark .ftp-t td{border-color:#262f62}
html.fh-dark .ftp-t tr.ftp-tot td{background:#1b2350}html.fh-dark .ftp-t tbody tr[data-g]:hover td{background:#202a5c}
html.fh-dark .ftp-prev{background:#173029}`;
    document.head.appendChild(st);
  }

  // =====================================================================  ▲▼ CHANGES
  function compareTable(rows, by, P, m, opt) {
    const avg = P.avg, gA = new Map(), gB = new Map(), sA = new Set(P.a), sB = new Set(P.b);
    rows.forEach(r => { const k = ftKey(r, by); if (sA.has(r.m)) { let x = gA.get(k); if (!x) gA.set(k, x = []); x.push(r); } if (sB.has(r.m)) { let x = gB.get(k); if (!x) gB.set(k, x = []); x.push(r); } });
    const keys = new Set([...gA.keys(), ...gB.keys()]);
    const list = [...keys].map(k => { const ta = gA.has(k) ? agg(gA.get(k), P.a.length) : null, tb = gB.has(k) ? agg(gB.get(k), P.b.length) : null;
      const a = val(ta, m, avg), b = val(tb, m, avg); return { k, ta, tb, a, b, d: (b || 0) - (a || 0), p: (a && b != null) ? pct(a, b) : null }; });
    const tA = agg(rows.filter(r => sA.has(r.m)), P.a.length), tB = agg(rows.filter(r => sB.has(r.m)), P.b.length);
    const tot = { a: val(tA, m, avg), b: val(tB, m, avg), tA, tB }; tot.d = (tot.b || 0) - (tot.a || 0); tot.p = tot.a ? pct(tot.a, tot.b) : null;
    const s = (opt && opt.sort) || 'up';
    list.sort((x, y) => s === 'up' ? y.d - x.d : s === 'down' ? x.d - y.d : s === 'pct' ? (y.p == null ? -1e9 : y.p) - (x.p == null ? -1e9 : x.p) : s === 'after' ? (y.b || 0) - (x.b || 0) : String(x.k).localeCompare(String(y.k)));
    return { list, tot };
  }
  function tableHtml(T, by, P, m, drill) {
    const d = mDec(m), mx = Math.max(1, ...T.list.map(x => Math.abs(x.d)));
    const cell = (x) => `<td class="n">${x.a == null ? '<span class="ftp-tag">none</span>' : ftFmt(x.a, d)}</td><td class="n">${x.b == null ? '<span class="ftp-tag">none</span>' : ftFmt(x.b, d)}</td>
      <td class="n" style="color:${upC(m, x.d)};font-weight:700">${x.a == null ? '<span class="ftp-tag">new</span> ' : ''}${sign(x.d, d)}</td><td class="n" style="color:${upC(m, x.d)}">${x.p == null ? '–' : (x.p > 0 ? '▲' : x.p < 0 ? '▼' : '') + Math.abs(x.p).toFixed(1) + '%'}</td>
      <td style="min-width:90px"><span class="ftp-bar" style="width:${Math.round(Math.abs(x.d) / mx * 80)}px;background:${upC(m, x.d)}"></span></td>`;
    return `<div class="ftp-tw"><table class="ftp-t"><thead><tr><th>${esc(gName(by))}</th><th class="n" title="${esc(lbls(P.a))}">Before</th><th class="n" title="${esc(lbls(P.b))}">After</th><th class="n">Change</th><th class="n">Change %</th><th></th></tr></thead><tbody>
      ${T.list.map((x, i) => `<tr ${drill ? `data-g="${i}" title="Click to break ${esc(x.k)} down further"` : ''}><td>${esc(x.k)}</td>${cell(x)}</tr>`).join('') || '<tr><td colspan="6" class="ftp-note" style="padding:14px">No data for these months and filters.</td></tr>'}
      <tr class="ftp-tot"><td>Total</td>${cell(T.tot)}</tr></tbody></table></div>`;
  }
  function allMeasHtml(rows, by, P, msr) {
    const per = msr.map(m => [m, compareTable(rows, by, P, m, { sort: 'name' })]);
    const keys = per[0][1].list.map(x => x.k);
    const look = per.map(([m, T]) => [m, new Map(T.list.map(x => [x.k, x])), T.tot]);
    const c = (m, x) => !x ? '<td class="n">–</td>' : `<td class="n" style="color:${upC(m, x.d)}" title="${esc(mName(m))}: ${x.a == null ? 'none' : ftFmt(x.a, mDec(m))} → ${x.b == null ? 'none' : ftFmt(x.b, mDec(m))}">${x.p == null ? (x.a == null ? '<span class="ftp-tag">new</span>' : '–') : (x.p > 0 ? '▲' : x.p < 0 ? '▼' : '') + Math.abs(x.p).toFixed(1) + '%'}<br><small style="color:inherit;opacity:.8">${sign(x.d, mDec(m))}</small></td>`;
    return `<div class="ftp-tw"><table class="ftp-t"><thead><tr><th>${esc(gName(by))}</th>${msr.map(m => `<th class="n">${esc(mName(m))}</th>`).join('')}</tr></thead><tbody>
      ${keys.map(k => `<tr><td>${esc(k)}</td>${look.map(([m, mp]) => c(m, mp.get(k))).join('')}</tr>`).join('')}
      <tr class="ftp-tot"><td>Total</td>${look.map(([m, , t]) => c(m, t)).join('')}</tr></tbody></table></div>`;
  }
  function sumLine(T, m, P, scope) {
    const d = mDec(m), up = T.list.filter(x => x.d > 0), dn = T.list.filter(x => x.d < 0), t = T.tot;
    const s = (a) => a.reduce((z, x) => z + x.d, 0);
    return `<div class="ftp-sum"><b>${esc(scope)}</b> · ${esc(mName(m))}${P.avg ? ' (monthly average)' : ''}: ${esc(lbls(P.a))} <b>${t.a == null ? '—' : ftFmt(t.a, d)}</b> → ${esc(lbls(P.b))} <b class="ftp-big">${t.b == null ? '—' : ftFmt(t.b, d)}</b>
      <b style="color:${upC(m, t.d)}">${sign(t.d, d)}${t.p == null ? '' : ` (${t.p > 0 ? '▲' : '▼'}${Math.abs(t.p).toFixed(1)}%)`}</b><br>
      <span style="color:${upC(m, 1)}">Up in ${up.length} (${sign(s(up), d)})</span> · <span style="color:${upC(m, -1)}">down in ${dn.length} (${sign(s(dn), d)})</span>${T.list.length - up.length - dn.length ? ` · no change in ${T.list.length - up.length - dn.length}` : ''}</div>`;
  }
  function diffSpec(T, by, m, id) {
    const d = mDec(m), top = T.list.filter(x => x.d).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 20).sort((a, b) => a.d - b.d);
    if (!top.length) return null;
    const y = top.map(x => String(x.k).length > 28 ? String(x.k).slice(0, 27) + '…' : String(x.k));
    return { id, title: `Where ${mName(m)} went up or down — by ${gName(by)}`, sub: top.length < T.list.length ? `biggest ${top.length} changes` : 'every change', accent: COL[m], wide: true, h: Math.max(160, top.length * 24 + 50),
      traces: [{ type: 'bar', orientation: 'h', y, x: top.map(x => x.d), text: top.map(x => `${sign(x.d, d)}${x.p == null ? '' : ` (${x.p > 0 ? '+' : '−'}${Math.abs(x.p).toFixed(0)}%)`}`), textposition: 'outside', cliponaxis: false, textfont: { size: 10 },
        marker: { color: top.map(x => upC(m, x.d)) }, customdata: top.map(x => [String(x.k), x.a == null ? 'none' : ftFmt(x.a, d), x.b == null ? 'none' : ftFmt(x.b, d)]), hovertemplate: '<b>%{customdata[0]}</b><br>%{customdata[1]} → %{customdata[2]}<extra></extra>' }],
      csv: T.list.map(x => ({ [gName(by)]: x.k, Before: x.a == null ? '' : +x.a.toFixed(2), After: x.b == null ? '' : +x.b.toFixed(2), Change: +x.d.toFixed(2), 'Change %': x.p == null ? '' : +x.p.toFixed(1) })),
      layout: (narrow) => { const mx = Math.max(1, ...top.map(x => Math.abs(x.d))) * (narrow ? 2 : 1.35); return { showlegend: false, hovermode: 'closest', bargap: 0.3, uniformtext: { mode: false }, margin: { l: 10, r: 20, t: 8, b: 24 }, xaxis: { range: [-mx, mx], zeroline: true, zerolinecolor: '#9aa1bb', gridcolor: '#eef0f7', separatethousands: true, tickfont: { size: 9 }, fixedrange: true }, yaxis: { type: 'category', automargin: true, tickfont: { size: 11 }, fixedrange: true } }; } };
  }
  function xlRows(T, by, P, m) {
    const d = mDec(m);
    return T.list.concat([Object.assign({ k: 'TOTAL' }, T.tot)]).map(x => ({ [gName(by)]: x.k, [`Before (${lbls(P.a)})`]: x.a == null ? '' : +x.a.toFixed(d || 0), [`After (${lbls(P.b)})`]: x.b == null ? '' : +x.b.toFixed(d || 0), Change: +x.d.toFixed(d || 0), 'Change %': x.p == null ? '' : +x.p.toFixed(1) }));
  }

  // v207: several measures together — one chart of % change (KM, litres, amount … each its own colour), numbers on hover
  function multiCards(rows, by, P, sel) {
    return `<div class="ftp-kpis">${sel.map(m => { const t = compareTable(rows, by, P, m, { sort: 'name' }).tot, d = mDec(m);
      return `<div class="ftp-k" style="--acc:${COL[m]}"><small>${esc(mName(m))}${P.avg && !['members', 'kpm', 'lpv', 'rskm'].includes(m) ? ' / month' : ''}</small><b>${t.b == null ? '—' : ftFmt(t.b, d)}</b><em>${t.a == null ? '—' : ftFmt(t.a, d)} before · <span style="color:${upC(m, t.d)};font-weight:700">${t.p == null ? sign(t.d, d) : (t.p > 0 ? '▲' : t.p < 0 ? '▼' : '') + Math.abs(t.p).toFixed(1) + '%'}</span></em></div>`; }).join('')}</div>`;
  }
  function multiSpec(rows, by, P, sel, id) {
    const Ts = sel.map(m => [m, compareTable(rows, by, P, m, { sort: 'name' })]), first = new Map(Ts[0][1].list.map(x => [x.k, x]));
    const keys = [...first.keys()].sort((a, b) => Math.abs(first.get(b).d) - Math.abs(first.get(a).d)).slice(0, 15).reverse();
    if (!keys.length) return null;
    const y = keys.map(k => String(k).length > 26 ? String(k).slice(0, 25) + '…' : String(k));
    const look = Ts.map(([m, T]) => [m, new Map(T.list.map(x => [x.k, x]))]);
    const traces = look.map(([m, mp]) => ({ type: 'bar', orientation: 'h', name: mName(m), y, x: keys.map(k => { const x = mp.get(k); return x && x.p != null ? +x.p.toFixed(1) : null; }),
      text: keys.map(k => { const x = mp.get(k); if (!x || x.p == null) return ''; const v = Math.abs(x.d) >= 100000 ? (x.d > 0 ? '+' : x.d < 0 ? '−' : '') + ftCompact(Math.abs(x.d)) : sign(x.d, mDec(m)); return `${v} (${x.p > 0 ? '+' : ''}${x.p.toFixed(0)}%)`; }), textposition: 'outside', cliponaxis: false, textfont: { size: 9.5 },
      marker: { color: COL[m] }, customdata: keys.map(k => { const x = mp.get(k) || {}; return [String(k), x.a == null ? 'none' : ftFmt(x.a, mDec(m)), x.b == null ? 'none' : ftFmt(x.b, mDec(m)), x.d == null ? '' : sign(x.d, mDec(m))]; }),
      hovertemplate: `<b>%{customdata[0]}</b><br>${esc(mName(m))}: %{customdata[1]} → %{customdata[2]} (%{customdata[3]}, %{x:+.1f}%)<extra></extra>` }));
    const allX = traces.flatMap(t => t.x).filter(v => v != null), mx = Math.max(5, ...allX.map(Math.abs));
    return { id, title: `${sel.map(mName).join(', ')} — % change by ${gName(by).toLowerCase()}`, sub: `${keys.length < first.size ? `biggest ${keys.length} by ${mName(sel[0])} change · ` : ''}each bar: change and % change · hover for before → after · click a bar to break it down`, accent: COL[sel[0]], wide: true,
      h: Math.max(200, keys.length * (sel.length * 10 + 14) + 80), traces,
      csv: keys.slice().reverse().map(k => { const o = { [gName(by)]: k }; look.forEach(([m, mp]) => { const x = mp.get(k) || {}; o[mName(m) + ' before'] = x.a == null ? '' : +x.a.toFixed(2); o[mName(m) + ' after'] = x.b == null ? '' : +x.b.toFixed(2); o[mName(m) + ' change %'] = x.p == null ? '' : +x.p.toFixed(1); }); return o; }),
      layout: (narrow) => ({ barmode: 'group', bargap: 0.28, bargroupgap: 0.06, showlegend: true, legend: { orientation: 'h', y: 1.02, x: 0, yanchor: 'bottom', font: { size: 11 } }, hovermode: 'closest', uniformtext: { mode: false },
        margin: { l: 10, r: 24, t: 30, b: 24 }, xaxis: { range: [-mx * (narrow ? 2.6 : 1.7), mx * (narrow ? 2.6 : 1.7)], ticksuffix: '%', zeroline: true, zerolinecolor: '#9aa1bb', gridcolor: '#eef0f7', tickfont: { size: 9 }, fixedrange: true },
        yaxis: { type: 'category', automargin: true, tickfont: { size: 11 }, fixedrange: true } }) };
  }
  async function drawChanges(res, ctx) {
    style();
    const { all, allMs } = ctx, have = allMs.filter(m => all.some(r => r.m === m)), L = have[have.length - 1];
    const C = FT.chg = FT.chg || {};
    if (!C.a || !C.b) { C.b = [L]; C.a = have.length > 1 ? [have[have.length - 2]] : []; }
    C.by = C.by || 'region'; C.m = C.m || 'km'; C.sort = C.sort || 'up'; if (!C.sel || !C.sel.length) C.sel = C.m === 'all' ? [] : [C.m]; if (C.avgSet == null) C.avg = null;
    res.innerHTML = `<div class="ftp-note">Pick the months to compare: <b>Before</b> and <b>After</b> can be any months — one month or several (e.g. Nov vs Dec, Jun 2025 vs Jun 2026, Jul–Sep vs Oct–Dec). Use the filters to narrow down (e.g. Category = Courier), then see where it went up or down.</div>
      <div class="ft-bar" id="ftp-cf" style="margin-bottom:6px"></div>
      <div class="ft-bar" style="margin-bottom:8px"><div class="fv-fg" id="ftp-a"></div><div class="fv-fg" id="ftp-b"></div><div class="fv-fg" id="ftp-by"></div><div class="fv-fg" id="ftp-sort"></div></div>
      <div class="ftp-row"><b>Quick:</b>${chips([['last', 'Last month vs month before'], ['yoy', 'Same month last year'], ['q', 'Last 3 months vs previous 3'], ['ytd', 'This year vs last year (same months)']], '', 'pre')}</div>
      <div class="ftp-row"><b>Measures:</b>${MEAS.map(([k, l]) => `<button type="button" class="ftp-chip ${C.m !== 'all' && C.sel.includes(k) ? 'on' : ''}" data-ms="${k}" title="Tap to add or remove ${esc(l)}">${esc(l)}</button>`).join('')}<button type="button" class="ftp-chip ${C.m === 'all' ? 'on' : ''}" data-ms="all" title="Every measure in one table">All measures (table)</button><span class="ftp-note" style="margin:0 0 0 4px">Tap more than one to see them together in one chart.</span></div>
      <div class="ftp-row" id="ftp-opts"></div><div id="ftp-out"></div>`;
    const out = res.querySelector('#ftp-out'), opts = res.querySelector('#ftp-opts');
    const mOpts = () => have.slice().reverse().map(m => [m, ftMonthLabel(m)]);
    const drops = [
      ftDrop(res.querySelector('#ftp-a'), { label: 'Before (earlier months)', multi: true, options: mOpts, get: () => C.a, set: (v) => { C.a = v.slice().sort(); paint(); }, none: 'Choose months' }),
      ftDrop(res.querySelector('#ftp-b'), { label: 'After (later months)', multi: true, options: mOpts, get: () => C.b, set: (v) => { C.b = v.slice().sort(); paint(); }, none: 'Choose months' }),
      ftDrop(res.querySelector('#ftp-by'), { label: 'Show by', options: () => GROUPS, get: () => C.by, set: (v) => { C.by = v || 'region'; paint(); }, none: 'Region' }),
      ftDrop(res.querySelector('#ftp-sort'), { label: 'Sort', options: () => [['up', 'Biggest increase first'], ['down', 'Biggest decrease first'], ['pct', 'Biggest % change first'], ['after', 'Largest "After" first'], ['name', 'A to Z']], get: () => C.sort, set: (v) => { C.sort = v || 'up'; paint(); }, none: 'Biggest increase first' })];
    ctx.tabFilters(res.querySelector('#ftp-cf'), 'chg', ['cat', 'region', 'lead', 'location', 'city', 'rider'], () => paint());
    res.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => {
      const p = b.dataset.pre, inData = (ms) => ms.filter(m => have.includes(m));
      if (p === 'last') { C.b = [L]; C.a = have.length > 1 ? [have[have.length - 2]] : []; }
      else if (p === 'yoy') { const a = ymAdd(L, -12); if (!have.includes(a)) { toast(`No data for ${ftMonthLabel(a)} yet`); return; } C.b = [L]; C.a = [a]; }
      else if (p === 'q') { C.b = inData([ymAdd(L, -2), ymAdd(L, -1), L]); C.a = inData([ymAdd(L, -5), ymAdd(L, -4), ymAdd(L, -3)]); }
      else { const y = L.slice(0, 4); C.b = have.filter(m => m.startsWith(y) && m <= L); C.a = inData(C.b.map(m => ymAdd(m, -12))); if (!C.a.length) { toast(`No data for ${+y - 1} yet`); C.a = []; } }
      drops.forEach(d => d.refresh()); paint();
    });
    res.querySelectorAll('[data-ms]').forEach(b => b.onclick = () => {
      const k = b.dataset.ms;
      if (k === 'all') { C.m = 'all'; C.sel = []; }
      else if (C.m === 'all') { C.sel = [k]; C.m = k; }
      else { const i = C.sel.indexOf(k); if (i >= 0) { if (C.sel.length > 1) C.sel.splice(i, 1); } else C.sel.push(k); C.m = C.sel[0]; }
      res.querySelectorAll('[data-ms]').forEach(x => { x.classList.toggle('on', x.dataset.ms === 'all' ? C.m === 'all' : C.m !== 'all' && C.sel.includes(x.dataset.ms)); x.style.removeProperty('background-color'); x.style.removeProperty('color'); });
      paint();
    });
    async function paint() {
      if (!ctx.isCurrent()) return;
      const T0 = FT.tf.chg, rows = ftFilter(all, null, Object.assign({ month: [] }, T0));
      const diffN = C.a.length !== C.b.length, avg = C.avgSet ? !!C.avg : diffN;
      const P = { a: C.a, b: C.b, avg };
      opts.innerHTML = `<label style="font-size:12.5px;display:inline-flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" id="ftp-avg" ${avg ? 'checked' : ''} style="flex:0 0 auto"> Compare monthly averages${diffN ? ' <span class="ftp-tag">on, because Before and After have a different number of months</span>' : ''}</label>
        <label style="font-size:12.5px;display:inline-flex;gap:6px;align-items:center;cursor:pointer;margin-left:10px"><input type="checkbox" id="ftp-pc" ${C.perCat ? 'checked' : ''} style="flex:0 0 auto"> One table per category</label>
        <span style="flex:1"></span><button type="button" class="fv-btn ghost" id="ftp-xl" style="height:30px">⬇ Excel</button>`;
      opts.querySelector('#ftp-avg').onchange = (e) => { C.avgSet = true; C.avg = e.target.checked; paint(); };
      opts.querySelector('#ftp-pc').onchange = (e) => { C.perCat = e.target.checked; paint(); };
      if (!C.a.length || !C.b.length) { out.innerHTML = '<div class="empty-state"><p>Choose the months for <b>Before</b> and <b>After</b> above, or press one of the Quick buttons.</p></div>'; opts.querySelector('#ftp-xl').onclick = () => toast('Choose the months first'); return; }
      const scopeBits = ['cat', 'region', 'lead', 'location', 'city', 'rider'].filter(k => (T0[k] || []).length).map(k => T0[k].length > 2 ? `${T0[k].length} ${gName(k === 'rider' ? 'rider' : k)}` : T0[k].join(', '));
      const scope = scopeBits.length ? scopeBits.join(' · ') : 'Everything';
      const sheets = [];
      if (C.m === 'all') {
        const msr = MEAS.map(x => x[0]);
        if (C.perCat && C.by !== 'cat') {
          const cats = [...new Set(rows.map(r => r.category || 'Uncategorised'))].sort();
          out.innerHTML = cats.map((c, i) => `<details class="ftp-det" ${i < 3 ? 'open' : ''}><summary><b>${esc(c)}</b></summary>${allMeasHtml(rows.filter(r => (r.category || 'Uncategorised') === c), C.by, P, msr)}</details>`).join('') || '<div class="empty-state"><p>No data.</p></div>';
        } else out.innerHTML = `<div class="ftp-note">Each cell: change % and the change (hover a cell for Before → After). ${esc(lbls(P.a))} → ${esc(lbls(P.b))}${avg ? ' · monthly averages' : ''}.</div>` + allMeasHtml(rows, C.by, P, msr);
        msr.forEach(m => { const T = compareTable(rows, C.by, P, m, C); sheets.push([mName(m), xlRows(T, C.by, P, m)]); });
      } else if (C.sel.length > 1) {
        const sel = C.sel.slice();
        if (C.perCat && C.by !== 'cat') {
          const cats = [...new Set(rows.map(r => r.category || 'Uncategorised'))].sort();
          out.innerHTML = cats.map((c, i) => `<details class="ftp-det" ${i < 2 ? 'open' : ''}><summary><b>${esc(c)}</b></summary><div style="padding:8px 10px 0">${multiCards(rows.filter(r => (r.category || 'Uncategorised') === c), C.by, P, sel)}</div>${allMeasHtml(rows.filter(r => (r.category || 'Uncategorised') === c), C.by, P, sel)}</details>`).join('') || '<div class="empty-state"><p>No data.</p></div>';
        } else {
          const sp = multiSpec(rows, C.by, P, sel, `changes-multi-${C.by}-${sel.join('-')}`);
          out.innerHTML = `<div class="ftp-note"><b>${esc(scope)}</b> · ${esc(lbls(P.a))} → ${esc(lbls(P.b))}${avg ? ' · monthly averages' : ''}</div>` + multiCards(rows, C.by, P, sel) + '<div id="ftp-ch"></div>'
            + `<details class="ftp-det"><summary><b>Numbers table</b> <span class="ftp-note">— change % and change for each ${esc(gName(C.by).toLowerCase())} (hover a cell for Before → After)</span></summary>${allMeasHtml(rows, C.by, P, sel)}</details>`;
          if (sp) {
            await ftRenderCharts(out.querySelector('#ftp-ch'), [sp]);
            const plot = out.querySelector('#ftp-ch .js-plotly-plot');
            if (plot && plot.on) plot.on('plotly_click', (ev) => { const pt = ev && ev.points && ev.points[0]; if (!pt || !NEXT[C.by]) return; const m = sel[pt.curveNumber] || sel[0]; drill(rows, pt.customdata[0], C.by, P, m, ''); });
          }
        }
        sel.forEach(m => { const T = compareTable(rows, C.by, P, m, C); sheets.push([mName(m), xlRows(T, C.by, P, m)]); });
      } else if (C.perCat && C.by !== 'cat') {
        const cats = [...new Set(rows.map(r => r.category || 'Uncategorised'))].map(c => [c, compareTable(rows.filter(r => (r.category || 'Uncategorised') === c), C.by, P, C.m, C)]).sort((x, y) => Math.abs(y[1].tot.d) - Math.abs(x[1].tot.d));
        out.innerHTML = cats.map(([c, T], i) => { const t = T.tot, d = mDec(C.m); return `<details class="ftp-det" data-c="${i}" ${i < 2 ? 'open' : ''}><summary><b>${esc(c)}</b> · ${t.a == null ? '—' : ftFmt(t.a, d)} → <b>${t.b == null ? '—' : ftFmt(t.b, d)}</b> <b style="color:${upC(C.m, t.d)}">${sign(t.d, d)}${t.p == null ? '' : ` (${t.p > 0 ? '▲' : '▼'}${Math.abs(t.p).toFixed(1)}%)`}</b> <span class="ftp-note">· up in ${T.list.filter(x => x.d > 0).length}, down in ${T.list.filter(x => x.d < 0).length} ${esc(gName(C.by).toLowerCase())}</span></summary>${tableHtml(T, C.by, P, C.m, !!NEXT[C.by])}</details>`; }).join('') || '<div class="empty-state"><p>No data.</p></div>';
        out.querySelectorAll('details[data-c]').forEach(det => { const [c, T] = cats[+det.dataset.c]; det.querySelectorAll('tr[data-g]').forEach(tr => tr.onclick = () => drill(rows.filter(r => (r.category || 'Uncategorised') === c), T.list[+tr.dataset.g].k, C.by, P, C.m, `${c} · `)); });
        cats.forEach(([c, T]) => sheets.push([c, xlRows(T, C.by, P, C.m)]));
      } else {
        const T = compareTable(rows, C.by, P, C.m, C), sp = diffSpec(T, C.by, C.m, `changes-${C.by}-${C.m}`);
        out.innerHTML = sumLine(T, C.m, P, scope) + '<div id="ftp-ch"></div>' + `<div class="ftp-note">${NEXT[C.by] ? `Click a row to see it by ${esc(gName(NEXT[C.by]).toLowerCase())}. ` : ''}Hover “Before” / “After” for the months.</div>` + tableHtml(T, C.by, P, C.m, !!NEXT[C.by]);
        if (sp) await ftRenderCharts(out.querySelector('#ftp-ch'), [sp]);
        out.querySelectorAll('tr[data-g]').forEach(tr => tr.onclick = () => drill(rows, T.list[+tr.dataset.g].k, C.by, P, C.m, ''));
        sheets.push([mName(C.m), xlRows(T, C.by, P, C.m)]);
      }
      opts.querySelector('#ftp-xl').onclick = () => xlsx(sheets, `fuel-changes-${C.by}-${(C.a[0] || '')}-vs-${(C.b[C.b.length - 1] || '')}`);
    }
    function drill(rows, key, by, P, m, pre) {
      const sub = rows.filter(r => String(ftKey(r, by)) === String(key)); let nb = NEXT[by] || 'rider', nm = m === 'all' ? 'km' : m;
      openModal(`<h2 style="margin-top:0">${esc(pre + key)}</h2><div class="ftp-note">${esc(lbls(P.a))} → ${esc(lbls(P.b))}${P.avg ? ' · monthly averages' : ''}</div>
        <div class="ftp-row"><b>By:</b><span id="ftp-db"></span></div><div class="ftp-row"><b>Measure:</b><span id="ftp-dm"></span></div><div id="ftp-do"></div>`);
      const paintD = () => {
        const T = compareTable(sub, nb, P, nm, { sort: 'up' });
        document.getElementById('ftp-db').innerHTML = chips(GROUPS.filter(g => g[0] !== by), nb, 'db');
        document.getElementById('ftp-dm').innerHTML = chips(MEAS.map(x => [x[0], x[1]]), nm, 'dm');
        document.getElementById('ftp-do').innerHTML = sumLine(T, nm, P, String(key)) + tableHtml(T, nb, P, nm, false) + `<div style="margin-top:8px"><button type="button" class="fv-btn ghost" id="ftp-dx">⬇ Excel</button></div>`;
        document.querySelectorAll('[data-db]').forEach(b => b.onclick = () => { nb = b.dataset.db; paintD(); });
        document.querySelectorAll('[data-dm]').forEach(b => b.onclick = () => { nm = b.dataset.dm; paintD(); });
        document.getElementById('ftp-dx').onclick = () => xlsx([[mName(nm), xlRows(T, nb, P, nm)]], `fuel-changes-${String(key).slice(0, 30)}`);
      };
      paintD();
    }
    await paint();
  }

  // =====================================================================  📈 TREND LINES
  async function drawLines(res, ctx) {
    style();
    const { all, allMs } = ctx, Tl = FT.tlx = FT.tlx || { by: 'cat', meas: ['km', 'amount', 'liters', 'members'], view: 'actual', sel: null, sig: '' };
    res.innerHTML = `<div class="ftp-note">One line per category (or region, lead …) for each measure. Choose months, items and measures; hover a line for the numbers.</div>
      <div class="ft-bar" id="ftp-lf" style="margin-bottom:6px"></div>
      <div class="ft-bar" style="margin-bottom:8px"><div class="fv-fg" id="ftp-lby"></div><div class="fv-fg" id="ftp-lit"></div><div class="fv-fg" id="ftp-lv"></div></div>
      <div class="ftp-row"><b>Measures:</b>${chips(MEAS.map(x => [x[0], x[1]]), Tl.meas, 'lm', true)}</div><div id="ftp-lo"></div>`;
    const out = res.querySelector('#ftp-lo');
    let groups = [], rows = [], ms = [];
    const refresh = () => {
      const T = FT.tf.tl; rows = ftFilter(all, null, T); ms = (T.month || []).length ? allMs.filter(m => T.month.includes(m)) : allMs;
      const gm = new Map(); rows.forEach(r => { const k = ftKey(r, Tl.by); gm.set(k, (gm.get(k) || 0) + r.amount); });
      groups = [...gm.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
      const sig = Tl.by + '|' + JSON.stringify(T); if (Tl.sig !== sig || !Tl.sel) { Tl.sig = sig; Tl.sel = groups.slice(0, 8); }
    };
    let itemDrop = null;
    ctx.tabFilters(res.querySelector('#ftp-lf'), 'tl', ['month', 'cat', 'region', 'lead', 'location', 'city'], () => { refresh(); if (itemDrop) itemDrop.refresh(); paint(); });
    refresh();
    ftDrop(res.querySelector('#ftp-lby'), { label: 'One line per', options: () => GROUPS.filter(g => g[0] !== 'rider'), get: () => Tl.by, set: (v) => { Tl.by = v || 'cat'; Tl.sel = null; refresh(); itemDrop.refresh(); paint(); }, none: 'Category' });
    itemDrop = ftDrop(res.querySelector('#ftp-lit'), { label: 'Items (biggest 8 first)', multi: true, options: () => groups.map(g => [g, g]), get: () => Tl.sel, set: (v) => { Tl.sel = v; paint(); }, none: 'None' });
    ftDrop(res.querySelector('#ftp-lv'), { label: 'Show as', options: () => [['actual', 'Actual numbers'], ['first', '% change from the first month'], ['prev', '% change vs previous month']], get: () => Tl.view, set: (v) => { Tl.view = v || 'actual'; paint(); }, none: 'Actual numbers' });
    res.querySelectorAll('[data-lm]').forEach(b => b.onclick = () => { const k = b.dataset.lm, i = Tl.meas.indexOf(k); if (i >= 0) { if (Tl.meas.length === 1) return; Tl.meas.splice(i, 1); } else Tl.meas.push(k); b.classList.toggle('on', i < 0); paint(); });
    async function paint() {
      if (!ctx.isCurrent()) return;
      if (!Tl.sel.length) { out.innerHTML = '<div class="empty-state"><p>Choose some items.</p></div>'; return; }
      const L = ms.map(ftMonthLabel), TT = ftShortTicks(ms), series = {};
      Tl.sel.forEach(g => { const rs = rows.filter(r => String(ftKey(r, Tl.by)) === String(g)), bm = new Map(); rs.forEach(r => { let x = bm.get(r.m); if (!x) bm.set(r.m, x = []); x.push(r); });
        series[g] = {}; MEAS.forEach(([m]) => { series[g][m] = ms.map(mm => bm.has(mm) ? val(agg(bm.get(mm), 1), m, false) : null); }); });
      const tf = (arr) => Tl.view === 'actual' ? arr : Tl.view === 'first' ? (() => { const f = arr.find(v => v); return arr.map(v => v == null || !f ? null : Math.round((v - f) / f * 1000) / 10); })() : arr.map((v, i) => { let j = i - 1; while (j >= 0 && arr[j] == null) j--; return v == null || j < 0 || !arr[j] ? null : Math.round((v - arr[j]) / arr[j] * 1000) / 10; });
      const specs = Tl.meas.map(m => {
        const d = mDec(m), pctMode = Tl.view !== 'actual';
        const allV = Tl.sel.flatMap(g => tf(series[g][m])).filter(v => v != null), lo = Math.min(0, ...allV), hi = Math.max(1, ...allV), pad = (hi - lo) * 0.12 || 1;
        const traces = Tl.sel.map((g, i) => { const col = FT_COLORS[groups.indexOf(g) % FT_COLORS.length]; return { type: 'scatter', mode: 'lines+markers', x: L, y: tf(series[g][m]), name: String(g), connectgaps: false, marker: { color: col, size: 6 }, line: { color: col, width: 2.3 }, hovertemplate: `${esc(g)}: <b>%{y:,.${pctMode ? 1 : d}f}${pctMode ? '%' : ''}</b><extra></extra>` }; });
        return { id: `lines-${Tl.by}-${m}`, title: `${mName(m)} — one line per ${gName(Tl.by).toLowerCase()}`, sub: pctMode ? (Tl.view === 'first' ? '% change from the first month' : '% change vs previous month') : 'hover for the numbers', accent: COL[m], wide: true, h: 270, traces,
          csv: ms.map((mm, j) => { const o = { Month: L[j] }; Tl.sel.forEach(g => { const v = tf(series[g][m])[j]; o[g] = v == null ? '' : +(+v).toFixed(2); }); return o; }),
          layout: { showlegend: true, legend: { orientation: 'h', y: -0.26, x: 0, font: { size: 10.5 } }, hovermode: 'x unified', margin: { l: 50, r: 12, t: 10, b: 60 },
            xaxis: { type: 'category', tickvals: L, ticktext: TT, tickangle: 0, tickfont: { size: 9.5 }, showgrid: false, automargin: true }, yaxis: { range: [lo < 0 ? lo - pad : 0, hi + pad], zeroline: pctMode, zerolinecolor: '#9aa1bb', ticksuffix: pctMode ? '%' : '', gridcolor: '#eef0f7', separatethousands: true, automargin: true, tickfont: { size: 9.5 } } } };
      });
      // change summary: first month with data → last month with data, per item and measure
      const fl = (arr) => { let i = arr.findIndex(v => v != null), j = arr.length - 1; while (j >= 0 && arr[j] == null) j--; return i < 0 || j <= i ? null : [arr[i], arr[j]]; };
      const sumT = `<details class="ftp-det" open><summary><b>Change summary</b> <span class="ftp-note">— first month → last month shown (${esc(L[0] || '')} → ${esc(L[L.length - 1] || '')}); hover a cell for the numbers</span></summary><div class="ftp-tw" style="max-height:360px"><table class="ftp-t"><thead><tr><th>${esc(gName(Tl.by))}</th>${Tl.meas.map(m => `<th class="n">${esc(mName(m))}</th>`).join('')}</tr></thead><tbody>
        ${Tl.sel.map(g => `<tr><td>${esc(g)}</td>${Tl.meas.map(m => { const p = fl(series[g][m]); if (!p || !p[0]) return '<td class="n">–</td>'; const ch = (p[1] - p[0]) / p[0] * 100; return `<td class="n" style="color:${upC(m, ch)}" title="${ftFmt(p[0], mDec(m))} → ${ftFmt(p[1], mDec(m))}">${ch > 0 ? '▲' : ch < 0 ? '▼' : ''}${Math.abs(ch).toFixed(1)}%</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></details>`;
      out.innerHTML = '<div id="ftp-lc"></div>' + sumT;
      await ftRenderCharts(out.querySelector('#ftp-lc'), specs);
    }
    await paint();
  }

  window.FT_TABS = (window.FT_TABS || []).concat([
    { k: 'changes', label: '▲▼ Changes', after: 'compare', draw: drawChanges },
    { k: 'lines', label: '📈 Trend lines', after: 'changes', draw: drawLines }
  ]);
})();
