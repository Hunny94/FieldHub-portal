/* FieldHub — Portable Devices → Barcode Printers (v129; v130: issue to a region / city when the rider is not on the roster). Loaded after app.js and uses its globals (sb, state, toast, openModal …).
   Managers (Super Admin, Inventory Coordinator, Area Incharge for his own regions, and anyone given the page in Access Control):
     Barcode Printers — list, add, Excel upload, issue, take back, charger, history, copy from Tool Issuance, download
     Printer Repairs  — faults reported → sent for repair → repaired (back to the rider or to stock) / could not be repaired
   Riders: see their printer on My Devices and can report a fault.
   The database writes the history and the rider's notice itself. Needs migration_78.sql. */
(function () {
  'use strict';
  const esc = (s) => escapeHtml(s == null ? '' : String(s));
  const fd = (d) => (d ? formatDate(d) : '—');
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const ST = { in_stock: ['In stock', 'n'], issued: ['Issued', 'g'], in_repair: ['In repair', 'a'], retired: ['Retired', 'x'] };
  const RST = { reported: ['Reported', 'a'], sent: ['Sent for repair', 'n'], repaired: ['Repaired', 'g'], irreparable: ['Could not be repaired', 'r'], cancelled: ['Cancelled', 'x'] };
  const FAULTS = ['Not printing', 'Faded / unclear print', 'Label / paper jam', 'Battery / charging problem', 'Bluetooth / connection problem', 'Physically damaged', 'Other'];
  const chip = (map, k) => { const [t, c] = map[k] || [k, 'x']; return `<span class="pr-chip ${c}">${esc(t)}</span>`; };
  const P = { data: null, f: { q: '', st: '', reg: '', co: '', city: '' }, shown: 200, rtab: 'reported' };
  const SETUP = '<div class="empty-state"><p>Barcode Printers are not set up yet.</p><p class="hint">Ask the Super Admin to run <b>migration_78.sql</b> in Supabase (SQL Editor), then reopen this page.</p></div>';
  const missing = (e) => e && /relation|does not exist|schema cache|prn_/i.test(e.message || '');
  const err = (e) => (missing(e) ? 'Please run migration_78.sql in Supabase first.' : /city/i.test(e.message || '') ? 'Please run migration_79.sql in Supabase first.' : /row-level security|permission/i.test(e.message || '') ? 'You do not have access to this printer or region.' : /prn_printers_sn_uq|duplicate key/i.test(e.message || '') ? 'This S/N is already in the list.' : e.message);
  const regName = (id) => (((typeof fhRegAll === 'function' ? fhRegAll() : state.regions) || []).find((r) => r.id === id) || {}).name || '';   // closed regions keep their name on old records
  const place = (x) => [regName(x.region_id), x.city].filter(Boolean).join(' · ');
  const toArea = (x) => x.status === 'issued' && !x.rider_id;   // issued to a region / city, no named rider (v130)
  const cityList = (d) => [...new Set(d.printers.map((x) => x.city).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const canDelete = () => isSuperAdmin();

  function css() {
    if (document.getElementById('pr-css')) return;
    const s = document.createElement('style'); s.id = 'pr-css';
    s.textContent = `
    .pr-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:12px}
    .pr-k{background:#fff;border:1px solid #e3e7f2;border-radius:12px;padding:10px 13px;cursor:pointer;box-shadow:0 6px 16px -12px rgba(20,28,80,.3)} .pr-k.on{outline:2px solid #4a5bc2}
    .pr-k small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:#6a7397} .pr-k b{font-family:'Space Grotesk',Inter,sans-serif;font-size:24px;color:#151C3F}
    .pr-k:first-child{background:linear-gradient(160deg,#26357F,#1E2A6E);border-color:transparent} .pr-k:first-child small{color:#c8d0ff} .pr-k:first-child b{color:#fff}
    .pr-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px} .pr-bar input,.pr-bar select{height:34px;border:1px solid #dfe3ee;border-radius:8px;padding:0 9px;font:inherit;font-size:13px;background:#fff}
    .pr-bar input[type=search]{flex:1 1 220px;min-width:180px}
    .pr-acts{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
    .pr-tw{overflow:auto;max-height:calc(100vh - 300px);border:1px solid #e8ebf4;border-radius:12px;background:#fff}
    .pr-t{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}
    .pr-t th{position:sticky;top:0;z-index:1;background:#eef1fb;color:#1c2b6e;font-size:11px;text-transform:uppercase;letter-spacing:.04em;padding:8px 10px;text-align:left;white-space:nowrap}
    .pr-t td{padding:6px 10px;border-bottom:1px solid #eef0f6;white-space:nowrap;vertical-align:middle} .pr-t tbody tr:hover td{background:#f8f9fd}
    .pr-t td.w{white-space:normal;min-width:160px}
    .pr-t .btn.small{padding:3px 9px!important;font-size:12px!important;height:26px;min-height:0!important}
    .pr-chip{display:inline-block;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:600;white-space:nowrap}
    .pr-chip.g{background:#e0f3e6;color:#1f6b3a} .pr-chip.a{background:#fdf0d5;color:#9a6a0a} .pr-chip.r{background:#fde7e1;color:#b0391b} .pr-chip.n{background:#e8eefc;color:#2c4aa8} .pr-chip.x{background:#eef0f6;color:#6a7397}
    .pr-ch{all:unset;cursor:pointer} .pr-sub{font-size:11.5px;color:#7a819c}
    .pr-tabs{display:inline-flex;background:#f0f2f8;border-radius:10px;padding:3px;margin-bottom:12px} .pr-tabs button{all:unset;cursor:pointer;padding:7px 14px;border-radius:8px;font-size:13px;font-weight:600;color:#4a537a} .pr-tabs button.on{background:#1E2A6E;color:#fff}
    .pr-prev{max-height:260px;overflow:auto;border:1px solid #eef0f6;border-radius:8px;margin-top:8px}
    .pr-ok{color:#1e8a5a;font-weight:600} .pr-bad{color:#c0392b;font-weight:600}
    .pr-my{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
    .pr-cv td.n{text-align:right;font-variant-numeric:tabular-nums} .pr-cv th{text-align:right} .pr-cv th:first-child{text-align:left} .pr-cv td.red{color:#c0392b;font-weight:700} .pr-cv td.amb{color:#b9770e;font-weight:700}
    .pr-cv tr.rg td{background:rgba(30,42,110,.05)} .pr-cv tfoot td{position:sticky;bottom:0;background:#eef1fb;font-weight:700}
    .pr-cov{display:inline-flex;align-items:center;gap:6px;min-width:110px} .pr-cov i{flex:1;height:6px;border-radius:9px;background:#eceff7;overflow:hidden;min-width:50px} .pr-cov em{display:block;height:100%;border-radius:9px} .pr-cov em.g{background:#2e9d61} .pr-cov em.a{background:#e0a020} .pr-cov em.r{background:#d9534f} .pr-cov b{font-variant-numeric:tabular-nums}
    html.fh-dark .pr-cv tr.rg td{background:rgba(255,255,255,.04)} html.fh-dark .pr-cv tfoot td{background:#1d2558} html.fh-dark .pr-cov i{background:#0f1538}
    html.fh-dark .pr-k,html.fh-dark .pr-tw{background:#171e46;border-color:#273066} html.fh-dark .pr-k b{color:#eef1ff} html.fh-dark .pr-k:first-child{background:linear-gradient(160deg,#2c3a8f,#1b2560)}
    html.fh-dark .pr-bar input,html.fh-dark .pr-bar select{background:#0f1538;border-color:#273066;color:#e8ecff}
    html.fh-dark .pr-t th{background:#1d2558;color:#dfe5ff} html.fh-dark .pr-t td{border-color:#273066;color:#dfe5ff} html.fh-dark .pr-t tbody tr:hover td{background:#1d2558}
    html.fh-dark .pr-tabs{background:#0f1538} html.fh-dark .pr-tabs button{color:#c3cae8} html.fh-dark .pr-tabs button.on{background:#E0B23B;color:#151C3F}
    html.fh-dark .pr-chip.g{background:#173d2b;color:#7ee2a8} html.fh-dark .pr-chip.a{background:#3d3115;color:#ffd27a} html.fh-dark .pr-chip.r{background:#45201a;color:#ffb0a6} html.fh-dark .pr-chip.n{background:#1d2a66;color:#b9c8ff} html.fh-dark .pr-chip.x{background:#222a55;color:#aab3dc}
    `;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- data
  async function load(force) {
    if (P.data && !force) return P.data;
    const [printers, repairs] = await Promise.all([
      fvFetchAll(() => sb.from('prn_printers').select('*').order('created_at').order('id')),
      fvFetchAll(() => sb.from('prn_repairs').select('*').order('created_at').order('id'))
    ]);
    await loadScopedProfiles();
    const riders = (state.profilesInScope || []).filter((p) => p.role === 'rider' && fhLive(p));
    // an Area Incharge issues only to riders of his own regions
    const mine = (isSuperAdmin() || state.profile.role !== 'team_lead') ? riders : riders.filter((p) => (state.myRegionIds || []).includes(p.region_id));
    const subs = await sb.from('sub_regions').select('id, name, region_id').order('name').then((r) => r.data || []).catch(() => []);
    P.data = { printers, repairs, riders: mine, subs, byId: new Map(printers.map((x) => [x.id, x])) };
    return P.data;
  }
  const openRepair = (d, id) => d.repairs.find((r) => r.printer_id === id && (r.status === 'reported' || r.status === 'sent'));
  const riderLabel = (p) => `${p.full_name || ''} · ${p.employee_id || ''}`;
  const findRider = (d, txt) => { const t = String(txt || '').trim().toLowerCase(); if (!t) return null; return d.riders.find((p) => riderLabel(p).toLowerCase() === t) || d.riders.find((p) => (p.employee_id || '').toLowerCase() === t) || null; };
  const datalists = (d) => `<datalist id="pr-dl-r">${d.riders.map((p) => `<option value="${esc(riderLabel(p))}">`).join('')}</datalist>
    <datalist id="pr-dl-co">${[...new Set(d.printers.map((x) => x.company).filter(Boolean))].sort().map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    <datalist id="pr-dl-mo">${[...new Set(d.printers.map((x) => x.model).filter(Boolean))].sort().map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    <datalist id="pr-dl-city">${[...new Set([...cityList(d), ...(d.subs || []).map((x) => x.name)])].sort((a, b) => a.localeCompare(b)).map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
  const regionOptions = (sel) => `<option value="">— none / main store —</option>` + (state.regions || []).filter((r) => isSuperAdmin() || state.profile.role !== 'team_lead' || (state.myRegionIds || []).includes(r.id)).map((r) => `<option value="${r.id}" ${r.id === sel ? 'selected' : ''}>${esc(r.name)}</option>`).join('');
  async function save(id, patch, ok) {
    const r = id ? await sb.from('prn_printers').update(patch).eq('id', id).select('id') : await sb.from('prn_printers').insert(patch).select('id');
    if (r.error) { toast('Could not save: ' + err(r.error)); return false; }
    if (id && !(r.data || []).length) { toast('Could not save: you do not have access to this printer.'); return false; }
    if (ok) toast(ok);
    return true;
  }
  const refresh = async () => { P.data = null; await renderPrinters(state.view); };

  // ---------------------------------------------------------------- page: Barcode Printers
  function filtered(d) {
    const f = P.f, q = f.q.toLowerCase();
    return d.printers.filter((x) => (!f.st || (f.st === 'charger' ? x.status === 'issued' && !x.charger_given : f.st === 'area' ? toArea(x) : f.st === 'rider' ? x.status === 'issued' && !!x.rider_id : x.status === f.st)) && (!f.reg || (f.reg === '-' ? !x.region_id : x.region_id === f.reg)) && (!f.co || x.company === f.co) && (!f.city || x.city === f.city)
      && (!q || [x.sn, x.company, x.model, x.rider_name, x.employee_id, regName(x.region_id), x.city, x.remark].join(' ').toLowerCase().includes(q)));
  }
  function pageStock(host, d) {
    const n = (fn) => d.printers.filter(fn).length;
    const k = [['', 'All printers', d.printers.length], ['rider', 'Issued to riders', n((x) => x.status === 'issued' && !!x.rider_id)], ['area', 'Issued to region / city', n(toArea)], ['in_stock', 'In stock', n((x) => x.status === 'in_stock')], ['in_repair', 'In repair', n((x) => x.status === 'in_repair')], ['charger', 'Charger pending', n((x) => x.status === 'issued' && !x.charger_given)], ['retired', 'Retired', n((x) => x.status === 'retired')]];
    const list = filtered(d), shown = list.slice(0, P.shown);
    const cos = [...new Set(d.printers.map((x) => x.company).filter(Boolean))].sort();
    const regs = [...new Set(d.printers.map((x) => x.region_id).filter(Boolean))].map((id) => [id, regName(id)]).sort((a, b) => a[1].localeCompare(b[1]));
    host.innerHTML = `${datalists(d)}
      <div class="pr-kpis">${k.map(([v, l, c]) => `<div class="pr-k ${P.f.st === v && v ? 'on' : ''}" data-k="${v}"><small>${l}</small><b>${c}</b></div>`).join('')}</div>
      <div class="pr-acts"><button class="btn" id="pr-issue" type="button">＋ Issue a printer</button><button class="btn outline" id="pr-add" type="button">＋ Add printer</button><button class="btn outline" id="pr-up" type="button">⬆ Upload Excel</button>
        <button class="btn outline" id="pr-imp" type="button" title="Create printer records from barcode printers already issued in Tool Issuance">⇩ Copy from Tool Issuance</button><button class="btn outline" id="pr-dl" type="button">⬇ Download Excel</button>${FX() ? FX().button('printers', () => refresh()) : ''}</div>
      <div class="pr-bar"><input type="search" id="pr-q" placeholder="Search S/N, company, model, rider, Employee ID…" value="${esc(P.f.q)}">
        <select id="pr-st"><option value="">All statuses</option>${Object.entries(ST).map(([v, [l]]) => `<option value="${v}" ${P.f.st === v ? 'selected' : ''}>${l}</option>`).join('')}<option value="rider" ${P.f.st === 'rider' ? 'selected' : ''}>Issued to riders</option><option value="area" ${P.f.st === 'area' ? 'selected' : ''}>Issued to region / city</option><option value="charger" ${P.f.st === 'charger' ? 'selected' : ''}>Charger pending</option></select>
        <select id="pr-reg"><option value="">All regions</option><option value="-" ${P.f.reg === '-' ? 'selected' : ''}>No region (main store)</option>${regs.map(([id, nm]) => `<option value="${id}" ${P.f.reg === id ? 'selected' : ''}>${esc(nm)}</option>`).join('')}</select>
        <select id="pr-co"><option value="">All companies</option>${cos.map((c) => `<option ${P.f.co === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <select id="pr-city"><option value="">All cities</option>${cityList(d).map((c) => `<option ${P.f.city === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <span class="pr-sub">Showing ${shown.length} of ${list.length}</span></div>
      ${d.printers.length ? `<div class="pr-tw"><table class="pr-t"><thead><tr><th>S/N</th><th>Company</th><th>Model</th><th>Status</th><th>Issued to</th><th>Region · City</th><th>Issued</th><th>Charger</th><th></th></tr></thead><tbody>
        ${shown.map((x) => { const o = openRepair(d, x.id); return `<tr data-id="${x.id}"><td class="mono"><b>${esc(x.sn || '—')}</b></td><td>${esc(x.company || '—')}</td><td>${esc(x.model || '—')}</td>
          <td>${chip(ST, x.status)}${o ? ` <span class="pr-chip a" title="${esc(o.fault || '')}">🔧 ${o.status === 'sent' ? 'at repair' : 'fault'}</span>` : ''}</td>
          <td>${x.rider_name ? `${esc(x.rider_name)} <span class="pr-sub">${esc(x.employee_id || '')}</span>` : toArea(x) ? `<span class="pr-chip n" title="Issued to the region / city — the rider is not on the roster">📍 ${esc(place(x) || 'Region')}</span>` : '<span class="pr-sub">—</span>'}</td><td>${esc(regName(x.region_id) || '—')}${x.city ? ` <span class="pr-sub">· ${esc(x.city)}</span>` : ''}</td><td>${fd(x.issued_date)}</td>
          <td>${x.status === 'issued' || x.status === 'in_repair' ? `<button type="button" class="pr-ch" data-ch="${x.id}" title="Click to change">${x.charger_given ? '<span class="pr-chip g">Given</span>' : '<span class="pr-chip a">Pending</span>'}</button>` : '<span class="pr-sub">—</span>'}</td>
          <td>${x.status === 'in_stock' ? `<button class="btn small" data-act="issue">Issue</button> ` : ''}${toArea(x) ? `<button class="btn small outline" data-act="give" title="Give it to a named rider from the portal">Give to rider</button> ` : ''}${x.status === 'issued' ? `<button class="btn small outline" data-act="back">Take back</button> ${o ? '' : '<button class="btn small outline" data-act="fault">Fault</button> '}` : ''}<button class="btn small outline" data-act="edit">Edit</button> <button class="btn small outline" data-act="hist">History</button>${canDelete() ? ' <button class="btn small danger" data-act="del">Delete</button>' : ''}</td></tr>`; }).join('')}</tbody></table></div>
        ${list.length > shown.length ? `<p style="text-align:center"><button class="btn outline" id="pr-more" type="button">Show more</button></p>` : ''}`
      : `<div class="card"><p style="margin-top:0"><b>No printers yet.</b></p><p class="hint">Start with <b>Copy from Tool Issuance</b> (creates a record for every barcode printer already issued as a tool), or <b>Upload Excel</b>, or <b>Add printer</b>.</p></div>`}`;
    const set = () => { P.f.q = host.querySelector('#pr-q').value; P.f.st = host.querySelector('#pr-st').value; P.f.reg = host.querySelector('#pr-reg').value; P.f.co = host.querySelector('#pr-co').value; P.f.city = host.querySelector('#pr-city').value; P.shown = 200; pageStock(host, d); const q = host.querySelector('#pr-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); };
    let tq = null; host.querySelector('#pr-q').oninput = () => { clearTimeout(tq); tq = setTimeout(set, 250); };
    ['#pr-st', '#pr-reg', '#pr-co', '#pr-city'].forEach((s) => (host.querySelector(s).onchange = set));
    host.querySelectorAll('.pr-k').forEach((b) => (b.onclick = () => { P.f.st = P.f.st === b.dataset.k ? '' : b.dataset.k; pageStock(host, d); }));
    const more = host.querySelector('#pr-more'); if (more) more.onclick = () => { P.shown += 200; pageStock(host, d); };
    host.querySelector('#pr-issue').onclick = () => issueModal(d, null);
    host.querySelector('#pr-add').onclick = () => editModal(d, null);
    host.querySelector('#pr-up').onclick = () => uploadModal(d);
    host.querySelector('#pr-imp').onclick = () => importModal(d);
    host.querySelector('#pr-dl').onclick = () => download(list);
    host.querySelectorAll('[data-ch]').forEach((b) => (b.onclick = async () => { const x = d.byId.get(b.dataset.ch); if (!confirm(x.charger_given ? 'Mark the charger as NOT given?' : 'Mark the charger as given to ' + (x.rider_name || 'the rider') + '?')) return; if (await save(x.id, { charger_given: !x.charger_given }, 'Saved')) refresh(); }));
    host.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => {
      const x = d.byId.get(b.closest('tr').dataset.id), a = b.dataset.act;
      if (a === 'issue') issueModal(d, x); else if (a === 'give') issueModal(d, x, 'rider'); else if (a === 'back') backModal(d, x); else if (a === 'fault') faultModal(d, x); else if (a === 'edit') editModal(d, x); else if (a === 'hist') histModal(x);
      else if (a === 'del') delPrinter(x);
    }));
  }

  const FX = () => window.FHF;
  if (window.FHF) window.FHF.def('printers', 'Barcode printers', [['company', 'Company', { req: true }], ['model', 'Model', { req: true }], ['sn', 'S/N', { req: true }], ['employee_id', 'Employee ID'], ['region', 'Region'], ['city', 'City'],
    ['issued_date', 'Issued date'], ['charger', 'Charger given'], ['status', 'Status'], ['issued_to', 'Issued to', { tpl: false }], ['rider', 'Rider', { tpl: false }], ['remark', 'Remark']]);
  function editModal(d, x) {
    openModal(`<h2 style="margin-top:0">${x ? 'Edit printer' : 'Add printer'}</h2>${datalists(d)}<form id="pr-ef">
      <div class="form-row"><label>Company *</label><input id="pr-e-co" list="pr-dl-co" required maxlength="60" value="${esc(x ? x.company : '')}" placeholder="e.g. Zebra"></div>
      <div class="form-row"><label>Model *</label><input id="pr-e-mo" list="pr-dl-mo" required maxlength="60" value="${esc(x ? x.model : '')}" placeholder="e.g. ZD220"></div>
      <div class="form-row"><label>S/N (serial number) *</label><input id="pr-e-sn" required maxlength="60" value="${esc(x ? x.sn : '')}"></div>
      ${!x || x.status !== 'issued' || toArea(x) ? `<div class="form-row"><label>${x && toArea(x) ? 'Region (issued to)' : 'Region (where it is kept)'}</label><select id="pr-e-reg">${regionOptions(x ? x.region_id : '')}</select></div>
      <div class="form-row"><label>City</label><input id="pr-e-city" list="pr-dl-city" maxlength="60" value="${esc(x ? x.city : '')}"></div>` : ''}
      ${x && x.status === 'issued' ? `<div class="form-row"><label>Issued date</label><input type="date" id="pr-e-dt" max="${today()}" value="${x.issued_date || ''}"></div>` : ''}
      <div class="form-row"><label>Remark</label><input id="pr-e-rm" maxlength="200" value="${esc(x ? x.remark : '')}"></div>
      ${FX() ? FX().formHtml('printers', x && x.extra) : ''}
      ${x && (x.status === 'in_stock' || x.status === 'retired') ? `<div class="form-row"><label><input type="checkbox" id="pr-e-ret" ${x.status === 'retired' ? 'checked' : ''}> Retired (not usable any more)</label></div>` : ''}
      <button class="btn-primary" type="submit">Save</button></form>`);
    document.getElementById('pr-ef').onsubmit = async (e) => {
      e.preventDefault();
      const v = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : undefined; };
      const patch = { company: v('pr-e-co'), model: v('pr-e-mo'), sn: v('pr-e-sn'), remark: v('pr-e-rm') || null };
      if (FX() && FX().extras('printers').length) patch.extra = FX().formRead('printers', document.getElementById('pr-ef'), x && x.extra);
      if (document.getElementById('pr-e-reg')) { patch.region_id = v('pr-e-reg') || null; patch.city = v('pr-e-city') || null; if (x && toArea(x) && !patch.region_id) { toast('Choose the region it is issued to'); return; } }
      if (document.getElementById('pr-e-dt')) patch.issued_date = v('pr-e-dt') || null;
      const ret = document.getElementById('pr-e-ret'); if (ret) patch.status = ret.checked ? 'retired' : 'in_stock';
      if (!x) { patch.status = 'in_stock'; patch.charger_given = false; }
      if (await save(x && x.id, patch, x ? 'Saved' : 'Printer added')) { closeModal(); refresh(); }
    };
  }

  function issueModal(d, x, onlyRider) {
    const stock = d.printers.filter((p) => p.status === 'in_stock');
    if (!x && !stock.length) { toast('No printer is in stock. Add one first, or take one back.'); return; }
    openModal(`<h2 style="margin-top:0">${onlyRider ? 'Give printer to a rider' : 'Issue a barcode printer'}</h2>${datalists(d)}<form id="pr-if">
      <div class="form-row"><label>Printer *</label>${x ? `<input disabled value="${esc((x.company || '') + ' ' + (x.model || '') + ' · S/N ' + (x.sn || '—'))}">` : `<select id="pr-i-p" required><option value="">— choose a printer in stock —</option>${stock.map((p) => `<option value="${p.id}">${esc((p.sn || '—') + ' · ' + (p.company || '') + ' ' + (p.model || '') + (p.region_id ? ' · ' + place(p) : ''))}</option>`).join('')}</select>`}</div>
      ${onlyRider ? '' : `<div class="form-row"><label>Issue to *</label><div class="pr-tabs" style="margin:0"><button type="button" data-to="rider" class="on">👤 A rider on the portal</button><button type="button" data-to="area">📍 A region / city</button></div>
        <p class="hint" id="pr-i-help" style="margin:6px 0 0">Riders on the roster, picked by name or Employee ID. They get a notice.</p></div>`}
      <div id="pr-i-rider"><div class="form-row"><label>Rider * <span class="hint">(type a name or Employee ID)</span></label><input id="pr-i-r" list="pr-dl-r" autocomplete="off" placeholder="Name · Employee ID"></div></div>
      <div id="pr-i-area" hidden><div class="form-row"><label>Region *</label><select id="pr-i-reg">${regionOptions(x ? x.region_id : '').replace('— none / main store —', '— choose a region —')}</select></div>
        <div class="form-row"><label>City</label><input id="pr-i-city" list="pr-dl-city" maxlength="60" placeholder="e.g. Sahiwal" value="${esc(x && x.city ? x.city : '')}"></div></div>
      <div class="form-row"><label>Issued date *</label><input type="date" id="pr-i-dt" required max="${today()}" value="${x && x.issued_date && onlyRider ? x.issued_date : today()}"></div>
      <div class="form-row"><label><input type="checkbox" id="pr-i-ch" ${x && x.charger_given ? 'checked' : ''}> Charger given with the printer</label></div>
      <button class="btn-primary" type="submit">${onlyRider ? 'Give to rider' : 'Issue printer'}</button></form>`);
    let to = 'rider';
    document.querySelectorAll('#pr-if [data-to]').forEach((b) => (b.onclick = () => {
      to = b.dataset.to; document.querySelectorAll('#pr-if [data-to]').forEach((y) => y.classList.toggle('on', y === b));
      document.getElementById('pr-i-rider').hidden = to !== 'rider'; document.getElementById('pr-i-area').hidden = to !== 'area';
      document.getElementById('pr-i-help').textContent = to === 'rider' ? 'Riders on the roster, picked by name or Employee ID. They get a notice.' : 'For riders who are not on the roster: the printer is counted as issued to this region / city. You can give it to a named rider later.';
    }));
    document.getElementById('pr-if').onsubmit = async (e) => {
      e.preventDefault();
      const id = x ? x.id : document.getElementById('pr-i-p').value; if (!id) { toast('Choose a printer'); return; }
      const dt = document.getElementById('pr-i-dt').value, ch = document.getElementById('pr-i-ch').checked;
      if (to === 'area') {
        const reg = document.getElementById('pr-i-reg').value, city = document.getElementById('pr-i-city').value.trim();
        if (!reg) { toast('Choose the region'); return; }
        if (await save(id, { status: 'issued', rider_id: null, rider_name: null, employee_id: null, region_id: reg, city: city || null, issued_date: dt, charger_given: ch, remark: null }, 'Printer issued to ' + [regName(reg), city].filter(Boolean).join(' · '))) { closeModal(); refresh(); }
        return;
      }
      const r = findRider(d, document.getElementById('pr-i-r').value); if (!r) { toast('Choose a rider from the list (name · Employee ID)'); return; }
      const has = d.printers.find((p) => p.rider_id === r.id && p.status === 'issued');
      if (has && !confirm(`${r.full_name} already has a printer (S/N ${has.sn || '—'}). Issue another one as well?`)) return;
      if (await save(id, { status: 'issued', rider_id: r.id, rider_name: r.full_name, employee_id: r.employee_id, region_id: r.region_id || null, city: null, issued_date: dt, charger_given: ch, remark: null }, 'Printer issued to ' + r.full_name)) { closeModal(); refresh(); }
    };
  }

  function backModal(d, x) {
    openModal(`<h2 style="margin-top:0">Take back printer</h2><p class="hint" style="margin-top:0">${esc((x.company || '') + ' ' + (x.model || ''))} · S/N ${esc(x.sn || '—')} from <b>${esc(x.rider_name || place(x) || '')}</b>${x.employee_id ? ' (' + esc(x.employee_id) + ')' : ''}</p><form id="pr-bf">
      <div class="form-row"><label>Reason *</label><select id="pr-b-why" required><option value="">— choose —</option><option>Rider resigned / left</option><option>Rider moved to another job</option><option>Replaced with another printer</option><option>Not needed any more</option><option>Other</option></select></div>
      <div class="form-row"><label>Remark</label><input id="pr-b-rm" maxlength="160"></div>
      <div class="form-row"><label><input type="checkbox" id="pr-b-ret"> The printer is not usable — mark it Retired</label></div>
      <button class="btn-primary" type="submit">Take back</button></form>`);
    document.getElementById('pr-bf').onsubmit = async (e) => {
      e.preventDefault();
      const why = document.getElementById('pr-b-why').value, rm = document.getElementById('pr-b-rm').value.trim();
      if (await save(x.id, { status: document.getElementById('pr-b-ret').checked ? 'retired' : 'in_stock', rider_id: null, rider_name: null, employee_id: null, city: null, issued_date: null, charger_given: false, remark: why + (rm ? ' — ' + rm : '') }, 'Printer taken back')) { closeModal(); refresh(); }
    };
  }

  function faultModal(d, x, fromRider) {
    openModal(`<h2 style="margin-top:0">${fromRider ? 'Report a printer fault' : 'Record a fault'}</h2><p class="hint" style="margin-top:0">${esc((x.company || '') + ' ' + (x.model || ''))} · S/N ${esc(x.sn || '—')}</p><form id="pr-ff">
      <div class="form-row"><label>What is wrong? *</label><select id="pr-f-t" required><option value="">— choose —</option>${FAULTS.map((f) => `<option>${f}</option>`).join('')}</select></div>
      <div class="form-row"><label>Details</label><input id="pr-f-rm" maxlength="200" placeholder="Short description"></div>
      <button class="btn-primary" type="submit">${fromRider ? 'Send' : 'Save'}</button></form>`);
    document.getElementById('pr-ff').onsubmit = async (e) => {
      e.preventDefault();
      const row = { printer_id: x.id, rider_id: x.rider_id, rider_name: x.rider_name, rider_employee_id: x.employee_id, fault: document.getElementById('pr-f-t').value, remark: document.getElementById('pr-f-rm').value.trim() || null, reported_by_rider: !!fromRider, status: 'reported', reported_at: new Date().toISOString() };
      const r = await sb.from('prn_repairs').insert(row);
      if (r.error) { toast(/prn_repairs_one_open|duplicate/i.test(r.error.message) ? 'A fault is already open for this printer.' : 'Could not save: ' + err(r.error)); return; }
      closeModal(); toast(fromRider ? 'Fault reported' : 'Fault recorded — see Printer Repairs');
      if (fromRider) window.renderMyPos(); else refresh();
    };
  }

  async function histModal(x) {
    openModal(`<h2 style="margin-top:0">History · S/N ${esc(x.sn || '—')}</h2><div id="pr-h">Loading…</div>`);
    const r = await sb.from('prn_events').select('*').eq('printer_id', x.id).order('created_at', { ascending: false }).limit(200);
    const el = document.getElementById('pr-h'); if (!el) return;
    if (r.error) { el.textContent = 'Could not load: ' + err(r.error); return; }
    el.innerHTML = (r.data || []).length ? r.data.map((e) => `<div style="padding:7px 0;border-top:1px solid var(--line,#e5e7ef)"><b>${esc(e.detail || e.action)}</b><div class="hint" style="margin:2px 0 0">${formatDateTime(e.created_at)}</div></div>`).join('') : '<p class="hint">No history yet.</p>';
  }

  async function delPrinter(x) {
    if (!confirm(`Delete printer S/N ${x.sn || '—'} completely? Its repairs are deleted too. This cannot be undone. (To keep its history, use Edit → Retired instead.)`)) return;
    const r = await sb.from('prn_printers').delete().eq('id', x.id).select('id');
    if (r.error || !(r.data || []).length) { toast('Could not delete' + (r.error ? ': ' + err(r.error) : '')); return; }
    toast('Deleted'); refresh();
  }

  async function download(list) {
    const rows0 = list.map((x) => ({ sn: x.sn || '', company: x.company || '', model: x.model || '', status: (ST[x.status] || [x.status])[0], issued_to: x.rider_id ? 'Rider' : toArea(x) ? 'Region / city' : '', rider: x.rider_name || '', employee_id: x.employee_id || '', region: regName(x.region_id), city: x.city || '', issued_date: x.issued_date || '', charger: x.status === 'issued' ? (x.charger_given ? 'Yes' : 'No') : '', remark: x.remark || '', __extra: x.extra || {} }));
    const rows = FX() ? FX().json('printers', rows0) : rows0;
    if (!rows.length) { toast('Nothing to download'); return; }
    try { await ensureXLSX(); const wb = XLSX.utils.book_new(); const ws = XLSX.utils.json_to_sheet(rows); ws['!cols'] = [16, 12, 14, 11, 13, 22, 12, 16, 14, 12, 12, 30].map((w) => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, 'Barcode printers'); await fhSaveXlsx(wb, `barcode-printers-${today()}.xlsx`); }
    catch (_e) { downloadCSV(`barcode-printers-${today()}.csv`, toCSV(rows)); }
  }

  // ---------------------------------------------------------------- Excel upload (new S/N added, existing S/N updated; blank cells never erase)
  function uploadModal(d) {
    openModal(`<h2 style="margin-top:0">Upload printers (Excel / CSV)</h2>
      <p class="hint" style="margin-top:0">Columns: <b>Company</b>, <b>Model</b>, <b>S/N</b>, then any of <b>Employee ID</b>, <b>Region</b>, <b>City</b>, <b>Issued date</b>, <b>Charger given</b> (Yes/No), <b>Status</b> (Issued / In stock), <b>Remark</b>. A new S/N is added; an S/N already in the list is updated (empty cells change nothing). The file is only read, never stored.</p>
      <div class="hint" style="background:#f4f6fc;border-radius:10px;padding:8px 11px;margin-bottom:10px;line-height:1.5"><b>How each row is saved</b><br>
        • <b>Employee ID</b> of a rider on the portal → issued to that rider.<br>
        • No Employee ID, but <b>Region</b> + <b>City</b> (or an Issued date, or Status = Issued) → issued to that region / city (riders not on the roster).<br>
        • Only Region, or Status = In stock → in stock (kept in that region).</div>
      <p><button class="btn small outline" type="button" id="pr-tpl">⬇ Download template</button></p>
      <div class="form-row"><label>Excel or CSV file</label><input type="file" id="pr-file" accept=".xlsx,.xls,.csv"></div><div id="pr-up-prev"></div>`);
    document.getElementById('pr-tpl').onclick = async () => {
      try { await ensureXLSX(); const wb = XLSX.utils.book_new(); const r0 = (state.regions || [])[0] ? state.regions[0].name : 'Lahore';
        const ws = XLSX.utils.aoa_to_sheet(FX().table('printers', [{ company: 'Zebra', model: 'ZD220', sn: 'ZB-0001', region: r0, status: 'In stock', remark: 'In regional store' },
          { company: 'Zebra', model: 'ZD220', sn: 'ZB-0002', employee_id: 'EMP1001', issued_date: today(), charger: 'Yes', remark: 'Roster rider' },
          { company: 'Zebra', model: 'ZD220', sn: 'ZB-0003', region: r0, city: 'Sahiwal', issued_date: today(), charger: 'No', status: 'Issued', remark: 'Rider not on the roster' }], { template: true }));
        ws['!cols'] = FX().cols('printers').map(() => ({ wch: 14 })); XLSX.utils.book_append_sheet(wb, ws, 'Printers');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Region names you can use'], ...(state.regions || []).map((g) => [g.name])]), 'Region names');
        await fhSaveXlsx(wb, 'barcode-printers-template.xlsx'); } catch (e) { toast('Could not make the template: ' + (e.message || e)); }
    };
    document.getElementById('pr-file').onchange = async (ev) => {
      const f = ev.target.files[0], box = document.getElementById('pr-up-prev'); if (!f) return;
      let raw; try { await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true, raw: /\.csv$/i.test(f.name) }); raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: true }); if (FX()) raw = FX().remap('printers', raw); } catch (e) { box.innerHTML = `<p class="pr-bad">Could not read this file: ${esc(e.message || e)}</p>`; return; }
      if (!raw.length || raw.length > 3000) { box.innerHTML = `<p class="pr-bad">${raw.length ? 'Please upload at most 3,000 rows at a time.' : 'The file has no rows.'}</p>`; return; }
      const key = (o, ...names) => { const k = Object.keys(o).find((x) => names.includes(x.toLowerCase().replace(/[^a-z]/g, ''))); if (!k) return ''; const v = o[k]; return v instanceof Date ? new Date(v.getTime() - v.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : String(v).trim(); };
      const iso = (t) => { if (!t) return ''; let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; m = t.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/); if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; if (/^\d{5}$/.test(t)) return new Date(Math.round((+t - 25569) * 864e5)).toISOString().slice(0, 10); return 'bad'; };
      const myRegs = (isSuperAdmin() || state.profile.role !== 'team_lead') ? null : new Set(state.myRegionIds || []);
      const bySn = new Map(d.printers.filter((x) => x.sn).map((x) => [x.sn.trim().toLowerCase(), x])), seen = new Set();
      const rows = raw.map((o, i) => {
        const r = { n: i + 2, co: key(o, 'company', 'brand', 'make'), mo: key(o, 'model'), sn: key(o, 'sn', 'serialnumber', 'serial', 'serialno'), emp: key(o, 'employeeid', 'empid', 'employee'),
          dt: iso(key(o, 'issueddate', 'date', 'issuedate')), ch: key(o, 'chargergiven', 'charger').toLowerCase(), reg: key(o, 'region', 'regionname'), city: key(o, 'city', 'cityname', 'subregion', 'subregioncity', 'subregioncityname'),
          st: key(o, 'status').toLowerCase(), rm: key(o, 'remark', 'remarks', 'note'), ex: o.__extra || {} };
        r.old = r.sn ? bySn.get(r.sn.toLowerCase()) : null; r.rider = r.emp ? findRider(d, r.emp) : null;
        r.regId = r.reg ? ((state.regions || []).find((g) => g.name.toLowerCase() === r.reg.toLowerCase()) || {}).id : null;
        const wantStock = /stock|store/.test(r.st), wantIssue = /issu/.test(r.st);
        // what this row means
        r.mode = r.rider ? 'rider' : wantStock ? 'stock' : (wantIssue || r.city || r.dt) && (r.regId || (r.old && r.old.region_id)) ? 'area' : (r.old ? 'keep' : 'stock');
        if (r.mode === 'stock' && !r.old && !r.regId && (wantIssue || r.city || r.dt)) r.mode = 'needreg';
        r.problem = !r.sn ? 'No S/N' : seen.has(r.sn.toLowerCase()) ? 'S/N appears twice in the file' : (!r.old && (!r.co || !r.mo)) ? 'New printer needs Company and Model'
          : r.emp && !r.rider ? 'No portal rider with this Employee ID — leave Employee ID empty and fill Region + City instead' : r.dt === 'bad' ? 'Date not understood — use 2026-12-02 or 02/12/2026'
          : r.reg && !r.regId ? `Region "${r.reg}" not found (see the "Region names" sheet)` : r.mode === 'needreg' ? 'Issued to a city needs a Region'
          : myRegs && r.regId && !myRegs.has(r.regId) ? 'This region is not one of yours'
          : (r.old && r.old.status === 'issued' && r.old.rider_id && r.mode !== 'keep' && !(r.rider && r.old.rider_id === r.rider.id)) ? `Issued to ${r.old.rider_name} now — take it back first`
          : (r.old && (r.old.status === 'in_repair' || r.old.status === 'retired') && r.mode !== 'keep') ? `It is ${ST[r.old.status][0].toLowerCase()} — change it on the page` : '';
        if (r.sn) seen.add(r.sn.toLowerCase());
        const where = [r.reg || (r.old ? regName(r.old.region_id) : ''), r.city || (r.old ? r.old.city : '')].filter(Boolean).join(' · ');
        r.what = r.problem ? '' : (r.old ? 'Update' : 'Add') + (r.mode === 'rider' ? ' + issue to ' + r.rider.full_name : r.mode === 'area' ? ' + issue to 📍 ' + where : r.mode === 'stock' ? ' — in stock' + (where ? ' (' + where + ')' : '') : '');
        return r;
      }).filter((r) => r.sn || r.co || r.mo || r.emp);
      const good = rows.filter((r) => !r.problem);
      box.innerHTML = `<p><b>${rows.length} rows</b> · <span class="pr-ok">${good.length} ready</span>${rows.length - good.length ? ` · <span class="pr-bad">${rows.length - good.length} with a problem (skipped)</span>` : ''}</p>
        <div class="pr-prev"><table class="pr-t"><thead><tr><th>Row</th><th>S/N</th><th>Company</th><th>Model</th><th>Rider / place</th><th>Will do</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.n}</td><td class="mono">${esc(r.sn)}</td><td>${esc(r.co)}</td><td>${esc(r.mo)}</td><td>${esc(r.rider ? r.rider.full_name : r.emp || [r.reg, r.city].filter(Boolean).join(' · '))}</td><td class="${r.problem ? 'pr-bad' : 'pr-ok'}" style="white-space:normal">${esc(r.problem || r.what)}</td></tr>`).join('')}</tbody></table></div>
        ${good.length ? `<button class="btn-primary" type="button" id="pr-up-go" style="margin-top:10px">Save ${good.length} row${good.length === 1 ? '' : 's'}</button>` : ''}`;
      const go = document.getElementById('pr-up-go'); if (go) go.onclick = async () => {
        go.disabled = true; let ok = 0; const bad = [];
        for (let i = 0; i < good.length; i++) {
          const r = good[i]; go.textContent = `Saving ${i + 1} of ${good.length}…`;
          const p = {}; if (r.co) p.company = r.co; if (r.mo) p.model = r.mo; if (r.rm) p.remark = r.rm; if (r.regId) p.region_id = r.regId; if (r.city) p.city = r.city;
          if (!r.old) { p.sn = r.sn; p.charger_given = false; }
          if (FX() && (raw.present || []).length) p.extra = FX().merge(r.old && r.old.extra, r.ex, raw.present);   // your columns: blank = blank
          if (r.mode === 'rider') Object.assign(p, { status: 'issued', rider_id: r.rider.id, rider_name: r.rider.full_name, employee_id: r.rider.employee_id, region_id: r.rider.region_id || p.region_id || null, city: r.city || null, issued_date: r.dt || (r.old && r.old.rider_id === r.rider.id ? r.old.issued_date : null) || today() });
          else if (r.mode === 'area') Object.assign(p, { status: 'issued', rider_id: null, rider_name: null, employee_id: null, issued_date: r.dt || (r.old && r.old.status === 'issued' ? r.old.issued_date : null) || today() });
          else if (r.mode === 'stock') Object.assign(p, { status: 'in_stock' }, r.old && r.old.status === 'issued' ? { rider_id: null, rider_name: null, employee_id: null, issued_date: null } : {});
          if (r.mode === 'keep' && r.dt && r.old.status === 'issued') p.issued_date = r.dt;
          if (r.ch) p.charger_given = /^(y|yes|true|1|given)$/.test(r.ch);
          const res = r.old ? await sb.from('prn_printers').update(p).eq('id', r.old.id).select('id') : await sb.from('prn_printers').insert(p).select('id');
          if (res.error || !(res.data || []).length) bad.push(`Row ${r.n} (${r.sn}): ${res.error ? err(res.error) : 'no access'}`); else ok++;
        }
        closeModal(); toast(`${ok} saved${bad.length ? ', ' + bad.length + ' not saved' : ''}`); if (bad.length) alert('Not saved:\n' + bad.slice(0, 30).join('\n')); refresh();
      };
    };
  }

  // ---------------------------------------------------------------- copy printers already issued in Tool Issuance (the tool records are not changed)
  async function importModal(d) {
    const tt = await sb.from('tool_types').select('id, name, active').order('name');
    if (tt.error) { toast('Could not load tools: ' + tt.error.message); return; }
    const types = tt.data || [];
    openModal(`<h2 style="margin-top:0">Copy from Tool Issuance</h2>
      <p class="hint" style="margin-top:0">Every barcode printer still with a rider in <b>Tool Issuance</b> becomes a printer record here (status Issued). The Tool Issuance records are <b>not changed</b>. Records copied before are skipped, so you can run this again safely. Company and Model can be filled in later (Edit, or Upload Excel by S/N).</p>
      <div class="form-row"><label>Which tools are barcode printers?</label><div id="pr-imp-types" style="max-height:180px;overflow:auto;border:1px solid #e3e7f2;border-radius:8px;padding:6px 10px">${types.map((t) => `<label style="display:block;padding:3px 0"><input type="checkbox" value="${t.id}" ${/printer|barcode/i.test(t.name) ? 'checked' : ''}> ${esc(t.name)}${t.active ? '' : ' <span class="hint">(inactive)</span>'}</label>`).join('')}</div></div>
      <div class="form-row"><label>Company for these printers (optional)</label><input id="pr-imp-co" list="pr-dl-co" placeholder="e.g. Zebra"></div>
      <div class="form-row"><label>Model (optional)</label><input id="pr-imp-mo" list="pr-dl-mo" placeholder="e.g. ZD220"></div>${datalists(d)}
      <button class="btn" type="button" id="pr-imp-chk">Check what will be copied</button><div id="pr-imp-res" style="margin-top:10px"></div>`);
    document.getElementById('pr-imp-chk').onclick = async () => {
      const ids = [...document.querySelectorAll('#pr-imp-types input[type=checkbox]:checked')].map((c) => c.value);
      const box = document.getElementById('pr-imp-res'); if (!ids.length) { box.innerHTML = '<p class="pr-bad">Tick at least one tool.</p>'; return; }
      box.innerHTML = 'Checking…';
      let rows; try { rows = await fvFetchAll(() => sb.from('tool_issuances').select('id, rider_id, region_id, issued_date, serial_number, recovered_on, tool_type_id, profiles!rider_id(full_name, employee_id, status, region_id)').in('tool_type_id', ids).order('issued_date', { ascending: false }).order('id')); }
      catch (e) { box.innerHTML = `<p class="pr-bad">Could not load: ${esc(e.message || e)}</p>`; return; }
      const done = new Set(d.printers.map((x) => x.source_tool_issuance_id).filter(Boolean)), sns = new Set(d.printers.map((x) => (x.sn || '').trim().toLowerCase()).filter(Boolean));
      const keep = [], skip = { copied: 0, back: 0, older: 0, sn: 0 }, seen = new Set();
      rows.forEach((r) => {
        if (done.has(r.id)) { skip.copied++; return; }
        if (r.recovered_on) { skip.back++; return; }
        const sn = (r.serial_number || '').trim(), k = sn ? 'sn:' + sn.toLowerCase() : 'r:' + r.rider_id;   // the newest record per S/N (or per rider when there is no S/N)
        if (seen.has(k)) { skip.older++; return; } seen.add(k);
        if (sn && sns.has(sn.toLowerCase())) { skip.sn++; return; }
        keep.push(r);
      });
      box.innerHTML = `<p><b>${keep.length}</b> printer${keep.length === 1 ? '' : 's'} will be copied.</p><p class="hint">Skipped: ${skip.copied} copied before · ${skip.back} already taken back (recovered) · ${skip.older} older records of the same printer / rider · ${skip.sn} S/N already in the printer list.</p>
        ${keep.length ? `<div class="pr-prev"><table class="pr-t"><thead><tr><th>Rider</th><th>Employee ID</th><th>Issued</th><th>S/N</th></tr></thead><tbody>${keep.slice(0, 300).map((r) => `<tr><td>${esc(r.profiles ? r.profiles.full_name : '')}${r.profiles && r.profiles.status !== 'active' ? ' <span class="pr-chip x">not active</span>' : ''}</td><td>${esc(r.profiles ? r.profiles.employee_id : '')}</td><td>${fd(r.issued_date)}</td><td class="mono">${esc(r.serial_number || '—')}</td></tr>`).join('')}</tbody></table></div>
        <button class="btn-primary" type="button" id="pr-imp-go" style="margin-top:10px">Copy ${keep.length} printer${keep.length === 1 ? '' : 's'}</button>` : ''}`;
      const go = document.getElementById('pr-imp-go'); if (go) go.onclick = async () => {
        go.disabled = true; const co = document.getElementById('pr-imp-co').value.trim() || null, mo = document.getElementById('pr-imp-mo').value.trim() || null;
        let ok = 0; const bad = [];
        for (let i = 0; i < keep.length; i += 50) {
          go.textContent = `Copying ${Math.min(i + 50, keep.length)} of ${keep.length}…`;
          const batch = keep.slice(i, i + 50).map((r) => ({ sn: (r.serial_number || '').trim() || null, company: co, model: mo, status: 'issued', rider_id: r.rider_id, rider_name: r.profiles ? r.profiles.full_name : null, employee_id: r.profiles ? r.profiles.employee_id : null,
            region_id: r.region_id || (r.profiles ? r.profiles.region_id : null), issued_date: r.issued_date, charger_given: false, remark: 'Copied from Tool Issuance', source_tool_issuance_id: r.id }));
          const res = await sb.from('prn_printers').insert(batch).select('id');
          if (res.error) { for (const one of batch) { const r1 = await sb.from('prn_printers').insert(one).select('id'); if (r1.error) bad.push(`${one.rider_name || ''} (${one.employee_id || ''}): ${err(r1.error)}`); else ok++; } } else ok += (res.data || []).length;
        }
        closeModal(); toast(`${ok} printer${ok === 1 ? '' : 's'} copied`); if (bad.length) alert('Not copied:\n' + bad.slice(0, 30).join('\n')); refresh();
      };
    };
  }

  // ---------------------------------------------------------------- page: Printer Repairs
  function pageRepairs(host, d) {
    const tabs = [['reported', 'Faults reported'], ['sent', 'Sent for repair'], ['closed', 'Closed']];
    const inTab = (r) => P.rtab === 'closed' ? ['repaired', 'irreparable', 'cancelled'].includes(r.status) : r.status === P.rtab;
    const list = d.repairs.filter(inTab).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const cnt = (t) => d.repairs.filter((r) => t === 'closed' ? ['repaired', 'irreparable', 'cancelled'].includes(r.status) : r.status === t).length;
    host.innerHTML = `<div class="pr-tabs">${tabs.map(([v, l]) => `<button type="button" data-t="${v}" class="${P.rtab === v ? 'on' : ''}">${l} (${cnt(v)})</button>`).join('')}</div>
      <div class="pr-acts"><button class="btn outline" id="pr-rdl" type="button">⬇ Download Excel</button><span class="hint" style="align-self:center">To record a fault yourself: Barcode Printers → the printer → Fault.</span></div>
      ${list.length ? `<div class="pr-tw"><table class="pr-t"><thead><tr><th>Printer</th><th>Rider / place</th><th>Fault</th><th>Reported</th><th>Status</th><th>${P.rtab === 'closed' ? 'Result' : ''}</th><th></th></tr></thead><tbody>
        ${list.map((r) => { const x = d.byId.get(r.printer_id) || {}; return `<tr data-id="${r.id}"><td><b class="mono">${esc(x.sn || '—')}</b> <span class="pr-sub">${esc((x.company || '') + ' ' + (x.model || ''))}</span></td><td>${r.rider_name ? esc(r.rider_name) : x.city || x.region_id ? '📍 ' + esc(place(x)) : '—'} <span class="pr-sub">${esc(r.rider_employee_id || '')}</span></td>
          <td class="w">${esc(r.fault || '')}${r.remark ? `<div class="pr-sub">${esc(r.remark)}</div>` : ''}</td><td>${fd(r.reported_at)}<div class="pr-sub">${r.reported_by_rider ? 'by rider' : 'by staff'}</div></td><td>${chip(RST, r.status)}${r.sent_date ? `<div class="pr-sub">sent ${fd(r.sent_date)}</div>` : ''}</td>
          <td class="w">${r.returned_date ? fd(r.returned_date) + ' ' : ''}${esc(r.outcome_remark || '')}</td>
          <td>${r.status === 'reported' ? '<button class="btn small" data-a="send">Send for repair</button> <button class="btn small outline" data-a="cancel">Cancel</button>' : ''}${r.status === 'sent' ? '<button class="btn small success" data-a="fixed">Repaired</button> <button class="btn small danger" data-a="dead">Cannot repair</button>' : ''}</td></tr>`; }).join('')}</tbody></table></div>`
      : '<div class="card"><p class="hint" style="margin:0">Nothing here.</p></div>'}`;
    host.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { P.rtab = b.dataset.t; pageRepairs(host, d); }));
    host.querySelector('#pr-rdl').onclick = async () => {
      const rows = d.repairs.map((r) => { const x = d.byId.get(r.printer_id) || {}; return { 'S/N': x.sn || '', Company: x.company || '', Model: x.model || '', Rider: r.rider_name || '', 'Employee ID': r.rider_employee_id || '', Fault: r.fault || '', Details: r.remark || '', Reported: (r.reported_at || '').slice(0, 10), By: r.reported_by_rider ? 'Rider' : 'Staff', Status: (RST[r.status] || [r.status])[0], 'Sent date': r.sent_date || '', 'Returned date': r.returned_date || '', Result: r.outcome_remark || '' }; });
      if (!rows.length) { toast('Nothing to download'); return; }
      try { await ensureXLSX(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Printer repairs'); await fhSaveXlsx(wb, `printer-repairs-${today()}.xlsx`); } catch (_e) { downloadCSV(`printer-repairs-${today()}.csv`, toCSV(rows)); }
    };
    host.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { const r = d.repairs.find((x) => x.id === b.closest('tr').dataset.id); repairStep(d, r, b.dataset.a); }));
  }
  function repairStep(d, r, a) {
    const x = d.byId.get(r.printer_id) || {};
    const head = `<p class="hint" style="margin-top:0">S/N ${esc(x.sn || '—')} · ${esc(r.fault || '')}${r.rider_name ? ' · ' + esc(r.rider_name) : place(x) ? ' · ' + esc(place(x)) : ''}</p>`;
    const done = async (rp, pp, msg) => {
      const a1 = await sb.from('prn_repairs').update(rp).eq('id', r.id).select('id');
      if (a1.error || !(a1.data || []).length) { toast('Could not save' + (a1.error ? ': ' + err(a1.error) : '')); return false; }
      if (pp && !(await save(x.id, pp))) return false;
      toast(msg); closeModal(); P.data = null; await renderPrinters(state.view); return true;
    };
    if (a === 'send') {
      openModal(`<h2 style="margin-top:0">Send for repair</h2>${head}<form id="pr-rf"><div class="form-row"><label>Sent on *</label><input type="date" id="pr-r-dt" required max="${today()}" value="${today()}"></div>
        <div class="form-row"><label>Sent to / remark</label><input id="pr-r-rm" maxlength="160" placeholder="e.g. Vendor name"></div>
        ${x.rider_id ? `<div class="form-row"><label><input type="checkbox" id="pr-r-rep"> Give ${esc(x.rider_name || 'the rider')} a replacement printer now</label></div>` : ''}
        <button class="btn-primary" type="submit">Send for repair</button></form>`);
      document.getElementById('pr-rf').onsubmit = async (e) => {
        e.preventDefault(); const rep = document.getElementById('pr-r-rep') && document.getElementById('pr-r-rep').checked;
        const ok = await done({ status: 'sent', sent_date: document.getElementById('pr-r-dt').value, outcome_remark: document.getElementById('pr-r-rm').value.trim() || null }, { status: 'in_repair' }, 'Sent for repair');
        if (ok && rep) { const d2 = await load(true); const rider = d2.riders.find((p) => p.id === x.rider_id); issueModal(d2, null); const inp = document.getElementById('pr-i-r'); if (inp && rider) inp.value = riderLabel(rider); }
      };
    } else if (a === 'cancel') {
      if (!confirm('Cancel this fault report? (for example, the printer works after all)')) return;
      done({ status: 'cancelled', outcome_remark: 'Cancelled' }, null, 'Fault report cancelled');
    } else if (a === 'fixed') {
      const sameRider = x.rider_id && !d.printers.some((p) => p.id !== x.id && p.rider_id === x.rider_id && p.status === 'issued');
      openModal(`<h2 style="margin-top:0">Repaired</h2>${head}<form id="pr-rf"><div class="form-row"><label>Received back on *</label><input type="date" id="pr-r-dt" required max="${today()}" value="${today()}"></div>
        <div class="form-row"><label>Remark</label><input id="pr-r-rm" maxlength="160"></div>
        <div class="form-row"><label>Now</label><select id="pr-r-to">${x.rider_id ? `<option value="rider" ${sameRider ? 'selected' : ''}>Give it back to ${esc(x.rider_name || 'the rider')}</option>` : x.region_id && x.issued_date ? `<option value="rider" selected>Give it back to ${esc(place(x))} (no named rider)</option>` : ''}<option value="stock" ${sameRider || (!x.rider_id && x.region_id && x.issued_date) ? '' : 'selected'}>Put it in stock</option></select></div>
        <button class="btn-primary" type="submit">Save</button></form>`);
      document.getElementById('pr-rf').onsubmit = (e) => {
        e.preventDefault(); const to = document.getElementById('pr-r-to').value;
        done({ status: 'repaired', returned_date: document.getElementById('pr-r-dt').value, outcome_remark: document.getElementById('pr-r-rm').value.trim() || r.outcome_remark || null },
          to === 'rider' ? { status: 'issued' } : { status: 'in_stock', rider_id: null, rider_name: null, employee_id: null, city: null, issued_date: null, charger_given: false, remark: 'Back from repair' }, 'Saved as repaired');
      };
    } else if (a === 'dead') {
      openModal(`<h2 style="margin-top:0">Cannot be repaired</h2>${head}<form id="pr-rf"><div class="form-row"><label>Remark</label><input id="pr-r-rm" maxlength="160"></div><p class="hint">The printer is marked <b>Retired</b>.${x.rider_id ? ' Then issue another printer to ' + esc(x.rider_name || 'the rider') + ' from Barcode Printers.' : ''}</p><button class="btn-primary danger" type="submit">Mark as cannot be repaired</button></form>`);
      document.getElementById('pr-rf').onsubmit = (e) => { e.preventDefault(); done({ status: 'irreparable', returned_date: today(), outcome_remark: document.getElementById('pr-r-rm').value.trim() || null }, { status: 'retired', rider_id: null, rider_name: null, employee_id: null, city: null, charger_given: false, remark: 'Could not be repaired' }, 'Printer retired'); };
    }
  }


  // ---------------------------------------------------------------- COVERAGE (v130): working roster riders per region and city, against printers (and POS)
  const norm = (t) => String(t || '').trim().toLowerCase();
  async function loadCov(withPos) {
    const safe = (pr) => pr.then((r) => (Array.isArray(r) ? r : (r && r.data) || [])).catch(() => []);
    const [regs, subs, roster, hot, riders, pos] = await Promise.all([
      safe(sb.from('regions').select('id, name, approved_headcount, active').order('name')),
      safe(sb.from('sub_regions').select('id, name, region_id, approved_headcount').order('name')),
      safe(fvFetchAll(() => sb.from('roster_entries').select('id, rider_id, region_id, sub_region_id, hotspot, status').neq('status', 'removed').order('id'))),
      safe(sb.from('hotspots').select('name, region_id, sub_region_id').limit(5000)),
      safe(fvFetchAll(() => sb.from('profiles').select('id, full_name, employee_id, status').eq('role', 'rider').order('id'))),
      withPos ? safe(fvFetchAll(() => sb.from('pos_machines').select('id, status, rider_id, employee_id, region_id, sub_region_id').order('id'))) : Promise.resolve([])
    ]);
    const c = { regs: regs.filter((r) => r.active !== false), subs, riders, pos, regName: new Map(regs.map((r) => [r.id, r.name])), subName: new Map(subs.map((x) => [x.id, x.name])), rid: new Map(riders.map((r) => [r.id, r])) };
    const hotKey = new Map(hot.map((h) => [h.region_id + '|' + norm(h.name), h.sub_region_id]));
    c.work = new Map();
    roster.forEach((e) => { if (!e.rider_id || c.work.has(e.rider_id)) return; c.work.set(e.rider_id, { region: e.region_id, sub: e.sub_region_id || hotKey.get(e.region_id + '|' + norm(e.hotspot)) || null }); });
    c.subByName = new Map(subs.map((x) => [x.region_id + '|' + norm(x.name), x.id]));
    c.rosterOk = roster.length > 0;
    return c;
  }
  // one table row per region, with its cities under it; a city typed on a printer that is not a sub-region gets its own row
  function covTable(c, d, withPos) {
    const rows = new Map();
    const mk = (id, name, approved) => ({ id, name, approved, working: 0, prRider: 0, prArea: 0, prStock: 0, prRepair: 0, prChg: 0, noPr: 0, pos: 0, noPos: 0 });
    const R = (rid) => { const k = rid || '-'; if (!rows.has(k)) rows.set(k, { ...mk(k, rid ? (c.regName.get(rid) || regName(rid) || 'Unknown') : 'No region', rid ? (c.regs.find((x) => x.id === rid) || {}).approved_headcount : null), subs: new Map() }); return rows.get(k); };
    const S = (reg, key, name, approved) => { const k = key || '-'; if (!reg.subs.has(k)) reg.subs.set(k, mk(k, name || 'No city set', approved)); return reg.subs.get(k); };
    const subKey = (rid, sid) => sid ? ['s:' + sid, c.subName.get(sid) || '?', (c.subs.find((x) => x.id === sid) || {}).approved_headcount] : ['-', 'No city set', null];
    const both = (rid, sk, fn) => { const r = R(rid); fn(r); fn(S(r, sk[0], sk[1], sk[2])); };
    const mineOnly = !(isSuperAdmin() || state.profile.role !== 'team_lead') ? new Set(state.myRegionIds || []) : null;
    (mineOnly ? c.regs.filter((r) => mineOnly.has(r.id)) : c.regs).forEach((r) => R(r.id));
    // printers held by named riders / given to a region-city
    const prHolders = new Set(), posHolders = new Set();
    d.printers.forEach((x) => {
      const live = x.status === 'issued' || x.status === 'in_repair';
      const w = x.rider_id && c.work.get(x.rider_id);
      const rid = (w && w.region) || x.region_id || null;
      let sk;
      if (w) sk = subKey(rid, w.sub);
      else if (x.city) { const sid = c.subByName.get(rid + '|' + norm(x.city)); sk = sid ? subKey(rid, sid) : ['c:' + norm(x.city), x.city + ' (city)', null]; }
      else sk = ['-', 'No city set', null];
      if (live && x.rider_id) { if (prHolders.has(x.rider_id)) return; prHolders.add(x.rider_id); }
      both(rid, sk, (o) => { if (live) { if (x.rider_id) o.prRider++; else o.prArea++; if (x.status === 'in_repair') o.prRepair++; if (!x.charger_given) o.prChg++; } else if (x.status === 'in_stock') o.prStock++; });
    });
    if (withPos) c.pos.forEach((m) => {
      if (!(m.status === 'issued' || m.status === 'in_repair')) return;
      const key = m.rider_id || (norm(m.employee_id) ? 'e:' + norm(m.employee_id) : m.id); if (posHolders.has(key)) return; posHolders.add(key);
      const w = m.rider_id && c.work.get(m.rider_id);
      both((w && w.region) || m.region_id, subKey(null, (w && w.sub) || m.sub_region_id), (o) => { o.pos++; });
    });
    const noPr = [];
    c.work.forEach((w, rid) => {
      if (mineOnly && !mineOnly.has(w.region)) return;
      const sk = subKey(w.region, w.sub);
      both(w.region, sk, (o) => { o.working++; });
      if (!prHolders.has(rid)) { both(w.region, sk, (o) => { o.noPr++; }); const p = c.rid.get(rid); noPr.push({ rid, name: p ? p.full_name : '—', emp: p ? p.employee_id : '', region: w.region, sub: w.sub }); }
      const pr = c.rid.get(rid);
      if (withPos && !posHolders.has(rid) && !(pr && norm(pr.employee_id) && posHolders.has('e:' + norm(pr.employee_id)))) both(w.region, sk, (o) => { o.noPos++; });
    });
    rows.forEach((r) => [r, ...r.subs.values()].forEach((o) => {
      o.prTotal = o.prRider + o.prArea;
      o.prPct = o.working ? Math.round(Math.min(o.prTotal, o.working) / o.working * 100) : null;
      o.posPct = o.working ? Math.round(Math.min(o.pos, o.working) / o.working * 100) : null;
      o.prNeed = Math.max(0, Math.max(o.approved || 0, o.working) - o.prTotal - o.prStock);
    }));
    const list = [...rows.values()].filter((r) => r.working || r.prTotal || r.prStock || r.pos || r.id !== '-').sort((a, b) => a.name.localeCompare(b.name));
    list.forEach((r) => { r.subList = [...r.subs.values()].filter((x) => x.working || x.prTotal || x.prStock || x.pos).sort((a, b) => (a.id === '-') - (b.id === '-') || a.name.localeCompare(b.name)); if (r.subList.length === 1 && r.subList[0].id === '-') r.subList = []; });
    const T = mk('t', 'Total', null); list.forEach((r) => Object.keys(T).forEach((k) => { if (typeof T[k] === 'number' && typeof r[k] === 'number') T[k] += r[k]; }));
    T.prTotal = T.prRider + T.prArea; T.prPct = T.working ? Math.round(Math.min(T.prTotal, T.working) / T.working * 100) : null; T.posPct = T.working ? Math.round(Math.min(T.pos, T.working) / T.working * 100) : null; T.prNeed = list.reduce((a, r) => a + r.prNeed, 0);
    return { list, T, noPr };
  }
  const pctCell = (p) => p == null ? '<span class="pr-sub">—</span>' : `<span class="pr-cov"><i><em class="${p >= 90 ? 'g' : p >= 60 ? 'a' : 'r'}" style="width:${p}%"></em></i><b>${p}%</b></span>`;
  async function covXl(rows, sheet, file) { try { await ensureXLSX(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{}]), sheet); await fhSaveXlsx(wb, file); } catch (_e) { downloadCSV(file.replace(/\.xlsx$/, '.csv'), toCSV(rows)); } }

  async function pageCoverage(host, d, both) {
    host.innerHTML = '<div class="mono">Loading the roster…</div>';
    const c = await loadCov(both);
    const cv = covTable(c, d, both);
    if (both && !isSuperAdmin()) host.insertAdjacentHTML('afterbegin', '');
    const T = cv.T, regOpts = '<option value="">All regions</option>' + cv.list.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
    const kp = both
      ? [['Working riders', T.working], ['Riders with POS', T.pos], ['POS coverage', T.posPct == null ? '—' : T.posPct + '%'], ['Barcode printers issued', T.prTotal], ['Barcode coverage', T.prPct == null ? '—' : T.prPct + '%'], ['Riders without POS', T.noPos]]
      : [['Working riders', T.working], ['Printers with riders', T.prRider], ['Printers to region / city', T.prArea], ['Coverage', T.prPct == null ? '—' : T.prPct + '%'], ['In stock', T.prStock], ['Printers needed', T.prNeed]];
    const head = both
      ? '<th>Region / City</th><th>Approved</th><th>Working riders</th><th>POS issued</th><th>POS coverage</th><th>Without POS</th><th>Barcode issued</th><th>Barcode coverage</th><th>Printers in stock</th>'
      : '<th>Region / City</th><th>Approved</th><th>Working riders</th><th>To riders</th><th>To region / city</th><th>Total issued</th><th>Coverage</th><th>In stock</th><th>In repair</th><th>Charger pending</th><th>Needed</th>';
    const cells = (o) => both
      ? `<td class="n">${o.approved == null ? '—' : o.approved}</td><td class="n">${o.working}</td><td class="n">${o.pos}</td><td>${pctCell(o.posPct)}</td><td class="n ${o.noPos ? 'red' : ''}">${o.noPos}</td><td class="n">${o.prTotal}${o.prArea ? ` <span class="pr-sub">(${o.prArea} to area)</span>` : ''}</td><td>${pctCell(o.prPct)}</td><td class="n">${o.prStock || '—'}</td>`
      : `<td class="n">${o.approved == null ? '—' : o.approved}</td><td class="n">${o.working}</td><td class="n">${o.prRider}</td><td class="n">${o.prArea}</td><td class="n"><b>${o.prTotal}</b></td><td>${pctCell(o.prPct)}</td><td class="n">${o.prStock || '—'}</td><td class="n">${o.prRepair || '—'}</td><td class="n ${o.prChg ? 'amb' : ''}">${o.prChg || '—'}</td><td class="n ${o.prNeed ? 'red' : ''}">${o.prNeed || '—'}</td>`;
    host.innerHTML = `
      ${!c.rosterOk ? '<div class="card" style="border-left:4px solid #E0A020"><b>The roster could not be read with your access</b>, so "Working riders" shows 0. Printer counts are still correct.</div>' : ''}
      ${both && !isSuperAdmin() ? '<div class="card" style="border-left:4px solid #E0A020">POS numbers are shown only to the Super Admin.</div>' : ''}
      <div class="pr-kpis">${kp.map(([l, v]) => `<div class="pr-k" style="cursor:default"><small>${l}</small><b>${v}</b></div>`).join('')}</div>
      <div class="card" style="padding:12px 14px"><div class="pr-bar" style="margin-bottom:8px"><b style="flex:1;font-size:15px">${both ? 'POS and barcode printer coverage by region and city' : 'Barcode printer coverage by region and city'}</b>
        <select id="pc-reg">${regOpts}</select><label class="pr-sub" style="display:flex;gap:5px;align-items:center"><input type="checkbox" id="pc-open" checked> show cities</label><button class="btn small outline" id="pc-dl" type="button">⬇ Excel</button></div>
        <p class="hint" style="margin:0 0 8px">Working riders = active riders on the roster, placed by their roster region and sub-region (city). ${both ? 'POS issued = riders holding a POS. ' : 'To riders = printers held by a named rider; To region / city = printers given to a region / city for riders not on the roster. '}Coverage = issued ÷ working riders (100% at most).${both ? '' : ' Needed = the larger of Approved headcount and Working riders, minus printers issued, minus printers in stock.'}</p>
        <div class="pr-tw" style="max-height:calc(100vh - 330px)"><table class="pr-t pr-cv"><thead><tr>${head}</tr></thead><tbody id="pc-rows"></tbody><tfoot><tr><td><b>Total</b></td>${cells(T)}</tr></tfoot></table></div></div>
      ${both ? '' : `<div class="card" style="margin-top:12px;padding:12px 14px"><div class="pr-bar" style="margin-bottom:8px"><b style="flex:1;font-size:15px">Roster riders without their own printer (<span id="pc-nn">${cv.noPr.length}</span>)</b><input type="search" id="pc-q" placeholder="Search name or ID" style="max-width:200px"><button class="btn small outline" id="pc-dl2" type="button">⬇ Excel</button></div>
        <p class="hint" style="margin:0 0 8px">Some of them may share a printer given to their region / city.</p><div id="pc-no"></div></div>`}`;
    const draw = () => {
      const rg = host.querySelector('#pc-reg').value, open = host.querySelector('#pc-open').checked;
      host.querySelector('#pc-rows').innerHTML = cv.list.filter((r) => !rg || r.id === rg).map((r) => `<tr class="rg"><td><b>${esc(r.name)}</b></td>${cells(r)}</tr>` + (open ? r.subList.map((x) => `<tr><td style="padding-left:26px">${esc(x.name)}</td>${cells(x)}</tr>`).join('') : '')).join('') || '<tr><td colspan="12" class="pr-sub">Nothing to show.</td></tr>';
      const no = host.querySelector('#pc-no'); if (!no) return;
      const q = norm(host.querySelector('#pc-q').value);
      const np = cv.noPr.filter((x) => (!rg || x.region === rg) && (!q || norm(x.name + ' ' + x.emp).includes(q)));
      host.querySelector('#pc-nn').textContent = np.length;
      no.innerHTML = np.length ? `<div class="pr-tw" style="max-height:340px"><table class="pr-t"><thead><tr><th>Rider</th><th>Employee ID</th><th>Region</th><th>City</th><th></th></tr></thead><tbody>${np.slice(0, 300).map((x) => `<tr><td>${esc(x.name)}</td><td class="mono">${esc(x.emp)}</td><td>${esc(c.regName.get(x.region) || '')}</td><td>${esc(c.subName.get(x.sub) || '')}</td><td><button class="btn small" data-iss="${x.rid}">Issue printer</button></td></tr>`).join('')}</tbody></table></div>${np.length > 300 ? '<p class="pr-sub">First 300 shown — download for all.</p>' : ''}` : '<p class="pr-sub">Every roster rider here has a printer.</p>';
      no.querySelectorAll('[data-iss]').forEach((b) => (b.onclick = async () => { const d2 = await load(true); const r = d2.riders.find((p) => p.id === b.dataset.iss); issueModal(d2, null); const inp = document.getElementById('pr-i-r'); if (inp && r) inp.value = riderLabel(r); }));
    };
    draw();
    host.querySelector('#pc-reg').onchange = draw; host.querySelector('#pc-open').onchange = draw; const q = host.querySelector('#pc-q'); if (q) q.oninput = draw;
    host.querySelector('#pc-dl').onclick = () => {
      const out = []; cv.list.forEach((r) => [r, ...r.subList].forEach((o, i) => out.push(both
        ? { Region: r.name, City: i ? o.name : '(whole region)', Approved: o.approved ?? '', 'Working riders': o.working, 'POS issued': o.pos, 'POS coverage %': o.posPct ?? '', 'Without POS': o.noPos, 'Barcode issued': o.prTotal, 'Barcode coverage %': o.prPct ?? '', 'Printers in stock': o.prStock }
        : { Region: r.name, City: i ? o.name : '(whole region)', Approved: o.approved ?? '', 'Working riders': o.working, 'To riders': o.prRider, 'To region / city': o.prArea, 'Total issued': o.prTotal, 'Coverage %': o.prPct ?? '', 'In stock': o.prStock, 'In repair': o.prRepair, 'Charger pending': o.prChg, Needed: o.prNeed })));
      covXl(out, 'Coverage', both ? 'device-coverage.xlsx' : 'barcode-coverage.xlsx');
    };
    const dl2 = host.querySelector('#pc-dl2'); if (dl2) dl2.onclick = () => covXl(cv.noPr.map((x) => ({ Rider: x.name, 'Employee ID': x.emp, Region: c.regName.get(x.region) || '', City: c.subName.get(x.sub) || '' })), 'Without printer', 'riders-without-printer.xlsx');
  }

  // ---------------------------------------------------------------- router entry
  window.renderPrinters = async function (view) {
    css();
    const main = document.getElementById('main-content'); const top = document.getElementById('topbar-actions'); if (top) top.innerHTML = '';
    main.innerHTML = '<div class="empty-state">Loading…</div>';
    let d; try { d = await load(true); } catch (e) { main.innerHTML = missing(e) ? SETUP : `<div class="empty-state">Could not load: ${esc(e.message || e)}</div>`; return; }
    const host = document.createElement('div'); main.innerHTML = ''; main.appendChild(host);
    if (view === 'prn_repairs') pageRepairs(host, d); else if (view === 'prn_dash') await pageCoverage(host, d, false); else if (view === 'prn_devcov') await pageCoverage(host, d, true); else pageStock(host, d);
  };

  // ---------------------------------------------------------------- rider: printer card on My Devices (after the POS part)
  const origMy = window.renderMyPos;
  if (typeof origMy === 'function') {
    window.renderMyPos = async function () {
      await origMy.apply(this, arguments);
      css();
      const main = document.getElementById('main-content'); if (!main || state.view !== 'my_pos') return;
      let ps = [], rp = [];
      try {
        const [a, b] = await Promise.all([sb.from('prn_printers').select('*').eq('rider_id', state.user.id).neq('status', 'retired'), sb.from('prn_repairs').select('*').eq('rider_id', state.user.id).order('created_at', { ascending: false }).limit(10)]);
        if (a.error) return; ps = a.data || []; rp = b.data || [];
      } catch (_e) { return; }
      if (!ps.length || main.querySelector('#my-prn')) return;
      const box = document.createElement('div'); box.id = 'my-prn'; box.style.marginTop = '14px';
      box.innerHTML = `<h3 style="margin:0 0 8px">🖨 My barcode printer${ps.length > 1 ? 's' : ''}</h3>` + ps.map((x) => { const o = rp.find((r) => r.printer_id === x.id && (r.status === 'reported' || r.status === 'sent'));
        return `<div class="card"><div class="pr-my"><div style="font-size:30px">🖨</div><div style="flex:1;min-width:180px"><b>${esc((x.company || 'Barcode printer') + ' ' + (x.model || ''))}</b> ${chip(ST, x.status)}<div class="hint" style="margin:2px 0 0">S/N ${esc(x.sn || '—')} · issued ${fd(x.issued_date)} · ${x.charger_given ? 'charger given' : 'charger pending'}</div>
          ${o ? `<div class="hint" style="margin:4px 0 0">🔧 Fault reported (${esc(o.fault || '')}): ${o.status === 'sent' ? 'sent for repair' : 'waiting for your incharge'}.</div>` : ''}</div>
          ${x.status === 'issued' && !o ? `<button class="btn small outline" type="button" data-prf="${x.id}">🔧 Report a fault</button>` : ''}</div></div>`; }).join('');
      main.appendChild(box);
      box.querySelectorAll('[data-prf]').forEach((b) => (b.onclick = () => faultModal(null, ps.find((x) => x.id === b.dataset.prf), true)));
    };
  }
})();
