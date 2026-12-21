// =====================================================================================
// profiles-plus.js — v200: "Profiles" page (was Team): ⬇ Downloads
//   Full data, riders without a bike number, bike numbers not like ABC-1234, missing Employee ID /
//   mobile / region, pending approvals, disabled, not on the roster, never signed in.
//   One list or everything in one Excel (one sheet per list). Only what the signed-in person can see.
// =====================================================================================
(function () {
  'use strict';
  const h = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const ymd = (iso) => (iso ? String(iso).slice(0, 10) : '');
  const bikeOk = (v) => (typeof fhBikeFmt === 'function' ? !!fhBikeFmt(v) && fhBikeFmt(v) === String(v || '').trim().toUpperCase() : true);

  async function gather() {
    if (typeof loadScopedProfiles === 'function' && !(state.profilesInScope || []).length) await loadScopedProfiles(true);
    const all = (state.profilesInScope || []).slice();
    const regionName = {}; (state.regions || []).forEach(r => { regionName[r.id] = r.name; });
    let roster = {}, subName = {}, act = {};
    try {
      const rs = await (typeof fvFetchAll === 'function' ? fvFetchAll(() => sb.from('roster_entries').select('rider_id,region_id,sub_region_id,status').order('id')) : sb.from('roster_entries').select('rider_id,region_id,sub_region_id,status').then(r => r.data || []));
      (rs || []).forEach(e => { if (!e.rider_id) return; const old = roster[e.rider_id]; if (!old || (e.status === 'active' && old.status !== 'active')) roster[e.rider_id] = e; });
      const sr = await sb.from('sub_regions').select('id,name'); (sr.data || []).forEach(s => { subName[s.id] = s.name; });
    } catch (_e) {}
    if (typeof isSuperAdmin === 'function' && isSuperAdmin()) { try { const a = await sb.from('user_activity').select('*').limit(5000); (a.data || []).forEach(x => { act[x.user_id] = x; }); } catch (_e) {} }
    const row = (p) => {
      const ro = roster[p.id], regs = (p._regionIds && p._regionIds.length ? p._regionIds : [p.region_id]).filter(Boolean).map(id => regionName[id] || '').filter(Boolean);
      const o = {
        Name: p.full_name || '', 'Employee ID': p.employee_id || '', Designation: typeof designationLabel === 'function' ? designationLabel(p) : (p.role || ''),
        Mobile: typeof toLocalPhone === 'function' ? (toLocalPhone(p.phone) || '') : (p.phone || ''), Email: p.email || '',
        'Region(s)': p.role === 'super_admin' ? 'All regions' : regs.join(', '),
        'Roster region': ro && ro.region_id ? (regionName[ro.region_id] || '') : '', 'Roster sub-region': ro && ro.sub_region_id ? (subName[ro.sub_region_id] || '') : '',
        'Roster status': ro ? (ro.status || '') : (p.role === 'rider' ? 'not on roster' : ''),
        'Bike number': p.bike_number || '', 'Account status': p.status || '', 'Joined on': ymd(p.created_at)
      };
      const a = act[p.id]; if (Object.keys(act).length) { o['Last active (web)'] = a && a.last_web_at ? ymd(a.last_web_at) : ''; o['Last active (app)'] = a && a.last_app_at ? ymd(a.last_app_at) : ''; }
      return o;
    };
    const riders = all.filter(p => p.role === 'rider'), activeRiders = riders.filter(p => p.status === 'active');
    const L = [
      ['all', 'Full data — everyone', 'All profiles you can see, every column.', all],
      ['nobike', 'Riders without a bike number', 'Active riders who have not added a bike number.', activeRiders.filter(p => !String(p.bike_number || '').trim())],
      ['badbike', 'Bike numbers not like ABC-1234', 'Saved in another format (exceptions or typing mistakes) — check them.', riders.filter(p => String(p.bike_number || '').trim() && !bikeOk(p.bike_number))],
      ['noemp', 'Without Employee ID', 'Active people with no Employee ID.', all.filter(p => p.status === 'active' && !String(p.employee_id || '').trim())],
      ['nophone', 'Without mobile number', 'Active people with no mobile number.', all.filter(p => p.status === 'active' && !String(p.phone || '').trim())],
      ['noregion', 'Without region', 'Active people with no region set.', all.filter(p => p.status === 'active' && p.role !== 'super_admin' && !(p._regionIds && p._regionIds.length) && !p.region_id)],
      ['notroster', 'Riders not on the roster', 'Active rider logins with no active roster entry.', activeRiders.filter(p => !roster[p.id] || roster[p.id].status !== 'active')],
      ['pending', 'Waiting for approval', 'Sign-ups not approved yet.', all.filter(p => p.status === 'pending')],
      ['disabled', 'Disabled accounts', 'Logins that are switched off.', all.filter(p => p.status === 'disabled')]
    ];
    if (Object.keys(act).length) L.push(['never', 'Never signed in', 'Active people with no sign-in recorded on web or app.', all.filter(p => p.status === 'active' && !(act[p.id] && (act[p.id].last_web_at || act[p.id].last_app_at)))]);
    return L.map(([k, t, d, list]) => ({ k, t, d, people: list, rows: list.map(row) }));
  }

  async function saveXlsx(sheets, file) {
    await ensureXLSX();
    const wb = XLSX.utils.book_new();
    sheets.forEach(([name, rows]) => XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{ Note: 'Nothing in this list' }]), name.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)));
    if (typeof fhSaveXlsx === 'function') return fhSaveXlsx(wb, file);
    XLSX.writeFile(wb, file);
  }

  async function openDownloads() {
    while (document.getElementById('active-modal')) closeModal();
    openModal('<h2>⬇ Downloads</h2><p class="hint">Loading…</p>');
    const lists = await gather();
    const today = new Date().toISOString().slice(0, 10);
    while (document.getElementById('active-modal')) closeModal();
    openModal(`<h2>⬇ Lists & downloads — Profiles</h2><p class="hint">Only the people you can see. <b>👁 View</b> shows a list here (bike numbers can be fixed on the spot); <b>⬇ Excel</b> downloads it. "Everything" puts every list in one file (one sheet each).</p>
      <div style="display:grid;gap:6px;margin-top:10px">${lists.map(l => `<div style="display:flex;gap:10px;align-items:center;border:1px solid var(--line,#e6e8f2);border-radius:10px;padding:8px 10px">
        <div style="flex:1"><b>${h(l.t)}</b> <span class="badge ${l.rows.length && l.k !== 'all' ? 'pending' : 'active'}">${l.rows.length}</span><div class="hint" style="margin:2px 0 0;padding:0;background:none">${h(l.d)}</div></div>
        <button class="btn small outline" type="button" data-view="${h(l.k)}"${l.rows.length ? '' : ' disabled'} title="Show this list here${/bike/.test(l.k) ? ' and fix bike numbers on the spot' : ''}">👁 View</button>
        <button class="btn small${l.rows.length ? '' : ' outline'}" type="button" data-dl="${h(l.k)}"${l.rows.length ? '' : ' disabled'} title="Download this list as Excel">⬇ Excel</button></div>`).join('')}</div>
      <button class="btn-primary" id="pdl-all" type="button" style="margin-top:12px">⬇ Everything (one Excel)</button>`);
    document.querySelectorAll('#active-modal [data-dl]').forEach(b => b.onclick = () => { const l = lists.find(x => x.k === b.dataset.dl); saveXlsx([[l.t, l.rows]], `fieldhub-profiles-${l.k}-${today}.xlsx`).then(() => say(`${l.rows.length} rows downloaded`)); });
    document.querySelectorAll('#active-modal [data-view]').forEach(b => b.onclick = () => viewList(lists.find(x => x.k === b.dataset.view), lists));
    document.getElementById('pdl-all').onclick = () => saveXlsx(lists.map(l => [l.t, l.rows]), `fieldhub-profiles-all-lists-${today}.xlsx`).then(() => say('Downloaded'));
  }

  // ---- a list on screen; bike lists can be fixed right here (Super Admin)
  function viewList(l, lists) {
    while (document.getElementById('active-modal')) closeModal();
    const bike = /bike/.test(l.k) && isSuperAdmin(), cols = ['Name', 'Employee ID', 'Designation', 'Region(s)', 'Roster sub-region', 'Mobile', 'Bike number', 'Account status'];
    openModal(`<h2>${h(l.t)} <span class="badge pending">${l.rows.length}</span></h2><p class="hint">${h(l.d)}${bike ? ' Type the bike number (like ABC-1234) and press Save — no download needed.' : ''}</p>
      <div style="display:flex;gap:8px;margin:8px 0"><input id="pv-q" placeholder="Search name or ID…" style="flex:1;max-width:280px"><span style="flex:1"></span><button class="btn small outline" type="button" id="pv-back" title="Back to all lists">← All lists</button><button class="btn small" type="button" id="pv-dl" title="Download this list as Excel">⬇ Excel</button></div>
      <div style="max-height:60vh;overflow:auto"><table><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>
      ${l.rows.map((r, i) => `<tr data-q="${h((r.Name + ' ' + r['Employee ID']).toLowerCase())}">${cols.map(c => c === 'Bike number' && bike
        ? `<td style="white-space:nowrap"><input data-bk="${i}" value="${h(r[c])}" placeholder="ABC-1234" maxlength="20" style="width:110px;text-transform:uppercase"> <button class="btn small" type="button" data-bks="${i}" title="Save this bike number">Save</button></td>`
        : `<td>${h(r[c])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    const m = document.querySelector('#active-modal .modal'); if (m) m.style.maxWidth = 'min(1100px,96vw)';
    document.getElementById('pv-q').oninput = (e) => { const t = e.target.value.toLowerCase(); document.querySelectorAll('#active-modal tbody tr').forEach(tr => { tr.style.display = !t || tr.dataset.q.includes(t) ? '' : 'none'; }); };
    document.getElementById('pv-back').onclick = () => openDownloads();
    document.getElementById('pv-dl').onclick = () => saveXlsx([[l.t, l.rows]], `fieldhub-profiles-${l.k}-${new Date().toISOString().slice(0, 10)}.xlsx`);
    document.querySelectorAll('#active-modal [data-bks]').forEach(b => b.onclick = async () => {
      const i = +b.dataset.bks, p = l.people[i], inp = document.querySelector(`#active-modal [data-bk="${i}"]`), raw = inp.value.trim();
      if (!raw) { say('Type the bike number'); return; }
      const f = typeof fhBikeFmt === 'function' ? fhBikeFmt(raw) : raw;
      if (!f && !confirm(`"${raw.toUpperCase()}" is not like ABC-1234. Save it anyway as an exception?`)) return;
      const { data, error } = await sb.rpc('fr_set_bike_number', { p_user: p.id, p_number: f || raw });
      if (error) { say(String(error.message || error).replace(/^.*?:\s*(?=[A-Z])/, '')); return; }
      p.bike_number = data || f || raw.toUpperCase(); l.rows[i]['Bike number'] = p.bike_number; inp.value = p.bike_number;
      b.textContent = '✓ Saved'; b.disabled = true; setTimeout(() => { b.textContent = 'Save'; b.disabled = false; }, 1500);
      try { const sp = (state.profilesInScope || []).find(x => x.id === p.id); if (sp) sp.bike_number = p.bike_number; } catch (_e) {}
    });
  }
  async function openBikes() {
    while (document.getElementById('active-modal')) closeModal();
    openModal('<h2>🏍 Missing bike numbers</h2><p class="hint">Loading…</p>');
    const lists = await gather();
    viewList(lists.find(x => x.k === 'nobike'), lists);
  }

  // add the button on the Profiles (team) page
  function tick() {
    if (typeof state === 'undefined' || !state.profile || state.view !== 'team') return;
    const bar = document.getElementById('topbar-actions'); if (!bar) return;
    const miss = (state.profilesInScope || []).filter(p => p.role === 'rider' && p.status === 'active' && !String(p.bike_number || '').trim()).length;
    const ex = document.getElementById('pbk-btn');
    if (ex) { const t = '🏍 Missing bike no' + (miss ? ' (' + miss + ')' : ''); if (ex.textContent !== t) ex.textContent = t; return; }
    bar.insertAdjacentHTML('afterbegin', `<button class="btn outline" id="pbk-btn" type="button" style="margin-right:8px" title="Riders without a bike number — see and fix them here">🏍 Missing bike no${miss ? ' (' + miss + ')' : ''}</button><button class="btn outline" id="pdl-btn" type="button" style="margin-right:8px" title="See or download lists: full data, missing details, pending approvals…">⬇ Lists & downloads</button>`);
    document.getElementById('pdl-btn').onclick = openDownloads;
    document.getElementById('pbk-btn').onclick = openBikes;
  }
  let q = false;
  new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; tick(); }); }).observe(document.documentElement, { childList: true, subtree: true });
  window.fhProfilesDownloads = openDownloads;
})();
