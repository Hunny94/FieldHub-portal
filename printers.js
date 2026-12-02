/* FieldHub — Portable Devices → Barcode Printers (v129). Loaded after app.js and uses its globals (sb, state, toast, openModal …).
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
  const P = { data: null, f: { q: '', st: '', reg: '', co: '', ch: '' }, shown: 200, rtab: 'reported' };
  const SETUP = '<div class="empty-state"><p>Barcode Printers are not set up yet.</p><p class="hint">Ask the Super Admin to run <b>migration_78.sql</b> in Supabase (SQL Editor), then reopen this page.</p></div>';
  const missing = (e) => e && /relation|does not exist|schema cache|prn_/i.test(e.message || '');
  const err = (e) => (missing(e) ? 'Please run migration_78.sql in Supabase first.' : /row-level security|permission/i.test(e.message || '') ? 'You do not have access to this printer or region.' : /prn_printers_sn_uq|duplicate key/i.test(e.message || '') ? 'This S/N is already in the list.' : e.message);
  const regName = (id) => ((state.regions || []).find((r) => r.id === id) || {}).name || '';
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
    P.data = { printers, repairs, riders: mine, byId: new Map(printers.map((x) => [x.id, x])) };
    return P.data;
  }
  const openRepair = (d, id) => d.repairs.find((r) => r.printer_id === id && (r.status === 'reported' || r.status === 'sent'));
  const riderLabel = (p) => `${p.full_name || ''} · ${p.employee_id || ''}`;
  const findRider = (d, txt) => { const t = String(txt || '').trim().toLowerCase(); if (!t) return null; return d.riders.find((p) => riderLabel(p).toLowerCase() === t) || d.riders.find((p) => (p.employee_id || '').toLowerCase() === t) || null; };
  const datalists = (d) => `<datalist id="pr-dl-r">${d.riders.map((p) => `<option value="${esc(riderLabel(p))}">`).join('')}</datalist>
    <datalist id="pr-dl-co">${[...new Set(d.printers.map((x) => x.company).filter(Boolean))].sort().map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
    <datalist id="pr-dl-mo">${[...new Set(d.printers.map((x) => x.model).filter(Boolean))].sort().map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;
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
    return d.printers.filter((x) => (!f.st || (f.st === 'charger' ? x.status === 'issued' && !x.charger_given : x.status === f.st)) && (!f.reg || (f.reg === '-' ? !x.region_id : x.region_id === f.reg)) && (!f.co || x.company === f.co)
      && (!q || [x.sn, x.company, x.model, x.rider_name, x.employee_id, regName(x.region_id), x.remark].join(' ').toLowerCase().includes(q)));
  }
  function pageStock(host, d) {
    const n = (fn) => d.printers.filter(fn).length;
    const k = [['', 'All printers', d.printers.length], ['issued', 'Issued', n((x) => x.status === 'issued')], ['in_stock', 'In stock', n((x) => x.status === 'in_stock')], ['in_repair', 'In repair', n((x) => x.status === 'in_repair')], ['charger', 'Charger pending', n((x) => x.status === 'issued' && !x.charger_given)], ['retired', 'Retired', n((x) => x.status === 'retired')]];
    const list = filtered(d), shown = list.slice(0, P.shown);
    const cos = [...new Set(d.printers.map((x) => x.company).filter(Boolean))].sort();
    const regs = [...new Set(d.printers.map((x) => x.region_id).filter(Boolean))].map((id) => [id, regName(id)]).sort((a, b) => a[1].localeCompare(b[1]));
    host.innerHTML = `${datalists(d)}
      <div class="pr-kpis">${k.map(([v, l, c]) => `<div class="pr-k ${P.f.st === v && v ? 'on' : ''}" data-k="${v}"><small>${l}</small><b>${c}</b></div>`).join('')}</div>
      <div class="pr-acts"><button class="btn" id="pr-issue" type="button">＋ Issue a printer</button><button class="btn outline" id="pr-add" type="button">＋ Add printer</button><button class="btn outline" id="pr-up" type="button">⬆ Upload Excel</button>
        <button class="btn outline" id="pr-imp" type="button" title="Create printer records from barcode printers already issued in Tool Issuance">⇩ Copy from Tool Issuance</button><button class="btn outline" id="pr-dl" type="button">⬇ Download Excel</button></div>
      <div class="pr-bar"><input type="search" id="pr-q" placeholder="Search S/N, company, model, rider, Employee ID…" value="${esc(P.f.q)}">
        <select id="pr-st"><option value="">All statuses</option>${Object.entries(ST).map(([v, [l]]) => `<option value="${v}" ${P.f.st === v ? 'selected' : ''}>${l}</option>`).join('')}<option value="charger" ${P.f.st === 'charger' ? 'selected' : ''}>Charger pending</option></select>
        <select id="pr-reg"><option value="">All regions</option><option value="-" ${P.f.reg === '-' ? 'selected' : ''}>No region (main store)</option>${regs.map(([id, nm]) => `<option value="${id}" ${P.f.reg === id ? 'selected' : ''}>${esc(nm)}</option>`).join('')}</select>
        <select id="pr-co"><option value="">All companies</option>${cos.map((c) => `<option ${P.f.co === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <span class="pr-sub">Showing ${shown.length} of ${list.length}</span></div>
      ${d.printers.length ? `<div class="pr-tw"><table class="pr-t"><thead><tr><th>S/N</th><th>Company</th><th>Model</th><th>Status</th><th>Rider</th><th>Region</th><th>Issued</th><th>Charger</th><th></th></tr></thead><tbody>
        ${shown.map((x) => { const o = openRepair(d, x.id); return `<tr data-id="${x.id}"><td class="mono"><b>${esc(x.sn || '—')}</b></td><td>${esc(x.company || '—')}</td><td>${esc(x.model || '—')}</td>
          <td>${chip(ST, x.status)}${o ? ` <span class="pr-chip a" title="${esc(o.fault || '')}">🔧 ${o.status === 'sent' ? 'at repair' : 'fault'}</span>` : ''}</td>
          <td>${x.rider_name ? `${esc(x.rider_name)} <span class="pr-sub">${esc(x.employee_id || '')}</span>` : '<span class="pr-sub">—</span>'}</td><td>${esc(regName(x.region_id) || '—')}</td><td>${fd(x.issued_date)}</td>
          <td>${x.status === 'issued' || x.status === 'in_repair' ? `<button type="button" class="pr-ch" data-ch="${x.id}" title="Click to change">${x.charger_given ? '<span class="pr-chip g">Given</span>' : '<span class="pr-chip a">Pending</span>'}</button>` : '<span class="pr-sub">—</span>'}</td>
          <td>${x.status === 'in_stock' ? `<button class="btn small" data-act="issue">Issue</button> ` : ''}${x.status === 'issued' ? `<button class="btn small outline" data-act="back">Take back</button> ${o ? '' : '<button class="btn small outline" data-act="fault">Fault</button> '}` : ''}<button class="btn small outline" data-act="edit">Edit</button> <button class="btn small outline" data-act="hist">History</button>${canDelete() ? ' <button class="btn small danger" data-act="del">Delete</button>' : ''}</td></tr>`; }).join('')}</tbody></table></div>
        ${list.length > shown.length ? `<p style="text-align:center"><button class="btn outline" id="pr-more" type="button">Show more</button></p>` : ''}`
      : `<div class="card"><p style="margin-top:0"><b>No printers yet.</b></p><p class="hint">Start with <b>Copy from Tool Issuance</b> (creates a record for every barcode printer already issued as a tool), or <b>Upload Excel</b>, or <b>Add printer</b>.</p></div>`}`;
    const set = () => { P.f.q = host.querySelector('#pr-q').value; P.f.st = host.querySelector('#pr-st').value; P.f.reg = host.querySelector('#pr-reg').value; P.f.co = host.querySelector('#pr-co').value; P.shown = 200; pageStock(host, d); const q = host.querySelector('#pr-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); };
    let tq = null; host.querySelector('#pr-q').oninput = () => { clearTimeout(tq); tq = setTimeout(set, 250); };
    ['#pr-st', '#pr-reg', '#pr-co'].forEach((s) => (host.querySelector(s).onchange = set));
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
      if (a === 'issue') issueModal(d, x); else if (a === 'back') backModal(d, x); else if (a === 'fault') faultModal(d, x); else if (a === 'edit') editModal(d, x); else if (a === 'hist') histModal(x);
      else if (a === 'del') delPrinter(x);
    }));
  }

  function editModal(d, x) {
    openModal(`<h2 style="margin-top:0">${x ? 'Edit printer' : 'Add printer'}</h2>${datalists(d)}<form id="pr-ef">
      <div class="form-row"><label>Company *</label><input id="pr-e-co" list="pr-dl-co" required maxlength="60" value="${esc(x ? x.company : '')}" placeholder="e.g. Zebra"></div>
      <div class="form-row"><label>Model *</label><input id="pr-e-mo" list="pr-dl-mo" required maxlength="60" value="${esc(x ? x.model : '')}" placeholder="e.g. ZD220"></div>
      <div class="form-row"><label>S/N (serial number) *</label><input id="pr-e-sn" required maxlength="60" value="${esc(x ? x.sn : '')}"></div>
      ${!x || x.status !== 'issued' ? `<div class="form-row"><label>Region (where it is kept)</label><select id="pr-e-reg">${regionOptions(x ? x.region_id : '')}</select></div>` : ''}
      ${x && x.status === 'issued' ? `<div class="form-row"><label>Issued date</label><input type="date" id="pr-e-dt" max="${today()}" value="${x.issued_date || ''}"></div>` : ''}
      <div class="form-row"><label>Remark</label><input id="pr-e-rm" maxlength="200" value="${esc(x ? x.remark : '')}"></div>
      ${x && (x.status === 'in_stock' || x.status === 'retired') ? `<div class="form-row"><label><input type="checkbox" id="pr-e-ret" ${x.status === 'retired' ? 'checked' : ''}> Retired (not usable any more)</label></div>` : ''}
      <button class="btn-primary" type="submit">Save</button></form>`);
    document.getElementById('pr-ef').onsubmit = async (e) => {
      e.preventDefault();
      const v = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : undefined; };
      const patch = { company: v('pr-e-co'), model: v('pr-e-mo'), sn: v('pr-e-sn'), remark: v('pr-e-rm') || null };
      if (document.getElementById('pr-e-reg')) patch.region_id = v('pr-e-reg') || null;
      if (document.getElementById('pr-e-dt')) patch.issued_date = v('pr-e-dt') || null;
      const ret = document.getElementById('pr-e-ret'); if (ret) patch.status = ret.checked ? 'retired' : 'in_stock';
      if (!x) { patch.status = 'in_stock'; patch.charger_given = false; }
      if (await save(x && x.id, patch, x ? 'Saved' : 'Printer added')) { closeModal(); refresh(); }
    };
  }

  function issueModal(d, x) {
    const stock = d.printers.filter((p) => p.status === 'in_stock');
    if (!x && !stock.length) { toast('No printer is in stock. Add one first, or take one back.'); return; }
    openModal(`<h2 style="margin-top:0">Issue a barcode printer</h2>${datalists(d)}<form id="pr-if">
      <div class="form-row"><label>Printer *</label>${x ? `<input disabled value="${esc((x.company || '') + ' ' + (x.model || '') + ' · S/N ' + (x.sn || '—'))}">` : `<select id="pr-i-p" required><option value="">— choose a printer in stock —</option>${stock.map((p) => `<option value="${p.id}">${esc((p.sn || '—') + ' · ' + (p.company || '') + ' ' + (p.model || '') + (p.region_id ? ' · ' + regName(p.region_id) : ''))}</option>`).join('')}</select>`}</div>
      <div class="form-row"><label>Rider * <span class="hint">(type a name or Employee ID)</span></label><input id="pr-i-r" list="pr-dl-r" required autocomplete="off" placeholder="Name · Employee ID"></div>
      <div class="form-row"><label>Issued date *</label><input type="date" id="pr-i-dt" required max="${today()}" value="${today()}"></div>
      <div class="form-row"><label><input type="checkbox" id="pr-i-ch"> Charger given with the printer</label></div>
      <p class="hint">The rider gets a notice and sees the printer on <b>My Devices</b>.</p>
      <button class="btn-primary" type="submit">Issue printer</button></form>`);
    document.getElementById('pr-if').onsubmit = async (e) => {
      e.preventDefault();
      const id = x ? x.id : document.getElementById('pr-i-p').value; if (!id) { toast('Choose a printer'); return; }
      const r = findRider(d, document.getElementById('pr-i-r').value); if (!r) { toast('Choose a rider from the list (name · Employee ID)'); return; }
      const has = d.printers.find((p) => p.rider_id === r.id && p.status === 'issued');
      if (has && !confirm(`${r.full_name} already has a printer (S/N ${has.sn || '—'}). Issue another one as well?`)) return;
      if (await save(id, { status: 'issued', rider_id: r.id, rider_name: r.full_name, employee_id: r.employee_id, region_id: r.region_id || null, issued_date: document.getElementById('pr-i-dt').value, charger_given: document.getElementById('pr-i-ch').checked, remark: null }, 'Printer issued to ' + r.full_name)) { closeModal(); refresh(); }
    };
  }

  function backModal(d, x) {
    openModal(`<h2 style="margin-top:0">Take back printer</h2><p class="hint" style="margin-top:0">${esc((x.company || '') + ' ' + (x.model || ''))} · S/N ${esc(x.sn || '—')} from <b>${esc(x.rider_name || '')}</b> (${esc(x.employee_id || '')})</p><form id="pr-bf">
      <div class="form-row"><label>Reason *</label><select id="pr-b-why" required><option value="">— choose —</option><option>Rider resigned / left</option><option>Rider moved to another job</option><option>Replaced with another printer</option><option>Not needed any more</option><option>Other</option></select></div>
      <div class="form-row"><label>Remark</label><input id="pr-b-rm" maxlength="160"></div>
      <div class="form-row"><label><input type="checkbox" id="pr-b-ret"> The printer is not usable — mark it Retired</label></div>
      <button class="btn-primary" type="submit">Take back</button></form>`);
    document.getElementById('pr-bf').onsubmit = async (e) => {
      e.preventDefault();
      const why = document.getElementById('pr-b-why').value, rm = document.getElementById('pr-b-rm').value.trim();
      if (await save(x.id, { status: document.getElementById('pr-b-ret').checked ? 'retired' : 'in_stock', rider_id: null, rider_name: null, employee_id: null, issued_date: null, charger_given: false, remark: why + (rm ? ' — ' + rm : '') }, 'Printer taken back')) { closeModal(); refresh(); }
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
    const rows = list.map((x) => ({ 'S/N': x.sn || '', Company: x.company || '', Model: x.model || '', Status: (ST[x.status] || [x.status])[0], Rider: x.rider_name || '', 'Employee ID': x.employee_id || '', Region: regName(x.region_id), 'Issued date': x.issued_date || '', 'Charger given': x.status === 'issued' ? (x.charger_given ? 'Yes' : 'No') : '', Remark: x.remark || '' }));
    if (!rows.length) { toast('Nothing to download'); return; }
    try { await ensureXLSX(); const wb = XLSX.utils.book_new(); const ws = XLSX.utils.json_to_sheet(rows); ws['!cols'] = [16, 12, 14, 11, 22, 12, 16, 12, 12, 30].map((w) => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, 'Barcode printers'); await fhSaveXlsx(wb, `barcode-printers-${today()}.xlsx`); }
    catch (_e) { downloadCSV(`barcode-printers-${today()}.csv`, toCSV(rows)); }
  }

  // ---------------------------------------------------------------- Excel upload (new S/N added, existing S/N updated; blank cells never erase)
  function uploadModal(d) {
    openModal(`<h2 style="margin-top:0">Upload printers (Excel / CSV)</h2>
      <p class="hint" style="margin-top:0">Columns: <b>Company</b>, <b>Model</b>, <b>S/N</b>, and optionally <b>Employee ID</b> (issues it to that rider), <b>Issued date</b>, <b>Charger given</b> (Yes/No), <b>Region</b>, <b>Remark</b>. A new S/N is added; an S/N already in the list is updated (empty cells change nothing). The file is only read, never stored.</p>
      <p><button class="btn small outline" type="button" id="pr-tpl">⬇ Download template</button></p>
      <div class="form-row"><label>Excel or CSV file</label><input type="file" id="pr-file" accept=".xlsx,.xls,.csv"></div><div id="pr-up-prev"></div>`);
    document.getElementById('pr-tpl').onclick = async () => {
      try { await ensureXLSX(); const wb = XLSX.utils.book_new(); const ws = XLSX.utils.aoa_to_sheet([['Company', 'Model', 'S/N', 'Employee ID', 'Issued date', 'Charger given', 'Region', 'Remark'], ['Zebra', 'ZD220', 'ZB-0001', '', '', '', '', 'In main store'], ['Zebra', 'ZD220', 'ZB-0002', 'EMP1001', today(), 'Yes', '', '']]);
        ws['!cols'] = [12, 12, 14, 13, 12, 13, 16, 24].map((w) => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, 'Printers'); await fhSaveXlsx(wb, 'barcode-printers-template.xlsx'); } catch (e) { toast('Could not make the template: ' + (e.message || e)); }
    };
    document.getElementById('pr-file').onchange = async (ev) => {
      const f = ev.target.files[0], box = document.getElementById('pr-up-prev'); if (!f) return;
      let raw; try { await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true }); raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: true }); } catch (e) { box.innerHTML = `<p class="pr-bad">Could not read this file: ${esc(e.message || e)}</p>`; return; }
      if (!raw.length || raw.length > 3000) { box.innerHTML = `<p class="pr-bad">${raw.length ? 'Please upload at most 3,000 rows at a time.' : 'The file has no rows.'}</p>`; return; }
      const key = (o, ...names) => { const k = Object.keys(o).find((x) => names.includes(x.toLowerCase().replace(/[^a-z]/g, ''))); return k ? String(o[k] instanceof Date ? o[k].toISOString().slice(0, 10) : o[k]).trim() : ''; };
      const iso = (t) => { if (!t) return ''; let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; m = t.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/); if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; if (/^\d{5}$/.test(t)) return new Date(Math.round((+t - 25569) * 864e5)).toISOString().slice(0, 10); return 'bad'; };
      const bySn = new Map(d.printers.filter((x) => x.sn).map((x) => [x.sn.trim().toLowerCase(), x])), seen = new Set();
      const rows = raw.map((o, i) => {
        const r = { n: i + 2, co: key(o, 'company', 'brand', 'make'), mo: key(o, 'model'), sn: key(o, 'sn', 'serialnumber', 'serial', 'serialno'), emp: key(o, 'employeeid', 'empid', 'employee'), dt: iso(key(o, 'issueddate', 'date', 'issuedate')), ch: key(o, 'chargergiven', 'charger').toLowerCase(), reg: key(o, 'region'), rm: key(o, 'remark', 'remarks', 'note') };
        r.old = r.sn ? bySn.get(r.sn.toLowerCase()) : null; r.rider = r.emp ? findRider(d, r.emp) : null;
        r.regId = r.reg ? ((state.regions || []).find((g) => g.name.toLowerCase() === r.reg.toLowerCase()) || {}).id : null;
        r.problem = !r.sn ? 'No S/N' : seen.has(r.sn.toLowerCase()) ? 'S/N appears twice in the file' : (!r.old && (!r.co || !r.mo)) ? 'New printer needs Company and Model' : r.emp && !r.rider ? 'No rider with this Employee ID (or outside your access)' : r.dt === 'bad' ? 'Date not understood — use 2026-12-02 or 02/12/2026' : r.reg && !r.regId ? 'Region not found' : (r.old && r.rider && r.old.status === 'issued' && r.old.rider_id && r.old.rider_id !== r.rider.id) ? `Issued to ${r.old.rider_name} now — take it back first` : '';
        if (r.sn) seen.add(r.sn.toLowerCase());
        r.what = r.problem ? '' : r.old ? (r.rider && r.old.rider_id !== r.rider.id ? 'Update + issue' : 'Update') : (r.rider ? 'Add + issue' : 'Add to stock');
        return r;
      }).filter((r) => r.sn || r.co || r.mo || r.emp);
      const good = rows.filter((r) => !r.problem);
      box.innerHTML = `<p><b>${rows.length} rows</b> · <span class="pr-ok">${good.length} ready</span>${rows.length - good.length ? ` · <span class="pr-bad">${rows.length - good.length} with a problem (skipped)</span>` : ''}</p>
        <div class="pr-prev"><table class="pr-t"><thead><tr><th>Row</th><th>S/N</th><th>Company</th><th>Model</th><th>Rider</th><th>Will do</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.n}</td><td class="mono">${esc(r.sn)}</td><td>${esc(r.co)}</td><td>${esc(r.mo)}</td><td>${esc(r.rider ? r.rider.full_name : r.emp)}</td><td class="${r.problem ? 'pr-bad' : 'pr-ok'}">${esc(r.problem || r.what)}</td></tr>`).join('')}</tbody></table></div>
        ${good.length ? `<button class="btn-primary" type="button" id="pr-up-go" style="margin-top:10px">Save ${good.length} row${good.length === 1 ? '' : 's'}</button>` : ''}`;
      const go = document.getElementById('pr-up-go'); if (go) go.onclick = async () => {
        go.disabled = true; let ok = 0; const bad = [];
        for (let i = 0; i < good.length; i++) {
          const r = good[i]; go.textContent = `Saving ${i + 1} of ${good.length}…`;
          const p = {}; if (r.co) p.company = r.co; if (r.mo) p.model = r.mo; if (r.rm) p.remark = r.rm; if (r.regId) p.region_id = r.regId;
          if (!r.old) p.sn = r.sn;
          if (r.rider) Object.assign(p, { status: 'issued', rider_id: r.rider.id, rider_name: r.rider.full_name, employee_id: r.rider.employee_id, region_id: r.rider.region_id || p.region_id || null, issued_date: r.dt || today() });
          else if (!r.old) p.status = 'in_stock';
          if (r.dt && (r.rider || (r.old && r.old.status === 'issued'))) p.issued_date = r.dt;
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
      ${list.length ? `<div class="pr-tw"><table class="pr-t"><thead><tr><th>Printer</th><th>Rider</th><th>Fault</th><th>Reported</th><th>Status</th><th>${P.rtab === 'closed' ? 'Result' : ''}</th><th></th></tr></thead><tbody>
        ${list.map((r) => { const x = d.byId.get(r.printer_id) || {}; return `<tr data-id="${r.id}"><td><b class="mono">${esc(x.sn || '—')}</b> <span class="pr-sub">${esc((x.company || '') + ' ' + (x.model || ''))}</span></td><td>${esc(r.rider_name || '—')} <span class="pr-sub">${esc(r.rider_employee_id || '')}</span></td>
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
    const head = `<p class="hint" style="margin-top:0">S/N ${esc(x.sn || '—')} · ${esc(r.fault || '')}${r.rider_name ? ' · ' + esc(r.rider_name) : ''}</p>`;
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
        <div class="form-row"><label>Now</label><select id="pr-r-to">${x.rider_id ? `<option value="rider" ${sameRider ? 'selected' : ''}>Give it back to ${esc(x.rider_name || 'the rider')}</option>` : ''}<option value="stock" ${sameRider ? '' : 'selected'}>Put it in stock</option></select></div>
        <button class="btn-primary" type="submit">Save</button></form>`);
      document.getElementById('pr-rf').onsubmit = (e) => {
        e.preventDefault(); const to = document.getElementById('pr-r-to').value;
        done({ status: 'repaired', returned_date: document.getElementById('pr-r-dt').value, outcome_remark: document.getElementById('pr-r-rm').value.trim() || r.outcome_remark || null },
          to === 'rider' ? { status: 'issued' } : { status: 'in_stock', rider_id: null, rider_name: null, employee_id: null, issued_date: null, charger_given: false, remark: 'Back from repair' }, 'Saved as repaired');
      };
    } else if (a === 'dead') {
      openModal(`<h2 style="margin-top:0">Cannot be repaired</h2>${head}<form id="pr-rf"><div class="form-row"><label>Remark</label><input id="pr-r-rm" maxlength="160"></div><p class="hint">The printer is marked <b>Retired</b>.${x.rider_id ? ' Then issue another printer to ' + esc(x.rider_name || 'the rider') + ' from Barcode Printers.' : ''}</p><button class="btn-primary danger" type="submit">Mark as cannot be repaired</button></form>`);
      document.getElementById('pr-rf').onsubmit = (e) => { e.preventDefault(); done({ status: 'irreparable', returned_date: today(), outcome_remark: document.getElementById('pr-r-rm').value.trim() || null }, { status: 'retired', rider_id: null, rider_name: null, employee_id: null, charger_given: false, remark: 'Could not be repaired' }, 'Printer retired'); };
    }
  }

  // ---------------------------------------------------------------- router entry
  window.renderPrinters = async function (view) {
    css();
    const main = document.getElementById('main-content'); const top = document.getElementById('topbar-actions'); if (top) top.innerHTML = '';
    main.innerHTML = '<div class="empty-state">Loading…</div>';
    let d; try { d = await load(true); } catch (e) { main.innerHTML = missing(e) ? SETUP : `<div class="empty-state">Could not load: ${esc(e.message || e)}</div>`; return; }
    const host = document.createElement('div'); main.innerHTML = ''; main.appendChild(host);
    if (view === 'prn_repairs') pageRepairs(host, d); else pageStock(host, d);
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
