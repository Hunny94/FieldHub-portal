// =====================================================================================
// logs.js — v202: Logs (needs migration_97)
//   • 🕘 Logs button at the top of each screen (Roster, Profiles, Requests, Tools, Fuel, POS / Printers / E-bikes,
//     Queries, Resigned staff, Settings …): only the changes of that screen, in a pop-up.
//   • Settings → "🕘 Logs — all changes & errors": every category together, with filters and Excel.
//   • Each line in simple words; "Technical" shows the exact record.
//   • Super Admin, or anyone given "Logs — <category>" / "Logs — all" in Access Control.
//   • Super Admin: a small "⚠ errors" chip in the top bar when errors happened in the last 24 hours.
// =====================================================================================
(function () {
  'use strict';
  const h = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const dt = (iso) => (iso ? (typeof formatDateTime === 'function' ? formatDateTime(iso) : new Date(iso).toLocaleString('en-GB')) : '');
  const CAT = { roster: 'Roster', profiles: 'Profiles & access', requests: 'Requests', tasks: 'Tasks', circulars: 'Circulars', tools: 'Tools', resigned: 'Resigned staff', fuel: 'Fuel', devices: 'POS / Printers / E-bikes', queries: 'Queries', settings: 'Settings', errors: 'Errors & failed sign-ins' };
  const VIEW = (v) => /^(roster|roster_ai|roster_log|rc_requests|hierarchy)$/.test(v) ? ['roster'] : v === 'team' ? ['profiles'] : v === 'requests' ? ['requests'] : v === 'tasks' ? ['tasks'] : v === 'circulars' ? ['circulars']
    : /^(tools|expiries)$/.test(v) ? ['tools'] : v === 'resigned' ? ['resigned', 'tools'] : /^f[rt]_/.test(v) ? ['fuel'] : /^(pos_|prn_|eb_)/.test(v) ? ['devices'] : v === 'queries' ? ['queries']
    : /^(settings|regions)$/.test(v) ? ['settings'] : v === 'activitylog' ? Object.keys(CAT) : [];
  let MY = null, MYU = null;      // categories I may read (per signed-in person)
  async function myCats() {
    const uid = state.user && state.user.id;
    if (MY && MYU === uid) return MY;
    MYU = uid;
    const { data, error } = await sb.rpc('fh_log_cats');
    MY = error ? [] : (data || []); MY.ready = !error; return MY;
  }
  window.fhLogAny = () => !!(MY && MY.length);

  // permissions in Access Control
  try {
    const G = typeof GRANTABLE_PERMISSIONS !== 'undefined' ? GRANTABLE_PERMISSIONS : null;
    if (Array.isArray(G) && !G.some(x => x[0] === 'logs:all')) {
      G.push(['logs:all', 'Logs — all categories']);
      Object.entries(CAT).forEach(([k, l]) => G.push(['logs:' + k, 'Logs — ' + l]));
    }
  } catch (_e) {}

  // ---------------------------------------------------------------- one record → simple words
  const WHO_ID = ['actor_id', 'actor', 'by_user', 'changed_by', 'created_by', 'done_by', 'author_id', 'entered_by', 'recorded_by', 'user_id', 'requested_by', 'decided_by'];
  const NAMES = {};
  async function names(rows) {
    const ids = [...new Set(rows.flatMap(r => WHO_ID.map(k => r[k]).filter(v => typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v))))].filter(id => !(id in NAMES));
    for (let i = 0; i < ids.length; i += 150) {
      try { const { data } = await sb.from('profiles').select('id, full_name, employee_id').in('id', ids.slice(i, i + 150)); (data || []).forEach(p => { NAMES[p.id] = p.full_name + (p.employee_id ? ' (' + p.employee_id + ')' : ''); }); } catch (_e) {}
      ids.slice(i, i + 150).forEach(id => { if (!(id in NAMES)) NAMES[id] = ''; });
    }
  }
  const who = (r) => r.changed_by_name || r.by_name || (WHO_ID.map(k => NAMES[r[k]]).find(Boolean)) || (r.src === 'error' ? 'Someone (or not signed in)' : 'System');
  const short = (v) => { if (v == null) return '—'; if (typeof v === 'object') return Object.entries(v).filter(([, x]) => x != null && x !== '').slice(0, 6).map(([k, x]) => `${k.replace(/_/g, ' ')}: ${typeof x === 'object' ? JSON.stringify(x) : x}`).join(', '); return String(v); };
  const catOf = (r) => { const s = r.src || ''; if (s.startsWith('activity:')) return s.split(':')[1]; return { roster: 'roster', roster_req: 'roster', request_update: 'requests', task_update: 'tasks', fuel: 'fuel', pos: 'devices', printer: 'devices', ebike: 'devices', exit: 'resigned', query: 'queries', bike_backup: 'tools', error: 'errors' }[s] || 'settings'; };
  function simple(r) {
    switch (r.src) {
      case 'roster': {
        const ch = r.changes || {}, ks = Object.keys(ch);
        const what = r.action === 'added' ? 'added to the roster' : r.action === 'deleted' ? 'deleted from the roster' : r.action === 'removed' ? 'marked ' + ((ch.removal_reason && ch.removal_reason.new) || 'removed') : ks.map(k => `${k.replace(/_id$/, '').replace(/_/g, ' ')}: ${(ch[k] && ch[k].old) || '—'} → ${(ch[k] && ch[k].new) || '—'}`).join('; ');
        return `${r.rider_name || 'Rider'}${r.employee_id ? ' (' + r.employee_id + ')' : ''} — ${what || String(r.action || '').replace(/_/g, ' ')}`;
      }
      case 'roster_req': return `Roster change request${r.kind ? ' (' + String(r.kind).replace(/_/g, ' ') + ')' : ''}${r.status ? ' — ' + r.status : ''}${r.person ? ': ' + short(r.person) : ''}`;
      case 'request_update': return `Request update: ${r.message || short(r)}`;
      case 'task_update': return `Task update: ${r.message || r.note || short(r)}`;
      case 'fuel': return `${String(r.entity || '').replace(/_/g, ' ')} ${r.action || ''}${r.new_val ? ' — ' + short(r.new_val) : ''}${r.reason ? ' · reason: ' + r.reason : ''}`;
      case 'pos': return `POS machine: ${String(r.action || '').replace(/_/g, ' ')}${r.detail ? ' — ' + r.detail : ''}`;
      case 'printer': return `Barcode printer: ${String(r.action || '').replace(/_/g, ' ')}${r.detail ? ' — ' + r.detail : ''}`;
      case 'ebike': return `E-bike: ${String(r.action || '').replace(/_/g, ' ')}${r.detail ? ' — ' + short(r.detail) : ''}`;
      case 'exit': return `Exit checklist: ${String(r.item || '').replace(/_/g, ' ')} → ${String(r.status || '').replace(/_/g, ' ')}${r.detail ? ' (' + r.detail + ')' : ''}${r.note ? ' · ' + r.note : ''}`;
      case 'query': return `Query: ${r.body || ''}`;
      case 'bike_backup': return `Bike number tidied: ${r.old_value || '—'} → ${r.new_value || '—'}`;
      case 'error': return `${/sign-?in|login/i.test(r.message || '') ? '🔑 ' : '⚠ '}${r.message || 'Error'}${r.page ? ' · page: ' + r.page : ''}`;
      default: return `${r.action || ''} ${r.entity_type ? '· ' + r.entity_type : ''}${r.entity_label ? ': ' + r.entity_label : ''}`.trim();
    }
  }

  async function load(cats, from, to, limit) {
    const { data, error } = await sb.rpc('fh_logs', { p_cats: cats, p_from: from || null, p_to: to || null, p_limit: limit || 300 });
    if (error) throw error;
    const rows = (data || []).sort((a, b) => String(b.at_).localeCompare(String(a.at_)));
    await names(rows);
    return rows;
  }
  function table(rows, withCat) {
    if (!rows.length) return '<div class="empty-state">No changes recorded for this period.</div>';
    return `<div style="overflow:auto;max-height:62vh"><table class="fhl-t"><thead><tr><th>When</th><th>Who</th>${withCat ? '<th>Area</th>' : ''}<th>What happened</th><th></th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr><td class="mono" style="white-space:nowrap">${h(dt(r.at_))}</td><td>${h(who(r))}</td>${withCat ? `<td><span class="fhl-c">${h(CAT[catOf(r)] || '')}</span></td>` : ''}<td>${h(simple(r))}
        <div class="fhl-tech" id="fhl-t${i}" hidden><pre>${h(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'at_')), null, 2))}</pre></div></td>
        <td><button class="btn small outline" type="button" data-tech="${i}" title="Show the exact record (technical words)">Technical</button></td></tr>`).join('')}</tbody></table></div>`;
  }
  const wire = (box) => box.querySelectorAll('[data-tech]').forEach(b => b.onclick = () => { const t = box.querySelector('#fhl-t' + b.dataset.tech); t.hidden = !t.hidden; b.textContent = t.hidden ? 'Technical' : 'Hide'; });
  async function excel(rows, name) {
    await ensureXLSX();
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map(r => ({ When: dt(r.at_), Who: who(r), Area: CAT[catOf(r)] || '', 'What happened': simple(r), Technical: JSON.stringify(r) }))), 'Logs');
    const f = `fieldhub-logs-${name}-${new Date().toISOString().slice(0, 10)}.xlsx`;
    if (typeof fhSaveXlsx === 'function') fhSaveXlsx(wb, f); else XLSX.writeFile(wb, f);
  }
  function css() {
    if (document.getElementById('fhl-css')) return;
    const s = document.createElement('style'); s.id = 'fhl-css';
    s.textContent = `.fhl-t td{font-size:12.5px;vertical-align:top}.fhl-tech pre{white-space:pre-wrap;word-break:break-word;background:#f6f7fc;border:1px solid #e3e6f2;border-radius:8px;padding:8px;font-size:11.5px;margin:6px 0 0;max-height:240px;overflow:auto}
      .fhl-c{font-size:11px;font-weight:700;border-radius:999px;padding:1px 8px;background:#eef0f9;color:#1E2A6E;white-space:nowrap}
      #fh-logbtn{margin-left:8px}.topbar{gap:6px}
      .fhl-chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.fhl-chips button{border:1px solid #dfe3ee;background:#fff;border-radius:999px;padding:5px 11px;font-size:12px;font-weight:600;color:#46506e;cursor:pointer}.fhl-chips button.on{background:#1E2A6E;color:#fff;border-color:#1E2A6E}
      #fh-errchip{background:#c0392b!important;color:#fff!important;border-radius:999px;font-weight:700}
      html.fh-dark .fhl-tech pre{background:#10152e;border-color:#2f3870;color:#e6e9ff}html.fh-dark .fhl-chips button{background:#171e46;color:#dfe5ff;border-color:#262f62}html.fh-dark .fhl-chips button.on{background:#8da0ff;color:#0d1230}`;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- pop-up for one screen
  async function popup(cats, title) {
    css();
    while (document.getElementById('active-modal')) closeModal();
    openModal(`<h2>🕘 Logs — ${h(title)}</h2><div class="fhl-chips" id="fhl-p">${[['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']].map(([d, l]) => `<button type="button" data-d="${d}" class="${d === '30' ? 'on' : ''}">${l}</button>`).join('')}<span style="flex:1"></span><input id="fhl-q" placeholder="Search…" style="max-width:200px"><button class="btn small outline" type="button" id="fhl-x" title="Download these logs as Excel">⬇ Excel</button></div><div id="fhl-b"><p class="hint">Loading…</p></div>`);
    const m = document.querySelector('#active-modal .modal'); if (m) m.style.maxWidth = 'min(1100px,96vw)';
    let rows = [];
    const draw = () => { const q = document.getElementById('fhl-q').value.toLowerCase(); const list = rows.filter(r => !q || (simple(r) + ' ' + who(r)).toLowerCase().includes(q)); const b = document.getElementById('fhl-b'); b.innerHTML = table(list, cats.length > 1); wire(b); };
    const go = async (d) => { try { rows = await load(cats, new Date(Date.now() - d * 864e5).toISOString(), null, 500); } catch (e) { document.getElementById('fhl-b').innerHTML = `<div class="empty-state">${/fh_logs|schema cache|does not exist/i.test(e.message || '') ? 'Logs are not switched on yet. Please run <b>migration_97.sql</b> in Supabase.' : h(e.message)}</div>`; return; } draw(); };
    document.querySelectorAll('#fhl-p [data-d]').forEach(b => b.onclick = () => { document.querySelectorAll('#fhl-p [data-d]').forEach(x => x.classList.toggle('on', x === b)); go(+b.dataset.d); });
    let t; document.getElementById('fhl-q').oninput = () => { clearTimeout(t); t = setTimeout(draw, 250); };
    document.getElementById('fhl-x').onclick = () => excel(rows, cats.join('-'));
    go(30);
  }
  window.fhLogsPopup = popup;

  // ---------------------------------------------------------------- Settings → Logs (everything)
  const C = { cats: null, days: 7, q: '', rows: [] };
  window.fhLogsCentre = async function (body) {
    css();
    const mine = await myCats();
    if (!mine.ready) { body.innerHTML = '<div class="empty-state">Logs are not switched on yet. Please run <b>migration_97.sql</b> in Supabase → SQL Editor.</div>'; return; }
    if (!C.cats) C.cats = mine.slice();
    body.innerHTML = `<p class="hint" style="margin-top:0">Every change record the portal keeps, newest first. Tap an area to show or hide it. "Technical" shows the exact record. Each screen also has its own 🕘 Logs button at the top.</p>
      <div class="fhl-chips" id="fhl-cats">${mine.map(k => `<button type="button" data-c="${k}" class="${C.cats.includes(k) ? 'on' : ''}">${h(CAT[k] || k)}</button>`).join('')}<button type="button" data-c="*" title="Show every area">All</button></div>
      <div class="fhl-chips" id="fhl-days">${[[1, 'Today'], [7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '1 year']].map(([d, l]) => `<button type="button" data-d="${d}" class="${C.days === d ? 'on' : ''}">${l}</button>`).join('')}<span style="flex:1"></span><input id="fhl-q2" placeholder="Search who or what…" value="${h(C.q)}" style="max-width:220px"><button class="btn small outline" type="button" id="fhl-x2" title="Download these logs as Excel">⬇ Excel</button></div>
      <div id="fhl-b2"><p class="hint">Loading…</p></div>`;
    const draw = () => { const q = C.q.toLowerCase(); const list = C.rows.filter(r => !q || (simple(r) + ' ' + who(r)).toLowerCase().includes(q)); const b = body.querySelector('#fhl-b2'); b.innerHTML = `<p class="hint" style="margin:0 0 6px">${list.length} record${list.length === 1 ? '' : 's'}</p>` + table(list, true); wire(b); };
    const go = async () => { body.querySelector('#fhl-b2').innerHTML = '<p class="hint">Loading…</p>'; try { C.rows = await load(C.cats, new Date(Date.now() - C.days * 864e5).toISOString(), null, 400); } catch (e) { body.querySelector('#fhl-b2').innerHTML = '<div class="empty-state">' + h(e.message) + '</div>'; return; } draw(); };
    body.querySelectorAll('#fhl-cats [data-c]').forEach(b => b.onclick = () => { const k = b.dataset.c; if (k === '*') C.cats = mine.slice(); else C.cats = C.cats.includes(k) ? C.cats.filter(x => x !== k) : C.cats.concat(k); fhLogsCentre(body); });
    body.querySelectorAll('#fhl-days [data-d]').forEach(b => b.onclick = () => { C.days = +b.dataset.d; fhLogsCentre(body); });
    let t; body.querySelector('#fhl-q2').oninput = (e) => { C.q = e.target.value; clearTimeout(t); t = setTimeout(draw, 250); };
    body.querySelector('#fhl-x2').onclick = () => excel(C.rows, 'all');
    go();
  };
  window.fhLogsErrors = () => { C.cats = ['errors']; C.days = 1; settingsTab = 'logs'; navigateTo('settings'); };

  // ---------------------------------------------------------------- the 🕘 Logs button on each screen + the errors chip
  let errAt = 0;
  async function tick() {
    if (typeof state === 'undefined' || !state.profile || !state.view) return;
    const tb = document.querySelector('.main-area .topbar'); if (!tb) return;
    const cats = VIEW(state.view), mine = await myCats();
    const can = cats.filter(c => mine.includes(c));
    let b = document.getElementById('fh-logbtn');
    if (!can.length || state.view === 'settings' && settingsTab === 'logs') { if (b) b.remove(); }
    else {
      const key = state.view + ':' + can.join(',');
      if (!b) { b = document.createElement('button'); b.id = 'fh-logbtn'; b.type = 'button'; b.className = 'btn outline small'; tb.appendChild(b); }
      if (b.dataset.k !== key) { b.dataset.k = key; b.textContent = '🕘 Logs'; b.title = 'See who changed what and when on this screen (' + can.map(c => CAT[c]).join(', ') + ')'; b.dataset.fht = '1'; b.onclick = () => popup(can, (typeof NAV_LABEL === 'object' && NAV_LABEL[state.view]) || can.map(c => CAT[c]).join(', ')); }
    }
    // errors of the last 24 hours (Super Admin), checked every 5 minutes
    if (isSuperAdmin() && Date.now() - errAt > 300000) {
      errAt = Date.now();
      try {
        const { count } = await sb.from('error_logs').select('id', { count: 'exact', head: true }).gte('created_at', new Date(Date.now() - 864e5).toISOString());
        const host = document.querySelector('.top-ribbon-actions'); let c = document.getElementById('fh-errchip');
        if (!count) { if (c) c.remove(); }
        else if (host) {
          if (!c) { c = document.createElement('button'); c.id = 'fh-errchip'; c.className = 'ribbon-link'; c.type = 'button'; host.prepend(c); c.onclick = () => window.fhLogsErrors(); }
          c.textContent = `⚠ ${count} error${count === 1 ? '' : 's'}`; c.title = `${count} error${count === 1 ? '' : 's'} or failed sign-in${count === 1 ? '' : 's'} in the last 24 hours — click to see them`; c.dataset.fht = '1';
        }
      } catch (_e) {}
    }
  }
  let q = 0;
  new MutationObserver(() => { if (!q) q = setTimeout(() => { q = 0; tick().catch(() => {}); }, 200); }).observe(document.documentElement, { childList: true, subtree: true });
})();
