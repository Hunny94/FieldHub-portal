// =====================================================================================
// queries.js — v200: Rider Queries (needs migration_95)
//   Riders (or anyone) raise a query in a category → the Super Admin / "Queries — handle" people reply,
//   ask for more details, assign it to a team member, and mark it Resolved (= closed).
//   Team members answer and press "Resolved — send back". TAT per category, report, Excel.
// =====================================================================================
(function () {
  'use strict';
  const Q = { sel: new Set(), tab: '', cats: [], list: [], staff: null, open: null, timer: null, days: 120, q: '', cat: '' };
  const h = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const em = (e) => String((e && e.message) || e || 'Something went wrong');
  const closeAll = () => { while (document.getElementById('active-modal')) closeModal(); };
  const notReady = (e) => /hq_|schema cache|does not exist/i.test(em(e));
  const NEED = 'Queries are not switched on yet. Please run <b>migration_95.sql</b> in Supabase → SQL Editor, then reload.';
  const isHandler = () => typeof hasPermission === 'function' && (isSuperAdmin() || hasPermission('queries_manage'));
  const canDelete = () => typeof hasPermission === 'function' && (isSuperAdmin() || hasPermission('queries_delete'));
  const canSettings = () => typeof hasPermission === 'function' && (isSuperAdmin() || hasPermission('queries_settings'));
  const isStaffRole = () => state.profile && state.profile.role !== 'rider';
  const dt = (iso) => (iso ? (typeof formatDateTime === 'function' ? formatDateTime(iso) : new Date(iso).toLocaleString('en-GB')) : '');
  const ago = (iso) => (iso && typeof fhAgo === 'function' ? fhAgo(iso) : '');
  const hrs = (a, b, minus) => (a && b ? Math.max(0, (new Date(b) - new Date(a)) / 36e5 - (minus || 0) / 3600) : null);
  const fmtH = (x) => (x == null ? '–' : x < 1 ? Math.round(x * 60) + ' min' : x < 48 ? (Math.round(x * 10) / 10) + ' h' : (Math.round(x / 24 * 10) / 10) + ' days');

  // ---- labels (simple words)
  const ST = { new: ['o', 'New'], open: ['', 'In progress'], waiting_rider: ['x', 'Waiting for rider'], assigned: ['b', 'With team'], team_done: ['o', 'Team resolved — check'], resolved: ['g', 'Resolved'] };
  const STR = { new: ['o', 'Sent'], open: ['', 'In progress'], waiting_rider: ['r', 'Your reply needed'], assigned: ['', 'In progress'], team_done: ['', 'In progress'], resolved: ['g', 'Resolved'] };

  // ---- nav / labels / permissions (app.js reads these)
  try {
    NAV_LABEL.queries = 'Queries';
    const g = NAV_GROUPS.find(x => x.id === 'g_operations'); if (g && !g.items.includes('queries')) g.items.unshift('queries');
    if (typeof NAV_ICON_DEFAULT === 'object') NAV_ICON_DEFAULT.queries = 'svg:mail';
    if (Array.isArray(window.GRANTABLE_PERMISSIONS || (typeof GRANTABLE_PERMISSIONS !== 'undefined' ? GRANTABLE_PERMISSIONS : null))) {
      const G = typeof GRANTABLE_PERMISSIONS !== 'undefined' ? GRANTABLE_PERMISSIONS : window.GRANTABLE_PERMISSIONS;
      if (!G.some(x => x[0] === 'queries_manage')) G.push(['queries_manage', 'Queries — handle all queries (reply, assign, resolve, report)'], ['queries_settings', 'Queries — categories & TAT']);
      if (!G.some(x => x[0] === 'queries_delete')) G.push(['queries_delete', 'Queries — delete permanently (irrelevant / duplicate)']);
    }
  } catch (_e) {}
  window.FH_NAV_HOOKS = window.FH_NAV_HOOKS || [];
  window.FH_NAV_HOOKS.push(() => (state && state.profile ? ['queries'] : []));
  window.FH_VIEWS = window.FH_VIEWS || {};
  window.FH_VIEWS.queries = (main) => page(main);

  function css() {
    if (document.getElementById('hq-css')) return;
    const s = document.createElement('style'); s.id = 'hq-css';
    s.textContent = `
      .hq-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
      .hq-tab{border:1px solid #dfe3f1;background:var(--card,#fff);border-radius:999px;padding:6px 12px;font-size:12.5px;cursor:pointer;color:#1E2A6E;font-weight:600}
      .hq-tab.on{background:#1E2A6E;color:#fff;border-color:#1E2A6E}.hq-tab b{background:#c0392b;color:#fff;border-radius:999px;padding:0 6px;margin-left:4px;font-size:11px}
      .hq-tab.on b{background:#fff;color:#1E2A6E}.hq-tab i{font-style:normal;background:#eceef6;color:#1E2A6E;border-radius:999px;padding:0 6px;margin-left:5px;font-size:11px;font-weight:700}.hq-tab.on i{background:rgba(255,255,255,.22);color:#fff}html.fh-dark .hq-tab i{background:#2a3260;color:#cdd3ff}
      .hq-ck{width:34px;text-align:center}.hq-ck input{width:16px;height:16px;cursor:pointer;accent-color:#1E2A6E}.hq-del{background:none;border:0;cursor:pointer;font-size:15px;opacity:.55;padding:2px 6px;border-radius:8px}.hq-del:hover{opacity:1;background:#fde8e6}
      .hq-bulk{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#fff4f2;border:1px solid #f3c7c0;border-radius:12px;padding:7px 10px;margin:0 0 8px;font-size:13px}.hq-bulk[hidden]{display:none!important}html.fh-dark .hq-bulk{background:#3a1d1d;border-color:#7a3b35;color:#ffd9d4}
      .hq-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
      .hq-bar select,.hq-bar input{padding:6px 10px;border:1px solid #d6daec;border-radius:9px;font-size:13px}
      .hq-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-bottom:10px}
      .hq-kpi{background:var(--card,#fff);border:1px solid #e6e8f2;border-radius:12px;padding:8px 12px}.hq-kpi b{display:block;font-size:19px;color:#1E2A6E}.hq-kpi span{font-size:11.5px;color:#6b7290}
      .hq-t td{vertical-align:middle;font-size:13px}.hq-t tr{cursor:pointer}.hq-t tr:hover td{background:rgba(30,42,110,.04)}
      .hq-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#c0392b;margin-right:5px}
      .hq-pill{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:700;background:#eef0f7;color:#4a5170;white-space:nowrap}
      .hq-pill.g{background:#e3f3e8;color:#25603d}.hq-pill.o{background:#fff0dc;color:#9a5b12}.hq-pill.r{background:#fde4e1;color:#a5281b}.hq-pill.b{background:#e5ecff;color:#2a3f9a}.hq-pill.x{background:#f1f2f5;color:#666}
      .hq-due{font-size:11.5px;font-weight:700}.hq-due.ok{color:#2e7d4f}.hq-due.warn{color:#b26a00}.hq-due.late{color:#c0392b}
      .hq-cards{display:grid;gap:8px}.hq-card{background:var(--card,#fff);border:1px solid #e6e8f2;border-radius:12px;padding:10px 12px;cursor:pointer}
      .hq-card:hover{border-color:#1E2A6E}
      .hq-thread{max-height:46vh;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:8px;background:#f6f7fc;border-radius:12px;margin:10px 0}
      .hq-m{max-width:82%;border-radius:12px;padding:8px 11px;font-size:13.5px;line-height:1.45;white-space:pre-wrap;word-break:break-word;background:#fff;border:1px solid #e3e6f2;align-self:flex-start}
      .hq-m.staff{align-self:flex-end;background:#e9edff;border-color:#cfd7ff}.hq-m.int{align-self:flex-end;background:#fff7e0;border-color:#f0d9a0}
      .hq-m .who{font-size:11px;color:#6b7290;margin-bottom:3px;font-weight:600}.hq-ev{align-self:center;font-size:11.5px;color:#6b7290;background:#eceef6;border-radius:999px;padding:2px 10px}
      .hq-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
      .hq-stars button{font-size:22px;background:none;border:0;cursor:pointer;color:#d0a200;padding:0 2px}
      html.fh-dark .hq-tab,html.fh-dark .hq-kpi,html.fh-dark .hq-card{background:#161c3a;border-color:#2a3260;color:#cdd3ff}html.fh-dark .hq-tab.on{background:#8da0ff;color:#0d1230}
      html.fh-dark .hq-kpi b{color:#cdd3ff}html.fh-dark .hq-thread{background:#10152e}html.fh-dark .hq-m{background:#1b2350;border-color:#2f3870;color:#e6e9ff}
      html.fh-dark .hq-m.staff{background:#24306e}html.fh-dark .hq-m.int{background:#3a3115;border-color:#7a6430}html.fh-dark .hq-ev{background:#1b2350;color:#b8bfe6}
      html.fh-dark .hq-bar select,html.fh-dark .hq-bar input{background:#10152e;color:#e6e9ff;border-color:#2f3870}`;
    document.head.appendChild(s);
  }

  // ---- TAT of one query
  function tat(r) {
    const waitNow = (r.wait_secs || 0) + (r.wait_started_at ? (Date.now() - new Date(r.wait_started_at)) / 1000 : 0);
    const end = r.resolved_at || new Date().toISOString();
    const used = hrs(r.created_at, end, waitNow);
    const left = r.tat_hours != null ? r.tat_hours - used : null;
    const reply = r.first_reply_at ? hrs(r.created_at, r.first_reply_at) : null;
    return { used, left, reply, met: r.resolved_at ? used <= r.tat_hours : null, replyMet: r.first_reply_at ? reply <= r.first_reply_hours : (hrs(r.created_at, new Date().toISOString()) <= r.first_reply_hours ? null : false), paused: !!r.wait_started_at };
  }
  function dueHtml(r) {
    const t = tat(r);
    if (r.status === 'resolved') return `<span class="hq-due ${t.met ? 'ok' : 'late'}">${t.met ? '✓ within TAT' : '✗ over TAT'} · ${fmtH(t.used)}</span>`;
    if (t.paused) return `<span class="hq-due warn">⏸ waiting for rider</span>`;
    if (t.left == null) return '';
    return t.left < 0 ? `<span class="hq-due late">Overdue ${fmtH(-t.left)}</span>` : `<span class="hq-due ${t.left < Math.max(4, r.tat_hours * 0.25) ? 'warn' : 'ok'}">Due in ${fmtH(t.left)}</span>`;
  }

  async function loadCats() { const { data } = await sb.from('hq_categories').select('*').order('sort').order('name'); Q.cats = data || []; }

  // ---------------------------------------------------------------- page
  async function page(main) {
    css();
    const H = isHandler(), staff = isStaffRole();
    main.innerHTML = '<p class="hint">Loading…</p>';
    const [todoR, mineR, asgR, allR] = await Promise.all([
      sb.rpc('hq_todo'), sb.rpc('hq_list', { p_scope: 'mine', p_days: Q.days }),
      staff ? sb.rpc('hq_list', { p_scope: 'assigned', p_days: Q.days }) : Promise.resolve({ data: [] }),
      H ? sb.rpc('hq_list', { p_scope: 'all', p_days: Q.days }) : Promise.resolve({ data: [] })]);
    if (todoR.error || mineR.error) { main.innerHTML = `<div class="empty-state">${notReady(todoR.error || mineR.error) ? NEED : h(em(todoR.error || mineR.error))}</div>`; return; }
    await loadCats();
    const mine = mineR.data || [], asg = asgR.data || [], all = allR.data || [], todo = todoR.data || {};
    const overdue = all.filter(r => r.status !== 'resolved' && !r.wait_started_at && tat(r).left < 0);
    const tabs = [];
    // counts on every tab: [key, label, red "needs you" number, total shown in the tab]
    const cnt = { todo: all.filter(r => r.status === 'new' || r.status === 'team_done' || (r.status === 'open' && r.last_by === 'rider')).length, open: all.filter(r => r.status !== 'resolved').length,
      waiting: all.filter(r => r.status === 'waiting_rider').length, team: all.filter(r => r.status === 'assigned' || r.status === 'team_done').length, overdue: overdue.length,
      resolved: all.filter(r => r.status === 'resolved').length, assigned: asg.length, mine: mine.length };
    const everyone = H ? all : mine.concat(asg.filter(a => !mine.some(m => m.id === a.id)));
    cnt.all = everyone.length;
    if (H) tabs.push(['todo', 'To do', todo.handle], ['all', 'All'], ['open', 'All open'], ['waiting', 'Waiting for rider'], ['team', 'With team'], ['overdue', 'Overdue', overdue.length], ['resolved', 'Resolved']);
    if (staff && (asg.length || !H)) tabs.push(['assigned', 'Assigned to me', todo.assigned]);
    tabs.push(['mine', H || staff ? 'My own queries' : 'My queries', todo.mine]);
    if (!H && tabs.length > 1) tabs.unshift(['all', 'All']);
    if (window.__hqTab != null) { const w = window.__hqTab; window.__hqTab = null; if (w && tabs.find(t => t[0] === w)) Q.tab = w; }
    if (!tabs.find(t => t[0] === Q.tab)) Q.tab = tabs[0][0];
    let rows = [];
    switch (Q.tab) {
      case 'all': rows = everyone; break;
      case 'todo': rows = all.filter(r => r.status === 'new' || r.status === 'team_done' || (r.status === 'open' && r.last_by === 'rider')); break;
      case 'open': rows = all.filter(r => r.status !== 'resolved'); break;
      case 'waiting': rows = all.filter(r => r.status === 'waiting_rider'); break;
      case 'team': rows = all.filter(r => r.status === 'assigned' || r.status === 'team_done'); break;
      case 'overdue': rows = overdue; break;
      case 'resolved': rows = all.filter(r => r.status === 'resolved'); break;
      case 'assigned': rows = asg; break;
      default: rows = mine;
    }
    const pool = Q.tab === 'mine' ? mine : Q.tab === 'assigned' ? asg : Q.tab === 'all' ? everyone : all;
    rows = rows.filter(r => (!Q.cat || r.category_id === Q.cat) && (!Q.q || (r.ref + ' ' + r.subject + ' ' + (r.raised_name || '') + ' ' + (r.raised_emp || '') + ' ' + (r.region || '')).toLowerCase().includes(Q.q.toLowerCase())));
    const riderView = Q.tab === 'mine';
    const D = canDelete() && (H || staff);
    const shown = new Set(rows.map(r => r.id)); Q.sel.forEach(id => { if (!shown.has(id)) Q.sel.delete(id); });
    const open = all.filter(r => r.status !== 'resolved'), res = all.filter(r => r.status === 'resolved' && new Date(r.resolved_at) > Date.now() - 30 * 864e5);
    const pct = (a, b) => (b ? Math.round(a / b * 100) + '%' : '–');
    main.innerHTML = `
      <p class="hint" style="margin-bottom:10px">${H ? 'All queries from riders and staff. Reply, ask for details, assign to a team member, and Resolve to close. TAT does not count the time waiting for the rider.' : staff ? 'Queries assigned to you — answer the rider and press "Resolve & close" when done — and your own queries.' : 'Ask the Super Admin anything here instead of WhatsApp — every query gets a number and you are notified when it is answered.'}</p>
      ${H ? `<div class="hq-kpis"><div class="hq-kpi"><b>${open.length}</b><span>Open now</span></div><div class="hq-kpi"><b style="color:${overdue.length ? '#c0392b' : ''}">${overdue.length}</b><span>Overdue</span></div>
        <div class="hq-kpi"><b>${all.filter(r => r.status === 'waiting_rider').length}</b><span>Waiting for rider</span></div><div class="hq-kpi"><b>${all.filter(r => r.status === 'assigned' || r.status === 'team_done').length}</b><span>With team</span></div>
        <div class="hq-kpi"><b>${res.length}</b><span>Resolved (30 days)</span></div><div class="hq-kpi"><b>${pct(res.filter(r => tat(r).met).length, res.length)}</b><span>Within TAT (30 days)</span></div></div>` : ''}
      <div class="hq-tabs">${tabs.map(([k, l, n]) => `<button class="hq-tab${Q.tab === k ? ' on' : ''}" type="button" data-tab="${k}">${h(l)}${n && +n === cnt[k] ? '' : `<i>${cnt[k] != null ? cnt[k] : 0}</i>`}${n ? `<b title="${+n === cnt[k] ? 'All need your action' : n + ' need your action'}">${n}</b>` : ''}</button>`).join('')}</div>
      <div class="hq-bar">
        <button class="btn" id="hq-new" type="button">＋ New query</button>
        <input id="hq-q" placeholder="Search number, subject, name…" value="${h(Q.q)}" style="min-width:200px">
        <select id="hq-cat"><option value="">All categories</option>${Q.cats.map(c => `<option value="${h(c.id)}"${Q.cat === c.id ? ' selected' : ''}>${h(c.name)}</option>`).join('')}</select>
        <span style="flex:1"></span>
        ${H ? `<button class="btn outline small" id="hq-rep" type="button">📊 Report</button><button class="btn outline small" id="hq-xl" type="button">⬇ Excel</button>` : ''}
        ${canSettings() ? `<button class="btn outline small" id="hq-set" type="button">⚙ Categories & TAT</button>` : ''}
      </div>
      ${D ? `<div class="hq-bulk" id="hq-bulk" hidden><b id="hq-bn">0</b> selected <button class="btn small" type="button" id="hq-bdel" style="background:#c0392b">🗑 Delete selected permanently</button><button class="btn outline small" type="button" id="hq-bclr">Clear</button></div>` : ''}
      ${riderView && !(H || staff) ? `<div class="hq-cards">${rows.map(r => { const s = STR[r.status]; return `<div class="hq-card" data-open="${h(r.id)}"><div style="display:flex;gap:8px;align-items:center">${r.unread ? '<span class="hq-dot" title="New reply"></span>' : ''}<b style="flex:1">${h(r.subject)}</b><span class="hq-pill ${s[0]}">${h(s[1])}</span></div>
          <div class="hint" style="margin:4px 0 0;padding:0;background:none">${h(r.ref)} · ${h(r.category || '')} · updated ${h(ago(r.updated_at) || dt(r.updated_at))}</div></div>`; }).join('') || '<div class="empty-state">No queries yet. Press <b>＋ New query</b> to ask something.</div>'}</div>`
        : `<div class="card" style="padding:0;overflow:auto"><table class="hq-t"><thead><tr>${D ? `<th class="hq-ck"><input type="checkbox" id="hq-all" title="Select all shown"></th>` : ''}<th>No.</th><th>Subject</th><th>From</th><th>Status</th><th>With</th><th>TAT</th><th>Updated</th>${D ? '<th></th>' : ''}</tr></thead><tbody>
        ${rows.map(r => { const s = (riderView ? STR : ST)[r.status]; return `<tr data-open="${h(r.id)}">${D ? `<td class="hq-ck" data-stop="1"><input type="checkbox" class="hq-sel" value="${h(r.id)}"${Q.sel.has(r.id) ? ' checked' : ''}></td>` : ''}<td class="mono">${r.unread ? '<span class="hq-dot" title="New reply"></span>' : ''}${h(r.ref)}${r.priority === 'urgent' ? ' <span class="hq-pill r">urgent</span>' : ''}</td>
          <td><b>${h(r.subject)}</b><div class="hint" style="margin:0;padding:0;background:none;font-size:11.5px">${h(r.category || '')}${r.reopen_count ? ' · reopened ' + r.reopen_count + '×' : ''}</div></td>
          <td>${h(r.raised_name || '')}<div class="hint" style="margin:0;padding:0;background:none;font-size:11.5px">${h(r.raised_emp || '')}${r.region ? ' · ' + h(r.region) : ''}</div></td>
          <td><span class="hq-pill ${s[0]}">${h(s[1])}</span></td><td>${h(r.assigned_name || '–')}</td><td>${dueHtml(r)}</td><td title="${h(dt(r.updated_at))}">${h(ago(r.updated_at) || dt(r.updated_at))}</td>${D ? `<td data-stop="1"><button class="hq-del" type="button" data-del="${h(r.id)}" title="Delete permanently">🗑</button></td>` : ''}</tr>`; }).join('') || `<tr><td colspan="${D ? 9 : 7}" class="empty-state">Nothing here.</td></tr>`}
        </tbody></table></div>`}
      ${Q.tab === 'resolved' || Q.tab === 'mine' ? `<p class="hint">Resolved queries of the last ${Q.days} days are shown. <a href="#" id="hq-more">Show 1 year</a></p>` : ''}`;
    main.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { Q.tab = b.dataset.tab; Q.sel.clear(); page(main); });
    main.querySelectorAll('[data-stop]').forEach(td => td.onclick = (e) => e.stopPropagation());
    if (D) {
      const sync = () => { const n = Q.sel.size, bar = main.querySelector('#hq-bulk'); bar.hidden = !n; main.querySelector('#hq-bn').textContent = n;
        const a = main.querySelector('#hq-all'); if (a) { a.checked = n > 0 && n === rows.length; a.indeterminate = n > 0 && n < rows.length; } };
      main.querySelectorAll('.hq-sel').forEach(c => c.onchange = () => { c.checked ? Q.sel.add(c.value) : Q.sel.delete(c.value); sync(); });
      const a = main.querySelector('#hq-all'); if (a) a.onchange = () => { main.querySelectorAll('.hq-sel').forEach(c => { c.checked = a.checked; a.checked ? Q.sel.add(c.value) : Q.sel.delete(c.value); }); sync(); };
      main.querySelector('#hq-bclr').onclick = () => { Q.sel.clear(); main.querySelectorAll('.hq-sel').forEach(c => { c.checked = false; }); sync(); };
      main.querySelector('#hq-bdel').onclick = () => delModal(rows.filter(r => Q.sel.has(r.id)));
      main.querySelectorAll('[data-del]').forEach(b => b.onclick = (e) => { e.stopPropagation(); delModal(rows.filter(r => r.id === b.dataset.del)); });
      sync();
    }
    main.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openQuery(b.dataset.open, pool.concat(all, mine, asg)));
    main.querySelector('#hq-new').onclick = () => newModal();
    let t; main.querySelector('#hq-q').oninput = (e) => { clearTimeout(t); t = setTimeout(() => { Q.q = e.target.value; page(main); }, 400); };
    main.querySelector('#hq-cat').onchange = (e) => { Q.cat = e.target.value; page(main); };
    const more = main.querySelector('#hq-more'); if (more) more.onclick = (e) => { e.preventDefault(); Q.days = 365; page(main); };
    const rep = main.querySelector('#hq-rep'); if (rep) rep.onclick = () => report(all);
    const xl = main.querySelector('#hq-xl'); if (xl) xl.onclick = () => excel(all);
    const st = main.querySelector('#hq-set'); if (st) st.onclick = () => catModal();
    badge(todo);
  }
  const refresh = () => { if (state.view === 'queries' && !document.getElementById('active-modal')) page(document.getElementById('main-content')); else badge(); };
  window.hqRefresh = refresh;

  // ---------------------------------------------------------------- delete permanently (v255, migration_125)
  function delModal(list) {
    if (!list.length) return;
    closeAll();
    const many = list.length > 1;
    openModal(`<h2>🗑 Delete ${many ? list.length + ' queries' : h(list[0].ref)} permanently?</h2>
      <div class="hq-bulk" style="display:block">This removes ${many ? 'these queries' : 'this query'} <b>for good</b> — all messages, notes and old notifications about ${many ? 'them' : 'it'}. It cannot be undone and is not counted in the report any more.</div>
      <div style="max-height:30vh;overflow:auto;border:1px solid #e6e8f2;border-radius:10px;margin:8px 0">${list.map(r => `<div style="padding:6px 10px;border-bottom:1px solid #eef0f6;font-size:13px"><span class="mono">${h(r.ref)}</span> · <b>${h(r.subject)}</b> · ${h(r.raised_name || '')}${r.raised_emp ? ' (' + h(r.raised_emp) + ')' : ''}</div>`).join('')}</div>
      <div class="form-row"><label>Reason (the person who asked sees this)</label><select id="hq-dr"><option>Not relevant</option><option>Duplicate — already asked in another query</option><option>Test / sent by mistake</option><option value="">Other (write below)</option></select>
        <input id="hq-dn" maxlength="200" placeholder="Extra note (optional)" style="margin-top:6px"></div>
      <p class="hint">The person who asked gets a notification: <i>"Your query … was removed as not relevant / duplicate. Note: … If you still need help, please raise a new query."</i> One line is saved in the Activity Log.</p>
      <div class="hq-acts"><button class="btn" type="button" id="hq-dok" style="background:#c0392b">🗑 Delete permanently</button><button class="btn outline" type="button" onclick="closeModal()">Cancel</button></div>`);
    document.getElementById('hq-dok').onclick = async (e) => {
      const note = [document.getElementById('hq-dr').value, document.getElementById('hq-dn').value.trim()].filter(Boolean).join(' — ');
      e.target.disabled = true; e.target.textContent = 'Deleting…';
      const { data, error } = await sb.rpc('hq_delete', { p_ids: list.map(r => r.id), p_note: note || null });
      if (error) { e.target.disabled = false; e.target.textContent = '🗑 Delete permanently'; say(/hq_delete|schema cache|does not exist/i.test(em(error)) ? 'Please run migration_125.sql in Supabase first.' : em(error)); return; }
      say((data || 0) + (data === 1 ? ' query' : ' queries') + ' deleted permanently');
      list.forEach(r => Q.sel.delete(r.id)); closeAll(); refresh();
    };
  }

  // ---------------------------------------------------------------- new query
  function newModal() {
    closeAll();
    const act = Q.cats.filter(c => c.active);
    openModal(`<h2>＋ New query</h2><p class="hint">One query per issue. Write clearly: what happened, dates, amounts, Employee IDs. You will get a notification when it is answered.</p>
      <form id="hq-f">
        <div class="form-row"><label>Category *</label><select id="hq-c" required><option value="">— choose —</option>${act.map(c => `<option value="${h(c.id)}">${h(c.name)}</option>`).join('')}</select><div class="hint" id="hq-ch" style="margin:4px 0 0"></div></div>
        <div class="form-row"><label>Subject *</label><input id="hq-s" maxlength="150" required placeholder="e.g. November fuel amount not received"></div>
        <div class="form-row"><label>Details *</label><textarea id="hq-b" rows="5" required placeholder="Explain your query…"></textarea></div>
        <label style="display:flex;gap:8px;align-items:center;font-size:13px;margin:6px 0 12px"><input type="checkbox" id="hq-u"> Urgent (only if work is stopped)</label>
        <button class="btn-primary" type="submit" style="width:100%">Send query</button></form>`);
    const c = document.getElementById('hq-c');
    c.onchange = () => { const x = act.find(k => k.id === c.value); document.getElementById('hq-ch').textContent = x ? (x.hint ? x.hint + ' · ' : '') + `Usually answered within ${fmtH(x.first_reply_hours)}, solved within ${fmtH(x.tat_hours)}.` : ''; };
    document.getElementById('hq-f').onsubmit = async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type=submit]'); btn.disabled = true;
      const { data, error } = await sb.rpc('hq_create', { p_category: c.value, p_subject: document.getElementById('hq-s').value, p_body: document.getElementById('hq-b').value, p_priority: document.getElementById('hq-u').checked ? 'urgent' : 'normal' });
      btn.disabled = false;
      if (error) { say(notReady(error) ? 'Queries are not switched on yet (migration_95).' : em(error).replace(/^.*?:\s*(?=[A-Z])/, '')); return; }
      closeAll(); say(`Query ${data.ref} sent`); Q.tab = 'mine'; refresh();
    };
  }

  // ---------------------------------------------------------------- one query
  async function openQuery(id, pool) {
    const r = (pool || []).find(x => x.id === id); if (!r) return;
    const { data, error } = await sb.rpc('hq_get', { p_id: id });
    if (error) { say(em(error)); return; }
    sb.rpc('hq_seen', { p_id: id }).then(() => badge());
    const me = state.user.id, isRider = r.raised_by === me && !(data.handler && r.raised_by !== me);
    const H = data.handler, assignee = r.assigned_to === me, res = r.status === 'resolved', t = tat(r);
    const s = (isRider && !H ? STR : ST)[r.status];
    const canReopen = res && (H || (r.raised_by === me && Date.now() - new Date(r.resolved_at) < 3 * 864e5));
    closeAll();
    openModal(`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h2 style="margin:0;flex:1">${h(r.ref)} · ${h(r.subject)}</h2><span class="hq-pill ${s[0]}">${h(s[1])}</span></div>
      <div class="hint" style="margin:6px 0 0">${h(r.category || '')} · from <b>${h(r.raised_name || '')}</b>${r.raised_emp ? ' (' + h(r.raised_emp) + ')' : ''}${r.region ? ' · ' + h(r.region) : ''} · ${h(dt(r.created_at))}${r.assigned_name ? ' · with <b>' + h(r.assigned_name) + '</b>' : ''}
        ${H || assignee ? `<br>First reply: ${r.first_reply_at ? fmtH(t.reply) + (t.reply <= r.first_reply_hours ? ' ✓' : ' ✗') : 'not yet'} (target ${fmtH(r.first_reply_hours)}) · TAT: ${dueHtml(r)} (target ${fmtH(r.tat_hours)}${r.wait_secs ? ', waited for rider ' + fmtH(r.wait_secs / 3600) : ''})` : ''}</div>
      <div class="hq-thread" id="hq-th">${(data.messages || []).map(m => m.kind === 'event' ? `<div class="hq-ev">${h(m.body)} · ${h(dt(m.created_at))}</div>`
        : `<div class="hq-m ${m.kind === 'internal' ? 'int' : m.author_id === r.raised_by ? '' : 'staff'}"><div class="who">${m.kind === 'internal' ? '🔒 Internal note · ' : ''}${h(m.mine ? 'You' : (m.author || ''))} · ${h(dt(m.created_at))}</div>${h(m.body)}</div>`).join('')}</div>
      ${res ? `<div class="hint" style="margin:0 0 8px">✓ Resolved ${h(dt(r.resolved_at))}${r.resolved_by_name ? ' by ' + h(r.resolved_by_name) : ''}.${r.rating ? ` Rating: ${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}${r.rating_note ? ' — ' + h(r.rating_note) : ''}` : ''}</div>` : ''}
      ${!res ? `<textarea id="hq-txt" rows="3" style="width:100%" placeholder="${isRider ? 'Write your reply…' : 'Write a reply, a question for the rider, or an internal note…'}"></textarea>` : ''}
      <div class="hq-acts">
        ${!res && isRider ? `<button class="btn" type="button" data-a="reply">Send reply</button>` : ''}
        ${!res && (H || assignee) && !isRider ? `<button class="btn" type="button" data-a="reply" title="The rider sees this">↩ Reply to rider</button><button class="btn outline" type="button" data-a="ask" title="The rider is asked to answer; TAT pauses until he replies">❓ Ask rider for details</button><button class="btn outline" type="button" data-a="internal" title="Only staff see this">🔒 Internal note</button>` : ''}
        ${!res && assignee && !H ? `<span style="flex:1"></span><button class="btn" type="button" data-a="resolve" style="background:#2e7d4f" title="Close it with the final answer; the rider and the Super Admin can see it">✓ Resolve & close</button>` : ''}
        ${!res && H ? `<span style="flex:1"></span><button class="btn outline" type="button" data-a="assign">👤 ${r.assigned_to ? 'Re-assign' : 'Assign to team'}</button>${r.status === 'team_done' ? '<button class="btn outline" type="button" data-a="team_back">↩ Send back to team member</button>' : ''}<button class="btn" type="button" data-a="resolve" style="background:#2e7d4f">✓ Resolve & close</button>` : ''}
        ${canReopen ? `<button class="btn outline" type="button" data-a="reopen">Not solved — reopen</button>` : ''}
        ${canDelete() ? `<button class="btn outline" type="button" data-a="delete" style="color:#c0392b;border-color:#e9b3ac" title="Super Admin: remove it for good">🗑 Delete</button>` : ''}
      </div>
      ${res && r.raised_by === me && !r.rating ? `<div style="margin-top:10px"><b>How was the answer?</b> <span class="hq-stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-star="${n}" title="${n}">☆</button>`).join('')}</span></div>` : ''}`);
    const m = document.querySelector('#active-modal .modal'); if (m) m.style.maxWidth = 'min(760px,96vw)';
    const th = document.getElementById('hq-th'); if (th) th.scrollTop = th.scrollHeight;
    const txt = () => (document.getElementById('hq-txt') || { value: '' }).value.trim();
    const run = async (fn, args, ok) => { const { error } = await sb.rpc(fn, args); if (error) { say(em(error).replace(/^.*?:\s*(?=[A-Z])/, '')); return false; } say(ok); return true; };
    const reload = async () => { const l = await sb.rpc('hq_list', { p_scope: H ? 'all' : (assignee ? 'assigned' : 'mine'), p_days: 365 }); const nr = (l.data || []).find(x => x.id === id) || r; openQuery(id, [nr]); };
    document.querySelectorAll('#active-modal [data-a]').forEach(b => b.onclick = async () => {
      const a = b.dataset.a;
      if (a === 'delete') { delModal([r]); return; }
      if (['reply', 'ask', 'internal'].includes(a)) { if (!txt()) { say('Please write something first'); return; } if (await run('hq_reply', { p_id: id, p_body: txt(), p_mode: a }, a === 'internal' ? 'Note saved' : 'Sent')) reload(); }
      else if (a === 'team_done') { const n = txt() || prompt('What was done? (the Super Admin sees this)', ''); if (!n) return; if (await run('hq_team_done', { p_id: id, p_note: n }, 'Sent back to the Super Admin')) { closeAll(); refresh(); } }
      else if (a === 'team_back') { const n = txt() || prompt('What is still needed? (the team member sees this)', ''); if (!n) return; if (await run('hq_team_back', { p_id: id, p_note: n }, 'Sent back to the team member')) reload(); }
      else if (a === 'resolve') { const n = txt() || prompt('Final answer for the rider (he sees this):', ''); if (!n) return; if (!confirm('Resolve and close this query? The rider is notified.')) return; if (await run('hq_resolve', { p_id: id, p_answer: n }, 'Resolved')) { closeAll(); refresh(); } }
      else if (a === 'reopen') { const n = prompt('Why is it not solved?', ''); if (!n) return; if (await run('hq_reopen', { p_id: id, p_reason: n }, 'Reopened')) reload(); }
      else if (a === 'assign') assignModal(r, txt(), reload);
    });
    document.querySelectorAll('#active-modal [data-star]').forEach(b => b.onclick = async () => { const n = +b.dataset.star; const note = n <= 3 ? prompt('What could be better? (optional)', '') : ''; if (await run('hq_rate', { p_id: id, p_rating: n, p_note: note || null }, 'Thank you')) reload(); });
    clearInterval(Q.timer);
    Q.timer = setInterval(async () => {   // new messages while the pop-up is open
      if (!document.getElementById('hq-th')) { clearInterval(Q.timer); return; }
      const g = await sb.rpc('hq_get', { p_id: id });
      if (!g.error && (g.data.messages || []).length !== (data.messages || []).length && !txt()) reload();
    }, 25000);
  }

  async function assignModal(r, note, done) {
    if (!Q.staff) { const { data } = await sb.rpc('hq_staff'); Q.staff = data || []; }
    const regionOf = (state.regions || []).find(x => x.name === r.region);
    const rid = regionOf ? regionOf.id : null;
    const lbl = (p) => `${p.name} — ${(typeof ROLE_LABEL === 'object' && ROLE_LABEL[p.role]) || p.role}${p.employee_id ? ' (' + p.employee_id + ')' : ''}`;
    const pool = Q.staff.filter(p => p.id !== state.user.id);
    const near = pool.filter(p => rid && (p.regions || []).includes(rid)), rest = pool.filter(p => !near.includes(p));
    closeAll();
    openModal(`<h2>👤 Assign ${h(r.ref)}</h2><p class="hint">The team member gets it as a task, answers it, and presses "Resolved — send back". You then check and close it.</p>
      <div class="form-row"><label>Team member</label><select id="as-u">${near.length ? `<optgroup label="${h(r.region || 'Rider region')}">${near.map(p => `<option value="${h(p.id)}"${p.id === r.assigned_to ? ' selected' : ''}>${h(lbl(p))}</option>`).join('')}</optgroup>` : ''}<optgroup label="Everyone">${rest.map(p => `<option value="${h(p.id)}"${p.id === r.assigned_to ? ' selected' : ''}>${h(lbl(p))}</option>`).join('')}</optgroup></select></div>
      <div class="form-row"><label>Note for the team member (staff only)</label><textarea id="as-n" rows="3">${h(note || '')}</textarea></div>
      <button class="btn-primary" id="as-s" type="button">Assign</button>`);
    document.getElementById('as-s').onclick = async () => {
      const { error } = await sb.rpc('hq_assign', { p_id: r.id, p_user: document.getElementById('as-u').value, p_note: document.getElementById('as-n').value || null });
      if (error) { say(em(error).replace(/^.*?:\s*(?=[A-Z])/, '')); return; }
      say('Assigned'); done();
    };
  }

  // ---------------------------------------------------------------- report / Excel
  function metrics(list) {
    const res = list.filter(r => r.status === 'resolved'), replied = list.filter(r => r.first_reply_at);
    const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
    return { n: list.length, open: list.length - res.length, res: res.length,
      overdue: list.filter(r => r.status !== 'resolved' && !r.wait_started_at && tat(r).left < 0).length,
      reply: avg(replied.map(r => tat(r).reply)), solve: avg(res.map(r => tat(r).used)),
      replyOk: replied.length ? Math.round(replied.filter(r => tat(r).reply <= r.first_reply_hours).length / replied.length * 100) : null,
      tatOk: res.length ? Math.round(res.filter(r => tat(r).met).length / res.length * 100) : null,
      reopen: list.filter(r => r.reopen_count).length, rating: avg(res.filter(r => r.rating).map(r => r.rating)) };
  }
  function report(all) {
    closeAll();
    const draw = (days) => {
      const from = Date.now() - days * 864e5, list = all.filter(r => new Date(r.created_at) >= from), M = metrics(list);
      const by = (key, name) => { const g = {}; list.forEach(r => { const k = r[key] || '—'; (g[k] = g[k] || { name: r[name] || 'Not assigned', rows: [] }).rows.push(r); }); return Object.values(g).map(x => Object.assign({ name: x.name }, metrics(x.rows))).sort((a, b) => b.n - a.n); };
      const tbl = (rows, first) => `<table><thead><tr><th>${first}</th><th>Queries</th><th>Open</th><th>Overdue</th><th>Avg first reply</th><th>Reply on time</th><th>Avg solve time</th><th>Solved within TAT</th><th>Reopened</th><th>Rating</th></tr></thead><tbody>
        ${rows.map(x => `<tr><td>${h(x.name)}</td><td>${x.n}</td><td>${x.open}</td><td style="color:${x.overdue ? '#c0392b' : ''}">${x.overdue}</td><td>${fmtH(x.reply)}</td><td>${x.replyOk == null ? '–' : x.replyOk + '%'}</td><td>${fmtH(x.solve)}</td><td>${x.tatOk == null ? '–' : x.tatOk + '%'}</td><td>${x.reopen}</td><td>${x.rating == null ? '–' : (Math.round(x.rating * 10) / 10) + ' ★'}</td></tr>`).join('') || '<tr><td colspan="10">Nothing</td></tr>'}</tbody></table>`;
      document.getElementById('rp-b').innerHTML = `<div class="hq-kpis"><div class="hq-kpi"><b>${M.n}</b><span>Queries</span></div><div class="hq-kpi"><b>${M.open}</b><span>Still open</span></div><div class="hq-kpi"><b>${M.overdue}</b><span>Overdue now</span></div>
        <div class="hq-kpi"><b>${fmtH(M.reply)}</b><span>Avg first reply</span></div><div class="hq-kpi"><b>${fmtH(M.solve)}</b><span>Avg solve time</span></div><div class="hq-kpi"><b>${M.tatOk == null ? '–' : M.tatOk + '%'}</b><span>Solved within TAT</span></div>
        <div class="hq-kpi"><b>${M.rating == null ? '–' : (Math.round(M.rating * 10) / 10) + ' ★'}</b><span>Rider rating</span></div></div>
        <h3 style="margin:12px 0 6px">By category</h3><div style="overflow:auto">${tbl(by('category_id', 'category'), 'Category')}</div>
        <h3 style="margin:12px 0 6px">By team member (assigned)</h3><div style="overflow:auto">${tbl(by('assigned_to', 'assigned_name'), 'Team member')}</div>
        <h3 style="margin:12px 0 6px">By region</h3><div style="overflow:auto">${tbl(by('region', 'region'), 'Region')}</div>
        <p class="hint">Solve time does not count the time waiting for the rider's answer.</p>`;
    };
    openModal(`<h2>📊 Queries report</h2><div class="hq-bar"><select id="rp-d"><option value="7">Last 7 days</option><option value="30" selected>Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 1 year</option></select><span style="flex:1"></span><button class="btn outline small" id="rp-x" type="button">⬇ Excel</button></div><div id="rp-b"></div>`);
    const m = document.querySelector('#active-modal .modal'); if (m) m.style.maxWidth = 'min(1000px,96vw)';
    const sel = document.getElementById('rp-d'); sel.onchange = () => draw(+sel.value); draw(30);
    document.getElementById('rp-x').onclick = () => excel(all.filter(r => new Date(r.created_at) >= Date.now() - +sel.value * 864e5));
  }
  async function excel(list) {
    if (!list.length) { say('Nothing to download'); return; }
    await ensureXLSX();
    const rows = list.map(r => { const t = tat(r); return { 'Query no': r.ref, Subject: r.subject, Category: r.category || '', Priority: r.priority, Status: ST[r.status][1], 'Raised by': r.raised_name || '', 'Employee ID': r.raised_emp || '', Region: r.region || '',
      'Assigned to': r.assigned_name || '', 'Raised on': dt(r.created_at), 'First reply on': dt(r.first_reply_at), 'First reply (hours)': t.reply == null ? '' : Math.round(t.reply * 10) / 10, 'First reply target (hours)': r.first_reply_hours,
      'Resolved on': dt(r.resolved_at), 'Resolved by': r.resolved_by_name || '', 'Solve time excl. waiting (hours)': r.resolved_at ? Math.round(t.used * 10) / 10 : '', 'TAT (hours)': r.tat_hours, 'Within TAT': r.resolved_at ? (t.met ? 'Yes' : 'No') : (t.left != null && t.left < 0 && !t.paused ? 'Overdue' : 'Open'),
      'Waited for rider (hours)': Math.round((r.wait_secs || 0) / 360) / 10, Reopened: r.reopen_count || 0, Rating: r.rating || '', 'Rating note': r.rating_note || '' }; });
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Queries');
    const f = `fieldhub-queries-${new Date().toISOString().slice(0, 10)}.xlsx`;
    if (typeof fhSaveXlsx === 'function') fhSaveXlsx(wb, f); else XLSX.writeFile(wb, f);
  }

  // ---------------------------------------------------------------- categories & TAT
  async function catModal() {
    await loadCats();
    if (!Q.staff) { const { data } = await sb.rpc('hq_staff'); Q.staff = data || []; }
    const routeSel = (c) => `<select data-k="route" style="min-width:150px"><option value="me"${(c.route || 'me') === 'me' ? ' selected' : ''}>Super Admin / handlers</option><option value="region_lead"${c.route === 'region_lead' ? ' selected' : ''}>Rider's Area Incharge</option><option value="person"${c.route === 'person' ? ' selected' : ''}>One person…</option></select>
      <select data-k="route_user" data-nosearch style="min-width:150px;margin-top:4px;${c.route === 'person' ? '' : 'display:none'}"><option value="">— choose —</option>${Q.staff.map(p => `<option value="${h(p.id)}"${c.route_user === p.id ? ' selected' : ''}>${h(p.name)}</option>`).join('')}</select>`;
    closeAll();
    openModal(`<h2>⚙ Query categories & TAT</h2><p class="hint"><b>First reply</b> = hours to the first answer. <b>TAT</b> = hours to solve (time waiting for the rider is not counted). <b>Goes to</b> = who gets new queries of this category straight away: you (the handlers), the rider's Area Incharge (the one with the fewest open queries), or one named person. Switch a category off instead of deleting it.</p>
      <div style="overflow:auto"><table><thead><tr><th>Name</th><th>First reply (h)</th><th>TAT (h)</th><th>Goes to</th><th>Hint for the rider</th><th>Order</th><th>On</th><th></th></tr></thead><tbody>
      ${Q.cats.concat([{ id: '', name: '', first_reply_hours: 24, tat_hours: 72, hint: '', sort: 100, active: true, route: 'me' }]).map(c => `<tr data-c="${h(c.id)}"><td><input data-k="name" value="${h(c.name)}" placeholder="${c.id ? '' : 'New category'}" style="min-width:150px"></td>
        <td><input data-k="first_reply_hours" type="number" min="1" value="${h(c.first_reply_hours)}" style="width:70px"></td><td><input data-k="tat_hours" type="number" min="1" value="${h(c.tat_hours)}" style="width:70px"></td><td>${routeSel(c)}</td>
        <td><input data-k="hint" value="${h(c.hint || '')}" style="min-width:180px"></td><td><input data-k="sort" type="number" value="${h(c.sort)}" style="width:60px"></td>
        <td><input data-k="active" type="checkbox"${c.active ? ' checked' : ''}></td><td><button class="btn small" type="button" data-save>${c.id ? 'Save' : 'Add'}</button></td></tr>`).join('')}
      </tbody></table></div>`);
    const m = document.querySelector('#active-modal .modal'); if (m) m.style.maxWidth = 'min(1100px,96vw)';
    document.querySelectorAll('#active-modal [data-k="route"]').forEach(sel => sel.onchange = () => { const u = sel.parentNode.querySelector('[data-k="route_user"]'); u.style.display = sel.value === 'person' ? '' : 'none'; });
    document.querySelectorAll('#active-modal [data-save]').forEach(b => b.onclick = async () => {
      const tr = b.closest('tr'), p = { id: tr.dataset.c || null };
      tr.querySelectorAll('[data-k]').forEach(i => { p[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value; });
      const { error } = await sb.rpc('hq_cat_save', { p });
      if (error) { say(em(error).replace(/^.*?:\s*(?=[A-Z])/, '')); return; }
      say('Saved'); catModal();
    });
  }

  // ---------------------------------------------------------------- menu number
  async function badge(t) {
    if (typeof state === 'undefined' || !state.profile || typeof FH_BADGES === 'undefined') return;
    try {
      if (!t) { const r = await sb.rpc('hq_todo'); if (r.error) return; t = r.data || {}; }
      FH_BADGES.queries = t.total || 0;
      window.FH_BADGE_TITLES = window.FH_BADGE_TITLES || {};
      window.FH_BADGE_TITLES.queries = [t.handle ? `${t.handle} to handle` : '', t.assigned ? `${t.assigned} assigned to you` : '', t.mine ? `${t.mine} replies on your queries` : ''].filter(Boolean).join(' · ') || 'Nothing waiting';
      if (typeof fhApplyNavBadges === 'function') fhApplyNavBadges();
    } catch (_e) {}
  }
  setInterval(() => badge(), 60000);
  setTimeout(() => badge(), 6000);
})();
