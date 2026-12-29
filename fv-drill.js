// fv-drill.js — v253 (29 Dec 2026) — Field Visits: "click a number → see the list" pop-ups, repeat issues, big charts
//  Used by the Executive Dashboard (fv-exec.js) and the Visit Report (app.js). READ ONLY — nothing is saved.
//  * FVD.visits(title, rows, issues)   → one line per VISIT (Area Incharge + date + type): riders checked, score, issues
//  * FVD.riders(title, list, tabs)     → one line per rider: team, checks, last visit, average score, issues
//  * FVD.issues(title, rows)           → one line per issue, with All / Open / Resolved
//  * FVD.repeats(issues)               → riders who got the SAME issue point on 2 or more different visit dates
//  * FVD.repeatPop(title, list)        → pop-up of those repeats
//  * FVD.chart(spec, tool)             → opens the large chart (Zoom, Move, +, −, Reset, Snapshot, CSV) like Fuel Trends
//  * FVD.tools()                       → the small toolbar for a chart card (Open large, Zoom, Move, Zoom in/out, Snapshot, CSV)
//  Every list pop-up has a search box and "⬇ Excel".
(function () {
  'use strict';
  if (window.FVD) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const N = (n) => Math.round(Number(n || 0) * 10) / 10;
  const fd = (iso) => { if (!iso) return '—'; const d = new Date(String(iso).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? String(iso) : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); };
  const sc = (a) => a === null || a === undefined || isNaN(a) ? '<span class="fvd-z">—</span>' : `<b style="color:${a >= 90 ? '#1E8A5A' : a >= 75 ? '#b9770e' : '#c0392b'}">${N(a)}%</b>`;
  const cp = (i) => i.checkpoint_text || i.cp_text || 'Other';
  const vKey = (v) => [v.submitted_by || v.submitted_by_name || '', v.visit_date, v.visit_type].join('|');

  function css() {
    if (document.getElementById('fvd-css')) return;
    const s = document.createElement('style'); s.id = 'fvd-css';
    s.textContent = `.fvd-ov{position:fixed;inset:0;z-index:99000;background:rgba(15,20,50,.45);display:flex;align-items:center;justify-content:center;padding:14px}
.fvd-pop{background:#fff;color:#1b1f3b;border-radius:18px;width:min(1150px,100%);max-height:90vh;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,0,0,.3);overflow:hidden}
.fvd-hd{padding:14px 18px 10px;border-bottom:1px solid #e8ebf5}.fvd-hd h2{margin:0;font-size:18px;color:#1E2A6E;padding-right:30px}.fvd-hd p{margin:3px 0 0;font-size:12.5px;color:#5b6290}
.fvd-x{float:right;border:0;background:transparent;font-size:22px;cursor:pointer;color:#1E2A6E;line-height:1}
.fvd-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}.fvd-bar input{flex:1 1 220px;border:1px solid #d6dbec;border-radius:999px;padding:7px 14px;font:inherit;font-size:13px}
.fvd-tab{border:1px solid #d6dbec;background:#fff;color:#1E2A6E;border-radius:999px;padding:5px 11px;font:600 12.5px system-ui;cursor:pointer}.fvd-tab.on{background:#1E2A6E;color:#fff;border-color:#1E2A6E}
.fvd-btn{border:1px solid #d6dbec;background:#fff;color:#1E2A6E;border-radius:999px;padding:5px 12px;font:600 12.5px system-ui;cursor:pointer;white-space:nowrap}.fvd-btn.pri{background:#1E2A6E;color:#fff;border-color:#1E2A6E}
.fvd-n{font-size:12px;color:#5b6290;white-space:nowrap}
.fvd-body{overflow:auto;padding:10px 18px 16px}
.fvd-t{width:100%;border-collapse:collapse;font-size:13px}.fvd-t th{position:sticky;top:0;background:#f3f5fb;color:#4a5180;font-size:11.5px;text-transform:uppercase;letter-spacing:.03em;text-align:left;padding:8px;z-index:1}
.fvd-t td{padding:8px;border-top:1px solid #eef0f7;vertical-align:top}.fvd-t td.c,.fvd-t th.c{text-align:center}.fvd-t tr:hover td{background:#fafbff}
.fvd-z{color:#9aa1bb}.fvd-s{font-size:11.5px;color:#6a7397}.fvd-pill{display:inline-block;border-radius:999px;padding:1px 8px;font-size:11.5px;font-weight:700}.fvd-pill.o{background:#fdecea;color:#b3261e}.fvd-pill.r{background:#e6f4ea;color:#1e7e34}
.fvd-rec{margin:6px 0 12px;padding:10px 12px;border-radius:12px;background:#f6f8fd;border:1px solid #e3e7f2;font-size:13px;line-height:1.5}.fvd-rec ul{margin:6px 0 0;padding-left:18px}
.fvd-acts{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 12px}
.fvd-tools{display:inline-flex;gap:4px;flex-wrap:wrap}.fvd-tools button{border:1px solid #e0e4f0;background:#fff;border-radius:8px;min-width:28px;height:26px;padding:0 6px;cursor:pointer;color:#46506e;font-size:12px}
.fvd-tools button:hover{background:#f3f5fb;color:#1E2A6E}
.fvd-dl{cursor:pointer;border-radius:6px;transition:background .15s}.fvd-dl:hover{background:rgba(30,42,110,.08);outline:1px dashed rgba(30,42,110,.35);outline-offset:2px}
.fvd-click{cursor:pointer}.fvd-click:hover{box-shadow:0 8px 22px rgba(30,42,110,.16)!important;transform:translateY(-1px)}
html.fh-dark .fvd-pop{background:#141a3f;color:#e8ebff}html.fh-dark .fvd-hd{border-color:#2c3672}html.fh-dark .fvd-t th{background:#1b2350;color:#c9d2ff}html.fh-dark .fvd-t td{border-color:#2c3672}
html.fh-dark .fvd-t tr:hover td{background:#1b2350}html.fh-dark .fvd-tab,html.fh-dark .fvd-btn,html.fh-dark .fvd-bar input,html.fh-dark .fvd-tools button{background:#1b2350;color:#e8ebff;border-color:#2c3672}
html.fh-dark .fvd-tab.on,html.fh-dark .fvd-btn.pri{background:#c9d2ff;color:#141a3f}html.fh-dark .fvd-rec{background:#1b2350;border-color:#2c3672}`;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- pop-up shell
  function pop(title, sub) {
    css();
    const ov = document.createElement('div'); ov.className = 'fvd-ov';
    ov.innerHTML = `<div class="fvd-pop" role="dialog" aria-label="${esc(title)}"><div class="fvd-hd"><button type="button" class="fvd-x" aria-label="Close">✕</button><h2>${esc(title)}</h2>${sub ? `<p>${sub}</p>` : ''}<div class="fvd-bar"></div></div><div class="fvd-body"></div></div>`;
    document.body.appendChild(ov);
    const close = () => { ov.remove(); document.removeEventListener('keydown', key, true); };
    const key = (e) => { if (e.key === 'Escape' && document.querySelectorAll('.fvd-ov').length && document.querySelectorAll('.fvd-ov')[document.querySelectorAll('.fvd-ov').length - 1] === ov && !document.getElementById('ft-big')) { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', key, true);
    ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('.fvd-x')) close(); });
    return { ov, bar: ov.querySelector('.fvd-bar'), body: ov.querySelector('.fvd-body'), close };
  }

  // list with search + tabs + Excel. cols: [{h, c(row)→html, x(row)→excel value, cls}]
  function table(P, rows, cols, opt) {
    opt = opt || {};
    const st = { q: '', tab: 0 };
    const tabs = opt.tabs || [];
    P.bar.innerHTML = `<input type="search" placeholder="🔍 Search name, Employee ID, team, issue…">${tabs.map(([l], i) => `<button type="button" class="fvd-tab${i === 0 ? ' on' : ''}" data-t="${i}">${esc(l)}</button>`).join('')}<span class="fvd-n"></span><button type="button" class="fvd-btn" data-xl>⬇ Excel</button>`;
    const shown = () => { const q = st.q.trim().toLowerCase(); const f = tabs[st.tab] ? tabs[st.tab][1] : null; return rows.filter((r) => (!f || f(r)) && (!q || (r.__t || (r.__t = cols.map((c) => String(c.x ? c.x(r) : '')).join(' ').toLowerCase())).includes(q))); };
    const paint = () => {
      const list = shown();
      P.bar.querySelector('.fvd-n').textContent = list.length === rows.length ? `${rows.length} shown` : `${list.length} of ${rows.length} shown`;
      P.body.querySelector('.fvd-list').innerHTML = list.length ? `<table class="fvd-t"><thead><tr>${cols.map((c) => `<th class="${c.cls || ''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${list.slice(0, 1500).map((r) => `<tr>${cols.map((c) => `<td class="${c.cls || ''}">${c.c(r)}</td>`).join('')}</tr>`).join('')}</tbody></table>${list.length > 1500 ? '<p class="fvd-s">Showing the first 1,500 — download Excel for all.</p>' : ''}` : '<p class="fvd-s" style="padding:20px;text-align:center">Nothing to show.</p>';
    };
    if (!P.body.querySelector('.fvd-list')) P.body.insertAdjacentHTML('beforeend', '<div class="fvd-list"></div>');
    P.bar.querySelector('input').oninput = (e) => { st.q = e.target.value; paint(); };
    P.bar.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { st.tab = +b.dataset.t; P.bar.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); paint(); }));
    P.bar.querySelector('[data-xl]').onclick = () => xl(opt.file || 'field-visits', shown().map((r) => Object.fromEntries(cols.filter((c) => c.x).map((c) => [c.h, c.x(r)]))));
    paint();
  }
  async function xl(name, rows) {
    if (!rows.length) { try { toast('Nothing to download'); } catch (_e) {} return; }
    const file = `${name}-${new Date().toISOString().slice(0, 10)}`;
    try { await ensureXLSX(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'List'); await fhSaveXlsx(wb, file + '.xlsx'); }
    catch (_e) { try { downloadCSV(file + '.csv', toCSV(rows)); } catch (_e2) {} }
  }

  // ---------------------------------------------------------------- the three lists
  function visits(title, rows, issues, sub) {
    const byV = new Map();
    rows.forEach((v) => { const k = vKey(v); if (!byV.has(k)) byV.set(k, { date: v.visit_date, ai: v.submitted_by_name || '—', type: v.visit_type === 'Onsite' ? 'On-site' : 'Online', rows: [], ids: new Set() }); const o = byV.get(k); o.rows.push(v); o.ids.add(v.id); });
    const list = [...byV.values()].map((o) => { const is = (issues || []).filter((i) => o.ids.has(i.visit_id)); return Object.assign(o, { team: [...new Set(o.rows.map((r) => r.region_name).filter(Boolean))].join(', '), n: o.rows.length, avg: o.rows.reduce((s, r) => s + Number(r.score || 0), 0) / o.rows.length, it: is.length, op: is.filter((i) => i.status === 'open').length, names: o.rows.map((r) => r.rider_name).filter(Boolean) }); })
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    const P = pop(title, sub || `${list.length} visit${list.length === 1 ? '' : 's'} · ${rows.length} rider check${rows.length === 1 ? '' : 's'}. One visit = one Area Incharge on one date (any number of riders).`);
    table(P, list, [
      { h: 'Date', c: (o) => esc(fd(o.date)), x: (o) => o.date },
      { h: 'Area Incharge', c: (o) => `<b>${esc(o.ai)}</b>`, x: (o) => o.ai },
      { h: 'Type', c: (o) => esc(o.type), x: (o) => o.type },
      { h: 'Team', c: (o) => esc(o.team || '—'), x: (o) => o.team },
      { h: 'Riders checked', c: (o) => `<b>${o.n}</b><div class="fvd-s">${esc(o.names.slice(0, 6).join(', '))}${o.names.length > 6 ? ' …' : ''}</div>`, x: (o) => o.names.join(', ') },
      { h: 'Avg score', c: (o) => sc(o.avg), x: (o) => N(o.avg), cls: 'c' },
      { h: 'Issues', c: (o) => o.it ? `<b style="color:#c0392b">${o.it}</b>${o.op ? `<div class="fvd-s">${o.op} open</div>` : ''}` : '<span class="fvd-z">0</span>', x: (o) => o.it, cls: 'c' }
    ], { file: 'field-visits-visits', tabs: [['All'], ['On-site', (o) => o.type === 'On-site'], ['Online', (o) => o.type === 'Online'], ['With issues', (o) => o.it > 0]] });
    return P;
  }
  // list items: { id, name, emp, team, checks, last, avg, it, op, flag (true/false for the tabs), note }
  function riders(title, list, opt) {
    opt = opt || {};
    const P = pop(title, opt.sub || `${list.length} rider${list.length === 1 ? '' : 's'}`);
    table(P, list, [
      { h: 'Rider', c: (r) => `<b>${esc(r.name || '—')}</b> <span class="fvd-s">${esc(r.emp || '')}</span>${r.note ? `<div class="fvd-s">${esc(r.note)}</div>` : ''}`, x: (r) => r.name },
      { h: 'Employee ID', c: (r) => esc(r.emp || ''), x: (r) => r.emp || '' },
      { h: 'Team', c: (r) => esc(r.team || '—'), x: (r) => r.team || '' },
      { h: 'Checks', c: (r) => r.checks ? `<b>${r.checks}</b>` : '<span class="fvd-z">0</span>', x: (r) => r.checks || 0, cls: 'c' },
      { h: 'Last visit', c: (r) => r.last ? esc(fd(r.last)) : '<span class="fvd-pill o">never</span>', x: (r) => r.last || 'never' },
      { h: 'Avg score', c: (r) => sc(r.avg), x: (r) => r.avg == null ? '' : N(r.avg), cls: 'c' },
      { h: 'Issues', c: (r) => r.it ? `<b style="color:#c0392b">${r.it}</b>${r.op ? `<div class="fvd-s">${r.op} open</div>` : ''}` : '<span class="fvd-z">0</span>', x: (r) => r.it || 0, cls: 'c' }
    ], { file: opt.file || 'field-visits-riders', tabs: opt.tabs });
    return P;
  }
  function issues(title, rows, sub) {
    const list = rows.slice().sort((a, b) => (a.visit_date < b.visit_date ? 1 : a.visit_date > b.visit_date ? -1 : 0));
    const op = list.filter((i) => i.status === 'open').length;
    const P = pop(title, sub || `${list.length} issue${list.length === 1 ? '' : 's'} · ${op} still open · ${list.length - op} resolved`);
    table(P, list, [
      { h: 'Visit date', c: (i) => esc(fd(i.visit_date)), x: (i) => i.visit_date },
      { h: 'Rider', c: (i) => `<b>${esc(i.rider_name || '—')}</b> <span class="fvd-s">${esc(i.rider_employee_id || '')}</span>`, x: (i) => i.rider_name },
      { h: 'Team', c: (i) => esc(i.region_name || '—'), x: (i) => i.region_name || '' },
      { h: 'Issue point', c: (i) => esc(cp(i)), x: (i) => cp(i) },
      { h: 'Observed', c: (i) => esc(i.observation || i.note || ''), x: (i) => i.observation || i.note || '' },
      { h: 'Status', c: (i) => i.status === 'open' ? '<span class="fvd-pill o">Open</span>' : '<span class="fvd-pill r">Resolved</span>', x: (i) => i.status === 'open' ? 'Open' : 'Resolved' },
      { h: 'Resolved', c: (i) => i.resolved_at ? esc(fd(i.resolved_at)) : '<span class="fvd-z">—</span>', x: (i) => i.resolved_at ? String(i.resolved_at).slice(0, 10) : '' }
    ], { file: 'field-visits-issues', tabs: [['All'], ['Open', (i) => i.status === 'open'], ['Resolved', (i) => i.status !== 'open']] });
    return P;
  }

  // ---------------------------------------------------------------- repeat issues: same rider + same point on 2+ visit dates
  function repeats(iss) {
    const m = new Map();
    (iss || []).forEach((i) => { const k = (i.rider_id || i.rider_name) + '|' + cp(i); if (!m.has(k)) m.set(k, { name: i.rider_name, emp: i.rider_employee_id, team: i.region_name, point: cp(i), dates: new Set(), op: 0, rows: [] }); const o = m.get(k); o.dates.add(i.visit_date); o.rows.push(i); if (i.status === 'open') o.op++; });
    return [...m.values()].filter((o) => o.dates.size >= 2).map((o) => Object.assign(o, { times: o.dates.size, ds: [...o.dates].sort(), last: [...o.dates].sort().pop() })).sort((a, b) => b.times - a.times || (a.last < b.last ? 1 : -1));
  }
  function repeatPop(title, list) {
    const P = pop(title, `${list.length} rider / issue pair${list.length === 1 ? '' : 's'}: the same issue point was found on 2 or more different visits. Talk to the rider about the point, check supplies, then re-check.`);
    table(P, list, [
      { h: 'Rider', c: (o) => `<b>${esc(o.name || '—')}</b> <span class="fvd-s">${esc(o.emp || '')}</span>`, x: (o) => o.name },
      { h: 'Team', c: (o) => esc(o.team || '—'), x: (o) => o.team || '' },
      { h: 'Same issue', c: (o) => `<b>${esc(o.point)}</b>`, x: (o) => o.point },
      { h: 'Times', c: (o) => `<b style="color:#c0392b">${o.times}×</b>`, x: (o) => o.times, cls: 'c' },
      { h: 'Visit dates', c: (o) => `<span class="fvd-s">${o.ds.map(fd).join(' · ')}</span>`, x: (o) => o.ds.join(', ') },
      { h: 'Still open', c: (o) => o.op ? `<span class="fvd-pill o">${o.op} open</span>` : '<span class="fvd-pill r">all resolved</span>', x: (o) => o.op }
    ], { file: 'field-visits-repeat-issues', tabs: [['All'], ['3 times or more', (o) => o.times >= 3], ['Still open', (o) => o.op > 0]] });
    return P;
  }

  // ---------------------------------------------------------------- charts: same large view as Fuel Trends
  // spec: { id, title, labels, series:[{name,color,values}], type:'bar'|'line', stack, suffix, max }
  function plotSpec(s) {
    const isLine = s.type === 'line';
    const traces = s.series.map((x) => isLine
      ? { type: 'scatter', mode: 'lines+markers+text', name: x.name, x: s.labels, y: x.values.map((v) => (v === 0 && s.gaps ? null : v)), line: { color: x.color, width: 2.5, shape: 'spline' }, marker: { color: x.color, size: 7 }, text: x.values.map((v) => (v ? N(v) + (s.suffix || '') : '')), textposition: 'top center', connectgaps: true }
      : { type: 'bar', name: x.name, x: s.labels, y: x.values, marker: { color: x.colors || x.color }, text: x.values.map((v) => (v ? N(v) + (s.suffix || '') : '')), textposition: s.stack ? 'inside' : 'outside' });
    const csv = s.labels.map((l, i) => Object.assign({ Period: l }, Object.fromEntries(s.series.map((x) => [x.name, x.values[i] == null ? '' : x.values[i]]))));
    return { id: s.id || 'field-visits-chart', title: s.title, traces, layout: Object.assign({ barmode: s.stack ? 'stack' : 'group', showlegend: s.series.length > 1 }, s.max ? { yaxis: { range: [0, s.max], ticksuffix: s.suffix || '' } } : {}), csv };
  }
  async function chart(s, tool) {
    if (typeof ftBigView !== 'function') { try { toast('Chart view is not available'); } catch (_e) {} return; }
    try { await ftBigView(plotSpec(s), tool || 'view'); } catch (e) { try { toast('Could not open the chart: ' + (e.message || e)); } catch (_e) {} }
  }
  const tools = (key) => `<span class="fvd-tools" data-fvdt="${esc(key)}"><button type="button" data-tool="view" title="Open large">⛶</button><button type="button" data-tool="zoom" title="Zoom — drag a box (opens large)">🔍</button><button type="button" data-tool="pan" title="Move (opens large)">✋</button><button type="button" data-tool="in" title="Zoom in (opens large)">＋</button><button type="button" data-tool="out" title="Zoom out (opens large)">－</button><button type="button" data-tool="png" title="Snapshot (PNG picture)">📷</button><button type="button" data-tool="csv" title="Download the numbers (CSV)">CSV</button></span>`;
  // bind every toolbar inside root; getSpec(key) → spec
  function bindTools(root, getSpec) {
    root.querySelectorAll('[data-fvdt]').forEach((bar) => bar.querySelectorAll('[data-tool]').forEach((b) => (b.onclick = async (e) => {
      e.stopPropagation(); const s = getSpec(bar.dataset.fvdt); if (!s) return; const t = b.dataset.tool;
      if (t === 'csv') { const p = plotSpec(s); try { downloadCSV(p.id + '.csv', toCSV(p.csv)); } catch (_e) {} return; }
      if (t === 'png') { await chart(s, 'view'); setTimeout(() => { const x = document.querySelector('#ft-big [data-bt=png]'); if (x) x.click(); }, 700); return; }
      chart(s, t);
    })));
  }

  window.FVD = { visits, riders, issues, repeats, repeatPop, chart, tools, bindTools, plotSpec, pop, table, xl, esc, fd, sc };
})();
