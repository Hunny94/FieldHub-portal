// =====================================================================================
// fuel-reimb.js — Fuel Reimbursement (v96: Phase 2 Settings + People, Phase 3 Google Drive link;
//                  v98: Phase 4 daily readings, monthly entry, KM per visit by city, bulk regions, fuel-only logins — needs migration_70)
// Needs migration_67 (2-step) and migration_68 (tables + functions). Before migration_68 the pages
// simply say so. All saving goes through database functions (Super Admin + 2-step code), and is logged.
// Remove the fuel-reimb.js line from index.html to hide the whole module again (nothing is deleted).
// =====================================================================================
(function () {
  'use strict';
  const FR = { d: null, tab: 'general', pf: { region: '', group: '', status: 'active', q: '' }, df: { cycle: '', region: '', group: '', regions: [], groups: [], q: '' }, me: null, acc: null };
  const h = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const em = (e) => String((e && e.message) || e || 'Something went wrong');
  const sup = () => typeof isSuperAdmin === 'function' && isSuperAdmin();
  const notReady = (e) => /fr_|schema cache|does not exist|relation/i.test(em(e));
  const READY_MSG = 'Fuel Reimbursement is not set up yet. Please run <b>migration_68.sql</b> in Supabase → SQL Editor, then reload.';

  function css() {
    if (document.getElementById('fr-css')) return;
    const st = document.createElement('style'); st.id = 'fr-css';
    st.textContent = `
      .fr-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}
      .fr-tab{border:1px solid #d6daec;background:#fff;color:#1E2A6E;border-radius:999px;padding:6px 14px;font-weight:600;font-size:13px;cursor:pointer}
      .fr-tab.on{background:#1E2A6E;color:#fff;border-color:#1E2A6E}
      .fr-card{background:var(--card,#fff);border:1px solid #e6e8f2;border-radius:14px;padding:16px;margin-bottom:12px}
      .fr-card h4{margin:0 0 8px;color:#1E2A6E}
      .fr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
      .fr-f label{display:block;font-size:12px;font-weight:600;color:#4a5170;margin-bottom:4px}
      .fr-f input,.fr-f select,.fr-f textarea{width:100%;padding:8px 10px;border:1px solid #d6daec;border-radius:9px;font:inherit;background:#fff}
      .fr-hint{font-size:12px;color:#6b7290;margin:4px 0 0}
      .fr-tb{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
      .fr-tb select,.fr-tb input{padding:7px 9px;border:1px solid #d6daec;border-radius:9px;font:inherit;font-size:13px;background:#fff}
      .fr-wrap{overflow:auto;border:1px solid #e6e8f2;border-radius:12px}
      .fr-wrap table{margin:0}
      .fr-pill{display:inline-block;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:600;background:#eef0fb;color:#1E2A6E}
      .fr-pill.g{background:#e3f4ea;color:#2e7d4f}.fr-pill.o{background:#fff3df;color:#a0672b}.fr-pill.r{background:#fdeceb;color:#c0392b}.fr-pill.x{background:#eef0f3;color:#6b7290}
      .fr-checks{max-height:220px;overflow:auto;border:1px solid #e6e8f2;border-radius:10px;padding:6px 10px;columns:2;column-gap:16px}
      .fr-checks label{display:flex!important;gap:8px;align-items:center;font-size:13px;font-weight:500;padding:3px 0;break-inside:avoid;margin:0}
      .fr-checks input{width:auto!important;margin:0;flex:none}
      .fr-empty{padding:18px;text-align:center;color:#6b7290}
      .fr-n{text-align:right;font-variant-numeric:tabular-nums}
      html.fh-dark .fr-card{background:#161c3a;border-color:#2a3260}html.fh-dark .fr-card h4{color:#cdd3ff}
      html.fh-dark .fr-tab{background:#1b2350;color:#cdd3ff;border-color:#2f3870}html.fh-dark .fr-tab.on{background:#8da0ff;color:#0d1230}
      html.fh-dark .fr-f input,html.fh-dark .fr-f select,html.fh-dark .fr-f textarea,html.fh-dark .fr-tb select,html.fh-dark .fr-tb input{background:#10152e;color:#e6e9ff;border-color:#2f3870}
      html.fh-dark .fr-wrap,html.fh-dark .fr-checks{border-color:#2a3260}`;
    document.head.appendChild(st);
  }

  // ---------------------------------------------------------------- data
  async function load(force) {
    if (FR.d && !force) return FR.d;
    const q = (t, sel, ord) => { let x = sb.from(t).select(sel || '*'); if (ord) x = x.order(ord); return x; };
    const [st, gr, ve, cf, ru, rg, ct, ac] = await Promise.all([
      q('fr_settings').eq('id', 1).maybeSingle(), q('fr_groups', '*', 'name'), q('fr_vehicle_types', '*', 'name'),
      q('fr_region_cfg'), q('fr_photo_rules'), q('regions', 'id,name', 'name'), q('sub_regions', 'id,name,region_id,active', 'name'),
      sb.from('fr_access').select('*').eq('user_id', state.user.id).maybeSingle()]);
    const err = [st, gr, ve, cf, ru].find(r => r.error);
    if (err) throw err.error;
    FR.d = {
      settings: st.data || {}, groups: gr.data || [], vehicles: ve.data || [], cfg: cf.data || [], rules: ru.data || [],
      regions: rg.data || [], cities: (ct.data || []).filter(c => c.active !== false), myAccess: ac.data || null
    };
    return FR.d;
  }
  const nm = (list, id) => { const x = (list || []).find(o => o.id === id); return x ? x.name : ''; };
  const opts = (list, sel, blank) => (blank != null ? `<option value="">${h(blank)}</option>` : '') + (list || []).map(o => `<option value="${h(o.id)}"${o.id === sel ? ' selected' : ''}>${h(o.name)}${o.active === false ? ' (inactive)' : ''}</option>`).join('');
  async function rpc(fn, args, ok) {
    const { data, error } = await sb.rpc(fn, args || {});
    if (error) { say(notReady(error) && /function/i.test(error.message) ? 'Please run migration_68.sql in Supabase first.' : 'Could not save: ' + em(error).replace(/^.*?:\s*(?=[A-Z])/, '')); return { ok: false }; }
    if (ok) say(ok);
    return { ok: true, data };
  }

  // ---------------------------------------------------------------- menu
  window.frNavViews = function () {
    if (typeof state === 'undefined' || !state.profile) return [];
    const v = [];
    if (state.profile.role === 'super_admin') v.push('fr_daily', 'fr_monthly', 'fr_review', 'fr_people', 'fr_bikes', 'fr_settings');
    else if (window.__frAcc) { v.push('fr_daily'); if (window.__frAcc.can_enter) v.push('fr_monthly'); if (window.__frAcc.can_review || window.__frAcc.can_approve) v.push('fr_review'); v.push('fr_people'); }
    if (window.__frMe) v.unshift('fr_my');
    return v;
  };
  // Who am I for Fuel? (rider on the fuel list / staff with access). Checked for every signed-in person,
  // again after a different person signs in, and again every minute while nothing is found
  // (so a rider added to the list today sees the menu without reinstalling anything).
  const CHK = { uid: null, at: 0, busy: false, ok: false };
  async function checkAccess(force) {
    if (typeof state === 'undefined' || !state.user || !state.profile || CHK.busy) return;
    const uid = state.user.id;
    if (CHK.uid !== uid) { window.__frMe = null; window.__frAcc = null; CHK.uid = uid; CHK.at = 0; CHK.ok = false; }
    const found = window.__frMe || window.__frAcc || state.profile.role === 'super_admin';
    if (!force && CHK.ok && (found || Date.now() - CHK.at < 60000)) return;
    CHK.busy = true; CHK.at = Date.now();
    try {
      const [me, ac] = await Promise.all([
        sb.from('fr_people').select('id,full_name,employee_id,region_id,city_id,group_id,vehicle_type_id,status').eq('profile_id', uid).eq('status', 'active').limit(1),
        state.profile.role === 'super_admin' ? Promise.resolve({ data: [] }) : sb.from('fr_access').select('*').eq('user_id', uid).limit(1)]);
      if (state.user && state.user.id !== uid) return;
      const m = (me && me.data && me.data[0]) || null, x = (ac && ac.data && ac.data[0]) || null;
      if (me && me.error) { console.warn('Fuel list check:', me.error.message); return; }
      CHK.ok = true;
      const changed = JSON.stringify(m) !== JSON.stringify(window.__frMe || null) || JSON.stringify(x) !== JSON.stringify(window.__frAcc || null);
      window.__frMe = m; window.__frAcc = x;
      if (changed && typeof origRenderNav === 'function') origRenderNav();
    } catch (e) { console.warn('Fuel access check', e); }
    finally { CHK.busy = false; }
  }
  let origRenderNav = null;
  (function hookNav() {
    if (typeof window.renderNav !== 'function') { setTimeout(hookNav, 300); return; }
    if (window.renderNav.__fr) return;
    origRenderNav = window.renderNav;
    const wrapped = function () { const r = origRenderNav.apply(this, arguments); checkAccess(false); pendingBadge(); bikeGate(); return r; };
    wrapped.__fr = true; window.renderNav = wrapped;
    checkAccess(false);
  })();
  setInterval(() => { checkAccess(false); bikeGate(); }, 3000);
  setInterval(() => pendingBadge(true), 120000);
  // Super Admin: how many people (requested by Area Leads etc.) wait for approval — shown as a number on "Fuel People"
  const PB = { at: 0 };
  async function pendingBadge(force) {
    if (typeof state === 'undefined' || !state.profile || state.profile.role !== 'super_admin' || typeof FH_BADGES === 'undefined') return;
    if (!force && Date.now() - PB.at < 60000) { if (typeof fhApplyNavBadges === 'function') fhApplyNavBadges(); return; }
    PB.at = Date.now();
    try {
      const { data, error } = await sb.rpc('fr_pending_count');
      if (error) return;
      const before = FH_BADGES.fr_people || 0; FH_BADGES.fr_people = data || 0;
      if (typeof fhApplyNavBadges === 'function') fhApplyNavBadges();
      if (data && data !== before && !PB.told) { PB.told = true; say(`⛽ ${data} person(s) waiting for your approval in Fuel People`); }
    } catch (_e) {}
  }
  window.frPendingBadge = () => pendingBadge(true);

  // ---------------------------------------------------------------- bike number: every rider must add it (once), can change it in My Profile
  const BG = { uid: null, done: false, busy: false };
  async function bikeGate() {
    if (typeof state === 'undefined' || !state.user || !state.profile || state.profile.role !== 'rider' || BG.busy) return;
    if (BG.uid !== state.user.id) { BG.uid = state.user.id; BG.done = false; }
    if (BG.done || document.getElementById('fr-bike-gate') || document.getElementById('fh-email-gate')) return;
    if (window.fhOffline && fhOffline.isOffline && fhOffline.isOffline()) return;
    BG.busy = true;
    try {
      const { data, error } = await sb.from('profiles').select('bike_number').eq('id', state.user.id).maybeSingle();
      if (error) { if (/bike_number/i.test(error.message || '')) BG.done = true; return; }   // migration_71 not run yet
      if (data && data.bike_number) { BG.done = true; return; }
      css();
      const o = document.createElement('div'); o.id = 'fr-bike-gate'; o.className = 'modal-overlay'; o.style.zIndex = 99998;
      o.innerHTML = `<div class="modal"><h2>🏍 Add your bike number</h2>
        <p class="hint">Every rider must add the number plate of the bike he uses for work. It is needed for fuel reimbursement. You can change it later in <b>My Profile</b>.</p>
        ${bikeFormHtml('')}</div>`;
      document.body.appendChild(o);
      wireBikeForm(o, async (a) => {
        const { data: v, error: e2 } = await sb.rpc('fh_set_bike_number', { p_number: a });
        if (e2) { say(errText(e2)); return false; }
        BG.done = true; o.remove(); say('Bike number saved: ' + v); return true;
      });
    } catch (_e) {} finally { BG.busy = false; }
  }   // cheap: it only asks the database until the first answer, then once a minute while nothing is found
  window.frRecheck = () => checkAccess(true);
  // v218: bike number form with the format shown (1–3 letters, a dash, 1–4 numbers) and a live check of both boxes
  const bikeFmt = (v) => (typeof fhBikeFmt === 'function' ? fhBikeFmt(v) : String(v || '').trim().toUpperCase());
  function bikeFormHtml(cur) {
    return `<style>.frb-plate{display:flex;align-items:center;gap:12px;background:#f4f6fb;border:1px solid #e1e5f0;border-radius:12px;padding:10px 12px;margin:0 0 12px}
      .frb-plate b{display:inline-block;background:#fff;border:2.5px solid #1c1c1c;border-radius:6px;padding:3px 12px;font:700 20px/1.2 ui-monospace,Consolas,monospace;letter-spacing:2px;color:#111;white-space:nowrap}
      .frb-plate div{font-size:12.5px;line-height:1.45;color:#47507a}.frb-ok{font-size:12.5px;margin-top:4px;min-height:18px}.frb-ok.g{color:#1f7a45}.frb-ok.r{color:#b3261e}
      html.fh-dark .frb-plate{background:#1a2036;border-color:#2e365a}html.fh-dark .frb-plate div{color:#aab2d6}</style>
      <form id="fr-bike-f"><div class="frb-plate"><b>LEA-1234</b><div><b style="all:unset;font-weight:700">Format:</b> 1 to 3 letters, a dash, then 1 to 4 numbers.<br>Examples: <b style="all:unset;font-weight:700">LEA-1234</b> · <b style="all:unset;font-weight:700">ACJ-4731</b> · <b style="all:unset;font-weight:700">LX-77</b>. A space instead of the dash is fine.</div></div>
      <div class="form-row"><label>Bike number (as on the number plate)</label><input id="fr-bike-n" required maxlength="15" placeholder="e.g. LEA-1234" value="${h(cur || '')}" style="text-transform:uppercase" autocomplete="off"><div class="frb-ok" id="fr-bike-k1"></div></div>
      <div class="form-row"><label>Type it again</label><input id="fr-bike-n2" required maxlength="15" placeholder="same number again" style="text-transform:uppercase" autocomplete="off"><div class="frb-ok" id="fr-bike-k2"></div></div>
      <button class="btn-primary" type="submit" id="fr-bike-s" style="width:100%">Save bike number</button></form>`;
  }
  function wireBikeForm(root, save) {
    const a = root.querySelector('#fr-bike-n'), b = root.querySelector('#fr-bike-n2'), k1 = root.querySelector('#fr-bike-k1'), k2 = root.querySelector('#fr-bike-k2');
    const check = () => {
      const fa = bikeFmt(a.value), fb = bikeFmt(b.value);
      k1.className = 'frb-ok ' + (!a.value.trim() ? '' : fa ? 'g' : 'r');
      k1.textContent = !a.value.trim() ? '' : fa ? '✓ Will be saved as ' + fa : '✗ Not in the format — use 1–3 letters, a dash, 1–4 numbers (e.g. LEA-1234)';
      k2.className = 'frb-ok ' + (!b.value.trim() ? '' : fa && fb === fa ? 'g' : 'r');
      k2.textContent = !b.value.trim() ? '' : fa && fb === fa ? '✓ Both numbers match' : '✗ Does not match the first box yet';
      return fa && fb === fa ? fa : '';
    };
    a.oninput = check; b.oninput = check; check();
    root.querySelector('#fr-bike-f').onsubmit = async (e) => {
      e.preventDefault();
      if (!bikeFmt(a.value)) { say('Bike number must look like LEA-1234 (1–3 letters, a dash, 1–4 numbers)'); a.focus(); return; }
      const v = check(); if (!v) { say('The two bike numbers do not match'); b.focus(); return; }
      const btn = root.querySelector('#fr-bike-s'); btn.disabled = true;
      const ok = await save(v); if (!ok) btn.disabled = false;
    };
  }

  // ---------------------------------------------------------------- page entry
  window.renderFuelReimb = async function (view) {
    const main = document.getElementById('main-content');
    css(); try { fvEnsureStyle(); } catch (_e) {}
    if (!(window.frNavViews() || []).includes(view)) { main.innerHTML = '<div class="empty-state">You do not have access to this page.</div>'; return; }
    if (view !== 'fr_my' && window.fhFuel2fa) { const ok = await fhFuel2fa.gate(main, () => { if (state.view === view) window.renderFuelReimb(view); }); if (!ok) return; }
    try { await load(true); }
    catch (e) { main.innerHTML = `<div class="fr-card fr-empty">${notReady(e) ? READY_MSG : h(em(e))}</div>`; return; }
    if (view === 'fr_settings') return pageSettings(main);
    if (view === 'fr_people') return pagePeople(main);
    if (view === 'fr_my') return pageMy(main);
    if (view === 'fr_daily') return pageDaily(main);
    if (view === 'fr_monthly') return pageMonthly(main);
    if (view === 'fr_bikes') return pageBikes(main);
    if (view === 'fr_review') return pageReview(main);
  };

  // =====================================================================================
  // SETTINGS (Super Admin)
  // =====================================================================================
  const TABS = [['general', 'General'], ['groups', 'Groups'], ['visit', 'KM per visit'], ['vrate', 'Per-visit KM (review)'], ['vehicles', 'Vehicle types'], ['regions', 'Regions'], ['pictures', 'Pictures'], ['access', 'Staff access'], ['ftv', 'Fuel Trends access'], ['drive', 'Google Drive'], ['log', 'Change log']];
  function pageSettings(main) {
    main.innerHTML = `<p class="fv-sub">Set everything once. Only the Super Admin can change these, and every change is logged.</p>
      <div class="fr-tabs">${TABS.map(([k, l]) => `<button class="fr-tab${FR.tab === k ? ' on' : ''}" data-tab="${k}" type="button">${l}</button>`).join('')}</div><div id="fr-body"></div>`;
    main.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { FR.tab = b.dataset.tab; pageSettings(main); });
    const body = main.querySelector('#fr-body');
    ({ general: tGeneral, groups: tGroups, visit: tVisit, vrate: (b) => (window.frVisitRatesTab ? window.frVisitRatesTab(b, frx()) : (b.innerHTML = '<div class="fr-card fr-empty">Upload fuel-review.js first.</div>')), vehicles: tVehicles, regions: tRegions, pictures: tPictures, access: tAccess, ftv: tTrendsAccess, drive: tDrive, log: tLog })[FR.tab](body);
  }
  const again = () => { load(true).then(() => pageSettings(document.getElementById('main-content'))); };

  function tGeneral(body) {
    const s = FR.d.settings;
    body.innerHTML = `<div class="fr-card"><h4>Fuel month (cycle) and daily readings</h4><div class="fr-grid">
      <div class="fr-f"><label>Cycle starts on day</label><input type="number" id="g-start" min="1" max="28" value="${h(s.cycle_start_day || 16)}"><p class="fr-hint">16 = from the 16th to the 15th of the next month.</p></div>
      <div class="fr-f"><label>Days back a rider may fill in</label><input type="number" id="g-back" min="0" max="7" value="${h(s.back_days == null ? 2 : s.back_days)}"><p class="fr-hint">2 = today plus the 2 days before. Older days are locked.</p></div>
      <div class="fr-f"><label>Allow equal readings</label><select id="g-eq"><option value="false"${!s.allow_equal ? ' selected' : ''}>No — next Opening must be more than last Closing</option><option value="true"${s.allow_equal ? ' selected' : ''}>Yes — equal is allowed (bike did not move)</option></select></div>
      </div><div style="margin-top:12px"><button class="fv-btn" id="g-save" type="button">Save</button></div></div>
      <div class="fr-card"><h4>Fuel price and rate</h4><p class="fr-hint">One average fuel price per cycle for all groups. It is entered when the cycle is reviewed (Phase 6). Rs per KM = fuel price ÷ KM per litre + maintenance per KM (set under Vehicle types). There is no monthly KM limit.</p></div>`;
    body.querySelector('#g-save').onclick = async () => {
      const a = +body.querySelector('#g-start').value, b = +body.querySelector('#g-back').value;
      if (!(a >= 1 && a <= 28)) { say('Cycle start day must be 1 to 28'); return; }
      if (!(b >= 0 && b <= 7)) { say('Days back must be 0 to 7'); return; }
      if ((await rpc('fr_save_settings', { p: { cycle_start_day: a, back_days: b, allow_equal: body.querySelector('#g-eq').value === 'true' } }, 'Saved')).ok) again();
    };
  }

  function tGroups(body) {
    const g = FR.d.groups;
    body.innerHTML = `<div class="fr-tb"><button class="fv-btn" id="gr-add" type="button">+ Add group</button><button class="fv-btn ghost" id="gr-copy" type="button">Copy groups from Fuel Trends</button><span class="fv-note">Visit-based groups (Home Sampling, Home Care) are limited to "max KM per visit × visits". Set the KM per visit for each city on the <b>KM per visit</b> tab; the value here is only the default for cities without their own.</span></div>
      <div class="fr-wrap"><table class="fv-table"><thead><tr><th>Group</th><th>Visit-based</th><th class="fr-n">Default KM per visit</th><th>Status</th><th></th></tr></thead><tbody>
      ${g.map(x => `<tr><td>${h(x.name)}</td><td>${x.visit_based ? 'Yes' : 'No'}</td><td class="fr-n">${x.visit_based ? (x.max_km_per_visit == null ? '<span class="fr-pill o">not set</span>' : h(x.max_km_per_visit)) : '–'}</td><td>${x.active ? '<span class="fr-pill g">Active</span>' : '<span class="fr-pill x">Inactive</span>'}</td><td style="text-align:right"><button class="fv-btn ghost" data-ed="${h(x.id)}" type="button">Edit</button></td></tr>`).join('') || '<tr><td colspan="5" class="fr-empty">No groups yet. Click "Copy groups from Fuel Trends".</td></tr>'}
      </tbody></table></div>`;
    body.querySelector('#gr-add').onclick = () => groupModal(null);
    body.querySelector('#gr-copy').onclick = async () => { const r = await rpc('fr_copy_groups_from_trends'); if (r.ok) { say(r.data ? r.data + ' group(s) added' : 'Nothing new to copy'); again(); } };
    body.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => groupModal(g.find(x => x.id === b.dataset.ed)));
  }
  function groupModal(x) {
    x = x || { name: '', visit_based: false, max_km_per_visit: '', active: true };
    openModal(`<h2>${x.id ? 'Edit group' : 'Add group'}</h2><div class="fr-f" style="margin:10px 0"><label>Name *</label><input id="m-n" value="${h(x.name)}"></div>
      <div class="fr-f" style="margin:10px 0"><label>Visit-based?</label><select id="m-v"><option value="false">No (couriers, maintenance, etc.)</option><option value="true"${x.visit_based ? ' selected' : ''}>Yes (Home Sampling, Home Care)</option></select></div>
      <div class="fr-f" style="margin:10px 0"><label>Default KM per visit (used for cities without their own value)</label><input type="number" step="0.1" min="0" id="m-k" value="${h(x.max_km_per_visit == null ? '' : x.max_km_per_visit)}"></div>
      ${x.id ? `<div class="fr-f" style="margin:10px 0"><label>Status</label><select id="m-a"><option value="true">Active</option><option value="false"${x.active ? '' : ' selected'}>Inactive (hidden from new entries; history kept)</option></select></div>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-primary" id="m-s" type="button">Save</button>${x.id ? '<button class="btn outline" id="m-del" type="button" style="color:#c0392b">Delete group</button>' : ''}</div>`);
    const del = document.getElementById('m-del');
    if (del) del.onclick = async () => { if (!confirm(`Delete the group "${x.name}"?\n\nOnly possible when nobody is in it. Otherwise make it Inactive.`)) return; if ((await rpc('fr_group_delete', { p_id: x.id }, 'Group deleted')).ok) { closeModal(); again(); } };
    document.getElementById('m-s').onclick = async () => {
      const p = { id: x.id || '', name: document.getElementById('m-n').value, visit_based: document.getElementById('m-v').value === 'true', max_km_per_visit: document.getElementById('m-k').value };
      const a = document.getElementById('m-a'); if (a) p.active = a.value === 'true';
      if ((await rpc('fr_save_group', { p }, 'Group saved')).ok) { closeModal(); again(); }
    };
  }

  function tVehicles(body) {
    const v = FR.d.vehicles;
    body.innerHTML = `<div class="fr-tb"><button class="fv-btn" id="ve-add" type="button">+ Add vehicle type</button><span class="fv-note">Limits stop typing mistakes: a day longer than "Max KM a day", or a jump between yesterday's Closing and today's Opening bigger than "Max overnight gap", is refused.</span></div>
      <div class="fr-wrap"><table class="fv-table"><thead><tr><th>Vehicle type</th><th class="fr-n">KM per litre</th><th class="fr-n">Maintenance Rs/KM</th><th class="fr-n">Max KM a day</th><th class="fr-n">Max overnight gap</th><th>Status</th><th></th></tr></thead><tbody>
      ${v.map(x => `<tr><td>${h(x.name)}</td><td class="fr-n">${h(x.km_per_litre)}</td><td class="fr-n">${h(x.maint_per_km)}</td><td class="fr-n">${x.max_km_day == null ? '–' : h(x.max_km_day)}</td><td class="fr-n">${x.max_gap_km == null ? '–' : h(x.max_gap_km)}</td><td>${x.active ? '<span class="fr-pill g">Active</span>' : '<span class="fr-pill x">Inactive</span>'}</td><td style="text-align:right"><button class="fv-btn ghost" data-ed="${h(x.id)}" type="button">Edit</button></td></tr>`).join('')}
      </tbody></table></div>
      <p class="fr-hint" style="margin-top:8px">Example: fuel price Rs 300 ÷ 40 KM per litre = Rs 7.50, + Rs 1.50 maintenance = <b>Rs 9 per KM</b>.</p>`;
    body.querySelector('#ve-add').onclick = () => vehicleModal(null);
    body.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => vehicleModal(v.find(x => x.id === b.dataset.ed)));
  }
  function vehicleModal(x) {
    x = x || { name: '', km_per_litre: 40, maint_per_km: 0, max_km_day: '', max_gap_km: '', active: true };
    const f = (id, l, v, hint) => `<div class="fr-f" style="margin:10px 0"><label>${l}</label><input type="number" step="0.01" min="0" id="${id}" value="${h(v == null ? '' : v)}">${hint ? `<p class="fr-hint">${hint}</p>` : ''}</div>`;
    openModal(`<h2>${x.id ? 'Edit vehicle type' : 'Add vehicle type'}</h2><div class="fr-f" style="margin:10px 0"><label>Name *</label><input id="m-n" value="${h(x.name)}"></div>
      ${f('m-kpl', 'KM per litre *', x.km_per_litre)}${f('m-mt', 'Maintenance Rs per KM', x.maint_per_km)}
      ${f('m-md', 'Max KM a day', x.max_km_day, 'Closing − Opening on one day. Leave empty for no limit.')}${f('m-mg', 'Max overnight gap (KM)', x.max_gap_km, "Today's Opening − yesterday's Closing. Catches 50030 typed for 5030.")}
      ${x.id ? `<div class="fr-f" style="margin:10px 0"><label>Status</label><select id="m-a"><option value="true">Active</option><option value="false"${x.active ? '' : ' selected'}>Inactive</option></select></div>` : ''}
      <button class="btn-primary" id="m-s" type="button">Save</button>`);
    document.getElementById('m-s').onclick = async () => {
      const g = (id) => document.getElementById(id).value;
      const p = { id: x.id || '', name: g('m-n'), km_per_litre: g('m-kpl'), maint_per_km: g('m-mt'), max_km_day: g('m-md'), max_gap_km: g('m-mg') };
      const a = document.getElementById('m-a'); if (a) p.active = a.value === 'true';
      if ((await rpc('fr_save_vehicle', { p }, 'Vehicle type saved')).ok) { closeModal(); again(); }
    };
  }

  async function tRegions(body) {
    const cfg = {}, hod = {}; FR.d.cfg.forEach(c => { cfg[c.region_id] = c.reviewer; hod[c.region_id] = c.hod_user || ''; });
    // v199: HOD of a region the Super Admin reviews (empty = the Super Admin himself); can be handed to another person
    const hasHod = true;
    let staff = []; if (hasHod && Object.values(cfg).includes('super_admin')) { try { const r = await sb.rpc('fr_staff_list'); staff = (r.data || []).filter(x => x.role !== 'super_admin'); } catch (_e) {} }
    const cityN = {}; FR.d.cities.forEach(c => { cityN[c.region_id] = (cityN[c.region_id] || 0) + 1; });
    body.innerHTML = `<div class="fr-tb"><span class="fv-note">Regions and cities come from your existing lists, so names always match. To add a region or city, use Admin → Regions.</span><span style="flex:1"></span><button class="fv-btn" id="rg-bulk" type="button">⬆ Bulk upload regions & cities</button><button class="fv-btn ghost" type="button" onclick="navigateTo('regions')">Open Regions</button></div>
      <div class="fr-wrap"><table class="fv-table"><thead><tr><th>Region</th><th class="fr-n">Cities</th><th>Month-end review done by</th><th title="Who does the HOD step (HOD deduction + Approve) in regions the Super Admin reviews">HOD step (Super-Admin regions)</th></tr></thead><tbody>
      ${FR.d.regions.map(r => `<tr><td>${h(r.name)}</td><td class="fr-n">${cityN[r.id] || 0}</td><td><select data-rv="${h(r.id)}" style="padding:6px 8px;border:1px solid #d6daec;border-radius:8px"><option value="area">Area Incharge / Regional POC</option><option value="super_admin"${cfg[r.id] === 'super_admin' ? ' selected' : ''}>Super Admin</option></select></td>
        <td>${cfg[r.id] === 'super_admin' ? (hasHod ? `<select data-hod="${h(r.id)}" style="padding:6px 8px;border:1px solid #d6daec;border-radius:8px;max-width:220px"><option value="">Super Admin (you)</option>${staff.map(x => `<option value="${h(x.id)}"${hod[r.id] === x.id ? ' selected' : ''}>${h(x.full_name || '')}${x.employee_id ? ' (' + h(x.employee_id) + ')' : ''}</option>`).join('')}</select>` : '<span class="fr-hint">run migration_93</span>') : '<span class="fr-hint">–</span>'}</td></tr>`).join('') || '<tr><td colspan="4" class="fr-empty">No regions yet.</td></tr>'}
      </tbody></table></div><p class="fr-hint">HOD step = enters the HOD deduction and presses Approve. In Super-Admin regions this is you unless you choose someone here (give that person Staff access to the region too, so the menu shows). You always do the final review.</p>`;
    body.querySelector('#rg-bulk').onclick = bulkRegionsModal;
    body.querySelectorAll('[data-rv]').forEach(s => s.onchange = async () => { if (!(await rpc('fr_set_reviewer', { p_region: s.dataset.rv, p_reviewer: s.value }, 'Saved')).ok) again(); else again(); });
    body.querySelectorAll('[data-hod]').forEach(s => s.onchange = async () => { const { error } = await sb.rpc('fr_set_region_hod', { p_region: s.dataset.hod, p_user: s.value || null }); say(error ? (/fr_set_region_hod|schema cache|function/i.test(error.message) ? 'Please run migration_93.sql in Supabase first.' : errText(error)) : 'HOD saved'); again(); });
  }

  async function tPictures(body) {
    body.innerHTML = '<p class="fr-hint">Loading…</p>';
    const { data: ppl } = await sb.from('fr_people').select('id,full_name,employee_id').order('full_name');
    const lists = { region: FR.d.regions, city: FR.d.cities.map(c => ({ id: c.id, name: c.name + (nm(FR.d.regions, c.region_id) ? ' — ' + nm(FR.d.regions, c.region_id) : '') })), person: (ppl || []).map(p => ({ id: p.id, name: p.full_name + (p.employee_id ? ' (' + p.employee_id + ')' : '') })) };
    const RL = { required: 'Required', optional: 'Optional', off: 'Not allowed' }, SL = { all: 'Everyone', region: 'Region', city: 'City', person: 'One person' };
    const who = (r) => r.scope === 'all' ? 'Everyone' : nm(lists[r.scope], r.scope_id) || '(removed)';
    const rules = FR.d.rules.slice().sort((a, b) => ['all', 'region', 'city', 'person'].indexOf(a.scope) - ['all', 'region', 'city', 'person'].indexOf(b.scope));
    const allRule = (FR.d.rules.find(r => r.scope === 'all') || {}).rule || 'optional';
    body.innerHTML = `<div class="fr-card"><h4>Pictures for everyone (main switch)</h4>
      <p class="fr-hint">Turn pictures <b>off</b> to save Google Drive space. Rules for a region, city or person below still win over this switch — remove them if you want "off" for everyone.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">${[['off', '⛔ Off — no pictures'], ['optional', 'Optional'], ['required', 'Required']].map(([k, l]) => `<button class="fr-tab${allRule === k ? ' on' : ''}" data-all="${k}" type="button">${l}</button>`).join('')}</div></div>
      <div class="fr-card"><h4>Odometer picture rules</h4><p class="fr-hint">The most specific rule wins: one person → city → region → everyone. Pictures are saved in your Google Drive, never in Supabase.</p>
      <div class="fr-wrap" style="margin-top:8px"><table class="fv-table"><thead><tr><th>Applies to</th><th>Who</th><th>Picture</th><th></th></tr></thead><tbody>
      ${rules.map(r => `<tr><td>${SL[r.scope]}</td><td>${h(who(r))}</td><td><span class="fr-pill ${r.rule === 'required' ? 'o' : r.rule === 'off' ? 'x' : 'g'}">${RL[r.rule]}</span></td><td style="text-align:right">${r.scope === 'all' ? '' : `<button class="fv-btn ghost" data-rm="${h(r.scope)}|${h(r.scope_id)}" type="button" style="color:#c0392b">Remove</button>`}</td></tr>`).join('')}
      </tbody></table></div></div>
      <div class="fr-card"><h4>Add or change a rule</h4><div class="fr-grid">
        <div class="fr-f"><label>Applies to</label><select id="p-sc"><option value="all">Everyone</option><option value="region">Region</option><option value="city">City</option><option value="person">One person</option></select></div>
        <div class="fr-f"><label>Who</label><select id="p-id" disabled><option value="">—</option></select></div>
        <div class="fr-f"><label>Picture</label><select id="p-ru"><option value="optional">Optional</option><option value="required">Required</option><option value="off">Not allowed</option></select></div>
      </div><div style="margin-top:12px"><button class="fv-btn" id="p-save" type="button">Save rule</button></div></div>`;
    body.querySelectorAll('[data-all]').forEach(b => b.onclick = async () => { if (b.dataset.all === allRule) return; if (b.dataset.all === 'off' && !confirm('Stop pictures for everyone?\n\nRiders will no longer see the picture button (except where a region, city or person rule says otherwise). Pictures already saved stay in Google Drive.')) return; if ((await rpc('fr_set_photo_rule', { p_scope: 'all', p_scope_id: null, p_rule: b.dataset.all }, 'Saved')).ok) again(); });
    const sc = body.querySelector('#p-sc'), idSel = body.querySelector('#p-id');
    sc.onchange = () => { const l = lists[sc.value]; idSel.disabled = !l; idSel.innerHTML = l ? opts(l, '', 'Choose…') : '<option value="">—</option>'; };
    body.querySelector('#p-save').onclick = async () => {
      if (sc.value !== 'all' && !idSel.value) { say('Please choose who the rule is for'); return; }
      if ((await rpc('fr_set_photo_rule', { p_scope: sc.value, p_scope_id: sc.value === 'all' ? null : idSel.value, p_rule: body.querySelector('#p-ru').value }, 'Rule saved')).ok) again();
    };
    body.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { const [s, i] = b.dataset.rm.split('|'); if ((await rpc('fr_set_photo_rule', { p_scope: s, p_scope_id: i, p_rule: 'inherit' }, 'Rule removed')).ok) again(); });
  }

  async function tAccess(body) {
    body.innerHTML = '<p class="fr-hint">Loading…</p>';
    const [st, ac] = await Promise.all([sb.rpc('fr_staff_list'), sb.from('fr_access').select('*')]);
    if (st.error || ac.error) { body.innerHTML = `<div class="fr-card fr-empty">${h(em(st.error || ac.error))}</div>`; return; }
    const staff = st.data || [], acc = ac.data || [];
    FR.staff = staff;
    const byId = {}; staff.forEach(s => { byId[s.id] = s; });
    const ROLE = { team_lead: 'Area Incharge', regional_poc: 'Regional POC', admin: 'Admin', coordinator: 'Coordinator', super_admin: 'Super Admin', inventory_coordinator: 'Inventory Coordinator' };
    const yes = (b) => b ? '✓' : '–';
    body.innerHTML = `<div class="fr-tb"><button class="fv-btn" id="ac-add" type="button">+ Give access</button><button class="fv-btn ghost" id="ac-new" type="button">+ Create Fuel login (new person)</button><span class="fv-note">Area Incharges, Regional Leads, Admin Officers and the courier manager only see the regions and groups you tick here.</span></div>
      <div class="fr-wrap"><table class="fv-table"><thead><tr><th>Name</th><th>Title</th><th>Regions</th><th>Groups</th><th>Review</th><th>Approve</th><th>Enter for others</th><th>Request people</th><th></th></tr></thead><tbody>
      ${acc.map(a => { const s = byId[a.user_id] || {}; return `<tr><td>${h(s.full_name || '(not active)')}</td><td>${h(a.title || ROLE[s.role] || s.role || '')}</td><td>${h(a.regions.map(r => nm(FR.d.regions, r)).filter(Boolean).join(', ') || '–')}</td><td>${h(a.groups.length ? a.groups.map(g => nm(FR.d.groups, g)).filter(Boolean).join(', ') : 'All')}</td><td>${yes(a.can_review)}</td><td>${yes(a.can_approve)}</td><td>${yes(a.can_enter)}</td><td>${yes(a.can_request)}</td><td style="text-align:right"><button class="fv-btn ghost" data-ed="${h(a.user_id)}" type="button">Edit</button></td></tr>`; }).join('') || '<tr><td colspan="9" class="fr-empty">Nobody has access yet.</td></tr>'}
      </tbody></table></div>`;
    const modal = (a) => {
      a = a || { user_id: '', regions: [], groups: [], can_review: true, can_approve: false, can_enter: false, can_request: true, title: '' };
      const chk = (list, sel, nmKey) => list.map(o => `<label><input type="checkbox" data-${nmKey}="${h(o.id)}"${sel.includes(o.id) ? ' checked' : ''}> ${h(o.name)}</label>`).join('');
      openModal(`<h2>${a.user_id ? 'Edit access' : 'Give access'}</h2>
        <div class="fr-f" style="margin:10px 0"><label>Staff member *</label>${a.user_id ? `<input value="${h((byId[a.user_id] || {}).full_name || 'New login')}" disabled>` : `<input id="m-q" placeholder="Type to search name or ID…" style="margin-bottom:6px"><select id="m-u" size="6">${staff.filter(s => s.role !== 'super_admin').map(s => `<option value="${h(s.id)}">${h(s.full_name || '')}${s.employee_id ? ' (' + h(s.employee_id) + ')' : ''} — ${h(ROLE[s.role] || s.role)}</option>`).join('')}</select>`}</div>
        <div class="fr-f" style="margin:10px 0"><label>Title shown in Fuel pages</label><input id="m-t" list="fr-titles" value="${h(a.title || '')}" placeholder="e.g. Area Lead, Regional Lead, Admin Officer, Courier Manager"><datalist id="fr-titles"><option>Area Lead</option><option>Regional Lead</option><option>Admin Officer</option><option>Area Incharge</option><option>Courier Manager</option><option>Maintenance Manager</option></datalist></div>
        <div class="fr-f" style="margin:10px 0"><label>Regions *</label><div class="fr-checks">${chk(FR.d.regions, a.regions, 'r')}</div></div>
        <div class="fr-f" style="margin:10px 0"><label>Groups (tick none = all groups)</label><div class="fr-checks">${chk(FR.d.groups.filter(g => g.active), a.groups, 'g')}</div></div>
        <div class="fr-f" style="margin:10px 0"><label><input type="checkbox" id="m-rv"${a.can_review ? ' checked' : ''}> Month-end review — HOD step: enter the HOD deduction and Approve (it then goes to the Super Admin)</label>
          <label><input type="checkbox" id="m-ap"${a.can_approve ? ' checked' : ''}> Regional Lead (same HOD step; the final review is done by the Super Admin)</label>
          <label><input type="checkbox" id="m-en"${a.can_enter ? ' checked' : ''}> Enter readings for people without a login (e.g. courier manager)</label>
          <label><input type="checkbox" id="m-rq"${a.can_request ? ' checked' : ''}> Request new people (you approve)</label></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-primary" id="m-s" type="button">Save</button>${a.user_id ? '<button class="btn outline" id="m-x" type="button" style="color:#c0392b">Remove access</button>' : ''}</div>`);
      const q = document.getElementById('m-q');
      if (q) q.oninput = () => { const t = q.value.toLowerCase(); document.querySelectorAll('#m-u option').forEach(o => { o.hidden = t && !o.textContent.toLowerCase().includes(t); }); };
      const ticks = (k) => [...document.querySelectorAll(`[data-${k}]`)].filter(i => i.checked).map(i => i.dataset[k]);
      document.getElementById('m-s').onclick = async () => {
        const uid = a.user_id || (document.getElementById('m-u') || {}).value;
        if (!uid) { say('Please choose the staff member'); return; }
        const regions = ticks('r'); if (!regions.length) { say('Please tick at least one region'); return; }
        const p = { title: document.getElementById('m-t').value, regions, groups: ticks('g'), can_review: document.getElementById('m-rv').checked, can_approve: document.getElementById('m-ap').checked, can_enter: document.getElementById('m-en').checked, can_request: document.getElementById('m-rq').checked };
        if ((await rpc('fr_save_access', { p_user: uid, p }, 'Access saved')).ok) { closeModal(); again(); }
      };
      const x = document.getElementById('m-x');
      if (x) x.onclick = async () => { if (!confirm('Remove this person\'s Fuel Reimbursement access?')) return; if ((await rpc('fr_save_access', { p_user: a.user_id, p: { remove: true } }, 'Access removed')).ok) { closeModal(); again(); } };
    };
    body.querySelector('#ac-add').onclick = () => modal(null);
    body.querySelector('#ac-new').onclick = () => newLoginModal((uid) => { tAccess(body).then(() => modal({ user_id: uid, regions: [], groups: [], can_review: true, can_enter: false, can_request: true, title: '' })); });
    body.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => modal(acc.find(a => a.user_id === b.dataset.ed)));
  }

  // ---------------------------------------------------------------- Fuel Trends access (who may open Fuel Trends, and which categories / regions)
  async function tTrendsAccess(body) {
    body.innerHTML = '<p class="fr-hint">Loading…</p>';
    const { data, error } = await sb.rpc('ft_viewers');
    if (error) { body.innerHTML = `<div class="fr-card fr-empty">${/ft_viewers|function|schema cache/i.test(em(error)) ? 'Please run <b>migration_74.sql</b> first.' : h(em(error))}</div>`; return; }
    const D0 = data || {}, V = D0.viewers || [], C = D0.categories || [], R = D0.regions || [], P = D0.people || [];
    const ROLE = { team_lead: 'Area Incharge', regional_poc: 'Regional POC', admin: 'Admin', coordinator: 'Coordinator', inventory_coordinator: 'Inventory Coordinator' };
    const list = (a) => a && a.length ? a.map(h).join(', ') : '<span class="fr-hint">All</span>';
    body.innerHTML = `<div class="fr-tb"><button class="fv-btn" id="tv-add" type="button">+ Give Fuel Trends access</button><span class="fv-note">For general users and staff. Choose the categories and regions they may see — they see <b>only</b> those, in every chart, table and download. They also need the authenticator code.</span></div>
      <div class="fr-wrap"><table class="fv-table"><thead><tr><th>Name</th><th>Type</th><th>Categories</th><th>Regions</th><th></th></tr></thead><tbody>
      ${V.map(v => `<tr><td>${h(v.name || '')}<div class="fr-hint" style="margin:0">${h(v.emp || '')}</div></td><td>${v.general ? 'General user' : h(ROLE[v.role] || v.role || '')}${(v.keys || []).includes('ft_upload') ? ' <span class="fr-pill o" title="Can also upload and change Fuel Trends data">+ upload</span>' : ''}</td><td>${list(v.categories)}</td><td>${list(v.regions)}</td><td style="text-align:right;white-space:nowrap"><button class="fv-btn ghost" data-ed="${h(v.user_id)}" type="button">Edit</button> <button class="fv-btn ghost" data-rm="${h(v.user_id)}" type="button" style="color:#c0392b">Remove</button></td></tr>`).join('') || '<tr><td colspan="5" class="fr-empty">Only you can see Fuel Trends now.</td></tr>'}
      </tbody></table></div>`;
    const modal = (v) => {
      v = v || { user_id: '', categories: [], regions: [] };
      const chk = (arr, sel, k) => arr.map(x => `<label><input type="checkbox" data-${k}="${h(x)}"${(sel || []).some(y => y.toLowerCase() === String(x).toLowerCase()) ? ' checked' : ''}> ${h(x)}</label>`).join('') || '<span class="fr-hint">No Fuel Trends data uploaded yet.</span>';
      openModal(`<h2>${v.user_id ? 'Edit Fuel Trends access' : 'Give Fuel Trends access'}</h2>
        <div class="fr-f" style="margin:10px 0"><label>Person *</label>${v.user_id ? `<input value="${h(v.name || '')}" disabled>` : `<input id="t-q" placeholder="Type to search…" style="margin-bottom:6px"><select id="t-u" size="6">${P.map(p => `<option value="${h(p.id)}">${h(p.name || '')}${p.emp ? ' (' + h(p.emp) + ')' : ''} — ${h(ROLE[p.role] || p.role)}</option>`).join('')}</select>`}</div>
        <div class="fr-f" style="margin:10px 0"><label>Categories they may see (tick none = all)</label><div class="fr-checks">${chk(C, v.categories, 'c')}</div></div>
        <div class="fr-f" style="margin:10px 0"><label>Regions they may see (tick none = all)</label><div class="fr-checks">${chk(R, v.regions, 'r')}</div></div>
        <button class="btn-primary" id="t-s" type="button">Save</button>`);
      const q = document.getElementById('t-q');
      if (q) q.oninput = () => { const t = q.value.toLowerCase(); document.querySelectorAll('#t-u option').forEach(o => { o.hidden = t && !o.textContent.toLowerCase().includes(t); }); };
      const ticks = (k) => [...document.querySelectorAll(`[data-${k}]`)].filter(i => i.checked).map(i => i.getAttribute('data-' + k));
      document.getElementById('t-s').onclick = async () => {
        const uid = v.user_id || (document.getElementById('t-u') || {}).value;
        if (!uid) { say('Please choose the person'); return; }
        const { error: e2 } = await sb.rpc('ft_viewer_save', { p_user: uid, p_on: true, p_categories: ticks('c'), p_regions: ticks('r') });
        if (e2) { say('Could not save: ' + em(e2)); return; }
        closeModal(); say('Fuel Trends access saved'); tTrendsAccess(body);
      };
    };
    body.querySelector('#tv-add').onclick = () => modal(null);
    body.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => modal(V.find(v => v.user_id === b.dataset.ed)));
    body.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { const v = V.find(x => x.user_id === b.dataset.rm); if (!confirm(`Remove Fuel Trends access for ${v.name}?`)) return; const { error: e2 } = await sb.rpc('ft_viewer_save', { p_user: v.user_id, p_on: false, p_categories: null, p_regions: null }); if (e2) { say(em(e2)); return; } say('Removed'); tTrendsAccess(body); });
  }

  // ---------------------------------------------------------------- Phase 3: Google Drive link
  async function drive(action, extra) {
    const url = FR.d && FR.d.settings && FR.d.settings.drive_url;
    if (!url) throw new Error('No Google Drive link saved yet');
    const send = async (fresh) => {
      let s0 = (await sb.auth.getSession()).data.session;
      // a sign-in token lasts about an hour; give the script a fresh one when it is old (or when it was refused once)
      if (fresh || !s0 || (s0.expires_at && s0.expires_at * 1000 - Date.now() < 5 * 60000)) { const r0 = await sb.auth.refreshSession(); if (r0.data && r0.data.session) s0 = r0.data.session; }
      const token = s0 && s0.access_token;
      if (!token) throw new Error('Please sign in again');
      const r = await fetch(url, { method: 'POST', body: JSON.stringify(Object.assign({ action, token }, extra || {})) });   // plain text body: no extra browser check needed
      const j = await r.json().catch(() => null);
      if (!j) throw new Error('The link did not answer like the FieldHub script. Check that you copied the "Web app" URL.');
      return j;
    };
    let j = await send(false);
    if (!j.ok && /sign-in|signed in/i.test(j.error || '')) j = await send(true);
    if (!j.ok) throw new Error(j.error || 'The Drive script refused the request');
    return j;
  }
  window.frDrive = drive;   // used by later phases (pictures, archive)
  function tDrive(body) {
    const u = FR.d.settings.drive_url || '';
    body.innerHTML = `<div class="fr-card"><h4>Google Drive link</h4>
      <p class="fr-hint">Pictures and finalized months are kept in your Google Drive (folder "FieldHub Fuel"), not in Supabase. Paste the <b>Web app URL</b> from your Google Apps Script here (see the Phase 3 guide).</p>
      <div class="fr-f" style="margin-top:10px"><label>Web app URL</label><input id="d-url" placeholder="https://script.google.com/macros/s/…/exec" value="${h(u)}"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="fv-btn" id="d-save" type="button">Save link</button><button class="fv-btn ghost" id="d-test" type="button"${u ? '' : ' disabled'}>Test connection</button></div>
      <div id="d-out" style="margin-top:10px"></div></div>`;
    body.querySelector('#d-save').onclick = async () => {
      const v = body.querySelector('#d-url').value.trim();
      if (v && !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(v)) { say('That does not look like a Web app URL. It should start with https://script.google.com/macros/s/ and end with /exec'); return; }
      if ((await rpc('fr_save_settings', { p: { drive_url: v } }, v ? 'Link saved' : 'Link removed')).ok) again();
    };
    body.querySelector('#d-test').onclick = async () => {
      const out = body.querySelector('#d-out'); out.innerHTML = '<span class="fr-pill">Testing…</span>';
      try {
        const j = await drive('ping'); const gb = (x) => (x / 1073741824).toFixed(2) + ' GB';
        const space = j.limit ? `<div style="margin-top:8px">Google Drive space: <b>${gb(j.used)}</b> of <b>${gb(j.limit)}</b> used (${Math.round(j.used * 100 / j.limit)}%)${j.used / j.limit > 0.9 ? ' <span class="fr-pill r">almost full — turn pictures off or free space</span>' : ''}</div>` : '';
        out.innerHTML = `<span class="fr-pill g">Connected ✓</span> <span class="fr-hint">Folder: ${h(j.folder)} · signed in as ${h(j.user || '')}</span>${space}`;
      }
      catch (e) { out.innerHTML = `<span class="fr-pill r">Not connected</span> <span class="fr-hint">${h(em(e))}</span>`; }
    };
  }

  async function tLog(body) {
    body.innerHTML = '<p class="fr-hint">Loading…</p>';
    const { data, error } = await sb.from('fr_log').select('*').order('id', { ascending: false }).limit(200);
    if (error) { body.innerHTML = `<div class="fr-card fr-empty">${h(em(error))}</div>`; return; }
    const ids = [...new Set((data || []).map(r => r.actor).filter(Boolean))];
    const names = {}; if (ids.length) { const { data: p } = await sb.from('profiles').select('id,full_name').in('id', ids); (p || []).forEach(x => { names[x.id] = x.full_name; }); }
    const short = (v) => v == null ? '' : h(JSON.stringify(v).slice(0, 160));
    body.innerHTML = `<p class="fr-hint">Last 200 changes. Older entries are copied to Google Drive when a cycle is finalized (Phase 6).</p><div class="fr-wrap" style="margin-top:8px"><table class="fv-table"><thead><tr><th>When</th><th>Who</th><th>What</th><th>Action</th><th>Before</th><th>After</th><th>Reason</th></tr></thead><tbody>
      ${(data || []).map(r => `<tr><td style="white-space:nowrap">${h(new Date(r.at).toLocaleString())}</td><td>${h(names[r.actor] || '')}</td><td>${h(r.entity)}</td><td>${h(r.action)}</td><td style="font-size:11px;max-width:220px;word-break:break-all">${short(r.old_val)}</td><td style="font-size:11px;max-width:220px;word-break:break-all">${short(r.new_val)}</td><td>${h(r.reason || '')}</td></tr>`).join('') || '<tr><td colspan="7" class="fr-empty">No changes yet.</td></tr>'}
      </tbody></table></div>`;
  }

  // =====================================================================================
  // PEOPLE (Super Admin: everything; staff with access: their regions, and requests)
  // =====================================================================================
  async function pagePeople(main) {
    const S = sup(), A = FR.d.myAccess || {};
    const canReq = S || A.can_request;
    main.innerHTML = '<p class="fr-hint">Loading…</p>';
    const all = await fvFetchAll(() => sb.from('fr_people').select('*').order('full_name').order('id'));
    const myRegions = S ? FR.d.regions : FR.d.regions.filter(r => (A.regions || []).includes(r.id));
    const f = FR.pf;
    // v200: Fleet / CRM (who manages the rider) — from migration_93
    const cat = {}; try { const ci = await sb.from('fr_person_info').select('person_id,category'); (ci.data || []).forEach(x => { cat[x.person_id] = x.category || ''; }); } catch (_e) {}
    const rows = all.filter(p => (!f.region || p.region_id === f.region) && (!f.group || p.group_id === f.group) && (!f.status || p.status === f.status)
      && (!f.cat || (f.cat === '-' ? !cat[p.id] : cat[p.id] === f.cat)) && (!f.src || (f.src === 'roster' ? !!p.profile_id : !p.profile_id))
      && (!f.q || (p.full_name + ' ' + (p.employee_id || '')).toLowerCase().includes(f.q.toLowerCase())));
    const pend = all.filter(p => p.status === 'pending');
    const reqBy = {};
    if (S && pend.length) { const ids = [...new Set(pend.map(p => p.requested_by).filter(Boolean))]; if (ids.length) { const { data: rq } = await sb.from('profiles').select('id,full_name').in('id', ids); (rq || []).forEach(x => { reqBy[x.id] = x.full_name; }); } }
    const ST = { active: ['g', 'Active'], pending: ['o', 'Waiting approval'], rejected: ['r', 'Rejected'], inactive: ['x', 'Inactive'] };
    main.innerHTML = `<p class="fv-sub">${S ? 'Everyone who claims fuel. Riders come from the roster; others are added or requested here.' : 'People in your regions. New people you request appear after the Super Admin approves them.'}</p>
      ${S && pend.length ? `<div class="fr-card" style="border-color:#f3d9a8"><h4>⏳ Waiting for your approval (${pend.length})</h4><p class="fr-hint">Requested by Area Leads / Regional Leads / Admin Officers. After you approve, the person appears in the lists and their fuel is processed like everyone else's.</p><div class="fr-tb" style="margin:0 0 8px"><label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="pd-all"> Select all</label><span style="flex:1"></span><button class="fv-btn" id="pd-ok" type="button" disabled>Approve selected</button><button class="fv-btn ghost" id="pd-no" type="button" disabled style="color:#c0392b">Reject selected</button></div>
        <div class="fr-wrap"><table class="fv-table"><thead><tr><th style="width:28px"></th><th>Requested by</th><th>Name</th><th>Employee ID</th><th>Region / City</th><th>Group</th><th>Note</th><th></th></tr></thead><tbody>
        ${pend.map(p => `<tr><td><input type="checkbox" data-pd="${h(p.id)}"></td><td>${h(reqBy[p.requested_by] || '—')}<div class="fr-hint" style="margin:0">${p.requested_at ? h(new Date(p.requested_at).toLocaleDateString('en-GB')) : ''}</div></td><td>${h(p.full_name)}</td><td>${h(p.employee_id || '–')}</td><td>${h(nm(FR.d.regions, p.region_id))}${p.city_id ? ' / ' + h(nm(FR.d.cities, p.city_id)) : ''}</td><td>${h(nm(FR.d.groups, p.group_id))}</td><td>${h(p.note || '')}</td><td style="text-align:right;white-space:nowrap"><button class="fv-btn" data-ap="${h(p.id)}" type="button">Approve</button> <button class="fv-btn ghost" data-rj="${h(p.id)}" type="button" style="color:#c0392b">Reject</button></td></tr>`).join('')}
        </tbody></table></div></div>` : ''}
      <div class="fr-tb">
        <select id="f-r"><option value="">All regions</option>${opts(myRegions, f.region)}</select>
        <select id="f-g"><option value="">All groups</option>${opts(FR.d.groups, f.group)}</select>
        <select id="f-k"><option value="">Fleet + CRM</option>${['Fleet', 'CRM'].map(k => `<option${f.cat === k ? ' selected' : ''}>${k}</option>`).join('')}<option value="-"${f.cat === '-' ? ' selected' : ''}>No category</option></select>
        <select id="f-o"><option value="">Roster + others</option><option value="roster"${f.src === 'roster' ? ' selected' : ''}>Roster riders (with login)</option><option value="other"${f.src === 'other' ? ' selected' : ''}>Not on roster (no login)</option></select>
        <select id="f-s"><option value="">Any status</option>${Object.keys(ST).map(k => `<option value="${k}"${f.status === k ? ' selected' : ''}>${ST[k][1]}</option>`).join('')}</select>
        <input id="f-q" placeholder="Search name / ID" value="${h(f.q)}" style="min-width:160px">
        <span style="flex:1"></span>
        ${S ? '<button class="fv-btn ghost" id="pp-sync" type="button">↻ Reload riders from roster</button>' : ''}
        ${canReq ? `<button class="fv-btn" id="pp-add" type="button">${S ? '+ Add person' : '+ Request new person'}</button>` : ''}
        <button class="fv-btn ghost" id="pp-csv" type="button">Download (CSV)</button>
      </div>
      <p class="fr-hint" style="margin:0 0 8px">${rows.length} shown · ${all.filter(p => p.status === 'active').length} active in total</p>
      ${S ? `<div class="fr-tb" id="pp-bulk" style="display:none;background:#eef0fb;border-radius:10px;padding:8px 10px"><b id="pp-n">0</b> selected<span style="flex:1"></span><button class="fv-btn" id="pp-bcat" type="button">Fleet / CRM…</button><button class="fv-btn" id="pp-bedit" type="button">Edit selected</button><button class="fv-btn ghost" id="pp-bdel" type="button" style="color:#c0392b">Delete permanently</button><button class="fv-btn ghost" id="pp-bclr" type="button">Clear</button></div>` : ''}
      <div class="fr-wrap"><table class="fv-table"><thead><tr>${S ? '<th style="width:28px"><input type="checkbox" id="pp-all" title="Select all shown"></th>' : ''}<th>Name</th><th>Employee ID</th><th>Region</th><th>City</th><th>Group</th><th>Fleet / CRM</th><th>Vehicle</th><th>Login</th><th>Status</th>${S ? '<th></th>' : ''}</tr></thead><tbody>
      ${rows.slice(0, 600).map(p => `<tr>${S ? `<td><input type="checkbox" data-sel="${h(p.id)}"${FR.sel && FR.sel.has(p.id) ? ' checked' : ''}${p.status === 'pending' ? ' disabled' : ''}></td>` : ''}<td>${h(p.full_name)}</td><td>${h(p.employee_id || '–')}</td><td>${h(nm(FR.d.regions, p.region_id))}</td><td>${h(nm(FR.d.cities, p.city_id) || '–')}</td><td>${h(nm(FR.d.groups, p.group_id) || '–')}</td><td>${cat[p.id] ? `<span class="fr-pill ${cat[p.id] === 'Fleet' ? '' : 'g'}">${h(cat[p.id])}</span>` : '<span class="fr-hint">–</span>'}</td><td>${h(nm(FR.d.vehicles, p.vehicle_type_id) || '–')}</td><td>${p.profile_id ? 'Yes' : '<span class="fr-hint">No</span>'}</td><td><span class="fr-pill ${ST[p.status][0]}">${ST[p.status][1]}</span></td>${S ? `<td style="text-align:right"><button class="fv-btn ghost" data-ed="${h(p.id)}" type="button">Edit</button></td>` : ''}</tr>`).join('') || `<tr><td colspan="${S ? 11 : 9}" class="fr-empty">${all.length ? 'Nobody matches these filters.' : S ? 'Nobody yet. Click "Add riders from roster" to start.' : 'Nobody in your regions yet.'}</td></tr>`}
      </tbody></table></div>${rows.length > 600 ? '<p class="fr-hint">Showing the first 600 — use the filters to narrow down.</p>' : ''}`;
    const redraw = () => pagePeople(main);
    if (S) {
      FR.sel = FR.sel || new Set();
      const ids = new Set(all.map(p => p.id)); [...FR.sel].forEach(i => { if (!ids.has(i)) FR.sel.delete(i); });
      const bar = main.querySelector('#pp-bulk'), upd = () => { bar.style.display = FR.sel.size ? 'flex' : 'none'; main.querySelector('#pp-n').textContent = FR.sel.size; };
      main.querySelectorAll('[data-sel]').forEach(c => c.onchange = () => { if (c.checked) FR.sel.add(c.dataset.sel); else FR.sel.delete(c.dataset.sel); upd(); });
      main.querySelector('#pp-all').onchange = (e) => { main.querySelectorAll('[data-sel]:not([disabled])').forEach(c => { c.checked = e.target.checked; if (c.checked) FR.sel.add(c.dataset.sel); else FR.sel.delete(c.dataset.sel); }); upd(); };
      main.querySelector('#pp-bclr').onclick = () => { FR.sel.clear(); redraw(); };
      main.querySelector('#pp-bcat').onclick = () => {
        closeModal && document.getElementById('active-modal') && closeModal();
        openModal(`<h2>Fleet / CRM</h2><p class="hint">Who manages these ${FR.sel.size} people. Shown in the month-end review only (not in Fuel Trends).</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn-primary" data-k="Fleet" type="button">Fleet</button><button class="btn-primary" data-k="CRM" type="button" style="background:#2e7d4f">CRM</button><button class="btn outline" data-k="" type="button">Clear</button></div>`);
        document.querySelectorAll('#active-modal [data-k]').forEach(b => b.onclick = async () => {
          const { data, error } = await sb.rpc('fr_info_category', { p_person_ids: [...FR.sel], p_category: b.dataset.k });
          if (error) { say(/fr_info_category|schema cache/i.test(error.message) ? 'Please run migration_93.sql in Supabase first.' : errText(error)); return; }
          closeModal(); say(`${data} set to ${b.dataset.k || 'no category'}`); FR.sel.clear(); redraw();
        });
      };
      main.querySelector('#pp-bedit').onclick = () => bulkEditModal([...FR.sel], () => { FR.sel.clear(); redraw(); });
      main.querySelector('#pp-bdel').onclick = () => bulkDeleteModal([...FR.sel], all, () => { FR.sel.clear(); redraw(); });
      upd();
    }
    main.querySelector('#f-r').onchange = (e) => { f.region = e.target.value; redraw(); };
    main.querySelector('#f-g').onchange = (e) => { f.group = e.target.value; redraw(); };
    main.querySelector('#f-s').onchange = (e) => { f.status = e.target.value; redraw(); };
    main.querySelector('#f-k').onchange = (e) => { f.cat = e.target.value; redraw(); };
    main.querySelector('#f-o').onchange = (e) => { f.src = e.target.value; redraw(); };
    let tq; main.querySelector('#f-q').oninput = (e) => { clearTimeout(tq); tq = setTimeout(() => { f.q = e.target.value; redraw(); }, 350); };
    main.querySelector('#pp-csv').onclick = () => {
      if (!rows.length) { say('Nothing to download'); return; }
      downloadCSV('fuel-people.csv', toCSV(rows.map(p => ({ Name: p.full_name, 'Employee ID': p.employee_id || '', Region: nm(FR.d.regions, p.region_id), City: nm(FR.d.cities, p.city_id), Group: nm(FR.d.groups, p.group_id), 'Fleet / CRM': cat[p.id] || '', Vehicle: nm(FR.d.vehicles, p.vehicle_type_id), Login: p.profile_id ? 'Yes' : 'No', Status: ST[p.status][1] }))));
    };
    const add = main.querySelector('#pp-add'); if (add) add.onclick = () => personModal(null, myRegions, redraw);
    main.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => personModal(all.find(p => p.id === b.dataset.ed), myRegions, redraw));
    if (S && pend.length) {
      const boxes = [...main.querySelectorAll('[data-pd]')], ok = main.querySelector('#pd-ok'), no = main.querySelector('#pd-no');
      const sel = () => boxes.filter(c => c.checked).map(c => c.dataset.pd);
      const upd = () => { const n = sel().length; ok.disabled = no.disabled = !n; ok.textContent = `Approve selected${n ? ' (' + n + ')' : ''}`; no.textContent = `Reject selected${n ? ' (' + n + ')' : ''}`; };
      boxes.forEach(c => c.onchange = upd);
      main.querySelector('#pd-all').onchange = (e) => { boxes.forEach(c => { c.checked = e.target.checked; }); upd(); };
      const many = async (approve) => {
        const ids = sel(); if (!ids.length) return;
        let note = null;
        if (!approve) { note = prompt(`Reason for rejecting ${ids.length} request(s) (the requesters will see it):`, ''); if (note === null) return; }
        else if (!confirm(`Approve ${ids.length} person(s)? They will appear in the fuel lists straight away.`)) return;
        let done = 0; for (const id of ids) { const { error } = await sb.rpc('fr_decide_person', { p_id: id, p_approve: approve, p_note: note }); if (!error) done++; }
        say(`${done} ${approve ? 'approved' : 'rejected'}${done < ids.length ? ', ' + (ids.length - done) + ' could not be changed' : ''}`);
        if (window.frPendingBadge) frPendingBadge(); redraw();
      };
      ok.onclick = () => many(true); no.onclick = () => many(false);
    }
    main.querySelectorAll('[data-ap]').forEach(b => b.onclick = async () => { if ((await rpc('fr_decide_person', { p_id: b.dataset.ap, p_approve: true, p_note: null }, 'Approved')).ok) { redraw(); if (window.frPendingBadge) frPendingBadge(); } });
    main.querySelectorAll('[data-rj]').forEach(b => b.onclick = async () => { const n = prompt('Reason for rejecting (the requester will see it):', ''); if (n === null) return; if ((await rpc('fr_decide_person', { p_id: b.dataset.rj, p_approve: false, p_note: n }, 'Rejected')).ok) { redraw(); if (window.frPendingBadge) frPendingBadge(); } });
    const sy = main.querySelector('#pp-sync');
    if (sy) sy.onclick = () => {
      openModal(`<h2>Reload riders from roster</h2><p class="hint">Every rider on the roster who is missing from the fuel list is added, with the roster's region and city. Riders already on the list follow roster region changes. Nobody is removed.</p>
        <label style="display:flex;gap:8px;align-items:flex-start;margin:8px 0"><input type="checkbox" id="m-back" checked> <span>Also bring back riders who are still on the roster but were made <b>Inactive</b> or <b>Rejected</b> here</span></label>
        <div class="fr-f" style="margin:10px 0"><label>Group for the new riders</label><select id="m-g">${opts(FR.d.groups.filter(g => g.active), (FR.d.groups.find(g => /home sampling/i.test(g.name)) || {}).id, 'Choose later')}</select></div>
        <div class="fr-f" style="margin:10px 0"><label>Vehicle type for the new riders</label><select id="m-v">${opts(FR.d.vehicles.filter(v => v.active), (FR.d.vehicles[0] || {}).id, 'Choose later')}</select></div>
        <button class="btn-primary" id="m-s" type="button">Add riders</button>`);
      document.getElementById('m-s').onclick = async () => {
        const r = await rpc('fr_sync_roster', { p_group: document.getElementById('m-g').value || null, p_vehicle: document.getElementById('m-v').value || null, p_reactivate: document.getElementById('m-back').checked });
        if (r.ok) { closeModal(); const d = r.data || {}; say(`${d.added || 0} added, ${d.back || 0} brought back, ${d.moved || 0} moved to their roster region`); redraw(); }
      };
    };
  }
  function personModal(p, regions, done) {
    const S = sup(), isNew = !p || !p.id;
    p = (p && p.id) ? p : Object.assign({ full_name: '', employee_id: '', region_id: regions.length === 1 ? regions[0].id : '', city_id: '', group_id: '', vehicle_type_id: (FR.d.vehicles[0] || {}).id, note: '', status: 'active' }, p || {});
    const cities = (rid) => FR.d.cities.filter(c => c.region_id === rid);
    openModal(`<h2>${isNew ? (S ? 'Add person' : 'Request new person') : 'Edit person'}</h2>
      ${!S ? '<p class="hint">The Super Admin approves new people before they appear.</p>' : ''}
      ${p.profile_id ? '<p class="hint">This person has a FieldHub login (from the roster).</p>' : ''}
      ${!isNew ? '<p class="hint">Changes to region, city, group or vehicle count <b>from today onward</b>; earlier days keep the old values.</p>' : ''}
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Name *</label><input id="m-n" value="${h(p.full_name)}"></div>
      <div class="fr-f" style="margin:8px 0"><label>Employee ID</label><input id="m-e" value="${h(p.employee_id || '')}"></div></div>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Region *</label><select id="m-r">${opts(regions, p.region_id, 'Choose…')}</select></div>
      <div class="fr-f" style="margin:8px 0"><label>City</label><select id="m-c">${opts(cities(p.region_id), p.city_id, '—')}</select></div></div>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Group *</label><select id="m-g">${opts(FR.d.groups.filter(g => g.active || g.id === p.group_id), p.group_id, 'Choose…')}</select></div>
      <div class="fr-f" style="margin:8px 0"><label>Vehicle type</label><select id="m-v">${opts(FR.d.vehicles.filter(v => v.active || v.id === p.vehicle_type_id), p.vehicle_type_id, '—')}</select></div></div>
      ${!isNew && S ? `<div class="fr-f" style="margin:8px 0"><label>Status</label><select id="m-s"><option value="active">Active</option><option value="inactive"${p.status === 'inactive' ? ' selected' : ''}>Inactive (stops claiming; history kept)</option></select></div>
        <div class="fr-f" style="margin:8px 0"><label>Reason for this change (kept in the log)</label><input id="m-why"></div>` : ''}
      ${S || isNew ? `<div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Bike no${isNew ? ' *' : ''}</label><input id="m-bk" placeholder="${p.profile_id ? 'from the rider\'s profile' : 'e.g. LEA-1234'}"></div>
      <div class="fr-f" style="margin:8px 0"><label>HOD / RM name</label><input id="m-hd" placeholder="empty = from Staff access"></div></div>
      <div class="fr-f" style="margin:8px 0"><label>Category (Home Sampling) — only shown in the month-end review</label><select id="m-ct"><option value="">—</option><option>Fleet</option><option>CRM</option></select></div>` : ''}
      <div class="fr-f" style="margin:8px 0"><label>Note</label><input id="m-o" value="${h(p.note || '')}" placeholder="${S ? '' : 'e.g. new courier, joined 1 Dec'}"></div>
      <button class="btn-primary" id="m-save" type="button">${isNew && !S ? 'Send request' : 'Save'}</button>`);
    // v199: month-end review details (migration_93) — filled from what was saved before
    if (p.id && document.getElementById('m-bk')) sb.from('fr_person_info').select('*').eq('person_id', p.id).maybeSingle().then(({ data }) => { if (!data) return; const f = (id, v) => { const el = document.getElementById(id); if (el && v) el.value = v; }; f('m-bk', data.bike_no); f('m-hd', data.hod_name); f('m-ct', data.category); }).catch(() => {});
    const r = document.getElementById('m-r'), c = document.getElementById('m-c');
    r.onchange = () => { c.innerHTML = opts(cities(r.value), '', '—'); };
    document.getElementById('m-save').onclick = async () => {
      const g = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };
      const q = { id: p.id || '', full_name: g('m-n'), employee_id: g('m-e'), region_id: g('m-r'), city_id: g('m-c'), group_id: g('m-g'), vehicle_type_id: g('m-v'), note: g('m-o') };
      if (!isNew && S) { q.status = g('m-s'); q.reason = g('m-why'); }
      if (!q.full_name.trim()) { say('Please type the name'); return; }
      if (!q.region_id) { say('Please choose the region'); return; }
      if (!q.group_id) { say('Please choose the group'); return; }
      const info = document.getElementById('m-bk') ? { bike_no: g('m-bk'), hod_name: g('m-hd'), category: g('m-ct') } : null;
      // v200: bike number is required for a new person, like ABC-1234 (the Super Admin may save another format as an exception)
      if (info && isNew) {
        const bf = typeof fhBikeFmt === 'function' ? fhBikeFmt(info.bike_no) : info.bike_no.trim();
        if (!info.bike_no.trim()) { say('Bike number is required'); return; }
        if (!bf) { if (!S) { say('Bike number must be like ABC-1234 (1 to 3 letters, a dash, 1 to 4 digits)'); return; } if (!confirm(`"${info.bike_no.trim().toUpperCase()}" is not like ABC-1234. Save it anyway as an exception?`)) return; }
        else info.bike_no = bf;
      } else if (info && info.bike_no.trim() && typeof fhBikeFmt === 'function' && fhBikeFmt(info.bike_no)) info.bike_no = fhBikeFmt(info.bike_no);
      const res = await rpc('fr_save_person', { p: q }, isNew && !S ? 'Request sent to the Super Admin' : 'Saved');
      if (res.ok) {
        const pid = p.id || res.data;
        if (info && pid && (info.bike_no.trim() || info.hod_name.trim() || info.category || p.id)) {
          try { const { data: old } = p.id ? await sb.from('fr_person_info').select('*').eq('person_id', pid).maybeSingle() : { data: null };
            const keep = old || {}; const changed = !old ? (info.bike_no.trim() || info.hod_name.trim() || info.category) : ((keep.bike_no || '') !== info.bike_no.trim().toUpperCase() || (keep.hod_name || '') !== info.hod_name.trim() || (keep.category || '') !== info.category);
            if (changed) { const r2 = await sb.rpc('fr_info_save', { p_person: pid, p: Object.assign({ region_label: keep.region_label || '', city_label: keep.city_label || '' }, info), p_reason: q.reason || null }); if (r2.error && !/fr_info_save|schema cache/i.test(r2.error.message)) say('Details not saved: ' + errText(r2.error)); }
          } catch (_e) {}
        }
        closeModal(); done();
      }
    };
  }

  // ---------------------------------------------------------------- Fuel People: edit / delete many at once
  function bulkEditModal(ids, done) {
    const keep = '— keep as it is —';
    openModal(`<h2>Edit ${ids.length} selected</h2><p class="hint">Only the boxes you change are applied to everyone selected. Every change is logged.</p>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Region</label><select id="b-r">${opts(FR.d.regions, '', keep)}</select></div>
      <div class="fr-f" style="margin:8px 0"><label>City</label><select id="b-c" disabled><option value="">${keep}</option></select></div></div>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Group</label><select id="b-g">${opts(FR.d.groups.filter(g => g.active), '', keep)}</select></div>
      <div class="fr-f" style="margin:8px 0"><label>Vehicle type</label><select id="b-v">${opts(FR.d.vehicles.filter(v => v.active), '', keep)}</select></div></div>
      <div class="fr-f" style="margin:8px 0"><label>Status</label><select id="b-s"><option value="">${keep}</option><option value="active">Active</option><option value="inactive">Inactive (stops claiming; history kept)</option></select></div>
      <div class="fr-f" style="margin:8px 0"><label>Reason (kept in the log)</label><input id="b-why"></div>
      <button class="btn-primary" id="b-go" type="button">Apply to ${ids.length}</button>`);
    const r = document.getElementById('b-r'), c = document.getElementById('b-c');
    r.onchange = () => { c.disabled = !r.value; c.innerHTML = r.value ? opts(FR.d.cities.filter(x => x.region_id === r.value), '', '— no city —') : `<option value="">${keep}</option>`; };
    document.getElementById('b-go').onclick = async () => {
      const p = {}; if (r.value) { p.region_id = r.value; p.city_id = c.value; }
      ['g:group_id', 'v:vehicle_type_id', 's:status'].forEach(k => { const [id, f] = k.split(':'); const v = document.getElementById('b-' + id).value; if (v) p[f] = v; });
      if (!Object.keys(p).length) { say('Change at least one box'); return; }
      p.reason = document.getElementById('b-why').value;
      const res = await rpc('fr_people_bulk_update', { p_ids: ids, p });
      if (res.ok) { closeModal(); say(res.data + ' person(s) updated'); done(); }
    };
  }
  function bulkDeleteModal(ids, all, done) {
    const names = all.filter(p => ids.includes(p.id)).map(p => p.full_name + (p.employee_id ? ' (' + p.employee_id + ')' : ''));
    openModal(`<h2 style="color:#c0392b">Delete ${ids.length} permanently?</h2>
      <p>This removes them from the fuel list <b>together with all their readings and monthly entries</b>. It cannot be undone (a copy is kept in the Change log). If they only stopped working, use <b>Edit selected → Status: Inactive</b> instead.</p>
      <div class="fr-hint" style="max-height:120px;overflow:auto;margin:8px 0">${names.map(h).join('<br>')}</div>
      <div class="fr-f" style="margin:8px 0"><label>Reason *</label><input id="d-why"></div>
      <div class="fr-f" style="margin:8px 0"><label>Type DELETE to confirm</label><input id="d-ok" autocomplete="off"></div>
      <button class="btn-primary" id="d-go" type="button" style="background:#c0392b">Delete permanently</button>`);
    document.getElementById('d-go').onclick = async () => {
      if (document.getElementById('d-ok').value.trim().toUpperCase() !== 'DELETE') { say('Type DELETE to confirm'); return; }
      const why = document.getElementById('d-why').value.trim(); if (!why) { say('Please type a reason'); return; }
      const res = await rpc('fr_people_delete', { p_ids: ids, p_reason: why });
      if (res.ok) { closeModal(); const d = res.data || {}; say(`${d.people || 0} person(s) deleted (${d.readings || 0} readings, ${d.monthly || 0} monthly entries)`); done(); }
    };
  }

  // =====================================================================================
  // v98 helpers
  // =====================================================================================
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  function pkToday() { try { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Karachi' }); } catch (_e) { return ymd(new Date()); } }
  function addDays(s, n) { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
  function cycleStart(dayStr) {
    const S = (FR.d && FR.d.settings && FR.d.settings.cycle_start_day) || 16, d = new Date(dayStr + 'T00:00:00');
    if (d.getDate() >= S) return ymd(new Date(d.getFullYear(), d.getMonth(), S));
    return ymd(new Date(d.getFullYear(), d.getMonth() - 1, S));
  }
  function cycleEnd(start) { const d = new Date(start + 'T00:00:00'); return ymd(new Date(d.getFullYear(), d.getMonth() + 1, d.getDate() - 1)); }
  function cycleDays(start) { const out = []; let x = start; const e = cycleEnd(start); while (x <= e) { out.push(x); x = addDays(x, 1); } return out; }
  const fmtDay = (s) => { const d = new Date(s + 'T00:00:00'); return d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }); };
  const cycLabel = (st) => { const e = cycleEnd(st); const f = (x) => new Date(x + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); return f(st) + ' – ' + f(e) + ' ' + e.slice(0, 4); };
  const num = (v) => (v == null || v === '' ? '' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 }));
  const driveLink = (id) => id === 'failed' ? '#' : 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
  const photoA = (id, label) => !id ? '' : id === 'failed' ? `<span class="fr-pill o" title="The picture could not be saved in Google Drive">${h(label)}: not saved</span>` : `<a href="${driveLink(id)}" target="_blank" rel="noopener">${h(label)}</a>`;
  const errText = (e) => em(e).replace(/^.*?:\s*(?=[A-Z])/, '');
  // v199: helpers for fuel-review.js
  function frx() { return { FR, h, say, em, sup, pkToday, addDays, cycleStart, cycleEnd, cycLabel, num, errText, readSheet: (f) => readSheet(f), pick: (r, n) => pick(r, n), nm, opts, load,
    openSettingsTab: (t) => { FR.tab = t; if (typeof navigateTo === 'function' && state.view !== 'fr_settings') navigateTo('fr_settings'); else pageSettings(document.getElementById('main-content')); } }; }

  async function readSheet(file) {
    if (typeof ensureXLSX === 'function') await ensureXLSX();
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(ws, { defval: '', raw: false }).map(r => { const o = {}; Object.keys(r).forEach(k => { o[String(k).trim().toLowerCase()] = String(r[k]).trim(); }); return o; });
  }
  function pick(row, names) { for (const n of names) { if (row[n] != null && row[n] !== '') return row[n]; } return ''; }

  // shrink a camera picture to a small JPEG (about 15–25 KB)
  // A meter picture: must be taken just now with the camera (not an old gallery photo), must not be blank or
  // completely dark, and gets a stamp (name / ID, date and time) burnt in, so it can't be reused for another day.
  // It cannot prove that the picture shows a meter — the reviewer sees every picture next to the reading.
  function shrinkPhoto(file, stamp) {
    return new Promise((res, rej) => {
      if (!/^image\//.test(file.type || 'image/')) { rej(new Error('That file is not a picture')); return; }
      if (file.lastModified && Date.now() - file.lastModified > 15 * 60000) { rej(new Error('Please take a NEW photo of the meter with the camera now. Old photos from the gallery are not accepted.')); return; }
      const url = URL.createObjectURL(file), img = new Image();
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That file is not a picture')); };
      img.onload = () => {
        URL.revokeObjectURL(url);
        // blank / dark check on a small copy
        try {
          const t = document.createElement('canvas'); t.width = 64; t.height = 64; const tc = t.getContext('2d'); tc.drawImage(img, 0, 0, 64, 64);
          const d = tc.getImageData(0, 0, 64, 64).data; let sum = 0, sq = 0; const n = d.length / 4;
          for (let i = 0; i < d.length; i += 4) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; sum += y; sq += y * y; }
          const mean = sum / n, sd = Math.sqrt(Math.max(0, sq / n - mean * mean));
          if (mean < 22) { rej(new Error('The picture is too dark. Please take it again in better light.')); return; }
          if (sd < 10) { rej(new Error('The picture looks blank. Please take a clear photo of the meter.')); return; }
        } catch (_e) {}
        let w = img.width, hh = img.height; const M = 720; if (w > M || hh > M) { const k = M / Math.max(w, hh); w = Math.round(w * k); hh = Math.round(hh * k); }
        const c = document.createElement('canvas'); c.width = w; c.height = hh; const cx = c.getContext('2d'); cx.drawImage(img, 0, 0, w, hh);
        if (stamp) {
          const fs = Math.max(12, Math.round(w / 34)); cx.font = `600 ${fs}px system-ui, sans-serif`;
          cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fillRect(0, hh - fs * 1.9, w, fs * 1.9);
          cx.fillStyle = '#fff'; cx.textBaseline = 'middle'; cx.fillText(stamp, Math.round(fs * 0.6), hh - fs * 0.95, w - fs);
        }
        let q = 0.6, out = c.toDataURL('image/jpeg', q);
        while (out.length > 34000 && q > 0.2) { q -= 0.08; out = c.toDataURL('image/jpeg', q); }
        if (out.length > 34000) { const c2 = document.createElement('canvas'); c2.width = Math.round(w * 0.7); c2.height = Math.round(hh * 0.7); c2.getContext('2d').drawImage(c, 0, 0, c2.width, c2.height); out = c2.toDataURL('image/jpeg', 0.5); }
        res(out);
      };
      img.src = url;
    });
  }

  // =====================================================================================
  // Settings: KM per visit by city (Home Sampling and Home Care separately)
  // =====================================================================================
  async function tVisit(body) {
    const vg = FR.d.groups.filter(g => g.visit_based && g.active);
    if (!vg.length) { body.innerHTML = '<div class="fr-card fr-empty">No visit-based groups yet. On the Groups tab, mark Home Sampling and Home Care as visit-based.</div>'; return; }
    body.innerHTML = '<p class="fr-hint">Loading…</p>';
    const { data, error } = await sb.from('fr_visit_limits').select('*');
    if (error) { body.innerHTML = `<div class="fr-card fr-empty">${notReady(error) ? 'Please run <b>migration_70.sql</b> first.' : h(em(error))}</div>`; return; }
    const lim = {}; (data || []).forEach(l => { lim[l.city_id + '|' + l.group_id] = l.max_km_per_visit; });
    const regSel = FR.vreg || '';
    const cities = FR.d.cities.filter(c => !regSel || c.region_id === regSel).sort((a, b) => (nm(FR.d.regions, a.region_id) + a.name).localeCompare(nm(FR.d.regions, b.region_id) + b.name));
    body.innerHTML = `<div class="fr-tb"><select id="v-reg"><option value="">All regions</option>${opts(FR.d.regions, regSel)}</select>
        <span class="fv-note">Empty box = the group's default (${vg.map(g => h(g.name) + ': ' + (g.max_km_per_visit == null ? 'not set' : h(g.max_km_per_visit))).join(', ')}).</span><span style="flex:1"></span>
        <button class="fv-btn ghost" id="v-tpl" type="button">Template</button><button class="fv-btn ghost" id="v-up" type="button">⬆ Upload Excel / CSV</button><button class="fv-btn" id="v-save" type="button">Save changes</button></div>
      <div class="fr-wrap"><table class="fv-table"><thead><tr><th>City</th><th>Region</th>${vg.map(g => `<th class="fr-n">${h(g.name)}<br><span style="font-weight:400;font-size:11px">KM per visit</span></th>`).join('')}</tr></thead><tbody>
      ${cities.map(c => `<tr><td>${h(c.name)}</td><td>${h(nm(FR.d.regions, c.region_id))}</td>${vg.map(g => `<td class="fr-n"><input type="number" step="0.1" min="0" data-c="${h(c.id)}" data-g="${h(g.id)}" data-o="${h(lim[c.id + '|' + g.id] == null ? '' : lim[c.id + '|' + g.id])}" value="${h(lim[c.id + '|' + g.id] == null ? '' : lim[c.id + '|' + g.id])}" placeholder="${h(g.max_km_per_visit == null ? '' : g.max_km_per_visit)}" style="width:90px;padding:6px;border:1px solid #d6daec;border-radius:8px;text-align:right"></td>`).join('')}</tr>`).join('') || `<tr><td colspan="${2 + vg.length}" class="fr-empty">No cities yet. Add them on the Regions tab (bulk upload).</td></tr>`}
      </tbody></table></div>`;
    body.querySelector('#v-reg').onchange = (e) => { FR.vreg = e.target.value; tVisit(body); };
    body.querySelector('#v-save').onclick = async () => {
      const rows = [...body.querySelectorAll('input[data-c]')].filter(i => i.value.trim() !== i.dataset.o).map(i => ({ city_id: i.dataset.c, group_id: i.dataset.g, km: i.value.trim() }));
      if (!rows.length) { say('Nothing changed'); return; }
      if ((await rpc('fr_save_visit_limits', { p_rows: rows }, rows.length + ' value(s) saved')).ok) tVisit(body);
    };
    body.querySelector('#v-tpl').onclick = () => downloadCSV('km-per-visit-template.csv', toCSV(FR.d.cities.map(c => { const o = { City: c.name, Region: nm(FR.d.regions, c.region_id) }; vg.forEach(g => { o[g.name] = lim[c.id + '|' + g.id] == null ? '' : lim[c.id + '|' + g.id]; }); return o; })));
    body.querySelector('#v-up').onclick = () => {
      openModal(`<h2>Upload KM per visit</h2><p class="hint">Excel (.xlsx) or CSV with columns <b>City</b>, <b>Region</b> (helps when two cities share a name) and one column per group: ${vg.map(g => '<b>' + h(g.name) + '</b>').join(', ')}. Use "Template" to get the file with all your cities. The file itself is not stored.</p>
        <div class="form-row"><input type="file" id="m-f" accept=".xlsx,.xls,.csv"></div><div id="m-prev"></div><button class="btn-primary" id="m-s" type="button" disabled>Save</button>`);
      let ready = [];
      document.getElementById('m-f').onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try {
          const rows = await readSheet(f); const warn = []; ready = [];
          rows.forEach((r, i) => {
            const cn = pick(r, ['city', 'city name']).toLowerCase(), rn = pick(r, ['region', 'region name']).toLowerCase();
            const cands = FR.d.cities.filter(c => c.name.trim().toLowerCase() === cn && (!rn || nm(FR.d.regions, c.region_id).trim().toLowerCase() === rn));
            if (!cn) return; if (!cands.length) { warn.push(`Row ${i + 2}: city "${pick(r, ['city', 'city name'])}" not found`); return; }
            if (cands.length > 1) { warn.push(`Row ${i + 2}: "${pick(r, ['city'])}" is in more than one region — add the Region column`); return; }
            vg.forEach(g => { const v = r[g.name.trim().toLowerCase()]; if (v != null && v !== '') { if (isNaN(+v)) warn.push(`Row ${i + 2}: ${g.name} "${v}" is not a number`); else ready.push({ city_id: cands[0].id, group_id: g.id, km: String(+v) }); } });
          });
          document.getElementById('m-prev').innerHTML = `<p><b>${ready.length}</b> value(s) ready${warn.length ? `, <b>${warn.length}</b> skipped` : ''}.</p>${warn.length ? `<div class="fr-hint" style="max-height:140px;overflow:auto">${warn.map(h).join('<br>')}</div>` : ''}`;
          document.getElementById('m-s').disabled = !ready.length;
        } catch (err) { say('Could not read the file: ' + em(err)); }
      };
      document.getElementById('m-s').onclick = async () => { if ((await rpc('fr_save_visit_limits', { p_rows: ready }, 'Saved')).ok) { closeModal(); tVisit(body); } };
    };
  }

  // =====================================================================================
  // Settings: bulk regions & cities
  // =====================================================================================
  function bulkRegionsModal() {
    openModal(`<h2>Bulk upload regions & cities</h2>
      <p class="hint">Excel (.xlsx) or CSV with two columns: <b>Region</b> and <b>City</b> (one row per city). New regions and cities are added; existing ones (same name, any capitals) are left as they are. Nothing is renamed or removed. The file itself is not stored.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button class="btn outline" id="m-t" type="button">Download template</button></div>
      <div class="form-row"><input type="file" id="m-f" accept=".xlsx,.xls,.csv"></div><div id="m-prev"></div>
      <button class="btn-primary" id="m-s" type="button" disabled>Add them</button>`);
    let rows = [];
    document.getElementById('m-t').onclick = () => downloadCSV('regions-cities-template.csv', toCSV([{ Region: 'Lahore North', City: 'Lahore' }, { Region: 'Karachi', City: 'Clifton' }]));
    document.getElementById('m-f').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        rows = (await readSheet(f)).map(r => ({ region: pick(r, ['region', 'region name']), city: pick(r, ['city', 'city name', 'sub-region', 'sub region']) })).filter(r => r.region);
        const exR = new Set(FR.d.regions.map(r => r.name.trim().toLowerCase()));
        const newR = new Set(rows.filter(r => !exR.has(r.region.toLowerCase())).map(r => r.region.toLowerCase()));
        const newC = rows.filter(r => r.city && !FR.d.cities.some(c => c.name.trim().toLowerCase() === r.city.toLowerCase() && nm(FR.d.regions, c.region_id).trim().toLowerCase() === r.region.toLowerCase())).length;
        document.getElementById('m-prev').innerHTML = `<p><b>${rows.length}</b> row(s) read: about <b>${newR.size}</b> new region(s) and <b>${newC}</b> new city/cities. The rest already exist.</p>`;
        document.getElementById('m-s').disabled = !rows.length;
      } catch (err) { say('Could not read the file: ' + em(err)); }
    };
    document.getElementById('m-s').onclick = async () => {
      const r = await rpc('fr_bulk_regions', { p_rows: rows });
      if (!r.ok) return;
      const d = r.data || {}; closeModal();
      say(`${d.new_regions || 0} region(s) and ${d.new_cities || 0} city/cities added${(d.warnings || []).length ? ', ' + d.warnings.length + ' skipped' : ''}`);
      load(true).then(() => { FR.tab = 'regions'; pageSettings(document.getElementById('main-content')); });
    };
  }

  // =====================================================================================
  // Settings: create a Fuel-only login (Area Lead, Regional Lead, Admin Officer, Courier Manager…)
  // =====================================================================================
  function newLoginModal(done) {
    openModal(`<h2>Create Fuel login</h2>
      <p class="hint">For people who are not in FieldHub yet (e.g. Area Leads, Regional Leads, Admin Officers of other regions). They sign in with their mobile number and see <b>only</b> the Fuel Reimbursement pages you allow on the next screen. They set up Google Authenticator the first time.</p>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Full name *</label><input id="m-n"></div>
      <div class="fr-f" style="margin:8px 0"><label>Mobile number (login) *</label><input id="m-p" maxlength="11" placeholder="03XXXXXXXXX"></div></div>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Password (at least 6) *</label><input id="m-w" type="text" minlength="6"></div>
      <div class="fr-f" style="margin:8px 0"><label>Employee ID</label><input id="m-e"></div></div>
      <div class="fr-f" style="margin:8px 0"><label>Main region</label><select id="m-r">${opts(FR.d.regions, '', '—')}</select></div>
      <button class="btn-primary" id="m-s" type="button">Create login</button> <span id="m-st" class="hint"></span>`);
    document.getElementById('m-s').onclick = async () => {
      const g = (id) => document.getElementById(id).value.trim(), st = document.getElementById('m-st');
      const name = typeof toProperCase === 'function' ? toProperCase(g('m-n')) : g('m-n');
      const phone = typeof toE164 === 'function' ? toE164(g('m-p')) : g('m-p'), pw = document.getElementById('m-w').value;
      if (!name) { say('Please type the name'); return; }
      if (!phone) { say('Please type a valid mobile number'); return; }
      if (pw.length < 6) { say('Password must be at least 6 characters'); return; }
      st.textContent = 'Creating…'; document.getElementById('m-s').disabled = true;
      try {
        const tmp = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'fh-tmp-fuel' } });
        const { data, error } = await tmp.auth.signUp({ phone, password: pw, options: { data: { full_name: name, requested_role: 'coordinator' } } });
        if (error || !data || !data.user) throw new Error(error ? error.message : 'unknown problem');
        const uid = data.user.id; let last = null;
        for (let i = 0; i < 6; i++) {
          const r = await sb.rpc('fr_make_fuel_login', { p_user: uid, p_name: name, p_emp: g('m-e') || ('FL' + phone.replace(/\D/g, '').slice(-8)), p_region: g('m-r') || null });
          if (!r.error) { last = null; break; } last = r.error; await new Promise(z => setTimeout(z, 1200));
        }
        if (last) throw last;
        closeModal(); say(`Login created for ${name}. Now tick their regions and what they may do.`); done(uid);
      } catch (err) { st.textContent = ''; document.getElementById('m-s').disabled = false; say('Could not create: ' + errText(err)); }
    };
  }

  // =====================================================================================
  // Saving one reading (shared by riders and staff): handles "type again" and "send for check"
  // =====================================================================================
  // v228: "NOT SAVED" box inside the same window (no phone pop-ups). The window cannot be closed while it is open.
  let frHold = 0;
  function frHoldModal(on) {
    frHold = Math.max(0, frHold + (on ? 1 : -1));
    if (!window.__frRcmWrapped && typeof window.requestCloseModal === 'function') {
      const orig = window.requestCloseModal; window.__frRcmWrapped = true;
      window.requestCloseModal = function () {
        const b0 = document.querySelector('#active-modal .fr-stop');   // v236: only blocks while the red box is really inside the open window (a box left on a page no longer blocks every ✕)
        if (!b0) frHold = 0;
        if (frHold && b0) { const b = b0; if (b) { b.classList.remove('fr-shake'); void b.offsetWidth; b.classList.add('fr-shake'); try { b.scrollIntoView({ block: 'nearest' }); } catch (_e) {} } return; }
        return orig.apply(this, arguments);
      };
    }
    const x = document.querySelector('#active-modal .modal-close'); if (x) x.style.visibility = frHold && document.querySelector('#active-modal .fr-stop') ? 'hidden' : '';
  }
  function frStopCss() {
    if (document.getElementById('fr-stop-css')) return;
    const st = document.createElement('style'); st.id = 'fr-stop-css';
    st.textContent = `.fr-stop{border:2px solid #d93025;background:#fdecea;color:#7a1712;border-radius:14px;padding:12px 14px;margin:12px 0;text-align:left}
.fr-stop-t{font-weight:800;font-size:15px;margin-bottom:6px;color:#b3261e}.fr-stop p{margin:0 0 8px;font-size:13.5px;line-height:1.45}
.fr-stop label{display:block;font-size:12.5px;font-weight:700;margin:4px 0}.fr-stop textarea,.fr-stop input{width:100%;box-sizing:border-box;border:1.5px solid #e98b84;border-radius:10px;padding:9px 10px;font:inherit;font-size:15px;background:#fff;color:#1b1b1b}
.fr-stop-e{color:#b3261e;font-weight:700;font-size:13px;min-height:2px;margin:6px 0 0}.fr-stop-b{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.fr-stop-b .fv-btn{flex:1 1 140px;justify-content:center}
.fr-stop-go{background:#b3261e!important;border-color:#b3261e!important;color:#fff!important}
@keyframes frShake{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}.fr-shake{animation:frShake .3s 2}
html.fh-dark .fr-stop{background:#3a1715;color:#ffd7d3;border-color:#ff6b5e}html.fh-dark .fr-stop-t,html.fh-dark .fr-stop-e{color:#ff8a80}html.fh-dark .fr-stop textarea,html.fh-dark .fr-stop input{background:#1f1414;color:#fff;border-color:#a8473f}`;
    document.head.appendChild(st);
  }
  // shows the box in "host" and waits: { action: 'change' } or { action: 'go', reason }
  function stopBox(host, cfg) {
    frStopCss();
    return new Promise((resolve) => {
      host.querySelectorAll('.fr-stop').forEach((b) => b.remove());
      const lab = cfg.kind === 'open' ? 'Opening' : 'Closing', val = cfg.value == null ? '' : num(cfg.value);
      const body = {
        check: `<p>Your ${lab} <b>${h(val)}</b> was <b>not saved</b>. If it is a typing mistake, press <b>Change reading</b> and type it again. If the reading is really correct (meter replaced, bike changed, long trip), write why and press <b>Send for check</b> — your Area Incharge will check it.</p><label>Why is this reading correct? *</label><textarea rows="2" class="fr-stop-in" placeholder="e.g. long trip to another city"></textarea>`,
        digits: `<p>Your ${lab} <b>${h(val)}</b> was <b>not saved</b> yet — it has more digits than your last reading. Type it once more to confirm, or press <b>Change reading</b>.</p><label>Type the ${lab} again *</label><input type="number" inputmode="decimal" class="fr-stop-in">`,
        locked: `<p>This ${lab} is already saved and cannot be changed here. Press <b>Ask for correction</b> to send it to the Super Admin.</p>`,
        error: `<p>Your ${lab} <b>${h(val)}</b> was <b>not saved</b>. Please press <b>Change reading</b> and type the right reading.</p>`
      }[cfg.mode];
      const okLbl = { check: 'Send for check', digits: 'Confirm reading', locked: '✎ Ask for correction' }[cfg.mode];
      const box = document.createElement('div'); box.className = 'fr-stop'; box.setAttribute('role', 'alert');
      box.innerHTML = `<div class="fr-stop-t">⚠ NOT SAVED — ${h(cfg.problem || 'please check the reading')}</div>${body}<div class="fr-stop-e"></div><div class="fr-stop-b"><button type="button" class="fv-btn ghost" data-sx="change">✎ Change reading</button>${okLbl ? `<button type="button" class="fv-btn fr-stop-go" data-sx="go">${okLbl}</button>` : ''}</div>`;
      if (cfg.after && cfg.after.parentNode) cfg.after.after(box); else host.appendChild(box);
      // nothing else in the window can be pressed until a choice is made
      const others = [...host.querySelectorAll('button, input, textarea, select')].filter((el) => !box.contains(el) && !el.disabled);
      others.forEach((el) => { el.disabled = true; });
      frHoldModal(true);
      const inp = box.querySelector('.fr-stop-in'), err = box.querySelector('.fr-stop-e');
      setTimeout(() => { try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_e) {} (inp || box.querySelector('[data-sx]')).focus(); }, 40);
      const end = (res) => { box.remove(); others.forEach((el) => { el.disabled = false; }); frHoldModal(false); resolve(res); };
      box.querySelector('[data-sx="change"]').onclick = () => end({ action: 'change' });
      const go = box.querySelector('[data-sx="go"]');
      if (go) go.onclick = () => {
        if (cfg.mode === 'check') { const v = inp.value.trim(); if (v.length < 3) { err.textContent = 'Please write the reason. Without a reason nothing is saved.'; inp.focus(); return; } end({ action: 'go', reason: v }); return; }
        if (cfg.mode === 'digits') { const v = inp.value.trim(); if (v === '' || String(+v) !== String(+cfg.value)) { err.textContent = 'The two readings do not match. Type it again, or press Change reading.'; inp.focus(); return; } }
        end({ action: 'go' });
      };
    });
  }
  window.frStopBox = stopBox;
  // v246: search + filters for the Correction requests / Waiting for a check / Stopped pop-ups.
  // Rows carry data-fx (row), data-fr (region), data-fd (day), data-fk (reading), data-fw (flags, space separated).
  // The choices are kept while the list re-draws. Hidden rows are taken out of the selection.
  const FRF = {};
  function frFilters(key, host, o) {
    o = o || {};
    const rows = [...host.querySelectorAll('tr[data-fx]')]; if (!rows.length) return;
    const st = FRF[key] = FRF[key] || { q: '', r: '', d: '', k: '', f: '' };
    const regs = [...new Set(rows.map((r) => r.dataset.fr).filter(Boolean))].map((id) => [id, nm(FR.d.regions, id) || id]).sort((a, b) => String(a[1]).localeCompare(String(b[1])));
    const days = [...new Set(rows.map((r) => r.dataset.fd).filter(Boolean))].sort().reverse();
    const kinds = (o.kinds || []).filter(([v]) => rows.some((r) => r.dataset.fk === v));
    const opt = (list, cur, all) => `<option value="">${all}</option>` + list.map(([v, t]) => `<option value="${h(v)}"${String(cur) === String(v) ? ' selected' : ''}>${h(t)}</option>`).join('');
    host.querySelectorAll('.frf-bar').forEach((x) => x.remove());
    const bar = document.createElement('div'); bar.className = 'frf-bar';
    bar.innerHTML = `<input type="search" class="frf-q" placeholder="🔍 Search name, Employee ID, reason…" value="${h(st.q)}">
      ${regs.length > 1 ? `<select class="frf-r" title="Region">${opt(regs, st.r, 'All regions')}</select>` : ''}
      ${days.length > 1 ? `<select class="frf-d" title="Day">${opt(days.map((d) => [d, fmtDay(d)]), st.d, 'All days')}</select>` : ''}
      ${kinds.length > 1 ? `<select class="frf-k" title="Reading">${opt(kinds, st.k, 'All readings')}</select>` : ''}
      ${(o.flags || []).length ? `<select class="frf-f" title="Show">${opt(o.flags, st.f, 'Show all')}</select>` : ''}
      <span class="frf-n"></span><button type="button" class="fv-btn ghost frf-x" hidden>✕ Clear</button>`;
    const wrap = host.querySelector('.fr-wrap'); if (wrap) wrap.before(bar); else host.appendChild(bar);
    const apply = () => {
      const q = st.q.trim().toLowerCase(); let shown = 0; const drop = [];
      rows.forEach((r) => {
        const fw = ' ' + (r.dataset.fw || '') + ' ';
        const ok = (!q || r.textContent.toLowerCase().includes(q)) && (!st.r || r.dataset.fr === st.r) && (!st.d || r.dataset.fd === st.d) && (!st.k || r.dataset.fk === st.k)
          && (!st.f || (st.f.startsWith('!') ? !fw.includes(' ' + st.f.slice(1) + ' ') : fw.includes(' ' + st.f + ' ')));
        r.hidden = !ok; if (ok) shown++;
        if (!ok) { const cb = r.querySelector('input[type=checkbox]'); if (cb && cb.checked) drop.push(cb); }
      });
      bar.querySelector('.frf-n').textContent = shown === rows.length ? `${rows.length} shown` : `${shown} of ${rows.length} shown`;
      bar.querySelector('.frf-x').hidden = !(st.q || st.r || st.d || st.k || st.f);
      if (drop.length && o.unselect) o.unselect(drop);
    };
    bar.querySelector('.frf-q').oninput = (e) => { st.q = e.target.value; st.focus = true; apply(); };
    bar.querySelector('.frf-q').onblur = () => { st.focus = false; };
    [['r', '.frf-r'], ['d', '.frf-d'], ['k', '.frf-k'], ['f', '.frf-f']].forEach(([k, sel]) => { const el = bar.querySelector(sel); if (el) el.onchange = () => { st[k] = el.value; apply(); }; });
    bar.querySelector('.frf-x').onclick = () => { st.q = st.r = st.d = st.k = st.f = ''; frFilters(key, host, o); };
    if (!document.getElementById('frf-css')) { const cs = document.createElement('style'); cs.id = 'frf-css'; cs.textContent = `.frf-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 8px}.frf-bar input,.frf-bar select{border:1px solid #d6dbec;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;background:#fff;color:#1b1f3b}.frf-bar .frf-q{flex:1 1 220px;min-width:160px}.frf-n{font-size:12px;color:#5b6290;white-space:nowrap}
html.fh-dark .frf-bar input,html.fh-dark .frf-bar select{background:#1b2350;color:#e8ebff;border-color:#2c3672}html.fh-dark .frf-n{color:#aab3e6}`; document.head.appendChild(cs); }
    apply();
    if (st.focus) { const qi = bar.querySelector('.frf-q'); qi.focus(); try { qi.setSelectionRange(qi.value.length, qi.value.length); } catch (_e) {} }
    return { apply, visible: () => rows.filter((r) => !r.hidden) };
  }
  window.frFilters = frFilters;
  // v245: after "Change reading" a red line stays until a reading is saved, so the rider knows nothing was saved
  function frLeftNote(host, after, kind, value) {
    if (!host) return;
    host.querySelectorAll('.fr-left').forEach((b) => b.remove());
    const d = document.createElement('div'); d.className = 'fr-left'; d.setAttribute('role', 'status');
    d.innerHTML = `⛔ <b>NOT SAVED</b> — your ${kind === 'open' ? 'Opening' : 'Closing'} ${h(num(value))} was not saved. Type the right reading and press Save. <span lang="ur">(Reading save nahi hui — sahi reading likh kar Save dabayein.)</span>`;
    d.style.cssText = 'margin:8px 0;padding:9px 12px;border-radius:10px;border:2px solid #d93025;background:#fdecea;color:#8c1d18;font-weight:600;font-size:13px;line-height:1.4';
    if (after && after.parentNode) after.after(d); else host.appendChild(d);
  }
  // v240: lower Opening on the 16th → "Typing mistake" or "My meter was changed" (reason + photo of the new meter)
  function meterBox(host, cfg) {
    frStopCss();
    return new Promise((resolve) => {
      host.querySelectorAll('.fr-stop').forEach((b) => b.remove());
      const box = document.createElement('div'); box.className = 'fr-stop'; box.setAttribute('role', 'alert');
      box.innerHTML = `<div class="fr-stop-t">⚠ NOT SAVED — ${h(cfg.problem)}</div>
        <p>Is it a <b>typing mistake</b>, or was the bike's <b>meter changed</b>? A meter change is allowed only on the first day of the month and goes to the Super Admin for approval.</p>
        <div class="fr-stop-m" hidden><label>Why was the meter changed? *</label><textarea rows="2" class="fr-stop-in" placeholder="e.g. old meter broken, new meter fitted on 15 Dec"></textarea>
          ${cfg.needPhoto ? '<label style="margin-top:8px">📷 Photo of the NEW meter *</label><input type="file" accept="image/*" capture="environment" class="fr-stop-f">' : cfg.staff ? '' : '<div class="fr-hint" style="margin:6px 0 0">✓ Your photo will be sent with it.</div>'}</div>
        <div class="fr-stop-e"></div>
        <div class="fr-stop-b"><button type="button" class="fv-btn ghost" data-sx="change">✎ Typing mistake — change it</button><button type="button" class="fv-btn fr-stop-go" data-sx="meter">🔧 My meter was changed</button></div>`;
      if (cfg.after && cfg.after.parentNode) cfg.after.after(box); else host.appendChild(box);
      const others = [...host.querySelectorAll('button, input, textarea, select')].filter((el) => !box.contains(el) && !el.disabled);
      others.forEach((el) => { el.disabled = true; });
      frHoldModal(true);
      const end = (res) => { box.remove(); others.forEach((el) => { el.disabled = false; }); frHoldModal(false); resolve(res); };
      const err = box.querySelector('.fr-stop-e'), more = box.querySelector('.fr-stop-m'), go = box.querySelector('[data-sx="meter"]');
      box.querySelector('[data-sx="change"]').onclick = () => end({ action: 'change' });
      go.onclick = () => {
        if (more.hidden) { more.hidden = false; go.textContent = '🔧 Send meter change for approval'; box.querySelector('.fr-stop-in').focus(); return; }
        const reason = box.querySelector('.fr-stop-in').value.trim(); const f = box.querySelector('.fr-stop-f');
        if (reason.length < 3) { err.textContent = 'Please write why the meter was changed.'; return; }
        if (f && !f.files[0]) { err.textContent = 'Please add a photo of the new meter.'; return; }
        end({ action: 'meter', reason, file: f ? f.files[0] : null });
      };
      setTimeout(() => { try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_e) {} }, 40);
    });
  }

  // Saving one reading (shared by riders and staff). opts2: host (where the NOT SAVED box goes), input (the box to empty), after (box placed after this)
  async function saveReading(person, day, kind, value, photo, opts2) {
    opts2 = opts2 || {};
    const { data, error } = await sb.rpc('fr_save_reading', { p_person: person, p_day: day, p_kind: kind, p_value: value, p_photo: photo || null, p_confirm: !!opts2.confirm, p_reason: opts2.reason || null });
    if (!error) { try { document.querySelectorAll('.fr-left').forEach((b) => b.remove()); } catch (_e) {} return data; }
    const m = em(error), host = opts2.host && document.body.contains(opts2.host) ? opts2.host : null;
    const empty = () => { const i = opts2.input; if (i) { i.value = ''; i.readOnly = false; i.disabled = false; setTimeout(() => i.focus(), 30); } };
    const box = (mode, problem) => stopBox(host, { mode, problem, kind, value, after: opts2.after });
    if (m.includes('DIGITS|')) {
      const why = m.split('DIGITS|')[1];
      if (host) { const a = await box('digits', why.split('\n')[0]); if (a.action !== 'go') { empty(); return null; } }
      else {
        const again = prompt(why + '\n\nType the reading again:', '');
        if (again === null) return null;
        if (String(+again) !== String(+value)) { say('The two readings do not match. Nothing was saved.'); return null; }
      }
      return saveReading(person, day, kind, value, photo, Object.assign({}, opts2, { confirm: true }));
    }
    if (m.includes('CHECK|')) {
      const why = m.split('CHECK|')[1];
      if (host) {
        // v245: written to "Stopped — not saved" as soon as it is stopped (also if the rider just closes the app)
        try { sb.rpc('fr_unsaved_note', { p_person: person, p_day: day, p_kind: kind, p_value: value, p_problem: why }).then(() => {}, () => {}); } catch (_e) {}
        const a = await box('check', why.split('\n')[0]);
        if (a.action !== 'go') { empty(); frLeftNote(host, opts2.after, kind, value); return null; }
        return saveReading(person, day, kind, value, photo, Object.assign({}, opts2, { reason: a.reason, confirm: true }));
      }
      const go = confirm(why + '\n\nPress Cancel to change the reading.\nPress OK if your reading is really correct (e.g. meter replaced, long trip) — it will be sent to your Area Incharge for a check.');
      if (!go) return null;
      const reason = prompt('Why is this reading correct? (e.g. meter replaced, bike changed, long trip)', '');
      if (!reason || !reason.trim()) { say('A reason is needed. Nothing was saved.'); return null; }
      return saveReading(person, day, kind, value, photo, Object.assign({}, opts2, { reason: reason.trim(), confirm: true }));
    }
    if (m.includes('LOWER|')) {   // v240: lower Opening on the first day of the month — typing mistake, or a new meter?
      const why = m.split('LOWER|')[1];
      if (!host) { say(why); return null; }
      const a = await meterBox(host, { problem: why.split('. If')[0], value, needPhoto: !photo && !!opts2.upload, after: opts2.after, staff: !opts2.upload });
      if (a.action !== 'meter') { empty(); return null; }
      let pid = photo;
      if (!pid && a.file && opts2.upload) { try { pid = await opts2.upload(a.file); } catch (e) { say('The photo could not be saved (' + em(e) + '). Please try again.'); return null; } if (!pid) { say('The photo could not be saved. Please try again.'); return null; } }
      return saveReading(person, day, kind, value, pid, Object.assign({}, opts2, { reason: 'METER|' + a.reason, confirm: true }));
    }
    if (m.includes('LOCKED|')) {   // v227: a saved reading cannot be changed — offer a correction request
      if (host) { const a = await box('locked', 'this reading is already saved'); if (a.action === 'go') { if (host.closest('#active-modal')) closeModal(); corrModal(person, day, kind, null, value, opts2.done); } else empty(); return null; }
      if (confirm(m.split('LOCKED|')[1] + '\n\nSend a correction request now?')) corrModal(person, day, kind, null, value, opts2.done);
      return null;
    }
    const txt = errText(error).replace(/^.*\|/, '');
    if (host) { await box('error', txt); empty(); return null; }
    say(txt + ' Nothing was saved.'); return null;
  }

  // v241: styles for rule problems + "approve anyway" second confirmation
  function frCrCss() {
    if (document.getElementById('fr-cr-css')) return;
    const st = document.createElement('style'); st.id = 'fr-cr-css';
    st.textContent = `.fr-cr-err{margin:6px 0 10px;padding:10px 12px;border:2px solid #d93025;background:#fdecea;color:#8c1d18;border-radius:10px;font-weight:600;font-size:13px;line-height:1.45}
.fr-tag-bad{margin-top:4px;padding:4px 8px;border-radius:8px;background:#fdecea;border:1px solid #f3b3ad;color:#8c1d18;font-size:11.5px;font-weight:600;line-height:1.35;max-width:340px;white-space:normal}
.fr-cf-ov{position:fixed;inset:0;z-index:100000;background:rgba(15,20,50,.45);display:flex;align-items:center;justify-content:center;padding:16px}
.fr-cf{background:#fff;color:#1b1f3b;border-radius:16px;max-width:560px;width:100%;max-height:85vh;overflow:auto;padding:18px 20px;box-shadow:0 20px 60px rgba(0,0,0,.3);border-top:6px solid #d93025}
.fr-cf h3{margin:0 0 6px;color:#b3261e;font-size:17px}.fr-cf ul{margin:8px 0 12px;padding-left:18px}.fr-cf li{margin:6px 0;font-size:13px;line-height:1.45}
.fr-cf .fr-cf-b{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
html.fh-dark .fr-cf{background:#1c2340;color:#e8ebff}html.fh-dark .fr-cr-err,html.fh-dark .fr-tag-bad{background:#3a1c1f;color:#ffb4ab;border-color:#8c1d18}`;
    document.head.appendChild(st);
  }
  function frConfirmBreak(lines) {
    frCrCss();
    return new Promise((resolve) => {
      const ov = document.createElement('div'); ov.className = 'fr-cf-ov';
      ov.innerHTML = `<div class="fr-cf" role="alertdialog"><h3>⚠ This breaks the reading rules</h3>
        <p style="margin:0;font-size:13px">Approving will save readings that do not fit the readings around them. Please check the rider's 📅 Month first.</p>
        <ul>${lines.map((l) => `<li>${h(l)}</li>`).join('')}</ul>
        <div class="fr-cf-b"><button type="button" class="fv-btn ghost" data-cf="no">← Go back</button><button type="button" class="fv-btn" data-cf="yes" style="background:#b3261e;border-color:#b3261e">Approve anyway</button></div></div>`;
      document.body.appendChild(ov);
      const end = (v) => { ov.remove(); resolve(v); };
      ov.querySelector('[data-cf="no"]').onclick = () => end(false);
      ov.querySelector('[data-cf="yes"]').onclick = () => end(true);
      ov.addEventListener('click', (e) => { if (e.target === ov) end(false); });
    });
  }

  // v227: ask the Super Admin to correct a saved reading (not for a closed month)
  async function corrModal(person, day, kind, oldVal, newVal, done) {
    if (oldVal == null) { try { const { data } = await sb.from('fr_readings').select('opening, closing').eq('person_id', person).eq('day', day).maybeSingle(); if (data) oldVal = kind === 'open' ? data.opening : data.closing; } catch (_e) {} }
    const lab = kind === 'open' ? 'Opening' : 'Closing';
    openModal(`<h2>✎ Correction request</h2><p class="hint">${h(lab)} of <b>${h(fmtDay(day))}</b>. A saved reading cannot be changed directly — the Super Admin checks your request and corrects it. Not possible for a closed month.</p>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Saved ${h(lab)}</label><input value="${h(oldVal == null ? '' : num(oldVal))}" disabled></div>
      <div class="fr-f" style="margin:8px 0"><label>Correct ${h(lab)} *</label><input id="cr-v" type="number" inputmode="decimal" value="${h(newVal == null ? '' : newVal)}" placeholder="the right reading"></div></div>
      <div class="fr-f" style="margin:8px 0"><label>Why is the saved reading wrong? *</label><input id="cr-r" placeholder="e.g. typed one digit wrong"></div>
      <div id="cr-err" class="fr-cr-err" hidden></div>
      <button class="btn-primary" id="cr-go" type="button">Send to the Super Admin</button>`);
    frCrCss();
    document.getElementById('cr-go').onclick = async (e) => {
      const v = document.getElementById('cr-v').value.trim(), why = document.getElementById('cr-r').value.trim();
      if (v === '' || isNaN(+v)) { say('Please type the correct reading'); return; }
      if (!why) { say('Please write why the saved reading is wrong'); return; }
      e.target.disabled = true;
      const { error } = await sb.rpc('fr_correction_request', { p_person: person, p_day: day, p_kind: kind, p_value: +v, p_reason: why });
      if (error) {
        e.target.disabled = false;
        const t = /fr_correction_request/.test(error.message || '') && /not find|does not exist/i.test(error.message || '') ? 'Correction requests are not switched on yet (migration_110).' : errText(error).replace(/^.*\|/, '');
        const eb = document.getElementById('cr-err');   // v241: show the whole reason inside the form
        if (eb) { eb.innerHTML = '⚠ ' + h(t).replace(/ · /g, '<br>⚠ '); eb.hidden = false; try { eb.scrollIntoView({ block: 'nearest' }); } catch (_e) {} } else say(t);
        return;
      }
      closeModal(); say('Correction request sent to the Super Admin'); if (done) done();
    };
  }
  window.frCorrModal = corrModal;
  window.frReadingModal = async (person, day, r, done, who) => { await load(); return readingModal(person, day, r, done, who); };   // v248: used by the 🩺 Data check

  // =====================================================================================
  // RIDER: My Fuel Readings (no authenticator code needed)
  // =====================================================================================
  // v236: styles for the rider's My Fuel Readings page
  function myCss() {
    if (document.getElementById('myd-css')) return;
    const st = document.createElement('style'); st.id = 'myd-css';
    st.textContent = `.myd-today{padding:0!important;overflow:hidden;border:1px solid #d9def0}
.myd-hd{display:flex;justify-content:space-between;align-items:flex-end;gap:10px;padding:14px 16px;background:linear-gradient(135deg,#1E2A6E,#3a4cb0);color:#fff}
.myd-hd small{display:block;font-size:11px;letter-spacing:1.2px;opacity:.75}.myd-hd b{font-size:20px}.myd-cyc{font-size:12px;opacity:.85;text-align:right}
.myd-steps{display:grid;grid-template-columns:1fr 1fr;gap:0}.myd-step{display:flex;gap:12px;padding:14px 16px;border-top:1px solid #eef0f6}.myd-step+.myd-step{border-left:1px solid #eef0f6}
.myd-n{flex:none;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;background:#e8ebf7;color:#1E2A6E}
.myd-step.now .myd-n{background:#1E2A6E;color:#fff;box-shadow:0 0 0 4px rgba(30,42,110,.15)}.myd-step.done .myd-n{background:#2e9e5b;color:#fff}.myd-step.done.ck .myd-n{background:#d9822b}.myd-step.done.ck .myd-b b{color:#9a5b00}.myd-step.wait{opacity:.55}
.myd-b{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}.myd-b small{font-size:12px;font-weight:700;color:#4a5578}
.myd-b input{width:100%;box-sizing:border-box;font-size:22px;font-weight:700;padding:10px 12px;border-radius:12px;border:1.5px solid #cfd5ea;background:#fff;color:#1E2A6E;font-variant-numeric:tabular-nums}
.myd-b input:focus{outline:none;border-color:#1E2A6E;box-shadow:0 0 0 3px rgba(30,42,110,.15)}
.myd-step.done .myd-b b{font-size:24px;color:#1f7a45;font-variant-numeric:tabular-nums}.myd-x{align-self:center;border:1px solid #d6dbec;background:#fff;color:#1E2A6E;border-radius:999px;padding:6px 10px;font:inherit;font-size:12px;cursor:pointer}
.myd-act{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.myd-save{margin-left:auto;min-height:42px;padding:0 18px!important;font-size:15px!important}
.myd-pic{display:inline-flex;align-items:center;gap:4px;padding:8px 12px;border-radius:999px;border:1px dashed #b9c1de;color:#33406e;font-size:13px;cursor:pointer;background:#f7f8fd}.myd-phs{font-size:12px;color:#2e7d4f}
.myd-km{font-size:13px;font-weight:700;min-height:16px}.myd-km.ok{color:#1f7a45}.myd-km.warn{color:#b3261e}.myd-km.bad{color:#b3261e}
.myd-warn{background:#fff3df;border:1px solid #f3d29a;color:#7a4a00;border-radius:10px;padding:9px 11px;font-size:13px;line-height:1.45}.myd-step.blk .myd-n{background:#d9822b;color:#fff;box-shadow:none}
.myd-unsaved{margin:12px 0 0;background:#fdecea;border:2px solid #d93025;color:#8c1d18;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45}.myd-unsaved ul{margin:6px 0;padding-left:18px}.myd-unsaved li{margin:4px 0}.myd-unsaved .myd-a{margin-left:6px}
html.fh-dark .myd-unsaved{background:#3a1c1f;color:#ffb4ab;border-color:#8c1d18}
.myd-remind{margin:12px 0 0;background:#fffbea;border:1px solid #f1e2a6;color:#6b5400;border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45}
html.fh-dark .myd-warn,html.fh-dark .myd-remind{background:#3a2c10;border-color:#6b5020;color:#ffe2a8}
.myd-sum{padding:10px 16px;background:#eef7f1;color:#14532d;font-size:14px;border-top:1px solid #d7eedf}.myd-sum span{opacity:.7;font-size:12px}
.myd-note{padding:10px 16px;background:#fff3df;color:#8a5200;font-size:13px;border-top:1px solid #f3dfbb}
.myd-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0}.myd-stats>div{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:10px 12px}
.myd-stats small{display:block;font-size:11.5px;color:#6a7397}.myd-stats b{font-size:22px;color:#1E2A6E}.myd-stats .bad b{color:#c0392b}.myd-stats .good b{color:#2e7d4f}
.myd-rows{display:flex;flex-direction:column;gap:6px;margin-top:8px}.myd-row{display:grid;grid-template-columns:52px minmax(0,1fr) auto auto;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;border:1px solid #eceff7;background:#fff}
.myd-row.today{border-color:#1E2A6E}.myd-dt{display:flex;flex-direction:column;line-height:1.1}.myd-dt b{font-size:18px;color:#1E2A6E}.myd-dt small{font-size:11px;color:#6a7397}
.myd-rd{display:flex;gap:6px;align-items:center;font-variant-numeric:tabular-nums;font-size:13.5px;color:#33406e;min-width:0}.myd-rd i{color:#a3abc8;font-style:normal}
.myd-st{font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;white-space:nowrap}.myd-row.ok .myd-st{background:#e6f5ec;color:#1f7a45}.myd-row.miss .myd-st{background:#fdeceb;color:#c0392b}.myd-row.half .myd-st{background:#fff3df;color:#9a5b00}.myd-row.chk .myd-st{background:#fff3df;color:#9a5b00}
.myd-a{border:1px solid #d6dbec;background:#fff;color:#1E2A6E;border-radius:999px;padding:6px 10px;font:inherit;font-size:12.5px;cursor:pointer;white-space:nowrap}.myd-a.fill{background:#1E2A6E;color:#fff;border-color:#1E2A6E}
@media (max-width:640px){.myd-steps{grid-template-columns:1fr}.myd-step+.myd-step{border-left:0}.myd-hd b{font-size:18px}.myd-row{grid-template-columns:44px minmax(0,1fr) auto auto;gap:8px;padding:8px}.myd-rd{font-size:12.5px}}
html.fh-dark .myd-today{border-color:#2c3672}html.fh-dark .myd-step{border-color:#232b5e}html.fh-dark .myd-b small{color:#c9d2ff}html.fh-dark .myd-b input{background:#10163a;color:#fff;border-color:#3a4585}
html.fh-dark .myd-stats>div,html.fh-dark .myd-row{background:#171e46;border-color:#273066}html.fh-dark .myd-stats b,html.fh-dark .myd-dt b{color:#e8ecff}html.fh-dark .myd-rd{color:#c9d2ff}
html.fh-dark .myd-x,html.fh-dark .myd-a:not(.fill){background:#1b2350;color:#e8ecff;border-color:#2c3672}html.fh-dark .myd-pic{background:#1b2350;color:#c9d2ff}html.fh-dark .myd-sum{background:#12301f;color:#bff0d0;border-color:#1d4a30}`;
    document.head.appendChild(st);
  }
  async function pageMy(main) {
    const me = window.__frMe;
    if (!me) { main.innerHTML = '<div class="fr-card fr-empty">You are not on the fuel list yet. Please ask your Area Incharge.</div>'; return; }
    const today = pkToday(), cs = cycleStart(today), back = FR.d.settings.back_days == null ? 2 : FR.d.settings.back_days;
    const { data: rows, error } = await sb.from('fr_readings').select('*').eq('person_id', me.id).gte('day', addDays(cs, -1)).order('day');
    if (error) { main.innerHTML = `<div class="fr-card fr-empty">${notReady(error) ? 'Daily readings are not switched on yet (migration_70).' : h(em(error))}</div>`; return; }
    let rule = 'optional'; try { const r = await sb.rpc('fr_photo_rule_for', { p_person: me.id }); if (!r.error && r.data) rule = r.data; } catch (_e) {}
    const by = {}; (rows || []).forEach(r => { by[r.day] = r; });
    const days = cycleDays(cs).filter(d => d <= today).reverse();
    const km = (r) => r && r.opening != null && r.closing != null ? r.closing - r.opening : null;
    const total = days.reduce((t, d) => t + (km(by[d]) || 0), 0);
    const missing = days.filter(d => d < today && !(by[d] && by[d].opening != null && by[d].closing != null)).length;
    const t = by[today] || {};
    // v236: new look — a clear "Today" card with two steps, live KM preview, and a simple day list (no wide table)
    myCss();
    const veh = (FR.d.vehicles || []).find((v) => v.id === me.vehicle_type_id) || {};
    const maxDay = veh.max_km_day ? +veh.max_km_day : null;
    const prevV = (() => { const ds = Object.keys(by).filter((d) => d < today).sort(); for (let i = ds.length - 1; i >= 0; i--) { const r = by[ds[i]]; if (r.closing != null) return r.closing; if (r.opening != null) return r.opening; } return null; })();
    // v237: the last day with a reading must be closed before a new Opening (migration_117 refuses it too)
    const lastDay = Object.keys(by).filter((d) => d < today && (by[d].opening != null || by[d].closing != null)).sort().pop();
    const halfDay = lastDay && by[lastDay].opening != null && by[lastDay].closing == null ? lastDay : null;
    const prevClose = lastDay && by[lastDay].closing != null ? +by[lastDay].closing : null;
    // gentle reminder: an empty day (not the Roster day off) that can still be filled in
    let offDays = [];
    try { const { data: ro } = await sb.from('roster_entries').select('day_off, status').eq('rider_id', me.profile_id); (ro || []).forEach((e) => { if (e.status !== 'removed' && e.day_off) offDays = offDays.concat(String(e.day_off).split(/[,;/]+/).map((x) => x.trim().toLowerCase().slice(0, 3)).filter(Boolean)); }); } catch (_e) {}
    const WD3 = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const emptyDays = days.filter((d) => d < today && d >= addDays(today, -back) && !by[d] && !offDays.includes(WD3[new Date(d + 'T12:00:00').getDay()]));
    const emptyDays2 = emptyDays.filter((d) => !by[d] || (by[d].opening == null && by[d].closing == null));
    // v245: readings that were stopped and are still not saved → red box at the top
    let unsaved = [];
    try { const { data: us } = await sb.from('fr_unsaved').select('day, kind, value, problem, tried_at').eq('person_id', me.id).gte('day', addDays(today, -Math.max(back, 7))).order('tried_at', { ascending: false }).limit(30);
      const seenK = new Set(); unsaved = (us || []).filter((u) => { const r = by[u.day] || {}; if ((u.kind === 'open' ? r.opening : r.closing) != null) return false; const k = u.day + '|' + u.kind; if (seenK.has(k)) return false; seenK.add(k); return true; }); } catch (_e) {}
    const photoBtn = (k) => rule === 'off' ? '' : `<label class="myd-pic">📷 ${rule === 'required' ? 'Picture *' : 'Add picture'}<input type="file" accept="image/*" capture="environment" data-ph="${k}" hidden></label><span class="myd-phs" data-phs="${k}"></span>`;
    const stepDone = (n, label, v, kind) => { const ck = t.status === 'check' && t.check_kind === kind; return `<div class="myd-step done${ck ? ' ck' : ''}"><div class="myd-n">${ck ? '⏳' : '✓'}</div><div class="myd-b"><small>${n}. ${label}${ck ? ' — waiting for a check' : ''}</small><b>${num(v)}</b></div><button class="myd-x" type="button" data-fix="${kind}" title="${ck ? 'Not final yet — change it' : 'Saved readings cannot be changed — ask the Super Admin'}">✎ ${ck ? 'Change' : 'Correct'}</button></div>`; };
    const kmT = km(t);
    const open = d0 => d0 >= addDays(today, -back);
    const dayRow = (d) => { const r = by[d] || {}, k = km(r), has = r.opening != null || r.closing != null;
      const state = r.status === 'check' ? ['chk', '⏳ check'] : r.opening != null && r.closing != null ? ['ok', num(k) + ' km'] : r.opening != null ? ['half', 'no closing'] : ['miss', 'missing'];
      const act = r.status === 'check' && open(d) ? `<button class="myd-a fill" type="button" data-day="${d}" title="Waiting for a check — not final, you can change it">✎ Change</button>` : (r.opening == null || r.closing == null) && open(d) && d !== today ? `<button class="myd-a fill" type="button" data-day="${d}">Fill in</button>` : has ? `<button class="myd-a" type="button" data-corr="${d}" title="Ask the Super Admin to correct">✎</button>` : '';
      return `<div class="myd-row ${state[0]}${d === today ? ' today' : ''}"><div class="myd-dt"><b>${h(fmtDay(d).split(' ')[1] || '')}</b><small>${h(fmtDay(d).split(' ')[0])} ${h(fmtDay(d).split(' ')[2] || '')}</small></div><div class="myd-rd"><span>${r.opening != null ? num(r.opening) : '—'}</span><i>→</i><span>${r.closing != null ? num(r.closing) : '—'}</span></div><span class="myd-st">${state[1]}</span>${act}</div>`; };
    main.innerHTML = `
      <div class="fr-card myd-today">
        <div class="myd-hd"><div><small>TODAY</small><b>${h(fmtDay(today))}</b></div><div class="myd-cyc">Cycle ${h(cycLabel(cs))}</div></div>
        <div class="myd-steps">
          ${t.opening != null ? stepDone(1, 'Opening (start of day)', t.opening, 'open') : halfDay ? `<div class="myd-step now blk"><div class="myd-n">!</div><div class="myd-b"><small>1. Opening — first close ${h(fmtDay(halfDay))}</small>
            <div class="myd-warn">⚠ ${h(fmtDay(halfDay))} has an Opening (${num(by[halfDay].opening)}) but <b>no Closing</b>. Add that Closing first — then you can start today.</div>
            <div class="myd-act">${halfDay >= addDays(today, -back) ? `<button class="fv-btn myd-save" type="button" data-day="${halfDay}">Add Closing of ${h(fmtDay(halfDay))}</button>` : `<span class="fr-hint">That day is older than you can fill in — ask your Area Incharge.</span>`}</div></div></div>` : `<div class="myd-step now"><div class="myd-n">1</div><div class="myd-b"><small>1. Opening — meter reading when you START</small>
            <input id="my-o" type="number" inputmode="decimal" placeholder="${prevV != null ? 'more than ' + num(prevV) : 'e.g. 5030'}">
            ${prevClose != null ? `<div class="fr-hint" style="margin:0">Last Closing: ${num(prevClose)} (${h(fmtDay(lastDay))}). Type the reading when you <b>start duty</b> — home-to-duty km are not official mileage.</div>` : ''}
            <div class="myd-act">${photoBtn('o')}<button class="fv-btn myd-save" id="my-so" type="button">Save Opening</button></div></div></div>`}
          ${t.closing != null ? stepDone(2, 'Closing (end of day)', t.closing, 'close') : `<div class="myd-step ${t.opening != null ? 'now' : 'wait'}"><div class="myd-n">2</div><div class="myd-b"><small>2. Closing — meter reading when you FINISH</small>
            <input id="my-c" type="number" inputmode="decimal" placeholder="${t.opening == null ? 'Save Opening first' : 'more than ' + num(t.opening)}"${t.opening == null ? ' disabled' : ''}>
            <div class="myd-km" id="my-km"></div>
            <div class="myd-act">${photoBtn('c')}<button class="fv-btn myd-save" id="my-sc" type="button"${t.opening == null ? ' disabled' : ''}>Save Closing</button></div></div></div>`}
        </div>
        ${kmT != null ? `<div class="myd-sum">🏍 Today you covered <b>${num(kmT)} km</b>${maxDay ? ` <span>(daily limit ${num(maxDay)} km)</span>` : ''}</div>` : ''}
        ${t.status === 'check' ? `<div class="myd-note">${String(t.check_note || '').startsWith('🔧') ? '⏳ Meter change sent — waiting for the Super Admin to approve it. You can still add the Closing.<br>' : '⏳ Waiting for a check by your Area Incharge: '}${h(t.check_note || '')}</div>` : ''}
      </div>
      ${unsaved.length ? `<div class="myd-unsaved" role="alert"><b>⛔ NOT SAVED</b> — these readings were stopped and are <b>not saved</b>:<ul>${unsaved.map((u) => `<li><b>${h(fmtDay(u.day))}</b> ${u.kind === 'open' ? 'Opening' : 'Closing'} ${num(u.value)}${u.problem ? ` <small>(${h(String(u.problem).split('\n')[0].split(' — ')[0].slice(0, 90))})</small>` : ''} ${open(u.day) ? (u.day === today ? '— type it again above' : `<button class="myd-a fill" type="button" data-day="${u.day}">Type it again</button>`) : '— that day is locked, ask your Area Incharge'}</li>`).join('')}</ul><small>If the reading is really correct, type it again and choose <b>Send for check</b> with a reason. <span lang="ur">Yeh readings save nahi huin — dobara likhein.</span></small></div>` : ''}
      ${emptyDays2.length ? `<div class="myd-remind">🟡 ${emptyDays2.map((d) => h(fmtDay(d))).join(', ')} ${emptyDays2.length > 1 ? 'have' : 'has'} no reading — if you worked that day, fill it in (only the last ${back} days can be filled in). If it was a day off, ignore this.</div>` : ''}
      <div class="myd-stats"><div><small>KM this cycle</small><b>${num(total)}</b></div><div class="${missing ? 'bad' : 'good'}"><small>Days missing</small><b>${missing}</b></div><div><small>Days done</small><b>${days.filter((d) => km(by[d]) != null).length}</b></div></div>
      <div class="fr-card myd-list"><h4>This cycle</h4><p class="fr-hint">Fill in <b>missing</b> readings of the last ${back} day(s). A saved reading cannot be changed — tap <b>✎</b> to ask the Super Admin. Closed months cannot be corrected.</p>
        <div class="myd-rows">${days.map(dayRow).join('')}</div></div>`;
    // live KM preview while typing the Closing
    const ci = main.querySelector('#my-c'), kmEl = main.querySelector('#my-km');
    if (ci && kmEl && t.opening != null) ci.addEventListener('input', () => { const v = +ci.value; if (!ci.value || isNaN(v)) { kmEl.textContent = ''; kmEl.className = 'myd-km'; return; } const k = v - t.opening; kmEl.className = 'myd-km' + (k <= 0 ? ' bad' : maxDay && k > maxDay ? ' warn' : ' ok'); kmEl.textContent = k <= 0 ? `Closing must be more than ${num(t.opening)}` : `= ${num(k)} km today${maxDay && k > maxDay ? ` — above the daily limit of ${num(maxDay)} km` : ''}`; });
    const photos = { o: null, c: null };
    main.querySelectorAll('[data-ph]').forEach(inp => inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return; const k = inp.dataset.ph, st = main.querySelector(`[data-phs="${k}"]`);
      st.textContent = 'Preparing…';
      try { photos[k] = await shrinkPhoto(f, `${me.full_name} · ${me.employee_id || ''} · ${k === 'o' ? 'Opening' : 'Closing'} · ${new Date().toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })}`); st.textContent = '✓ picture ready'; } catch (e) { photos[k] = null; st.textContent = ''; say(em(e)); }
    });
    const upload = async (k, day) => {
      if (!photos[k]) return null;
      if (!window.frDrive) return null;
      const j = await window.frDrive('photo', { data: photos[k], cycle: cs, region: nm(FR.d.regions, me.region_id) || 'No region', name: (me.employee_id || me.id) + '_' + day + '_' + (k === 'o' ? 'opening' : 'closing') });
      return j.id;
    };
    const go = async (kind, day, value, photoKey, btn) => {
      if (value === '' || isNaN(+value)) { say('Please type the meter reading (numbers only)'); return; }
      if (photoKey && rule === 'required' && !photos[photoKey]) { say('Please add a picture of the meter'); return; }
      btn.disabled = true; const old = btn.textContent; btn.textContent = 'Saving…';
      try {
        let pid = null;
        if (photoKey && photos[photoKey]) { try { pid = await upload(photoKey, day); } catch (e) { pid = rule === 'required' ? 'failed' : null; say('The picture could not be saved in Google Drive (' + em(e) + '). Your reading is saved without it.'); } }
        const inp = main.querySelector(kind === 'open' ? '#my-o' : '#my-c'), card = inp ? inp.closest('.myd-step') : null;
        const upMeter = async (file) => { photos.o = await shrinkPhoto(file, `${me.full_name} · ${me.employee_id || ''} · NEW METER · ${new Date().toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })}`); return upload('o', day); };
        const r = await saveReading(me.id, day, kind, +value, pid, { host: card || main, input: inp, after: card ? card.querySelector('.myd-act') : null, done: () => pageMy(main), upload: kind === 'open' ? upMeter : null });
        if (r) { say(r.status === 'check' ? 'Saved and sent for a check' : 'Saved ✓'); pageMy(main); }
      } finally { if (document.body.contains(btn)) { btn.disabled = false; btn.textContent = old; } }
    };
    const so = main.querySelector('#my-so'); if (so) so.onclick = (e) => go('open', today, main.querySelector('#my-o').value.trim(), 'o', e.currentTarget);   // equal-to-last-Closing and "close the last day first" are refused by the database (migration_117) and shown in the red box
    const sc = main.querySelector('#my-sc'); if (sc) sc.onclick = (e) => go('close', today, main.querySelector('#my-c').value.trim(), 'c', e.currentTarget);
    main.querySelectorAll('[data-fix]').forEach((b) => (b.onclick = () => { const k = b.dataset.fix; if (t.status === 'check' && t.check_kind === k) { readingModal(me.id, today, Object.assign({}, t), () => pageMy(main)); return; } corrModal(me.id, today, k, k === 'open' ? t.opening : t.closing, null, () => pageMy(main)); }));
    main.querySelectorAll('[data-day]').forEach(b => b.onclick = () => readingModal(me.id, b.dataset.day, by[b.dataset.day] || {}, () => pageMy(main)));
    main.querySelectorAll('[data-corr]').forEach(b => b.onclick = () => { const d = b.dataset.corr, r = by[d] || {};
      if (r.opening != null && r.closing != null) { const k = prompt('Which reading is wrong?\n1 = Opening (' + num(r.opening) + ')\n2 = Closing (' + num(r.closing) + ')', '1'); if (k === null) return; corrModal(me.id, d, String(k).trim() === '2' ? 'close' : 'open', String(k).trim() === '2' ? r.closing : r.opening, null, () => pageMy(main)); }
      else corrModal(me.id, d, r.opening != null ? 'open' : 'close', r.opening != null ? r.opening : r.closing, null, () => pageMy(main)); });
    // my correction requests
    try {
      const { data: cr, error: ce } = await sb.from('fr_corrections').select('*').eq('person_id', me.id).order('requested_at', { ascending: false }).limit(20);
      if (!ce && cr && cr.length) {
        const ST = { pending: ['⏳ Waiting', 'o'], approved: ['✓ Corrected', 'g'], rejected: ['✗ Rejected', 'r'], cancelled: ['Cancelled', ''] };
        main.insertAdjacentHTML('beforeend', `<div class="fr-card"><h4>✎ My correction requests</h4><div class="fr-wrap"><table class="fv-table"><thead><tr><th>Day</th><th>Reading</th><th class="fr-n">Saved → correct</th><th>Status</th><th></th></tr></thead><tbody>
          ${cr.map(c => `<tr><td>${h(fmtDay(c.day))}</td><td>${c.kind === 'meter' ? '🔧 Meter change' : c.kind === 'open' ? 'Opening' : 'Closing'}</td><td class="fr-n">${num(c.old_value)} → <b>${num(c.new_value)}</b></td><td><span class="fr-pill ${(ST[c.status] || ['', ''])[1]}">${(ST[c.status] || [c.status])[0]}</span>${c.decision_note ? `<div class="fr-hint">${h(c.decision_note)}</div>` : ''}</td><td>${c.status === 'pending' ? `<button class="fv-btn ghost" data-ccx="${c.id}" type="button">Cancel</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`);
        main.querySelectorAll('[data-ccx]').forEach(b => b.onclick = async () => { if (!confirm('Cancel this correction request?')) return; const { error } = await sb.rpc('fr_correction_cancel', { p_id: b.dataset.ccx }); if (error) { say(errText(error)); return; } say('Cancelled'); pageMy(main); });
      }
    } catch (_e) {}
  }

  // v227: Super Admin — correction requests (approve = the reading is changed and logged; reject needs a note)
  async function corrCard(main, redraw) {
    let list = [];
    try { const { data, error } = await sb.from('fr_corrections').select('*').eq('status', 'pending').order('requested_at').limit(500); if (error) { drAttach('corr', null, 0); return; } list = data || []; } catch (_e) { drAttach('corr', null, 0); return; }
    if (!list.length) { drAttach('corr', null, 0); return; }
    const pids = [...new Set(list.map((c) => c.person_id))], uids = [...new Set(list.map((c) => c.requested_by).filter(Boolean))];
    const ppl = {}, usr = {};
    try { const { data } = await sb.from('fr_people').select('id, full_name, employee_id, region_id').in('id', pids); (data || []).forEach((x) => { ppl[x.id] = x; }); } catch (_e) {}
    try { const { data } = await sb.from('profiles').select('id, full_name').in('id', uids); (data || []).forEach((x) => { usr[x.id] = x.full_name; }); } catch (_e) {}
    // v240: is the same reading also waiting for a check?
    const rst = {};
    try { const { data } = await sb.from('fr_readings').select('person_id, day, status, check_kind').in('person_id', pids).in('day', [...new Set(list.map((c) => c.day))]); (data || []).forEach((r) => { rst[r.person_id + '|' + r.day] = r; }); } catch (_e) {}
    // v241: what each waiting correction would break (judged together with the rider's other waiting corrections)
    const bad = {};
    try { const { data } = await sb.rpc('fr_correction_issues', { p_ids: list.map((c) => c.id) }); (data || []).forEach((x) => { if (x.issue) bad[x.id] = x.issue; }); } catch (_e) {}
    frCrCss();
    const alsoChk = (c) => { const r = rst[c.person_id + '|' + c.day]; return c.kind !== 'meter' && r && r.status === 'check' && r.check_kind === c.kind; };
    const sel = new Set();
    const host = document.createElement('div'); host.className = 'fr-card'; host.style.borderColor = '#b9c6ff'; host.id = 'fr-corr';
    const paint = () => {
      host.innerHTML = `<h4>✎ Correction requests (${list.length})</h4><p class="fr-hint" style="margin:0 0 8px">Saved readings can only be changed by you. <b>Approve</b> changes the reading to the new value (written to the fuel log). <b>Reject</b> needs a note, which the rider sees. Requests for a closed month are refused. <b>Decide these first</b> — a correction for a reading that waits for a check ends that check when you approve it. A red <b>⚠ Breaks the rules</b> line means the new value does not fit the readings around it (usually a request sent before the rules were switched on): reject it and ask the rider to send it again.</p>
        <div class="fr-tb" style="margin:0 0 8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="crq-all" ${sel.size === list.length ? 'checked' : ''}> Select all</label><span class="fr-hint">${sel.size} selected</span><span style="flex:1"></span>
          <button class="fv-btn" type="button" id="crq-ok" ${sel.size ? '' : 'disabled'}>✓ Approve selected</button><button class="fv-btn ghost" type="button" id="crq-no" style="color:#b3261e" ${sel.size ? '' : 'disabled'}>✗ Reject selected</button>${Object.keys(bad).length ? `<button class="fv-btn ghost" type="button" id="crq-bad" style="color:#b3261e;border-color:#f3b3ad">✗ Reject all ⚠ (${Object.keys(bad).length})</button>` : ''}</div>
        <div class="fr-wrap"><table class="fv-table"><thead><tr><th></th><th>Rider</th><th>Day</th><th>Reading</th><th class="fr-n">Saved → correct</th><th>Reason</th><th>Asked by</th><th></th></tr></thead><tbody>
        ${list.map((c) => { const x = ppl[c.person_id] || {}; return `<tr data-fx="1" data-fr="${h(x.region_id || '')}" data-fd="${h(c.day)}" data-fk="${h(c.kind)}" data-fw="${bad[c.id] ? 'bad' : 'okr'}${alsoChk(c) ? ' chk' : ''}"><td><input type="checkbox" data-cs="${c.id}" ${sel.has(String(c.id)) ? 'checked' : ''}></td><td>${h(x.full_name || '')}<div class="fr-hint" style="margin:0">${h(x.employee_id || '')}${x.region_id ? ' · ' + h(nm(FR.d.regions, x.region_id)) : ''}</div></td><td>${h(fmtDay(c.day))}</td><td>${c.kind === 'meter' ? '🔧 Meter change' : c.kind === 'open' ? 'Opening' : 'Closing'}</td><td class="fr-n">${c.kind === 'meter' ? `<div class="fr-hint" style="margin:0">last reading</div>${num(c.old_value)} → <b>${num(c.new_value)}</b><div class="fr-hint" style="margin:0">new meter starts</div>` : `${num(c.old_value)} → <b>${num(c.new_value)}</b><div class="fr-hint" style="margin:0">${c.new_value > c.old_value ? '+' : ''}${num(c.new_value - c.old_value)}</div>`}${alsoChk(c) ? '<div class="fr-tag-also">⚠ also waiting for a check</div>' : ''}</td><td>${h(c.reason)}${bad[c.id] ? `<div class="fr-tag-bad">⚠ Breaks the rules: ${h(bad[c.id])}</div>` : ''}</td><td>${h(usr[c.requested_by] || '')}<div class="fr-hint" style="margin:0">${h(new Date(c.requested_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</div></td>
          <td style="white-space:nowrap"><button class="fv-btn ghost" type="button" data-mon="${h(c.person_id + '|' + c.day)}" title="See this rider's whole month">📅 Month</button> <button class="fv-btn" type="button" data-cok="${c.id}">Approve</button> <button class="fv-btn ghost" type="button" data-cno="${c.id}" style="color:#b3261e">Reject</button></td></tr>`; }).join('')}</tbody></table></div>`;
      const flt = frFilters('corr', host, { kinds: [['open', 'Opening'], ['close', 'Closing'], ['meter', '🔧 Meter change']], flags: [['bad', '⚠ Breaks the rules'], ['okr', 'Fits the rules'], ['chk', 'Also waiting for a check']],
        unselect: (cbs) => { cbs.forEach((cb) => sel.delete(cb.dataset.cs)); paint(); } });
      host.querySelector('#crq-all').onchange = (e) => { sel.clear(); if (e.target.checked) (flt ? flt.visible() : []).forEach((r) => { const cb = r.querySelector('[data-cs]'); if (cb) sel.add(cb.dataset.cs); }); paint(); };   // v246: only the rows shown
      host.querySelectorAll('[data-cs]').forEach((cb) => (cb.onchange = () => { const id = cb.dataset.cs; cb.checked ? sel.add(id) : sel.delete(id); paint(); }));
      const decide = async (ids, approve) => {
        const items = list.filter((c) => ids.includes(String(c.id)));
        if (approve) {
          const ok = window.fhReview ? await fhReview({ title: `Approve ${items.length} correction(s)?`, intro: 'These saved readings will be changed. KM of those days, the month-end review and the fuel amount follow the new readings.', rows: items.map((c) => ({ what: `${(ppl[c.person_id] || {}).full_name || ''} · ${fmtDay(c.day)} · ${c.kind === 'open' ? 'Opening' : 'Closing'}`, old: num(c.old_value), now: num(c.new_value) })), ok: `Yes, approve ${items.length}` }) : confirm(`Approve ${items.length} correction(s)?`);
          if (!ok) return;
          const n = prompt('Note (optional, kept in the fuel log):', ''); if (n === null) return;
          let { data, error } = await sb.rpc('fr_correction_decide', { p_ids: ids, p_approve: true, p_note: n || null });
          if (error && /CONFIRM\|/.test(error.message || '')) {   // v241: breaks the rules → ask again
            const lines = String(error.message).split('CONFIRM|')[1].split('\n').filter(Boolean);
            if (!(await frConfirmBreak(lines))) return;
            ({ data, error } = await sb.rpc('fr_correction_decide', { p_ids: ids, p_approve: true, p_note: n || null, p_confirm: true }));
          }
          if (error) { say('Could not save: ' + errText(error).replace(/^.*\|/, '')); return; }
          say(`${data} correction(s) approved`);
        } else {
          const n = prompt(`Why are these ${items.length} correction(s) rejected? (the rider sees this)`, ''); if (n === null) return; if (!n.trim()) { say('A note is needed to reject'); return; }
          const res = await rpc('fr_correction_decide', { p_ids: ids, p_approve: false, p_note: n.trim() }, null); if (!res.ok) return;
          say(`${res.data} correction(s) rejected`);
        }
        redraw();
      };
      host.querySelector('#crq-ok').onclick = () => decide([...sel], true);
      host.querySelector('#crq-no').onclick = () => decide([...sel], false);
      const rb = host.querySelector('#crq-bad'); if (rb) rb.onclick = async () => {   // v245: reject every request that breaks the rules, with one note
        const ids = Object.keys(bad);
        const n = prompt(`Reject all ${ids.length} correction(s) that break the reading rules?\nThe rider sees this note:`, 'Does not fit your other readings (meter cannot go back / home distance not allowed). Please check your meter and send the correct reading again.');
        if (n === null) return; if (!n.trim()) { say('A note is needed to reject'); return; }
        const res = await rpc('fr_correction_decide', { p_ids: ids.map((x) => +x || x), p_approve: false, p_note: n.trim() }, null); if (!res.ok) return;
        say(`${res.data} correction(s) rejected`); redraw();
      };
      host.querySelectorAll('[data-cok]').forEach((b) => (b.onclick = () => decide([b.dataset.cok], true)));
      host.querySelectorAll('[data-cno]').forEach((b) => (b.onclick = () => decide([b.dataset.cno], false)));
    };
    paint();
    drAttach('corr', host, list.length);
  }

  // a small window to fill in / fix one day (rider for the last days, staff with "enter" rights for any day of the open cycles)
  function readingModal(person, day, r, done, who) {
    openModal(`<h2>${h(fmtDay(day))}</h2>${who ? `<p class="hint">${h(who)}</p>` : ''}
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Opening</label><input id="m-o" type="number" inputmode="decimal" value="${h(r.opening == null ? '' : r.opening)}"></div>
      <div class="fr-f" style="margin:8px 0"><label>Closing</label><input id="m-c" type="number" inputmode="decimal" value="${h(r.closing == null ? '' : r.closing)}"></div></div>
      ${r.open_photo || r.close_photo ? `<p class="hint">${photoA(r.open_photo, 'Opening picture')} ${r.close_photo ? ' · ' + photoA(r.close_photo, 'Closing picture') : ''}</p>` : ''}
      ${r.status === 'check' ? `<p class="hint" style="color:#a0672b">⏳ ${h(r.check_note || '')}</p>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-primary" id="m-s" type="button">Save</button>${r.id && isSuperAdmin() ? '<button class="btn outline" id="m-del" type="button" style="color:#b3261e;border-color:#e98b84">🗑 Delete this reading…</button>' : ''}</div>`);
    const del = document.getElementById('m-del');   // v220: Super Admin — delete a saved reading (e.g. a test entry)
    if (del) del.onclick = async () => {
      const km = r.opening != null && r.closing != null ? num(r.closing - r.opening) + ' KM' : 'no Closing';
      const ok = await fhReview({ title: 'Delete this reading permanently?', intro: `${h(who || '')} · ${h(fmtDay(day))}. The reading is removed for good; the day shows as missing again. Use this for test entries or readings typed for the wrong person.`,
        rows: [{ what: 'Opening', old: r.opening == null ? '' : num(r.opening), now: 'Removed', kind: 'del' }, { what: 'Closing', old: r.closing == null ? '' : num(r.closing), now: 'Removed', kind: 'del' }, { what: 'KM of the day', old: km, now: '—', kind: 'del' }], ok: 'Yes, delete' });
      if (!ok) return;
      const why = (prompt('Reason (kept in the fuel log):', 'Test entry') || '').trim(); if (!why) { say('A reason is needed'); return; }
      const res = await rpc('fr_readings_delete', { p_ids: [String(r.id)], p_reason: why }, null);
      if (!res.ok) return;
      closeModal(); say('Reading deleted'); done();
    };
    if (!isSuperAdmin()) {   // v227: saved values are locked for everyone but the Super Admin
      [['m-o', 'open', r.opening], ['m-c', 'close', r.closing]].forEach(([id, kind, v]) => {
        if (v == null) return; const inp = document.getElementById(id); if (!inp) return;
        if (r.status === 'check' && r.check_kind === kind) { inp.title = 'Waiting for a check — you can still change it'; inp.insertAdjacentHTML('afterend', '<div class="fr-hint" style="margin:4px 0 0">⏳ Waiting for a check — not final yet, you can change it here.</div>'); return; }   // v240
        inp.readOnly = true; inp.style.background = '#f3f5fb'; inp.title = 'Saved — ask for a correction to change it';
        inp.insertAdjacentHTML('afterend', `<button type="button" class="fv-btn ghost" data-mcorr="${kind}" style="margin-top:6px">✎ Ask for correction</button>`);
      });
      document.querySelectorAll('[data-mcorr]').forEach(b => b.onclick = () => { const kind = b.dataset.mcorr; closeModal(); corrModal(person, day, kind, kind === 'open' ? r.opening : r.closing, null, done); });
      if (r.opening != null && r.closing != null && r.status !== 'check') { const sv = document.getElementById('m-s'); if (sv) sv.style.display = 'none'; }
    }
    document.getElementById('m-s').onclick = async () => {
      const o = document.getElementById('m-o').value.trim(), c = document.getElementById('m-c').value.trim();
      if (o === '' && c === '') { say('Type at least the Opening'); return; }
      const host = document.querySelector('#active-modal .modal'), row = host ? host.querySelector('.two-col') : null;
      const sv = document.getElementById('m-s');
      if (o !== '' && String(+o) !== String(r.opening == null ? '' : +r.opening)) {
        const x = await saveReading(person, day, 'open', +o, null, { host, input: document.getElementById('m-o'), after: row, done });
        if (!x) return; r.opening = +o;
        if (!isSuperAdmin()) { const oi = document.getElementById('m-o'); if (oi) { oi.readOnly = true; oi.style.background = '#f3f5fb'; } }
        if (done) done();   // the page behind shows the saved Opening straight away
      }
      if (c !== '' && String(+c) !== String(r.closing == null ? '' : +r.closing)) {
        const x = await saveReading(person, day, 'close', +c, null, { host, input: document.getElementById('m-c'), after: row, done });
        if (!x) { if (r.opening != null && sv) sv.textContent = 'Save Closing'; return; }
      }
      closeModal(); say('Saved ✓'); done();
    };
  }

  // =====================================================================================
  // STAFF: Daily readings (grid per cycle) + "Needs check"
  // =====================================================================================
  // v123: a drop-down where you can tick all, one or several (regions, groups). Nothing ticked = all.
  function msel(host, allText, noun, items, chosen, onApply) {
    if (!document.getElementById('frms-css')) {
      const st = document.createElement('style'); st.id = 'frms-css';
      st.textContent = `.frms{position:relative;display:inline-block}
        .frms>button{display:inline-flex;align-items:center;gap:8px;min-width:170px;justify-content:space-between;padding:9px 12px;border:1px solid #d6daec;border-radius:10px;background:#fff;color:#151C3F;font:inherit;font-size:14px;cursor:pointer}
        .frms>button b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px}
        .frms-pop{position:absolute;z-index:60;top:calc(100% + 6px);left:0;width:260px;max-height:340px;display:flex;flex-direction:column;background:#fff;border:1px solid #e3e7f2;border-radius:12px;box-shadow:0 14px 34px rgba(20,28,80,.22);padding:8px}
        .frms-pop input[type=search]{width:100%;box-sizing:border-box;margin-bottom:6px}
        .frms-list{overflow:auto;flex:1} .frms-list label{display:flex;gap:8px;align-items:center;padding:6px 6px;border-radius:8px;cursor:pointer;font-size:13.5px} .frms-list label:hover{background:rgba(30,42,110,.06)}
        .frms-list input{width:auto;margin:0} .frms-all{border-bottom:1px solid #e3e7f2;margin-bottom:4px;font-weight:600}
        .frms-foot{display:flex;gap:8px;justify-content:flex-end;padding-top:8px;border-top:1px solid #e3e7f2;margin-top:6px}
        html.fh-dark .frms>button{background:#171e46;color:#e8ecff;border-color:#2a3470} html.fh-dark .frms-pop{background:#171e46;color:#e8ecff;border-color:#2a3470}
        html.fh-dark .frms-all,html.fh-dark .frms-foot{border-color:#2a3470} html.fh-dark .frms-list label:hover{background:rgba(255,255,255,.06)}`;
      document.head.appendChild(st);
    }
    const list = (items || []).map(x => ({ id: x.id, name: x.name || x.title || String(x.id) })).sort((a, b) => a.name.localeCompare(b.name));
    const valid = new Set(list.map(x => x.id)); let sel = (chosen || []).filter(id => valid.has(id));
    const label = () => !sel.length || sel.length === list.length ? allText : sel.length === 1 ? (list.find(x => x.id === sel[0]) || {}).name : sel.length + ' ' + noun;
    host.className = 'frms';
    host.innerHTML = `<button type="button" aria-haspopup="true"><b>${h(label())}</b><span aria-hidden="true">▾</span></button>`;
    const btn = host.querySelector('button');
    let pop = null;
    const close = (apply) => {
      if (!pop) return; pop.remove(); pop = null; document.removeEventListener('pointerdown', outside, true);
      if (apply) { const same = sel.length === (chosen || []).length && sel.every(x => (chosen || []).includes(x)); if (!same) onApply(sel.length === list.length ? [] : sel.slice()); }
    };
    const outside = (e) => { if (!host.contains(e.target)) close(true); };
    btn.onclick = () => {
      if (pop) { close(true); return; }
      pop = document.createElement('div'); pop.className = 'frms-pop';
      pop.innerHTML = (list.length > 8 ? `<input type="search" placeholder="Search ${h(noun)}…">` : '') +
        `<div class="frms-list"><label class="frms-all"><input type="checkbox" data-all> All ${h(noun)}</label>` +
        list.map(x => `<label data-n="${h(x.name.toLowerCase())}"><input type="checkbox" value="${h(x.id)}"${sel.includes(x.id) ? ' checked' : ''}> ${h(x.name)}</label>`).join('') +
        `</div><div class="frms-foot"><button type="button" class="fv-btn ghost" data-clear>Clear</button><button type="button" class="fv-btn" data-ok>Apply</button></div>`;
      host.appendChild(pop);
      const boxes = [...pop.querySelectorAll('input[value]')], all = pop.querySelector('[data-all]');
      const sync = () => { all.checked = !sel.length || sel.length === list.length; all.indeterminate = false; btn.querySelector('b').textContent = label(); };
      sync();
      all.onchange = () => { sel = []; boxes.forEach(b => { b.checked = false; }); sync(); };
      boxes.forEach(b => b.onchange = () => { sel = boxes.filter(x => x.checked).map(x => x.value); sync(); });
      const q = pop.querySelector('input[type=search]'); if (q) { q.oninput = () => { const t = q.value.trim().toLowerCase(); pop.querySelectorAll('label[data-n]').forEach(l => { l.style.display = !t || l.dataset.n.includes(t) ? '' : 'none'; }); }; setTimeout(() => q.focus(), 0); }
      pop.querySelector('[data-clear]').onclick = () => { sel = []; boxes.forEach(b => { b.checked = false; }); sync(); };
      pop.querySelector('[data-ok]').onclick = () => close(true);
      setTimeout(() => document.addEventListener('pointerdown', outside, true), 0);
    };
  }

  async function pageDaily(main) {
    const S = sup(), A = FR.d.myAccess || {}, f = FR.df, today = pkToday();
    const cur = cycleStart(today), cycles = [cur, cycleStart(addDays(cur, -1)), cycleStart(addDays(cycleStart(addDays(cur, -1)), -1))];
    if (!f.cycle) f.cycle = cur;
    const days = cycleDays(f.cycle), end = days[days.length - 1];
    main.innerHTML = '<p class="fr-hint">Loading…</p>';
    let people = await fvFetchAll(() => sb.from('fr_people').select('*').eq('status', 'active').not('profile_id', 'is', null).order('full_name').order('id'));
    const myRegions = S ? FR.d.regions : FR.d.regions.filter(r => (A.regions || []).includes(r.id));
    people = people.filter(p => (!f.regions.length || f.regions.includes(p.region_id)) && (!f.groups.length || f.groups.includes(p.group_id)) && (!f.q || (p.full_name + ' ' + (p.employee_id || '')).toLowerCase().includes(f.q.toLowerCase())));
    // v219: read in pages of 1000 (the database returns at most 1000 rows per request)
    let rd = null, error = null;
    try { rd = typeof fvFetchAll === 'function' ? await fvFetchAll(() => sb.from('fr_readings').select('*').gte('day', f.cycle).lte('day', end).order('day').order('id')) : ((await sb.from('fr_readings').select('*').gte('day', f.cycle).lte('day', end).limit(50000)).data); } catch (e) { error = e; }
    if (error) { main.innerHTML = `<div class="fr-card fr-empty">${notReady(error) ? 'Please run <b>migration_70.sql</b> first.' : h(em(error))}</div>`; return; }
    const by = {}; (rd || []).forEach(r => { by[r.person_id + '|' + r.day] = r; });
    // v122: weekly day off from the Roster (riders on the roster only); read-only, and nothing breaks if it can't be read
    const offBy = {};
    try {
      const pids = people.map(p => p.profile_id).filter(Boolean);
      for (let i = 0; i < pids.length; i += 300) {
        const { data: ro } = await sb.from('roster_entries').select('rider_id, day_off, status').in('rider_id', pids.slice(i, i + 300));
        (ro || []).forEach(e => { if (e.status === 'removed' || !e.day_off) return; offBy[e.rider_id] = String(e.day_off).split(/[,;/]+/).map(x => x.trim().toLowerCase().slice(0, 3)).filter(Boolean); });
      }
    } catch (_e) {}
    const WD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const isOff = (p, d) => { const o = offBy[p.profile_id]; return !!(o && o.includes(WD[new Date(d + 'T12:00:00').getDay()])); };
    if (!document.getElementById('frd-css')) {
      const st = document.createElement('style'); st.id = 'frd-css';
      st.textContent = `.frd{border-collapse:separate;border-spacing:0}
        .frd th.frd-d,.frd td.frd-c{min-width:44px;width:44px;max-width:44px;text-align:center;padding:6px 2px;border-left:1px solid #e3e7f2;cursor:pointer;font-variant-numeric:tabular-nums}
        .frd th.frd-d{line-height:1.15} .frd th.frd-d small{display:block;font-size:10px;font-weight:600;opacity:.65;text-transform:none}
        .frd thead th.frd-d.today{background:#1E2A6E!important;color:#fff!important;border-radius:8px 8px 0 0;opacity:1!important} .frd th.frd-d.today small{opacity:.9}
        .frd th.frd-name,.frd td.frd-name{text-align:left!important;white-space:nowrap;min-width:170px}
        .frd th.frd-num,.frd td.frd-num{text-align:center!important;width:78px;min-width:78px;padding-left:6px;padding-right:6px} .frd td.frd-c.today{box-shadow:inset 0 0 0 2px #1E2A6E}
        .frd td.frd-c.miss{background:#fdeceb;color:#c0392b} .frd td.frd-c.half{background:#fff3df;color:#9a5b00} .frd td.frd-c.chk{background:#fff3df;color:#9a5b00;font-weight:700}
        .frd td.frd-c.ok{background:#eef7f1;color:#14532d;font-weight:600} .frd td.frd-c.off{background:#e6e9f2;color:#6a7397;font-size:11px;font-weight:700;letter-spacing:.3px}
        .frd td.frd-c.offrd{background:#e6e9f2;color:#14532d;font-weight:600}
        .frd td.frd-c:hover{filter:brightness(.95)}
        .frd-key{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 10px;font-size:12.5px} .frd-key span{display:inline-flex;align-items:center;gap:6px} .frd-key i{display:inline-block;width:22px;height:16px;border-radius:4px;border:1px solid rgba(0,0,0,.08)}
        .frd-key .ok{background:#eef7f1}.frd-key .miss{background:#fdeceb}.frd-key .half{background:#fff3df}.frd-key .off{background:#e6e9f2}.frd-key .today{background:#1E2A6E}
        html.fh-dark .frd-key .ok{background:rgba(52,210,123,.30)}html.fh-dark .frd-key .miss{background:rgba(229,72,77,.40)}html.fh-dark .frd-key .half{background:rgba(224,178,59,.40)}html.fh-dark .frd-key .off{background:#0b1030}html.fh-dark .frd-key .today{background:#E0B23B}
        html.fh-dark .frd th.frd-d,html.fh-dark .frd td.frd-c{border-left-color:#2a3470}
        html.fh-dark .frd thead th.frd-d.today{background:#E0B23B!important;color:#151C3F!important} html.fh-dark .frd td.frd-c.today{box-shadow:inset 0 0 0 2px #E0B23B}
        html.fh-dark .frd td.frd-c.miss{background:rgba(229,72,77,.20);color:#ffb3b3} html.fh-dark .frd td.frd-c.half,html.fh-dark .frd td.frd-c.chk{background:rgba(224,178,59,.20);color:#ffd88a}
        html.fh-dark .frd td.frd-c.ok{background:rgba(52,210,123,.14);color:#a8f0c6} html.fh-dark .frd td.frd-c.off{background:#070b22;color:#6f79a8} html.fh-dark .frd td.frd-c.offrd{background:#070b22;color:#a8f0c6}
        html.fh-dark .frd td.frd-c:hover{filter:brightness(1.25)}
        html.fh-dark .frd-key i{border-color:rgba(255,255,255,.12)}
        .frd-c.gapx,.frd-c.mtr{position:relative;box-shadow:inset 0 0 0 2px #7c4dff} .frd-c.mtr{box-shadow:inset 0 0 0 2px #0e8f8f} .frd-c .frd-gap{position:absolute;top:0;right:1px;font-style:normal;font-size:9px;line-height:1}
        .frd-key .gapx{background:#f1ebff;border:2px solid #7c4dff!important;font-style:normal;font-size:10px;display:inline-flex!important;align-items:center;justify-content:center}
        html.fh-dark .frd-c.gapx{box-shadow:inset 0 0 0 2px #b39dff} html.fh-dark .frd-key .gapx{background:#2a1f55}`;
      document.head.appendChild(st);
    }
    const checksAll = (rd || []).filter(r => r.status === 'check');
    const checks = checksAll.filter((r) => !String(r.check_note || '').startsWith('🔧'));   // v240: meter changes are decided in Correction requests
    const pById = {}; people.forEach(p => { pById[p.id] = p; });
    const canEnter = (p) => S || (A.can_enter && (A.regions || []).includes(p.region_id) && (!(A.groups || []).length || A.groups.includes(p.group_id)));
    const canReview = S || A.can_review;
    const shown = days.filter(d => d <= today);
    // v238: overnight km (last Closing → this Opening) above the vehicle's overnight limit (60) — shown, never blocked
    const gapLim = (p) => { const v = (FR.d.vehicles || []).find((x) => x.id === p.vehicle_type_id); return v && v.max_gap_km != null ? +v.max_gap_km : 60; };
    const gapOf = (p, d) => { const r = by[p.id + '|' + d]; if (!r || r.opening == null) return null; for (let i = days.indexOf(d) - 1; i >= 0; i--) { const q = by[p.id + '|' + days[i]]; if (q && (q.closing != null || q.opening != null)) return { km: r.opening - (q.closing != null ? q.closing : q.opening), from: days[i] }; } return null; };
    const gapMark = (p, d) => { const rr = by[p.id + '|' + d]; if (rr && (rr.meter_change || String(rr.check_note || '').startsWith('🔧'))) return { cls: ' mtr', tip: ' · 🔧 meter changed (new meter)', ic: '<i class="frd-gap">🔧</i>' }; const g = gapOf(p, d), L = gapLim(p); return g && g.km > L ? { cls: ' gapx', tip: ` · 🌙 overnight ${num(g.km)} km since ${fmtDay(g.from)} (limit ${num(L)})`, ic: `<i class="frd-gap">🌙</i>` } : { cls: '', tip: '', ic: '' }; };
    const cell = (p, d) => {
      const r = by[p.id + '|' + d], off = isOff(p, d), tc = d === today ? ' today' : '', dl = fmtDay(d);
      const gm = gapMark(p, d);
      if (!r || r.opening == null) {
        if (off) return `<td class="frd-c off${tc}" data-cell="${h(p.id)}|${d}" title="${h(dl)} · day off (Roster)">Off</td>`;
        if (d === today) return `<td class="frd-c${tc}" data-cell="${h(p.id)}|${d}" title="${h(dl)} · today, nothing yet">–</td>`;
        return `<td class="frd-c miss${tc}" data-cell="${h(p.id)}|${d}" title="${h(dl)} · missing">✕</td>`;
      }
      if (r.closing == null) return `<td class="frd-c ${r.status === 'check' ? 'chk' : 'half'}${tc}${gm.cls}" data-cell="${h(p.id)}|${d}" title="${h(dl)} · Opening ${num(r.opening)} · no Closing${off ? ' · day off (Roster)' : ''}${h(gm.tip)}">${r.status === 'check' ? '⚠' : '½'}${gm.ic}</td>`;
      return `<td class="frd-c ${r.status === 'check' ? 'chk' : off ? 'offrd' : 'ok'}${tc}${gm.cls}" data-cell="${h(p.id)}|${d}" title="${h(dl)} · ${num(r.opening)} → ${num(r.closing)}${off ? ' · worked on day off' : ''}${h(gm.tip)}">${r.status === 'check' ? '⚠ ' : ''}${num(r.closing - r.opening)}${gm.ic}</td>`;
    };
    const tot = (p) => shown.reduce((t, d) => { const r = by[p.id + '|' + d]; return t + (r && r.opening != null && r.closing != null ? r.closing - r.opening : 0); }, 0);
    const miss = (p) => shown.filter(d => d < today && !isOff(p, d) && !(by[p.id + '|' + d] && by[p.id + '|' + d].closing != null)).length;   // a day off is not missing
    main.innerHTML = `<p class="fv-sub">Daily KM per rider (Closing − Opening). Click a day to see the readings${S || A.can_enter ? ' or fix them' : ''}.</p>
      <div class="frd-key"><span><i class="sw ok"></i>KM done</span><span><i class="sw miss"></i>✕ Missing</span><span><i class="sw half"></i>½ No Closing · ⚠ Waiting for a check</span><span><i class="sw off"></i>Off = day off in the Roster (not counted as missing)</span><span><i class="sw today"></i>Today</span><span><i class="sw gapx">🌙</i>Overnight more than 60 KM (personal use — for information, saved without approval)</span></div>
      ${checks.length && canReview ? `<div class="fr-card frd-checks" style="border-color:#f3d9a8"><h4>⚠ Waiting for a check (${checks.length})</h4><p class="fr-hint" style="margin:0 0 8px">These readings were stopped for a check because the KM of one day is above the daily limit (or the reading looks wrong). The rider typed a reason. <b>Approve</b> if the KM is correct — it is then counted. <b>Clear</b> if it is a typing mistake — the rider types that reading again.${isSuperAdmin() ? ' <b>If a row says “Correction asked”, decide that correction first</b> (Correction requests button): approving it changes the reading and ends the check by itself.' : ''}</p><div class="fr-tb" style="margin:0 0 8px"><label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="ck-all"> Select all</label><span style="flex:1"></span><button class="fv-btn" id="ck-ok" type="button" disabled>Approve selected</button></div><div class="fr-wrap"><table class="fv-table"><thead><tr><th style="width:28px"></th><th>Rider</th><th>Day</th><th class="fr-n">Opening</th><th class="fr-n">Closing</th><th class="fr-n">KM</th><th>Sent</th><th>Problem and reason</th><th></th></tr></thead><tbody>
        ${checks.map(r => { const p = pById[r.person_id] || {}; return `<tr data-fx="1" data-fr="${h(p.region_id || '')}" data-fd="${h(r.day)}" data-fk="${h(r.check_kind || '')}" data-fw="nocorr"><td><input type="checkbox" data-ck="${h(r.id)}"></td><td>${h(p.full_name || '')}<div class="fr-hint" style="margin:0">${h(p.employee_id || 'no Employee ID')}${p.region_id ? ' · ' + h(nm(FR.d.regions, p.region_id)) : ''}</div></td><td>${h(fmtDay(r.day))}</td><td class="fr-n">${num(r.opening)}</td><td class="fr-n">${num(r.closing)}</td><td class="fr-n"><b style="color:#b3261e">${r.opening != null && r.closing != null ? num(r.closing - r.opening) : '–'}</b></td><td style="white-space:nowrap;font-size:12px">${r.updated_at ? h(new Date(r.updated_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) : '—'}${r.entered_by && r.entered_by !== p.profile_id ? `<div class="fr-hint" style="margin:0" data-eby="${h(r.entered_by)}">by staff</div>` : '<div class="fr-hint" style="margin:0">by the rider</div>'}</td><td style="max-width:360px">${h(r.check_note || '')}${r.open_photo ? ' ' + photoA(r.open_photo, 'picture') : ''}${r.close_photo ? ' ' + photoA(r.close_photo, 'picture') : ''}</td><td style="white-space:nowrap;text-align:right"><span class="fr-tag-also" data-chktag="${h(r.person_id + '|' + r.day + '|' + r.check_kind)}" hidden>⚠ also has a correction request</span> <button class="fv-btn ghost" type="button" data-mon="${h(r.person_id + '|' + r.day)}" title="See this rider's whole month">📅 Month</button> <button class="fv-btn" data-ok="${h(r.id)}" type="button">Approve</button> <button class="fv-btn ghost" data-no="${h(r.id)}" type="button" style="color:#c0392b">Clear</button></td></tr>`; }).join('')}
        </tbody></table></div></div>` : ''}
      <div class="fr-tb frd-tb stuck">
        <select id="d-c">${cycles.map(c => `<option value="${c}"${c === f.cycle ? ' selected' : ''}>${h(cycLabel(c))}</option>`).join('')}</select>
        <span id="d-r"></span>
        <span id="d-g"></span>
        <input id="d-q" placeholder="Search name / ID" value="${h(f.q)}">
        <span class="frd-cnt" id="d-cnt"></span>
        <span style="flex:1"></span>${isSuperAdmin() ? '<button class="fv-btn ghost" id="d-del" type="button" style="color:#b3261e">🗑 Delete readings…</button>' : ''}<button class="fv-btn ghost" id="d-csv" type="button">Download (CSV)</button>
      </div>
      <div class="fr-wrap frd-scroll"><table class="fv-table frd" style="font-size:12px"><thead><tr><th class="frd-name">Rider</th><th class="frd-num">KM</th><th class="frd-num">Missing</th>${shown.map(d => `<th class="frd-d${d === today ? ' today' : ''}" title="${h(fmtDay(d))}"><small>${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(d + 'T12:00:00').getDay()]}</small>${d.slice(8)}</th>`).join('')}</tr></thead><tbody>
      ${people.map(p => `<tr><td class="frd-name">${h(p.full_name)}<div class="fr-hint" style="margin:0">${h(p.employee_id || '')} · ${h(nm(FR.d.regions, p.region_id))}</div></td><td class="frd-num"><b>${num(tot(p))}</b></td><td class="frd-num">${miss(p) ? `<span class="fr-pill r">${miss(p)}</span>` : '0'}</td>${shown.map(d => cell(p, d)).join('')}</tr>`).join('') || `<tr><td colspan="${3 + shown.length}" class="fr-empty">No riders with a login in this selection.</td></tr>`}
      </tbody></table></div>
      <p class="fr-hint">People without a login (couriers etc.) are entered monthly on the "Monthly entry" page.</p>`;
    const redraw = () => pageDaily(main);
    main.querySelector('#d-c').onchange = (e) => { f.cycle = e.target.value; redraw(); };
    msel(main.querySelector('#d-r'), 'All my regions', 'regions', myRegions, f.regions, (v) => { f.regions = v; redraw(); });
    msel(main.querySelector('#d-g'), 'All groups', 'groups', FR.d.groups || [], f.groups, (v) => { f.groups = v; redraw(); });
    let tq; main.querySelector('#d-q').oninput = (e) => { clearTimeout(tq); tq = setTimeout(() => { f.q = e.target.value; redraw(); }, 400); };
    main.querySelector('#d-csv').onclick = () => {
      const out = []; people.forEach(p => shown.forEach(d => { const r = by[p.id + '|' + d] || {}; out.push({ Rider: p.full_name, 'Employee ID': p.employee_id || '', Region: nm(FR.d.regions, p.region_id), Group: nm(FR.d.groups, p.group_id), Day: d, Opening: r.opening == null ? '' : r.opening, Closing: r.closing == null ? '' : r.closing, KM: r.opening != null && r.closing != null ? r.closing - r.opening : '', Status: r.status === 'check' ? 'Waiting for check' : (r.opening == null ? 'Missing' : 'OK') }); }));
      downloadCSV('fuel-daily-' + f.cycle + '.csv', toCSV(out));
    };
    // v221: Super Admin — pick many readings, then delete them in one go
    const DS = { on: false, sel: new Map() };
    if (!document.getElementById('frdel-css')) { const st = document.createElement('style'); st.id = 'frdel-css';
      st.textContent = `.frd.frdel-on td.frd-c.has{cursor:copy;outline:1px dashed #e98b84;outline-offset:-3px}.frd.frdel-on td.frd-c:not(.has){opacity:.35;cursor:not-allowed}
        .frd td.frd-c.frdel-pick{background:#d93025!important;color:#fff!important;outline:2px solid #8c1d18!important;outline-offset:-2px;position:relative}
        .frd td.frd-c.frdel-pick::after{content:'✓';position:absolute;top:0;right:2px;font-size:9px;font-weight:800}
        .frdel-bar{position:sticky;top:6px;z-index:30;display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 12px;margin:0 0 10px;border-radius:12px;border:1.5px solid #e98b84;border-left:5px solid #d93025;background:#fff4f3;color:#7a1f19;box-shadow:0 8px 20px rgba(140,29,24,.12)}
        .frdel-bar b{font-size:14px}.frdel-bar .sp{flex:1}
        html.fh-dark .frdel-bar{background:#3a1a1c;border-color:#7a2f2a;color:#ffcdc7}`; document.head.appendChild(st); }
    const tbl = main.querySelector('table.frd');
    const delBtn = main.querySelector('#d-del');
    const barHtml = () => `<span>🗑 <b>${DS.sel.size}</b> reading(s) picked — click days to pick or unpick. Tip: click a rider's name to pick all his readings shown.</span><span class="sp"></span>
      <button class="fv-btn ghost" type="button" data-dx="clear">Unpick all</button><button class="fv-btn ghost" type="button" data-dx="cancel">Cancel</button>
      <button class="fv-btn" type="button" data-dx="go" style="background:#b3261e;border-color:#b3261e;color:#fff" ${DS.sel.size ? '' : 'disabled'}>Delete ${DS.sel.size || ''} selected…</button>`;
    // v233: how many riders are on the page (with the region / group / search filters) and how many are picked
    const cntPaint = () => {
      const el = main.querySelector('#d-cnt'); if (!el) return;
      const fl = [f.regions.length ? f.regions.length + ' region' + (f.regions.length > 1 ? 's' : '') : '', f.groups.length ? f.groups.length + ' group' + (f.groups.length > 1 ? 's' : '') : '', f.q ? '“' + f.q + '”' : ''].filter(Boolean).join(' · ');
      const pickR = new Set([...DS.sel.values()].map((x) => x.pid)).size;
      el.innerHTML = `👥 <b>${people.length}</b> rider${people.length === 1 ? '' : 's'}${fl ? ` <small>(${h(fl)})</small>` : ''}${DS.on && DS.sel.size ? ` · <span class="pk">✓ ${DS.sel.size} reading${DS.sel.size === 1 ? '' : 's'} of ${pickR} rider${pickR === 1 ? '' : 's'} selected</span>` : ''}`;
    };
    const paintBar = () => {
      cntPaint();
      let bar = main.querySelector('.frdel-bar');
      if (!DS.on) { if (bar) bar.remove(); tbl && tbl.classList.remove('frdel-on'); main.querySelectorAll('.frdel-pick').forEach(x => x.classList.remove('frdel-pick')); return; }
      if (!bar) { bar = document.createElement('div'); bar.className = 'frdel-bar'; const w = main.querySelector('.fr-wrap table.frd') ? main.querySelector('.fr-wrap table.frd').closest('.fr-wrap') : null; (w || main).before(bar); }
      bar.innerHTML = barHtml(); tbl && tbl.classList.add('frdel-on');
      bar.querySelectorAll('[data-dx]').forEach(b => b.onclick = async () => {
        const a = b.dataset.dx;
        if (a === 'cancel') { DS.on = false; DS.sel.clear(); paintBar(); return; }
        if (a === 'clear') { DS.sel.clear(); main.querySelectorAll('.frdel-pick').forEach(x => x.classList.remove('frdel-pick')); paintBar(); return; }
        const list = [...DS.sel.values()].sort((x, y) => (x.name + x.day).localeCompare(y.name + y.day));
        const ok = await fhReview({ title: `Delete ${list.length} reading(s) permanently?`, intro: `${new Set(list.map(x => x.pid)).size} rider(s). These days show as missing again. The fuel log keeps the old numbers and your reason.`,
          rows: list.slice(0, 60).map(x => ({ what: `${x.name} · ${fmtDay(x.day)}`, old: `${x.o} → ${x.c}${x.km !== '' ? ' (' + x.km + ' KM)' : ''}`, now: 'Deleted', kind: 'del' })).concat(list.length > 60 ? [{ what: `… and ${list.length - 60} more`, old: '', now: 'Deleted', kind: 'del' }] : []), ok: `Yes, delete ${list.length}` });
        if (!ok) return;
        const why = (prompt('Reason (kept in the fuel log):', 'Test entries') || '').trim(); if (!why) { say('A reason is needed'); return; }
        b.disabled = true;
        const res = await rpc('fr_readings_delete', { p_ids: list.map(x => String(x.id)), p_reason: why }, null);
        if (!res.ok) { b.disabled = false; return; }
        say(`${res.data} reading(s) deleted`); redraw();
      });
    };
    const pickCell = (td, force) => {
      const [pid, d] = td.dataset.cell.split('|'), r = by[pid + '|' + d];
      if (!r || r.id == null || (r.opening == null && r.closing == null)) return;
      const k = String(r.id), on = force != null ? force : !DS.sel.has(k);
      if (on) { const p = pById[pid] || {}; DS.sel.set(k, { id: r.id, pid, day: d, name: p.full_name || '', o: r.opening == null ? '–' : num(r.opening), c: r.closing == null ? '–' : num(r.closing), km: r.opening != null && r.closing != null ? num(r.closing - r.opening) : '' }); }
      else DS.sel.delete(k);
      td.classList.toggle('frdel-pick', on);
    };
    if (tbl) tbl.querySelectorAll('td.frd-c[data-cell]').forEach(td => { const [pid, d] = td.dataset.cell.split('|'), r = by[pid + '|' + d]; if (r && r.id != null && (r.opening != null || r.closing != null)) td.classList.add('has'); });
    if (delBtn) delBtn.onclick = () => { DS.on = !DS.on; if (!DS.on) DS.sel.clear(); paintBar(); if (DS.on) say('Click the days you want to delete'); };
    if (tbl) tbl.querySelectorAll('td.frd-name').forEach(td => td.addEventListener('click', () => {
      if (!DS.on) return; const tr = td.closest('tr'); const cells = [...tr.querySelectorAll('td.frd-c.has')]; const allOn = cells.length && cells.every(c => c.classList.contains('frdel-pick'));
      cells.forEach(c => pickCell(c, !allOn)); paintBar();
    }));
    main.querySelectorAll('[data-cell]').forEach(td => td.onclick = () => {
      if (DS.on) { pickCell(td); paintBar(); return; }
      const [pid, d] = td.dataset.cell.split('|'), p = pById[pid], r = by[pid + '|' + d] || {};
      if (canEnter(p)) readingModal(pid, d, Object.assign({}, r), redraw, p.full_name + ' · ' + (p.employee_id || ''));
      else openModal(`<h2>${h(p.full_name)} — ${h(fmtDay(d))}</h2><p>Opening: <b>${num(r.opening) || '–'}</b><br>Closing: <b>${num(r.closing) || '–'}</b>${r.opening != null && r.closing != null ? `<br>KM: <b>${num(r.closing - r.opening)}</b>` : ''}</p>${r.open_photo ? `<p>${photoA(r.open_photo, 'Opening picture')}</p>` : ''}${r.close_photo ? `<p>${photoA(r.close_photo, 'Closing picture')}</p>` : ''}${r.check_note ? `<p class="hint">${h(r.check_note)}</p>` : ''}`);
    });
    if (checks.length && canReview) {
      const boxes = [...main.querySelectorAll('[data-ck]')], ok = main.querySelector('#ck-ok');
      const sel = () => boxes.filter(c => c.checked).map(c => c.dataset.ck);
      const upd = () => { const n = sel().length; ok.disabled = !n; ok.textContent = `Approve selected${n ? ' (' + n + ')' : ''}`; };
      boxes.forEach(c => c.onchange = upd);
      main.querySelector('#ck-all').onchange = (e) => { boxes.forEach(c => { c.checked = e.target.checked && !c.closest('tr').hidden; }); upd(); };   // v246: only the rows shown
      ok.onclick = async () => {
        let ids = sel(); if (!ids.length) return;
        const withC = ids.filter((id) => ckCorrOf(id));   // v245: leave readings with a correction request for the correction decision
        if (withC.length) { if (!confirm(`${withC.length} of the selected reading(s) also have a correction request — they are left out (decide the corrections first).\n\nApprove the other ${ids.length - withC.length}?`)) return; ids = ids.filter((id) => !ckCorrOf(id)); if (!ids.length) return; }
        const n = prompt(`Approve ${ids.length} reading(s)? Optional note:`, ''); if (n === null) return;
        let done = 0; for (const id of ids) { const { error } = await sb.rpc('fr_check_decide', { p_id: id, p_approve: true, p_note: n }); if (!error) done++; }
        say(`${done} approved${done < ids.length ? ', ' + (ids.length - done) + ' could not be changed' : ''}`); redraw();
      };
    }
    main.querySelectorAll('[data-ok]').forEach(b => b.onclick = async () => { const cc = ckCorrOf(b.dataset.ok); if (cc && !confirm(`This reading also has a correction request (${num(cc.old_value)} → ${num(cc.new_value)}).\n\nBetter: decide the correction first (Correction requests) — approving it changes the reading and ends this check.\n\nPress OK to approve the reading as it is now (${num(cc.old_value)}); the correction request will still wait.`)) return; const n = prompt('Note (optional):', ''); if (n === null) return; if ((await rpc('fr_check_decide', { p_id: b.dataset.ok, p_approve: true, p_note: n }, 'Approved')).ok) redraw(); });
    main.querySelectorAll('[data-no]').forEach(b => b.onclick = async () => { const cc = ckCorrOf(b.dataset.no); if (cc && !confirm(`This reading also has a correction request (${num(cc.old_value)} → ${num(cc.new_value)}).\n\nBetter: approve or reject that correction instead.\n\nPress OK to clear the reading anyway — the rider will type it again.`)) return; const n = prompt('Why is it cleared? The rider will type it again.', ''); if (n === null) return; if ((await rpc('fr_check_decide', { p_id: b.dataset.no, p_approve: false, p_note: n }, 'Cleared')).ok) redraw(); });
    // v233: the boxes below become buttons above the grid; each opens its list in a pop-up
    cntPaint();
    drBar(main, { corr: isSuperAdmin(), chk: canReview, uns: true });
    drAttach('chk', main.querySelector('.frd-checks'), checks.length);
    { const cc = DR.cards.chk || main.querySelector('.frd-checks'); if (cc) cc.__frf = frFilters('chk', cc, { kinds: [['open', 'Opening'], ['close', 'Closing']], flags: [['corr', '⚠ Has a correction request'], ['nocorr', 'No correction request']],
        unselect: (cbs) => { cbs.forEach((cb) => { cb.checked = false; cb.dispatchEvent(new Event('change')); }); } }); }   // v246
    // v240: mark checks whose reading also has a correction request waiting
    // v245: the tag says which correction, and Approve / Clear warn about it
    const ckCorr = {};
    // v247: who typed a reading that waits for a check (when it was not the rider)
    { const ids = [...new Set(checks.map((r) => r.entered_by).filter(Boolean))]; const el = () => [...((DR.cards.chk || main).querySelectorAll('[data-eby]'))];
      if (ids.length && el().length) (async () => { try { const { data } = await sb.from('profiles').select('id, full_name').in('id', ids); const nmB = {}; (data || []).forEach((x) => { nmB[x.id] = x.full_name; }); el().forEach((d) => { if (nmB[d.dataset.eby]) d.textContent = 'by ' + nmB[d.dataset.eby]; }); } catch (_e) {} })(); }
    if (checks.length) (async () => { try { const { data } = await sb.from('fr_corrections').select('person_id, day, kind, old_value, new_value').eq('status', 'pending').in('person_id', [...new Set(checks.map((r) => r.person_id))]); (data || []).forEach((c) => { ckCorr[c.person_id + '|' + c.day + '|' + c.kind] = c; }); const card = DR.cards.chk; if (card) card.querySelectorAll('[data-chktag]').forEach((t) => { const c = ckCorr[t.dataset.chktag]; if (c) { const tr0 = t.closest('tr'); if (tr0) tr0.dataset.fw = 'corr'; t.hidden = false; t.innerHTML = `⚠ Correction asked: ${num(c.old_value)} → <b>${num(c.new_value)}</b><br>decide the correction first`; t.title = 'The rider asked to change this same reading. Open Correction requests: approving the correction changes the reading and ends this check by itself; rejecting it leaves the check here.'; t.style.whiteSpace = 'normal'; t.style.textAlign = 'center'; t.style.borderRadius = '10px'; } }); if (card && card.__frf) card.__frf.apply(); } catch (_e) {} })();
    const ckFind = (id) => checks.find((r) => String(r.id) === String(id));
    const ckCorrOf = (id) => { const r = ckFind(id); return r ? ckCorr[r.person_id + '|' + r.day + '|' + r.check_kind] : null; };
    if (isSuperAdmin()) corrCard(main, redraw);   // v227: correction requests waiting for the Super Admin
    unsavedCard(main, f.cycle, end, by, pById, canEnter, redraw);   // v228: readings stopped and not saved
  }

  // v236/v245: "📅 Month" — the rider's whole cycle opens in its own pop-up on top
  if (!window.__frMonth) {
    window.__frMonth = true;
    document.addEventListener('click', async (e) => {
      const b = e.target.closest && e.target.closest('[data-mon]'); if (!b) return;
      e.preventDefault();
      // v245: the month opens in its own pop-up on top (the list underneath stays as it is)
      const [pid, day] = b.dataset.mon.split('|');
      const st = cycleStart(day), en = cycleEnd(st);
      document.querySelectorAll('.frm-ov').forEach((x) => x.remove());
      const row = document.createElement('div'); row.className = 'frm-ov';
      row.innerHTML = `<div class="frm-pop" role="dialog" aria-label="Rider's month"><button type="button" class="frm-x" aria-label="Close">✕</button><div class="frm-box">Loading the month…</div></div>`;
      document.body.appendChild(row);
      const closeMon = () => { row.remove(); document.removeEventListener('keydown', onKey, true); };
      const onKey = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); closeMon(); } };
      document.addEventListener('keydown', onKey, true);
      row.addEventListener('click', (ev) => { if (ev.target === row || ev.target.closest('.frm-x')) closeMon(); });
      window.__frmClose = closeMon;
      const [rd, us, pp] = await Promise.all([
        sb.from('fr_readings').select('*').eq('person_id', pid).gte('day', st).lte('day', en).order('day'),
        sb.from('fr_corrections').select('day, kind, old_value, new_value, status, reason').eq('person_id', pid).gte('day', st).lte('day', en),
        sb.from('fr_people').select('full_name, employee_id, vehicle_type_id').eq('id', pid).maybeSingle()]);
      const box = row.querySelector('.frm-box'); if (!box) return;
      if (rd.error) { box.textContent = 'Could not load: ' + rd.error.message; return; }
      const by = {}; (rd.data || []).forEach((r) => { by[r.day] = r; });
      const cor = {}; ((us && us.data) || []).forEach((c) => { (cor[c.day] = cor[c.day] || []).push(c); });
      if (!FR.d) { try { await load(); } catch (_e) {} }   // v248: opened from the 🩺 Data check before any fuel page
      const veh = pp && pp.data && FR.d ? (FR.d.vehicles || []).find((v) => v.id === pp.data.vehicle_type_id) : null;
      const max = veh && veh.max_km_day ? +veh.max_km_day : null;
      const today = pkToday(); let tot = 0, miss = 0;
      const days = cycleDays(st).filter((d) => d <= today);
      const cells = days.map((d) => {
        const r = by[d] || {}, km = r.opening != null && r.closing != null ? r.closing - r.opening : null; if (km != null) tot += km;
        const cls = d === day ? ' me' : r.status === 'check' ? ' chk' : r.opening == null && r.closing == null ? ' miss' : r.closing == null ? ' half' : max && km > max ? ' big' : '';
        if (r.opening == null && r.closing == null) miss++;
        const prevD = days.slice(0, days.indexOf(d)).reverse().find((x) => by[x] && (by[x].closing != null || by[x].opening != null));
        const isMeter = r.meter_change || String(r.check_note || '').startsWith('🔧');
        const gap = !isMeter && r.opening != null && prevD ? r.opening - (by[prevD].closing != null ? by[prevD].closing : by[prevD].opening) : null;
        const gapLimit = veh && veh.max_gap_km != null ? +veh.max_gap_km : 60;
        const cc = (cor[d] || []).map((c) => `${c.kind === 'open' ? 'O' : 'C'} ${num(c.old_value)}→${num(c.new_value)} (${c.status})`).join('; ');
        return `<div class="frm-d${cls}" title="${h(fmtDay(d))}${r.check_note ? ' — ' + h(r.check_note) : ''}${cc ? ' — corrections: ' + h(cc) : ''}"><small>${h(fmtDay(d))}</small><span>${r.opening != null ? num(r.opening) : '—'}</span><span>${r.closing != null ? num(r.closing) : '—'}</span><b>${km != null ? num(km) + ' km' : r.status === 'check' ? 'check' : r.opening == null ? 'missing' : '½'}</b>${isMeter ? '<em class="frm-gap" style="color:#0e8f8f">🔧 new meter</em>' : gap != null && gap > gapLimit ? `<em class="frm-gap" title="overnight km since the last reading">🌙 ${num(gap)} overnight</em>` : ''}${cc ? '<i>✎</i>' : ''}</div>`;
      }).join('');
      box.innerHTML = `<div class="frm-h"><b>${h(pp && pp.data ? pp.data.full_name : '')}</b> · ${h(cycLabel(st))} · <b>${num(tot)} km</b> so far · ${miss} day(s) missing${max ? ' · daily limit ' + num(max) + ' km' : ''} <span class="frm-k"><i class="me"></i>this day <i class="chk"></i>check <i class="big"></i>over limit <i class="miss"></i>missing</span></div><div class="frm-g">${cells}</div><div class="fr-hint" style="margin:6px 0 0">Each box: Opening · Closing · KM. ✎ = a correction was asked for that day (hover for details).</div>`;
      // v245: what is still waiting for this rider in this month
      const wait = [];
      (rd.data || []).filter((r) => r.status === 'check').forEach((r) => wait.push(`<li>⏳ <b>${h(fmtDay(r.day))}</b> ${r.check_kind === 'open' ? 'Opening' : 'Closing'} waiting for a check — ${h(r.check_note || '')}</li>`));
      ((us && us.data) || []).filter((c) => c.status === 'pending').forEach((c) => wait.push(`<li>✎ <b>${h(fmtDay(c.day))}</b> ${c.kind === 'meter' ? '🔧 Meter change' : c.kind === 'open' ? 'Opening' : 'Closing'} correction asked: ${num(c.old_value)} → <b>${num(c.new_value)}</b>${c.reason ? ' — ' + h(c.reason) : ''}</li>`));
      if (wait.length) box.insertAdjacentHTML('beforeend', `<div class="frm-w"><b>Still waiting for you</b><ul>${wait.join('')}</ul><div class="fr-hint" style="margin:0">Tip: decide the <b>correction</b> first — approving a correction for a reading that waits for a check also ends that check.</div></div>`);
    });
    const st = document.createElement('style');
    st.textContent = `.frm-ov{position:fixed;inset:0;z-index:100000;background:rgba(15,20,50,.45);display:flex;align-items:center;justify-content:center;padding:14px}
.frm-pop{position:relative;background:#f6f8fd;border-radius:16px;width:min(1100px,100%);max-height:88vh;overflow:auto;padding:16px 18px;box-shadow:0 20px 60px rgba(0,0,0,.3)}
.frm-x{position:absolute;top:8px;right:10px;border:0;background:transparent;font-size:20px;cursor:pointer;color:#1E2A6E;line-height:1;padding:4px 8px}
.frm-pop .frm-h{padding-right:34px}.frm-w{margin-top:12px;background:#fff;border:1px solid #e3e7f2;border-radius:10px;padding:8px 12px;font-size:12.5px}.frm-w ul{margin:6px 0;padding-left:18px}.frm-w li{margin:3px 0}
html.fh-dark .frm-pop{background:#11173d;color:#e8ebff}html.fh-dark .frm-x{color:#c9d2ff}html.fh-dark .frm-w{background:#1b2350;border-color:#2c3672}
.frm-row>td{background:#f6f8fd!important;padding:8px!important}.frm-box{font-size:12px}.frm-h{margin:0 0 8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.frm-k{margin-left:auto;display:inline-flex;gap:8px;align-items:center;font-size:11px;color:#5c6480}.frm-k i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:2px;vertical-align:-2px}
.frm-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px}.frm-d{position:relative;background:#fff;border:1px solid #e3e7f2;border-radius:8px;padding:5px 6px;display:flex;flex-direction:column;gap:1px;font-variant-numeric:tabular-nums}
.frm-gap{font-style:normal;font-size:10.5px;color:#6a3df0;font-weight:700}.frm-d small{color:#6a7397;font-size:10.5px}.frm-d span{font-size:11.5px;color:#33406e}.frm-d b{font-size:11.5px}.frm-d i{position:absolute;top:3px;right:5px;font-style:normal;color:#5b6fd6}
.frm-d.me,.frm-k i.me{outline:2px solid #1E2A6E;background:#eef1ff}.frm-d.chk,.frm-k i.chk{background:#fff3df}.frm-d.big,.frm-k i.big{background:#fdeceb}.frm-d.big b{color:#b3261e}.frm-d.miss,.frm-k i.miss{background:#f3f4f8;color:#9aa1b8}.frm-d.half{background:#fff8ec}
[data-mon].on{background:#1E2A6E!important;color:#fff!important}
html.fh-dark .frm-row>td{background:#11173d!important}html.fh-dark .frm-d{background:#1b2350;border-color:#2c3672}html.fh-dark .frm-d span{color:#c9d2ff}html.fh-dark .frm-d.me{background:#2a3580}`;
    document.head.appendChild(st);
  }

  // v233: buttons for "Correction requests", "Waiting for a check" and "Stopped — not saved".
  //   Something waiting → dark button with the count; nothing → plain button. Click → the list in a pop-up.
  //   After an Approve / Reject the page is drawn again and the open pop-up shows the new list (closes when empty).
  const DR = { open: null, cards: {}, n: {}, ready: {} };
  const DR_T = { corr: ['✎', 'Correction requests', 'No correction requests'], chk: ['⚠', 'Waiting for a check', 'Nothing waiting for a check'], uns: ['⛔', 'Stopped — not saved', 'No stopped readings'] };
  function drCss() {
    if (document.getElementById('frd-pend-css')) return;
    const st = document.createElement('style'); st.id = 'frd-pend-css';
    st.textContent = `.frd-pend{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
.frd-pb{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px;border-radius:999px;border:1px solid #d6dbec;background:#fff;color:#4a5578;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;transition:transform .15s,box-shadow .2s}
.frd-pb:hover{transform:translateY(-1px);box-shadow:0 4px 12px rgba(30,42,110,.12)}
.frd-pb.on{background:#1E2A6E;border-color:#1E2A6E;color:#fff;box-shadow:0 4px 12px rgba(30,42,110,.25)}
#main-content #frd-pend .frd-pb.on{background:#1E2A6E!important;border-color:#1E2A6E!important;color:#fff!important}
.frd-pb .n{min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:#e5484d;color:#fff;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}
.frd-pb.wait{opacity:.6;cursor:progress}
html.fh-dark .frd-pb{background:#1b2350;border-color:#2c3672;color:#c9d2ff}html.fh-dark .frd-pb.on{background:#5b6fd6;border-color:#5b6fd6;color:#fff}
.frd-pop .fr-card{margin:0;border:0!important;box-shadow:none!important;padding:0!important;background:transparent!important}
.frd-pop .fr-card>h4{display:none}
.fr-tag-also[hidden]{display:none!important}.fr-tag-also{display:inline-block;margin-top:3px;font-size:11px;font-weight:700;color:#8a4b00;background:#fff3df;border:1px solid #f3d29a;border-radius:999px;padding:1px 7px;white-space:nowrap}
#main-content .frd-tb.stuck{position:sticky;top:var(--frd-top,0px);z-index:7;background:rgba(246,248,253,.97);margin-left:-6px;margin-right:-6px;padding:8px 6px;border-radius:12px;box-shadow:0 6px 14px -10px rgba(30,42,110,.35)}
html.fh-dark #main-content .frd-tb.stuck{background:rgba(16,22,58,.97)}
#main-content .frd-scroll{max-height:var(--frd-max,calc(100vh - 220px));overflow:auto;overscroll-behavior:contain}
#main-content .frd-scroll thead th{position:sticky;top:0;z-index:4;background-color:#1E2A6E}
#main-content .frd-scroll th.frd-name{left:0;z-index:5} #main-content .frd-scroll td.frd-name{position:sticky;left:0;z-index:2;background:#fff;box-shadow:2px 0 4px -2px rgba(30,42,110,.18)}
html.fh-dark #main-content .frd-scroll td.frd-name{background:#141b44}
@media (max-width:700px){#main-content .frd-tb.stuck{position:static;box-shadow:none;background:transparent;margin:0;padding:0}}
.frd-cnt{display:inline-flex;align-items:center;gap:4px;height:34px;padding:0 12px;border-radius:999px;background:#eef1fb;color:#1E2A6E;font-size:13px;white-space:nowrap}
.frd-cnt small{opacity:.7}.frd-cnt .pk{color:#b3261e;font-weight:700}
html.fh-dark .frd-cnt{background:#1d2558;color:#d6dcff}html.fh-dark .frd-cnt .pk{color:#ff8a80}`;
    document.head.appendChild(st);
  }
  function drBar(main, show) {
    drCss();
    // the filter row sticks just under the page title bar (which itself stays on top while scrolling)
    const setTop = () => { const t = document.querySelector('#app-shell .topbar, .main-area .topbar'); if (!t) return; const cs = getComputedStyle(t); const v = /sticky|fixed/.test(cs.position) ? t.offsetHeight + (parseFloat(cs.top) || 0) : 0; main.style.setProperty('--frd-top', v + 'px');
      // v236: the rider grid scrolls inside itself so its heading row (dates) stays visible; it fits the screen under the title bar + filter row
      const tb = main.querySelector('.frd-tb'); const tbH = tb && getComputedStyle(tb).position === 'sticky' ? tb.offsetHeight + 8 : 0;
      main.style.setProperty('--frd-max', Math.max(320, window.innerHeight - v - tbH - 24) + 'px'); };
    if (!window.__frdResize) { window.__frdResize = true; window.addEventListener('resize', () => { const m = document.getElementById('main-content'); if (m && m.querySelector('.frd-tb')) { const t = document.querySelector('#app-shell .topbar, .main-area .topbar'); const v = t ? t.offsetHeight : 0; const tb = m.querySelector('.frd-tb'); m.style.setProperty('--frd-max', Math.max(320, window.innerHeight - v - (tb && getComputedStyle(tb).position === 'sticky' ? tb.offsetHeight + 8 : 0) - 24) + 'px'); } }); }
    setTop(); if (!window.__frdTopRO && window.ResizeObserver) { const t = document.querySelector('#app-shell .topbar, .main-area .topbar'); if (t) { window.__frdTopRO = new ResizeObserver(() => { const m = document.getElementById('main-content'); if (m && m.querySelector('.frd-tb')) setTop(); }); window.__frdTopRO.observe(t); } }
    DR.cards = {}; DR.n = {}; DR.ready = {}; DR.show = show;
    const bar = document.createElement('div'); bar.className = 'frd-pend'; bar.id = 'frd-pend';
    bar.innerHTML = Object.keys(DR_T).filter((k) => show[k]).map((k) => `<button type="button" class="frd-pb wait" data-dr="${k}" title="Loading…">${DR_T[k][0]} ${DR_T[k][1]}</button>`).join('');
    const key = main.querySelector('.frd-key'); if (key) key.after(bar); else main.prepend(bar);
    bar.querySelectorAll('[data-dr]').forEach((b) => (b.onclick = () => drOpen(b.dataset.dr)));
  }
  function drPaint(k) {
    const b = document.querySelector(`#frd-pend [data-dr="${k}"]`); if (!b) return;
    const n = DR.n[k] || 0, T = DR_T[k];
    b.classList.remove('wait'); b.classList.toggle('on', n > 0);
    b.innerHTML = n > 0 ? `${T[0]} ${T[1]} <span class="n">${n}</span>` : `✓ ${T[2]}`;
    b.title = n > 0 ? `${n} waiting — click to see and act on them` : 'Nothing waiting';
  }
  // a card (already wired with its buttons) is kept off the page and shown in the pop-up
  function drAttach(k, el, n) {
    if (el && el.parentNode) el.remove();
    DR.cards[k] = el || null; DR.n[k] = el ? n : 0; DR.ready[k] = true;
    drPaint(k);
    const m = document.querySelector('#active-modal .frd-pop');
    if (DR.open === k && m) {
      if (!el || !n) { DR.open = null; closeModal(); say('All done — nothing left in "' + DR_T[k][1] + '"'); }
      else { const body = m.querySelector('.frd-body'); body.innerHTML = ''; body.appendChild(el); m.querySelector('.frd-pcnt').textContent = n; }
    }
  }
  function drOpen(k) {
    if (!DR.ready[k]) { say('Still loading — try again in a moment'); return; }
    const el = DR.cards[k], n = DR.n[k] || 0;
    if (!el || !n) { say(DR_T[k][2]); return; }
    DR.open = k;
    openModal(`<div class="frd-pop"><h2 style="margin-top:0">${DR_T[k][0]} ${DR_T[k][1]} (<span class="frd-pcnt">${n}</span>)</h2><div class="frd-body"></div></div>`);
    const md = document.querySelector('#active-modal .modal'); if (md) md.style.maxWidth = 'min(1200px,96vw)';
    document.querySelector('#active-modal .frd-body').appendChild(el);
    // forget which pop-up was open once it is closed
    const ov = document.getElementById('active-modal');
    if (ov) new MutationObserver((_m, obs) => { if (!document.body.contains(ov)) { if (DR.open === k && !document.querySelector('#active-modal .frd-pop')) DR.open = null; obs.disconnect(); } }).observe(document.body, { childList: true });
  }

  // v228: staff — readings that were stopped (above a limit) and NOT saved, while that reading is still missing
  async function unsavedCard(main, from, to, by, pById, canEnter, redraw) {
    let list = [];
    try { const { data, error } = await sb.from('fr_unsaved').select('*').gte('day', from).lte('day', to).order('tried_at', { ascending: false }).limit(1000); if (error) { drAttach('uns', null, 0); return; } list = data || []; } catch (_e) { drAttach('uns', null, 0); return; }
    const seen = new Set();
    list = list.filter((u) => { const p = pById[u.person_id]; if (!p) return false; const r = by[u.person_id + '|' + u.day] || {}; if ((u.kind === 'open' ? r.opening : r.closing) != null) return false; const k = u.person_id + '|' + u.day + '|' + u.kind; if (seen.has(k)) return false; seen.add(k); return true; });
    list = list.filter((u) => !u.seen_at);   // v236: "✓ Mark read" hides a line (migration_116)
    if (!list.length) { drAttach('uns', null, 0); return; }
    // riders' mobile numbers for WhatsApp
    const phone = {};
    try { const pids = [...new Set(list.map((u) => (pById[u.person_id] || {}).profile_id).filter(Boolean))]; if (pids.length) { const { data } = await sb.from('profiles').select('id, phone').in('id', pids); (data || []).forEach((x) => { phone[x.id] = x.phone; }); } } catch (_e) {}
    const waNum = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.length === 11 && d[0] === '0' ? '92' + d.slice(1) : d.length === 10 && d[0] === '3' ? '92' + d : d.length >= 11 ? d : ''; };
    const back = FR.d.settings.back_days == null ? 2 : FR.d.settings.back_days;
    const waText = (u, p) => `Assalam o Alaikum ${p.full_name || ''},\nFieldHub: aap ki ${fmtDay(u.day)} ki ${u.kind === 'open' ? 'Opening' : 'Closing'} reading ${num(u.value)} SAVE NAHI HUI (${String(u.problem || 'limit se zyada').split('\n')[0]}).\nBarah-e-karam app mein My Fuel Readings khol kar sahi reading dobara likhein. Agar reading bilkul theek hai to wajah likh kar "Send for check" dabayein.\nShukriya.`;
    const sel = new Set();
    const host = document.createElement('div'); host.className = 'fr-card'; host.style.borderColor = '#f1b3ad'; host.id = 'fr-unsaved';
    const markRead = async (ids) => {
      if (!ids.length) return;
      const { data, error } = await sb.rpc('fr_unsaved_seen', { p_ids: ids.map((x) => +x || x) });
      if (error) { say(/fr_unsaved_seen|function/i.test(error.message || '') ? 'Please run migration_116.sql in Supabase first.' : errText(error)); return; }
      say((data || ids.length) + ' marked as read'); redraw();
    };
    const paint = () => {
      host.innerHTML = `<h4>⚠ Stopped — not saved (${list.length})</h4><p class="fr-hint" style="margin:0 0 8px">These riders typed a reading above the limit and did <b>not</b> send it for a check, so nothing was saved and the day is still missing. Send the rider a <b>💬 WhatsApp</b> message (ready-made text) — he can type it again within the last ${back} days${canEnter ? ', or click <b>Enter</b> to type the right reading yourself' : ''}. <b>✓ Mark read</b> takes a line off this list (it also goes away by itself once the reading is saved).</p>
      <div class="fr-tb" style="margin:0 0 8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="uns-all" ${sel.size && sel.size === list.length ? 'checked' : ''}> Select all</label>
        <button class="fv-btn" type="button" id="uns-read" ${sel.size ? '' : 'disabled'}>✓ Mark selected as read${sel.size ? ' (' + sel.size + ')' : ''}</button></div>
      <div class="fr-wrap"><table class="fv-table"><thead><tr><th></th><th>Rider</th><th>Day</th><th>Reading</th><th class="fr-n">Typed</th><th>Problem</th><th>When</th><th></th></tr></thead><tbody>
      ${list.map((u) => { const p = pById[u.person_id]; const wn = waNum(phone[p.profile_id]); return `<tr data-fx="1" data-fr="${h(p.region_id || '')}" data-fd="${h(u.day)}" data-fk="${h(u.kind)}" data-fw="${wn ? 'wa' : 'nowa'}"><td><input type="checkbox" data-us="${h(u.id)}" ${sel.has(String(u.id)) ? 'checked' : ''}></td><td>${h(p.full_name || '')}<div class="fr-hint" style="margin:0">${h(p.employee_id || '')}${p.region_id ? ' · ' + h(nm(FR.d.regions, p.region_id)) : ''}</div></td><td>${h(fmtDay(u.day))}</td><td>${u.kind === 'open' ? 'Opening' : 'Closing'}</td><td class="fr-n"><b style="color:#b3261e">${num(u.value)}</b></td><td style="max-width:300px">${h(u.problem || '')}</td><td>${h(new Date(u.tried_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</td>
        <td style="white-space:nowrap">${wn ? `<a class="fv-btn ghost" style="color:#128c4a;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${wn}?text=${encodeURIComponent(waText(u, p))}" title="Open WhatsApp with a ready-made message">💬 WhatsApp</a>` : '<span class="fr-hint" title="No mobile number on his login">no number</span>'} <button class="fv-btn ghost" type="button" data-mon="${h(u.person_id + '|' + u.day)}">📅 Month</button> ${canEnter(p) ? `<button class="fv-btn ghost" type="button" data-unen="${h(u.person_id + '|' + u.day)}">Enter</button>` : ''} <button class="fv-btn" type="button" data-usr="${h(u.id)}">✓ Mark read</button></td></tr>`; }).join('')}</tbody></table></div>`;
      host.querySelectorAll('[data-unen]').forEach((b) => (b.onclick = () => { const [pid, d] = b.dataset.unen.split('|'), p = pById[pid]; readingModal(pid, d, Object.assign({}, by[pid + '|' + d] || {}), redraw, p.full_name + ' · ' + (p.employee_id || '')); }));
      host.querySelectorAll('[data-us]').forEach((x) => (x.onchange = () => { x.checked ? sel.add(x.dataset.us) : sel.delete(x.dataset.us); paint(); }));
      const flt = frFilters('uns', host, { kinds: [['open', 'Opening'], ['close', 'Closing']], flags: [['wa', 'Has a WhatsApp number'], ['nowa', 'No mobile number']],
        unselect: (cbs) => { cbs.forEach((cb) => sel.delete(cb.dataset.us)); paint(); } });
      const all = host.querySelector('#uns-all'); if (all) all.onchange = () => { sel.clear(); if (all.checked) (flt ? flt.visible() : []).forEach((r) => { const cb = r.querySelector('[data-us]'); if (cb) sel.add(cb.dataset.us); }); paint(); };   // v246: only the rows shown
      const rd = host.querySelector('#uns-read'); if (rd) rd.onclick = () => markRead([...sel]);
      host.querySelectorAll('[data-usr]').forEach((x) => (x.onclick = () => markRead([x.dataset.usr])));
    };
    paint();
    drAttach('uns', host, list.length);
  }

  // =====================================================================================
  // STAFF: Monthly entry for people without a login (courier manager etc.)
  // =====================================================================================
  async function pageMonthly(main) {
    const S = sup(), A = FR.d.myAccess || {}, today = pkToday(), cur = cycleStart(today), prev = cycleStart(addDays(cur, -1));
    FR.mc = FR.mc || cur;
    main.innerHTML = '<p class="fr-hint">Loading…</p>';
    let people = await fvFetchAll(() => sb.from('fr_people').select('*').eq('status', 'active').is('profile_id', null).order('full_name').order('id'));
    if (!S) people = people.filter(p => (A.regions || []).includes(p.region_id) && (!(A.groups || []).length || A.groups.includes(p.group_id)));
    const { data: mo, error } = await sb.from('fr_monthly').select('*').eq('cycle_start', FR.mc);
    if (error) { main.innerHTML = `<div class="fr-card fr-empty">${notReady(error) ? 'Please run <b>migration_70.sql</b> and <b>migration_71.sql</b> first.' : h(em(error))}</div>`; return; }
    const pById = {}; people.forEach(p => { pById[p.id] = p; });
    const byEmp = {}; people.forEach(p => { if (p.employee_id) byEmp[p.employee_id.trim().toLowerCase()] = p; });
    const entries = (mo || []).filter(m => pById[m.person_id]);
    const done = new Set(entries.map(m => m.person_id));
    const todo = people.filter(p => !done.has(p.id));
    const totKm = entries.reduce((t, m) => t + (m.closing - m.opening), 0);
    main.innerHTML = `<p class="fv-sub">For people without a FieldHub login (couriers, maintenance, etc.). One Opening and one Closing reading per person for the whole cycle. Covered KM is worked out automatically.</p>
      <div class="fr-tb"><select id="m-cy"><option value="${cur}"${FR.mc === cur ? ' selected' : ''}>${h(cycLabel(cur))}</option><option value="${prev}"${FR.mc === prev ? ' selected' : ''}>${h(cycLabel(prev))}</option></select>
        <span style="flex:1"></span>
        <button class="fv-btn ghost" id="m-tpl" type="button">Template</button>
        <button class="fv-btn" id="m-up" type="button">⬆ Upload Excel / CSV</button>
        <button class="fv-btn ghost" id="m-paste" type="button">Bulk add (paste)</button>
        <button class="fv-btn ghost" id="m-one" type="button">+ Add one entry</button>
        <button class="fv-btn ghost" id="m-csv" type="button">Download (CSV)</button></div>
      <div class="fr-grid" style="margin-bottom:12px">
        <div class="fr-card" style="margin:0"><div class="fr-hint">Entered</div><div style="font-size:24px;font-weight:700;color:#1E2A6E">${entries.length} / ${people.length}</div></div>
        <div class="fr-card" style="margin:0"><div class="fr-hint">Covered KM (total)</div><div style="font-size:24px;font-weight:700;color:#1E2A6E">${num(totKm)}</div></div>
        <div class="fr-card" style="margin:0"><div class="fr-hint">Not entered yet</div><div style="font-size:24px;font-weight:700;color:${todo.length ? '#c0392b' : '#2e7d4f'}">${todo.length}</div></div>
      </div>
      <div class="fr-wrap"><table class="fv-table"><thead><tr><th>Name</th><th>Employee ID</th><th>Region</th><th>Group</th><th class="fr-n">Opening</th><th class="fr-n">Closing</th><th class="fr-n">Covered KM</th><th></th></tr></thead><tbody>
      ${entries.map(m => { const p = pById[m.person_id]; return `<tr><td>${h(p.full_name)}</td><td>${h(p.employee_id || '–')}</td><td>${h(nm(FR.d.regions, m.region_id || p.region_id))}</td><td>${h(nm(FR.d.groups, m.group_id || p.group_id))}</td><td class="fr-n">${num(m.opening)}</td><td class="fr-n">${num(m.closing)}</td><td class="fr-n"><b>${num(m.closing - m.opening)}</b></td><td style="text-align:right;white-space:nowrap"><button class="fv-btn ghost" data-ed="${h(m.person_id)}" type="button">Edit</button> <button class="fv-btn ghost" data-del="${h(m.id)}" type="button" style="color:#c0392b">Delete</button></td></tr>`; }).join('') || '<tr><td colspan="8" class="fr-empty">Nothing entered for this cycle yet.</td></tr>'}
      </tbody></table></div>
      ${todo.length ? `<details style="margin-top:10px"><summary class="fr-hint" style="cursor:pointer">Show the ${todo.length} not entered yet</summary><p class="fr-hint">${todo.map(p => h(p.full_name + (p.employee_id ? ' (' + p.employee_id + ')' : ''))).join(' · ')}</p></details>` : ''}`;
    const redraw = () => pageMonthly(main);
    main.querySelector('#m-cy').onchange = (e) => { FR.mc = e.target.value; redraw(); };
    main.querySelector('#m-csv').onclick = () => downloadCSV('fuel-monthly-' + FR.mc + '.csv', toCSV(entries.map(m => { const p = pById[m.person_id]; return { Name: p.full_name, 'Employee ID': p.employee_id || '', Region: nm(FR.d.regions, m.region_id || p.region_id), Group: nm(FR.d.groups, m.group_id || p.group_id), Opening: m.opening, Closing: m.closing, 'Covered KM': m.closing - m.opening }; })));
    main.querySelector('#m-tpl').onclick = () => downloadCSV('fuel-monthly-template.csv', toCSV((todo.length ? todo : people).map(p => ({ Name: p.full_name, 'Employee ID': p.employee_id || '', Region: nm(FR.d.regions, p.region_id), Group: nm(FR.d.groups, p.group_id), Opening: '', Closing: '' }))));
    main.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { const why = prompt('Delete this entry? Type the reason:', ''); if (!why) return; if ((await rpc('fr_monthly_delete', { p_id: b.dataset.del, p_reason: why }, 'Deleted')).ok) redraw(); });
    main.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => oneEntryModal(people, entries, b.dataset.ed, redraw));
    main.querySelector('#m-one').onclick = () => oneEntryModal(people, entries, '', redraw);
    main.querySelector('#m-up').onclick = () => {
      openModal(`<h2>Upload monthly readings</h2><p class="hint">Excel (.xlsx) or CSV. These columns are <b>required</b>: <b>Name, Employee ID, Region, Group, Opening, Closing</b>. Covered KM is worked out automatically. Use "Template" to get the list of people with the right names. The file itself is not stored.</p>
        <div class="form-row"><input type="file" id="u-f" accept=".xlsx,.xls,.csv"></div>`);
      document.getElementById('u-f').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { const rows = await readSheet(f); closeModal(); importPreview(rows.map(r => ({ name: pick(r, ['name', 'team member name', 'team member']), employee_id: pick(r, ['employee id', 'employee_id', 'emp id', 'id']), region: pick(r, ['region', 'region name']), group: pick(r, ['group', 'category']), opening: pick(r, ['opening', 'opening reading']), closing: pick(r, ['closing', 'closing reading']) })), people, byEmp, redraw); } catch (err) { say('Could not read the file: ' + em(err)); } };
    };
    main.querySelector('#m-paste').onclick = () => {
      openModal(`<h2>Bulk add (paste from Excel)</h2><p class="hint">Copy six columns from Excel in this order — <b>Name, Employee ID, Region, Group, Opening, Closing</b> — and paste below (one person per line). Cycle: ${h(cycLabel(FR.mc))}.</p>
        <textarea id="p-t" rows="10" style="width:100%;font-family:monospace" placeholder="Ali Raza	C101	Karachi	Sample Transport	12000	13450"></textarea><button class="btn-primary" id="p-go" type="button" style="margin-top:8px">Check</button>`);
      document.getElementById('p-go').onclick = () => {
        const rows = document.getElementById('p-t').value.split(/\r?\n/).map(l => l.split('\t').map(x => x.trim())).filter(a => a.join('') && !/employee/i.test(a[1] || '')).map(a => ({ name: a[0] || '', employee_id: a[1] || '', region: a[2] || '', group: a[3] || '', opening: a[4] || '', closing: a[5] || '' }));
        if (!rows.length) { say('Nothing pasted'); return; }
        closeModal(); importPreview(rows, people, byEmp, redraw);
      };
    };
  }

  // check every row against the mapping (Employee ID → Region / Group) before saving
  function importPreview(rows, people, byEmp, done) {
    const S = sup();
    const clean = (v) => String(v || '').replace(/,/g, '').trim();
    const chk = rows.map((r, i) => {
      const out = Object.assign({ n: i + 1, errs: [], warns: [], fix: null }, r);
      ['name', 'employee_id', 'region', 'group', 'opening', 'closing'].forEach(k => { if (!String(r[k] || '').trim()) out.errs.push((k === 'employee_id' ? 'Employee ID' : k[0].toUpperCase() + k.slice(1)) + ' is missing'); });
      const p = byEmp[String(r.employee_id || '').trim().toLowerCase()];
      out.p = p;
      if (r.employee_id && !p) { out.errs.push('Employee ID not mapped (not on the fuel list, or has a login)'); out.fix = 'add'; }
      if (p) {
        const rn = nm(FR.d.regions, p.region_id), gn = nm(FR.d.groups, p.group_id);
        if (r.region && r.region.trim().toLowerCase() !== rn.trim().toLowerCase()) { out.errs.push(`Region: file "${r.region}", mapping "${rn || '—'}"`); out.fix = 'map'; }
        if (r.group && r.group.trim().toLowerCase() !== gn.trim().toLowerCase()) { out.errs.push(`Group: file "${r.group}", mapping "${gn || '—'}"`); out.fix = 'map'; }
        if (r.name && r.name.replace(/\s+/g, ' ').trim().toLowerCase() !== p.full_name.replace(/\s+/g, ' ').trim().toLowerCase()) out.warns.push(`Name differs from the list ("${p.full_name}")`);
      }
      const o = +clean(r.opening), c = +clean(r.closing);
      if (r.opening && isNaN(o)) out.errs.push('Opening is not a number');
      if (r.closing && isNaN(c)) out.errs.push('Closing is not a number');
      if (!isNaN(o) && !isNaN(c) && r.opening && r.closing && c <= o) out.errs.push('Closing must be more than Opening');
      out.km = (!isNaN(o) && !isNaN(c) && c > o) ? c - o : null;
      return out;
    });
    const ok = chk.filter(r => !r.errs.length), bad = chk.filter(r => r.errs.length);
    openModal(`<h2>Check before saving</h2>
      <p><b style="color:#2e7d4f">${ok.length} ready</b>${bad.length ? ` · <b style="color:#c0392b">${bad.length} with problems</b> (not saved until fixed)` : ''}</p>
      ${bad.length ? `<div class="fr-wrap" style="max-height:240px;margin-bottom:10px"><table class="fv-table" style="font-size:12px"><thead><tr><th>Row</th><th>Employee ID</th><th>Name</th><th>Problem</th><th></th></tr></thead><tbody>
        ${bad.map(r => `<tr><td>${r.n}</td><td>${h(r.employee_id)}</td><td>${h(r.name)}</td><td style="color:#c0392b">${r.errs.map(h).join('<br>')}</td><td style="white-space:nowrap">${S && r.fix === 'add' && r.employee_id ? `<button class="fv-btn ghost" data-fx="add" data-n="${r.n}" type="button">Add to fuel list</button>` : ''}${S && r.fix === 'map' ? `<button class="fv-btn ghost" data-fx="map" data-n="${r.n}" type="button">Update mapping from today</button>` : ''}</td></tr>`).join('')}
        </tbody></table></div>` : ''}
      ${ok.length ? `<div class="fr-wrap" style="max-height:240px"><table class="fv-table" style="font-size:12px"><thead><tr><th>Name</th><th>Employee ID</th><th>Region</th><th>Group</th><th class="fr-n">Opening</th><th class="fr-n">Closing</th><th class="fr-n">Covered KM</th></tr></thead><tbody>
        ${ok.map(r => `<tr><td>${h(r.name)}${r.warns.length ? ` <span class="fr-pill o" title="${h(r.warns.join('; '))}">name?</span>` : ''}</td><td>${h(r.employee_id)}</td><td>${h(r.region)}</td><td>${h(r.group)}</td><td class="fr-n">${h(clean(r.opening))}</td><td class="fr-n">${h(clean(r.closing))}</td><td class="fr-n"><b>${num(r.km)}</b></td></tr>`).join('')}
        </tbody></table></div>` : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn-primary" id="i-save" type="button"${ok.length ? '' : ' disabled'}>Save ${ok.length} ready</button>${bad.length ? '<button class="btn outline" id="i-err" type="button">Download problem rows</button>' : ''}</div>`);
    const recheck = async () => { await load(true); const all = await fvFetchAll(() => sb.from('fr_people').select('*').eq('status', 'active').is('profile_id', null).order('id')); const m = {}; all.forEach(p => { if (p.employee_id) m[p.employee_id.trim().toLowerCase()] = p; }); importPreview(rows, all, m, done); };
    document.querySelectorAll('[data-fx]').forEach(b => b.onclick = async () => {
      const r = chk.find(x => String(x.n) === b.dataset.n);
      const reg = FR.d.regions.find(x => x.name.trim().toLowerCase() === String(r.region).trim().toLowerCase());
      const grp = FR.d.groups.find(x => x.name.trim().toLowerCase() === String(r.group).trim().toLowerCase());
      if (!reg) { say(`Region "${r.region}" does not exist. Add it first (Fuel Settings → Regions → Bulk upload) or correct the file.`); return; }
      if (!grp) { say(`Group "${r.group}" does not exist. Add it first (Fuel Settings → Groups) or correct the file.`); return; }
      if (b.dataset.fx === 'add') {
        if (!confirm(`Add ${r.name} (${r.employee_id}) to the fuel list?\nRegion: ${reg.name}\nGroup: ${grp.name}`)) return;
        const x = await rpc('fr_save_person', { p: { full_name: r.name, employee_id: r.employee_id, region_id: reg.id, group_id: grp.id, vehicle_type_id: (FR.d.vehicles[0] || {}).id || '', note: 'Added from monthly upload' } }, 'Added to the fuel list');
        if (x.ok) recheck();
      } else {
        const p = r.p;
        if (!confirm(`Change the mapping of ${p.full_name} (${p.employee_id}) from today?\nRegion: ${nm(FR.d.regions, p.region_id)} → ${reg.name}\nGroup: ${nm(FR.d.groups, p.group_id)} → ${grp.name}\n\nEarlier days keep the old region / group.`)) return;
        const x = await rpc('fr_save_person', { p: { id: p.id, full_name: p.full_name, employee_id: p.employee_id, region_id: reg.id, city_id: reg.id === p.region_id ? (p.city_id || '') : '', group_id: grp.id, vehicle_type_id: p.vehicle_type_id || '', note: p.note || '', status: p.status, reason: 'Changed from monthly upload' } }, 'Mapping updated from today');
        if (x.ok) recheck();
      }
    });
    const e = document.getElementById('i-err');
    if (e) e.onclick = () => downloadCSV('fuel-monthly-problems.csv', toCSV(bad.map(r => ({ Name: r.name, 'Employee ID': r.employee_id, Region: r.region, Group: r.group, Opening: r.opening, Closing: r.closing, Problem: r.errs.join('; ') }))));
    document.getElementById('i-save').onclick = async () => {
      const x = await rpc('fr_save_monthly', { p_cycle: FR.mc, p_rows: ok.map(r => ({ person_id: r.p.id, employee_id: r.employee_id, name: r.name, region: r.region, group: r.group, opening: clean(r.opening), closing: clean(r.closing) })) });
      if (!x.ok) return;
      const w = (x.data || {}).warnings || [];
      closeModal(); say(`${(x.data || {}).saved || 0} saved${w.length ? ', ' + w.length + ' refused' : ''}`);
      if (w.length) alert('Refused:\n' + w.map(z => 'Row ' + z.row + ': ' + z.msg).join('\n'));
      done();
    };
  }

  function oneEntryModal(people, entries, personId, done) {
    const m0 = entries.find(m => m.person_id === personId) || {};
    openModal(`<h2>${personId ? 'Edit entry' : 'Add one entry'}</h2><p class="hint">Cycle ${h(cycLabel(FR.mc))}</p>
      <div class="fr-f" style="margin:8px 0"><label>Person (Employee ID or name) *</label>${personId ? `<input value="${h((people.find(p => p.id === personId) || {}).full_name || '')}" disabled>` : `<input id="o-q" list="o-list" placeholder="Type ID or name…"><datalist id="o-list">${people.map(p => `<option value="${h((p.employee_id || '') + ' — ' + p.full_name)}">`).join('')}</datalist>`}</div>
      <div id="o-map" class="fr-hint" style="margin:4px 0 8px"></div>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Opening *</label><input id="o-o" type="number" value="${h(m0.opening == null ? '' : m0.opening)}"></div>
      <div class="fr-f" style="margin:8px 0"><label>Closing *</label><input id="o-c" type="number" value="${h(m0.closing == null ? '' : m0.closing)}"></div></div>
      <p>Covered KM: <b id="o-km">–</b></p>
      <button class="btn-primary" id="o-s" type="button">Save</button>`);
    let pid = personId;
    const showMap = () => { const p = people.find(x => x.id === pid); document.getElementById('o-map').innerHTML = p ? `Region: <b>${h(nm(FR.d.regions, p.region_id))}</b> · Group: <b>${h(nm(FR.d.groups, p.group_id))}</b>${p.city_id ? ' · City: <b>' + h(nm(FR.d.cities, p.city_id)) + '</b>' : ''}` : ''; };
    const km = () => { const o = +document.getElementById('o-o').value, c = +document.getElementById('o-c').value; document.getElementById('o-km').textContent = (document.getElementById('o-o').value && document.getElementById('o-c').value) ? (c > o ? num(c - o) : 'Closing must be more than Opening') : '–'; };
    const q = document.getElementById('o-q');
    if (q) q.oninput = () => { const emp = q.value.split(' — ')[0].trim().toLowerCase(); const p = people.find(x => (x.employee_id || '').trim().toLowerCase() === emp); pid = p ? p.id : ''; showMap(); };
    showMap(); km();
    document.getElementById('o-o').oninput = km; document.getElementById('o-c').oninput = km;
    document.getElementById('o-s').onclick = async () => {
      if (!pid) { say('Choose the person from the list'); return; }
      const o = document.getElementById('o-o').value.trim(), c = document.getElementById('o-c').value.trim();
      if (!o || !c) { say('Opening and Closing are both needed'); return; }
      if (+c <= +o) { say('Closing must be more than Opening'); return; }
      const x = await rpc('fr_save_monthly', { p_cycle: FR.mc, p_rows: [{ person_id: pid, opening: o, closing: c }] });
      if (!x.ok) return;
      const w = (x.data || {}).warnings || [];
      if (w.length) { say(w[0].msg); return; }
      closeModal(); say('Saved ✓'); done();
    };
  }

  // =====================================================================================
  // SUPER ADMIN: Bike numbers of all riders
  // =====================================================================================
  async function pageBikes(main) {
    main.innerHTML = '<p class="fr-hint">Loading…</p>';
    const { data, error } = await sb.rpc('fr_bike_list');
    if (error) { main.innerHTML = `<div class="fr-card fr-empty">${notReady(error) || /bike/i.test(em(error)) ? 'Please run <b>migration_71.sql</b> first.' : h(em(error))}</div>`; return; }
    const all = data || [], f = FR.bf = FR.bf || { q: '', miss: false };
    const count = {}; all.forEach(r => { if (r.bike_number) count[r.bike_number] = (count[r.bike_number] || 0) + 1; });
    const rows = all.filter(r => (!f.miss || !r.bike_number) && (!f.q || (r.full_name + ' ' + (r.employee_id || '') + ' ' + (r.bike_number || '') + ' ' + (r.region || '')).toLowerCase().includes(f.q.toLowerCase())));
    const missing = all.filter(r => !r.bike_number).length;
    main.innerHTML = `<p class="fv-sub">Every rider is asked for his bike number when he opens FieldHub, until he adds it. Riders can change it in My Profile; you can edit or delete it here. Every change is logged.</p>
      <div class="fr-tb"><input id="b-q" placeholder="Search name / ID / bike / region" value="${h(f.q)}" style="min-width:220px"><label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="b-m"${f.miss ? ' checked' : ''}> Missing only</label>
        <span class="fv-note">${all.length} riders · <b style="color:${missing ? '#c0392b' : '#2e7d4f'}">${missing} without a bike number</b></span><span style="flex:1"></span><button class="fv-btn ghost" id="b-csv" type="button">Download (CSV)</button></div>
      <div class="fr-wrap"><table class="fv-table"><thead><tr><th>Name</th><th>Employee ID</th><th>Region</th><th>Bike number</th><th>Last changed</th><th></th></tr></thead><tbody>
      ${rows.slice(0, 800).map(r => `<tr><td>${h(r.full_name)}</td><td>${h(r.employee_id || '–')}</td><td>${h(r.region || '–')}</td><td>${r.bike_number ? `<b>${h(r.bike_number)}</b>${count[r.bike_number] > 1 ? ' <span class="fr-pill o" title="The same bike number is used by more than one rider">shared</span>' : ''}` : '<span class="fr-pill r">missing</span>'}</td><td>${r.bike_updated_at ? h(new Date(r.bike_updated_at).toLocaleDateString('en-GB')) : '–'}</td><td style="text-align:right;white-space:nowrap"><button class="fv-btn ghost" data-ed="${h(r.id)}" type="button">Edit</button>${r.bike_number ? ` <button class="fv-btn ghost" data-del="${h(r.id)}" type="button" style="color:#c0392b">Delete</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="fr-empty">Nobody matches.</td></tr>'}
      </tbody></table></div>`;
    const redraw = () => pageBikes(main);
    let tq; main.querySelector('#b-q').oninput = (e) => { clearTimeout(tq); tq = setTimeout(() => { f.q = e.target.value; redraw(); }, 400); };
    main.querySelector('#b-m').onchange = (e) => { f.miss = e.target.checked; redraw(); };
    main.querySelector('#b-csv').onclick = () => downloadCSV('bike-numbers.csv', toCSV(rows.map(r => ({ Name: r.full_name, 'Employee ID': r.employee_id || '', Region: r.region || '', 'Bike number': r.bike_number || '', 'Last changed': r.bike_updated_at ? new Date(r.bike_updated_at).toLocaleDateString('en-GB') : '' }))));
    main.querySelectorAll('[data-ed]').forEach(b => b.onclick = async () => { const r = all.find(x => x.id === b.dataset.ed); const v = prompt(`Bike number for ${r.full_name} (like ABC-1234):`, r.bike_number || ''); if (v === null || !v.trim()) return; if (typeof fhBikeFmt === 'function' && !fhBikeFmt(v) && !confirm(`"${v.trim().toUpperCase()}" is not like ABC-1234. Save it anyway as an exception?`)) return; if ((await rpc('fr_set_bike_number', { p_user: r.id, p_number: v }, 'Saved')).ok) redraw(); });
    main.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { const r = all.find(x => x.id === b.dataset.del); if (!confirm(`Delete the bike number of ${r.full_name}?\n\nHe will be asked to add it again when he opens FieldHub.`)) return; if ((await rpc('fr_set_bike_number', { p_user: r.id, p_number: '' }, 'Deleted')).ok) redraw(); });
  }

  // My Profile: bike number card for riders
  (function hookProfile() {
    if (typeof window.renderMyProfile !== 'function') { setTimeout(hookProfile, 400); return; }
    if (window.renderMyProfile.__frb) return;
    const orig = window.renderMyProfile;
    const wrapped = async function () {
      const r = await orig.apply(this, arguments);
      try {
        if (state.profile && state.profile.role === 'rider' && !document.getElementById('fr-bike-card')) {
          const res = await sb.from('profiles').select('bike_number').eq('id', state.user.id).maybeSingle();
          const data = res.data || {}, error = res.error;
          if (!error) {
            const main = document.getElementById('main-content'), card = document.createElement('div');
            card.className = 'card'; card.id = 'fr-bike-card';
            card.innerHTML = `<h3>🏍 Bike number</h3><p style="font-size:20px;font-weight:700;margin:6px 0">${data && data.bike_number ? h(data.bike_number) : '<span style="color:#c0392b">Not added yet</span>'}</p><button class="btn outline" id="fr-bike-ch" type="button">${data && data.bike_number ? 'Change bike number' : 'Add bike number'}</button>`;
            main.appendChild(card);
            card.querySelector('#fr-bike-ch').onclick = () => {   // v218: same form as the first-time box, with the format shown
              openModal(`<h2>🏍 ${data && data.bike_number ? 'Change' : 'Add'} your bike number</h2>${bikeFormHtml((data && data.bike_number) || '')}`);
              const m = [...document.querySelectorAll('.modal-overlay')].reverse().find((x) => x.querySelector('#fr-bike-f')); if (!m) return;
              wireBikeForm(m, async (v) => {
                const { data: nv, error: e2 } = await sb.rpc('fh_set_bike_number', { p_number: v });
                if (e2) { say(errText(e2)); return false; }
                closeModal(); say('Bike number saved: ' + nv); data.bike_number = nv; card.querySelector('p').textContent = nv; card.querySelector('#fr-bike-ch').textContent = 'Change bike number'; return true;
              });
            };
          }
        }
      } catch (e) { console.warn('bike card', e); }
      return r;
    };
    wrapped.__frb = true; window.renderMyProfile = wrapped;
  })();


  // =====================================================================================
  // PHASE 5: Month-end review (HOD deduction, approved by region, Submit / Approve / Send back — all in bulk)
  // =====================================================================================
  const RV = { cycle: '', region: '', group: '', status: '', q: '', sel: new Set(), edits: {} };
  const RV_ST = { none: ['x', 'Not started'], draft: ['', 'Saved (not submitted)'], submitted: ['o', 'Submitted — waiting approval'], approved: ['g', 'Approved'], sent_back: ['r', 'Sent back'] };
  async function pageReview(main) {
    // v199: the new month-end review lives in fuel-review.js (needs migration_93)
    if (typeof window.frReview2 === 'function') return window.frReview2(main, frx());
    const today = pkToday(), cur = cycleStart(today), prev = cycleStart(addDays(cur, -1)), prev2 = cycleStart(addDays(prev, -1));
    if (!RV.cycle) RV.cycle = prev;
    main.innerHTML = '<p class="fr-hint">Loading…</p>';
    const { data, error } = await sb.rpc('fr_review_list', { p_cycle: RV.cycle });
    if (error) { main.innerHTML = `<div class="fr-card fr-empty">${/fr_review|function|schema cache/i.test(em(error)) ? 'Please run <b>migration_75.sql</b> first.' : h(em(error))}</div>`; return; }
    const all = (data && data.rows) || [];
    const regions = [...new Map(all.filter(r => r.region_id).map(r => [r.region_id, r.region_name])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
    const groups = [...new Map(all.filter(r => r.group_id).map(r => [r.group_id, r.group_name])).entries()];
    const rows = all.filter(r => (!RV.region || r.region_id === RV.region) && (!RV.group || r.group_id === RV.group) && (!RV.status || r.status === RV.status)
      && (!RV.q || (r.full_name + ' ' + (r.employee_id || '')).toLowerCase().includes(RV.q.toLowerCase())));
    const ids = new Set(all.map(r => r.person_id)); [...RV.sel].forEach(i => { if (!ids.has(i)) RV.sel.delete(i); });
    const canEditAny = all.some(r => r.rights && r.rights.edit), canApproveAny = all.some(r => r.rights && r.rights.approve);
    // status board per region
    const board = {}; all.forEach(r => { const k = r.region_name || '—'; board[k] = board[k] || { none: 0, draft: 0, submitted: 0, approved: 0, sent_back: 0, n: 0 }; board[k][r.status]++; board[k].n++; });
    const ded = (r) => RV.edits[r.person_id] && RV.edits[r.person_id].hod != null ? RV.edits[r.person_id].hod : (r.hod_deduction_km == null ? '' : r.hod_deduction_km);
    const apr = (r) => RV.edits[r.person_id] && RV.edits[r.person_id].apr != null ? RV.edits[r.person_id].apr : (r.approved_km == null ? '' : r.approved_km);
    const rem = (r) => RV.edits[r.person_id] && RV.edits[r.person_id].rem != null ? RV.edits[r.person_id].rem : (r.remark || '');
    const open = (r) => r.rights && r.rights.edit && (r.status === 'none' || r.status === 'draft' || r.status === 'sent_back' || r.rights.super);
    const inp = 'width:84px;padding:6px;border:1px solid #d6daec;border-radius:8px;text-align:right';
    main.innerHTML = `<p class="fv-sub">Cycle ${h(cycLabel(RV.cycle))}. Covered KM comes from the daily readings (or the monthly entry). Enter the HOD deduction; "Approved by region" fills itself (covered − deduction) and can be lowered. Then <b>Submit</b> → the Regional Lead <b>Approves</b> or <b>Sends back</b>.</p>
      <div class="fr-grid" style="margin-bottom:12px">${Object.keys(board).sort().map(k => { const b = board[k]; return `<div class="fr-card" style="margin:0;padding:12px"><b style="color:#1E2A6E">${h(k)}</b><div class="fr-hint" style="margin-top:4px">${b.n} ${b.n === 1 ? 'person' : 'people'}</div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">${b.approved ? `<span class="fr-pill g">${b.approved} approved</span>` : ''}${b.submitted ? `<span class="fr-pill o">${b.submitted} submitted</span>` : ''}${b.draft ? `<span class="fr-pill">${b.draft} saved</span>` : ''}${b.sent_back ? `<span class="fr-pill r">${b.sent_back} sent back</span>` : ''}${b.none ? `<span class="fr-pill x">${b.none} not started</span>` : ''}</div></div>`; }).join('') || '<div class="fr-card fr-empty">Nobody in your regions for this cycle.</div>'}</div>
      <div class="fr-tb">
        <select id="rv-c">${[cur, prev, prev2].map(c => `<option value="${c}"${c === RV.cycle ? ' selected' : ''}>${h(cycLabel(c))}${c === cur ? ' (running)' : ''}</option>`).join('')}</select>
        <select id="rv-r"><option value="">All regions</option>${regions.map(([id, n]) => `<option value="${h(id)}"${id === RV.region ? ' selected' : ''}>${h(n)}</option>`).join('')}</select>
        <select id="rv-g"><option value="">All groups</option>${groups.map(([id, n]) => `<option value="${h(id)}"${id === RV.group ? ' selected' : ''}>${h(n)}</option>`).join('')}</select>
        <select id="rv-s"><option value="">Any status</option>${Object.keys(RV_ST).map(k => `<option value="${k}"${RV.status === k ? ' selected' : ''}>${RV_ST[k][1]}</option>`).join('')}</select>
        <input id="rv-q" placeholder="Search name / ID" value="${h(RV.q)}">
        <span style="flex:1"></span><button class="fv-btn ghost" id="rv-csv" type="button">Download (CSV)</button>
      </div>
      <div class="fr-tb" style="background:#eef0fb;border-radius:10px;padding:8px 10px">
        <label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" id="rv-all"> Select all shown</label><b id="rv-n" style="font-size:13px">${RV.sel.size} selected</b>
        ${canEditAny ? `<button class="fv-btn ghost" id="rv-fill" type="button" title="Put the same HOD deduction on every selected person">Same deduction for selected…</button>` : ''}
        <span style="flex:1"></span>
        ${canEditAny ? `<button class="fv-btn" id="rv-save" type="button">💾 Save changes</button><button class="fv-btn" id="rv-sub" type="button">Submit selected</button>` : ''}
        ${canApproveAny ? `<button class="fv-btn" id="rv-ok" type="button" style="background:#2e7d4f">✓ Approve selected</button><button class="fv-btn ghost" id="rv-back" type="button" style="color:#c0392b">↩ Send back selected</button>` : ''}
      </div>
      <div class="fr-wrap"><table class="fv-table" style="font-size:13px"><thead><tr><th style="width:28px"></th><th>Name</th><th>Region / Group</th><th class="fr-n">Covered KM</th><th class="fr-n" title="KM between one day's Closing and the next day's Opening (information for the HOD deduction)">Overnight KM</th><th class="fr-n">Days</th><th class="fr-n">HOD deduction</th><th class="fr-n">Approved by region</th><th>Remark</th><th>Status</th></tr></thead><tbody>
      ${rows.slice(0, 800).map(r => `<tr data-p="${h(r.person_id)}">
        <td><input type="checkbox" data-sel="${h(r.person_id)}"${RV.sel.has(r.person_id) ? ' checked' : ''}></td>
        <td>${h(r.full_name)}<div class="fr-hint" style="margin:0">${h(r.employee_id || '')}${r.reviewer === 'super_admin' ? ' · reviewed by Super Admin' : ''}</div></td>
        <td>${h(r.region_name || '–')}<div class="fr-hint" style="margin:0">${h(r.group_name || '–')}</div></td>
        <td class="fr-n"><b>${r.covered == null ? '<span class="fr-pill r">no readings</span>' : num(r.covered)}</b></td>
        <td class="fr-n">${r.source === 'monthly' ? '<span class="fr-hint">monthly</span>' : num(r.gap)}</td>
        <td class="fr-n">${r.source === 'monthly' ? '–' : `${r.days_full}${r.days_missing ? ` <span class="fr-pill r" title="days with no complete reading">${r.days_missing} missing</span>` : ''}`}</td>
        <td class="fr-n">${open(r) && r.covered != null ? `<input type="number" min="0" step="0.1" data-hod="${h(r.person_id)}" value="${h(ded(r))}" style="${inp}">` : num(r.hod_deduction_km)}</td>
        <td class="fr-n">${open(r) && r.covered != null ? `<input type="number" min="0" step="0.1" data-apr="${h(r.person_id)}" value="${h(apr(r))}" placeholder="${h(r.covered == null ? '' : Math.round((r.covered - (+ded(r) || 0)) * 10) / 10)}" style="${inp}">` : `<b>${num(r.approved_km)}</b>`}</td>
        <td>${open(r) ? `<input data-rem="${h(r.person_id)}" value="${h(rem(r))}" style="width:130px;padding:6px;border:1px solid #d6daec;border-radius:8px">` : h(r.remark || '')}</td>
        <td><span class="fr-pill ${RV_ST[r.status][0]}">${RV_ST[r.status][1]}</span>${r.back_comment ? `<div class="fr-hint" style="margin:2px 0 0;color:#c0392b">"${h(r.back_comment)}"</div>` : ''}${r.approved_by_name ? `<div class="fr-hint" style="margin:2px 0 0">by ${h(r.approved_by_name)}</div>` : (r.submitted_by_name && r.status === 'submitted' ? `<div class="fr-hint" style="margin:2px 0 0">by ${h(r.submitted_by_name)}</div>` : '')}</td></tr>`).join('') || '<tr><td colspan="10" class="fr-empty">Nobody matches.</td></tr>'}
      </tbody></table></div>
      ${Object.keys(RV.edits).length ? `<p class="fr-hint" style="color:#a0672b">You have ${Object.keys(RV.edits).length} unsaved change(s) — press Save changes.</p>` : ''}`;
    const redraw = () => pageReview(main);
    const keepEdits = () => {
      main.querySelectorAll('[data-hod]').forEach(i => { const id = i.dataset.hod, r = all.find(x => x.person_id === id); const v = i.value.trim(); if (v !== String(r.hod_deduction_km == null ? '' : r.hod_deduction_km)) { (RV.edits[id] = RV.edits[id] || {}).hod = v; } });
      main.querySelectorAll('[data-apr]').forEach(i => { const id = i.dataset.apr, r = all.find(x => x.person_id === id); const v = i.value.trim(); if (v !== String(r.approved_km == null ? '' : r.approved_km)) { (RV.edits[id] = RV.edits[id] || {}).apr = v; } });
      main.querySelectorAll('[data-rem]').forEach(i => { const id = i.dataset.rem, r = all.find(x => x.person_id === id); const v = i.value; if (v !== (r.remark || '')) { (RV.edits[id] = RV.edits[id] || {}).rem = v; } });
    };
    const leave = (fn) => () => { keepEdits(); fn(); redraw(); };
    main.querySelector('#rv-c').onchange = (e) => { if (Object.keys(RV.edits).length && !confirm('You have unsaved changes. Change cycle anyway?')) { e.target.value = RV.cycle; return; } RV.edits = {}; RV.sel.clear(); RV.cycle = e.target.value; redraw(); };
    main.querySelector('#rv-r').onchange = (e) => leave(() => { RV.region = e.target.value; })();
    main.querySelector('#rv-g').onchange = (e) => leave(() => { RV.group = e.target.value; })();
    main.querySelector('#rv-s').onchange = (e) => leave(() => { RV.status = e.target.value; })();
    let tq; main.querySelector('#rv-q').oninput = (e) => { clearTimeout(tq); tq = setTimeout(leave(() => { RV.q = e.target.value; }), 450); };
    // deduction typed → suggest approved = covered − deduction
    main.querySelectorAll('[data-hod]').forEach(i => i.oninput = () => { const r = all.find(x => x.person_id === i.dataset.hod), a = main.querySelector(`[data-apr="${i.dataset.hod}"]`); if (a && r.covered != null) { a.placeholder = String(Math.max(0, Math.round((r.covered - (+i.value || 0)) * 10) / 10)); if (!RV.edits[r.person_id] || RV.edits[r.person_id].apr == null) a.value = ''; } });
    const n = main.querySelector('#rv-n'), upd = () => { n.textContent = RV.sel.size + ' selected'; };
    main.querySelectorAll('[data-sel]').forEach(c => c.onchange = () => { c.checked ? RV.sel.add(c.dataset.sel) : RV.sel.delete(c.dataset.sel); upd(); });
    main.querySelector('#rv-all').onchange = (e) => { main.querySelectorAll('[data-sel]').forEach(c => { c.checked = e.target.checked; c.checked ? RV.sel.add(c.dataset.sel) : RV.sel.delete(c.dataset.sel); }); upd(); };
    main.querySelector('#rv-csv').onclick = () => downloadCSV('fuel-review-' + RV.cycle + '.csv', toCSV(rows.map(r => ({ Name: r.full_name, 'Employee ID': r.employee_id || '', Region: r.region_name || '', Group: r.group_name || '', 'Covered KM': r.covered == null ? '' : r.covered, 'Overnight KM': r.source === 'monthly' ? '' : r.gap, 'Days complete': r.source === 'monthly' ? 'monthly' : r.days_full, 'Days missing': r.source === 'monthly' ? '' : r.days_missing, 'HOD deduction': r.hod_deduction_km == null ? '' : r.hod_deduction_km, 'Approved by region': r.approved_km == null ? '' : r.approved_km, Remark: r.remark || '', Status: RV_ST[r.status][1], 'Sent back because': r.back_comment || '' }))));
    const report = (d, verb) => { const w = (d && d.warnings) || []; say(`${(d && (d.saved != null ? d.saved : d.done)) || 0} ${verb}${w.length ? ', ' + w.length + ' not done' : ''}`); if (w.length) alert('Not done:\n' + w.map(x => (x.row ? 'Row ' + x.row + ': ' : '') + x.msg).join('\n')); };
    const save = async (quiet) => {
      keepEdits();
      const list = Object.keys(RV.edits).map(id => ({ person_id: id, hod_deduction: RV.edits[id].hod != null ? RV.edits[id].hod : (all.find(x => x.person_id === id).hod_deduction_km || 0), approved_km: RV.edits[id].apr != null ? RV.edits[id].apr : '', remark: RV.edits[id].rem != null ? RV.edits[id].rem : (all.find(x => x.person_id === id).remark || '') }));
      if (!list.length) { if (!quiet) say('Nothing changed'); return true; }
      const { data: d, error: e } = await sb.rpc('fr_review_save', { p_cycle: RV.cycle, p_rows: list });
      if (e) { say('Could not save: ' + errText(e)); return false; }
      RV.edits = {}; if (!quiet) report(d, 'saved'); else if ((d.warnings || []).length) report(d, 'saved');
      return true;
    };
    const b = (id) => main.querySelector('#' + id);
    if (b('rv-save')) b('rv-save').onclick = async () => { if (await save(false)) redraw(); };
    if (b('rv-fill')) b('rv-fill').onclick = () => {
      if (!RV.sel.size) { say('Tick the people first'); return; }
      const v = prompt(`HOD deduction (KM) for the ${RV.sel.size} selected people:`, '0'); if (v === null || v.trim() === '' || isNaN(+v)) return;
      keepEdits(); RV.sel.forEach(id => { const r = all.find(x => x.person_id === id); if (r && open(r) && r.covered != null) { (RV.edits[id] = RV.edits[id] || {}).hod = v.trim(); delete RV.edits[id].apr; } }); redraw();
    };
    const act = async (action, verb) => {
      if (!RV.sel.size) { say('Tick the people first'); return; }
      let comment = null;
      if (action === 'send_back') { comment = prompt(`Why are these ${RV.sel.size} sent back? (they will see this)`, ''); if (!comment || !comment.trim()) return; }
      else if (!confirm(`${verb[0].toUpperCase() + verb.slice(1)} ${RV.sel.size} selected?`)) return;
      if (action === 'submit' || (action === 'approve' && sup())) { if (!(await save(true))) return; }
      const { data: d, error: e } = await sb.rpc('fr_review_act', { p_cycle: RV.cycle, p_person_ids: [...RV.sel], p_action: action, p_comment: comment });
      if (e) { say(errText(e)); return; }
      report(d, verb); RV.sel.clear(); redraw(); if (window.frTodoBadge) frTodoBadge(true);
    };
    if (b('rv-sub')) b('rv-sub').onclick = () => act('submit', 'submitted');
    if (b('rv-ok')) b('rv-ok').onclick = () => act('approve', 'approved');
    if (b('rv-back')) b('rv-back').onclick = () => act('send_back', 'sent back');
  }

  // menu badge: reviews waiting for me (submitted → approver, sent back → enterer)
  const TB = { at: 0 };
  async function todoBadge(force) {
    if (typeof state === 'undefined' || !state.profile || typeof FH_BADGES === 'undefined' || !(window.frNavViews() || []).includes('fr_review')) return;
    if (!force && Date.now() - TB.at < 120000) { if (typeof fhApplyNavBadges === 'function') fhApplyNavBadges(); return; }
    TB.at = Date.now();
    try {
      // v200: the list behind the number, so the menu tooltip says what it is
      let list = null; const t = await sb.rpc('fr_review_todo_list');
      if (!t.error) list = t.data || [];
      let n = 0;
      if (list) {
        n = list.length; const back = list.filter(x => x.status === 'sent_back').length, rev = n - back;
        window.FH_BADGE_TITLES = window.FH_BADGE_TITLES || {};
        window.FH_BADGE_TITLES.fr_review = [back ? `${back} sent back to you — fix and Approve again` : '', rev ? `${rev} approved by HOD — waiting for your final review` : ''].filter(Boolean).join(' · ') || 'Nothing waiting';
      } else { const { data, error } = await sb.rpc('fr_review_todo'); if (error) return; n = data || 0; }
      FH_BADGES.fr_review = n; if (typeof fhApplyNavBadges === 'function') fhApplyNavBadges();
    } catch (_e) {}
  }
  window.frTodoBadge = todoBadge;
  setInterval(() => todoBadge(false), 30000);

})();
