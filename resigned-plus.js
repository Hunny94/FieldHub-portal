// =====================================================================================
// resigned-plus.js — v200: Resigned staff → exit checklist (needs migration_96)
//   One line per person (tap to open the checklist): uniform shirts, SIM card, WhatsApp deleted, exited all groups,
//   POS machine + charger, barcode machine + charger, bike / e-bike, helmet, large bag, small bag, thermopore box.
//   Things issued in the portal show what is still with the person; things not issued in the portal still show,
//   so nothing recoverable is forgotten. Each item: Received / Not returned / Not issued (or Yes / No).
//   "Received" for POS, barcode printer and e-bike also puts the device back in stock; tools are marked recovered.
//   Replaces the old Resigned staff page (roster-ai.js). Remove this file's line in index.html to go back.
// =====================================================================================
(function () {
  'use strict';
  const h = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const fd = (d) => (d ? (typeof formatDate === 'function' ? formatDate(d) : String(d).slice(0, 10)) : '—');
  const today = () => new Date().toLocaleDateString('sv-SE');
  const ITEMS = [
    ['uniform', '👕', 'Uniform shirts', 'tool', /(uniform|shirt)/],
    ['sim', '📶', 'SIM card', 'recv', null],
    ['whatsapp', '🗑', 'WhatsApp deleted', 'yn', null],
    ['groups', '👥', 'Exited all groups', 'yn', null],
    ['pos', '💳', 'POS machine + charger', 'device', /(^|[^a-z])pos([^a-z]|$)/],
    ['barcode', '🏷', 'Barcode machine + charger', 'device', /(barcode|printer)/],
    ['bike', '🏍', 'Bike / E-bike', 'device', /bike/],
    ['helmet', '⛑', 'Helmet', 'tool', /helmet/],
    ['large_bag', '🎒', 'Large bag', 'tool', /large\s*bag/],
    ['small_bag', '👝', 'Small bag', 'tool', /small\s*bag/],
    ['thermopore', '🧊', 'Thermopore box', 'tool', /therm/]
  ];
  const Z = { rows: [], q: '', region: '', reason: '', state: 'pending', open: new Set(), ready: true };
  const can = () => isSuperAdmin() || (state.profile && ['admin', 'inventory_coordinator'].includes(state.profile.role)) || (typeof hasPermission === 'function' && hasPermission('resigned_manage'));
  const main = () => document.getElementById('main-content');

  function css() {
    if (document.getElementById('rsx-css')) return;
    const s = document.createElement('style'); s.id = 'rsx-css';
    s.textContent = `
      .rsx-p{border:1px solid var(--line,#e6e8f2);border-radius:12px;margin-bottom:8px;background:var(--card,#fff)}
      .rsx-hd{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:9px 12px;cursor:pointer}
      .rsx-hd:hover{background:rgba(30,42,110,.03)}.rsx-nm{flex:1;min-width:200px}.rsx-nm small{color:#6b7290;display:block;font-size:11.5px}
      .rsx-bar{width:120px;height:8px;border-radius:99px;background:#eceef6;overflow:hidden}.rsx-bar i{display:block;height:100%;background:#2e7d4f}
      .rsx-chip{font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;background:#fff0dc;color:#9a5b12;white-space:nowrap}
      .rsx-chip.g{background:#e3f3e8;color:#25603d}.rsx-chip.r{background:#fde4e1;color:#a5281b}.rsx-chip.x{background:#f1f2f5;color:#666}.rsx-chip.b{background:#e5ecff;color:#2a3f9a}
      .rsx-body{border-top:1px solid var(--line,#eef0f6);padding:8px 12px 10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px}
      .rsx-it{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:flex-start;border:1px solid var(--line,#eef0f6);border-radius:10px;padding:7px 9px}
      .rsx-it .ic{font-size:18px;line-height:1.2}.rsx-it .tx{flex:1 1 200px;min-width:0;font-size:12.5px}.rsx-it .tx b{font-size:13px}.rsx-it .tx small{display:block;color:#6b7290}
      .rsx-it .ac{display:flex;gap:4px;flex-wrap:wrap;width:100%;padding-left:26px}.rsx-it .ac .btn{padding:3px 8px!important;font-size:11.5px!important}
      .rsx-it.done{background:rgba(46,125,79,.05)}.rsx-it.bad{background:rgba(192,57,43,.05)}
      html.fh-dark .rsx-p{background:#171e46;border-color:#2a3260}html.fh-dark .rsx-it{border-color:#2a3260}`;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- load
  window.renderResignedStaff = async function () {
    css(); const m = main(); m.innerHTML = '<div class="mono">Loading resigned staff…</div>';
    try {
      const ent = await fvFetchAll(() => sb.from('roster_entries').select('*, profiles!rider_id(full_name, employee_id), regions(name)').eq('status', 'removed').order('id'));
      const latest = new Map(); ent.filter((e) => e.profiles).forEach((e) => { const o = latest.get(e.rider_id); if (!o || String(e.created_at) > String(o.created_at)) latest.set(e.rider_id, e); });
      const act = await fvFetchAll(() => sb.from('roster_entries').select('rider_id').neq('status', 'removed').order('id')); const actSet = new Set(act.map((x) => x.rider_id));
      const people = [...latest.values()].filter((e) => !actSet.has(e.rider_id)), ids = people.map((e) => e.rider_id), tools = [];
      for (let i = 0; i < ids.length; i += 80) {
        const r = await sb.from('tool_issuances').select('id, rider_id, issued_date, serial_number, recovered_on, recovered_note, tool_types(name)').in('rider_id', ids.slice(i, i + 80)).order('issued_date', { ascending: false });
        if (r.error) throw r.error; tools.push(...(r.data || []));
      }
      const extra = {}; Z.ready = true;
      for (let i = 0; i < ids.length; i += 100) {
        const r = await sb.rpc('fh_exit_data', { p_riders: ids.slice(i, i + 100) });
        if (r.error) { Z.ready = false; break; } Object.assign(extra, r.data || {});
      }
      const by = new Map(); tools.forEach((t) => { if (!by.has(t.rider_id)) by.set(t.rider_id, []); by.get(t.rider_id).push(t); });
      Z.rows = people.map((e) => build(e, by.get(e.rider_id) || [], extra[e.rider_id] || {})).sort((a, b) => String(b.e.updated_at || b.e.created_at).localeCompare(String(a.e.updated_at || a.e.created_at)));
      Z.reasons = [...new Set(people.map((e) => e.removal_reason).filter(Boolean))].sort();
    } catch (err) { m.innerHTML = '<div class="empty-state">Could not load: ' + h(err.message || err) + '</div>'; return; }
    draw();
  };

  // one person → the 11 items with their state
  function build(e, tools, x) {
    const used = new Set(), items = ITEMS.map(([k, ic, label, kind, rx]) => {
      const recs = rx ? tools.filter((t) => rx.test(String((t.tool_types && t.tool_types.name) || '').toLowerCase())) : [];
      recs.forEach((t) => used.add(t.id));
      const dev = k === 'pos' ? (x.pos || []) : k === 'barcode' ? (x.printers || []) : k === 'bike' ? (x.bikes || []) : [];
      const open = recs.filter((t) => !t.recovered_on), chk = (x.check || {})[k] || null;
      const portal = recs.length + dev.length > 0, outstanding = open.length + dev.length > 0;
      let st, cls, text;
      if (chk) {
        st = chk.status;
        [cls, text] = { received: ['g', '✓ Received'], not_issued: ['x', '— Not issued'], not_received: ['r', '✗ Not returned'], yes: ['g', '✓ Yes'], no: ['r', '✗ No'] }[st];
        if (outstanding && st === 'not_received') text += ' — still with him';
      } else if (outstanding) { st = 'pending'; cls = 'o'; text = 'To recover'; }
      else if (portal) { st = 'recovered'; cls = 'g'; text = '✓ Recovered'; }
      else { st = kind === 'yn' ? 'pending' : 'unknown'; cls = 'b'; text = kind === 'yn' ? 'Not checked yet' : 'Not issued in portal — check by hand'; }
      const done = ['received', 'not_issued', 'yes', 'recovered'].includes(st);
      const details = [
        ...dev.map((d) => k === 'pos' ? `POS S/N ${d.sn}${d.status === 'in_repair' ? ' (in repair)' : ''} · charger ${d.charger ? 'given' : 'not given'}` : k === 'barcode' ? `Printer S/N ${d.sn || '—'}${d.charger ? ' · charger given' : ''}` : `E-bike ${d.reg_no || ''} since ${fd(d.since)}`),
        ...recs.map((t) => `${(t.tool_types && t.tool_types.name) || 'Tool'} issued ${fd(t.issued_date)}${t.serial_number ? ' · ' + t.serial_number : ''}${t.recovered_on ? ' · recovered ' + fd(t.recovered_on) : ''}`)];
      return { k, ic, label, kind, st, cls, text, done, chk, details, outstanding };
    });
    const others = tools.filter((t) => !used.has(t.id));
    const done = items.filter((i) => i.done).length;
    return { e, items, others, done, pending: items.filter((i) => !i.done), finished: done === items.length && !others.some((t) => !t.recovered_on) };
  }

  // ---------------------------------------------------------------- draw
  function draw() {
    const m = main(), C = can(), q = Z.q.toLowerCase();
    const regs = [...new Map(Z.rows.map((r) => [r.e.region_id, (r.e.regions && r.e.regions.name) || '']).filter((x) => x[0])).entries()];
    const rows = Z.rows.filter((r) => (!Z.region || r.e.region_id === Z.region) && (!Z.reason || r.e.removal_reason === Z.reason)
      && (!q || (r.e.profiles.full_name + ' ' + r.e.profiles.employee_id).toLowerCase().includes(q))
      && (Z.state === 'all' || (Z.state === 'pending' ? !r.finished : r.finished)));
    const toRecover = rows.reduce((a, r) => a + r.items.filter((i) => i.outstanding && !i.done).length, 0);
    m.innerHTML = `<div class="card" style="padding:14px"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px"><h2 style="margin:0;flex:1;min-width:200px">🧳 Resigned staff — exit checklist</h2><button class="btn small outline" id="z-dl" type="button">⬇ Excel</button></div>
      <p class="hint">Everyone marked Resign, Termination etc. on the roster. Tap a person to open the checklist. Things not issued in the portal are still listed, so nothing recoverable is missed. <b>${toRecover}</b> issued item${toRecover === 1 ? '' : 's'} still to recover in this list.${Z.ready ? '' : ' <b style="color:#c0392b">Run migration_96.sql to save the checklist.</b>'}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px"><input id="z-q" class="input" placeholder="Search name or Employee ID" value="${h(Z.q)}" style="max-width:230px">
        <select id="z-rg" class="input" style="max-width:170px"><option value="">All regions</option>${regs.map(([id, n]) => `<option value="${id}" ${Z.region === id ? 'selected' : ''}>${h(n)}</option>`).join('')}</select>
        <select id="z-rs" class="input" style="max-width:170px"><option value="">All reasons</option>${(Z.reasons || []).map((r) => `<option ${Z.reason === r ? 'selected' : ''}>${h(r)}</option>`).join('')}</select>
        ${[['pending', 'Not finished'], ['done', 'Finished'], ['all', 'All']].map(([k, l]) => `<button type="button" class="fa-chip ${Z.state === k ? 'on' : ''}" data-st="${k}">${l}</button>`).join('')}
        <span style="flex:1"></span><button class="btn small outline" type="button" id="z-ex">${Z.open.size ? 'Close all' : 'Open all shown'}</button></div>
      ${rows.length ? rows.slice(0, 300).map((r) => person(r, C)).join('') : '<div class="empty-state">Nobody here.</div>'}
      ${rows.length > 300 ? `<p class="hint">Showing 300 of ${rows.length}. Use search or filters.</p>` : ''}</div>`;
    const g = (id) => document.getElementById(id);
    g('z-q').oninput = (e) => { Z.q = e.target.value; clearTimeout(Z.t); Z.t = setTimeout(() => { draw(); const i = g('z-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
    g('z-rg').onchange = (e) => { Z.region = e.target.value; draw(); }; g('z-rs').onchange = (e) => { Z.reason = e.target.value; draw(); };
    m.querySelectorAll('[data-st]').forEach((b) => { b.onclick = () => { Z.state = b.dataset.st; draw(); }; });
    g('z-ex').onclick = () => { if (Z.open.size) Z.open.clear(); else rows.slice(0, 300).forEach((r) => Z.open.add(r.e.rider_id)); draw(); };
    m.querySelectorAll('[data-tog]').forEach((b) => { b.onclick = () => { const id = b.dataset.tog; Z.open.has(id) ? Z.open.delete(id) : Z.open.add(id); draw(); }; });
    m.querySelectorAll('[data-set]').forEach((b) => { b.onclick = (ev) => { ev.stopPropagation(); const [rid, item, st] = b.dataset.set.split('|'); setItem(rid, item, st); }; });
    m.querySelectorAll('[data-rec]').forEach((b) => { b.onclick = () => recTool(b.dataset.rec); });
    g('z-dl').onclick = () => excel(rows);
  }
  function person(r, C) {
    const id = r.e.rider_id, open = Z.open.has(id), pct = Math.round(r.done / r.items.length * 100);
    const otherOpen = r.others.filter((t) => !t.recovered_on);
    return `<div class="rsx-p"><div class="rsx-hd" data-tog="${h(id)}"><span style="font-size:14px">${open ? '▾' : '▸'}</span>
      <div class="rsx-nm"><b>${h(r.e.profiles.full_name)}</b> <span class="mono">${h(r.e.profiles.employee_id || '')}</span><small>${h((r.e.regions && r.e.regions.name) || '')}${r.e.removal_reason ? ' · ' + h(r.e.removal_reason) : ''}${r.e.updated_at ? ' · ' + h(fd(r.e.updated_at)) : ''}</small></div>
      ${r.finished ? '<span class="rsx-chip g">✓ Finished</span>' : `${r.pending.slice(0, 3).map((i) => `<span class="rsx-chip ${i.outstanding ? 'o' : 'b'}">${i.ic} ${h(i.label)}</span>`).join('')}${r.pending.length > 3 ? `<span class="rsx-chip x">+${r.pending.length - 3}</span>` : ''}`}
      ${otherOpen.length ? `<span class="rsx-chip r">${otherOpen.length} other tool${otherOpen.length === 1 ? '' : 's'}</span>` : ''}
      <span title="${r.done} of ${r.items.length} done" style="display:flex;gap:6px;align-items:center;font-size:12px"><span class="rsx-bar"><i style="width:${pct}%"></i></span>${r.done}/${r.items.length}</span></div>
      ${open ? `<div class="rsx-body">${r.items.map((i) => item(id, i, C)).join('')}
        ${r.others.length ? `<div class="rsx-it" style="grid-column:1/-1"><span class="ic">🧰</span><div class="tx"><b>Other tools issued</b>${r.others.map((t) => `<small>${h((t.tool_types && t.tool_types.name) || 'Tool')} · issued ${h(fd(t.issued_date))}${t.serial_number ? ' · ' + h(t.serial_number) : ''} — ${t.recovered_on ? '✓ recovered ' + h(fd(t.recovered_on)) : `<b style="color:#a5281b">not recovered</b> ${C ? `<button class="btn small" type="button" data-rec="${h(t.id)}" style="padding:1px 7px!important;font-size:11px!important">Recovered</button>` : ''}`}</small>`).join('')}</div></div>` : ''}</div>` : ''}</div>`;
  }
  function item(rid, i, C) {
    const b = (st, label, cls) => `<button class="btn small ${cls || 'outline'}" type="button" data-set="${h(rid)}|${i.k}|${st}">${label}</button>`;
    let acts = '';
    if (C && Z.ready) {
      if (i.kind === 'yn') acts = b('yes', 'Yes', i.st === 'yes' ? '' : 'outline') + b('no', 'No');
      else acts = b('received', '✓ Received', i.st === 'received' ? '' : 'outline') + b('not_received', '✗ Not returned') + (i.outstanding ? '' : b('not_issued', 'Not issued'));
      if (i.chk) acts += b('clear', '↺', 'outline');
    }
    return `<div class="rsx-it ${i.done ? 'done' : i.cls === 'r' ? 'bad' : ''}"><span class="ic">${i.ic}</span><div class="tx"><b>${h(i.label)}</b> <span class="rsx-chip ${i.cls}">${h(i.text)}</span>
      ${i.details.map((d) => `<small>${h(d)}</small>`).join('')}${i.chk ? `<small>${h(i.chk.by || '')} · ${h(fd(i.chk.at))}${i.chk.note ? ' · ' + h(i.chk.note) : ''}</small>` : ''}</div><div class="ac">${acts}</div></div>`;
  }

  // ---------------------------------------------------------------- actions
  async function setItem(rid, item, st) {
    const it = ITEMS.find((x) => x[0] === item);
    let charger = null, note = null;
    if (st === 'clear' && !confirm('Remove this mark? (A device or tool already put back in stock is not moved back.)')) return;
    if (st === 'received' && (item === 'pos' || item === 'barcode')) {
      const c = prompt(`${it[2]}: was the CHARGER returned too? Type yes or no.`, 'yes'); if (c === null) return;
      charger = !/^n/i.test(c.trim());
    }
    if (st === 'received' && ['pos', 'barcode', 'bike'].includes(item) && !confirm(`Mark "${it[2]}" as received? It goes back into stock (in hand).`)) return;
    if (st === 'not_received' || st === 'no') { note = prompt('Note (optional) — e.g. will return on Friday', ''); if (note === null) return; }
    const { data, error } = await sb.rpc('fh_exit_set', { p_rider: rid, p_item: item, p_status: st, p_note: note || null, p_charger: charger });
    if (error) { say(String(error.message || error).replace(/^.*?:\s*(?=[A-Z])/, '')); return; }
    say(data && data.done ? data.done : 'Saved');
    await refreshOne(rid);
  }
  async function recTool(id) {
    const n = prompt('Tool recovered. Note (optional):', ''); if (n === null) return;
    const r = await sb.rpc('fh_tool_mark_recovered', { p_ids: [id], p_date: today(), p_note: n || null, p_undo: false });
    if (r.error) { say('Could not save: ' + r.error.message); return; }
    say('Marked as recovered'); renderResignedStaff();
  }
  async function refreshOne(rid) {
    const row = Z.rows.find((r) => r.e.rider_id === rid); if (!row) return renderResignedStaff();
    const [t, x] = await Promise.all([sb.from('tool_issuances').select('id, rider_id, issued_date, serial_number, recovered_on, recovered_note, tool_types(name)').eq('rider_id', rid).order('issued_date', { ascending: false }), sb.rpc('fh_exit_data', { p_riders: [rid] })]);
    const nr = build(row.e, t.data || [], (x.data || {})[rid] || {});
    Z.rows[Z.rows.indexOf(row)] = nr; draw();
  }
  async function excel(rows) {
    await ensureXLSX();
    const out = rows.map((r) => { const o = { 'Employee ID': r.e.profiles.employee_id, Name: r.e.profiles.full_name, Region: (r.e.regions && r.e.regions.name) || '', Reason: r.e.removal_reason || '', Done: `${r.done}/${r.items.length}` };
      r.items.forEach((i) => { o[i.label] = i.text + (i.details.length && i.outstanding ? ' (' + i.details.join('; ') + ')' : ''); });
      o['Other tools not recovered'] = r.others.filter((t) => !t.recovered_on).map((t) => (t.tool_types && t.tool_types.name) || 'Tool').join(', ');
      return o; });
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(out.length ? out : [{ Note: 'Nothing' }]), 'Exit checklist');
    await fhSaveXlsx(wb, 'resigned-staff-exit-checklist-' + today() + '.xlsx');
  }
})();
