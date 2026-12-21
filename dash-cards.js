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
      html.fh-dark .fdc{background:#171e46;border-color:#2a3260}html.fh-dark .fdc-chip{background:#10152e;border-color:#2f3870;color:#cdd3ff}
      html.fh-dark .fdc-chip.r{background:#3a1814;color:#ffb4a8}html.fh-dark .fdc-chip.o{background:#3a2a10;color:#f3d9a8}html.fh-dark .fdc-chip.g{background:#12301f;color:#bfe8cf}`;
    document.head.appendChild(s);
  };

  // ---------------------------------------------------------------- queries card
  async function queriesCard() {
    const r = await sb.rpc('hq_dash'); if (r.error) return '';
    const d = r.data || {};
    const go = (tab, n, label, cls) => `<button type="button" class="fdc-chip ${cls || ''}" onclick="fhDashGoQ('${tab}')"><b>${n || 0}</b>${h(label)}</button>`;
    if (d.handler) {
      return `<div class="fdc"><h3>💬 Queries <a onclick="fhDashGoQ('open')">Open Queries →</a></h3>
        <div class="fdc-chips">${go('todo', d.todo, 'Waiting for you', d.todo ? 'o' : '')}${go('overdue', d.overdue, 'Overdue', d.overdue ? 'r' : '')}${go('team', d.with_team, 'With team')}${go('waiting', d.waiting, 'Waiting for rider')}${go('resolved', d.resolved_7, 'Resolved this week', 'g')}${d.assigned_open ? go('assigned', d.assigned_open, 'Assigned to you', 'o') : ''}</div>
        ${(d.people || []).length ? `<div class="fdc-list">${d.people.map(p => `<div class="fdc-li"><span class="nm">${h(p.name)}</span><span class="fdc-tag b">${p.n} open</span>${p.late ? `<span class="fdc-tag r">${p.late} overdue</span>` : ''}</div>`).join('')}</div>` : '<p class="hint" style="margin:0">Nothing open with the team.</p>'}
        ${d.by_team_7 ? `<p class="hint" style="margin:6px 0 0">${d.by_team_7} of this week's resolved queries were closed by the team.</p>` : ''}</div>`;
    }
    if (d.assigned_open || d.mine_reply || d.mine_open) {
      return `<div class="fdc"><h3>💬 Queries <a onclick="fhDashGoQ('')">Open →</a></h3><div class="fdc-chips">${d.assigned_open ? go('assigned', d.assigned_open, 'Assigned to you', 'o') : ''}${d.mine_reply ? go('mine', d.mine_reply, 'Replies for you', 'o') : ''}${go('mine', d.mine_open, 'My open queries')}</div></div>`;
    }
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
    const over = DUE.filter(x => x.days_left < 0).length;
    return `<div class="fdc"><h3>🔁 Tools due for re-issue <a onclick="fhDueAll()">See all ${DUE.length} →</a></h3>
      <div class="fdc-chips"><button type="button" class="fdc-chip ${over ? 'r' : ''}" onclick="fhDueAll('over')"><b>${over}</b>Overdue</button><button type="button" class="fdc-chip o" onclick="fhDueAll('soon')"><b>${DUE.length - over}</b>Due in the next 7 days</button>
        <button type="button" class="fdc-chip" onclick="fhDueAll('noreq')"><b>${DUE.filter(x => !x.open_request).length}</b>No request yet</button></div>
      <div class="fdc-list">${DUE.slice(0, 5).map((x, i) => rowHtml(x, i)).join('')}</div></div>`;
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

  // ---------------------------------------------------------------- one row on the Dashboard
  window.FH_DASH_HOOKS = window.FH_DASH_HOOKS || [];
  window.FH_DASH_HOOKS.push(async () => {
    css();
    const [a, b] = await Promise.all([queriesCard().catch(() => ''), dueCard().catch(() => '')]);
    return a || b ? `<div class="fdc-row">${a}${b}</div>` : '';
  });
})();
