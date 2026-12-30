// kpi-scores.js — v262 (30 Dec 2026): monthly KPI score cards for every rider (needs migration_129.sql)
//   Menu "KPI scores" (riders: "My KPI score"):
//   • My score — the months that have my score card (newest first) → the full score card (same as the top-performer pop-up).
//   • Team scores (staff) — riders of my own regions; Super Admin / Admin / "KPI scores — add, edit, delete": everyone.
//     Month / region / search filters, Excel download, open a card.
//   • Super Admin or "KPI scores — add, edit, delete" (kpi_manage): + Add score card, ✎ Edit, 🗑 Delete for good (one,
//     ticked ones, or a whole month), ⬆ Upload KPI Excel (the same upload as on the home page).
//   The Excel file is never stored. Top performers are not changed here.
(function () {
  'use strict';
  if (window.__fhKpiScores) return; window.__fhKpiScores = true;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const ML = (d) => { try { return new Date(String(d).slice(0, 7) + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); } catch (_e) { return d; } };
  const r2 = (n) => Math.round(Number(n || 0) * 100) / 100;
  const isRider = () => { try { return state.profile && state.profile.role === 'rider'; } catch (_e) { return true; } };
  const canManage = () => { try { return isSuperAdmin() || (typeof hasPermission === 'function' && hasPermission('kpi_manage')); } catch (_e) { return false; } };
  const SETUP = 'KPI scores are not switched on yet — please run migration_129.sql in Supabase first.';
  const K = { tab: '', month: '', reg: '', q: '', sel: new Set(), mine: null, all: null, my: '' };

  // ---------------------------------------------------------------- menu
  try {
    NAV_LABEL.kpi_scores = 'KPI scores';
    const g = NAV_GROUPS.find((x) => x.id === 'g_dash'); if (g && !g.items.includes('kpi_scores')) g.items.push('kpi_scores');
    if (typeof NAV_ICON_DEFAULT === 'object') NAV_ICON_DEFAULT.kpi_scores = 'svg:star';
  } catch (_e) {}
  window.FH_NAV_HOOKS = window.FH_NAV_HOOKS || [];
  window.FH_NAV_HOOKS.push(() => { try { NAV_LABEL.kpi_scores = isRider() ? 'My KPI score' : 'KPI scores'; } catch (_e) {} return ['kpi_scores']; });
  window.FH_VIEWS = window.FH_VIEWS || {};
  window.FH_VIEWS.kpi_scores = (main) => page(main);
  try {
    const G = typeof GRANTABLE_PERMISSIONS !== 'undefined' ? GRANTABLE_PERMISSIONS : window.GRANTABLE_PERMISSIONS;
    if (Array.isArray(G) && !G.some((x) => x[0] === 'kpi_manage')) G.push(['kpi_manage', 'KPI scores — add, edit, delete (all riders)']);
  } catch (_e) {}

  const css = document.createElement('style'); css.id = 'kps-css';
  css.textContent = `
  .kps-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.kps-tabs button{all:unset;cursor:pointer;padding:7px 14px;border-radius:999px;font-size:13px;font-weight:600;background:#eef1fa;color:#1E2A6E;border:1px solid rgba(30,42,110,.15)}
  .kps-tabs button.on{background:#1E2A6E;color:#fff}
  .kps-months{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.kps-months button{all:unset;cursor:pointer;padding:6px 12px;border-radius:12px;font-size:12.5px;background:#fff;border:1px solid #e3e7f3;color:#1E2A6E}
  .kps-months button b{display:block;font-size:15px}.kps-months button.on{border-color:#1E2A6E;box-shadow:0 0 0 2px rgba(30,42,110,.18)}
  .kps-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px}.kps-bar input,.kps-bar select{height:36px;border:1px solid #dfe3f0;border-radius:10px;padding:0 10px;font-size:13px}
  .kps-bar input[type=search]{flex:1 1 220px;min-width:0}
  .kps-t{width:100%;border-collapse:collapse;font-size:13px}.kps-t th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#5b6290;padding:8px;background:#f6f7fc}
  .kps-t td{padding:8px;border-bottom:1px solid #eef0f6;vertical-align:middle}.kps-t tr.cl{cursor:pointer}.kps-t tr.cl:hover td{background:#f7f8fd}
  .kps-sc{font:800 16px var(--font-display,'Space Grotesk',sans-serif);color:#1E2A6E}.kps-ok{color:#1f8a46;font-weight:700}.kps-no{color:#c0392b;font-weight:700}
  .kps-bulk{display:flex;gap:8px;align-items:center;background:#fff4f2;border:1px solid #f3c7c0;border-radius:12px;padding:7px 10px;margin:0 0 8px;font-size:13px}.kps-bulk[hidden]{display:none!important}
  .kps-empty{padding:28px 10px;text-align:center;color:#6a7397}.kps-sub{font-size:12px;color:#6a7397}
  .kps-card .tpk table{table-layout:fixed}.kps-card .tpk td,.kps-card .tpk th{white-space:normal!important;word-break:break-word;overflow:visible!important;text-overflow:clip!important}
  html.fh-dark .kps-tabs button{background:#222A5E;color:#E8ECFF}html.fh-dark .kps-tabs button.on{background:#8da0ff;color:#10163a}
  html.fh-dark .kps-months button{background:#171e46;border-color:#2c3672;color:#dfe4ff}html.fh-dark .kps-t th{background:#1e2654;color:#aab3e0}html.fh-dark .kps-t td{border-color:#263068}
  html.fh-dark .kps-bar input,html.fh-dark .kps-bar select{background:#10163a;border-color:#2c3672;color:#eef1ff}html.fh-dark .kps-sc{color:#ffd36b}html.fh-dark .kps-bulk{background:#3a1d1d;border-color:#7a3b35;color:#ffd9d4}`;
  document.head.appendChild(css);

  const regName = (id) => { try { return (typeof fhRegName === 'function' && fhRegName(id)) || ''; } catch (_e) { return ''; } };
  const eligOk = (k) => { const e = (k && k.elig) || []; return e.length ? e.every((x) => x.ok === true) : null; };

  async function load() {
    const me = state.profile || {};
    const all = [];
    let from = 0; const step = 1000;
    for (;;) {
      const { data, error } = await sb.from('kpi_scores').select('*').order('perf_month', { ascending: false }).order('id').range(from, from + step - 1);
      if (error) throw error;
      all.push(...(data || [])); if (!data || data.length < step) break; from += step; if (from > 50000) break;
    }
    const emp = String(me.employee_id || '').trim().toLowerCase();
    K.mine = all.filter((r) => r.profile_id === state.user.id || (emp && String(r.employee_id).trim().toLowerCase() === emp));
    K.all = all;
  }

  async function page(main) {
    const bar = document.getElementById('topbar-actions'); if (bar) bar.innerHTML = '';
    main.innerHTML = '<p class="hint">Loading…</p>';
    try { await load(); } catch (e) { main.innerHTML = `<div class="card"><b>${esc(SETUP)}</b><p class="hint">${esc(e.message || e)}</p></div>`; return; }
    const staff = !isRider();
    if (!K.tab) K.tab = staff && (canManage() || !K.mine.length) ? 'team' : 'mine';
    if (bar && canManage()) {
      bar.innerHTML = `<button class="btn outline" type="button" id="kps-up">⬆ Upload KPI Excel</button> <button class="btn" type="button" id="kps-add">+ Add score card</button>`;
      bar.querySelector('#kps-up').onclick = () => { if (window.fhTopKpiUpload) window.fhTopKpiUpload(); else say('Upload is not available.'); };
      bar.querySelector('#kps-add').onclick = () => addCard(main);
    }
    main.innerHTML = `${staff ? `<div class="kps-tabs"><button type="button" data-t="mine" class="${K.tab === 'mine' ? 'on' : ''}">My score</button><button type="button" data-t="team" class="${K.tab === 'team' ? 'on' : ''}">${canManage() ? 'All riders' : 'My team'}</button></div>` : ''}<div id="kps-body"></div>`;
    main.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { K.tab = b.dataset.t; K.sel.clear(); page(main); }));
    if (K.tab === 'mine' || !staff) drawMine(main.querySelector('#kps-body')); else drawTeam(main.querySelector('#kps-body'), main);
  }

  // ---------------------------------------------------------------- my score
  function drawMine(host) {
    const list = K.mine || [];
    if (!list.length) { host.innerHTML = `<div class="card kps-empty">No KPI score is added for you yet.${isRider() ? '' : ' (Scores are matched by your Employee ID.)'}</div>`; return; }
    if (!K.my || !list.some((r) => r.id === K.my)) K.my = list[0].id;
    const r = list.find((x) => x.id === K.my);
    host.innerHTML = `<div class="kps-months">${list.map((x) => `<button type="button" data-m="${x.id}" class="${x.id === K.my ? 'on' : ''}">${esc(ML(x.perf_month))}<b>${esc(r2((x.kpis || {}).score != null ? x.kpis.score : x.score))}</b></button>`).join('')}</div>
      <div class="card kps-card">${cardBlock(r)}</div>`;
    host.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { K.my = b.dataset.m; drawMine(host); }));
  }
  function cardBlock(r) {
    const k = r.kpis || {};
    const html = window.fhKpi ? window.fhKpi.cardHtml(k) : `<p>Score: <b>${esc(r2(k.score))}</b></p>`;
    return `<div class="tpk" style="display:block;max-width:860px"><div><h2 style="margin:0">${esc(r.rider_name || r.employee_id)}</h2>
      <div class="sub">${esc(r.employee_id)}${regName(r.region_id) ? ' · ' + esc(regName(r.region_id)) : ''}</div>
      <div class="chip-row"><span class="chip" style="background:linear-gradient(90deg,#dfe6ff,#c9d4ff);color:#1E2A6E">📊 KPI score · ${esc(ML(r.perf_month))}</span></div>
      ${k.note ? `<p style="margin:10px 0 0">${esc(k.note)}</p>` : ''}${html}</div></div>`;
  }

  // ---------------------------------------------------------------- team / all riders
  function drawTeam(host, main) {
    const all = K.all || [];
    const months = [...new Set(all.map((r) => String(r.perf_month).slice(0, 7)))].sort().reverse();
    if (!K.month || (K.month !== 'all' && !months.includes(K.month))) K.month = months[0] || 'all';
    const regs = [...new Set(all.map((r) => r.region_id).filter(Boolean))].map((id) => [id, regName(id) || '(region)']).sort((a, b) => a[1].localeCompare(b[1]));
    const M = canManage();
    host.innerHTML = `<div class="kps-bar">
        <select id="kps-mo"><option value="all" ${K.month === 'all' ? 'selected' : ''}>All months</option>${months.map((m) => `<option value="${m}" ${K.month === m ? 'selected' : ''}>${esc(ML(m))}</option>`).join('')}</select>
        <select id="kps-rg"><option value="">All regions</option>${regs.map(([id, n]) => `<option value="${id}" ${K.reg === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
        <input type="search" id="kps-q" placeholder="Search name or Employee ID" value="${esc(K.q)}">
        <button type="button" class="btn outline small" id="kps-xl">⬇ Excel</button>
        ${M && K.month !== 'all' ? `<button type="button" class="btn outline small" id="kps-delm" style="color:#c0392b">🗑 Delete all of ${esc(ML(K.month))}</button>` : ''}
        <span class="hint" id="kps-n"></span></div>
      ${M ? `<div class="kps-bulk" id="kps-bulk" hidden><b id="kps-bn">0</b> ticked <button type="button" class="btn small" id="kps-bdel" style="background:#c0392b">🗑 Delete ticked for good</button><button type="button" class="btn outline small" id="kps-bclr">Clear</button></div>` : ''}
      <div class="card" style="padding:0;overflow:auto"><div id="kps-list"></div></div>`;
    const rowsNow = () => { const q = K.q.trim().toLowerCase();
      return all.filter((r) => (K.month === 'all' || String(r.perf_month).slice(0, 7) === K.month) && (!K.reg || r.region_id === K.reg) && (!q || [r.rider_name, r.employee_id].join(' ').toLowerCase().includes(q)))
        .sort((a, b) => String(b.perf_month).localeCompare(String(a.perf_month)) || (Number((b.kpis || {}).score ?? b.score) || 0) - (Number((a.kpis || {}).score ?? a.score) || 0)); };
    const list = () => {
      const rows = rowsNow();
      host.querySelector('#kps-n').textContent = rows.length + ' score card' + (rows.length === 1 ? '' : 's');
      const L = host.querySelector('#kps-list');
      L.innerHTML = rows.length ? `<table class="kps-t"><thead><tr>${M ? '<th style="width:32px"><input type="checkbox" id="kps-all" title="Tick all shown"></th>' : ''}<th>#</th><th>Rider</th><th>Region</th><th>Month</th><th>Score</th><th>Eligible</th><th></th></tr></thead><tbody>
        ${rows.slice(0, 2000).map((r, i) => { const e = eligOk(r.kpis); return `<tr class="cl" data-id="${r.id}">${M ? `<td data-stop><input type="checkbox" class="kps-c" value="${r.id}" ${K.sel.has(r.id) ? 'checked' : ''}></td>` : ''}<td class="hint">${i + 1}</td>
          <td><b>${esc(r.rider_name || '—')}</b><br><span class="kps-sub">${esc(r.employee_id)}${r.profile_id ? '' : ' · not linked to an account yet'}</span></td><td>${esc(regName(r.region_id) || '—')}</td><td>${esc(ML(r.perf_month))}</td>
          <td><span class="kps-sc">${esc(r2((r.kpis || {}).score != null ? r.kpis.score : r.score))}</span></td><td>${e === true ? '<span class="kps-ok">✓</span>' : e === false ? '<span class="kps-no">✗</span>' : '—'}</td>
          <td data-stop style="white-space:nowrap">${M ? `<button type="button" class="btn small outline" data-ed="${r.id}">✎ Edit</button> <button type="button" class="btn small outline" data-del="${r.id}" style="color:#c0392b">🗑</button>` : ''}</td></tr>`; }).join('')}</tbody></table>`
        : `<div class="kps-empty">No score cards here yet.${M ? ' Use “⬆ Upload KPI Excel” or “+ Add score card”.' : ''}</div>`;
      L.querySelectorAll('[data-stop]').forEach((td) => (td.onclick = (e) => e.stopPropagation()));
      L.querySelectorAll('tr[data-id]').forEach((tr) => (tr.onclick = () => openCard(all.find((x) => x.id === tr.dataset.id), main)));
      L.querySelectorAll('[data-ed]').forEach((b) => (b.onclick = () => editCard(all.find((x) => x.id === b.dataset.ed), main)));
      L.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => delCards(all.filter((x) => x.id === b.dataset.del), main)));
      if (M) {
        const sync = () => { const n = K.sel.size; host.querySelector('#kps-bulk').hidden = !n; host.querySelector('#kps-bn').textContent = n; const a = L.querySelector('#kps-all'); if (a) { a.checked = n && n === rows.length; a.indeterminate = n > 0 && n < rows.length; } };
        L.querySelectorAll('.kps-c').forEach((c) => (c.onchange = () => { c.checked ? K.sel.add(c.value) : K.sel.delete(c.value); sync(); }));
        const a = L.querySelector('#kps-all'); if (a) a.onchange = () => { L.querySelectorAll('.kps-c').forEach((c) => { c.checked = a.checked; a.checked ? K.sel.add(c.value) : K.sel.delete(c.value); }); sync(); };
        sync();
      }
    };
    host.querySelector('#kps-mo').onchange = (e) => { K.month = e.target.value; K.sel.clear(); drawTeam(host, main); };
    host.querySelector('#kps-rg').onchange = (e) => { K.reg = e.target.value; K.sel.clear(); list(); };
    host.querySelector('#kps-q').oninput = (e) => { K.q = e.target.value; list(); };
    host.querySelector('#kps-xl').onclick = async () => {
      const rows = rowsNow(); if (!rows.length) { say('Nothing to download.'); return; }
      const out = rows.map((r) => { const k = r.kpis || {}, o = { 'Employee ID': r.employee_id, Name: r.rider_name || '', Region: regName(r.region_id), Month: String(r.perf_month).slice(0, 7), Score: r2(k.score != null ? k.score : r.score), Eligible: eligOk(k) === true ? 'Yes' : eligOk(k) === false ? 'No' : '' };
        (k.elig || []).forEach((x) => { o[x.label] = x.value; }); (k.rank || []).forEach((x) => { o[x.label] = x.value; o[x.label + ' points'] = x.points; }); o.Note = k.note || ''; return o; });
      try { await ensureXLSX(); const ws = XLSX.utils.json_to_sheet(out), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'KPI scores'); XLSX.writeFile(wb, 'kpi-scores-' + (K.month === 'all' ? 'all' : K.month) + '.xlsx'); }
      catch (_e) { try { downloadCSV(toCSV(out), 'kpi-scores.csv'); } catch (_e2) { say('Could not make the file.'); } }
    };
    if (M) {
      const dm = host.querySelector('#kps-delm'); if (dm) dm.onclick = () => delCards(all.filter((r) => String(r.perf_month).slice(0, 7) === K.month && (!K.reg || r.region_id === K.reg)), main, true);
      host.querySelector('#kps-bdel').onclick = () => delCards(all.filter((r) => K.sel.has(r.id)), main);
      host.querySelector('#kps-bclr').onclick = () => { K.sel.clear(); list(); };
    }
    list();
  }

  // ---------------------------------------------------------------- one card / add / edit / delete
  function openCard(r, main) {
    if (!r) return;
    openModal(`<div class="kps-card">${cardBlock(r)}</div>${canManage() ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:14px"><button type="button" class="btn small" id="kps-e">✎ Edit</button><button type="button" class="btn small outline" id="kps-d" style="color:#c0392b">🗑 Delete for good</button></div>` : ''}`);
    const e = document.getElementById('kps-e'); if (e) e.onclick = () => { closeModal(); editCard(r, main); };
    const d = document.getElementById('kps-d'); if (d) d.onclick = () => { closeModal(); delCards([r], main); };
  }
  function editCard(r, main) {
    if (!window.fhKpi) { say('Please reload FieldHub.'); return; }
    window.fhKpi.edit({ k: r.kpis, title: '✎ KPI score — ' + (r.rider_name || r.employee_id) + ' · ' + ML(r.perf_month),
      onSave: async (kpis) => { const q = await sb.from('kpi_scores').update({ kpis, score: kpis.score, source: 'manual' }).eq('id', r.id); if (q.error) { say(q.error.message); return; } closeModal(); say('Saved'); page(main); },
      onClear: () => { closeModal(); delCards([r], main); }, clearText: '🗑 Delete for good' });
  }
  function addCard(main) {
    const now = new Date(), m = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    openModal(`<h2 style="margin-top:0">+ Add a KPI score card</h2>
      <div class="two-col"><div class="form-row"><label>Employee ID</label><input id="kps-ae" placeholder="e.g. 13117"><div class="hint" id="kps-an"></div></div>
      <div class="form-row"><label>Month</label><input type="month" id="kps-am" value="${m}"></div></div>
      <button type="button" class="btn" id="kps-ago">Next — fill the score card</button>`);
    const ei = document.getElementById('kps-ae'), an = document.getElementById('kps-an');
    let who = null;
    ei.oninput = async () => { const v = ei.value.trim(); who = null; an.textContent = ''; if (!v) return;
      const { data } = await sb.from('profiles').select('id, full_name, employee_id').eq('employee_id', v).limit(1);
      if (ei.value.trim() !== v) return; who = (data || [])[0] || null; an.textContent = who ? '✓ ' + who.full_name : 'No account with this Employee ID yet — the score is kept and shows once the account has it.'; };
    document.getElementById('kps-ago').onclick = () => {
      const emp = ei.value.trim(), mo = document.getElementById('kps-am').value;
      if (!emp || !/^\d{4}-\d{2}$/.test(mo)) { say('Please type the Employee ID and choose the month.'); return; }
      const ex = (K.all || []).find((r) => String(r.employee_id).trim().toLowerCase() === emp.toLowerCase() && String(r.perf_month).slice(0, 7) === mo);
      if (ex && !confirm('There is already a score card for ' + emp + ' in ' + ML(mo) + '. Open it to edit?')) return;
      if (ex) { closeModal(); editCard(ex, main); return; }
      closeModal();
      window.fhKpi.edit({ k: null, title: '+ KPI score — ' + ((who && who.full_name) || emp) + ' · ' + ML(mo),
        onSave: async (kpis) => { const q = await sb.from('kpi_scores').insert({ employee_id: emp, perf_month: mo + '-01', kpis, score: kpis.score, source: 'manual', profile_id: who ? who.id : null, rider_name: who ? who.full_name : null });
          if (q.error) { say(/kpi_scores|schema cache/i.test(q.error.message) ? SETUP : q.error.message); return; } closeModal(); say('Saved'); page(main); } });
    };
  }
  function delCards(list, main, month) {
    if (!list.length) { say('Nothing to delete.'); return; }
    openModal(`<h2 style="margin-top:0">🗑 Delete ${list.length === 1 ? 'this score card' : list.length + ' score cards'} for good?</h2>
      <p>${month ? 'All score cards of <b>' + esc(ML(list[0].perf_month)) + '</b>' + (K.reg ? ' in ' + esc(regName(K.reg)) : '') + '.' : list.slice(0, 8).map((r) => esc((r.rider_name || r.employee_id) + ' · ' + ML(r.perf_month))).join('<br>') + (list.length > 8 ? '<br>…' : '')}</p>
      <p class="hint">This cannot be undone. The riders will no longer see ${list.length === 1 ? 'it' : 'them'}. Top performers are not changed.</p>
      <div style="display:flex;gap:8px"><button type="button" class="btn" id="kps-dgo" style="background:#c0392b">🗑 Delete for good</button><button type="button" class="btn outline" onclick="closeModal()">Cancel</button></div>`);
    document.getElementById('kps-dgo').onclick = async (e) => {
      e.target.disabled = true; e.target.textContent = 'Deleting…';
      const ids = list.map((r) => r.id); let bad = '';
      for (let i = 0; i < ids.length; i += 200) { const q = await sb.from('kpi_scores').delete().in('id', ids.slice(i, i + 200)); if (q.error) { bad = q.error.message; break; } }
      if (bad) { e.target.disabled = false; e.target.textContent = '🗑 Delete for good'; say(bad); return; }
      try { await sb.from('activity_log').insert({ actor_id: state.user.id, action: 'deleted KPI score cards', entity_type: 'KPI scores', entity_label: ids.length + ' score card(s)' + (month ? ' of ' + ML(list[0].perf_month) : '') }); } catch (_e) {}
      ids.forEach((id) => K.sel.delete(id)); closeModal(); say(ids.length + ' deleted'); page(main);
    };
  }
})();
