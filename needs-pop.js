// needs-pop.js — v258 (30 Dec 2026)
//   Dashboard → "Needs my action": the items are compact buttons (2 per row) and each one opens its data in a pop-up
//   (Requests assigned to me · Accounts waiting for role/region · Password reset requests · Roster change requests).
//   The Devices button is added by device.js (Super Admin) and opens its own pop-up.
//   v259: "Open requests" card: a small red button "⚠ N unassigned" when open requests have no handler → pop-up list.
//   The "Requests trend" card now sits inside the "Requests overview" summary: Hide summary hides it too.
(function () {
  'use strict';
  if (window.__fhNeedsPop) return; window.__fhNeedsPop = true;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dt = (d) => d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
  const ago = (d) => { if (!d) return ''; const m = Math.max(0, (Date.now() - new Date(d)) / 6e4); return m < 60 ? Math.round(m) + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; };
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };

  const css = document.createElement('style'); css.id = 'fnp-css';
  css.textContent = `
  html body #main-content .fh-needs.fnp>.fh-need{display:none!important}
  html body #main-content .fhd-row>.fh-needs.fnp{align-self:start!important;height:auto!important;min-height:0!important}
  .fnp-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px}
  .fnp-c{all:unset;display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;line-height:1;padding:7px 12px;border-radius:999px;cursor:pointer;white-space:nowrap;
    background:#E6F4EA;color:#1E6B3A;border:1px solid #bfe3c9;transition:transform .12s,box-shadow .12s}
  .fnp-c:hover{transform:translateY(-1px);box-shadow:0 6px 14px -10px rgba(20,28,80,.5)}
  .fnp-c.red{background:#FDE7E7;color:#A32D2D;border-color:#f3c4c4}.fnp-c.link{background:#EEF1FA;color:#1E2A6E;border-color:rgba(30,42,110,.18)}
  .fnp-c b{font-weight:800}.fnp-c.cfg{background:transparent;border-style:dashed;color:#5b6290;font-weight:600}
  html.fh-dark .fnp-c{background:#16341f;color:#bfe8cb;border-color:#2c5a39}html.fh-dark .fnp-c.red{background:#4a1f1f;color:#ffd0d0;border-color:#7a3b35}
  html.fh-dark .fnp-c.link{background:#222A5E;color:#E8ECFF;border-color:rgba(255,255,255,.16)}html.fh-dark .fnp-c.cfg{background:transparent;color:#aab3e0}
  .fnp-menu{position:fixed;z-index:2147482500;background:#fff;color:#151C3F;border:1px solid #e3e7f3;border-radius:14px;box-shadow:0 20px 50px -15px rgba(10,15,45,.5);padding:10px 12px;min-width:260px;font-size:13px}
  .fnp-menu h4{margin:0 0 6px;font-size:13px;color:#1E2A6E}.fnp-menu label{display:flex;gap:8px;align-items:center;padding:5px 2px;cursor:pointer}.fnp-menu input{width:auto}
  .fnp-menu p{margin:6px 0 0;font-size:11.5px;color:#6a7397}html.fh-dark .fnp-menu{background:#171e46;color:#eef1ff;border-color:#2c3672}html.fh-dark .fnp-menu h4{color:#dfe4ff}
  #main-content .fh-row.fnp-off{display:none!important}
  .fnp-ua{all:unset;display:inline-flex;align-items:center;gap:4px;margin-top:4px;font-size:11.5px;font-weight:700;line-height:1;padding:4px 9px;border-radius:999px;background:#FDE7E7;color:#A32D2D;border:1px solid #f3c4c4;cursor:pointer;position:relative;z-index:3;width:max-content}
  .fnp-ua:hover{background:#fbd5d5}html.fh-dark .fnp-ua{background:#4a1f1f;color:#ffd0d0;border-color:#7a3b35}
  .fnp-ov{position:fixed;inset:0;z-index:2147482000;background:rgba(15,20,50,.45);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px}
  .fnp-box{width:min(980px,100%);max-height:88vh;display:flex;flex-direction:column;background:#fff;color:#151C3F;border-radius:18px;box-shadow:0 30px 70px -20px rgba(10,15,45,.6);overflow:hidden}
  .fnp-hd{display:flex;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid #eceef6}.fnp-hd h3{margin:0;font-size:17px;color:#1E2A6E}
  .fnp-hd .x{margin-left:auto;all:unset;cursor:pointer;font-size:20px;line-height:1;padding:4px 8px;border-radius:8px;color:#5b6290}.fnp-hd .x:hover{background:#f0f2fa}
  .fnp-tb{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 18px}.fnp-tb input{flex:1 1 220px;min-width:0;height:36px;border:1px solid #dfe3f0;border-radius:10px;padding:0 12px;font-size:13.5px}
  .fnp-bd{overflow:auto;padding:0 18px 16px}.fnp-bd table{width:100%;border-collapse:collapse;font-size:13px}
  .fnp-bd th{position:sticky;top:0;background:#f6f7fc;text-align:left;font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:#5b6290;padding:8px 10px}
  .fnp-bd td{padding:9px 10px;border-bottom:1px solid #eef0f6;vertical-align:top}.fnp-bd tr.fnp-cl{cursor:pointer}.fnp-bd tr.fnp-cl:hover td{background:#f7f8fd}
  .fnp-bd .h{color:#6a7397;font-size:12px}.fnp-empty{padding:30px 10px;text-align:center;color:#6a7397}
  .fnp-st{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11.5px;font-weight:700;background:#eef1fb;color:#1E2A6E}
  .fnp-st.open{background:#FDE7E7;color:#A32D2D}.fnp-st.in_progress{background:#E3ECFD;color:#1E3F8A}.fnp-st.pending{background:#fff3d6;color:#7a5a00}
  html.fh-dark .fnp-box{background:#171e46;color:#eef1ff}html.fh-dark .fnp-hd{border-color:#2a3266}html.fh-dark .fnp-hd h3{color:#dfe4ff}
  html.fh-dark .fnp-bd th{background:#1e2654;color:#aab3e0}html.fh-dark .fnp-bd td{border-color:#263068}html.fh-dark .fnp-bd tr.fnp-cl:hover td{background:#1f2858}
  html.fh-dark .fnp-tb input{background:#10163a;border-color:#2c3672;color:#eef1ff}html.fh-dark .fnp-hd .x{color:#c3cae8}html.fh-dark .fnp-hd .x:hover{background:#232c62}`;
  document.head.appendChild(css);

  // ---------------------------------------------------------------- pop-up shell (shared with device.js)
  function pop(title, opt) {
    document.querySelectorAll('.fnp-ov').forEach((x) => x.remove());
    const ov = document.createElement('div'); ov.className = 'fnp-ov';
    ov.innerHTML = `<div class="fnp-box" role="dialog" aria-modal="true"><div class="fnp-hd"><h3></h3><button type="button" class="x" title="Close">✕</button></div>
      <div class="fnp-tb"><input type="search" placeholder="Search name, Employee ID, phone …">${opt && opt.go ? `<button type="button" class="btn outline small" data-go>${esc(opt.go[0])} →</button>` : ''}</div>
      <div class="fnp-bd"><p class="h">Loading…</p></div></div>`;
    ov.querySelector('h3').textContent = title;
    const close = () => { ov.remove(); document.removeEventListener('keydown', key, true); };
    const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', key, true);
    ov.querySelector('.x').onclick = close;
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    if (opt && opt.go) ov.querySelector('[data-go]').onclick = () => { close(); navigateTo(opt.go[1]); };
    document.body.appendChild(ov);
    const body = ov.querySelector('.fnp-bd'), q = ov.querySelector('input');
    const api = {
      ov, body, close,
      // rows: array of {cells:[html], text:'search text', click:fn}
      table(head, rows, empty) {
        const draw = () => {
          const s = q.value.trim().toLowerCase(); const list = rows.filter((r) => !s || r.text.toLowerCase().includes(s));
          body.innerHTML = list.length ? `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${list.map((r, i) => `<tr data-i="${rows.indexOf(r)}"${r.click ? ' class="fnp-cl"' : ''}>${r.cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`
            : `<div class="fnp-empty">${esc(s ? 'Nothing matches your search.' : (empty || 'Nothing waiting — all clear ✓'))}</div>`;
          body.querySelectorAll('tr[data-i]').forEach((tr) => { const r = rows[+tr.dataset.i]; if (r.click) tr.onclick = (e) => { if (e.target.closest('button,a,input,select')) return; r.click(); }; if (r.bind) r.bind(tr); });
        };
        q.oninput = draw; draw();
      },
      error(m) { body.innerHTML = `<div class="fnp-empty">${esc(m)}</div>`; }
    };
    setTimeout(() => q.focus({ preventScroll: true }), 50);
    return api;
  }
  window.fhNeedsPopup = pop;

  // open one request on the Requests page (after it has loaded)
  function openRequest(id) {
    navigateTo('requests');
    let n = 0; const t = setInterval(() => {
      const b = document.querySelector(`[data-rq-open="${id}"]`);
      if (b) { clearInterval(t); b.scrollIntoView({ block: 'center' }); b.click(); }
      else if (++n > 40) { clearInterval(t); say('Open it from the list — it may be hidden by a filter.'); }
    }, 200);
  }
  const ST = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved', closed: 'Closed', cancelled: 'Cancelled' };

  // ---------------------------------------------------------------- the four pop-ups
  async function popMine() {
    const p = pop('Requests assigned to me', { go: ['Open Requests page', 'requests'] });
    const { data, error } = await sb.from('requests').select('id, category, status, store_pending, created_at, description, rider:profiles!rider_id(full_name, employee_id)')
      .is('deleted_at', null).eq('assigned_poc_id', state.user.id).in('status', ['open', 'in_progress']).order('created_at', { ascending: true }).limit(500);
    if (error) { p.error('Could not load: ' + error.message); return; }
    p.table(['Request', 'Rider', 'Status', 'Raised', 'Message'], (data || []).map((r) => ({
      text: [r.category, r.rider && r.rider.full_name, r.rider && r.rider.employee_id, r.description, r.id].join(' '),
      cells: [`<b>${esc(r.category || '—')}</b><div class="h">#${esc(r.id)}</div>`, `${esc((r.rider && r.rider.full_name) || '—')}<div class="h">${esc((r.rider && r.rider.employee_id) || '')}</div>`,
        `<span class="fnp-st ${esc(r.status)}">${esc(ST[r.status] || r.status)}</span>${r.store_pending ? '<div class="h">⏸ Pending from Store</div>' : ''}`, `${esc(dt(r.created_at))}<div class="h">${esc(ago(r.created_at))}</div>`,
        `<span class="h">${esc(String(r.description || '').slice(0, 120))}</span>`],
      click: () => { p.close(); openRequest(r.id); }
    })), 'No open requests are assigned to you ✓');
  }
  async function popAccounts() {
    const p = pop('Accounts waiting for role / region assignment', { go: ['Open Team page', 'team'] });
    const { data, error } = await sb.from('profiles').select('id, full_name, employee_id, phone, email, role, created_at').eq('status', 'pending').order('created_at', { ascending: true }).limit(500);
    if (error) { p.error('Could not load: ' + error.message); return; }
    p.table(['Name', 'Employee ID', 'Phone', 'Signed up'], (data || []).map((r) => ({
      text: [r.full_name, r.employee_id, r.phone, r.email].join(' '),
      cells: [`<b>${esc(r.full_name || '—')}</b>${r.email ? `<div class="h">${esc(r.email)}</div>` : ''}`, esc(r.employee_id || '—'), esc(r.phone || '—'), `${esc(dt(r.created_at))}<div class="h">${esc(ago(r.created_at))}</div>`],
      click: () => { p.close(); navigateTo('team'); }
    })), 'No account is waiting ✓');
  }
  async function popResets() {
    const p = pop('Password reset requests', { go: ['Open Team page to reset', 'team'] });
    const { data, error } = await sb.from('password_reset_requests').select('*').eq('status', 'pending').order('created_at', { ascending: false }).limit(500);
    if (error) { p.error('Could not load: ' + error.message); return; }
    const norm = (x) => String(x || '').replace(/\D/g, '').slice(-10);
    const ppl = (state.profilesInScope || []);
    p.table(['Person', 'Phone', 'Note', 'Asked'], (data || []).map((r) => { const m = ppl.find((x) => norm(x.phone) && norm(x.phone) === norm(r.phone));
      return { text: [r.phone, r.note, m && m.full_name, m && m.employee_id].join(' '),
        cells: [m ? `<b>${esc(m.full_name)}</b><div class="h">${esc(m.employee_id || '')}</div>` : '<span class="h">No account with this number</span>', esc(r.phone || '—'), `<span class="h">${esc(r.note || '')}</span>`, `${esc(dt(r.created_at))}<div class="h">${esc(ago(r.created_at))}</div>`],
        click: () => { p.close(); navigateTo('team'); } }; }), 'No password reset request ✓');
  }
  const KIND = { change: 'Roster change', ojt_add: 'Add OJT', ojt_remove: 'Remove OJT', leave: 'Leave', remove: 'Remove from roster' };
  async function popRoster() {
    const sa = isSuperAdmin();
    const p = pop(sa ? 'Roster change requests to approve' : 'My roster change requests waiting', { go: ['Open Roster requests', 'rc_requests'] });
    let q = sb.from('roster_change_requests').select('*').eq('status', 'pending').order('requested_at', { ascending: true }).limit(500);
    if (!sa) q = q.eq('requested_by', state.user.id);
    const { data, error } = await q;
    if (error) { p.error('Could not load: ' + error.message); return; }
    const reg = (id) => { try { return (typeof fhRegName === 'function' && fhRegName(id)) || ''; } catch (_e) { return ''; } };
    p.table(['Rider', 'Kind', 'Asked by', 'Reason'], (data || []).map((r) => ({
      text: [r.rider_name, r.employee_id, r.requested_by_name, r.reason, reg(r.region_id), KIND[r.kind || 'change']].join(' '),
      cells: [`<b>${esc(r.rider_name || '—')}</b><div class="h">${esc(r.employee_id || '')}${reg(r.region_id) ? ' · ' + esc(reg(r.region_id)) : ''}</div>`, esc(KIND[r.kind || 'change'] || r.kind || 'Roster change'),
        `${esc(r.requested_by_name || '—')}<div class="h">${esc(dt(r.requested_at))} · ${esc(ago(r.requested_at))}</div>`, `<span class="h">${esc(String(r.reason || '').slice(0, 140))}</span>`],
      click: () => { p.close(); navigateTo('rc_requests'); }
    })), 'Nothing waiting ✓');
  }
  // ---------------------------------------------------------------- open requests with no handler (v259)
  async function popUnassigned() {
    const p = pop('Open requests with no handler', { go: ['Show them on the Requests page', 'requests'] });
    p.ov.querySelector('[data-go]').onclick = () => { p.close(); try { RQ.h = 'none'; } catch (_e) {} navigateTo('requests'); };
    const { data, error } = await sb.from('requests').select('id, category, status, store_pending, created_at, region_id, description, rider:profiles!rider_id(full_name, employee_id)')
      .is('deleted_at', null).is('assigned_poc_id', null).in('status', ['open', 'in_progress']).order('created_at', { ascending: true }).limit(500);
    if (error) { p.error('Could not load: ' + error.message); return; }
    const reg = (id) => { try { return (typeof fhRegName === 'function' && fhRegName(id)) || ''; } catch (_e) { return ''; } };
    if (isSuperAdmin() && (data || []).length && typeof fhRecheckHandlers === 'function') {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small'; b.textContent = '↻ Re-check handlers';
      b.title = 'Give each one the handler from the routing rules (Settings → Categories / routing)';
      b.onclick = () => { p.close(); navigateTo('requests'); setTimeout(() => fhRecheckHandlers(), 1500); };
      p.ov.querySelector('.fnp-tb').appendChild(b);
    }
    p.table(['Request', 'Rider', 'Region', 'Status', 'Raised'], (data || []).map((r) => ({
      text: [r.category, r.rider && r.rider.full_name, r.rider && r.rider.employee_id, reg(r.region_id), r.id].join(' '),
      cells: [`<b>${esc(r.category || '—')}</b><div class="h">#${esc(r.id)}</div>`, `${esc((r.rider && r.rider.full_name) || '—')}<div class="h">${esc((r.rider && r.rider.employee_id) || '')}</div>`, esc(reg(r.region_id) || '—'),
        `<span class="fnp-st ${esc(r.status)}">${esc(ST[r.status] || r.status)}</span>${r.store_pending ? '<div class="h">⏸ Pending from Store</div>' : ''}`, `${esc(dt(r.created_at))}<div class="h">${esc(ago(r.created_at))}</div>`],
      click: () => { p.close(); try { RQ.h = ''; } catch (_e) {} openRequest(r.id); }
    })), 'Every open request has a handler ✓');
  }
  let uaAt = 0, uaN = 0;
  async function unassignedBtn(main) {
    if (!(typeof isAdmin === 'function' && isAdmin())) return;
    const card = [...main.querySelectorAll('.stat-card')].find((c) => /Open requests/i.test((c.querySelector('.stat-label') || {}).textContent || '')); if (!card) return;
    if (!card.dataset.fnpUa || Date.now() - uaAt > 60000) {   // each new dashboard, then every minute
      card.dataset.fnpUa = '1'; uaAt = Date.now();
      const { count, error } = await sb.from('requests').select('id', { count: 'exact', head: true }).is('deleted_at', null).is('assigned_poc_id', null).in('status', ['open', 'in_progress']);
      if (error) return; uaN = count || 0;
    }
    let b = card.querySelector('.fnp-ua');
    if (!uaN) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'fnp-ua'; b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); popUnassigned(); };
      const lab = card.querySelector('.stat-label'); (lab || card).insertAdjacentElement('afterend', b); }
    const tx = '⚠ ' + uaN + ' unassigned ›'; if (b.textContent !== tx) { b.textContent = tx; b.title = uaN + ' open request(s) have no handler — click to see them'; }
  }

  // ---------------------------------------------------------------- request handlers (category routing) without leaving the page
  async function popHandlers() {
    const p = pop('🧭 Request handlers — who gets each request type', { go: ['Open Settings → Categories', 'settings'] });
    try { p.ov.querySelector('[data-go]').onclick = () => { p.close(); try { settingsTab = 'categories'; } catch (_e) {} navigateTo('settings'); }; } catch (_e) {}
    if (isSuperAdmin() && typeof fhRecheckHandlers === 'function') {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small outline'; b.textContent = '↻ Re-check handlers of open requests';
      b.onclick = () => { p.close(); navigateTo('requests'); setTimeout(() => fhRecheckHandlers(), 1500); };
      p.ov.querySelector('.fnp-tb').appendChild(b);
    }
    const [c, o] = await Promise.all([sb.from('categories').select('*').order('name'), sb.from('category_region_overrides').select('category_id, region_id, role')]);
    if (c.error) { p.error('Could not load: ' + c.error.message); return; }
    const ov = new Map(); (o.data || []).forEach((x) => { if (!ov.has(x.category_id)) ov.set(x.category_id, []); ov.get(x.category_id).push(x); });
    const RL = (r) => r ? ((typeof ROLE_LABEL === 'object' && ROLE_LABEL[r]) || r) : '— No handler';
    const can = typeof isAdmin === 'function' && (isAdmin() || (typeof hasPermission === 'function' && hasPermission('categories_edit')));
    p.table(['Request type', 'Goes to', 'Regions set differently', 'TAT', ''], (c.data || []).map((x) => { const l = ov.get(x.id) || [];
      return { text: [x.name, RL(x.primary_role)].join(' '),
        cells: [`<b>${esc(x.name)}</b>${x.active ? '' : ' <span class="h">(inactive)</span>'}`, esc(RL(x.primary_role)),
          l.length ? `<span class="h">${l.length} region${l.length === 1 ? '' : 's'}: ${esc(l.slice(0, 4).map((y) => { let n = ''; try { n = (typeof fhRegName === 'function' && fhRegName(y.region_id)) || ''; } catch (_e) {} return n + ' → ' + (y.role ? RL(y.role) : 'none'); }).join(', '))}${l.length > 4 ? ' …' : ''}</span>` : '<span class="h">—</span>',
          esc(x.tat_hours ? x.tat_hours + ' h' : '—'), can ? '<button type="button" class="btn small outline" data-e>Edit</button>' : ''],
        bind: (tr) => { const e = tr.querySelector('[data-e]'); if (e) e.onclick = () => editCat(x, p); } }; }), 'No request types yet.');
  }
  // the normal "Edit category" window; after Save we come back here instead of opening Settings
  function editCat(cat, p) {
    if (typeof openCategoryModal !== 'function') { navigateTo('settings'); return; }
    p.close();
    if (!window.__fnpRS && typeof window.renderSettings === 'function') {
      const orig = window.renderSettings; window.__fnpRS = orig;
      window.renderSettings = function () { if (window.__fnpBack && state.view !== 'settings') { window.__fnpBack = 0; popHandlers(); return; } return orig.apply(this, arguments); };
    }
    window.__fnpBack = 1;
    openCategoryModal(cat);
  }

  // ---------------------------------------------------------------- the button bar (chips) and its menu
  const CHIPS = [
    { k: 'mine', l: 'Assigned to me', re: /assigned to me/i, fn: () => popMine() },
    { k: 'accounts', l: 'Accounts waiting', re: /accounts waiting/i, fn: () => popAccounts() },
    { k: 'resets', l: 'Password resets', re: /password reset/i, fn: () => popResets() },
    { k: 'roster', l: 'Roster changes', re: /roster change/i, fn: () => popRoster() },
    { k: 'devices', l: 'Devices', ico: '📱', sel: '.fnp-dev', fn: () => (window.fhDevPop ? window.fhDevPop() : navigateTo('devices')) },
    { k: 'unassigned', l: 'Unassigned requests', ico: '⚠', can: () => typeof isAdmin === 'function' && isAdmin(), n: () => uaN, fn: () => popUnassigned() },
    { k: 'handlers', l: 'Request handlers', ico: '🧭', link: true, can: () => typeof isAdmin === 'function' && isAdmin(), fn: () => popHandlers(), off: true }
  ];
  const prefKey = () => 'fh_needs_chips_' + ((state.user && state.user.id) || '');
  function prefs() { try { return JSON.parse(localStorage.getItem(prefKey()) || '{}') || {}; } catch (_e) { return {}; } }
  function savePrefs(o) { try { localStorage.setItem(prefKey(), JSON.stringify(o)); } catch (_e) {} }
  function avail(card) {   // which buttons this person can have
    return CHIPS.map((c) => {
      let a = null; if (c.re) a = [...card.querySelectorAll(':scope > .fh-need')].find((x) => c.re.test(x.textContent || '')); else if (c.sel) a = card.querySelector(c.sel);
      if ((c.re || c.sel) && !a) return null; if (c.can && !c.can()) return null;
      const n = a ? (parseInt((a.querySelector('.nb') || {}).textContent, 10) || 0) : c.n ? c.n() : null;
      const txt = a && c.re ? ((a.querySelector('.tx') || {}).textContent || '') : '';
      return Object.assign({}, c, { cnt: n, l: /My roster/i.test(txt) ? 'My roster changes' : c.l });
    }).filter(Boolean);
  }
  function shown(c, pr) { return pr[c.k] === undefined ? !c.off : !!pr[c.k]; }
  function menu(card, at) {
    document.querySelectorAll('.fnp-menu').forEach((x) => x.remove());
    const pr = prefs(), list = avail(card);
    const m = document.createElement('div'); m.className = 'fnp-menu';
    m.innerHTML = '<h4>Buttons in Needs my action</h4>' + list.map((c) => `<label><input type="checkbox" data-k="${c.k}" ${shown(c, pr) ? 'checked' : ''}> ${c.ico ? c.ico + ' ' : ''}${esc(c.l)}</label>`).join('') + '<p>Only for you, on this device.</p>';
    document.body.appendChild(m);
    const r = at.getBoundingClientRect(); m.style.top = Math.min(window.innerHeight - m.offsetHeight - 8, r.bottom + 6) + 'px'; m.style.left = Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px';
    m.querySelectorAll('[data-k]').forEach((x) => (x.onchange = () => { const o = prefs(); o[x.dataset.k] = x.checked; savePrefs(o); card.dataset.fnpH = ''; fix(); }));
    setTimeout(() => { const off = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', off, true); } }; document.addEventListener('mousedown', off, true); }, 0);
  }
  function chips(card) {
    card.classList.add('fnp');
    let bar = card.querySelector(':scope > .fnp-bar');
    if (!bar) { bar = document.createElement('div'); bar.className = 'fnp-bar'; card.appendChild(bar); }
    const pr = prefs(), list = avail(card).filter((c) => shown(c, pr));
    const html = list.map((c) => `<button type="button" class="fnp-c${c.link ? ' link' : c.cnt ? ' red' : ''}" data-c="${c.k}" title="${esc(c.l)} — click to open">${c.link && c.ico ? c.ico + ' ' : ''}${c.link ? '' : c.cnt ? '<b>' + c.cnt + '</b> ' : '✓ '}${esc(c.l)} ›</button>`).join('')
      + '<button type="button" class="fnp-c cfg" data-cfg title="Add or remove buttons">⚙ Buttons</button>';
    if (card.dataset.fnpH === html) return;
    card.dataset.fnpH = html; bar.innerHTML = html;
    bar.querySelectorAll('[data-c]').forEach((b) => (b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); const c = CHIPS.find((x) => x.k === b.dataset.c); if (c) c.fn(); }));
    bar.querySelector('[data-cfg]').onclick = (e) => { e.preventDefault(); e.stopPropagation(); menu(card, e.currentTarget); };
  }

  // ---------------------------------------------------------------- dashboard: tidy the card, bind the buttons, move the trend
  function fix() {
    const main = document.getElementById('main-content'); if (!main || state.view !== 'dashboard') return;
    const card = main.querySelector('.fh-needs');
    if (card) chips(card);
    unassignedBtn(main).catch(() => {});
    // Requests trend → part of the "Requests overview" summary (shown / hidden with it)
    const w = main.querySelector('.fhi'), row = main.querySelector('.fh-row');
    if (w && row) {
      if (w.nextElementSibling !== row) w.after(row);
      const off = !!w.querySelector(':scope > .fhi-show');
      if (row.classList.contains('fnp-off') !== off) row.classList.toggle('fnp-off', off);
    }
  }
  let t = 0;
  new MutationObserver(() => { if (!t) t = setTimeout(() => { t = 0; try { fix(); } catch (_e) {} }, 60); }).observe(document.body, { childList: true, subtree: true });
})();
