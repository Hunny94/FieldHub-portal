// kpi-scores.js — v262 (30 Dec 2026): monthly KPI score cards for every rider (needs migration_129.sql)
//   Menu "KPI scores" (riders: "My KPI score"):
//   • My score — the months that have my score card (newest first) → the full score card (same as the top-performer pop-up).
//   • Team scores (staff) — riders of my own regions; Super Admin / Admin / "KPI scores — add, edit, delete": everyone.
//     Month / region / search filters, Excel download, open a card.
//   • Super Admin or "KPI scores — add, edit, delete" (kpi_manage): + Add score card, ✎ Edit, 🗑 Delete for good (one,
//     ticked ones, or a whole month), ⬆ Upload KPI Excel (the same upload as on the home page).
//   v263 (migration_130): Delete moves a card to the Trash (restore within 48 hours); the Super Admin can delete it
//   permanently from the Trash. The Excel file is never stored. Top performers are not changed here.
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
  const K = { tab: '', months: null, regs: new Set(), tp: false, elig: '', met: '', smin: '', smax: '', sort: 'score', month: '', reg: '', q: '', sel: new Set(), mine: null, all: null, trash: [], names: new Map(), my: '' };
  const WIN = 48 * 3600e3;
  const Q = (root, sel) => (root && root.querySelector(sel)) || {};   // a missing button never breaks the page
  let RUN = 0;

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
  .kps-ms{position:relative}.kps-ms>button{height:36px;border:1px solid #dfe3f0;border-radius:10px;padding:0 12px;font-size:13px;background:#fff;color:#1E2A6E;cursor:pointer;white-space:nowrap}
  .kps-pop{position:fixed;z-index:2147482500;background:#fff;border:1px solid #e3e7f3;border-radius:12px;box-shadow:0 20px 50px -15px rgba(10,15,45,.5);padding:8px 10px;max-height:60vh;overflow:auto;min-width:220px;font-size:13px}
  .kps-pop label{display:flex;gap:8px;align-items:center;padding:4px 2px;cursor:pointer}.kps-pop input{width:auto}.kps-pop .a{display:flex;gap:6px;margin:0 0 6px;padding-bottom:6px;border-bottom:1px solid #eef0f6}
  .kps-tp{all:unset;cursor:pointer;height:34px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:700;background:#fff4d6;color:#7a4f00;border:1px solid #f0d58a;display:inline-flex;align-items:center}.kps-tp.on{background:#f2b233;color:#1E2A6E;border-color:#e0a21f}
  .kps-star{display:inline-block;font-size:11px;font-weight:700;color:#7a4f00;background:#ffe8a3;border-radius:99px;padding:1px 7px;margin-left:6px}
  .kps-bar .num{width:90px}#kps-delm[hidden]{display:none!important}
  html.fh-dark .kps-ms>button{background:#10163a;border-color:#2c3672;color:#eef1ff}html.fh-dark .kps-pop{background:#171e46;border-color:#2c3672;color:#eef1ff}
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
    K.trash = all.filter((r) => r.deleted_at).sort((a, b) => String(b.deleted_at).localeCompare(String(a.deleted_at)));
    const live = all.filter((r) => !r.deleted_at);
    K.mine = live.filter((r) => r.profile_id === state.user.id || (emp && String(r.employee_id).trim().toLowerCase() === emp));
    K.all = live; K.every = all;
    try { const { data } = await sb.from('top_performers').select('employee_id, rider_id, perf_month'); K.tpk = new Set((data || []).flatMap((t) => [String(t.employee_id || '').trim().toLowerCase() + '|' + String(t.perf_month).slice(0, 7), 'id:' + t.rider_id + '|' + String(t.perf_month).slice(0, 7)])); } catch (_e) { K.tpk = new Set(); }
    const ids = [...new Set(K.trash.map((r) => r.deleted_by).filter((x) => x && !K.names.has(x)))];
    if (ids.length) { try { const { data } = await sb.from('profiles').select('id, full_name').in('id', ids); (data || []).forEach((p) => K.names.set(p.id, p.full_name)); } catch (_e) {} }
  }

  async function page(main) {
    const run = ++RUN;
    const bar = document.getElementById('topbar-actions'); if (bar) bar.innerHTML = '';
    main.innerHTML = '<p class="hint">Loading…</p>';
    try { await load(); } catch (e) { if (run === RUN && state.view === 'kpi_scores') main.innerHTML = `<div class="card"><b>${esc(SETUP)}</b><p class="hint">${esc(e.message || e)}</p></div>`; return; }
    if (run !== RUN || state.view !== 'kpi_scores') return;   // opened again, or another page was opened while loading
    const staff = !isRider();
    if (!K.tab) K.tab = staff && (canManage() || !K.mine.length) ? 'team' : 'mine';
    if (bar && canManage()) {
      bar.innerHTML = `${window.FHF ? window.FHF.button('kpi', () => page(main)) : ''} <button class="btn outline" type="button" id="kps-up">⬆ Upload KPI Excel</button> <button class="btn" type="button" id="kps-add">+ Add score card</button>`;
      Q(bar, '#kps-up').onclick = () => { if (window.fhTopKpiUpload) window.fhTopKpiUpload(); else say('Upload is not available.'); };
      Q(bar, '#kps-add').onclick = () => addCard(main);
    }
    main.innerHTML = `${staff ? `<div class="kps-tabs"><button type="button" data-t="mine" class="${K.tab === 'mine' ? 'on' : ''}">My score</button><button type="button" data-t="team" class="${K.tab === 'team' ? 'on' : ''}">${canManage() ? 'All riders' : 'My team'}</button>${canManage() ? `<button type="button" data-t="trash" class="${K.tab === 'trash' ? 'on' : ''}">🗑 Trash${K.trash.length ? ' (' + K.trash.length + ')' : ''}</button>` : ''}</div>` : ''}<div id="kps-body"></div>`;
    main.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { K.tab = b.dataset.t; K.sel.clear(); page(main); }));
    if (K.tab === 'trash' && !canManage()) K.tab = 'team';
    if (K.tab === 'mine' || !staff) drawMine(main.querySelector('#kps-body')); else if (K.tab === 'trash') drawTrash(main.querySelector('#kps-body'), main); else drawTeam(main.querySelector('#kps-body'), main);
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
  // a small "tick several" list (months / regions)
  function multi(btn, items, set, onChange) {
    document.querySelectorAll('.kps-pop').forEach((x) => x.remove());
    const pop = document.createElement('div'); pop.className = 'kps-pop';
    pop.innerHTML = `<div class="a"><button type="button" class="btn small outline" data-all>All</button><button type="button" class="btn small outline" data-none>Clear</button></div>` +
      items.map(([v, l]) => `<label><input type="checkbox" value="${esc(v)}" ${set.has(v) ? 'checked' : ''}> ${esc(l)}</label>`).join('');
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect(); pop.style.top = Math.min(window.innerHeight - pop.offsetHeight - 8, r.bottom + 4) + 'px'; pop.style.left = Math.max(8, Math.min(window.innerWidth - pop.offsetWidth - 8, r.left)) + 'px';
    const fire = () => { set.clear(); pop.querySelectorAll('input:checked').forEach((c) => set.add(c.value)); onChange(); };
    pop.querySelectorAll('input').forEach((c) => (c.onchange = fire));
    Q(pop, '[data-all]').onclick = () => { pop.querySelectorAll('input').forEach((c) => { c.checked = true; }); fire(); };
    Q(pop, '[data-none]').onclick = () => { pop.querySelectorAll('input').forEach((c) => { c.checked = false; }); fire(); };
    setTimeout(() => { const off = (e) => { if (!pop.contains(e.target) && e.target !== btn) { pop.remove(); document.removeEventListener('mousedown', off, true); } }; document.addEventListener('mousedown', off, true); }, 0);
  }
  const scoreOf = (r) => Number((r.kpis || {}).score != null ? r.kpis.score : r.score) || 0;
  const metAll = (k) => { const x = (k && k.rank) || []; return x.length ? x.every((y) => y.ok === true) : null; };
  const isTop = (r) => !!K.tpk && (K.tpk.has(String(r.employee_id).trim().toLowerCase() + '|' + String(r.perf_month).slice(0, 7)) || (r.profile_id && K.tpk.has('id:' + r.profile_id + '|' + String(r.perf_month).slice(0, 7))));

  function drawTeam(host, main) {
    const all = K.all || [];
    const months = [...new Set(all.map((r) => String(r.perf_month).slice(0, 7)))].sort().reverse();
    if (K.months === null) K.months = new Set(months.slice(0, 1));   // first time: the newest month
    [...K.months].forEach((m) => { if (!months.includes(m)) K.months.delete(m); });
    const regs = [...new Set(all.map((r) => r.region_id).filter(Boolean))].map((id) => [id, regName(id) || '(region)']).sort((a, b) => a[1].localeCompare(b[1]));
    const M = canManage();
    const mLab = () => !K.months.size ? 'All months' : K.months.size === 1 ? ML([...K.months][0]) : K.months.size + ' months';
    const rLab = () => !K.regs.size ? 'All regions' : K.regs.size === 1 ? (regName([...K.regs][0]) || '1 region') : K.regs.size + ' regions';
    host.innerHTML = `<div class="kps-bar">
        <span class="kps-ms"><button type="button" id="kps-mo">📅 ${esc(mLab())} ▾</button></span>
        <span class="kps-ms"><button type="button" id="kps-rg">📍 ${esc(rLab())} ▾</button></span>
        <button type="button" class="kps-tp${K.tp ? ' on' : ''}" id="kps-tp" title="Show only the top performers of the chosen months">⭐ Top performers</button>
        <input type="search" id="kps-q" placeholder="Search name or Employee ID" value="${esc(K.q)}"></div>
      <div class="kps-bar">
        <select id="kps-el"><option value="">Eligibility: all</option><option value="1" ${K.elig === '1' ? 'selected' : ''}>Eligible</option><option value="0" ${K.elig === '0' ? 'selected' : ''}>Not eligible</option></select>
        <select id="kps-mt"><option value="">Targets: all</option><option value="1" ${K.met === '1' ? 'selected' : ''}>All targets met</option><option value="0" ${K.met === '0' ? 'selected' : ''}>Not all met</option></select>
        <input type="number" class="num" id="kps-min" placeholder="Score from" value="${esc(K.smin)}" step="any"><input type="number" class="num" id="kps-max" placeholder="Score to" value="${esc(K.smax)}" step="any">
        <select id="kps-so"><option value="score" ${K.sort === 'score' ? 'selected' : ''}>Highest score first</option><option value="low" ${K.sort === 'low' ? 'selected' : ''}>Lowest score first</option><option value="name" ${K.sort === 'name' ? 'selected' : ''}>Name A→Z</option><option value="month" ${K.sort === 'month' ? 'selected' : ''}>Newest month first</option></select>
        <button type="button" class="btn outline small" id="kps-clr">Clear filters</button>
        <button type="button" class="btn outline small" id="kps-xl">⬇ Excel</button>
        ${M ? `<button type="button" class="btn outline small" id="kps-delm" style="color:#c0392b" ${K.months.size === 1 ? '' : 'hidden'}>🗑 Delete all of ${K.months.size === 1 ? esc(ML([...K.months][0])) : ''}${K.regs.size ? ' (chosen regions)' : ''}</button>` : ''}
        <span class="hint" id="kps-n"></span></div>
      ${M ? `<div class="kps-bulk" id="kps-bulk" hidden><b id="kps-bn">0</b> ticked <button type="button" class="btn small" id="kps-bdel" style="background:#c0392b">🗑 Delete ticked</button><button type="button" class="btn outline small" id="kps-bclr">Clear</button></div>` : ''}
      <div class="card" style="padding:0;overflow:auto"><div id="kps-list"></div></div>`;
    const rowsNow = () => { const q = K.q.trim().toLowerCase(), mn = K.smin === '' ? null : Number(K.smin), mx = K.smax === '' ? null : Number(K.smax);
      const out = all.filter((r) => (!K.months.size || K.months.has(String(r.perf_month).slice(0, 7))) && (!K.regs.size || K.regs.has(r.region_id))
        && (!K.tp || isTop(r)) && (!q || [r.rider_name, r.employee_id].join(' ').toLowerCase().includes(q))
        && (!K.elig || eligOk(r.kpis) === (K.elig === '1')) && (!K.met || metAll(r.kpis) === (K.met === '1'))
        && (mn == null || scoreOf(r) >= mn) && (mx == null || scoreOf(r) <= mx));
      const by = { score: (a, b) => scoreOf(b) - scoreOf(a), low: (a, b) => scoreOf(a) - scoreOf(b), name: (a, b) => String(a.rider_name || '').localeCompare(String(b.rider_name || '')), month: (a, b) => String(b.perf_month).localeCompare(String(a.perf_month)) || scoreOf(b) - scoreOf(a) }[K.sort] || ((a, b) => scoreOf(b) - scoreOf(a));
      return out.sort(by); };
    const list = () => {
      const rows = rowsNow();
      const avg = rows.length ? r2(rows.reduce((x, r) => x + scoreOf(r), 0) / rows.length) : 0;
      host.querySelector('#kps-n').textContent = rows.length + ' score card' + (rows.length === 1 ? '' : 's') + (rows.length ? ' · average ' + avg + ' · ' + rows.filter((r) => eligOk(r.kpis) === true).length + ' eligible · ' + rows.filter(isTop).length + ' ⭐' : '');
      const L = host.querySelector('#kps-list');
      L.innerHTML = rows.length ? `<table class="kps-t"><thead><tr>${M ? '<th style="width:32px"><input type="checkbox" id="kps-all" title="Tick all shown"></th>' : ''}<th>#</th><th>Rider</th><th>Region</th><th>Month</th><th>Score</th><th>Eligible</th><th>Targets</th><th></th></tr></thead><tbody>
        ${rows.slice(0, 2000).map((r, i) => { const e = eligOk(r.kpis), t = metAll(r.kpis); return `<tr class="cl" data-id="${r.id}">${M ? `<td data-stop><input type="checkbox" class="kps-c" value="${r.id}" ${K.sel.has(r.id) ? 'checked' : ''}></td>` : ''}<td class="hint">${i + 1}</td>
          <td><b>${esc(r.rider_name || '—')}</b>${isTop(r) ? '<span class="kps-star">⭐ Top performer</span>' : ''}<br><span class="kps-sub">${esc(r.employee_id)}${r.profile_id ? '' : ' · not linked to an account yet'}</span></td><td>${esc(regName(r.region_id) || '—')}</td><td>${esc(ML(r.perf_month))}</td>
          <td><span class="kps-sc">${esc(r2(scoreOf(r)))}</span></td><td>${e === true ? '<span class="kps-ok">✓</span>' : e === false ? '<span class="kps-no">✗</span>' : '—'}</td><td>${t === true ? '<span class="kps-ok">All met</span>' : t === false ? '<span class="kps-sub">Not all</span>' : '—'}</td>
          <td data-stop style="white-space:nowrap">${M ? `<button type="button" class="btn small outline" data-ed="${r.id}">✎ Edit</button> <button type="button" class="btn small outline" data-del="${r.id}" style="color:#c0392b" title="Delete (to the Trash)">🗑</button>` : ''}</td></tr>`; }).join('')}</tbody></table>`
        : `<div class="kps-empty">No score cards match these filters.${M ? ' Use “⬆ Upload KPI Excel” or “+ Add score card”.' : ''}</div>`;
      L.querySelectorAll('[data-stop]').forEach((td) => (td.onclick = (e) => e.stopPropagation()));
      L.querySelectorAll('tr[data-id]').forEach((tr) => (tr.onclick = () => openCard(all.find((x) => x.id === tr.dataset.id), main)));
      L.querySelectorAll('[data-ed]').forEach((b) => (b.onclick = () => editCard(all.find((x) => x.id === b.dataset.ed), main)));
      L.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => delCards(all.filter((x) => x.id === b.dataset.del), main)));
      if (M) {
        const shown = new Set(rows.map((r) => r.id)); [...K.sel].forEach((id) => { if (!shown.has(id)) K.sel.delete(id); });
        const sync = () => { const n = K.sel.size; host.querySelector('#kps-bulk').hidden = !n; host.querySelector('#kps-bn').textContent = n; const a = L.querySelector('#kps-all'); if (a) { a.checked = n && n === rows.length; a.indeterminate = n > 0 && n < rows.length; } };
        L.querySelectorAll('.kps-c').forEach((c) => (c.onchange = () => { c.checked ? K.sel.add(c.value) : K.sel.delete(c.value); sync(); }));
        const a = L.querySelector('#kps-all'); if (a) a.onchange = () => { L.querySelectorAll('.kps-c').forEach((c) => { c.checked = a.checked; a.checked ? K.sel.add(c.value) : K.sel.delete(c.value); }); sync(); };
        sync();
      }
    };
    const bm = host.querySelector('#kps-mo'), br = host.querySelector('#kps-rg');
    bm.onclick = () => multi(bm, months.map((m) => [m, ML(m)]), K.months, () => { bm.textContent = '📅 ' + mLab() + ' ▾'; list(); refreshDelm(); });
    br.onclick = () => multi(br, regs, K.regs, () => { br.textContent = '📍 ' + rLab() + ' ▾'; list(); });
    const refreshDelm = () => { const d = host.querySelector('#kps-delm'); if (!d) return; d.hidden = K.months.size !== 1; if (K.months.size === 1) d.textContent = '🗑 Delete all of ' + ML([...K.months][0]) + (K.regs.size ? ' (chosen regions)' : ''); };
    Q(host, '#kps-tp').onclick = (e) => { K.tp = !K.tp; e.currentTarget.classList.toggle('on', K.tp); list(); };
    Q(host, '#kps-q').oninput = (e) => { K.q = e.target.value; list(); };
    Q(host, '#kps-el').onchange = (e) => { K.elig = e.target.value; list(); };
    Q(host, '#kps-mt').onchange = (e) => { K.met = e.target.value; list(); };
    Q(host, '#kps-min').oninput = (e) => { K.smin = e.target.value; list(); };
    Q(host, '#kps-max').oninput = (e) => { K.smax = e.target.value; list(); };
    Q(host, '#kps-so').onchange = (e) => { K.sort = e.target.value; list(); };
    Q(host, '#kps-clr').onclick = () => { K.months = new Set(); K.regs = new Set(); K.tp = false; K.elig = ''; K.met = ''; K.smin = ''; K.smax = ''; K.q = ''; K.sort = 'score'; drawTeam(host, main); };
    Q(host, '#kps-xl').onclick = async () => {
      const rows = rowsNow(); if (!rows.length) { say('Nothing to download.'); return; }
      const out = rows.map((r) => { const k = r.kpis || {}, o = { 'Employee ID': r.employee_id, Name: r.rider_name || '', Region: regName(r.region_id), Month: String(r.perf_month).slice(0, 7), 'Top performer': isTop(r) ? 'Yes' : '', Score: r2(scoreOf(r)), Eligible: eligOk(k) === true ? 'Yes' : eligOk(k) === false ? 'No' : '', 'All targets met': metAll(k) === true ? 'Yes' : metAll(k) === false ? 'No' : '' };
        (k.elig || []).forEach((x) => { o[x.label] = x.value; }); (k.rank || []).forEach((x) => { o[x.label] = x.value; o[x.label + ' points'] = x.points; }); o.Note = k.note || '';
        Object.entries(k.extra || {}).forEach(([kk, v]) => { const c = window.FHF ? window.FHF.cols('kpi').find((x) => x.key === kk) : null; o[c ? c.label : kk] = v; }); return o; });
      try { await ensureXLSX(); const ws = XLSX.utils.json_to_sheet(out), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'KPI scores'); XLSX.writeFile(wb, 'kpi-scores.xlsx'); }
      catch (_e) { try { downloadCSV(toCSV(out), 'kpi-scores.csv'); } catch (_e2) { say('Could not make the file.'); } }
    };
    if (M) {
      const dm = host.querySelector('#kps-delm'); if (dm) dm.onclick = () => { const m = [...K.months][0]; delCards(all.filter((r) => String(r.perf_month).slice(0, 7) === m && (!K.regs.size || K.regs.has(r.region_id))), main, true); };
      Q(host, '#kps-bdel').onclick = () => delCards(all.filter((r) => K.sel.has(r.id)), main);
      Q(host, '#kps-bclr').onclick = () => { K.sel.clear(); list(); };
    }
    list();
  }

  // ---------------------------------------------------------------- one card / add / edit / delete
  function openCard(r, main) {
    if (!r) return;
    openModal(`<div class="kps-card">${cardBlock(r)}</div>${canManage() ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:14px"><button type="button" class="btn small" id="kps-e">✎ Edit</button><button type="button" class="btn small outline" id="kps-d" style="color:#c0392b">🗑 Delete</button></div>` : ''}`);
    const e = document.getElementById('kps-e'); if (e) e.onclick = () => { closeModal(); editCard(r, main); };
    const d = document.getElementById('kps-d'); if (d) d.onclick = () => { closeModal(); delCards([r], main); };
  }
  function editCard(r, main) {
    if (!window.fhKpi) { say('Please reload FieldHub.'); return; }
    window.fhKpi.edit({ k: r.kpis, title: '✎ KPI score — ' + (r.rider_name || r.employee_id) + ' · ' + ML(r.perf_month),
      onSave: async (kpis) => { const q = await sb.from('kpi_scores').update({ kpis, score: kpis.score, source: 'manual' }).eq('id', r.id); if (q.error) { say(q.error.message); return; } closeModal(); say('Saved'); page(main); },
      onClear: () => { closeModal(); delCards([r], main); }, clearText: '🗑 Delete' });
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
    (document.getElementById('kps-ago') || {}).onclick = () => {
      const emp = ei.value.trim(), mo = document.getElementById('kps-am').value;
      if (!emp || !/^\d{4}-\d{2}$/.test(mo)) { say('Please type the Employee ID and choose the month.'); return; }
      const tr = (K.trash || []).find((r) => String(r.employee_id).trim().toLowerCase() === emp.toLowerCase() && String(r.perf_month).slice(0, 7) === mo);
      if (tr) { if (!confirm('The score card of ' + emp + ' for ' + ML(mo) + ' is in the Trash. Bring it back and edit it?')) return;
        sb.from('kpi_scores').update({ deleted_at: null, deleted_by: null }).eq('id', tr.id).then(({ error }) => { if (error) { say(error.message); return; } closeModal(); tr.deleted_at = null; editCard(tr, main); }); return; }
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
    openModal(`<h2 style="margin-top:0">🗑 Delete ${list.length === 1 ? 'this score card' : list.length + ' score cards'}?</h2>
      <p>${month ? 'All score cards of <b>' + esc(ML(list[0].perf_month)) + '</b>' + (K.regs.size ? ' in the chosen region(s)' : '') + ' (' + list.length + ').' : list.slice(0, 8).map((r) => esc((r.rider_name || r.employee_id) + ' · ' + ML(r.perf_month))).join('<br>') + (list.length > 8 ? '<br>…' : '')}</p>
      <p class="hint">${list.length === 1 ? 'It goes' : 'They go'} to the <b>Trash</b>: the rider no longer sees ${list.length === 1 ? 'it' : 'them'}, and you can restore ${list.length === 1 ? 'it' : 'them'} within 48 hours (KPI scores → Trash). Top performers are not changed.</p>
      <div style="display:flex;gap:8px"><button type="button" class="btn" id="kps-dgo" style="background:#c0392b">🗑 Delete</button><button type="button" class="btn outline" onclick="closeModal()">Cancel</button></div>`);
    (document.getElementById('kps-dgo') || {}).onclick = async (e) => {
      e.target.disabled = true; e.target.textContent = 'Deleting…';
      const ids = list.map((r) => r.id); let bad = '';
      for (let i = 0; i < ids.length; i += 200) { const q = await sb.from('kpi_scores').update({ deleted_at: new Date().toISOString(), deleted_by: state.user.id }).in('id', ids.slice(i, i + 200)); if (q.error) { bad = q.error.message; break; } }
      if (bad) { e.target.disabled = false; e.target.textContent = '🗑 Delete'; say(/deleted_at|deleted_by|schema cache/i.test(bad) ? 'Please run migration_130.sql in Supabase first.' : bad); return; }
      try { await sb.from('activity_log').insert({ actor_id: state.user.id, action: 'deleted KPI score cards (to Trash)', entity_type: 'KPI scores', entity_label: ids.length + ' score card(s)' + (month ? ' of ' + ML(list[0].perf_month) : '') }); } catch (_e) {}
      ids.forEach((id) => K.sel.delete(id)); closeModal(); say(ids.length + ' moved to the Trash — restore within 48 hours'); page(main);
    };
  }

  // ---------------------------------------------------------------- Trash (restore within 48 hours; Super Admin: delete permanently)
  function drawTrash(host, main) {
    const SA = isSuperAdmin(), rows = K.trash || [];
    const dt = (d) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    const sel = new Set();
    host.innerHTML = `<p class="hint" style="margin:0 0 10px">Deleted score cards stay here. <b>Restore</b> works within 48 hours of deleting.${SA ? ' <b>Delete permanently</b> removes them for good (Super Admin only).' : ''}</p>
      ${SA ? `<div class="kps-bulk" id="kps-tb" hidden><b id="kps-tn">0</b> ticked <button type="button" class="btn small outline" id="kps-tres">↩ Restore ticked</button><button type="button" class="btn small" id="kps-tdel" style="background:#c0392b">Delete ticked permanently</button></div>` : ''}
      <div class="card" style="padding:0;overflow:auto">${rows.length ? `<table class="kps-t"><thead><tr>${SA ? '<th style="width:32px"><input type="checkbox" id="kps-ta"></th>' : ''}<th>Rider</th><th>Month</th><th>Score</th><th>Deleted</th><th></th></tr></thead><tbody>
        ${rows.map((r) => { const ok = Date.now() - new Date(r.deleted_at) < WIN; return `<tr>${SA ? `<td><input type="checkbox" class="kps-tc" value="${r.id}"></td>` : ''}<td><b>${esc(r.rider_name || '—')}</b><br><span class="kps-sub">${esc(r.employee_id)}</span></td>
          <td>${esc(ML(r.perf_month))}</td><td><span class="kps-sc">${esc(r2((r.kpis || {}).score != null ? r.kpis.score : r.score))}</span></td>
          <td>${esc(dt(r.deleted_at))}<br><span class="kps-sub">by ${esc(K.names.get(r.deleted_by) || '—')}</span></td>
          <td style="white-space:nowrap">${ok ? `<button type="button" class="btn small outline" data-res="${r.id}">↩ Restore</button>` : '<span class="kps-sub">Restore window passed</span>'} ${SA ? `<button type="button" class="btn small outline" data-pdel="${r.id}" style="color:#c0392b">Delete permanently</button>` : ''}</td></tr>`; }).join('')}</tbody></table>`
        : '<div class="kps-empty">The Trash is empty.</div>'}</div>`;
    const restore = async (ids) => {
      const late = ids.filter((id) => { const r = rows.find((x) => x.id === id); return r && Date.now() - new Date(r.deleted_at) >= WIN; });
      const ok = ids.filter((id) => !late.includes(id)); if (!ok.length) { say('The 48-hour restore window has passed for these.'); return; }
      const q = await sb.from('kpi_scores').update({ deleted_at: null, deleted_by: null }).in('id', ok); if (q.error) { say(q.error.message); return; }
      try { await sb.from('activity_log').insert({ actor_id: state.user.id, action: 'restored KPI score cards', entity_type: 'KPI scores', entity_label: ok.length + ' score card(s)' }); } catch (_e) {}
      say(ok.length + ' restored' + (late.length ? ' · ' + late.length + ' past 48 hours' : '')); page(main);
    };
    const purge = (ids) => {
      if (!ids.length) return;
      openModal(`<h2 style="margin-top:0">Delete ${ids.length === 1 ? 'this score card' : ids.length + ' score cards'} permanently?</h2><p class="hint">This cannot be undone — not even from the Trash.</p>
        <div style="display:flex;gap:8px"><button type="button" class="btn" id="kps-pgo" style="background:#c0392b">Delete permanently</button><button type="button" class="btn outline" onclick="closeModal()">Cancel</button></div>`);
      (document.getElementById('kps-pgo') || {}).onclick = async (e) => {
        e.target.disabled = true;
        for (let i = 0; i < ids.length; i += 200) { const q = await sb.from('kpi_scores').delete().in('id', ids.slice(i, i + 200)); if (q.error) { e.target.disabled = false; say(q.error.message); return; } }
        try { await sb.from('activity_log').insert({ actor_id: state.user.id, action: 'deleted KPI score cards permanently', entity_type: 'KPI scores', entity_label: ids.length + ' score card(s)' }); } catch (_e) {}
        closeModal(); say(ids.length + ' deleted permanently'); page(main);
      };
    };
    host.querySelectorAll('[data-res]').forEach((b) => (b.onclick = () => restore([b.dataset.res])));
    host.querySelectorAll('[data-pdel]').forEach((b) => (b.onclick = () => purge([b.dataset.pdel])));
    if (SA && rows.length) {
      const sync = () => { host.querySelector('#kps-tb').hidden = !sel.size; host.querySelector('#kps-tn').textContent = sel.size; };
      host.querySelectorAll('.kps-tc').forEach((c) => (c.onchange = () => { c.checked ? sel.add(c.value) : sel.delete(c.value); sync(); }));
      Q(host, '#kps-ta').onchange = (e) => { host.querySelectorAll('.kps-tc').forEach((c) => { c.checked = e.target.checked; e.target.checked ? sel.add(c.value) : sel.delete(c.value); }); sync(); };
      Q(host, '#kps-tres').onclick = () => restore([...sel]);
      Q(host, '#kps-tdel').onclick = () => purge([...sel]);
    }
  }
})();
