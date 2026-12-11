/* FieldHub — v185: Roster Change Requests.
   An Area Incharge (or Regional POC) asks for a change for a rider of HIS OWN team: day off, shift, sub-region / city,
   hotspot, or region (only one of his own regions). He gives the reason and when: "as soon as approved" or "from a date".
   The Super Admin approves (and may change the timing) or rejects with a note. Approved changes are written into the
   roster by the database itself (on the date, if one was picked) and appear in the Roster Change Log.
   The requester can withdraw a pending request. Admin can see all requests. Needs migration_85.sql.
   v188: compact list (or cards) with tick-boxes — approve / reject / withdraw many at once; two new kinds of request
   (needs migration_87.sql): "New trainee (On Job Training)" and "Move a trainee to the roster". */
(function () {
  'use strict';
  const esc = (s) => escapeHtml(s == null ? '' : String(s));
  const fd = (d) => (d ? formatDate(d) : '—');
  const fdt = (d) => (d ? formatDateTime(d) : '—');
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const role = () => (state.profile && state.profile.role) || '';
  const isRequester = () => ['team_lead', 'regional_poc'].includes(role());
  const canSee = () => isSuperAdmin() || role() === 'admin' || isRequester();
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const FIELD = { day_off: 'Day off', shift_id: 'Shift', sub_region_id: 'Sub-region / City', hotspot: 'Hotspot / Area', region_id: 'Region' };
  const ST = { pending: ['Waiting for approval', 'a'], scheduled: ['Approved — will apply on date', 'n'], applied: ['Approved & applied', 'g'], rejected: ['Rejected', 'r'], cancelled: ['Withdrawn', 'x'], failed: ['Could not apply', 'r'] };
  const chip = (k) => { const [t, c] = ST[k] || [k, 'x']; return `<span class="rc-chip ${c}">${esc(t)}</span>`; };
  const SETUP = '<div class="empty-state"><p>Roster change requests are not set up yet.</p><p class="hint">Ask the Super Admin to run <b>migration_85.sql</b> in Supabase (SQL Editor), then reopen this page.</p></div>';
  const missing = (e) => e && /relation|does not exist|schema cache|roster_change_requests|fh_roster_req/i.test(e.message || '');
  const err = (e) => (missing(e) ? 'Please run migration_85.sql in Supabase first.' : /row-level security|permission/i.test(e.message || '') ? 'You can only ask for changes for riders of your own team.' : (e && e.message) || 'Something went wrong');
  const regAll = () => (typeof fhRegAll === 'function' ? fhRegAll() : state.regions) || [];
  const regName = (id) => (regAll().find((r) => r.id === id) || {}).name || '';
  const KIND = { change: ['Roster change', 'n'], ojt_add: ['New trainee (OJT)', 'g'], ojt_move: ['Trainee → Roster', 'a'] };
  const kindOf = (r) => r.kind || 'change';
  const kchip = (r) => { const [t, c] = KIND[kindOf(r)] || [kindOf(r), 'x']; return `<span class="rc-k ${c}">${esc(t)}</span>`; };
  const SETUP87 = 'Trainee requests are not set up yet. Ask the Super Admin to run migration_87.sql in Supabase (SQL Editor).';
  let VIEW = 'list'; try { VIEW = localStorage.getItem('fh_rc_view') || 'list'; } catch (_e) { /* */ }
  const C = { tab: 'pending', q: '', reg: '', kind: '', data: null, sel: new Set() };

  function css() {
    if (document.getElementById('rc-css')) return;
    const s = document.createElement('style'); s.id = 'rc-css';
    s.textContent = `
    .rc-tabs{display:inline-flex;flex-wrap:wrap;background:#f0f2f8;border-radius:12px;padding:3px;gap:2px}
    .rc-tabs button{all:unset;cursor:pointer;padding:8px 15px;border-radius:9px;font-size:13px;font-weight:600;color:#4a537a}
    .rc-tabs button.on{background:#1E2A6E;color:#fff;box-shadow:0 4px 10px -4px rgba(30,42,110,.6)} .rc-tabs b{display:inline-block;min-width:18px;padding:0 5px;margin-left:5px;border-radius:9px;background:rgba(0,0,0,.08);font-size:11px;text-align:center}
    .rc-tabs button.on b{background:rgba(255,255,255,.22)}
    .rc-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0}
    .rc-bar input[type=search]{flex:1 1 220px;min-width:180px;height:38px;border:1px solid #dfe3ee;border-radius:10px;padding:0 12px;font:inherit;font-size:13px;background:#fff}
    .rc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px}
    .rc-card{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:13px 15px;box-shadow:0 8px 20px -16px rgba(20,28,80,.35);display:flex;flex-direction:column;gap:8px}
    .rc-card h4{margin:0;font-size:15px;color:#151C3F;display:flex;gap:8px;align-items:center;flex-wrap:wrap} .rc-card h4 small{font-weight:500;color:#6a7397;font-size:12px}
    .rc-ch{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:13px;background:#f6f7fc;border-radius:10px;padding:8px 10px}
    .rc-ch span{color:#6a7397;font-size:12px;white-space:nowrap} .rc-ch em{font-style:normal;color:#151C3F} .rc-ch s{color:#9aa1bd} .rc-ch b{color:#1E2A6E}
    .rc-meta{font-size:12px;color:#6a7397;line-height:1.5} .rc-meta b{color:#3a426a;font-weight:600}
    .rc-why{font-size:13px;color:#2f3658;border-left:3px solid #c9d2ff;padding:2px 0 2px 9px}
    .rc-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:auto}
    .rc-chip{display:inline-block;padding:2px 10px;border-radius:99px;font-size:11.5px;font-weight:600;white-space:nowrap}
    .rc-chip.g{background:#e0f3e6;color:#1f6b3a} .rc-chip.a{background:#fdf0d5;color:#9a6a0a} .rc-chip.r{background:#fde7e1;color:#b0391b} .rc-chip.n{background:#e8eefc;color:#2c4aa8} .rc-chip.x{background:#eef0f6;color:#6a7397}
    .rc-when{display:flex;gap:8px;flex-wrap:wrap} .rc-when label{display:flex;gap:7px;align-items:center;border:1px solid #dfe3ee;border-radius:10px;padding:8px 12px;cursor:pointer;font-size:13px;font-weight:600;color:#1E2A6E}
    .rc-when label:has(input:checked){background:#1E2A6E;color:#fff;border-color:#1E2A6E} .rc-when label{position:relative} .rc-when input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none} .rc-when label:has(input:focus-visible){box-shadow:0 0 0 3px rgba(74,91,194,.3)}
    .rc-cur{font-size:12.5px;background:#f6f7fc;border-radius:10px;padding:8px 10px;margin:-4px 0 10px;color:#3a426a;line-height:1.6}
    .rc-row{display:grid;grid-template-columns:1fr 1fr;gap:10px} @media (max-width:560px){.rc-row{grid-template-columns:1fr}}
    .rc-f.changed select,.rc-f.changed input{border-color:#4A5BC2!important;box-shadow:0 0 0 2px rgba(74,91,194,.18)!important}
    .rc-k{display:inline-block;padding:1px 8px;border-radius:6px;font-size:10.5px;font-weight:700;letter-spacing:.3px;text-transform:uppercase;white-space:nowrap}
    .rc-k.n{background:#e8eefc;color:#2c4aa8} .rc-k.g{background:#e0f3e6;color:#1f6b3a} .rc-k.a{background:#fdf0d5;color:#9a6a0a}
    .rc-vt{display:inline-flex;background:#f0f2f8;border-radius:10px;padding:3px;margin-left:auto} .rc-vt button{all:unset;cursor:pointer;padding:6px 11px;border-radius:8px;font-size:12.5px;font-weight:600;color:#4a537a} .rc-vt button.on{background:#fff;color:#1E2A6E;box-shadow:0 2px 6px -2px rgba(20,28,80,.3)}
    .rc-selbar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#1E2A6E;color:#fff;border-radius:12px;padding:8px 12px;margin:0 0 10px;box-shadow:0 10px 24px -14px rgba(20,28,80,.7)}
    .rc-selbar b{margin-right:6px} .rc-selbar .btn{margin:0} .rc-selbar .btn.outline{background:transparent!important;color:#fff!important;border-color:rgba(255,255,255,.45)!important;box-shadow:none!important}
    .rc-tbl{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid #e3e7f2;border-radius:14px;overflow:hidden;font-size:13px}
    .rc-tbl th{position:sticky;top:0;background:#f6f7fc;text-align:left;font-size:11px;letter-spacing:.5px;text-transform:uppercase;color:#6a7397;padding:8px 10px;border-bottom:1px solid #e3e7f2;white-space:nowrap}
    .rc-tbl td{padding:8px 10px;border-bottom:1px solid #eef0f6;vertical-align:top} .rc-tbl tr:last-child td{border-bottom:0} .rc-tbl tr.sel td{background:#f2f5ff} .rc-tbl tr:hover td{background:#fafbff}
    .rc-tbl .who b{display:block;color:#151C3F;font-size:13.5px} .rc-tbl .who small{color:#6a7397;font-size:11.5px}
    .rc-tbl .chg{line-height:1.5} .rc-tbl .chg div{white-space:nowrap} .rc-tbl .chg span{color:#6a7397;font-size:11.5px;margin-right:4px} .rc-tbl .chg s{color:#9aa1bd} .rc-tbl .chg b{color:#1E2A6E}
    .rc-tbl .why{max-width:260px;color:#2f3658} .rc-tbl .meta{font-size:11.5px;color:#6a7397;white-space:nowrap;line-height:1.5}
    .rc-tbl .acts{white-space:nowrap;text-align:right} .rc-tbl .acts .btn{margin:1px}
    .rc-tbl input[type=checkbox],.rc-card input[type=checkbox]{width:17px;height:17px;accent-color:#1E2A6E;cursor:pointer}
    .rc-tw{overflow:auto;max-width:100%}
    .rc-grid.compact{grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px} .rc-grid.compact .rc-card{padding:10px 12px;gap:6px}
    .rc-card.sel{outline:2px solid #4A5BC2}
    .rc-pick{display:grid;gap:10px} .rc-pick button{all:unset;cursor:pointer;display:flex;gap:12px;align-items:center;border:1px solid #dfe3ee;border-radius:14px;padding:12px 14px;background:#fff}
    .rc-pick button:hover,.rc-pick button:focus-visible{border-color:#4A5BC2;box-shadow:0 0 0 3px rgba(74,91,194,.15)} .rc-pick i{font-style:normal;font-size:22px;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef1fa}
    .rc-pick b{display:block;color:#151C3F;font-size:14.5px} .rc-pick span{font-size:12.5px;color:#6a7397}
    @media (max-width:700px){.rc-tbl .why{max-width:none}.rc-tbl thead{display:none}.rc-tbl tr{display:grid;grid-template-columns:28px 1fr;border-bottom:1px solid #eef0f6}.rc-tbl td{border:0;padding:4px 8px}.rc-tbl td:first-child{grid-row:span 7}.rc-tbl .acts{text-align:left}}
    html.fh-dark .rc-vt{background:#0f1538} html.fh-dark .rc-vt button{color:#c3cae8} html.fh-dark .rc-vt button.on{background:#273066;color:#fff}
    html.fh-dark .rc-tbl{background:#171e46;border-color:#273066} html.fh-dark .rc-tbl th{background:#0f1538;color:#9aa6d6;border-color:#273066} html.fh-dark .rc-tbl td{border-color:#222a5c}
    html.fh-dark .rc-tbl tr.sel td{background:#1d2766} html.fh-dark .rc-tbl tr:hover td{background:#1a2152} html.fh-dark .rc-tbl .who b{color:#eef1ff} html.fh-dark .rc-tbl .why{color:#dfe5ff} html.fh-dark .rc-tbl .chg b{color:#c9d2ff}
    html.fh-dark .rc-selbar{background:#E0B23B;color:#151C3F} html.fh-dark .rc-selbar .btn.outline{color:#151C3F!important;border-color:rgba(0,0,0,.35)!important}
    html.fh-dark .rc-pick button{background:#171e46;border-color:#273066} html.fh-dark .rc-pick b{color:#eef1ff} html.fh-dark .rc-pick i{background:#1d2558}
    html.fh-dark .rc-k.n{background:#1d2a66;color:#b9c8ff} html.fh-dark .rc-k.g{background:#173d2b;color:#7ee2a8} html.fh-dark .rc-k.a{background:#3d3115;color:#ffd27a}
    .rc-empty{padding:28px;text-align:center;color:#6a7397;background:#fff;border:1px dashed #d6dbea;border-radius:14px}
    html.fh-dark .rc-tabs{background:#0f1538} html.fh-dark .rc-tabs button{color:#c3cae8} html.fh-dark .rc-tabs button.on{background:#E0B23B;color:#151C3F}
    html.fh-dark .rc-card,html.fh-dark .rc-empty{background:#171e46;border-color:#273066} html.fh-dark .rc-card h4{color:#eef1ff}
    html.fh-dark .rc-ch,html.fh-dark .rc-cur{background:#0f1538;color:#c3cae8} html.fh-dark .rc-ch em{color:#e8ecff} html.fh-dark .rc-ch b{color:#c9d2ff} html.fh-dark .rc-why{color:#dfe5ff;border-color:#3a4a9a}
    html.fh-dark .rc-bar input[type=search]{background:#0f1538;border-color:#273066;color:#e8ecff}
    html.fh-dark .rc-when label{border-color:#273066;color:#c9d2ff} html.fh-dark .rc-when label:has(input:checked){background:#E0B23B;color:#151C3F;border-color:#E0B23B}
    html.fh-dark .rc-chip.g{background:#173d2b;color:#7ee2a8} html.fh-dark .rc-chip.a{background:#3d3115;color:#ffd27a} html.fh-dark .rc-chip.r{background:#45201a;color:#ffb0a6} html.fh-dark .rc-chip.n{background:#1d2a66;color:#b9c8ff} html.fh-dark .rc-chip.x{background:#262d55;color:#aab2d6}
    `;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- data
  async function load() {
    const res = await fvFetchAll(() => sb.from('roster_change_requests').select('*').order('requested_at', { ascending: false }).order('id'));
    C.data = res;
    return res;
  }
  async function lookups() {
    if (C.lk) return C.lk;
    const [sh, sr] = await Promise.all([
      sb.from('shift_types').select('id, name').order('name'),
      sb.from('sub_regions').select('id, name, region_id, active').order('name')
    ]);
    C.lk = { shifts: sh.data || [], subs: sr.data || [] };
    return C.lk;
  }
  function label(field, v) {
    if (v == null || v === '') return '—';
    if (field === 'region_id') return regName(v) || '(region)';
    if (field === 'shift_id') return ((C.lk && C.lk.shifts.find((s) => s.id === v)) || {}).name || '(shift)';
    if (field === 'sub_region_id') return ((C.lk && C.lk.subs.find((s) => s.id === v)) || {}).name || '(sub-region)';
    return String(v);
  }
  const changeLines = (r) => Object.keys(r.changes || {}).map((k) => {
    const c = r.changes[k] || {};
    return `<span>${esc(FIELD[k] || k)}</span><em><s>${esc(c.old_label || label(k, c.old))}</s> → <b>${esc(c.new_label || label(k, c.new))}</b></em>`;
  }).join('');
  const whenText = (r) => (r.when_mode === 'date' && r.effective_date ? 'From ' + fd(r.effective_date) : 'As soon as approved');

  // ---------------------------------------------------------------- page
  async function renderRosterReq() {
    css();
    const main = document.getElementById('main-content');
    const top = document.getElementById('topbar-actions');
    top.innerHTML = '';
    if (!canSee()) { main.innerHTML = emptyState('You do not have access to this page.'); return; }
    if (!C.data) main.innerHTML = '<div class="mono">Loading…</div>';
    try { await Promise.all([load(), lookups()]); }
    catch (e) { if (missing(e)) { main.innerHTML = SETUP; return; } main.innerHTML = `<div class="empty-state">${esc(err(e))}</div>`; return; }
    if (isRequester() || isSuperAdmin()) top.innerHTML = '<button class="btn" type="button" id="rc-new">+ New request</button>';
    const nb = document.getElementById('rc-new'); if (nb) nb.onclick = () => openChooser();
    const ids = new Set((C.data || []).map((r) => r.id)); [...C.sel].forEach((id) => { if (!ids.has(id)) C.sel.delete(id); });
    draw();
  }
  const canPick = (r) => r.status === 'pending' && (isSuperAdmin() || r.requested_by === state.user.id);
  function draw() {
    const main = document.getElementById('main-content');
    const all = C.data || [];
    const cnt = { pending: 0, scheduled: 0, done: 0, all: all.length };
    all.forEach((r) => { if (r.status === 'pending') cnt.pending++; else if (r.status === 'scheduled') cnt.scheduled++; else cnt.done++; });
    const regs = [...new Set(all.map((r) => r.region_id).filter(Boolean))].map((id) => [id, regName(id)]).sort((a, b) => a[1].localeCompare(b[1]));
    const q = C.q.toLowerCase();
    const rows = all.filter((r) => (C.tab === 'all' || (C.tab === 'done' ? !['pending', 'scheduled'].includes(r.status) : r.status === C.tab))
      && (!C.reg || r.region_id === C.reg) && (!C.kind || kindOf(r) === C.kind)
      && (!q || [r.rider_name, r.employee_id, r.requested_by_name, r.reason, regName(r.region_id), (r.person || {}).mobile].some((x) => String(x || '').toLowerCase().includes(q))));
    const shown = rows.slice(0, 300);
    const pickable = shown.filter(canPick);
    [...C.sel].forEach((id) => { if (!pickable.some((r) => r.id === id)) C.sel.delete(id); });
    const intro = isSuperAdmin() ? 'Area Incharges ask here for roster changes, new trainees (On Job Training) and moving trainees to the roster. Tick several to approve or reject them together.'
      : isRequester() ? 'Ask for a roster change, a new trainee (On Job Training) or moving a trainee to the roster. The Super Admin approves it.'
        : 'All roster change requests and decisions.';
    const n = C.sel.size;
    const selbar = n ? `<div class="rc-selbar"><b>${n} selected</b>
        ${isSuperAdmin() ? '<button class="btn small success" type="button" id="rc-bap">✓ Approve selected</button><button class="btn small danger" type="button" id="rc-brj">✕ Reject selected</button>' : '<button class="btn small outline" type="button" id="rc-bwd">↩ Withdraw selected</button>'}
        <button class="btn small outline" type="button" id="rc-bclr">Clear</button><span id="rc-bmsg" style="font-size:12.5px"></span></div>` : '';
    const body = !rows.length ? `<div class="rc-empty">${C.tab === 'pending' ? 'No requests are waiting.' : 'Nothing to show.'}</div>`
      : VIEW === 'cards' ? `<div class="rc-grid compact">${shown.map(card).join('')}</div>`
        : `<div class="rc-tw"><table class="rc-tbl"><thead><tr>
            <th style="width:30px">${pickable.length ? `<input type="checkbox" id="rc-all" title="Select all on this list" ${n && n === pickable.length ? 'checked' : ''}>` : ''}</th>
            <th>Person</th><th>Request</th><th>Reason</th><th>Asked</th><th>Status</th><th></th></tr></thead><tbody>${shown.map(row).join('')}</tbody></table></div>`;
    main.innerHTML = `
      <p class="hint" style="margin:0 0 10px">${intro}</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <div class="rc-tabs" role="tablist">
          ${[['pending', 'Waiting'], ['scheduled', 'Approved — on a date'], ['done', 'Decided'], ['all', 'All']].map(([k, t]) => `<button type="button" data-t="${k}" class="${C.tab === k ? 'on' : ''}">${t}<b>${cnt[k]}</b></button>`).join('')}
        </div>
        <div class="rc-vt" role="group" aria-label="View"><button type="button" data-v="list" class="${VIEW !== 'cards' ? 'on' : ''}">☰ List</button><button type="button" data-v="cards" class="${VIEW === 'cards' ? 'on' : ''}">▦ Cards</button></div>
      </div>
      <div class="rc-bar">
        <input type="search" id="rc-q" placeholder="Search name, employee ID, mobile, requested by, reason…" value="${esc(C.q)}">
        <select id="rc-kind"><option value="">All kinds</option>${Object.keys(KIND).map((k) => `<option value="${k}" ${C.kind === k ? 'selected' : ''}>${KIND[k][0]}</option>`).join('')}</select>
        <select id="rc-reg"><option value="">All regions</option>${regs.map(([id, nm]) => `<option value="${id}" ${C.reg === id ? 'selected' : ''}>${esc(nm)}</option>`).join('')}</select>
        <button class="btn outline small" type="button" id="rc-dl">⬇ Excel</button>
      </div>
      ${selbar}${body}
      ${rows.length > 300 ? `<p class="hint">Showing the newest 300 of ${rows.length}. Use the search to narrow down.</p>` : ''}`;
    main.querySelectorAll('.rc-tabs button').forEach((b) => { b.onclick = () => { C.tab = b.dataset.t; C.sel.clear(); draw(); }; });
    main.querySelectorAll('.rc-vt button').forEach((b) => { b.onclick = () => { VIEW = b.dataset.v; try { localStorage.setItem('fh_rc_view', VIEW); } catch (_e) { /* */ } draw(); }; });
    const qi = document.getElementById('rc-q'); qi.oninput = () => { C.q = qi.value; clearTimeout(C.qt); C.qt = setTimeout(() => { draw(); const x = document.getElementById('rc-q'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 250); };
    document.getElementById('rc-reg').onchange = (e) => { C.reg = e.target.value; draw(); };
    document.getElementById('rc-kind').onchange = (e) => { C.kind = e.target.value; draw(); };
    document.getElementById('rc-dl').onclick = () => download(rows);
    main.querySelectorAll('[data-ap]').forEach((b) => { b.onclick = () => approveOne(b.dataset.ap); });
    main.querySelectorAll('[data-rj]').forEach((b) => { b.onclick = () => decide(b.dataset.rj, false); });
    main.querySelectorAll('[data-wd]').forEach((b) => { b.onclick = () => withdraw(b.dataset.wd); });
    main.querySelectorAll('[data-pk]').forEach((c) => { c.onchange = () => { if (c.checked) C.sel.add(c.dataset.pk); else C.sel.delete(c.dataset.pk); keepScroll(draw); }; });
    const al = document.getElementById('rc-all'); if (al) al.onchange = () => { if (al.checked) pickable.forEach((r) => C.sel.add(r.id)); else C.sel.clear(); keepScroll(draw); };
    const x = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };
    x('rc-bclr', () => { C.sel.clear(); draw(); });
    x('rc-bap', () => bulkApprove());
    x('rc-brj', () => bulkReject());
    x('rc-bwd', () => bulkWithdraw());
  }
  function keepScroll(fn) { const sc = document.querySelector('.main-area') || document.scrollingElement; const t = sc ? sc.scrollTop : 0; fn(); if (sc) sc.scrollTop = t; }
  // what is asked, as short lines
  function what(r) {
    const k = kindOf(r);
    if (k === 'ojt_add') {
      const p = r.person || {}; const sub = p.sub_region_id ? label('sub_region_id', p.sub_region_id) : '';
      return [['Mobile', esc(p.mobile || '—')], ['Region', esc(regName(r.region_id)) + (sub && sub !== '—' ? ' · ' + esc(sub) : '')], ['Joining', esc(fd(p.joining_date))],
        p.expected_end ? ['Training till', esc(fd(p.expected_end))] : null, p.trainer_name ? ['Trainer', esc(p.trainer_name)] : null].filter(Boolean);
    }
    const lines = Object.keys(r.changes || {}).map((f) => { const c = r.changes[f] || {}; return [FIELD[f] || f, (c.old != null || c.old_label ? `<s>${esc(c.old_label || label(f, c.old))}</s> → ` : '') + `<b>${esc(c.new_label || label(f, c.new))}</b>`]; });
    if (k === 'ojt_move') lines.unshift(['Move', '<b>On Job Training → Roster</b>']);
    return lines;
  }
  function actsOf(r) {
    const mine = r.requested_by === state.user.id; const acts = [];
    if (r.status === 'pending' && isSuperAdmin()) acts.push(`<button class="btn small success" type="button" data-ap="${r.id}" title="${kindOf(r) === 'ojt_move' ? 'Opens Move to Roster' : 'Approve'}">✓ ${kindOf(r) === 'ojt_move' ? 'Move & approve' : 'Approve'}</button>`, `<button class="btn small danger" type="button" data-rj="${r.id}">✕ Reject</button>`);
    if (r.status === 'pending' && mine && !isSuperAdmin()) acts.push(`<button class="btn small outline" type="button" data-wd="${r.id}">↩ Withdraw</button>`);
    return acts;
  }
  function decText(r) {
    if (!r.decided_at) return '';
    return `${r.status === 'cancelled' ? 'Withdrawn' : r.status === 'rejected' ? 'Rejected' : 'Approved'} by <b>${esc(r.decided_by_name || '—')}</b> · ${fdt(r.decided_at)}${r.decision_note ? `<br>Note: ${esc(r.decision_note)}` : ''}${r.status === 'failed' ? `<br><b style="color:#c0392b">${esc(r.apply_note || 'Could not apply')}</b>` : ''}${kindOf(r) === 'ojt_add' && r.status === 'applied' ? '<br>Added to On Job Training' : ''}`;
  }
  function row(r) {
    const pk = canPick(r);
    return `<tr data-id="${r.id}" class="${C.sel.has(r.id) ? 'sel' : ''}">
      <td>${pk ? `<input type="checkbox" data-pk="${r.id}" ${C.sel.has(r.id) ? 'checked' : ''} aria-label="Select ${esc(r.rider_name || '')}">` : ''}</td>
      <td class="who"><b>${esc(r.rider_name || 'Rider')}</b><small>${esc(r.employee_id || '')}${r.employee_id ? ' · ' : ''}${esc(regName(r.region_id))}</small><div style="margin-top:3px">${kchip(r)}</div></td>
      <td class="chg">${what(r).map(([k, v]) => `<div><span>${esc(k)}</span>${v}</div>`).join('')}</td>
      <td class="why">${esc(r.reason || '')}</td>
      <td class="meta"><b>${esc(r.requested_by_name || '—')}</b><br>${fdt(r.requested_at)}${kindOf(r) === 'change' ? `<br>⏱ ${esc(whenText(r))}` : ''}</td>
      <td>${chip(r.status)}${r.decided_at ? `<div class="meta" style="white-space:normal;margin-top:4px;max-width:200px">${decText(r)}</div>` : ''}</td>
      <td class="acts">${actsOf(r).join('')}</td></tr>`;
  }
  function card(r) {
    const pk = canPick(r); const acts = actsOf(r); const dec = decText(r);
    return `<div class="rc-card ${C.sel.has(r.id) ? 'sel' : ''}" data-id="${r.id}">
      <h4>${pk ? `<input type="checkbox" data-pk="${r.id}" ${C.sel.has(r.id) ? 'checked' : ''} aria-label="Select">` : ''}${esc(r.rider_name || 'Rider')} <small>${esc(r.employee_id || '')} · ${esc(regName(r.region_id))}</small> <span style="margin-left:auto">${chip(r.status)}</span></h4>
      <div>${kchip(r)}</div>
      <div class="rc-ch">${what(r).map(([k, v]) => `<span>${esc(k)}</span><em>${v}</em>`).join('')}</div>
      <div class="rc-why">${esc(r.reason || '')}</div>
      <div class="rc-meta">${kindOf(r) === 'change' ? `⏱ <b>${esc(whenText(r))}</b> · ` : ''}Asked by <b>${esc(r.requested_by_name || '—')}</b> · ${fdt(r.requested_at)}</div>
      ${dec ? `<div class="rc-meta">${dec}</div>` : ''}
      ${acts.length ? `<div class="rc-acts">${acts.join('')}</div>` : ''}
    </div>`;
  }

  // ---------------------------------------------------------------- many at once
  async function bulkApprove() {
    const list = (C.data || []).filter((r) => C.sel.has(r.id) && r.status === 'pending');
    const moves = list.filter((r) => kindOf(r) === 'ojt_move'); const ok = list.filter((r) => kindOf(r) !== 'ojt_move');
    if (!ok.length) { toast('“Trainee → Roster” requests need the Move to Roster window — approve them one by one.'); return; }
    if (!confirm(`Approve ${ok.length} request${ok.length > 1 ? 's' : ''}?\n\nRoster changes are made at the time each Area Incharge asked for (now, or from his date). New trainees are added to On Job Training.${moves.length ? `\n\n${moves.length} “Trainee → Roster” request(s) are skipped — they are approved one by one with the Move to Roster window.` : ''}`)) return;
    await runMany(ok, (r) => sb.rpc('fh_roster_req_decide', { p_id: r.id, p_approve: true, p_note: null, p_mode: null, p_date: null }), 'approved');
  }
  async function bulkReject() {
    const list = (C.data || []).filter((r) => C.sel.has(r.id) && r.status === 'pending'); if (!list.length) return;
    const note = (prompt(`Reject ${list.length} request${list.length > 1 ? 's' : ''}.\n\nWhy? (this note is sent with every one of them)`) || '').trim();
    if (!note) { toast('Nothing rejected — a reason is needed.'); return; }
    await runMany(list, (r) => sb.rpc('fh_roster_req_decide', { p_id: r.id, p_approve: false, p_note: note, p_mode: null, p_date: null }), 'rejected');
  }
  async function bulkWithdraw() {
    const list = (C.data || []).filter((r) => C.sel.has(r.id) && r.status === 'pending' && r.requested_by === state.user.id); if (!list.length) return;
    if (!confirm(`Withdraw ${list.length} request${list.length > 1 ? 's' : ''}?`)) return;
    await runMany(list, (r) => sb.rpc('fh_roster_req_cancel', { p_id: r.id }), 'withdrawn');
  }
  async function runMany(list, fn, word) {
    const msg = document.getElementById('rc-bmsg'); document.querySelectorAll('.rc-selbar button').forEach((b) => { b.disabled = true; });
    let done = 0; const bad = [];
    for (const r of list) {
      if (msg) msg.textContent = `Working… ${done + bad.length + 1} of ${list.length}`;
      try { const { error } = await fn(r); if (error) bad.push(`${r.rider_name || 'Request'}: ${err(error)}`); else done++; } catch (e) { bad.push(`${r.rider_name || 'Request'}: ${e.message || e}`); }
    }
    C.sel.clear();
    toast(`${done} ${word}${bad.length ? ` · ${bad.length} not done` : ''}`);
    if (bad.length) alert('Not done:\n\n' + bad.slice(0, 15).join('\n') + (bad.length > 15 ? `\n…and ${bad.length - 15} more` : ''));
    await renderRosterReq(); badge();
  }

  // ---------------------------------------------------------------- what kind of request?
  function openChooser() {
    openModal(`<h2 style="margin-top:0">New request</h2><p class="hint" style="margin-top:-4px">The Super Admin approves it before anything changes.</p>
      <div class="rc-pick">
        <button type="button" data-pick="change"><i>✎</i><div><b>Change a rider in the roster</b><span>Day off, shift, sub-region / city, hotspot or region of a rider of your team.</span></div></button>
        <button type="button" data-pick="ojt_add"><i>🎓</i><div><b>Add a new person to On Job Training</b><span>A new joiner who will train before going on the roster.</span></div></button>
        <button type="button" data-pick="ojt_move"><i>➜</i><div><b>Move a trainee to the roster</b><span>Training is done — put him on the roster with the shift, day off and hotspot you want.</span></div></button>
      </div>`);
    document.querySelectorAll('[data-pick]').forEach((b) => { b.onclick = () => { closeModal(); const k = b.dataset.pick; if (k === 'change') openNew(); else if (k === 'ojt_add') openOjtAdd(); else openOjtMove(); }; });
  }
  async function myRegionList() {
    if (isSuperAdmin()) return regAll().filter((r) => r.active !== false);
    const { data } = await sb.from('profile_regions').select('region_id').eq('profile_id', state.user.id);
    let ids = (data || []).map((x) => x.region_id); if (!ids.length && state.profile.region_id) ids = [state.profile.region_id];
    return regAll().filter((r) => ids.includes(r.id));
  }
  async function sendReq(row, btn) {
    btn.disabled = true;
    const { error } = await sb.from('roster_change_requests').insert(Object.assign({ status: 'pending', requested_by: state.user.id, requested_by_name: state.profile.full_name || null, when_mode: 'now', changes: {} }, row));
    btn.disabled = false;
    if (error) { toast(/kind|person|ojt_id|column/i.test(error.message || '') ? SETUP87 : err(error)); return false; }
    closeModal(); toast('Request sent to the Super Admin'); C.tab = 'pending';
    if (state.view === 'rc_requests' || document.getElementById('rc-new')) renderRosterReq(); else await load();
    badge(); return true;
  }
  // a new person for On Job Training
  async function openOjtAdd() {
    let regs, lk; try { [regs, lk] = await Promise.all([myRegionList(), lookups()]); } catch (e) { toast(err(e)); return; }
    if (!regs.length) { toast('You have no region yet — ask the Super Admin.'); return; }
    const desig = (state.designations || []).filter((d) => d.active !== false);
    openModal(`<h2 style="margin-top:0">🎓 New trainee — On Job Training</h2>
      <p class="hint" style="margin-top:-4px">When the Super Admin approves, the person is added to Roster → On Job Training. Use real staff details only (no patient data).</p>
      <form id="rc-oa">
        <div class="rc-row"><div class="form-row"><label>Full name</label><input id="oa-name" required maxlength="80"></div>
          <div class="form-row"><label>Mobile</label><input id="oa-mob" required inputmode="tel" placeholder="03xx xxxxxxx" maxlength="20"></div></div>
        <div class="rc-row"><div class="form-row"><label>Employee ID (if given)</label><input id="oa-emp" maxlength="30"></div>
          <div class="form-row"><label>Designation</label><select id="oa-des"><option value="">— Choose —</option>${desig.map((d) => `<option value="${d.id}" ${/trainee/i.test(d.name) ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div></div>
        <div class="rc-row"><div class="form-row"><label>Region</label><select id="oa-reg">${regs.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select></div>
          <div class="form-row"><label>Sub-region / City</label><select id="oa-sub"></select></div></div>
        <div class="rc-row"><div class="form-row"><label>Joining date</label><input type="date" id="oa-join" required value="${today()}"></div>
          <div class="form-row"><label>Expected end of training</label><input type="date" id="oa-end"></div></div>
        <div class="form-row"><label>Trainer / buddy rider (optional)</label><input id="oa-tr" maxlength="80"></div>
        <div class="form-row"><label>Reason (required)</label><textarea id="oa-why" rows="2" required placeholder="e.g. Replacement for the rider who left; area is short of riders"></textarea></div>
        <div class="form-row"><label>Notes (optional)</label><input id="oa-notes" maxlength="200"></div>
        <button class="btn-primary" type="submit" id="oa-go">Send for approval</button>
      </form>`);
    const $ = (id) => document.getElementById(id);
    const subs = () => { const rid = $('oa-reg').value; $('oa-sub').innerHTML = '<option value="">—</option>' + lk.subs.filter((s) => s.region_id === rid && s.active !== false).map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join(''); };
    $('oa-reg').onchange = subs; subs();
    $('rc-oa').onsubmit = async (ev) => {
      ev.preventDefault();
      const mob = $('oa-mob').value.trim(); if (mob.replace(/\D/g, '').length < 10) { toast('Please write a full mobile number'); return; }
      const reason = $('oa-why').value.trim(); if (!reason) { toast('Please write the reason'); return; }
      const end = $('oa-end').value; if (end && end < $('oa-join').value) { toast('The end of training is before the joining date'); return; }
      const person = { full_name: $('oa-name').value.trim(), mobile: mob, employee_id: $('oa-emp').value.trim() || null, designation_id: $('oa-des').value || null,
        region_id: $('oa-reg').value, sub_region_id: $('oa-sub').value || null, joining_date: $('oa-join').value, expected_end: end || null, trainer_name: $('oa-tr').value.trim() || null, notes: $('oa-notes').value.trim() || null };
      if (!person.full_name) { toast('Please write the name'); return; }
      await sendReq({ kind: 'ojt_add', person, reason, region_id: person.region_id, rider_name: person.full_name, employee_id: person.employee_id }, $('oa-go'));
    };
  }
  // move a trainee to the roster
  async function openOjtMove() {
    let regs, lk, rows;
    try {
      [regs, lk] = await Promise.all([myRegionList(), lookups()]);
      const { data, error } = await sb.from('roster_ojt').select('id, full_name, employee_id, mobile, region_id, sub_region_id, joining_date, expected_end, status').eq('status', 'in_training').order('full_name');
      if (error) throw error; const ids = regs.map((r) => r.id); rows = (data || []).filter((t) => isSuperAdmin() || ids.includes(t.region_id));
    } catch (e) { toast(missing(e) || /roster_ojt/i.test(e.message || '') ? 'On Job Training is not available to you yet — ask the Super Admin to run migration_87.sql.' : err(e)); return; }
    if (!rows.length) { toast('No trainees of your region are on On Job Training.'); return; }
    const pend = new Set((C.data || []).filter((r) => kindOf(r) === 'ojt_move' && r.status === 'pending').map((r) => r.ojt_id));
    openModal(`<h2 style="margin-top:0">➜ Move a trainee to the roster</h2>
      <p class="hint" style="margin-top:-4px">The Super Admin moves him with the details you choose here (he needs an active rider login).</p>
      <form id="rc-om">
        <div class="form-row"><label>Trainee (your region)</label><select id="om-t" required><option value="">— Select —</option>${rows.map((t) => `<option value="${t.id}" ${pend.has(t.id) ? 'disabled' : ''}>${esc(t.full_name)} (${esc(t.employee_id || t.mobile || '—')}) · ${esc(regName(t.region_id))} · since ${esc(fd(t.joining_date))}${pend.has(t.id) ? ' — already asked' : ''}</option>`).join('')}</select></div>
        <div class="rc-row"><div class="form-row"><label>Shift</label><select id="om-sh"><option value="">— Super Admin decides —</option>${lk.shifts.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></div>
          <div class="form-row"><label>Day off</label><select id="om-d"><option value="">— Super Admin decides —</option>${DAYS.map((d) => `<option>${d}</option>`).join('')}</select></div></div>
        <div class="rc-row"><div class="form-row"><label>Sub-region / City</label><select id="om-sub"><option value="">—</option></select></div>
          <div class="form-row"><label>Hotspot / Area</label><select id="om-hot"><option value="">—</option></select></div></div>
        <div class="form-row"><label>Reason (required)</label><textarea id="om-why" rows="2" required placeholder="e.g. Training complete; ready for his own area"></textarea></div>
        <button class="btn-primary" type="submit" id="om-go">Send for approval</button>
      </form>`);
    const $ = (id) => document.getElementById(id);
    const cur = () => rows.find((t) => t.id === $('om-t').value);
    const hot = async () => { const t = cur(); if (!t) return; const { data } = await sb.from('hotspots').select('name, sub_region_id, active').eq('region_id', t.region_id).order('name'); const sid = $('om-sub').value;
      $('om-hot').innerHTML = '<option value="">—</option>' + (data || []).filter((h) => h.active !== false && (!h.sub_region_id || !sid || h.sub_region_id === sid)).map((h) => `<option>${esc(h.name)}</option>`).join(''); };
    $('om-t').onchange = async () => { const t = cur(); $('om-sub').innerHTML = '<option value="">—</option>' + (t ? lk.subs.filter((s) => s.region_id === t.region_id && s.active !== false).map((s) => `<option value="${s.id}" ${s.id === t.sub_region_id ? 'selected' : ''}>${esc(s.name)}</option>`).join('') : ''); await hot(); };
    $('om-sub').onchange = hot;
    $('rc-om').onsubmit = async (ev) => {
      ev.preventDefault(); const t = cur(); if (!t) { toast('Please select the trainee'); return; }
      const reason = $('om-why').value.trim(); if (!reason) { toast('Please write the reason'); return; }
      const changes = {}; const put = (k, v) => { if (v) changes[k] = { old: null, new: v, new_label: label(k, v) }; };
      put('shift_id', $('om-sh').value); put('day_off', $('om-d').value); put('sub_region_id', $('om-sub').value); put('hotspot', $('om-hot').value);
      await sendReq({ kind: 'ojt_move', ojt_id: t.id, changes, reason, region_id: t.region_id, rider_name: t.full_name, employee_id: t.employee_id }, $('om-go'));
    };
  }
  // Super Admin: approve one (trainee → roster opens the usual Move to Roster window first)
  async function approveOne(id) {
    const r = (C.data || []).find((x) => x.id === id); if (!r) return;
    if (kindOf(r) !== 'ojt_move') { decide(id, true); return; }
    const { data: t, error } = await sb.from('roster_ojt').select('*').eq('id', r.ojt_id).maybeSingle();
    if (error || !t) { toast('This trainee was not found on On Job Training.'); return; }
    if (t.status === 'moved') { decide(id, true); return; }
    if (t.status !== 'in_training') { toast('This trainee is no longer in training (' + t.status + '). Reject the request with a note.'); return; }
    if (typeof openRosterModal !== 'function') { toast('Open Roster → On Job Training and use Move to Roster.'); return; }
    await openRosterModal(null, t);
    // put in what the Area Incharge asked for
    const ch = r.changes || {}; const set = (elId, v) => { const el = document.getElementById(elId); if (!el || !v) return; if (![...el.options].some((o) => o.value === v)) el.insertAdjacentHTML('beforeend', `<option value="${esc(v)}">${esc(v)}</option>`); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
    try {
      if (ch.sub_region_id) { set('ro-subregion', ch.sub_region_id.new); await new Promise((res) => setTimeout(res, 700)); }
      if (ch.shift_id) set('ro-shift', ch.shift_id.new);
      if (ch.day_off) set('ro-dayoff', ch.day_off.new);
      if (ch.hotspot) set('ro-hotspot', ch.hotspot.new);
      const f = document.querySelector('#active-modal form, .modal form'); if (f) f.insertAdjacentHTML('afterbegin', `<p class="hint" style="background:#fdf0d5;color:#7a5408;border-radius:10px;padding:8px 10px">Asked by <b>${esc(r.requested_by_name || '')}</b>: “${esc(r.reason || '')}” Save to move him — the request is then approved by itself.</p>`);
    } catch (_e) { /* the window still works */ }
    // when the window closes, approve if he was moved
    const wait = setInterval(async () => {
      if (document.getElementById('active-modal')) return;
      clearInterval(wait);
      const { data: t2 } = await sb.from('roster_ojt').select('status').eq('id', r.ojt_id).maybeSingle();
      if (t2 && t2.status === 'moved') {
        const { error: e2 } = await sb.rpc('fh_roster_req_decide', { p_id: r.id, p_approve: true, p_note: null, p_mode: null, p_date: null });
        toast(e2 ? 'Moved — but the request could not be marked approved: ' + err(e2) : 'Moved to the roster — request approved');
        badge(); if (typeof navigateTo === 'function') navigateTo('rc_requests');
      }
    }, 600);
  }

  // ---------------------------------------------------------------- new request (Area Incharge)
  async function myTeam() {
    let q = sb.from('roster_entries').select('id, rider_id, region_id, sub_region_id, hotspot, shift_id, day_off, status, profiles!rider_id(full_name, employee_id)').neq('status', 'removed');
    const rows = await fvFetchAll(() => q.order('id'));
    const mine = new Set([]);
    let my = rows;
    if (!isSuperAdmin()) {
      if (!mine.size) {
        const { data } = await sb.from('profile_regions').select('region_id').eq('profile_id', state.user.id);
        (data || []).forEach((x) => mine.add(x.region_id));
        if (!mine.size && state.profile.region_id) mine.add(state.profile.region_id);
      }
      my = rows.filter((e) => mine.has(e.region_id));
    }
    C.myRegions = [...new Set([...mine, ...my.map((e) => e.region_id)])];
    return my.sort((a, b) => String((a.profiles || {}).full_name || '').localeCompare(String((b.profiles || {}).full_name || '')));
  }
  async function openNew(entryId) {
    let team, lk;
    try { [team, lk] = await Promise.all([myTeam(), lookups()]); } catch (e) { toast(err(e)); return; }
    if (!team.length) { toast('No riders of your team are on the roster.'); return; }
    const myRegs = isSuperAdmin() ? regAll().filter((r) => r.active !== false) : regAll().filter((r) => C.myRegions.includes(r.id));
    openModal(`<h2 style="margin-top:0">Request a roster change</h2>
      <form id="rc-f">
        <div class="form-row"><label>Rider (your team)</label>
          <input type="search" id="rc-rs" placeholder="Type to find a rider by name or employee ID" style="margin-bottom:6px">
          <select id="rc-rider" required><option value="">— Select the rider —</option>${team.map((e) => `<option value="${e.id}" ${e.id === entryId ? 'selected' : ''}>${esc((e.profiles || {}).full_name || '—')} (${esc((e.profiles || {}).employee_id || '—')}) · ${esc(regName(e.region_id))}</option>`).join('')}</select></div>
        <div id="rc-cur" class="rc-cur" style="display:none"></div>
        <div id="rc-fields" style="display:none">
          <p class="hint" style="margin:0 0 8px">Change only what is needed — the boxes show the rider’s current roster. Changed boxes are highlighted.</p>
          <div class="rc-row">
            <div class="form-row rc-f" data-k="day_off"><label>Day off</label><select id="rc-day"><option value="">— None —</option>${DAYS.map((d) => `<option>${d}</option>`).join('')}</select></div>
            <div class="form-row rc-f" data-k="shift_id"><label>Shift</label><select id="rc-shift"><option value="">— None —</option>${lk.shifts.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div>
          </div>
          <div class="rc-row">
            <div class="form-row rc-f" data-k="region_id"><label>Region</label><select id="rc-reg2">${myRegs.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select></div>
            <div class="form-row rc-f" data-k="sub_region_id"><label>Sub-region / City</label><select id="rc-sub"><option value="">—</option></select></div>
          </div>
          <div class="form-row rc-f" data-k="hotspot"><label>Hotspot / Area</label><select id="rc-hot"><option value="">— None —</option></select></div>
          <div class="form-row"><label>Reason (required)</label><textarea id="rc-why" rows="2" required placeholder="e.g. Rider asked for Sunday off for family reasons; swapped with Ali"></textarea></div>
          <div class="form-row"><label>When should it change?</label>
            <div class="rc-when"><label><input type="radio" name="rc-w" value="now" checked> As soon as it is approved</label><label><input type="radio" name="rc-w" value="date"> From a date</label></div>
            <input type="date" id="rc-date" min="${today()}" style="display:none;margin-top:8px;max-width:220px"></div>
          <button class="btn-primary" type="submit" id="rc-go">Send for approval</button>
        </div>
      </form>`);
    const $ = (id) => document.getElementById(id);
    let cur = null; let hotspots = [];
    const subsOf = (rid) => lk.subs.filter((s) => s.region_id === rid && (s.active !== false || (cur && s.id === cur.sub_region_id)));
    const fillSubs = (rid, sel) => { $('rc-sub').innerHTML = '<option value="">—</option>' + subsOf(rid).map((s) => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join(''); };
    const fillHot = async (rid, sid, sel) => {
      const { data } = await sb.from('hotspots').select('name, region_id, sub_region_id, active').eq('region_id', rid).order('name');
      hotspots = (data || []).filter((h) => h.active !== false && (!h.sub_region_id || !sid || h.sub_region_id === sid));
      const names = hotspots.map((h) => h.name); if (sel && !names.includes(sel)) names.unshift(sel);
      $('rc-hot').innerHTML = '<option value="">— None —</option>' + names.map((n) => `<option ${n === sel ? 'selected' : ''}>${esc(n)}</option>`).join('');
    };
    const mark = () => {
      if (!cur) return;
      const now = values();
      document.querySelectorAll('.rc-f').forEach((f) => { const k = f.dataset.k; f.classList.toggle('changed', String(now[k] || '') !== String(cur[k] || '')); });
    };
    const values = () => ({ day_off: $('rc-day').value || null, shift_id: $('rc-shift').value || null, region_id: $('rc-reg2').value || null, sub_region_id: $('rc-sub').value || null, hotspot: $('rc-hot').value || null });
    const pick = async () => {
      cur = team.find((e) => e.id === $('rc-rider').value) || null;
      $('rc-fields').style.display = cur ? '' : 'none'; $('rc-cur').style.display = cur ? '' : 'none';
      if (!cur) return;
      const pend = (C.data || []).find((r) => r.entry_id === cur.id && r.status === 'pending');
      $('rc-cur').innerHTML = `<b>Now:</b> ${esc(regName(cur.region_id))} · ${esc(label('sub_region_id', cur.sub_region_id))} · Hotspot ${esc(cur.hotspot || '—')} · Shift ${esc(label('shift_id', cur.shift_id))} · Day off ${esc(cur.day_off || '—')}${pend ? '<br><b style="color:#b9770e">This rider already has a request waiting — withdraw it first or wait for the decision.</b>' : ''}`;
      $('rc-day').value = cur.day_off || ''; $('rc-shift').value = cur.shift_id || '';
      if (![...$('rc-reg2').options].some((o) => o.value === cur.region_id)) $('rc-reg2').insertAdjacentHTML('afterbegin', `<option value="${cur.region_id}">${esc(regName(cur.region_id))}</option>`);
      $('rc-reg2').value = cur.region_id; fillSubs(cur.region_id, cur.sub_region_id);
      await fillHot(cur.region_id, cur.sub_region_id, cur.hotspot); mark();
    };
    $('rc-rs').oninput = () => {
      const t = $('rc-rs').value.toLowerCase();
      [...$('rc-rider').options].forEach((o, i) => { if (i) o.hidden = !!t && !o.textContent.toLowerCase().includes(t); });
      const vis = [...$('rc-rider').options].filter((o, i) => i && !o.hidden); if (vis.length === 1) { $('rc-rider').value = vis[0].value; pick(); }
    };
    $('rc-rider').onchange = pick;
    $('rc-reg2').onchange = async () => { fillSubs($('rc-reg2').value, null); await fillHot($('rc-reg2').value, null, null); mark(); };
    $('rc-sub').onchange = async () => { await fillHot($('rc-reg2').value, $('rc-sub').value || null, $('rc-hot').value || null); mark(); };
    ['rc-day', 'rc-shift', 'rc-hot'].forEach((id) => { $(id).onchange = mark; });
    document.querySelectorAll('input[name=rc-w]').forEach((r) => { r.onchange = () => { $('rc-date').style.display = document.querySelector('input[name=rc-w]:checked').value === 'date' ? '' : 'none'; }; });
    if (entryId) pick();
    $('rc-f').onsubmit = async (ev) => {
      ev.preventDefault();
      if (!cur) { toast('Please select the rider'); return; }
      if ((C.data || []).some((r) => r.entry_id === cur.id && r.status === 'pending')) { toast('This rider already has a request waiting. Withdraw it first or wait for the decision.'); return; }
      const now = values(); const changes = {};
      Object.keys(FIELD).forEach((k) => { if (String(now[k] || '') !== String(cur[k] || '')) changes[k] = { old: cur[k] || null, new: now[k], old_label: label(k, cur[k]), new_label: label(k, now[k]) }; });
      if (!Object.keys(changes).length) { toast('Nothing is changed yet — change at least one box.'); return; }
      const reason = $('rc-why').value.trim(); if (!reason) { toast('Please write the reason'); return; }
      const mode = document.querySelector('input[name=rc-w]:checked').value; const dt = $('rc-date').value;
      if (mode === 'date' && !dt) { toast('Please pick the date'); return; }
      $('rc-go').disabled = true;
      const p = cur.profiles || {};
      const { error } = await sb.from('roster_change_requests').insert({
        entry_id: cur.id, rider_id: cur.rider_id, rider_name: p.full_name || null, employee_id: p.employee_id || null, region_id: cur.region_id,
        changes, reason, when_mode: mode, effective_date: mode === 'date' ? dt : null, status: 'pending',
        requested_by: state.user.id, requested_by_name: state.profile.full_name || null
      });
      $('rc-go').disabled = false;
      if (error) { toast(err(error)); return; }
      closeModal(); toast('Request sent to the Super Admin'); C.tab = 'pending';
      if (state.view === 'rc_requests' || document.getElementById('rc-new')) renderRosterReq(); else { await load(); }
      badge();
    };
  }

  // ---------------------------------------------------------------- decisions (Super Admin)
  function decide(id, approve) {
    const r = (C.data || []).find((x) => x.id === id); if (!r) return;
    openModal(`<h2 style="margin-top:0">${approve ? 'Approve' : 'Reject'} roster change</h2>
      <p class="hint" style="margin-top:0"><b>${esc(r.rider_name || '')}</b> (${esc(r.employee_id || '—')}) · ${esc(regName(r.region_id))} — asked by ${esc(r.requested_by_name || '—')}</p>
      <div style="margin-bottom:6px">${kchip(r)}</div>
      <div class="rc-ch" style="margin-bottom:10px">${what(r).map(([k, v]) => `<span>${esc(k)}</span><em>${v}</em>`).join('')}</div>
      <div class="rc-why" style="margin-bottom:12px">${esc(r.reason || '')}</div>
      <form id="rc-d">
        ${approve && kindOf(r) === 'ojt_add' ? '<p class="hint" style="margin:0 0 10px">Approving adds this person to Roster → On Job Training.</p>' : ''}
        ${approve && kindOf(r) === 'change' ? `<div class="form-row"><label>When should the roster change?</label>
          <div class="rc-when"><label><input type="radio" name="rc-dw" value="now" ${r.when_mode !== 'date' ? 'checked' : ''}> Now</label><label><input type="radio" name="rc-dw" value="date" ${r.when_mode === 'date' ? 'checked' : ''}> From a date</label></div>
          <input type="date" id="rc-dd" value="${esc(r.effective_date || '')}" style="${r.when_mode === 'date' ? '' : 'display:none;'}margin-top:8px;max-width:220px">
          <p class="hint" style="margin:6px 0 0">The Area Incharge asked: <b>${esc(whenText(r))}</b>. A date that has already come changes the roster at once.</p></div>` : ''}
        <div class="form-row"><label>${approve ? 'Note (optional)' : 'Why is it rejected? (required)'}</label><textarea id="rc-dn" rows="2" ${approve ? '' : 'required'}></textarea></div>
        <button class="btn-primary" type="submit" id="rc-dgo" style="${approve ? '' : 'background:#c0392b'}">${approve ? '✓ Approve' : '✕ Reject'}</button>
      </form>`);
    const $ = (x) => document.getElementById(x);
    document.querySelectorAll('input[name=rc-dw]').forEach((x) => { x.onchange = () => { $('rc-dd').style.display = document.querySelector('input[name=rc-dw]:checked').value === 'date' ? '' : 'none'; }; });
    $('rc-d').onsubmit = async (ev) => {
      ev.preventDefault();
      const note = $('rc-dn').value.trim();
      if (!approve && !note) { toast('Please write why it is rejected'); return; }
      let mode = null, dt = null;
      if (approve && kindOf(r) === 'change') { mode = document.querySelector('input[name=rc-dw]:checked').value; dt = $('rc-dd').value || null; if (mode === 'date' && !dt) { toast('Please pick the date'); return; } }
      $('rc-dgo').disabled = true;
      const { data, error } = await sb.rpc('fh_roster_req_decide', { p_id: id, p_approve: approve, p_note: note || null, p_mode: mode, p_date: mode === 'date' ? dt : null });
      $('rc-dgo').disabled = false;
      if (error) { toast(err(error)); return; }
      closeModal();
      toast(!approve ? 'Rejected' : data === 'scheduled' ? 'Approved — the roster will change on ' + fd(dt) : data === 'applied' ? 'Approved — the roster is changed' : 'Could not change the roster — see the request');
      await renderRosterReq(); badge();
    };
  }
  async function withdraw(id) {
    if (!confirm('Withdraw this request?')) return;
    const { error } = await sb.rpc('fh_roster_req_cancel', { p_id: id });
    if (error) { toast(err(error)); return; }
    toast('Request withdrawn'); await renderRosterReq(); badge();
  }
  async function download(rows) {
    try {
      await ensureXLSX();
      const data = rows.map((r) => ({
        Kind: (KIND[kindOf(r)] || [kindOf(r)])[0], 'Name': r.rider_name || '', 'Employee ID': r.employee_id || '', Region: regName(r.region_id),
        Request: what(r).map(([k, v]) => `${k}: ${String(v).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")}`).join(' | '),
        Reason: r.reason || '', When: whenText(r), Status: (ST[r.status] || [r.status])[0], 'Asked by': r.requested_by_name || '', 'Asked on': r.requested_at ? fdt(r.requested_at) : '',
        'Decided by': r.decided_by_name || '', 'Decided on': r.decided_at ? fdt(r.decided_at) : '', 'Decision note': r.decision_note || '', 'Roster changed on': r.applied_at && r.status === 'applied' ? fdt(r.applied_at) : ''
      }));
      const wb = XLSX.utils.book_new(); const ws = XLSX.utils.json_to_sheet(data.length ? data : [{ Rider: 'No requests' }]);
      ws['!cols'] = [18, 22, 12, 16, 60, 40, 18, 24, 20, 18, 20, 18, 30, 18].map((w) => ({ wch: w }));
      XLSX.utils.book_append_sheet(wb, ws, 'Roster requests'); XLSX.writeFile(wb, 'roster-change-requests-' + today() + '.xlsx');
    } catch (e) { toast('Could not make the file: ' + (e.message || e)); }
  }

  // ---------------------------------------------------------------- menu, badge, auto-apply
  window.rcNavViews = function () { return canSee() ? ['rc_requests'] : []; };
  async function badge() {
    if (!isSuperAdmin()) return;
    try {
      const { count, error } = await sb.from('roster_change_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending');
      if (error) return;
      C.cnt = count || 0; paintBadge();
    } catch (_e) { /* not set up yet */ }
  }
  function paintBadge() {
    const count = C.cnt || 0;
    {
      document.querySelectorAll('[data-view="rc_requests"]').forEach((a) => {
        let b = a.querySelector('.rc-nb'); if (!count) { if (b) b.remove(); return; }
        if (!b) { b = document.createElement('span'); b.className = 'rc-nb'; b.style.cssText = 'margin-left:auto;background:#E0B23B;color:#151C3F;border-radius:99px;font-size:11px;font-weight:700;padding:1px 7px'; a.appendChild(b); }
        b.textContent = count;
      });
    }
  }
  // called once after sign-in: approved changes whose date has come are written to the roster
  window.fhRcInit = async function () {
    if (!state.profile || !canSee()) return;
    try { await sb.rpc('fh_roster_req_apply_due'); } catch (_e) { /* migration not run yet */ }
    setTimeout(badge, 800); setInterval(() => { if (!document.hidden) badge(); }, 120000);
  };
  window.renderRosterReq = renderRosterReq;
  window.fhRcOpenNew = openNew; window.fhRcChooser = () => { css(); openChooser(); };

  // a "Request a change" button on the Roster page for Area Incharges
  function rosterButton() {
    if (!isRequester() || state.view !== 'roster') return;
    const top = document.getElementById('topbar-actions');
    if (!top || document.getElementById('rc-roster-btn')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'rc-roster-btn'; b.className = 'btn outline'; b.textContent = '✎ Request a change / trainee';
    b.onclick = () => { css(); openChooser(); }; top.prepend(b);
  }
  setInterval(() => { rosterButton(); if (C.cnt && !document.querySelector('[data-view="rc_requests"] .rc-nb')) paintBadge(); }, 800);
})();
