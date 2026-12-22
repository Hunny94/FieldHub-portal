// =====================================================================================
// dash-cards.js — v200: two Dashboard cards (needs migration_95 + migration_96)
//   💬 Queries: what is waiting for you, overdue, with the team (per person), waiting for riders
//   🔁 Tools due for re-issue (next 7 days + overdue) — Super Admin, Inventory Coordinator, or "Tools due for re-issue"
//      Each row: Re-issue now (opens Issue tool) · Request from store (raises the rider's request, Pending from Store)
// =====================================================================================
(function () {
  'use strict';
  const h = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const fd = (d) => (d ? (typeof formatDate === 'function' ? formatDate(d) : String(d).slice(0, 10)) : '—');
  const closeAll = () => { while (document.getElementById('active-modal')) closeModal(); };
  let DUE = [];

  // new permissions in Access Control
  try {
    const G = typeof GRANTABLE_PERMISSIONS !== 'undefined' ? GRANTABLE_PERMISSIONS : null;
    if (Array.isArray(G)) [['devices_manage', 'Devices — manage POS / Barcode printers / E-bikes (no deleting)'], ['reissue_due', 'Tools due for re-issue — see on Dashboard, re-issue, request from store'], ['resigned_manage', 'Resigned staff — exit checklist (mark items received)']]
      .forEach(p => { if (!G.some(x => x[0] === p[0])) G.push(p); });
  } catch (_e) {}

  const css = () => {
    if (document.getElementById('fdc-css')) return;
    const s = document.createElement('style'); s.id = 'fdc-css';
    s.textContent = `
      .fdc-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px;margin:0 0 12px}
      .fdc{background:var(--card,#fff);border:1px solid var(--line,#e6e8f2);border-radius:14px;padding:12px 14px;box-shadow:var(--shadow,none)}
      .fdc h3{margin:0 0 8px;font-size:15px;display:flex;align-items:center;gap:8px}.fdc h3 a{margin-left:auto;font-size:12px;font-weight:600;cursor:pointer}
      .fdc-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
      .fdc-chip{border:1px solid #dfe3f1;background:#f6f7fc;border-radius:10px;padding:5px 10px;font-size:12px;cursor:pointer;color:#1E2A6E;text-align:left}
      .fdc-chip b{display:block;font-size:18px;line-height:1.1}.fdc-chip.r{border-color:#f3c0b8;background:#fdf0ee;color:#a5281b}.fdc-chip.o{border-color:#f0d3a4;background:#fff6e8;color:#8a5410}.fdc-chip.g{border-color:#bfe2cb;background:#eef8f1;color:#25603d}
      .fdc-chip:hover{filter:brightness(.96)}
      .fdc-list{display:grid;gap:4px;font-size:12.5px}.fdc-li{display:flex;gap:6px;align-items:center;border-top:1px solid var(--line,#eef0f6);padding-top:5px}
      .fdc-li .nm{flex:1;min-width:0}.fdc-li .nm small{color:#6b7290;display:block}
      .fdc-tag{font-size:11px;font-weight:700;border-radius:999px;padding:1px 8px;white-space:nowrap}.fdc-tag.r{background:#fde4e1;color:#a5281b}.fdc-tag.o{background:#fff0dc;color:#9a5b12}.fdc-tag.b{background:#e5ecff;color:#2a3f9a}
      .fdc-li .btn{padding:3px 8px!important;font-size:11.5px!important}
      .grid-4.fh-stagger.fdc-more{grid-template-columns:repeat(var(--fdc-n,5),minmax(0,1fr))!important}
      @media (max-width:1300px){.grid-4.fh-stagger.fdc-more{grid-template-columns:repeat(4,minmax(0,1fr))!important}}
      @media (max-width:900px){.grid-4.fh-stagger.fdc-more{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
      .fdc-mini{display:flex;flex-direction:column;gap:1px;margin-top:4px;font-size:11.5px;line-height:1.35}
      .fdc-mini a{color:#5b6483;cursor:pointer;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fdc-mini a:hover{color:#1E2A6E;text-decoration:underline}
      .fdc-mini a b{color:#1E2A6E}.fdc-mini a.r,.fdc-mini a.r b{color:#c0392b}.fdc-mini a.o b{color:#b26a00}
      .fh-needs.fdc-hide{display:none!important}.fhd-row:has(> .fh-needs.fdc-hide){grid-template-columns:minmax(0,1fr)!important}
      html.fh-dark .fdc-mini a{color:#b8bfe6}html.fh-dark .fdc-mini a b{color:#e6e9ff}
      html.fh-dark .fdc{background:#171e46;border-color:#2a3260}html.fh-dark .fdc-chip{background:#10152e;border-color:#2f3870;color:#cdd3ff}
      html.fh-dark .fdc-chip.r{background:#3a1814;color:#ffb4a8}html.fh-dark .fdc-chip.o{background:#3a2a10;color:#f3d9a8}html.fh-dark .fdc-chip.g{background:#12301f;color:#bfe8cf}`;
    document.head.appendChild(s);
  };

  // ---------------------------------------------------------------- v202: small number cards in the Dashboard's number row
  const mini = (rows) => `<div class="fdc-mini">${rows.filter(Boolean).map(([n, t, fn, cls]) => `<a class="${cls || ''}" onclick="event.stopPropagation();${fn}" title="${h(t)}"><b>${n}</b> ${h(t)}</a>`).join('')}</div>`;
  const stat = (cls, ic, n, label, go, rows, tip) => `<div class="card stat-card ${cls} ${n > 0 ? 'attn' : ''} fdc-stat" style="cursor:pointer" onclick="${go}" title="${h(tip || '')}"><span class="sico" style="font-size:16px">${ic}</span>
      <div class="stat-number">${n}</div><div class="stat-label">${h(label)}</div>${mini(rows)}<span class="go">View ›</span></div>`;
  async function queriesCard() {
    const r = await sb.rpc('hq_dash'); if (r.error) return '';
    const d = r.data || {};
    if (d.handler) return stat('sky', '💬', d.todo || 0, 'Queries waiting for you', "fhDashGoQ('todo')", [
      d.overdue ? [d.overdue, 'overdue', "fhDashGoQ('overdue')", 'r'] : null, [d.with_team || 0, 'with team', "fhDashGoQ('team')"], [d.waiting || 0, 'waiting for rider', "fhDashGoQ('waiting')"], d.assigned_open ? [d.assigned_open, 'assigned to you', "fhDashGoQ('assigned')", 'o'] : null],
      'Rider queries: new, rider replied, or resolved by the team — click to open');
    if (d.assigned_open || d.mine_reply || d.mine_open) return stat('sky', '💬', (d.assigned_open || 0) + (d.mine_reply || 0), 'Queries for you', "fhDashGoQ('')", [
      d.assigned_open ? [d.assigned_open, 'assigned to you', "fhDashGoQ('assigned')", 'o'] : null, d.mine_reply ? [d.mine_reply, 'replies on my queries', "fhDashGoQ('mine')", 'o'] : null, [d.mine_open || 0, 'my open queries', "fhDashGoQ('mine')"]],
      'Queries assigned to you and replies on your own queries');
    return '';
  }
  window.fhDashGoQ = (tab) => { try { window.__hqTab = tab; } catch (_e) {} navigateTo('queries'); };

  // ---------------------------------------------------------------- tools due for re-issue
  const canDue = () => typeof hasPermission === 'function' && (isSuperAdmin() || (state.profile && state.profile.role === 'inventory_coordinator') || hasPermission('reissue_due'));
  const whenTag = (x) => x.days_left < 0 ? `<span class="fdc-tag r">Overdue ${-x.days_left} day${x.days_left === -1 ? '' : 's'}</span>` : x.days_left === 0 ? '<span class="fdc-tag r">Due today</span>' : `<span class="fdc-tag o">In ${x.days_left} day${x.days_left === 1 ? '' : 's'}</span>`;
  const reqTag = (x) => x.open_request ? `<span class="fdc-tag b" title="Request already open${x.open_request.store ? ', pending from store' : ''}">${x.open_request.store ? '⏸ From store' : 'Request open'}</span>` : '';
  const rowHtml = (x, i) => `<div class="fdc-li"><span class="nm"><b>${h(x.rider_name)}</b> · ${h(x.tool_name)}<small>${h(x.employee_id || '')}${x.region ? ' · ' + h(x.region) : ''}${x.sub_region ? ' · ' + h(x.sub_region) : ''} · last ${h(fd(x.issued_date))}, due ${h(fd(x.due_date))}</small></span>${whenTag(x)}${reqTag(x)}
      <button class="btn small" type="button" onclick="fhDueIssue(${i})" title="Issue the tool now">Re-issue</button>${x.open_request && x.open_request.store ? '' : `<button class="btn small outline" type="button" onclick="fhDueStore(${i})" title="Raise the rider's request and mark it Pending from Store">Request from store</button>`}</div>`;
  async function dueCard() {
    if (!canDue()) return '';
    const r = await sb.rpc('fh_reissue_due', { p_days: 7 }); if (r.error) return '';
    DUE = r.data || []; if (!DUE.length) return '';
    const over = DUE.filter(x => x.days_left < 0).length, noreq = DUE.filter(x => !x.open_request).length;
    return stat('clay', '🔁', DUE.length, 'Tools due for re-issue', 'fhDueAll()', [over ? [over, 'overdue', "fhDueAll('over')", 'r'] : null, [DUE.length - over, 'due in 7 days', "fhDueAll('soon')"], [noreq, 'no request yet', "fhDueAll('noreq')", noreq ? 'o' : '']],
      'Riders whose tools are due for re-issue within 7 days, or overdue — click to re-issue or request from the store');
  }
  window.fhDueIssue = async (i) => {
    const x = DUE[i]; if (!x) return;
    closeAll(); await openNewToolIssuanceModal();
    const r = document.getElementById('ti-rider'), t = document.getElementById('ti-tool');
    if (r && ![...r.options].some(o => o.value === x.rider_id)) { say(`${x.rider_name} is not in your list of riders`); return; }
    if (r) { r.value = x.rider_id; r.dispatchEvent(new Event('change')); }
    if (t) { t.value = x.tool_type_id; t.dispatchEvent(new Event('change')); }
  };
  window.fhDueStore = async (i) => {
    const x = DUE[i]; if (!x) return;
    const note = prompt(`Request ${x.tool_name} for ${x.rider_name} from the main store?\n\nThis raises the rider's "${x.tool_name}" request (or uses his open one) and marks it "Pending from Store". Note (optional):`, `${x.tool_name} re-issue due on ${fd(x.due_date)}`);
    if (note === null) return;
    let handler = null;
    try { const l = await sb.from('request_category_tools').select('category_id').eq('tool_type_id', x.tool_type_id).limit(1); const c = l.data && l.data[0]; if (c && typeof fhPickHandler === 'function') handler = await fhPickHandler(x.rider_id, c.category_id); } catch (_e) {}
    const { data, error } = await sb.rpc('fh_reissue_request', { p_rider: x.rider_id, p_tool_type: x.tool_type_id, p_handler: handler, p_note: note || null });
    if (error) { say(String(error.message || error).replace(/^.*?:\s*(?=[A-Z])/, '')); return; }
    say(data.existing ? 'His open request is now "Pending from Store"' : 'Request raised and marked "Pending from Store"');
    x.open_request = { id: data.request_id, store: true };
    if (document.getElementById('fdc-all')) fhDueAll(window.__fdcF || ''); else if (state.view === 'dashboard') renderDashboard();
  };
  window.fhDueAll = (f) => {
    window.__fdcF = f || '';
    const list = DUE.map((x, i) => [x, i]).filter(([x]) => !f || (f === 'over' ? x.days_left < 0 : f === 'soon' ? x.days_left >= 0 : !x.open_request));
    closeAll();
    openModal(`<h2>🔁 Tools due for re-issue</h2><p class="hint">Active roster riders whose last issue of a tool is due within 7 days, or overdue. Re-issue opens "Issue tool". Request from store raises the rider's request and marks it "Pending from Store".</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">${[['', 'All'], ['over', 'Overdue'], ['soon', 'Next 7 days'], ['noreq', 'No request yet']].map(([k, l]) => `<button type="button" class="fdc-chip ${(f || '') === k ? 'o' : ''}" onclick="fhDueAll('${k}')">${l}</button>`).join('')}<span style="flex:1"></span><button class="btn small outline" type="button" onclick="fhDueXl()">⬇ Excel</button></div>
      <div class="fdc-list" id="fdc-all" style="max-height:60vh;overflow:auto">${list.map(([x, i]) => rowHtml(x, i)).join('') || '<p class="hint">Nothing here.</p>'}</div>`);
    const m = document.querySelector('#active-modal .modal'); if (m) m.style.maxWidth = 'min(860px,96vw)';
  };
  window.fhDueXl = async () => {
    await ensureXLSX();
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(DUE.map(x => ({ Rider: x.rider_name, 'Employee ID': x.employee_id || '', Region: x.region || '', 'Sub-region': x.sub_region || '', Tool: x.tool_name, 'Last issued': x.issued_date, 'Due on': x.due_date,
      'Days left': x.days_left, Request: x.open_request ? (x.open_request.store ? 'Pending from Store' : 'Open') : '' }))), 'Due for re-issue');
    const f = 'tools-due-for-reissue-' + new Date().toISOString().slice(0, 10) + '.xlsx';
    if (typeof fhSaveXlsx === 'function') fhSaveXlsx(wb, f); else XLSX.writeFile(wb, f);
  };

  // ---------------------------------------------------------------- into the Dashboard's number row
  window.FH_DASH_HOOKS = window.FH_DASH_HOOKS || [];
  window.FH_DASH_HOOKS.push(async () => {
    css();
    const [a, b] = await Promise.all([queriesCard().catch(() => ''), dueCard().catch(() => '')]);
    return `<template id="fdc-stats">${a}${b}</template>`;
  });
  // "Needs my action" becomes one small number card too (the long list is hidden)
  function needsStat(needs) {
    const rows = [...needs.querySelectorAll('.fh-need')].map((x) => { const n = parseInt((x.querySelector('.nb') || {}).textContent, 10) || 0; const t = (x.querySelector('.tx') || {}).textContent || ''; const go = (/navigateTo\('([a-z_]+)'\)/.exec(x.getAttribute('onclick') || '') || [])[1]; return [n, t, go]; });
    const total = rows.reduce((s2, r) => s2 + r[0], 0), sig = rows.map((r) => r[0] + r[1]).join('|');
    return { sig, html: `<div class="card stat-card amber ${total ? 'attn' : ''} fdc-stat fdc-needs" data-sig="${h(sig)}" style="cursor:pointer" onclick="navigateTo('${(rows.find((r) => r[0]) || rows[0] || [0, '', 'requests'])[2] || 'requests'}')" title="Things that need your action — click a line to open it">
      <span class="sico" style="font-size:16px">✅</span><div class="stat-number">${total}</div><div class="stat-label">${total ? 'Need my action' : 'Needs my action — all clear'}</div>
      ${mini(rows.filter((r) => r[0]).map((r) => [r[0], r[1].replace(/^Requests assigned to me$/, 'requests assigned to me'), r[2] ? `navigateTo('${r[2]}')` : '', 'o']))}<span class="go">View ›</span></div>` };
  }
  function place() {
    if (typeof state === 'undefined' || state.view !== 'dashboard') return;
    const main = document.getElementById('main-content'), grid = main && main.querySelector('.grid-4.fh-stagger'); if (!grid) return;
    const tpl = main.querySelector('#fdc-stats');
    if (tpl) { grid.insertAdjacentHTML('beforeend', tpl.innerHTML); tpl.remove(); }
    // v214: "Needs my action" stays a short list of its lines (pending approvals, roster changes …) beside Top performers,
    // as before v202 — no separate number card (that hid the lines and made Top performers fill the whole row)
    const oldN = grid.querySelector('.fdc-needs'); if (oldN) oldN.remove();
    const needs = main.querySelector('.fh-needs'); if (needs) needs.classList.remove('fdc-hide');
    const k = grid.querySelectorAll(':scope > .stat-card').length;
    grid.classList.toggle('fdc-more', k > 4); grid.style.setProperty('--fdc-n', Math.min(k, 7));
  }
  let tq = 0;
  new MutationObserver(() => { if (!tq) tq = setTimeout(() => { tq = 0; place(); }, 60); }).observe(document.documentElement, { childList: true, subtree: true });
})();
