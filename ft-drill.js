// ft-drill.js — v217 (23 Dec 2026)
//  1. Fuel Trends → Month pies: click a slice to see what is inside it (by region, city, location, lead,
//     category or team member), with its share of the slice and of the whole month. Click a row to go one level deeper.
//  2. ".fh-risk": choices that change or replace saved data are shown in red with a "review before saving" note.
// Read-only: this file only reads rows that are already on the screen. Nothing is saved.
(function () {
  'use strict';
  const esc = (s) => (window.escapeHtml ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const GROUPS = [['region', 'Region'], ['city', 'City'], ['location', 'Location / Centre'], ['lead', 'Regional Lead / HOD'], ['cat', 'Category'], ['rider', 'Team member']];
  const NEXT = { cat: 'region', region: 'city', city: 'location', location: 'rider', lead: 'location', rider: 'cat' };
  const PL = { region: 'regions', city: 'cities', location: 'locations', lead: 'leads / HODs', cat: 'categories', rider: 'team members' };
  const gName = (k) => (GROUPS.find((g) => g[0] === k) || [k, k])[1];

  // ---------------------------------------------------------------- styles
  function style() {
    if (document.getElementById('ftd-css')) return;
    const st = document.createElement('style'); st.id = 'ftd-css';
    st.textContent = `
#ft-pc .slice{cursor:pointer}
.ftd-h{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 30px 4px 0;font-size:19px;font-weight:700;color:#1E2A6E}
.ftd-h button{border:0;background:none;color:#4a5bb8;font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:0}
.ftd-h button:hover{text-decoration:underline}.ftd-h .sep{color:#9aa3c0;font-size:14px}
.ftd-sum{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}
.ftd-sum div{background:#f3f5fb;border:1px solid #e3e7f3;border-radius:10px;padding:6px 11px;font-size:12px;color:#5a6385}
.ftd-sum b{display:block;font-size:16px;color:#1E2A6E}
.ftd-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px}.ftd-row>b{font-size:12px;color:#5a6385;margin-right:2px}
.ftd-chip{border:1px solid #d6dbec;background:#fff;color:#33406e;border-radius:999px;padding:4px 11px;font-size:12px;cursor:pointer;font-family:inherit}
.ftd-chip:hover{border-color:#1E2A6E}.ftd-chip.on{background:#1E2A6E;border-color:#1E2A6E;color:#fff}
.ftd-body{display:grid;grid-template-columns:250px minmax(0,1fr);gap:14px;align-items:start}
.ftd-pie{height:250px}
.ftd-tw{max-height:52vh;overflow:auto;border:1px solid #e6e9f3;border-radius:10px}
.ftd-t{width:100%;border-collapse:collapse;font-size:12.5px}
.ftd-t th{position:sticky;top:0;background:#f3f5fb;color:#5a6385;font-weight:600;text-align:left;padding:7px 9px;border-bottom:1px solid #e3e7f3}
.ftd-t td{padding:6px 9px;border-bottom:1px solid #eef0f6}.ftd-t td:first-child{white-space:nowrap;max-width:260px;overflow:hidden;text-overflow:ellipsis}.ftd-t .n{text-align:right;white-space:nowrap}
.ftd-t tr.go{cursor:pointer}.ftd-t tr.go:hover td{background:#f4f6ff}
.ftd-t .bar{display:inline-block;height:6px;border-radius:3px;background:#1E2A6E;opacity:.75;vertical-align:middle;margin-right:6px}
.ftd-t .dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;vertical-align:-1px}
.ftd-note{font-size:12px;color:#6b7392;margin:6px 0 0}
@media (max-width:760px){.ftd-body{grid-template-columns:1fr}.ftd-pie{height:220px}}
.ftd-modal{animation:ftdModal .38s cubic-bezier(.2,.8,.2,1)}
@keyframes ftdModal{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
.ftd-ov2{display:grid;grid-template-columns:minmax(0,1fr) 64px minmax(0,1fr);gap:8px;align-items:center;margin-top:6px}
.ftd-ovc{background:#f7f8fc;border:1px solid #e6e9f3;border-radius:14px;padding:10px 10px 4px;text-align:center}
.ftd-ovt{font-weight:700;color:#1E2A6E;font-size:14px}.ftd-ovs{font-size:12px;color:#6b7392;margin-top:2px}
.ftd-ovp{height:300px}
.ftd-ovp.spin{animation:ftdSpin .85s cubic-bezier(.2,.8,.2,1) both}
@keyframes ftdSpin{from{opacity:0;transform:rotate(-120deg) scale(.55)}70%{opacity:1}to{opacity:1;transform:none}}
.ftd-ovarrow{text-align:center;font-size:28px;color:#1E2A6E;font-weight:700;line-height:1}.ftd-ovarrow small{display:block;font-size:12px;color:#6b7392;margin-top:4px}
.ftd-t tr.off td{color:#9aa1bb}.ftd-t tr.tot td{background:#f3f5fb;border-top:2px solid #dfe3ef}
@media (max-width:760px){.ftd-ov2{grid-template-columns:1fr}.ftd-ovarrow{height:auto}.ftd-ovarrow span{display:inline-block;transform:rotate(90deg)}.ftd-ovp{height:240px}}
html.fh-dark .ftd-ovc{background:#1a2036;border-color:#2e365a}html.fh-dark .ftd-ovt,html.fh-dark .ftd-ovarrow{color:#e6e9ff}html.fh-dark .ftd-t tr.tot td{background:#1f2540;border-color:#2e365a}
html.fh-dark .ftd-h{color:#e6e9ff}html.fh-dark .ftd-sum div{background:#1f2540;border-color:#2e365a;color:#aab2d6}html.fh-dark .ftd-sum b{color:#fff}
html.fh-dark .ftd-chip{background:#1a2036;border-color:#343d63;color:#d5daf5}html.fh-dark .ftd-chip.on{background:#4a5bd0;border-color:#4a5bd0;color:#fff}
html.fh-dark .ftd-tw{border-color:#2e365a}html.fh-dark .ftd-t th{background:#1f2540;color:#aab2d6;border-color:#2e365a}html.fh-dark .ftd-t td{border-color:#262d4a}
html.fh-dark .ftd-t tr.go:hover td{background:#232a48}html.fh-dark .ftd-t .bar{background:#8fa0ff}
/* ---- choices that change or replace saved data: red, with a review note ---- */
.fh-risk.ft-dd>label{color:#b3261e!important;font-weight:700}
.fh-risk.ft-dd>label::before{content:"⚠ ";}
.fh-risk.ft-dd .ft-dd-b{border:1.5px solid #d93025!important;background:#fff4f3!important;color:#8c1d18!important;box-shadow:0 0 0 3px rgba(217,48,37,.12)}
.fh-risk-note{margin:8px 0 0;padding:8px 11px;border-radius:9px;border:1px solid #f1b5b0;border-left:4px solid #d93025;background:#fff4f3;color:#7a1f19;font-size:12.5px;line-height:1.45}
.fh-risk-note:empty{display:none}.fh-risk-note.hot{border-color:#e98b84;border-left-color:#b3261e;background:#ffe9e7}
label.fh-risk{border:1.5px solid #e98b84!important;background:#fff4f3;color:#8c1d18;border-radius:9px;padding:7px 10px!important}
label.fh-risk::after{content:"Review before saving";margin-left:auto;font-size:11px;font-weight:700;color:#b3261e;white-space:nowrap}
label.fh-risk:has(input:checked){background:#ffe1de;border-color:#d93025!important;box-shadow:0 0 0 3px rgba(217,48,37,.13)}
label.fh-risk input{accent-color:#d93025}
html.fh-dark .fh-risk.ft-dd .ft-dd-b{background:#3a1a1c!important;color:#ffb4ab!important;border-color:#ff6b5e!important}
html.fh-dark .fh-risk.ft-dd>label{color:#ff8a80!important}
html.fh-dark .fh-risk-note,html.fh-dark label.fh-risk{background:#3a1a1c;border-color:#7a2f2a;color:#ffcdc7}html.fh-dark .fh-risk-note.hot,html.fh-dark label.fh-risk:has(input:checked){background:#4a1d1f}
html.fh-dark label.fh-risk::after{color:#ff8a80}`;
    document.head.appendChild(st);
  }
  style();

  // ---------------------------------------------------------------- measures
  function measures(vtypes) {
    const list = [['km', 'KM / mileage', 'KM', (rs) => rs.reduce((a, r) => a + r.km, 0)],
      ['amount', 'Amount', 'Rs', (rs) => rs.reduce((a, r) => a + r.amount, 0)],
      ['liters', 'Litres', 'L', (rs) => rs.reduce((a, r) => a + r.approved_liters, 0)],
      ['members', 'Team members', 'members', (rs) => new Set(rs.map((r) => r.rk)).size]];
    (vtypes || []).forEach((n) => list.push(['vis:' + n, n + ' visits', 'visits', (rs) => rs.reduce((a, r) => a + (ftVT(r.category) === n ? r.visits : 0), 0)]));
    return list;
  }
  function measureOf(id, vtypes) {
    if (id === 'p-km') return 'km'; if (id === 'p-amt') return 'amount'; if (id === 'p-lit') return 'liters'; if (id === 'p-mem') return 'members';
    const v = (vtypes || []).find((n) => 'p-vis-' + ftVTid(n) === id); return v ? 'vis:' + v : 'km';
  }
  const pct = (a, b) => (b ? (a / b * 100) : 0);
  const pTxt = (x) => (x >= 10 ? x.toFixed(0) : x.toFixed(1)) + '%';

  // ---------------------------------------------------------------- hook from drawPies (app.js)
  window.ftPieDrill = function (pc, specs, ctx) {
    const plots = pc.querySelectorAll('.ft-plot');
    specs.forEach((s, i) => {
      const d = plots[i]; if (!d) return;
      const hook = (tries) => {
        if (!d.on) { if (tries < 40) setTimeout(() => hook(tries + 1), 100); return; }
        if (d.__ftd) return; d.__ftd = 1;
        // v218: one click = what is inside that slice; double click = overview (whole month vs your selection)
        let tmr = null;
        d.on('plotly_click', (ev) => {
          const pt = ev && ev.points && ev.points[0]; if (!pt) return;
          const main = (d.data || []).find((t) => Array.isArray(t.customdata)); if (!main) return;
          const names = main.customdata, key = names[pt.pointNumber]; if (key == null) return;
          if (tmr) { clearTimeout(tmr); tmr = null; overview(ctx, s); return; }
          tmr = setTimeout(() => { tmr = null; open(ctx, s, String(key), names.map(String)); }, 280);
        });
        d.addEventListener('dblclick', (e) => { if (e.target.closest('.modebar')) return; if (tmr) { clearTimeout(tmr); tmr = null; } overview(ctx, s); });
      };
      hook(0);
    });
  };

  // ---------------------------------------------------------------- v218: double-click overview
  function overview(ctx, spec) {
    if (document.getElementById('ftd-ovw')) return;
    const MS = measures(ctx.vtypes), st = { m: measureOf(spec.id, ctx.vtypes) };
    const by = ctx.by, selKeys = new Set(ctx.rows.map((r) => String(ftKey(r, by))));
    openModal(`<div id="ftd-ovw"></div>`);
    const host = document.getElementById('ftd-ovw'); if (!host) return;
    const modal = host.closest('.modal'); if (modal) { modal.style.maxWidth = 'min(1060px, 97vw)'; modal.classList.add('ftd-modal'); }
    const group = (rows, f) => { const gm = new Map(); rows.forEach((r) => { const k = String(ftKey(r, by)); let a = gm.get(k); if (!a) gm.set(k, a = []); a.push(r); }); return [...gm.entries()].map(([k, rs]) => ({ k, v: f(rs) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v); };
    let first = true;
    paint();
    function paint() {
      const M = MS.find((x) => x[0] === st.m) || MS[0], f = M[3], unit = M[2];
      const full = group(ctx.allM, f), sel = group(ctx.rows, f);
      const allV = f(ctx.allM), selV = f(ctx.rows), selOfAll = pct(selV, allV);
      const col = new Map(full.map((x, i) => [x.k, FT_COLORS[i % FT_COLORS.length]])); sel.forEach((x, i) => { if (!col.has(x.k)) col.set(x.k, FT_COLORS[(full.length + i) % FT_COLORS.length]); });
      const same = !ctx.filtered;
      host.innerHTML = `<div class="ftd-h"><span>${esc(M[1])} by ${esc(gName(by).toLowerCase())} — ${esc(ctx.ml)}</span></div>
        <div class="ftd-note">First pie: the whole month (100%). Second pie: ${same ? 'no filter is on, so it is the same' : 'only what your filters select'}. Click a slice of the second pie (or a row) to look inside it.</div>
        <div class="ftd-row" style="margin-top:8px"><b>Measure:</b>${MS.map((x) => `<button type="button" class="ftd-chip ${x[0] === st.m ? 'on' : ''}" data-m="${esc(x[0])}">${esc(x[1])}</button>`).join('')}</div>
        <div class="ftd-ov2">
          <div class="ftd-ovc"><div class="ftd-ovt">Whole month · 100%</div><div class="ftd-ovs">${ftFmt(allV, unit === 'L' ? 1 : 0)} ${esc(unit)} · all ${esc(PL[by] || gName(by).toLowerCase())}${same ? '' : ' (selected ones pulled out)'}</div><div class="ftd-ovp ${first ? 'spin' : ''}" id="ftd-p1"></div></div>
          <div class="ftd-ovarrow"><span>${same ? '=' : '→'}</span><small>${pTxt(selOfAll)}</small></div>
          <div class="ftd-ovc"><div class="ftd-ovt">Your selection · ${pTxt(selOfAll)} of the month</div><div class="ftd-ovs">${ftFmt(selV, unit === 'L' ? 1 : 0)} ${esc(unit)}</div><div class="ftd-ovp ${first ? 'spin' : ''}" id="ftd-p2" style="animation-delay:.12s"></div></div>
        </div>
        <div class="ftd-tw" style="margin-top:10px"><table class="ftd-t"><thead><tr><th>${esc(gName(by))}</th><th class="n">${esc(M[1])}</th><th class="n">% of selection</th><th class="n">% of whole month</th></tr></thead><tbody>
          ${full.map((x) => { const on = selKeys.has(x.k) && sel.some((y) => y.k === x.k); const sv = on ? (sel.find((y) => y.k === x.k) || {}).v : 0; return `<tr class="${on ? 'go' : 'off'}" data-k="${esc(x.k)}"><td><span class="dot" style="background:${col.get(x.k)}"></span>${esc(x.k)}${on || same ? '' : ' <span class="ftd-note" style="display:inline">· not selected</span>'}</td><td class="n">${ftFmt(on ? sv : x.v, unit === 'L' ? 1 : 0)}</td><td class="n">${on ? `<span class="bar" style="width:${Math.max(2, Math.round(pct(sv, selV) * 0.46))}px"></span>${pTxt(pct(sv, selV))}` : '—'}</td><td class="n"><b>${pTxt(pct(on ? sv : x.v, allV))}</b></td></tr>`; }).join('')}
          <tr class="tot"><td><b>Selection total</b></td><td class="n"><b>${ftFmt(selV, unit === 'L' ? 1 : 0)}</b></td><td class="n">100%</td><td class="n"><b>${pTxt(selOfAll)}</b></td></tr></tbody></table></div>`;
      host.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { st.m = b.dataset.m; paint(); }));
      host.querySelectorAll('tr.go[data-k]').forEach((tr) => (tr.onclick = () => { const k = tr.dataset.k; requestClose(); setTimeout(() => open(ctx, spec, k, sel.map((y) => y.k)), 60); }));
      if (!window.Plotly) return;
      const dark = document.documentElement.classList.contains('fh-dark'), line = dark ? '#141a2e' : '#fff', fc = dark ? '#e6e9ff' : '#1E2A6E';
      const lay = (txt) => ({ margin: { l: 6, r: 6, t: 6, b: 6 }, showlegend: false, paper_bgcolor: 'rgba(0,0,0,0)', annotations: [{ text: txt, showarrow: false, font: { size: 14, color: fc } }] });
      const cfg = { displayModeBar: false, responsive: true };
      const p1 = host.querySelector('#ftd-p1'), p2 = host.querySelector('#ftd-p2');
      Plotly.newPlot(p1, [{ type: 'pie', labels: full.map((x) => x.k), values: full.map((x) => x.v), hole: 0.5, sort: false, direction: 'clockwise', rotation: 0,
        pull: full.map((x) => (!same && selKeys.has(x.k) ? 0.07 : 0)), textinfo: 'percent', textposition: 'inside', insidetextorientation: 'horizontal',
        marker: { colors: full.map((x) => col.get(x.k)), line: { color: line, width: 2 } }, opacity: 1,
        customdata: full.map((x) => (same || selKeys.has(x.k) ? 'selected' : 'not selected')),
        hovertemplate: `<b>%{label}</b><br>%{value:,.0f} ${unit}<br><b>%{percent}</b> of the whole month<br>%{customdata}<extra></extra>` }], lay(`<b>100%</b><br><span style="font-size:10px">${esc(ftCompact(allV))} ${esc(unit)}</span>`), cfg).then(() => {
        if (!same) { const keep = full.map((x) => (selKeys.has(x.k) ? col.get(x.k) : (dark ? '#3a4266' : '#d9dde9'))); setTimeout(() => { try { Plotly.restyle(p1, { 'marker.colors': [keep] }); } catch (_e) {} }, first ? 700 : 0); }
      }).catch(() => {});
      Plotly.newPlot(p2, [{ type: 'pie', labels: sel.map((x) => x.k), values: sel.map((x) => x.v), hole: 0.5, sort: false, direction: 'clockwise',
        text: sel.map((x) => `<b>${pTxt(pct(x.v, selV))}</b>${same ? '' : `<br><span style="font-size:10px">${pTxt(pct(x.v, allV))} of all</span>`}`), textinfo: 'text', textposition: 'inside', insidetextorientation: 'horizontal',
        marker: { colors: sel.map((x) => col.get(x.k)), line: { color: line, width: 2 } },
        customdata: sel.map((x) => pTxt(pct(x.v, allV))),
        hovertemplate: `<b>%{label}</b><br>%{value:,.0f} ${unit}<br><b>%{percent}</b> of your selection<br><b>%{customdata}</b> of the whole month<br><i>Click to look inside</i><extra></extra>` }], lay(`<b>${pTxt(selOfAll)}</b><br><span style="font-size:10px">of the month</span>`), cfg).then(() => {
        p2.on('plotly_click', (ev) => { const pt = ev && ev.points && ev.points[0]; if (!pt) return; const x = sel[pt.pointNumber]; if (!x) return; requestClose(); setTimeout(() => open(ctx, spec, x.k, sel.map((y) => y.k)), 60); });
      }).catch(() => {});
      first = false;
    }
  }
  const requestClose = () => { if (typeof closeModal === 'function') closeModal(); };

  // ---------------------------------------------------------------- the pop-up
  function open(ctx, spec, key, names) {
    const by0 = ctx.by, isOthers = /^Others \(\d+\)$/.test(key) && !ctx.rows.some((r) => String(ftKey(r, by0)) === key);
    const named = new Set(names.filter((n) => n !== key));
    const slice = ctx.rows.filter((r) => { const k = String(ftKey(r, by0)); return isOthers ? !named.has(k) : k === key; });
    const MS = measures(ctx.vtypes);
    const st = { m: measureOf(spec.id, ctx.vtypes), path: [{ by: by0, key, rows: slice }], by: NEXT[by0] || 'region' };
    openModal(`<div id="ftd"></div>`);
    const host = document.getElementById('ftd'); if (!host) return;
    const modal = host.closest('.modal'); if (modal) modal.style.maxWidth = 'min(940px, 96vw)';
    paint();

    function paint() {
      const M = MS.find((x) => x[0] === st.m) || MS[0], f = M[3], unit = M[2];
      const cur = st.path[st.path.length - 1], used = new Set(st.path.map((p) => p.by));
      let avail = GROUPS.filter((g) => !used.has(g[0]));
      if (!avail.length) avail = GROUPS.filter((g) => g[0] !== cur.by);
      if (!avail.some((g) => g[0] === st.by)) st.by = (avail.find((g) => g[0] === NEXT[cur.by]) || avail[0])[0];
      const sliceV = f(cur.rows), chartV = f(ctx.rows), monthV = f(ctx.allM), topV = f(st.path[0].rows);
      const gm = new Map(); cur.rows.forEach((r) => { const k = String(ftKey(r, st.by)); let a = gm.get(k); if (!a) gm.set(k, a = []); a.push(r); });
      const list = [...gm.entries()].map(([k, rs]) => ({ k, rs, v: f(rs) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
      const max = list.length ? list[0].v : 0, canGo = avail.length > 1;
      const crumbs = st.path.map((p, i) => i === st.path.length - 1 ? `<span>${esc(p.key)}</span>` : `<button type="button" data-up="${i}">${esc(p.key)}</button><span class="sep">›</span>`).join('');
      const cols = (i) => FT_COLORS[i % FT_COLORS.length];
      host.innerHTML = `<div class="ftd-h">${crumbs}</div>
        <div class="ftd-note">${esc(gName(by0))} slice · ${esc(ctx.ml)} · ${esc(M[1])}${ctx.filtered ? ' · with your filters' : ''}</div>
        <div class="ftd-sum"><div><b>${ftFmt(sliceV)} ${esc(unit)}</b>${st.path.length > 1 ? `${esc(cur.key)}` : 'this slice'}</div>
          ${st.path.length > 1 ? `<div><b>${pTxt(pct(sliceV, topV))}</b>of ${esc(st.path[0].key)}</div>` : ''}
          <div><b>${pTxt(pct(sliceV, chartV))}</b>of the chart${ctx.filtered ? ' (selected)' : ''}</div>
          ${ctx.filtered || monthV !== chartV ? `<div><b>${pTxt(pct(sliceV, monthV))}</b>of all ${esc(ctx.ml)}</div>` : ''}
          <div><b>${list.length}</b>${list.length === 1 ? 'part' : 'parts'} by ${esc(gName(st.by).toLowerCase())}</div></div>
        <div class="ftd-row"><b>Show by:</b>${avail.map(([k, l]) => `<button type="button" class="ftd-chip ${k === st.by ? 'on' : ''}" data-by="${k}">${esc(l)}</button>`).join('')}</div>
        <div class="ftd-row"><b>Measure:</b>${MS.map((x) => `<button type="button" class="ftd-chip ${x[0] === st.m ? 'on' : ''}" data-m="${esc(x[0])}">${esc(x[1])}</button>`).join('')}</div>
        ${list.length ? `<div class="ftd-body"><div class="ftd-pie" id="ftd-pie"></div>
          <div class="ftd-tw"><table class="ftd-t"><thead><tr><th>${esc(gName(st.by))}</th><th class="n">${esc(M[1])}</th><th class="n">% of ${st.path.length > 1 ? esc(cur.key) : 'slice'}</th>${st.path.length > 1 ? `<th class="n">% of ${esc(st.path[0].key)}</th>` : ''}<th class="n">% of all ${esc(ctx.ml)}</th></tr></thead><tbody>
          ${list.map((x, i) => `<tr class="${canGo ? 'go' : ''}" data-k="${i}" title="${canGo ? 'Click to look inside' : ''}"><td><span class="dot" style="background:${i < 12 ? cols(i) : '#b7bdd3'}"></span>${esc(x.k)}</td><td class="n">${ftFmt(x.v, unit === 'L' ? 1 : 0)}</td><td class="n"><span class="bar" style="width:${Math.max(2, Math.round(x.v / (max || 1) * 46))}px"></span>${pTxt(pct(x.v, sliceV))}</td>${st.path.length > 1 ? `<td class="n">${pTxt(pct(x.v, topV))}</td>` : ''}<td class="n">${pTxt(pct(x.v, monthV))}</td></tr>`).join('')}
          </tbody></table></div></div>` : `<div class="empty-state"><p>Nothing to show for ${esc(M[1].toLowerCase())} here.</p></div>`}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center">${st.path.length > 1 ? '<button type="button" class="fv-btn ghost" id="ftd-back">‹ Back</button>' : ''}<button type="button" class="fv-btn ghost" id="ftd-csv">⬇ Download (CSV)</button><span class="ftd-note" style="margin:0">${canGo ? 'Click a row to look inside it.' : ''}</span></div>`;
      host.querySelectorAll('[data-by]').forEach((b) => (b.onclick = () => { st.by = b.dataset.by; paint(); }));
      host.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { st.m = b.dataset.m; paint(); }));
      host.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => { const i = +b.dataset.up; const p = st.path[i + 1]; st.path = st.path.slice(0, i + 1); st.by = p ? p.by : st.by; paint(); }));
      const back = host.querySelector('#ftd-back'); if (back) back.onclick = () => { const p = st.path.pop(); st.by = p.by; paint(); };
      if (canGo) host.querySelectorAll('tr[data-k]').forEach((tr) => (tr.onclick = () => { const x = list[+tr.dataset.k]; st.path.push({ by: st.by, key: x.k, rows: x.rs }); st.by = NEXT[st.by] || st.by; paint(); }));
      host.querySelector('#ftd-csv').onclick = () => {
        if (!list.length) { toast('Nothing to download'); return; }
        const pathTxt = st.path.map((p) => p.key).join(' > ');
        downloadCSV(`fuel-${String(pathTxt).replace(/[^\w]+/g, '-').slice(0, 40)}-${st.by}.csv`, toCSV(list.map((x) => ({ Month: ctx.ml, Inside: pathTxt, [gName(st.by)]: x.k, [M[1]]: Math.round(x.v * 100) / 100, '% of this part': Math.round(pct(x.v, sliceV) * 10) / 10, ['% of all ' + ctx.ml]: Math.round(pct(x.v, monthV) * 10) / 10 }))));
      };
      const pd = host.querySelector('#ftd-pie');
      if (pd && window.Plotly) {
        const top = list.slice(0, 12), rest = list.slice(12), vals = top.map((x) => x.v), labs = top.map((x) => x.k);
        if (rest.length) { vals.push(rest.reduce((a, x) => a + x.v, 0)); labs.push(`Others (${rest.length})`); }
        const dark = document.documentElement.classList.contains('fh-dark');
        Plotly.newPlot(pd, [{ type: 'pie', labels: labs, values: vals, hole: 0.55, sort: false, direction: 'clockwise', textinfo: 'percent', textposition: 'inside', insidetextorientation: 'horizontal',
          marker: { colors: labs.map((_, i) => (i < 12 ? cols(i) : '#b7bdd3')), line: { color: dark ? '#141a2e' : '#fff', width: 2 } },
          hovertemplate: `<b>%{label}</b><br>%{value:,.0f} ${unit}<br>%{percent} of ${esc(cur.key).replace(/%/g, '')}<extra></extra>` }],
          { margin: { l: 4, r: 4, t: 4, b: 4 }, showlegend: false, paper_bgcolor: 'rgba(0,0,0,0)', annotations: [{ text: `<b>${ftCompact(sliceV)}</b><br><span style="font-size:10px">${esc(unit)}</span>`, showarrow: false, font: { size: 15, color: dark ? '#e6e9ff' : '#1E2A6E' } }] },
          { displayModeBar: false, responsive: true }).then(() => {
          pd.on('plotly_click', (ev) => { const p = ev && ev.points && ev.points[0]; if (!p || !canGo) return; const x = list[p.pointNumber]; if (!x || p.pointNumber >= 12) return; st.path.push({ by: st.by, key: x.k, rows: x.rs }); st.by = NEXT[st.by] || st.by; paint(); });
        }).catch(() => {});
      }
    }
  }
})();
