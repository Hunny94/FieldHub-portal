/* FieldHub — v185: Roster Change Requests.
   An Area Incharge (or Regional POC) asks for a change for a rider of HIS OWN team: day off, shift, sub-region / city,
   hotspot, or region (only one of his own regions). He gives the reason and when: "as soon as approved" or "from a date".
   The Super Admin approves (and may change the timing) or rejects with a note. Approved changes are written into the
   roster by the database itself (on the date, if one was picked) and appear in the Roster Change Log.
   The requester can withdraw a pending request. Admin can see all requests. Needs migration_85.sql. */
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
  const C = { tab: 'pending', q: '', reg: '', data: null };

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
    main.innerHTML = '<div class="mono">Loading…</div>';
    try { await Promise.all([load(), lookups()]); }
    catch (e) { if (missing(e)) { main.innerHTML = SETUP; return; } main.innerHTML = `<div class="empty-state">${esc(err(e))}</div>`; return; }
    if (isRequester() || isSuperAdmin()) top.innerHTML = '<button class="btn" type="button" id="rc-new">+ Request a roster change</button>';
    const nb = document.getElementById('rc-new'); if (nb) nb.onclick = () => openNew();
    draw();
  }
  function draw() {
    const main = document.getElementById('main-content');
    const all = C.data || [];
    const cnt = { pending: 0, scheduled: 0, done: 0, all: all.length };
    all.forEach((r) => { if (r.status === 'pending') cnt.pending++; else if (r.status === 'scheduled') cnt.scheduled++; else cnt.done++; });
    const regs = [...new Set(all.map((r) => r.region_id).filter(Boolean))].map((id) => [id, regName(id)]).sort((a, b) => a[1].localeCompare(b[1]));
    const q = C.q.toLowerCase();
    const rows = all.filter((r) => (C.tab === 'all' || (C.tab === 'done' ? !['pending', 'scheduled'].includes(r.status) : r.status === C.tab))
      && (!C.reg || r.region_id === C.reg)
      && (!q || [r.rider_name, r.employee_id, r.requested_by_name, r.reason, regName(r.region_id)].some((x) => String(x || '').toLowerCase().includes(q))));
    const intro = isSuperAdmin() ? 'Area Incharges ask here for changes in their team’s roster. Approve to change the roster automatically (now, or from the date you pick), or reject with a note.'
      : isRequester() ? 'Ask for a change in the roster of your team (day off, shift, sub-region, hotspot or region). The Super Admin approves it and the roster is changed automatically.'
        : 'All roster change requests and decisions.';
    main.innerHTML = `
      <p class="hint" style="margin:0 0 12px">${intro}</p>
      <div class="rc-tabs" role="tablist">
        ${[['pending', 'Waiting'], ['scheduled', 'Approved — on a date'], ['done', 'Decided'], ['all', 'All']].map(([k, t]) => `<button type="button" data-t="${k}" class="${C.tab === k ? 'on' : ''}">${t}<b>${cnt[k]}</b></button>`).join('')}
      </div>
      <div class="rc-bar">
        <input type="search" id="rc-q" placeholder="Search rider, employee ID, requested by, reason…" value="${esc(C.q)}">
        <select id="rc-reg"><option value="">All regions</option>${regs.map(([id, n]) => `<option value="${id}" ${C.reg === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
        <button class="btn outline small" type="button" id="rc-dl">⬇ Download Excel</button>
      </div>
      ${rows.length ? `<div class="rc-grid">${rows.slice(0, 300).map(card).join('')}</div>` : `<div class="rc-empty">${C.tab === 'pending' ? 'No requests are waiting.' : 'Nothing to show.'}</div>`}
      ${rows.length > 300 ? `<p class="hint">Showing the newest 300 of ${rows.length}. Use the search to narrow down.</p>` : ''}`;
    main.querySelectorAll('.rc-tabs button').forEach((b) => { b.onclick = () => { C.tab = b.dataset.t; draw(); }; });
    const qi = document.getElementById('rc-q'); qi.oninput = () => { C.q = qi.value; clearTimeout(C.qt); C.qt = setTimeout(() => { draw(); const n = document.getElementById('rc-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
    document.getElementById('rc-reg').onchange = (e) => { C.reg = e.target.value; draw(); };
    document.getElementById('rc-dl').onclick = () => download(rows);
    main.querySelectorAll('[data-ap]').forEach((b) => { b.onclick = () => decide(b.dataset.ap, true); });
    main.querySelectorAll('[data-rj]').forEach((b) => { b.onclick = () => decide(b.dataset.rj, false); });
    main.querySelectorAll('[data-wd]').forEach((b) => { b.onclick = () => withdraw(b.dataset.wd); });
  }
  function card(r) {
    const mine = r.requested_by === state.user.id;
    const acts = [];
    if (r.status === 'pending' && isSuperAdmin()) acts.push(`<button class="btn small success" type="button" data-ap="${r.id}">✓ Approve</button>`, `<button class="btn small danger" type="button" data-rj="${r.id}">✕ Reject</button>`);
    if (r.status === 'pending' && (mine || isSuperAdmin()) && !isSuperAdmin()) acts.push(`<button class="btn small outline" type="button" data-wd="${r.id}">↩ Withdraw</button>`);
    const dec = r.decided_at ? `<div class="rc-meta">${r.status === 'cancelled' ? 'Withdrawn' : r.status === 'rejected' ? 'Rejected' : 'Approved'} by <b>${esc(r.decided_by_name || '—')}</b> · ${fdt(r.decided_at)}${r.decision_note ? `<br>Note: ${esc(r.decision_note)}` : ''}${r.applied_at && r.status === 'applied' ? `<br>Roster changed ${fdt(r.applied_at)}` : ''}${r.status === 'failed' ? `<br><b style="color:#c0392b">${esc(r.apply_note || 'Could not apply')}</b>` : ''}</div>` : '';
    return `<div class="rc-card" data-id="${r.id}">
      <h4>${esc(r.rider_name || 'Rider')} <small>${esc(r.employee_id || '')} · ${esc(regName(r.region_id))}</small> <span style="margin-left:auto">${chip(r.status)}</span></h4>
      <div class="rc-ch">${changeLines(r)}</div>
      <div class="rc-why">${esc(r.reason || '')}</div>
      <div class="rc-meta">⏱ <b>${esc(whenText(r))}</b><br>Asked by <b>${esc(r.requested_by_name || '—')}</b> · ${fdt(r.requested_at)}</div>
      ${dec}
      ${acts.length ? `<div class="rc-acts">${acts.join('')}</div>` : ''}
    </div>`;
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
      <div class="rc-ch" style="margin-bottom:10px">${changeLines(r)}</div>
      <div class="rc-why" style="margin-bottom:12px">${esc(r.reason || '')}</div>
      <form id="rc-d">
        ${approve ? `<div class="form-row"><label>When should the roster change?</label>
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
      if (approve) { mode = document.querySelector('input[name=rc-dw]:checked').value; dt = $('rc-dd').value || null; if (mode === 'date' && !dt) { toast('Please pick the date'); return; } }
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
        Rider: r.rider_name || '', 'Employee ID': r.employee_id || '', Region: regName(r.region_id),
        Changes: Object.keys(r.changes || {}).map((k) => `${FIELD[k] || k}: ${r.changes[k].old_label || label(k, r.changes[k].old)} → ${r.changes[k].new_label || label(k, r.changes[k].new)}`).join(' | '),
        Reason: r.reason || '', When: whenText(r), Status: (ST[r.status] || [r.status])[0], 'Asked by': r.requested_by_name || '', 'Asked on': r.requested_at ? fdt(r.requested_at) : '',
        'Decided by': r.decided_by_name || '', 'Decided on': r.decided_at ? fdt(r.decided_at) : '', 'Decision note': r.decision_note || '', 'Roster changed on': r.applied_at && r.status === 'applied' ? fdt(r.applied_at) : ''
      }));
      const wb = XLSX.utils.book_new(); const ws = XLSX.utils.json_to_sheet(data.length ? data : [{ Rider: 'No requests' }]);
      ws['!cols'] = [22, 12, 16, 60, 40, 18, 24, 20, 18, 20, 18, 30, 18].map((w) => ({ wch: w }));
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
  window.fhRcOpenNew = openNew;

  // a "Request a change" button on the Roster page for Area Incharges
  function rosterButton() {
    if (!isRequester() || state.view !== 'roster') return;
    const top = document.getElementById('topbar-actions');
    if (!top || document.getElementById('rc-roster-btn')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'rc-roster-btn'; b.className = 'btn outline'; b.textContent = '✎ Request a roster change';
    b.onclick = () => openNew(); top.prepend(b);
  }
  setInterval(() => { rosterButton(); if (C.cnt && !document.querySelector('[data-view="rc_requests"] .rc-nb')) paintBadge(); }, 800);
})();
