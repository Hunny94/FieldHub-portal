// device.js — v256 (30 Dec 2026): FIX — the device was never registered (looked for window.sb, but sb is not on window),
//   so every locked person was refused. Now: registers on start, retries, re-checks when the app comes back, real phone
//   model in Chrome, "Check again" on the refusal pop-up, and Devices waiting shown in Needs my action (Super Admin).
// device.js — v254 (29 Dec 2026) — 📱 Device lock for sensitive work (needs migration_124)
//  * Every phone / browser gets a hidden ID (saved in this browser / app). After sign-in the portal tells the database
//    which device this sign-in uses (fh_device_hello). The database then refuses SENSITIVE saves (the actions the
//    Super Admin switched on) from a device that is not approved for that login. Viewing is never blocked.
//  * The app and the browser of the same phone (same model + screen) count as one phone.
//  * Super Admin page "Devices" (Admin menu): who is locked (all / role / designation / region / city / chosen people),
//    how many phones / computers per person, which actions are sensitive, and every device with Approve / Block / Remove.
//  * A locked person on a device that is not approved sees a red strip; a refused save shows a clear message.
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const isSA = () => { try { return typeof isSuperAdmin === 'function' && state && state.profile && isSuperAdmin(); } catch (_e) { return false; } };
  const DV = { me: null, said: null, pend: 0 };

  // ---------------------------------------------------------------- this device
  function devId() {
    let id = null; try { id = localStorage.getItem('fh_dev_id'); } catch (_e) {}
    if (!id) { id = 'd-' + (crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); try { localStorage.setItem('fh_dev_id', id); } catch (_e) {} }
    return id;
  }
  function about() {
    const ua = navigator.userAgent || '';
    const and = ua.match(/Android [\d.]+;\s*([^;)]+?)(?:\s+Build|\))/i);
    const model = and ? and[1].trim() : /iPhone/i.test(ua) ? 'iPhone' : /iPad/i.test(ua) ? 'iPad' : /Windows/i.test(ua) ? 'Windows PC' : /Macintosh/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux PC' : 'Device';
    const phone = /Android|iPhone|iPad|Mobile/i.test(ua);
    const sw = Math.round(Math.min(screen.width, screen.height)), sh = Math.round(Math.max(screen.width, screen.height)), dpr = Math.round((window.devicePixelRatio || 1) * 10) / 10;
    const app = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    const pwa = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    const br = app ? 'FieldHub app' : /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    return { fp: [model, phone ? `${sw}x${sh}x${dpr}` : 'pc'].join('|'), label: `${model} · ${br}${pwa && !app ? ' (home-screen app)' : ''}`, kind: phone ? 'phone' : 'computer' };
  }

  const hasSb = () => { try { return typeof sb !== 'undefined' && !!sb && typeof state !== 'undefined' && !!(state && state.user); } catch (_e) { return false; } };
  let realModel = null;
  async function model() {   // Chrome / Edge on Android hide the model in the user agent ("K"); ask for it
    if (realModel !== null) return realModel; realModel = '';
    try { if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) { const v = await navigator.userAgentData.getHighEntropyValues(['model']); realModel = (v && v.model || '').trim(); } } catch (_e) {}
    return realModel;
  }
  async function hello(force) {
    if (!hasSb()) return;
    const key = state.user.id;
    if (!force && DV.said === key) return; DV.said = key;
    const a = about();
    const m = await model();
    if (m && /^(K|Android)\|/.test(a.fp)) { a.fp = m + a.fp.slice(a.fp.indexOf('|')); a.label = a.label.replace(/^(K|Android) ·/, m + ' ·'); }
    try {
      const { data, error } = await sb.rpc('fh_device_hello', { p_device: devId(), p_fp: a.fp, p_label: a.label, p_kind: a.kind });
      if (error) { DV.said = null; DV.me = null; DV.err = String(error.message || error.code || error); try { console.warn('[device] sign-in step failed:', DV.err); } catch (_e) {} return; }   // try again on the next check
      DV.me = data; DV.err = ''; DV.at = Date.now(); strip();
    } catch (e) { DV.said = null; DV.err = String((e && e.message) || e); }
  }
  function strip() {
    const old = document.getElementById('fh-dev-strip'); if (old) old.remove();
    const m = DV.me; if (!m || !m.locked || m.status === 'approved' || isSA()) return;
    const d = document.createElement('div'); d.id = 'fh-dev-strip';
    d.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9998;max-width:min(640px,94vw);background:#b3261e;color:#fff;padding:10px 14px;border-radius:12px;font:600 13px/1.4 system-ui;box-shadow:0 8px 24px rgba(0,0,0,.3);display:flex;gap:10px;align-items:center';
    d.innerHTML = `<span>📱 This ${m.status === 'blocked' ? 'device is <b>blocked</b>' : 'device is <b>not approved</b>'} for your login. You can view, but saving visits, requests, readings etc. is not allowed here. ${m.note ? '(' + esc(m.note) + ') ' : ''}Ask the Super Admin to approve <b>${esc(m.label || 'this device')}</b>.</span><button type="button" style="border:0;background:rgba(255,255,255,.2);color:#fff;border-radius:8px;padding:4px 8px;cursor:pointer">✕</button>`;
    d.querySelector('button').onclick = () => d.remove();
    document.body.appendChild(d);
  }

  // refused saves: show the reason clearly (the database message starts with DEVICE| or TEAMDAY|)
  function wrapToast() {
    if (typeof window.toast !== 'function' || window.toast.__dev) return;
    const orig = window.toast;
    const w = function (msg, ...rest) {
      const t = String(msg == null ? '' : msg);
      if (/DEVICE\|/.test(t)) { const txt = t.split('DEVICE|')[1].replace('Settings → Devices', 'Admin → Devices'); hello(true).then(() => notice('📱 Not saved — device not approved', txt, true)); return; }
      if (/TEAMDAY\|/.test(t)) { notice('🚫 Not saved — one team a day', t.split('TEAMDAY|')[1]); return; }
      return orig.call(this, msg, ...rest);
    };
    w.__dev = true; window.toast = w;
    try { toast = w; } catch (_e) {}   // the global function name used by app.js
  }
  const stTxt = () => DV.me ? 'Status of this device: <b>' + esc(DV.me.status === 'approved' ? 'approved ✓ — please press Save again' : DV.me.status === 'blocked' ? 'blocked' : 'waiting for the Super Admin') + '</b>' + (DV.me.label ? ' · ' + esc(DV.me.label) : '')
    : DV.err ? 'This device could not be registered: <b>' + esc(DV.err.slice(0, 160)) + '</b> — please send this to the Super Admin.' : 'Could not check — please check the internet, close the app fully and open it again.';
  function notice(title, text, check) {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:100001;background:rgba(15,20,50,.45);display:flex;align-items:center;justify-content:center;padding:14px';
    ov.innerHTML = `<div style="background:#fff;color:#1b1f3b;border-radius:16px;max-width:480px;width:100%;padding:18px 20px;border-top:6px solid #b3261e;box-shadow:0 20px 60px rgba(0,0,0,.3);font:14px/1.5 system-ui"><h3 style="margin:0 0 8px;color:#b3261e;font-size:17px">${esc(title)}</h3><p style="margin:0 0 12px">${esc(text || '')}</p>${DV.me && DV.me.label ? `<p style="margin:0 0 12px;font-size:12.5px;color:#5b6290">This device: <b>${esc(DV.me.label)}</b></p>` : ''}<p data-st style="margin:0 0 12px;font-size:12.5px;color:#5b6290">${check ? stTxt() : ''}</p><div style="text-align:right;display:flex;gap:8px;justify-content:flex-end">${check ? '<button type="button" class="btn outline" data-ck>Check again</button>' : ''}<button type="button" class="btn" data-ok>OK</button></div></div>`;
    ov.querySelector('[data-ok]').onclick = () => ov.remove();
    const ck = ov.querySelector('[data-ck]');
    if (ck) ck.onclick = async () => { ck.disabled = true; ck.textContent = 'Checking…'; await hello(true); ck.disabled = false; ck.textContent = 'Check again';
      ov.querySelector('[data-st]').innerHTML = stTxt(); };
    ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
  }

  // ---------------------------------------------------------------- Super Admin page
  try {
    NAV_LABEL.devices = 'Devices';
    const g = NAV_GROUPS.find((x) => x.id === 'g_admin'); if (g && !g.items.includes('devices')) g.items.push('devices');
    if (typeof NAV_ICON_DEFAULT === 'object') NAV_ICON_DEFAULT.devices = 'svg:lock';
  } catch (_e) {}
  window.FH_NAV_HOOKS = window.FH_NAV_HOOKS || [];
  window.FH_NAV_HOOKS.push(() => (isSA() ? ['devices'] : []));
  window.FH_VIEWS = window.FH_VIEWS || {};
  window.FH_VIEWS.devices = (main) => page(main);

  const PG = { tab: 'pending', q: '' };
  async function page(main) {
    if (!isSA()) { main.innerHTML = '<div class="empty-state">This page is for the Super Admin.</div>'; return; }
    const bar = document.getElementById('topbar-actions'); if (bar) bar.innerHTML = '';
    main.innerHTML = '<p class="hint">Loading…</p>';
    let S, A, D, P, DES, SUB, LK;
    try {
      const r = await Promise.all([sb.from('fh_dev_settings').select('*').eq('id', 1).maybeSingle(), sb.from('fh_dev_actions').select('*').order('sort'),
        sb.from('fh_devices').select('*').order('last_seen', { ascending: false }).limit(3000),
        (typeof fvFetchAll === 'function' ? fvFetchAll(() => sb.from('profiles').select('id, full_name, employee_id, role, status, region_id').eq('status', 'active').order('full_name').order('id')).then((data) => ({ data })) : sb.from('profiles').select('id, full_name, employee_id, role, status, region_id').eq('status', 'active').limit(5000)),
        sb.from('designations').select('id, name').order('name'), sb.from('sub_regions').select('id, name, region_id').order('name'), sb.rpc('fh_dev_locked_list')]);
      if (r[0].error) throw r[0].error;
      S = r[0].data || {}; A = r[1].data || []; D = r[2].data || []; P = r[3].data || []; DES = (r[4] && r[4].data) || []; SUB = (r[5] && r[5].data) || []; LK = new Set(((r[6] && r[6].data) || []).map((x) => x.user_id));
    } catch (e) { main.innerHTML = `<div class="card"><b>The device lock is not switched on yet.</b><p class="hint">Please run <b>migration_124.sql</b> in Supabase first.</p><p class="hint">${esc(e.message || e)}</p></div>`; return; }
    const PB = new Map(P.map((p) => [p.id, p]));
    const regs = (typeof fhRegAll === 'function' ? fhRegAll() : state.regions) || [];
    const roles = Object.entries(typeof ROLE_LABEL === 'object' ? ROLE_LABEL : {}).filter(([k]) => k !== 'super_admin');
    const chk = (name, val, on, label) => `<label class="dv-c"><input type="checkbox" data-${name}="${esc(val)}" ${on ? 'checked' : ''}> ${esc(label)}</label>`;
    const pend = D.filter((x) => x.status === 'pending');
    const near = (o, d) => o.last_ip && d.last_ip && o.last_ip === d.last_ip && o.ip_at && d.ip_at && Math.abs(new Date(o.ip_at) - new Date(d.ip_at)) < 12 * 3600e3;
    const lookAll = (d) => D.filter((o) => o.user_id !== d.user_id && o.status === 'approved' && o.fp && o.fp === d.fp && d.kind === 'phone');
    const lookFp = (d) => lookAll(d).filter((o) => near(o, d) || !d.last_ip).map((o) => (PB.get(o.user_id) || {}).full_name || '?');
    const sameModel = (d) => lookAll(d).filter((o) => !(near(o, d) || !d.last_ip)).map((o) => (PB.get(o.user_id) || {}).full_name || '?');
    main.innerHTML = `<style>.dv-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}.dv-c{display:inline-flex;gap:6px;align-items:center;margin:3px 12px 3px 0;font-size:13px}.dv-box{max-height:170px;overflow:auto;border:1px solid #e3e7f2;border-radius:10px;padding:6px 10px}
      .dv-chip{display:inline-flex;gap:4px;align-items:center;background:#eef1fb;border-radius:999px;padding:2px 9px;margin:2px;font-size:12px}.dv-chip button{border:0;background:none;cursor:pointer;color:#b3261e}
      .dv-st{border-radius:999px;padding:2px 9px;font-size:11.5px;font-weight:700}.dv-st.pending{background:#fff3d6;color:#7a5a00}.dv-st.approved{background:#e6f4ea;color:#1e7e34}.dv-st.blocked{background:#fdecea;color:#b3261e}
      html.fh-dark .dv-box{border-color:#2c3672}html.fh-dark .dv-chip{background:#1b2350}</style>
      ${DV.err ? '<div class="card" style="border-left:4px solid #b3261e"><b>⚠ This computer could not be registered:</b> ' + esc(DV.err.slice(0, 200)) + '. Phones of locked people will fail the same way — send this to Claude.</div>' : ''}
      ${DV.me && DV.me.session === false ? '<div class="card" style="border-left:4px solid #b3261e"><b>⚠ This Supabase project does not put a session id in the sign-in token, so devices cannot be checked yet.</b> Nothing is blocked. Tell Claude.</div>' : ''}
      <div class="card"><h3 style="margin-top:0">📱 Device lock — how it works</h3><p class="hint" style="margin:0">Locked people can do the <b>sensitive actions</b> below only from their own approved phone / browser. Viewing works on any device. The first device a locked person uses is approved by itself; another device waits here for you. One device belongs to one person (Aftab's phone can never be approved for Ayesha). The app and the browser of the same phone count as one phone.</p>
        <p style="margin:8px 0 0"><b>${LK.size}</b> active people are locked now · <b>${pend.length}</b> device(s) waiting for you · <b>${D.filter((x) => x.status === 'approved').length}</b> approved.</p></div>
      <div class="dv-g">
        <div class="card"><h3 style="margin-top:0">1 · Who is locked</h3>
          <label class="dv-c" style="font-weight:700"><input type="checkbox" id="dv-all" ${S.lock_all ? 'checked' : ''}> Everyone (except the Super Admin)</label>
          <p class="hint" style="margin:8px 0 2px"><b>By role</b></p><div>${roles.map(([k, l]) => chk('role', k, (S.lock_roles || []).includes(k), k === 'team_lead' ? 'Area Incharge' : l)).join('')}</div>
          ${DES.length ? `<p class="hint" style="margin:8px 0 2px"><b>By designation</b></p><div class="dv-box">${DES.map((x) => chk('des', x.id, (S.lock_designations || []).includes(x.id), x.name)).join('')}</div>` : ''}
          <p class="hint" style="margin:8px 0 2px"><b>By region</b></p><div class="dv-box">${regs.map((x) => chk('reg', x.id, (S.lock_regions || []).includes(x.id), x.name)).join('')}</div>
          <p class="hint" style="margin:8px 0 2px"><b>By city / sub-region</b> (riders on the Roster)</p><div class="dv-box">${SUB.map((x) => chk('sub', x.id, (S.lock_subregions || []).includes(x.id), x.name + ' (' + ((regs.find((g) => g.id === x.region_id) || {}).name || '') + ')')).join('')}</div>
          <p class="hint" style="margin:8px 0 2px"><b>Chosen people</b> — type or paste Employee IDs (comma / new line), or search a name</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap"><input id="dv-uq" list="dv-ul" placeholder="Employee ID or name" style="flex:1;min-width:180px"><datalist id="dv-ul">${P.map((p) => `<option value="${esc(p.employee_id || p.full_name)}">${esc(p.full_name)} · ${esc(p.employee_id || '')}</option>`).join('')}</datalist><button type="button" class="btn small outline" id="dv-uadd">Add</button></div>
          <div id="dv-uc" style="margin-top:6px"></div>
          <p style="margin:10px 0 0"><button type="button" class="btn" id="dv-save">Save who is locked</button></p></div>
        <div class="card"><h3 style="margin-top:0">2 · Devices per person</h3>
          <div class="form-row"><label>Phones per person</label><input type="number" id="dv-mp" min="0" max="5" value="${S.max_phones == null ? 1 : S.max_phones}" style="width:90px"></div>
          <div class="form-row"><label>Computers (browser) per person</label><input type="number" id="dv-mc" min="0" max="5" value="${S.max_computers == null ? 1 : S.max_computers}" style="width:90px"></div>
          <p class="hint">The app and the browser on the same phone count as one phone.</p>
          <p><button type="button" class="btn" id="dv-save2">Save limits</button></p>
          <h3>3 · Sensitive actions</h3><p class="hint" style="margin-top:0">Only these are locked to the person's own device. Switch more on any time.</p>
          <div>${A.map((a) => `<label class="dv-c" style="display:flex"><input type="checkbox" data-act="${esc(a.key)}" ${a.enabled ? 'checked' : ''}> ${esc(a.label)}</label>`).join('')}</div></div>
      </div>
      <div class="card"><h3 style="margin-top:0">4 · Devices</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">${[['pending', 'Waiting (' + pend.length + ')'], ['approved', 'Approved'], ['blocked', 'Blocked'], ['all', 'All']].map(([k, l]) => `<button type="button" class="btn small ${PG.tab === k ? '' : 'outline'}" data-tab="${k}">${l}</button>`).join('')}
          <input id="dv-q" placeholder="🔍 name, Employee ID, device" value="${esc(PG.q)}" style="flex:1;min-width:200px"></div>
        <div id="dv-list"></div></div>`;
    // chosen people chips
    let users = new Set(S.lock_users || []);
    const chips = () => { main.querySelector('#dv-uc').innerHTML = [...users].map((id) => { const p = PB.get(id) || { full_name: '(not active)' }; return `<span class="dv-chip">${esc(p.full_name)} ${esc(p.employee_id || '')}<button type="button" data-urm="${id}" title="Remove">✕</button></span>`; }).join('') || '<span class="hint">No one chosen.</span>';
      main.querySelectorAll('[data-urm]').forEach((b) => (b.onclick = () => { users.delete(b.dataset.urm); chips(); })); };
    chips();
    main.querySelector('#dv-uadd').onclick = () => {
      const raw = main.querySelector('#dv-uq').value; let n = 0, miss = [];
      raw.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean).forEach((t) => { const p = P.find((x) => (x.employee_id || '').toLowerCase() === t.toLowerCase()) || P.find((x) => (x.full_name || '').toLowerCase() === t.toLowerCase()); if (p) { users.add(p.id); n++; } else miss.push(t); });
      main.querySelector('#dv-uq').value = ''; chips(); if (miss.length) say('Not found: ' + miss.join(', ')); else if (n) say(n + ' added');
    };
    main.querySelector('#dv-uq').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); main.querySelector('#dv-uadd').click(); } });
    const vals = (k) => [...main.querySelectorAll(`[data-${k}]:checked`)].map((x) => x.dataset[k]);
    main.querySelector('#dv-save').onclick = async () => {
      const row = { lock_all: main.querySelector('#dv-all').checked, lock_roles: vals('role'), lock_designations: vals('des'), lock_regions: vals('reg'), lock_subregions: vals('sub'), lock_users: [...users], updated_by: state.user.id, updated_at: new Date().toISOString() };
      if (!confirm(row.lock_all ? 'Lock EVERYONE (except the Super Admin) to their own device for the sensitive actions?' : 'Save who is locked?')) return;
      const { error } = await sb.from('fh_dev_settings').update(row).eq('id', 1);
      if (error) { say('Could not save: ' + error.message); return; }
      try { await sb.from('activity_log').insert({ actor_id: state.user.id, action: 'changed the device lock', entity_type: 'settings', entity_label: `all: ${row.lock_all ? 'yes' : 'no'} · roles ${row.lock_roles.length} · designations ${row.lock_designations.length} · regions ${row.lock_regions.length} · cities ${row.lock_subregions.length} · people ${row.lock_users.length}` }); } catch (_e) {}
      say('Saved'); page(main);
    };
    main.querySelector('#dv-save2').onclick = async () => {
      const mp = parseInt(main.querySelector('#dv-mp').value, 10), mc = parseInt(main.querySelector('#dv-mc').value, 10);
      if (!(mp >= 0 && mp <= 5 && mc >= 0 && mc <= 5)) { say('Use 0 to 5'); return; }
      const { error } = await sb.from('fh_dev_settings').update({ max_phones: mp, max_computers: mc, updated_by: state.user.id, updated_at: new Date().toISOString() }).eq('id', 1);
      if (error) { say('Could not save: ' + error.message); return; } say('Saved');
    };
    main.querySelectorAll('[data-act]').forEach((c) => (c.onchange = async () => {
      const { error } = await sb.from('fh_dev_actions').update({ enabled: c.checked }).eq('key', c.dataset.act);
      if (error) { say('Could not save: ' + error.message); c.checked = !c.checked; return; } say((c.checked ? 'Locked: ' : 'Not locked any more: ') + c.parentElement.textContent.trim());
    }));
    // device list
    const list = () => {
      const q = PG.q.trim().toLowerCase();
      const rows = D.filter((d) => (PG.tab === 'all' || d.status === PG.tab)).filter((d) => { if (!q) return true; const p = PB.get(d.user_id) || {}; return [p.full_name, p.employee_id, d.label, d.fp].join(' ').toLowerCase().includes(q); });
      const host = main.querySelector('#dv-list');
      host.innerHTML = rows.length ? `<div style="overflow-x:auto"><table><thead><tr><th>Person</th><th>Device</th><th>Status</th><th>First / last used</th><th></th></tr></thead><tbody>${rows.slice(0, 600).map((d) => { const p = PB.get(d.user_id) || {}; const lk = lookFp(d);
        return `<tr><td><b>${esc(p.full_name || '(not active)')}</b> <span class="hint">${esc(p.employee_id || '')}</span><div class="hint">${esc(p.role === 'team_lead' ? 'Area Incharge' : (ROLE_LABEL && ROLE_LABEL[p.role]) || p.role || '')}${LK.has(d.user_id) ? ' · <b style="color:#b3261e">locked</b>' : ''}</div></td>
          <td>${d.kind === 'computer' ? '💻' : '📱'} ${esc(d.label || '—')}<div class="hint">${esc(d.fp || '')}</div>${d.note ? `<div class="hint">${esc(d.note)}</div>` : ''}${lk.length && d.status !== 'approved' ? `<div style="color:#b3261e;font-size:12px;font-weight:600">⚠ Same model + screen${d.last_ip ? ' and the same internet connection' : ''} as the approved phone of ${esc(lk.join(', '))} — maybe the same phone.</div>` : ''}${d.status !== 'approved' && sameModel(d).length ? `<div class="hint" style="color:#1e7e34">ℹ Same phone model as ${esc(sameModel(d).join(', '))}, but a different internet connection — most likely just the same model.</div>` : ''}</td>
          <td><span class="dv-st ${d.status}">${d.status === 'pending' ? 'Waiting' : d.status === 'approved' ? 'Approved' : 'Blocked'}</span></td>
          <td class="hint">${esc(new Date(d.first_seen).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}<br>${esc(new Date(d.last_seen).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</td>
          <td style="white-space:nowrap">${d.status !== 'approved' ? `<button type="button" class="btn small" data-dv="approve|${d.id}">Approve</button> ` : ''}${d.status !== 'blocked' ? `<button type="button" class="btn small outline" data-dv="block|${d.id}">Block</button> ` : ''}<button type="button" class="btn small outline" data-dv="remove|${d.id}" title="Forget this device (e.g. old phone)">Remove</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="hint">Nothing here.</p>';
      host.querySelectorAll('[data-dv]').forEach((b) => (b.onclick = async () => {
        const [act, id] = b.dataset.dv.split('|'), d = D.find((x) => x.id === id), p = PB.get(d.user_id) || {};
        if (!confirm(`${act === 'approve' ? 'Approve' : act === 'block' ? 'Block' : 'Remove'} “${d.label || 'device'}” for ${p.full_name || 'this person'}?`)) return;
        const { error } = await sb.rpc('fh_device_decide', { p_id: id, p_action: act, p_note: null });
        if (error) { say(error.message); return; }
        try { await sb.from('activity_log').insert({ actor_id: state.user.id, action: act + 'd a device', entity_type: 'settings', entity_label: `${p.full_name || ''} ${p.employee_id || ''} · ${d.label || ''}` }); } catch (_e) {}
        say('Done'); page(main);
      }));
    };
    main.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { PG.tab = b.dataset.tab; page(main); }));
    main.querySelector('#dv-q').oninput = (e) => { PG.q = e.target.value; list(); };
    list();
  }

  // ---------------------------------------------------------------- start
  let t = 0;
  const tick = () => { t = 0; wrapToast(); if (hasSb()) { hello(); needs(); } else if (typeof state !== 'undefined' && state && !state.user) DV.said = null; };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && hasSb() && (!DV.at || Date.now() - DV.at > 60000)) hello(true); });
  setInterval(() => { if (hasSb() && document.visibilityState === 'visible') hello(true); }, 10 * 60000);

  // ---------------------------------------------------------------- Super Admin: "Devices waiting" button in Needs my action (v258) + pop-up
  let needAt = 0;
  async function needs() {
    if (!isSA() || state.view !== 'dashboard') return;
    const card = document.querySelector('#main-content .fh-needs'); if (!card) return;
    card.querySelectorAll('.fh-dev-need').forEach((x) => x.remove());   // old title chip (v257)
    let a = card.querySelector('.fnp-dev');
    if (a && Date.now() - needAt < 60000) return;
    needAt = Date.now();
    const { count, error } = await sb.from('fh_devices').select('id', { count: 'exact', head: true }).eq('status', 'pending');
    if (error) return;   // migration_124 not run
    DV.pend = count || 0;
    a = card.querySelector('.fnp-dev');
    if (!a) {
      a = document.createElement('a'); a.className = 'fh-need fnp-dev'; a.dataset.fnp = '1';
      a.onclick = (e) => { e.preventDefault(); e.stopPropagation(); devPop(); };
      (card.querySelector('.fnp-g') || card).appendChild(a);
    }
    a.title = 'Phones / browsers waiting for your approval — click to see them';
    a.innerHTML = `<span class="nb" style="${DV.pend ? 'background:#FDE7E7;color:#A32D2D' : ''}">${DV.pend || '✓'}</span><span class="tx">Devices waiting for approval</span><span class="ar">›</span>`;
  }
  async function devPop() {
    if (typeof window.fhNeedsPopup !== 'function') { navigateTo('devices'); return; }
    const p = window.fhNeedsPopup('📱 Devices waiting for approval', { go: ['Open Devices page', 'devices'] });
    const [r1, r2] = await Promise.all([sb.from('fh_devices').select('*').eq('status', 'pending').order('first_seen', { ascending: false }).limit(500),
      sb.from('fh_devices').select('id, user_id, fp, kind, last_ip, ip_at').eq('status', 'approved').limit(5000)]);
    if (r1.error) { p.error('Could not load: ' + r1.error.message); return; }
    const W = r1.data || [], A = r2.data || [];
    const ids = [...new Set(W.map((d) => d.user_id).concat(A.filter((o) => W.some((d) => d.fp && o.fp === d.fp)).map((o) => o.user_id)))];
    const P = new Map();
    if (ids.length) { const { data } = await sb.from('profiles').select('id, full_name, employee_id, role').in('id', ids); (data || []).forEach((x) => P.set(x.id, x)); }
    const nm = (id) => (P.get(id) || {}).full_name || '?';
    const near = (o, d) => o.last_ip && d.last_ip && o.last_ip === d.last_ip && o.ip_at && d.ip_at && Math.abs(new Date(o.ip_at) - new Date(d.ip_at)) < 12 * 3600e3;
    const f = (d) => d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
    p.table(['Person', 'Device', 'First / last used', ''], W.map((d) => {
      const pr = P.get(d.user_id) || {}; const lk = A.filter((o) => o.user_id !== d.user_id && o.fp && o.fp === d.fp && d.kind === 'phone');
      const strong = lk.filter((o) => near(o, d) || !d.last_ip).map((o) => nm(o.user_id)), weak = lk.filter((o) => !(near(o, d) || !d.last_ip)).map((o) => nm(o.user_id));
      return { text: [pr.full_name, pr.employee_id, d.label, d.fp].join(' '),
        cells: [`<b>${esc(pr.full_name || '(not active)')}</b><div class="h">${esc(pr.employee_id || '')}</div>`,
          `${d.kind === 'computer' ? '💻' : '📱'} ${esc(d.label || '—')}<div class="h">${esc(d.note || '')}</div>${strong.length ? `<div style="color:#b3261e;font-size:12px;font-weight:600">⚠ Same model + screen${d.last_ip ? ' and same internet' : ''} as the approved phone of ${esc(strong.join(', '))} — maybe the same phone.</div>` : ''}${weak.length ? `<div class="h" style="color:#1e7e34">ℹ Same model as ${esc(weak.join(', '))}, different internet — most likely just the same model.</div>` : ''}`,
          `<span class="h">${esc(f(d.first_seen))}<br>${esc(f(d.last_seen))}</span>`,
          `<span style="white-space:nowrap"><button type="button" class="btn small" data-a="approve">Approve</button> <button type="button" class="btn small outline" data-a="block">Block</button> <button type="button" class="btn small outline" data-a="remove">Remove</button></span>`],
        bind: (tr) => tr.querySelectorAll('[data-a]').forEach((b) => (b.onclick = async () => {
          const act = b.dataset.a;
          if (!confirm(`${act === 'approve' ? 'Approve' : act === 'block' ? 'Block' : 'Remove'} “${d.label || 'device'}” for ${pr.full_name || 'this person'}?`)) return;
          b.disabled = true;
          const { error } = await sb.rpc('fh_device_decide', { p_id: d.id, p_action: act, p_note: null });
          if (error) { b.disabled = false; say(error.message); return; }
          try { await sb.from('activity_log').insert({ actor_id: state.user.id, action: act + 'd a device', entity_type: 'settings', entity_label: `${pr.full_name || ''} ${pr.employee_id || ''} · ${d.label || ''}` }); } catch (_e) {}
          say(act === 'approve' ? 'Approved' : act === 'block' ? 'Blocked' : 'Removed'); needAt = 0; devPop(); needs();
        })) };
    }), 'No device is waiting ✓');
  }
  window.fhDevPop = devPop;
  new MutationObserver(() => { if (!t) t = setTimeout(tick, 400); }).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(tick, 1500);
  window.fhDevice = { id: devId, about, me: () => DV.me };
})();
