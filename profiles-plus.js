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
    return L.map(([k, t, d, list]) => ({ k, t, d, rows: list.map(row) }));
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
    openModal(`<h2>⬇ Downloads — Profiles</h2><p class="hint">Only the people you can see. Each list downloads as Excel. "Everything" puts every list in one file (one sheet each).</p>
      <div style="display:grid;gap:6px;margin-top:10px">${lists.map(l => `<div style="display:flex;gap:10px;align-items:center;border:1px solid var(--line,#e6e8f2);border-radius:10px;padding:8px 10px">
        <div style="flex:1"><b>${h(l.t)}</b> <span class="badge ${l.rows.length && l.k !== 'all' ? 'pending' : 'active'}">${l.rows.length}</span><div class="hint" style="margin:2px 0 0;padding:0;background:none">${h(l.d)}</div></div>
        <button class="btn small${l.rows.length ? '' : ' outline'}" type="button" data-dl="${h(l.k)}"${l.rows.length ? '' : ' disabled'}>⬇ Excel</button></div>`).join('')}</div>
      <button class="btn-primary" id="pdl-all" type="button" style="margin-top:12px">⬇ Everything (one Excel)</button>`);
    document.querySelectorAll('#active-modal [data-dl]').forEach(b => b.onclick = () => { const l = lists.find(x => x.k === b.dataset.dl); saveXlsx([[l.t, l.rows]], `fieldhub-profiles-${l.k}-${today}.xlsx`).then(() => say(`${l.rows.length} rows downloaded`)); });
    document.getElementById('pdl-all').onclick = () => saveXlsx(lists.map(l => [l.t, l.rows]), `fieldhub-profiles-all-lists-${today}.xlsx`).then(() => say('Downloaded'));
  }

  // add the button on the Profiles (team) page
  function tick() {
    if (typeof state === 'undefined' || !state.profile || state.view !== 'team') return;
    const bar = document.getElementById('topbar-actions'); if (!bar || document.getElementById('pdl-btn')) return;
    bar.insertAdjacentHTML('afterbegin', '<button class="btn outline" id="pdl-btn" type="button" style="margin-right:8px">⬇ Downloads</button>');
    document.getElementById('pdl-btn').onclick = openDownloads;
  }
  let q = false;
  new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; tick(); }); }).observe(document.documentElement, { childList: true, subtree: true });
  window.fhProfilesDownloads = openDownloads;
})();
