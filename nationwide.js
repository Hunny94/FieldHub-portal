// nationwide.js — v226 (24 Dec 2026) — "Nationwide Riders"
// The Super Admin keeps a list of riders of the whole country (also people without a portal login).
//   * Add one by one or from Excel into a DRAFT (the file is never stored), check it, then "✅ Finalize & push".
//   * Only finalized riders count. Coverage = who holds a POS / barcode printer / e-bike (matched by Employee ID).
//   * A small "🌐 Nationwide" strip shows on the POS, Barcode and E-Bike dashboards.
// Needs migration_109. For now: add only (change / transfer / reconcile come later).
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const isSA = () => { try { return isSuperAdmin(); } catch (_e) { return false; } };
  const canRead = () => { try { const r = state.profile && state.profile.role; return isSA() || r === 'inventory_coordinator' || (typeof hasPermission === 'function' && hasPermission('devices_manage')); } catch (_e) { return false; } };
  const pct = (a, b) => (b ? Math.round(a / b * 1000) / 10 : 0);
  const N = { tools: null, at: 0, tab: 'cov', q: '', reg: '' };
  const COLS = [['employee_id', 'Employee ID', true], ['full_name', 'Name', true], ['mobile', 'Mobile'], ['region', 'Region'], ['city', 'City'], ['centre', 'Centre / Location'], ['category', 'Category'], ['designation', 'Designation'], ['joined_on', 'Joining date']];
  const ALIAS = { 'employee id': 'employee_id', 'emp id': 'employee_id', 'employee no': 'employee_id', 'id': 'employee_id', 'name': 'full_name', 'rider name': 'full_name', 'full name': 'full_name', 'mobile': 'mobile', 'phone': 'mobile', 'mobile no': 'mobile', 'region': 'region', 'region name': 'region', 'city': 'city', 'sub region': 'city', 'centre': 'centre', 'center': 'centre', 'location': 'centre', 'centre / location': 'centre', 'category': 'category', 'designation': 'designation', 'joining date': 'joined_on', 'joined on': 'joined_on', 'date of joining': 'joined_on', 'doj': 'joined_on' };

  // ---- menu
  try {
    NAV_LABEL.nw_riders = 'Nationwide Riders';
    // v227: under People, right after Team (profiles)
    const g = NAV_GROUPS.find((x) => x.id === 'g_people'); if (g && !g.items.includes('nw_riders')) { const i = g.items.indexOf('team'); g.items.splice(i >= 0 ? i + 1 : 0, 0, 'nw_riders'); }
    if (typeof NAV_ICON_DEFAULT === 'object') NAV_ICON_DEFAULT.nw_riders = 'svg:users';
  } catch (_e) {}
  window.FH_NAV_HOOKS = window.FH_NAV_HOOKS || [];
  window.FH_NAV_HOOKS.push(() => (state && state.profile && canRead() ? ['nw_riders'] : []));
  window.FH_VIEWS = window.FH_VIEWS || {};
  window.FH_VIEWS.nw_riders = (main) => page(main);

  async function loadTools(force) {
    if (!force && N.tools && Date.now() - N.at < 300000) return N.tools;
    const { data, error } = await sb.rpc('fh_nw_tools');
    if (error) throw new Error(/fh_nw_tools|function/i.test(error.message || '') && /not find|does not exist/i.test(error.message || '') ? 'Run migration_109.sql in Supabase first.' : error.message);
    N.tools = data || []; N.at = Date.now(); return N.tools;
  }
  // v227: approved headcount per region / city (city '' = whole region)
  async function loadApproved() { try { const { data, error } = await sb.from('fh_nw_approved').select('region, city, approved'); return error ? null : (data || []); } catch (_e) { return null; } }
  const K = (v) => String(v || '').trim().toLowerCase();
  function apprMaps(appr) {
    const reg = new Map(), city = new Map();
    (appr || []).forEach((a) => { if (!K(a.city)) reg.set(K(a.region), +a.approved || 0); else city.set(K(a.region) + '|' + K(a.city), +a.approved || 0); });
    return { reg, city };
  }
  function summary(list) {
    const t = { riders: list.length, pos: 0, prn: 0, eb: 0 };
    list.forEach((r) => { if (r.pos_sn) t.pos++; if (r.printer_sn) t.prn++; if (r.ebike_reg) t.eb++; });
    return t;
  }
  function byRegion(list, appr) {
    const m = new Map(), A = apprMaps(appr);
    const blank = (region, city) => ({ region, city, riders: 0, pos: 0, prn: 0, eb: 0, approved: null, cities: new Set(), sub: new Map() });
    const add = (o, r) => { o.riders++; if (r.pos_sn) o.pos++; if (r.printer_sn) o.prn++; if (r.ebike_reg) o.eb++; };
    list.forEach((r) => { const k = r.region || '(no region)'; let o = m.get(K(k)); if (!o) m.set(K(k), o = blank(k)); add(o, r); if (r.city) o.cities.add(r.city);
      const ck = K(r.city || '(no city)'); let c = o.sub.get(ck); if (!c) o.sub.set(ck, c = blank(k, r.city || '(no city)')); add(c, r); });
    (appr || []).forEach((a) => { const rk = K(a.region); if (!m.has(rk)) m.set(rk, blank(a.region)); const o = m.get(rk); if (K(a.city) && !o.sub.has(K(a.city))) o.sub.set(K(a.city), blank(a.region, a.city)); });
    m.forEach((o, rk) => {
      o.sub.forEach((c, ck) => { c.approved = A.city.has(rk + '|' + ck) ? A.city.get(rk + '|' + ck) : null; });
      const subs = [...o.sub.values()].filter((c) => c.approved != null);
      o.approved = A.reg.has(rk) ? A.reg.get(rk) : subs.length ? subs.reduce((t, c) => t + c.approved, 0) : null;
      o.subList = [...o.sub.values()].sort((a, b) => b.riders - a.riders || String(a.city).localeCompare(String(b.city)));
    });
    return [...m.values()].sort((a, b) => (b.approved || b.riders) - (a.approved || a.riders));
  }
  const pend = (o) => (o.approved == null ? null : Math.max(0, o.approved - o.riders));

  function css() {
    if (document.getElementById('nw-css')) return;
    const st = document.createElement('style'); st.id = 'nw-css';
    st.textContent = `
.nw-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:0 0 12px}
.nw-k>div{background:#fff;border:1px solid #e3e7f3;border-radius:14px;padding:12px 14px}.nw-k b{display:block;font-size:22px;color:#1E2A6E}.nw-k small{color:#6b7392;font-size:12px}
.nw-k .bar{height:6px;border:0;padding:0;border-radius:3px;background:#eef1f8;margin-top:6px;overflow:hidden}.nw-k .bar i{display:block;height:100%;background:linear-gradient(90deg,#4a5bd0,#1E2A6E)}
.nw-draft{border:1.5px dashed #e0a020;background:#fffaf0;border-radius:14px;padding:12px 14px;margin:0 0 12px}
.nw-draft h4{margin:0 0 4px;color:#8a5a00}
.nw-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}
.nw-tabs button{border:1px solid #d6dbec;background:#fff;color:#33406e;border-radius:999px;padding:7px 14px;font:inherit;font-size:13px;cursor:pointer}.nw-tabs button.on{background:#1E2A6E;border-color:#1E2A6E;color:#fff}
.nw-tw{max-height:calc(100vh - 360px);min-height:200px;overflow:auto;border:1px solid #e6e9f3;border-radius:12px;background:#fff}
.nw-t{width:100%;border-collapse:collapse;font-size:13px}.nw-t th{position:sticky;top:0;background:#f3f5fb;color:#5a6385;text-align:left;padding:8px 10px;font-weight:600;z-index:1}
.nw-t td{padding:7px 10px;border-top:1px solid #eef0f6}.nw-t .n{text-align:right;white-space:nowrap}
.nw-p{display:inline-block;min-width:46px;text-align:center;border-radius:999px;padding:2px 8px;font-size:12px;font-weight:700}
.nw-p.lo{background:#ffe3e0;color:#b3261e}.nw-p.mid{background:#fff1d6;color:#a35a00}.nw-p.hi{background:#e3f4ea;color:#1f7a45}
.nw-t tr.nw-city td{background:#fafbfe;font-size:12.5px}.nw-t tr.nw-reg:hover td{background:#f4f6ff}html.fh-dark .nw-t tr.nw-city td{background:#141a30}html.fh-dark .nw-t tr.nw-reg:hover td{background:#1d2547}
.nw-yes{color:#1f7a45;font-weight:600}.nw-no{color:#c0392b}
.nw-strip{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:0 0 12px;padding:10px 14px;border-radius:12px;background:linear-gradient(90deg,#1E2A6E,#3b4bb0);color:#fff;font-size:13px;box-shadow:0 6px 16px rgba(30,42,110,.2)}
.nw-strip b{font-size:14px}.nw-strip .sp{flex:1}.nw-strip a{color:#ffe08a;font-weight:700;cursor:pointer;text-decoration:none}
.nw-strip span.c{background:rgba(255,255,255,.14);border-radius:999px;padding:3px 10px}
html.fh-dark .nw-k>div,html.fh-dark .nw-tw{background:#161b30;border-color:#2e365a}html.fh-dark .nw-k b{color:#e6e9ff}html.fh-dark .nw-t th{background:#1f2540;color:#aab2d6}html.fh-dark .nw-t td{border-color:#262d4a}
html.fh-dark .nw-draft{background:#2a2414;border-color:#7a5a1a}html.fh-dark .nw-draft h4{color:#ffd27a}html.fh-dark .nw-tabs button{background:#1a2036;border-color:#343d63;color:#d5daf5}html.fh-dark .nw-tabs button.on{background:#4a5bd0;border-color:#4a5bd0}`;
    document.head.appendChild(st);
  }
  const pcell = (a, b) => { const p = pct(a, b); return `<span class="nw-p ${p < 40 ? 'lo' : p < 75 ? 'mid' : 'hi'}">${p}%</span>`; };

  async function page(main) {
    css();
    const top = document.getElementById('topbar-actions'); if (top) top.innerHTML = isSA() ? '<button class="btn outline" type="button" id="nw-tpl">⬇ Excel template</button>' : '';
    const tp = document.getElementById('nw-tpl'); if (tp) tp.onclick = template;
    main.innerHTML = '<div class="mono">Loading…</div>';
    let list, draft = null, draftRows = [], appr = [];
    try {
      list = await loadTools(true);
      appr = (await loadApproved()) || [];
      if (isSA()) {
        const b = await sb.from('fh_nw_batches').select('*').eq('status', 'draft').order('id', { ascending: false }).limit(1);
        draft = (b.data || [])[0] || null;
        if (draft) { const r = await sb.from('fh_nw_riders').select('*').eq('batch_id', draft.id).order('id', { ascending: false }).limit(5000); draftRows = r.data || []; }
      }
    } catch (e) { main.innerHTML = `<div class="card" style="border-left:4px solid #c0392b"><b>Could not load:</b> ${esc(e.message || e)}</div>`; return; }
    const T = summary(list), regs = byRegion(list, appr);
    T.approved = regs.reduce((t, r) => t + (r.approved || 0), 0); T.pending = regs.reduce((t, r) => t + (pend(r) || 0), 0);
    const kp = (label, a, b) => `<div><small>${label}</small><b>${b == null ? a.toLocaleString('en-US') : pct(a, b) + '%'}</b>${b == null ? '' : `<small>${a.toLocaleString('en-US')} of ${b.toLocaleString('en-US')} riders</small><div class="bar"><i style="width:${pct(a, b)}%"></i></div>`}</div>`;
    main.innerHTML = `
      <div class="nw-k">${kp('Approved headcount', T.approved)}${kp('Nationwide riders (finalized)', T.riders)}<div><small>Pending hiring</small><b style="color:${T.pending ? '#c0392b' : '#1f7a45'}">${T.pending.toLocaleString('en-US')}</b><small>${T.approved ? pct(T.riders, T.approved) + '% of approved filled' : 'set the approved headcount'}</small></div>${kp('POS coverage', T.pos, T.riders)}${kp('Barcode printer coverage', T.prn, T.riders)}${kp('E-bike coverage', T.eb, T.riders)}</div>
      ${isSA() ? `<div class="nw-draft"><h4>📝 Draft list ${draft ? `— ${draftRows.length} rider(s) waiting` : '— empty'}</h4>
        <p class="hint" style="margin:0 0 8px">Add riders here (one by one or from Excel). They do <b>not</b> count anywhere until you press <b>✅ Finalize & push</b> — then they show in POS, Barcode and E-Bike coverage.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="nw-add">+ Add a rider</button><button class="btn outline" type="button" id="nw-up">⬆ Upload Excel</button>
        ${draftRows.length ? `<button class="btn outline" type="button" id="nw-dview">👁 See the draft (${draftRows.length})</button><button class="btn" type="button" id="nw-fin" style="background:#1f7a45;border-color:#1f7a45">✅ Finalize & push ${draftRows.length} rider(s)</button>` : ''}</div></div>` : ''}
      <div class="nw-tabs"><button type="button" data-t="cov" class="${N.tab === 'cov' ? 'on' : ''}">📊 Coverage by region</button><button type="button" data-t="appr" class="${N.tab === 'appr' ? 'on' : ''}">🎯 Approved headcount</button><button type="button" data-t="list" class="${N.tab === 'list' ? 'on' : ''}">👥 Riders & their devices</button><button type="button" data-t="dl" class="${N.tab === 'dl' ? 'on' : ''}">⬇ Download reports</button></div>
      <div id="nw-body"></div>`;
    main.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { N.tab = b.dataset.t; main.querySelectorAll('[data-t]').forEach((x) => x.classList.toggle('on', x === b)); body(); }));
    const on = (id, fn) => { const el = main.querySelector('#' + id); if (el) el.onclick = fn; };
    on('nw-add', () => addOne(draft, () => page(main)));
    on('nw-up', () => upload(draft, () => page(main)));
    on('nw-dview', () => draftView(draft, draftRows, () => page(main)));
    on('nw-fin', async () => {
      const ok = await fhReview({ title: `Finalize & push ${draftRows.length} rider(s)?`, intro: 'After this they count in the nationwide coverage on the POS, Barcode and E-Bike pages. (Changing or removing finalized riders comes in a later version.)', groups: [{ head: 'Riders by region', rows: byRegion(draftRows).map((r) => ({ what: r.region, old: '', now: r.riders + ' rider(s)', kind: 'add' })) }], ok: `Yes, finalize ${draftRows.length}` });
      if (!ok) return;
      const { data, error } = await sb.rpc('fh_nw_finalize', { p_batch: draft.id });
      if (error) { say(error.message); return; }
      say(`${data} rider(s) finalized and pushed`); N.tools = null; page(main);
    });
    function body() {
      const host = main.querySelector('#nw-body');
      if (N.tab === 'appr') return apprTab(host, regs, appr, () => page(main));
      if (!list.length && !appr.length) { host.innerHTML = `<div class="card"><b>No finalized riders yet.</b> ${isSA() ? 'Add riders to the draft above, then press ✅ Finalize & push.' : 'The Super Admin has not added the nationwide list yet.'}</div>`; return; }
      if (N.tab === 'cov') {
        const row = (o, isCity) => { const pd = pend(o); return `<tr class="${isCity ? 'nw-city' : 'nw-reg'}" ${isCity ? '' : `data-rg="${esc(o.region)}"`}><td>${isCity ? `<span style="padding-left:22px;color:#5a6385">${esc(o.city)}</span>` : `<b>${o.subList && o.subList.length ? (N.open && N.open.has(o.region) ? '▾ ' : '▸ ') : ''}${esc(o.region)}</b><div style="font-size:11.5px;color:#7a83a6">${o.subList ? o.subList.length : 0} ${o.subList && o.subList.length === 1 ? 'city' : 'cities'}</div>`}</td>
          <td class="n">${o.approved == null ? '<span style="color:#9aa1bb">—</span>' : o.approved}</td><td class="n">${o.riders}</td><td class="n">${pd == null ? '<span style="color:#9aa1bb">—</span>' : pd ? `<b style="color:#c0392b">${pd}</b>` : '<span style="color:#1f7a45">0</span>'}</td>
          <td class="n">${o.pos}</td><td class="n">${pcell(o.pos, o.riders)}</td><td class="n">${o.prn}</td><td class="n">${pcell(o.prn, o.riders)}</td><td class="n">${o.eb}</td><td class="n">${pcell(o.eb, o.riders)}</td></tr>`; };
        N.open = N.open || new Set();
        host.innerHTML = `<div style="display:flex;gap:8px;align-items:center;margin:0 0 8px"><span class="hint" style="margin:0;flex:1">Click a region to see its cities. Pending hiring = approved − riders on the list.</span><button class="btn small outline" type="button" id="nw-ex">${N.open.size ? 'Close all' : 'Open all cities'}</button></div>
          <div class="nw-tw"><table class="nw-t"><thead><tr><th>Region / City</th><th class="n">Approved</th><th class="n">Riders</th><th class="n">Pending hiring</th><th class="n">With POS</th><th class="n">POS %</th><th class="n">With printer</th><th class="n">Printer %</th><th class="n">With e-bike</th><th class="n">E-bike %</th></tr></thead><tbody>
          ${regs.map((r) => row(r) + (N.open.has(r.region) ? r.subList.map((c) => row(c, true)).join('') : '')).join('')}</tbody>
          <tfoot><tr><td><b>Total</b></td><td class="n"><b>${T.approved || '—'}</b></td><td class="n"><b>${T.riders}</b></td><td class="n"><b style="color:${T.pending ? '#c0392b' : '#1f7a45'}">${T.pending}</b></td><td class="n"><b>${T.pos}</b></td><td class="n">${pcell(T.pos, T.riders)}</td><td class="n"><b>${T.prn}</b></td><td class="n">${pcell(T.prn, T.riders)}</td><td class="n"><b>${T.eb}</b></td><td class="n">${pcell(T.eb, T.riders)}</td></tr></tfoot></table></div>
          <p class="hint">Matched by Employee ID: a rider “has” a device when the POS machine, barcode printer or e-bike is issued to the same Employee ID. Set the approved numbers in 🎯 Approved headcount.</p>`;
        host.querySelectorAll('tr[data-rg]').forEach((tr) => { tr.style.cursor = 'pointer'; tr.onclick = () => { const k = tr.dataset.rg; N.open.has(k) ? N.open.delete(k) : N.open.add(k); body(); }; });
        host.querySelector('#nw-ex').onclick = () => { if (N.open.size) N.open.clear(); else regs.forEach((r) => N.open.add(r.region)); body(); };
      } else if (N.tab === 'list') {
        const regOpts = '<option value="">All regions</option>' + regs.map((r) => `<option ${N.reg === r.region ? 'selected' : ''}>${esc(r.region)}</option>`).join('');
        host.innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px"><select id="nw-reg">${regOpts}</select><input id="nw-q" type="search" placeholder="Search name, Employee ID, city…" value="${esc(N.q)}" style="flex:1;min-width:220px"></div><div id="nw-lt"></div>`;
        const draw = () => {
          const q = N.q.toLowerCase(), rows = list.filter((r) => (!N.reg || (r.region || '(no region)') === N.reg) && (!q || [r.full_name, r.employee_id, r.city, r.centre, r.mobile].join(' ').toLowerCase().includes(q)));
          host.querySelector('#nw-lt').innerHTML = `<div class="hint" style="margin:0 0 6px">${rows.length} rider(s)</div><div class="nw-tw"><table class="nw-t"><thead><tr><th>Name</th><th>Employee ID</th><th>Region</th><th>City</th><th>Centre</th><th>POS</th><th>Barcode printer</th><th>E-bike</th></tr></thead><tbody>
            ${rows.slice(0, 1500).map((r) => `<tr><td>${esc(r.full_name)}</td><td>${esc(r.employee_id)}</td><td>${esc(r.region || '')}</td><td>${esc(r.city || '')}</td><td>${esc(r.centre || '')}</td>${['pos_sn', 'printer_sn', 'ebike_reg'].map((k) => `<td>${r[k] ? `<span class="nw-yes">✓ ${esc(r[k])}</span>` : '<span class="nw-no">✗ none</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        };
        host.querySelector('#nw-reg').onchange = (e) => { N.reg = e.target.value; draw(); };
        host.querySelector('#nw-q').oninput = (e) => { N.q = e.target.value; draw(); };
        draw();
      } else {
        const reps = [['all', '📋 Full list with devices', () => true], ['nopos', '❌ Riders without a POS', (r) => !r.pos_sn], ['noprn', '❌ Riders without a barcode printer', (r) => !r.printer_sn], ['noeb', '❌ Riders without an e-bike', (r) => !r.ebike_reg], ['none', '⚠ Riders with none of the three', (r) => !r.pos_sn && !r.printer_sn && !r.ebike_reg], ['cov', '📊 Coverage by region & city (with approved and pending hiring)', null]];
        host.innerHTML = `<div class="card" style="padding:14px"><p class="hint" style="margin:0 0 10px">Excel files, made from the finalized list. Pick a region first if you want only that region.</p>
          <select id="nw-dreg" style="margin:0 0 10px"><option value="">All regions</option>${regs.map((r) => `<option>${esc(r.region)}</option>`).join('')}</select>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px">${reps.map(([k, l, f]) => `<button class="btn outline" type="button" data-dl="${k}" style="justify-content:flex-start">${l}${f ? ` <span class="hint" style="margin-left:auto">${list.filter(f).length}</span>` : ''}</button>`).join('')}</div></div>`;
        host.querySelectorAll('[data-dl]').forEach((b) => (b.onclick = async () => {
          const rg = host.querySelector('#nw-dreg').value, src = list.filter((r) => !rg || (r.region || '(no region)') === rg), rep = reps.find((x) => x[0] === b.dataset.dl);
          await ensureXLSX();
          const wb = XLSX.utils.book_new();
          if (rep[0] === 'cov') { const outR = []; byRegion(src, rg ? appr.filter((a) => K(a.region) === K(rg)) : appr).forEach((r) => [r, ...r.subList].forEach((o, i) => outR.push({ Region: r.region, City: i ? o.city : '(whole region)', Approved: o.approved == null ? '' : o.approved, Riders: o.riders, 'Pending hiring': pend(o) == null ? '' : pend(o), 'With POS': o.pos, 'POS %': pct(o.pos, o.riders), 'With printer': o.prn, 'Printer %': pct(o.prn, o.riders), 'With e-bike': o.eb, 'E-bike %': pct(o.eb, o.riders) }))); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(outR), 'Coverage'); }
          else XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(src.filter(rep[2]).map((r) => ({ 'Employee ID': r.employee_id, Name: r.full_name, Mobile: r.mobile || '', Region: r.region || '', City: r.city || '', Centre: r.centre || '', Category: r.category || '', Designation: r.designation || '', 'Joining date': r.joined_on || '', POS: r.pos_sn || '', 'Barcode printer': r.printer_sn || '', 'E-bike': r.ebike_reg || '' }))), 'Riders');
          XLSX.writeFile(wb, `nationwide-${rep[0]}${rg ? '-' + rg.replace(/\W+/g, '-') : ''}.xlsx`);
        }));
      }
    }
    body();
  }

  // v227: approved headcount per region / city — Super Admin edits, others view
  function apprTab(host, regs, appr, done) {
    const rows = [];
    regs.forEach((r) => { rows.push({ region: r.region, city: '', approved: (appr.find((a) => K(a.region) === K(r.region) && !K(a.city)) || {}).approved, riders: r.riders });
      r.subList.forEach((c) => { if (c.city === '(no city)') return; rows.push({ region: r.region, city: c.city, approved: c.approved, riders: c.riders }); }); });
    const ed = isSA();
    host.innerHTML = `<div class="card" style="padding:14px"><p class="hint" style="margin:0 0 10px">Approved = how many riders each region / city should have. <b>Whole region</b> rows are used for the region total; if a region has no whole-region number, its cities are added up. Pending hiring = approved − riders on the list.</p>
      ${ed ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px"><button class="btn outline" type="button" id="na-add">+ Add region / city</button><button class="btn outline" type="button" id="na-up">⬆ Upload Excel (Region, City, Approved)</button><button class="btn outline" type="button" id="na-tpl">⬇ Template</button><span style="flex:1"></span><button class="btn" type="button" id="na-save">💾 Save approved numbers</button></div>` : ''}
      <div class="nw-tw" style="max-height:60vh"><table class="nw-t"><thead><tr><th>Region</th><th>City</th><th class="n">Approved</th><th class="n">Riders now</th><th class="n">Pending hiring</th></tr></thead><tbody id="na-rows">
      ${rows.map((r, i) => `<tr><td>${r.city ? '' : `<b>${esc(r.region)}</b>`}</td><td>${r.city ? esc(r.city) : '<i style="color:#7a83a6">whole region</i>'}</td><td class="n">${ed ? `<input type="number" min="0" data-ai="${i}" value="${r.approved == null ? '' : r.approved}" style="width:90px;text-align:right">` : (r.approved == null ? '—' : r.approved)}</td><td class="n">${r.riders}</td><td class="n">${r.approved == null ? '—' : Math.max(0, r.approved - r.riders)}</td></tr>`).join('') || '<tr><td colspan="5" class="hint">Nothing yet — add a region / city or upload an Excel file.</td></tr>'}</tbody></table></div></div>`;
    if (!ed) return;
    const extra = [];
    const collect = () => { const out = []; host.querySelectorAll('[data-ai]').forEach((inp) => { const r = rows[+inp.dataset.ai]; if (inp.value.trim() !== '' || r.approved != null) out.push({ region: r.region, city: r.city, approved: inp.value.trim() === '' ? 0 : +inp.value }); }); return out.concat(extra); };
    const save = async (list) => {
      if (!list.length) { say('Nothing to save'); return; }
      const changed = list.filter((x) => { const o = appr.find((a) => K(a.region) === K(x.region) && K(a.city) === K(x.city)); return !o || +o.approved !== +x.approved; });
      if (!changed.length) { say('Nothing changed'); return; }
      const ok = await fhReview({ title: `Save ${changed.length} approved number(s)?`, intro: 'Pending hiring and the coverage page will use these numbers.', rows: changed.map((x) => { const o = appr.find((a) => K(a.region) === K(x.region) && K(a.city) === K(x.city)); return { what: x.region + (x.city ? ' · ' + x.city : ' (whole region)'), old: o ? o.approved : '', now: x.approved, kind: o ? '' : 'add' }; }), ok: 'Yes, save' });
      if (!ok) return;
      const { data, error } = await sb.rpc('fh_nw_approved_save', { p_rows: changed });
      if (error) { say(/fh_nw_approved_save/.test(error.message || '') && /not find|does not exist/i.test(error.message || '') ? 'Run migration_110.sql in Supabase first.' : error.message); return; }
      say(`${data} approved number(s) saved`); done();
    };
    host.querySelector('#na-save').onclick = () => save(collect());
    host.querySelector('#na-add').onclick = () => {
      openModal(`<h2>+ Add region / city</h2><div class="form-row"><label>Region *</label><input id="na-r" list="na-rl"><datalist id="na-rl">${regs.map((r) => `<option value="${esc(r.region)}">`).join('')}</datalist></div><div class="form-row"><label>City (empty = whole region)</label><input id="na-c"></div><div class="form-row"><label>Approved *</label><input id="na-n" type="number" min="0"></div><button class="btn-primary" type="button" id="na-go">Add</button>`);
      document.getElementById('na-go').onclick = () => { const r = document.getElementById('na-r').value.trim(), c = document.getElementById('na-c').value.trim(), n = document.getElementById('na-n').value.trim(); if (!r || n === '') { say('Region and approved number are needed'); return; } closeModal(); save([{ region: r, city: c, approved: +n }]); };
    };
    host.querySelector('#na-tpl').onclick = async () => { await ensureXLSX(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ Region: 'Karachi', City: '', Approved: 120 }, { Region: 'Karachi', City: 'Clifton', Approved: 30 }]), 'Approved'); XLSX.writeFile(wb, 'nationwide-approved-template.xlsx'); };
    host.querySelector('#na-up').onclick = () => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.csv';
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', raw: /\.csv$/i.test(f.name) }); const raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        const list = raw.map((r) => { const g = (n) => { const k = Object.keys(r).find((x) => x.trim().toLowerCase() === n); return k ? String(r[k]).trim() : ''; }; return { region: g('region'), city: g('city'), approved: g('approved') }; }).filter((x) => x.region && x.approved !== '' && !isNaN(+x.approved)).map((x) => Object.assign(x, { approved: Math.max(0, Math.round(+x.approved)) }));
        if (!list.length) { say('No rows found — the columns must be Region, City, Approved'); return; } save(list); } catch (e) { say('Could not read the file: ' + (e.message || e)); } };
      inp.click();
    };
  }

  async function template() {
    await ensureXLSX();
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([{ 'Employee ID': '12345', Name: 'Ali Khan', Mobile: '03001234567', Region: 'Karachi', City: 'Karachi South', 'Centre / Location': 'Clifton', Category: 'Home Sampling', Designation: 'Rider', 'Joining date': '2026-12-01' }]), 'Riders');
    XLSX.writeFile(wb, 'nationwide-riders-template.xlsx');
  }
  async function ensureDraft(draft) {
    if (draft) return draft;
    const { data, error } = await sb.from('fh_nw_batches').insert({ status: 'draft', name: 'Nationwide riders ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) }).select('*').single();
    if (error) throw error; return data;
  }
  const fmtDate = (v) => { if (v == null || v === '') return null; if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`; const s = String(v).trim(); let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : undefined; };
  async function existingIds() { const s = new Set(); let from = 0; for (;;) { const r = await sb.from('fh_nw_riders').select('employee_id').range(from, from + 999); if (r.error) throw r.error; (r.data || []).forEach((x) => s.add(String(x.employee_id).trim().toLowerCase())); if (!r.data || r.data.length < 1000) break; from += 1000; } return s; }

  function addOne(draft, done) {
    openModal(`<h2>+ Add a rider to the draft</h2><form id="nw-f">${COLS.map(([k, l, req]) => `<div class="form-row"><label>${l}${req ? ' *' : ''}</label><input id="nw-${k}" ${k === 'joined_on' ? 'type="date"' : ''} ${req ? 'required' : ''}></div>`).join('')}
      <button class="btn-primary" type="submit">Add to draft</button><p class="hint">It counts only after ✅ Finalize & push.</p></form>`);
    document.getElementById('nw-f').onsubmit = async (e) => {
      e.preventDefault();
      const rec = {}; COLS.forEach(([k]) => { const v = document.getElementById('nw-' + k).value.trim(); rec[k] = v || null; });
      try {
        const ids = await existingIds(); if (ids.has(rec.employee_id.toLowerCase())) { say('This Employee ID is already in the nationwide list'); return; }
        const d = await ensureDraft(draft); rec.batch_id = d.id;
        const { error } = await sb.from('fh_nw_riders').insert(rec); if (error) throw error;
        closeModal(); say('Added to the draft'); done();
      } catch (er) { say(/does not exist|relation/i.test(er.message || '') ? 'Run migration_109.sql in Supabase first.' : er.message); }
    };
  }
  function upload(draft, done) {
    openModal(`<h2>⬆ Upload nationwide riders (Excel)</h2><p class="hint">Columns: <b>Employee ID</b> and <b>Name</b> are required; Mobile, Region, City, Centre / Location, Category, Designation and Joining date are optional. Use “⬇ Excel template” (top right) for the exact headings. The file itself is not stored.</p>
      <input type="file" id="nw-file" accept=".xlsx,.xls,.csv"><div id="nw-pv" class="hint" style="margin-top:10px"></div><button class="btn-primary" type="button" id="nw-go" disabled>Add to draft</button>`);
    let rows = [];
    document.getElementById('nw-file').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true, raw: /\.csv$/i.test(f.name) });
        const raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        const ids = await existingIds(), seen = new Set(), bad = [], dup = []; rows = [];
        raw.forEach((r0, i) => {
          const r = {}; Object.keys(r0).forEach((k) => { const c = ALIAS[String(k).toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim()]; if (c && r[c] == null) r[c] = r0[k]; });
          const emp = String(r.employee_id == null ? '' : r.employee_id).trim(), nm = String(r.full_name || '').trim();
          if (!emp && !nm) return;
          if (!emp || !nm) { bad.push(`Row ${i + 2}: Employee ID and Name are both needed`); return; }
          const k = emp.toLowerCase(); if (ids.has(k) || seen.has(k)) { dup.push(`${emp} ${nm}`); return; } seen.add(k);
          const jd = fmtDate(r.joined_on); if (jd === undefined) { bad.push(`Row ${i + 2} (${nm}): joining date not understood — use 2026-12-01`); return; }
          rows.push({ employee_id: emp, full_name: nm, mobile: String(r.mobile || '').trim() || null, region: String(r.region || '').trim() || null, city: String(r.city || '').trim() || null, centre: String(r.centre || '').trim() || null, category: String(r.category || '').trim() || null, designation: String(r.designation || '').trim() || null, joined_on: jd });
        });
        document.getElementById('nw-pv').innerHTML = `<b>${rows.length}</b> new rider(s) ready${dup.length ? ` · <b>${dup.length}</b> already in the list (skipped)` : ''}${bad.length ? ` · <b style="color:#c0392b">${bad.length}</b> row(s) with problems` : ''}.
          ${bad.length ? `<details open><summary>Problems</summary><div style="max-height:140px;overflow:auto;font-size:12px">${bad.map(esc).join('<br>')}</div></details>` : ''}${dup.length ? `<details><summary>Already in the list</summary><div style="max-height:120px;overflow:auto;font-size:12px">${dup.slice(0, 300).map(esc).join('<br>')}</div></details>` : ''}`;
        document.getElementById('nw-go').disabled = !rows.length;
      } catch (er) { document.getElementById('nw-pv').textContent = 'Could not read the file: ' + (er.message || er); }
    };
    document.getElementById('nw-go').onclick = async (e) => {
      e.target.disabled = true;
      try {
        const d = await ensureDraft(draft);
        for (let i = 0; i < rows.length; i += 500) { const { error } = await sb.from('fh_nw_riders').insert(rows.slice(i, i + 500).map((r) => Object.assign({ batch_id: d.id }, r))); if (error) throw error; document.getElementById('nw-pv').textContent = `Saving ${Math.min(i + 500, rows.length)} / ${rows.length}…`; }
        closeModal(); say(`${rows.length} rider(s) added to the draft`); done();
      } catch (er) { e.target.disabled = false; say(/does not exist|relation/i.test(er.message || '') ? 'Run migration_109.sql in Supabase first.' : er.message); }
    };
  }
  function draftView(draft, rows, done) {
    openModal(`<h2>📝 Draft — ${rows.length} rider(s)</h2><p class="hint">Not counted yet. Remove wrong rows here, then press ✅ Finalize & push on the page.</p>
      <div class="nw-tw" style="max-height:60vh"><table class="nw-t"><thead><tr><th>Employee ID</th><th>Name</th><th>Region</th><th>City</th><th>Centre</th><th>Mobile</th><th></th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${esc(r.employee_id)}</td><td>${esc(r.full_name)}</td><td>${esc(r.region || '')}</td><td>${esc(r.city || '')}</td><td>${esc(r.centre || '')}</td><td>${esc(r.mobile || '')}</td><td><button class="btn small outline" type="button" data-rm="${r.id}" style="color:#c0392b">Remove</button></td></tr>`).join('')}</tbody></table></div>`);
    const m = [...document.querySelectorAll('.modal')].pop(); if (m) m.style.maxWidth = 'min(980px, 96vw)';
    document.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = async () => {
      const { error } = await sb.from('fh_nw_riders').delete().eq('id', b.dataset.rm).eq('batch_id', draft.id);
      if (error) { say(error.message); return; } b.closest('tr').remove(); say('Removed from the draft'); done._dirty = true;
    }));
    const ov = [...document.querySelectorAll('.modal-overlay')].pop();
    if (ov) new MutationObserver((_m, obs) => { if (!document.body.contains(ov)) { obs.disconnect(); if (done._dirty) done(); } }).observe(document.body, { childList: true });
  }

  // ---- strip on the POS / Barcode / E-Bike dashboards
  async function strip() {
    const v = state && state.view; if (!['pos_dash', 'prn_dash', 'prn_devcov', 'eb_dash'].includes(v) || !canRead()) return;
    const main = document.getElementById('main-content'); if (!main || main.querySelector('.nw-strip')) return;
    let list; try { list = await loadTools(false); } catch (_e) { return; }
    if (!list.length || state.view !== v || main.querySelector('.nw-strip')) return;
    css();
    const T = summary(list), el = document.createElement('div'); el.className = 'nw-strip';
    el.innerHTML = `<b>🌐 Nationwide</b><span class="c">${T.riders.toLocaleString('en-US')} riders</span>${v !== 'eb_dash' ? `<span class="c">POS ${pct(T.pos, T.riders)}% (${T.pos})</span><span class="c">Barcode ${pct(T.prn, T.riders)}% (${T.prn})</span>` : ''}<span class="c">E-bike ${pct(T.eb, T.riders)}% (${T.eb})</span><span class="sp"></span><a data-go>Open nationwide coverage ›</a>`;
    el.querySelector('[data-go]').onclick = () => { N.tab = 'cov'; navigateTo('nw_riders'); };
    main.prepend(el);
  }
  let st = 0;
  new MutationObserver(() => { if (!st) st = setTimeout(() => { st = 0; strip(); }, 400); }).observe(document.documentElement, { childList: true, subtree: true });
})();
