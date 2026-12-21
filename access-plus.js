/* FieldHub — v187: Access Control, rebuilt (Settings → Access Control). Loaded after app.js; replaces its
   renderPermissionsSettings() and adds a "view only" mode.
   • Every page / settings tab can be given as  Off · View only · Can edit.
       Can edit  = permission "page:<page>"                     (the same key as before, so nothing already given changes)
       View only = "page:<page>" + "page_ro:<page>"              (a page the person already has from their role: "page_ro:<page>" only)
       Settings tabs: "settings:<tab>" (+ "settings_ro:<tab>")
       Fuel Trends: View = ft_trend, Edit = ft_upload · Charging Stations: eb_stations_view / eb_stations_edit
   • View only: the page opens with a "View only" band; Add / Edit / Delete / Save … buttons are hidden and inputs locked.
     This is on the screen. What a person can change in the database still follows their role and the database rules.
   • People list with search and filters, General-user switch, "copy access from …", end dates, actions grouped by area.
   Nothing is stored except the same custom_permissions rows as before. */
(function () {
  'use strict';
  const esc = (s) => escapeHtml(s == null ? '' : String(s));
  const lc = (s) => String(s || '').toLowerCase();
  const todayS = () => new Date().toLocaleDateString('sv-SE');
  const localD = (iso) => (iso ? new Date(iso).toLocaleDateString('sv-SE') : '');
  const showD = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '');

  // ---------------------------------------------------------------- what can be given
  const OWN = (v) => v.startsWith('ft_') || v.startsWith('eb_') || v.startsWith('fr_') || v.startsWith('pos_') || ['dashboard', 'my_pos', 'rc_requests', 'releasenotes'].includes(v);
  function pageGroups() {
    const seen = new Set(); const out = [];
    (typeof NAV_GROUPS !== 'undefined' ? NAV_GROUPS : []).forEach((g) => {
      const items = g.items.filter((v) => NAV_LABEL[v] && !OWN(v)); items.forEach((v) => seen.add(v));
      if (items.length) out.push([g.label || 'Main', items]);
    });
    const rest = Object.keys(NAV_LABEL).filter((v) => !seen.has(v) && !OWN(v)); if (rest.length) out.push(['Other pages', rest]);
    return out;
  }
  const ACT_GROUPS = [['Requests & Tasks', /request|task|circular|knowledge|kb_/i], ['Roster & Team', /roster|team|hotspot|designation|credential|warning|employee/i], ['Regions', /region/i], ['Types & categories', /types|categor/i], ['Expiry & Tools', /expiry|tool/i], ['Field Visits', /field|fv_/i]];
  const actGroup = (k, l) => { for (const [g, re] of ACT_GROUPS) if (re.test(k) || re.test(l)) return g; return 'Other'; };
  const roleViews = (p) => { try { return new Set([...(NAV_BY_ROLE[p.role] || [])]); } catch (_e) { return new Set(); } };

  // ---------------------------------------------------------------- styles
  function css() {
    if (document.getElementById('ac-css')) return;
    const s = document.createElement('style'); s.id = 'ac-css';
    s.textContent = `
    .ac-wrap{display:grid;grid-template-columns:300px minmax(0,1fr);gap:16px;align-items:start}
    @media (max-width:900px){.ac-wrap{grid-template-columns:1fr}}
    .ac-list{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:10px;position:sticky;top:8px;max-height:calc(100vh - 120px);display:flex;flex-direction:column}
    .ac-list input[type=search]{height:38px;border:1px solid #dfe3ee;border-radius:10px;padding:0 10px;font:inherit;font-size:13px;margin-bottom:8px}
    .ac-flt{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px} .ac-flt select{flex:1 1 120px;height:34px}
    .ac-ppl{overflow:auto;flex:1;margin:0 -4px;padding:0 4px}
    .ac-p{all:unset;box-sizing:border-box;display:flex;gap:10px;align-items:center;width:100%;padding:8px;border-radius:10px;cursor:pointer;margin-bottom:2px}
    .ac-p:hover{background:#f3f5fc} .ac-p.on{background:#1E2A6E;color:#fff} .ac-p.on small{color:#c8d0ff}
    .ac-p i{flex:0 0 32px;height:32px;border-radius:50%;display:grid;place-items:center;background:#e8ecfb;color:#1E2A6E;font:700 12px var(--font-display,'Space Grotesk',sans-serif);font-style:normal}
    .ac-p.on i{background:#fff}
    .ac-p span{flex:1;min-width:0} .ac-p b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .ac-p small{font-size:11.5px;color:#6a7397}
    .ac-p em{font-style:normal;font-size:11px;font-weight:700;background:#E0B23B;color:#151C3F;border-radius:99px;padding:1px 7px}
    .ac-ed{min-width:0}
    .ac-head{display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:14px 16px;margin-bottom:12px}
    .ac-head h3{margin:0;font-size:18px} .ac-head .r{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    .ac-gu{display:flex;gap:10px;align-items:flex-start;background:#f6f7fc;border-radius:12px;padding:10px 12px;margin-bottom:12px;font-size:13px}
    .ac-sec{background:#fff;border:1px solid #e3e7f2;border-radius:14px;margin-bottom:12px;overflow:hidden}
    .ac-sec>summary{list-style:none;cursor:pointer;display:flex;gap:10px;align-items:center;padding:12px 16px;font-weight:700;color:#1E2A6E}
    .ac-sec>summary::-webkit-details-marker{display:none} .ac-sec>summary::before{content:"▸";color:#4a5bc2} .ac-sec[open]>summary::before{content:"▾"}
    .ac-sec>summary small{font-weight:600;color:#6a7397}
    .ac-sub{padding:2px 16px 8px;font-size:11px;font-weight:800;letter-spacing:.7px;text-transform:uppercase;color:#8a93bf;background:#fafbff;border-top:1px solid #eef0f6}
    .ac-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:8px 16px;border-top:1px solid #eef0f6}
    .ac-row .n{flex:1 1 200px;font-size:13.5px} .ac-row .n small{display:block;font-size:11.5px;color:#7a819c}
    .ac-seg{display:inline-flex;gap:4px;flex-wrap:wrap}
    html body .ac-seg button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:5px;min-height:30px;padding:5px 12px;border-radius:9px;font-size:12.5px;font-weight:600;color:#3a426a;white-space:nowrap;
      background:#fff;border:1px solid #cfd6ea;box-shadow:0 1px 0 #cfd6ea,0 2px 5px -3px rgba(20,28,80,.25);transition:background .15s,border-color .15s,transform .05s}
    html body .ac-seg button:hover{border-color:#4a5bc2;color:#1E2A6E} html body .ac-seg button:active{transform:translateY(1px)} html body .ac-seg button:focus-visible{outline:2px solid #4a5bc2;outline-offset:1px}
    html body .ac-seg button.on::before{content:"✓";font-weight:800}
    html body .ac-seg button.on[data-l="off"]{background:#eef0f6;color:#4a537a;border-color:#b9c0d4} html body .ac-seg button.on[data-l="view"],html body .ac-seg button.on[data-l="role-view"]{background:#4a5bc2;color:#fff;border-color:#4a5bc2;box-shadow:0 3px 8px -4px rgba(74,91,194,.8)}
    html body .ac-seg button.on[data-l="edit"]{background:#1E2A6E;color:#fff;border-color:#1E2A6E;box-shadow:0 3px 8px -4px rgba(30,42,110,.8)} html body .ac-seg button.on[data-l="role"]{background:#e0f3e6;color:#1f6b3a;border-color:#9fd4b0}
    .ac-until{font-size:12px;color:#7a819c;display:inline-flex;gap:6px;align-items:center} .ac-until input{height:30px;border:1px solid #dfe3ee;border-radius:8px;padding:0 6px;font:inherit;font-size:12px}
    .ac-tag{font-size:11px;font-weight:700;border-radius:99px;padding:1px 8px;background:#e0f3e6;color:#1f6b3a}
    .ac-chk{display:flex!important;gap:12px;align-items:center;flex:1 1 260px;font-size:13.5px;font-weight:400;cursor:pointer;position:relative;min-height:28px;padding:0!important}
    html body .ac-chk input[type=checkbox]{-webkit-appearance:none!important;appearance:none!important;position:relative!important;flex:0 0 38px!important;width:38px!important;height:22px!important;min-height:0!important;margin:0!important;padding:0!important;
      border-radius:99px!important;background:#cfd5e6!important;border:0!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.15)!important;cursor:pointer;transition:background .15s;opacity:1!important;transform:none!important;left:auto!important;top:auto!important}
    html body .ac-chk input[type=checkbox]::before{content:none!important;display:none!important}
    html body .ac-chk input[type=checkbox]::after{content:""!important;position:absolute!important;top:3px!important;left:3px!important;width:16px!important;height:16px!important;border-radius:50%!important;background:#fff!important;box-shadow:0 1px 3px rgba(0,0,0,.3)!important;transition:left .15s;display:block!important}
    html body .ac-chk input[type=checkbox]:checked{background:#1E2A6E!important} html body .ac-chk input[type=checkbox]:checked::after{left:19px!important}
    html body .ac-chk input[type=checkbox]:focus-visible{outline:2px solid #4a5bc2!important;outline-offset:2px}
    .ac-chk .t{flex:1;min-width:0} .ac-chk .st{font-size:11px;font-weight:700;color:#8a93bf;min-width:22px} .ac-chk input:checked ~ .st{color:#1f6b3a}
    .ac-ov{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:14px 16px}
    .ac-ov h3{margin:0 0 2px;font-size:17px} .ac-ovg{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;margin-top:12px}
    .ac-oc{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:6px;border:1px solid #e3e7f2;border-radius:12px;padding:10px 12px;background:#fafbff}
    .ac-oc:hover,.ac-oc:focus-visible{border-color:#4a5bc2;box-shadow:0 0 0 3px rgba(74,91,194,.15)} .ac-oc b{font-size:13.5px;color:#151C3F} .ac-oc small{font-size:11.5px;color:#6a7397}
    .ac-oc .ch{display:flex;flex-wrap:wrap;gap:4px} .ac-oc .ch span{font-size:11px;background:#eef1fb;color:#1E2A6E;border-radius:99px;padding:1px 8px} .ac-oc .ch span.g{background:#E0B23B;color:#151C3F} .ac-oc .ch span.t{background:#fdf0d5;color:#9a6a0a}
    .ac-lh{font-size:10.5px;font-weight:800;letter-spacing:.7px;text-transform:uppercase;color:#8a93bf;padding:8px 8px 4px}
    html.fh-dark .ac-ov{background:#171e46;border-color:#273066} html.fh-dark .ac-oc{background:#0f1538;border-color:#273066} html.fh-dark .ac-oc b{color:#eef1ff} html.fh-dark .ac-oc .ch span{background:#1d2558;color:#c9d2ff}
    html.fh-dark .ac-seg button{background:#0f1538!important;color:#c3cae8!important;border-color:#36408a!important;box-shadow:none!important} html.fh-dark .ac-seg button.on[data-l="edit"]{background:#E0B23B!important;color:#151C3F!important;border-color:#E0B23B!important}
    html.fh-dark .ac-seg button.on[data-l="view"],html.fh-dark .ac-seg button.on[data-l="role-view"]{background:#4a5bc2!important;color:#fff!important;border-color:#4a5bc2!important} html.fh-dark .ac-seg button.on[data-l="off"]{background:#273066!important;color:#fff!important}
    html.fh-dark .ac-seg button.on[data-l="role"]{background:#173d2b!important;color:#7ee2a8!important;border-color:#2b6a48!important}
    html.fh-dark .ac-chk input[type=checkbox]{background:#36408a!important} html.fh-dark .ac-chk input[type=checkbox]:checked{background:#E0B23B!important}
    .ac-bar{position:sticky;bottom:0;display:flex;gap:10px;align-items:center;background:rgba(255,255,255,.92);backdrop-filter:blur(8px);border:1px solid #e3e7f2;border-radius:14px;padding:10px 14px;margin-top:6px;z-index:2}
    .ac-sum{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px} .ac-sum span{font-size:11.5px;background:#eef1fb;color:#1E2A6E;border-radius:99px;padding:2px 9px}
    .fh-ro-band{display:flex;gap:10px;align-items:center;background:#fff7e0;border:1px solid #f0d58a;color:#7a5200;border-radius:12px;padding:8px 14px;margin:0 0 12px;font-size:13px;font-weight:600}
    body.fh-ro .fh-ro-hide{display:none!important}
    html.fh-dark .ac-list,html.fh-dark .ac-head,html.fh-dark .ac-sec{background:#171e46;border-color:#273066} html.fh-dark .ac-p:hover{background:#1d2558} html.fh-dark .ac-p i{background:#273066;color:#c9d2ff}
    html.fh-dark .ac-p.on{background:#E0B23B;color:#151C3F} html.fh-dark .ac-p.on small{color:#3a2f0c}
    html.fh-dark .ac-gu,html.fh-dark .ac-sub{background:#0f1538;color:#c3cae8} html.fh-dark .ac-row,html.fh-dark .ac-sub{border-color:#273066} html.fh-dark .ac-sec>summary{color:#c9d2ff}

    html.fh-dark .ac-bar{background:rgba(23,30,70,.92);border-color:#273066} html.fh-dark .ac-sum span{background:#1d2558;color:#c9d2ff}
    html.fh-dark .ac-list input[type=search],html.fh-dark .ac-until input{background:#0f1538;border-color:#273066;color:#e8ecff}
    html.fh-dark .fh-ro-band{background:#3a2f0c;border-color:#7a5f1c;color:#ffd77a}`;
    document.head.appendChild(s);
  }

  // ---------------------------------------------------------------- the page
  window.renderPermissionsSettings = async function (body) {
    css();
    await loadScopedProfiles();
    sb.rpc('fh_purge_expired_perms').then(() => {}, () => {});
    const people = state.profilesInScope.filter((p) => p.role !== 'super_admin' && p.status === 'active').sort((a, b) => String(a.full_name).localeCompare(b.full_name));
    const { data: allG } = await sb.from('custom_permissions').select('profile_id, permission_key, expires_at');
    const live = (g) => !g.expires_at || new Date(g.expires_at) > new Date();
    const by = new Map(); (allG || []).filter(live).forEach((g) => { if (!by.has(g.profile_id)) by.set(g.profile_id, []); by.get(g.profile_id).push(g); });
    const F = { q: '', role: '', only: '' };
    body.innerHTML = `<p class="hint" style="margin:0 0 12px">Give any page or settings tab as <b>View only</b> or <b>Can edit</b>, and switch actions on or off. Add an end date to make it temporary. <b>View only</b> hides the Add / Edit / Delete buttons on that page; what the person can really change in the database still follows their role.</p>
      <div class="ac-wrap"><div class="ac-list"><input type="search" id="ac-q" placeholder="Search name or Employee ID…">
        <div class="ac-flt"><select id="ac-role" class="fh-nopill"><option value="">All roles</option>${Object.keys(ROLE_LABEL).filter((r) => r !== 'super_admin').map((r) => `<option value="${r}">${esc(ROLE_LABEL[r])}</option>`).join('')}<option value="__gen">General users</option></select>
          <select id="ac-only" class="fh-nopill"><option value="">Everyone</option><option value="x">With extra access</option></select></div>
        <div class="ac-ppl" id="ac-ppl"></div></div>
        <div class="ac-ed" id="ac-ed"><div class="ac-head"><div><h3>Choose a person</h3><div class="hint" style="margin:2px 0 0">Pick someone on the left to see and change their access.</div></div></div></div></div>`;
    const ppl = body.querySelector('#ac-ppl');
    const isGen = (id) => (by.get(id) || []).some((g) => g.permission_key === 'viewer_only');
    // the extra access of one person, as short names (pages / settings / actions)
    const actName = (k) => { const a = (typeof GRANTABLE_PERMISSIONS !== 'undefined' ? GRANTABLE_PERMISSIONS : []).find((x) => x[0] === k); return a ? a[1] : null; };
    const setName = (k) => { const a = (typeof SETTINGS_TAB_LABELS !== 'undefined' ? SETTINGS_TAB_LABELS : []).find((x) => x[0] === k); return a ? a[1] : k; };
    const items = (id) => {
      const ks = new Set((by.get(id) || []).map((g) => g.permission_key)); const out = [];
      ks.forEach((k) => {
        let m;
        if ((m = /^page_off:(.+)$/.exec(k))) { out.push('⛔ ' + (NAV_LABEL[m[1]] || m[1]) + ' (turned off)'); return; }
        if ((m = /^page:(.+)$/.exec(k))) out.push((ks.has('page_ro:' + m[1]) ? '👁 ' : '✎ ') + (NAV_LABEL[m[1]] || m[1]));
        else if ((m = /^page_ro:(.+)$/.exec(k))) { if (!ks.has('page:' + m[1])) out.push('👁 ' + (NAV_LABEL[m[1]] || m[1]) + ' (view only)'); }
        else if ((m = /^settings:(.+)$/.exec(k))) out.push((ks.has('settings_ro:' + m[1]) ? '👁 ' : '✎ ') + 'Settings: ' + setName(m[1]));
        else if (/^settings_ro:/.test(k) || k === 'viewer_only') { /* shown with its pair / as a tag */ }
        else if (k === 'ft_upload') out.push('✎ Fuel Trends'); else if (k === 'ft_trend') { if (!ks.has('ft_upload')) out.push('👁 Fuel Trends'); }
        else if (k === 'eb_stations_edit') out.push('✎ Charging Stations'); else if (k === 'eb_stations_view') { if (!ks.has('eb_stations_edit')) out.push('👁 Charging Stations'); }
        else out.push('⚡ ' + String(actName(k) || k).split(' — ')[0] + (actName(k) && / — /.test(actName(k)) ? ' — ' + actName(k).split(' — ')[1] : ''));
      });
      return out.sort();
    };
    const soonest = (id) => (by.get(id) || []).map((g) => g.expires_at).filter(Boolean).sort()[0];
    const hasExtra = (id) => (by.get(id) || []).length > 0;
    let cur = null;
    const overview = () => {
      const ed = body.querySelector('#ac-ed'); const xs = people.filter((p) => hasExtra(p.id));
      ed.innerHTML = `<div class="ac-ov"><h3>People with extra access (${xs.length})</h3><div class="hint" style="margin:0">Click a person to see or change. Pick anyone on the left to give new access.</div>
        ${xs.length ? `<div class="ac-ovg">${xs.map((p) => { const it = items(p.id); const s0 = soonest(p.id);
          return `<button type="button" class="ac-oc" data-id="${p.id}"><div><b>${esc(p.full_name)}</b><br><small>${esc(ROLE_LABEL[p.role] || p.role)}${p.employee_id ? ' · ' + esc(p.employee_id) : ''}</small></div>
            <div class="ch">${isGen(p.id) ? '<span class="g">General user</span>' : ''}${it.slice(0, 6).map((x) => `<span>${esc(x)}</span>`).join('')}${it.length > 6 ? `<span>+${it.length - 6} more</span>` : ''}${s0 ? `<span class="t">⏳ ends ${esc(showD(s0))}</span>` : ''}</div></button>`; }).join('')}</div>`
          : '<p class="hint" style="margin-top:12px">Nobody has extra access yet.</p>'}</div>`;
      ed.querySelectorAll('.ac-oc').forEach((b) => { b.onclick = () => { cur = b.dataset.id; drawList(); edit(b.dataset.id); }; });
    };
    const drawList = () => {
      const q = lc(F.q);
      const list = people.filter((p) => (!q || lc(p.full_name).includes(q) || lc(p.employee_id).includes(q)) && (!F.role || (F.role === '__gen' ? isGen(p.id) : p.role === F.role)) && (!F.only || (by.get(p.id) || []).length));
      const btn = (p) => { const n = items(p.id).length;
        return `<button type="button" class="ac-p ${cur === p.id ? 'on' : ''}" data-id="${p.id}"><i>${esc((p.full_name || '?').split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase())}</i><span><b>${esc(p.full_name)}</b><small>${isGen(p.id) ? 'General user' : esc(ROLE_LABEL[p.role] || p.role)}${p.employee_id ? ' · ' + esc(p.employee_id) : ''}</small></span>${n ? `<em title="${n} extra">${n}</em>` : isGen(p.id) ? '<em>GU</em>' : ''}</button>`; };
      const xs = list.filter((p) => hasExtra(p.id)), rest = list.filter((p) => !hasExtra(p.id));
      ppl.innerHTML = list.length ? (xs.length ? `<div class="ac-lh">With extra access (${xs.length})</div>${xs.map(btn).join('')}` : '') + (rest.length && !F.only ? `<div class="ac-lh">${xs.length ? 'Everyone else' : 'People'} (${rest.length})</div>${rest.slice(0, 400).map(btn).join('')}` : '')
        : '<p class="hint" style="padding:8px">Nobody matches.</p>';
      ppl.querySelectorAll('.ac-p').forEach((b) => { b.onclick = () => { cur = b.dataset.id; drawList(); edit(b.dataset.id); }; });
    };
    body.querySelector('#ac-q').oninput = (e) => { F.q = e.target.value; drawList(); };
    body.querySelector('#ac-role').onchange = (e) => { F.role = e.target.value; drawList(); };
    body.querySelector('#ac-only').onchange = (e) => { F.only = e.target.value; drawList(); };
    drawList(); overview();

    async function edit(pid) {
      const p = people.find((x) => x.id === pid); if (!p) return;
      const ed = body.querySelector('#ac-ed');
      const { data: gs } = await sb.from('custom_permissions').select('permission_key, expires_at').eq('profile_id', pid);
      const orig = new Map((gs || []).filter(live).map((g) => [g.permission_key, localD(g.expires_at)]));
      const has = (k) => orig.has(k);
      const rv = roleViews(p);
      // one row = one control. level → keys
      const rows = [];
      pageGroups().forEach(([g, items]) => items.forEach((v) => {
        const inRole = rv.has(v);
        rows.push({ id: 'p:' + v, grp: 'Pages', sub: g, label: NAV_LABEL[v], inRole,
          // v202: a page someone has from his role can also be switched OFF for him ("page_off:<page>")
          levels: inRole ? [['role', 'As their role'], ['role-view', 'View only'], ['role-off', 'Off for this person']] : [['off', 'Off'], ['view', 'View only'], ['edit', 'Can edit']],
          keys: { off: [], view: ['page:' + v, 'page_ro:' + v], edit: ['page:' + v], role: [], 'role-view': ['page_ro:' + v], 'role-off': ['page_off:' + v] },
          cur: inRole ? (has('page_off:' + v) ? 'role-off' : has('page_ro:' + v) ? 'role-view' : 'role') : has('page:' + v) ? (has('page_ro:' + v) ? 'view' : 'edit') : 'off' });
      }));
      rows.push({ id: 'ft', grp: 'Pages', sub: 'Fuel Trends', label: 'Fuel Trends', note: 'View = trends only · Edit = upload, edit saved data, limits & Rs/KM', levels: [['off', 'Off'], ['view', 'View only'], ['edit', 'Can edit']], keys: { off: [], view: ['ft_trend'], edit: ['ft_trend', 'ft_upload'] }, cur: has('ft_upload') ? 'edit' : has('ft_trend') ? 'view' : 'off' });
      rows.push({ id: 'st', grp: 'Pages', sub: 'E-Bike Project', label: 'Charging Stations', note: 'The other e-bike pages are given in E-Bike Access & Settings', levels: [['off', 'Off'], ['view', 'View only'], ['edit', 'Can edit']], keys: { off: [], view: ['eb_stations_view'], edit: ['eb_stations_edit'] }, cur: has('eb_stations_edit') ? 'edit' : has('eb_stations_view') ? 'view' : 'off' });
      (typeof SETTINGS_TAB_LABELS !== 'undefined' ? SETTINGS_TAB_LABELS : []).forEach(([k, l]) => rows.push({ id: 's:' + k, grp: 'Settings tabs', sub: '', label: l, levels: [['off', 'Off'], ['view', 'View only'], ['edit', 'Can edit']], keys: { off: [], view: ['settings:' + k, 'settings_ro:' + k], edit: ['settings:' + k] }, cur: has('settings:' + k) ? (has('settings_ro:' + k) ? 'view' : 'edit') : 'off' }));
      const acts = (typeof GRANTABLE_PERMISSIONS !== 'undefined' ? GRANTABLE_PERMISSIONS : []).filter(([k]) => k !== 'viewer_only');
      const known = new Set(['viewer_only', ...acts.map((a) => a[0])]); rows.forEach((r) => Object.values(r.keys).flat().forEach((k) => known.add(k)));
      const extras = [...orig.keys()].filter((k) => !known.has(k));
      const st = { lv: new Map(rows.map((r) => [r.id, r.cur])), act: new Map(acts.map(([k]) => [k, has(k)])), until: new Map(), gen: has('viewer_only') };
      rows.forEach((r) => { const ks = r.keys[r.cur] || []; const d = ks.map((k) => orig.get(k)).find(Boolean); if (d) st.until.set(r.id, d); });
      acts.forEach(([k]) => { if (orig.get(k)) st.until.set('a:' + k, orig.get(k)); });
      const today = todayS();
      const untilBox = (id, on) => `<span class="ac-until" data-u="${esc(id)}" style="${on ? '' : 'display:none'}">until <input type="date" min="${today}" value="${esc(st.until.get(id) || '')}" data-ud="${esc(id)}"></span>`;
      const segRow = (r) => `<div class="ac-row" data-row="${esc(r.id)}"><div class="n">${esc(r.label)}${r.inRole ? ' <span class="ac-tag">in their role</span>' : ''}${r.note ? `<small>${esc(r.note)}</small>` : ''}</div>
        <div class="ac-seg">${r.levels.map(([l, t]) => `<button type="button" data-l="${l}" class="${st.lv.get(r.id) === l ? 'on' : ''}">${t}</button>`).join('')}</div>${untilBox(r.id, !['off', 'role'].includes(st.lv.get(r.id)))}</div>`;
      const sec = (title, inner, open, cnt) => `<details class="ac-sec" ${open ? 'open' : ''}><summary>${title} <small>${cnt}</small></summary>${inner}</details>`;
      const pageRows = rows.filter((r) => r.grp === 'Pages'); const setRows = rows.filter((r) => r.grp === 'Settings tabs');
      const subs = [...new Set(pageRows.map((r) => r.sub))];
      const aGroups = {}; acts.forEach(([k, l]) => { (aGroups[actGroup(k, l)] = aGroups[actGroup(k, l)] || []).push([k, l]); });
      const cntOn = (list) => list.filter((r) => !['off', 'role'].includes(st.lv.get(r.id))).length;
      ed.innerHTML = `<div class="ac-head"><div><h3>${esc(p.full_name)}</h3><div class="hint" style="margin:2px 0 0">${esc(ROLE_LABEL[p.role] || p.role)}${p.employee_id ? ' · ' + esc(p.employee_id) : ''}</div></div>
          <div class="r"><select id="ac-copy" class="fh-nopill" style="height:34px;max-width:220px"><option value="">Copy access from…</option>${[...by.keys()].filter((id) => id !== pid).map((id) => people.find((x) => x.id === id)).filter(Boolean).map((x) => `<option value="${x.id}">${esc(x.full_name)}</option>`).join('')}</select>
            <button type="button" class="btn small outline" id="ac-none">Remove all extra access</button><button type="button" class="btn small outline" id="ac-ovb" title="List of everyone with extra access">☰ All with extra access</button></div></div>
        <label class="ac-gu"><input type="checkbox" id="ac-gen" ${st.gen ? 'checked' : ''} style="width:auto;height:auto;margin-top:3px"><span><b>General user</b> — hide all the normal menus of their role; they see only the pages given here. (For a boss or an outside person who only needs a few pages. A General user has no region.)</span></label>
        <div class="ac-sum" id="ac-sum"></div>
        ${sec('Pages', subs.map((g) => `<div class="ac-sub">${esc(g)}</div>${pageRows.filter((r) => r.sub === g).map(segRow).join('')}`).join(''), true, `${cntOn(pageRows)} given`)}
        ${sec('Settings tabs', setRows.map(segRow).join(''), cntOn(setRows) > 0, `${cntOn(setRows)} given`)}
        ${sec('Actions', `<div class="ac-row"><input type="search" id="ac-aq" placeholder="Search actions…" style="flex:1;height:34px;border:1px solid #dfe3ee;border-radius:9px;padding:0 10px"></div>` + Object.keys(aGroups).map((g) => `<div class="ac-sub">${esc(g)}</div>${aGroups[g].map(([k, l]) => `<div class="ac-row" data-act="${esc(k)}"><label class="ac-chk"><input type="checkbox" role="switch" data-tick="1" data-ak="${esc(k)}" ${st.act.get(k) ? 'checked' : ''}><span class="st">${st.act.get(k) ? 'ON' : 'OFF'}</span><span class="t">${esc(l)}</span></label>${untilBox('a:' + k, st.act.get(k))}</div>`).join('')}`).join(''), [...st.act.values()].some(Boolean), `${[...st.act.values()].filter(Boolean).length} on`)}
        ${extras.length ? `<p class="hint">Also kept (given elsewhere): ${extras.map((k) => esc(k)).join(', ')}</p>` : ''}
        <div class="ac-bar"><button class="btn-primary" id="ac-save" type="button" style="width:auto;padding:9px 22px;margin:0">Save access</button><span class="hint" id="ac-st" style="margin:0"></span></div>`;
      const summary = () => {
        const out = []; rows.forEach((r) => { const l = st.lv.get(r.id); if (l === 'view' || l === 'role-view') out.push('👁 ' + r.label); else if (l === 'edit') out.push('✎ ' + r.label); });
        [...st.act.entries()].filter(([, v]) => v).forEach(([k]) => out.push('⚡ ' + ((acts.find((a) => a[0] === k) || [])[1] || k).split(' — ')[0]));
        ed.querySelector('#ac-sum').innerHTML = (st.gen ? '<span style="background:#E0B23B;color:#151C3F">General user</span>' : '') + (out.length ? out.slice(0, 40).map((x) => `<span>${esc(x)}</span>`).join('') + (out.length > 40 ? `<span>+${out.length - 40} more</span>` : '') : '<span>No extra access</span>');
      };
      summary();
      ed.querySelectorAll('.ac-row[data-row]').forEach((row) => row.querySelectorAll('.ac-seg button').forEach((b) => { b.onclick = () => {
        st.lv.set(row.dataset.row, b.dataset.l); row.querySelectorAll('.ac-seg button').forEach((x) => x.classList.toggle('on', x === b));
        const u = row.querySelector('[data-u]'); if (u) u.style.display = ['off', 'role'].includes(b.dataset.l) ? 'none' : ''; summary(); }; }));
      ed.querySelectorAll('[data-ak]').forEach((c) => { c.onchange = () => { st.act.set(c.dataset.ak, c.checked); const sx = c.parentNode.querySelector('.st'); if (sx) sx.textContent = c.checked ? 'ON' : 'OFF'; const u = ed.querySelector(`[data-u="a:${CSS.escape(c.dataset.ak)}"]`); if (u) u.style.display = c.checked ? '' : 'none'; summary(); }; });
      ed.querySelectorAll('[data-ud]').forEach((i) => { i.onchange = () => st.until.set(i.dataset.ud, i.value); });
      ed.querySelector('#ac-gen').onchange = (e) => { st.gen = e.target.checked; summary(); };
      ed.querySelector('#ac-aq').oninput = (e) => { const q = lc(e.target.value); ed.querySelectorAll('.ac-row[data-act]').forEach((r) => { r.style.display = !q || lc(r.textContent).includes(q) ? '' : 'none'; }); };
      ed.querySelector('#ac-ovb').onclick = () => { cur = null; drawList(); overview(); };
      ed.querySelector('#ac-none').onclick = () => { rows.forEach((r) => st.lv.set(r.id, r.inRole ? 'role' : 'off')); st.act.forEach((_, k) => st.act.set(k, false)); st.gen = false; redraw(); };
      ed.querySelector('#ac-copy').onchange = async (e) => {
        const from = e.target.value; if (!from) return;
        const src = new Set((by.get(from) || []).map((g) => g.permission_key));
        rows.forEach((r) => { const pick = [...r.levels].reverse().map(([l]) => l).find((l) => (r.keys[l] || []).length && r.keys[l].every((k) => src.has(k))); st.lv.set(r.id, pick || (r.inRole ? 'role' : 'off')); });
        st.act.forEach((_, k) => st.act.set(k, src.has(k))); st.gen = src.has('viewer_only');
        toast('Copied — check and press Save'); redraw();
      };
      // redraw keeps the unsaved choices
      const redraw = () => paint();
      const paint = () => {
        ed.querySelectorAll('.ac-row[data-row]').forEach((row) => { const l = st.lv.get(row.dataset.row); row.querySelectorAll('.ac-seg button').forEach((x) => x.classList.toggle('on', x.dataset.l === l)); const u = row.querySelector('[data-u]'); if (u) u.style.display = ['off', 'role'].includes(l) ? 'none' : ''; });
        ed.querySelectorAll('[data-ak]').forEach((c) => { c.checked = !!st.act.get(c.dataset.ak); const sx = c.parentNode.querySelector('.st'); if (sx) sx.textContent = c.checked ? 'ON' : 'OFF'; const u = ed.querySelector(`[data-u="a:${CSS.escape(c.dataset.ak)}"]`); if (u) u.style.display = c.checked ? '' : 'none'; });
        ed.querySelector('#ac-gen').checked = st.gen; summary();
      };
      ed.querySelector('#ac-save').onclick = async () => {
        const stEl = ed.querySelector('#ac-st'); stEl.textContent = 'Saving…';
        const want = new Map();   // key → date
        rows.forEach((r) => (r.keys[st.lv.get(r.id)] || []).forEach((k) => want.set(k, st.until.get(r.id) || '')));
        st.act.forEach((v, k) => { if (v) want.set(k, st.until.get('a:' + k) || ''); });
        if (st.gen) want.set('viewer_only', '');
        extras.forEach((k) => want.set(k, orig.get(k) || ''));
        for (const [k, d] of want) if (d && d < today) { stEl.textContent = ''; toast('An end date is in the past'); return; }
        const removed = [...orig.keys()].filter((k) => !want.has(k));
        const changed = [...want.keys()].filter((k) => orig.has(k) && orig.get(k) !== want.get(k));
        const added = [...want.keys()].filter((k) => !orig.has(k));
        let e2 = null;
        if (removed.length || changed.length) { const r = await sb.from('custom_permissions').delete().eq('profile_id', pid).in('permission_key', [...removed, ...changed]); if (r.error) e2 = r.error; }
        if (!e2 && (added.length || changed.length)) { const r = await sb.from('custom_permissions').insert([...added, ...changed].map((k) => ({ profile_id: pid, permission_key: k, granted_by: state.user.id, expires_at: want.get(k) ? new Date(want.get(k) + 'T23:59:59').toISOString() : null }))); if (r.error) e2 = r.error; }
        if (e2) { stEl.textContent = ''; toast('Could not save: ' + e2.message); return; }
        stEl.textContent = 'Saved ✓'; toast('Access saved — the person sees it after their next page change');
        const { data } = await sb.from('custom_permissions').select('profile_id, permission_key, expires_at').eq('profile_id', pid);
        by.set(pid, (data || []).filter(live)); drawList(); edit(pid);
      };
    }
  };

  // ---------------------------------------------------------------- view-only mode on pages
  const EDIT = /(^|\s)(\+|✎|✕|🗑)|\b(add|new|edit|delete|remove|save|approve|reject|issue|take back|resolve|upload|assign|re-?assign|mark|revert|bulk|import|close|reopen|move|apply|deactivate|activate|disable|enable|reset|create|send|withdraw|stop|allow|archive|restore|duplicate|request|record|report a|give|change|update|set up|customi[sz]e|confirm|transfer|retire|cancel)\b/i;
  const SAFE = /\b(download|export|excel|csv|pdf|print|view|details|filter|clear|show|hide|search|history|log|refresh|back|next|previous|more|less|summary|sort|map|open|copy key)\b|[›‹]/i;
  function activeTab() { const b = document.querySelector('#main-content [data-settings-tab]:not(.outline)'); return b ? b.dataset.settingsTab : ''; }
  function isRO() {
    try {
      if (!state || !state.profile || isSuperAdmin()) return false;
      const v = state.view;
      if (v === 'settings') { const t = activeTab(); return !!t && hasPermission('settings_ro:' + t); }
      return hasPermission('page_ro:' + v);
    } catch (_e) { return false; }
  }
  function hideIn(root, all) {
    root.querySelectorAll('button, a.btn, a.fv-btn, [role=button]').forEach((b) => {
      if (b.closest('.fh-ro-band, .ac-wrap, .nav-link, .fhi-fbar, .rc-tabs, .eb-tabs, .fhi-tog, .fh-set-nav')) return;
      if (b.dataset.settingsTab) return;
      const t = (b.textContent || '') + ' ' + (b.getAttribute('title') || '') + ' ' + (b.getAttribute('aria-label') || '');
      const attrs = [...b.attributes].map((a) => a.name).join(' ');
      const editish = EDIT.test(t) || /data-(edit|del|delete|remove|approve|reject|ap|rj|wd|a|f|se|sd|xe|xd|ce|ae|ad|tg|qr|rs|revert|toggle|resolve)\b/.test(attrs) || (all && (b.type === 'submit' || b.classList.contains('btn-primary')));
      if (editish && !(SAFE.test(t) && !/\b(add|new|delete|remove|save|approve|issue)\b/i.test(t))) b.classList.add('fh-ro-hide');
    });
  }
  function apply() {
    const ro = isRO();
    document.body.classList.toggle('fh-ro', ro);
    const main = document.getElementById('main-content'); if (!main) return;
    const band = main.querySelector(':scope > .fh-ro-band');
    if (!ro) { if (band) band.remove(); document.querySelectorAll('.fh-ro-hide').forEach((x) => x.classList.remove('fh-ro-hide')); return; }
    css();
    if (!band) { const b = document.createElement('div'); b.className = 'fh-ro-band'; b.innerHTML = '👁 View only — you can look and download, but not change anything on this page.'; main.prepend(b); }
    hideIn(document.getElementById('topbar-actions') || document.createElement('div'), true);
    hideIn(main, false);
    main.querySelectorAll('table input:not([type=search]):not([type=checkbox][data-select]), table select, table textarea, [contenteditable=true]').forEach((i) => { if (!i.closest('.fhi-fbar')) { i.disabled = true; if (i.isContentEditable) i.setAttribute('contenteditable', 'false'); } });
    document.querySelectorAll('.modal-overlay .modal, .modal').forEach((m) => { if (m.dataset.fhRo) return; if (m.querySelector('form')) { m.dataset.fhRo = '1'; m.querySelectorAll('input:not([type=search]), select, textarea').forEach((i) => { i.disabled = true; }); hideIn(m, true); } });
  }
  let t = 0;
  const run = () => { if (t) return; t = setTimeout(() => { t = 0; try { apply(); } catch (_e) { /* screen only */ } }, 120); };
  const start = () => { new MutationObserver(run).observe(document.body, { childList: true, subtree: true }); run(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
