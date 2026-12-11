/* FieldHub — v185: E-Bike Project (loaded after app.js; uses its globals sb, state, toast, openModal …). Needs migration_85.sql.
   Pages:  E-Bike Dashboard (executive) · E-Bikes & Issuance · E-Bike Repairs · E-Bike Billing · Savings · E-Bike Access & Settings · My E-Bike
   Who:    Super Admin + Inventory Coordinator manage everything. Courier Supervisor manages courier bikes. Admin reads all.
           Area Incharge / Regional POC / Coordinator read their own regions. Anyone else only with a scope given in
           "E-Bike Access & Settings" (pages, regions, cities, riders / couriers, read or manage). The database enforces the same rules.
   A bike can be issued to a roster rider, to staff not on the roster, to 1 or 2 couriers, or be kept by the office (no login needed).
   Riders who have an e-bike see "My E-Bike" with their existing login and can report a fault.
   Billing: one bill per bike per month (amount + KM). Savings compares it with the fuel cost of the same KM (Rs/km from Fuel Trends,
   or a rate typed in Settings). The database keeps a log of every change. Excel uploads are read in the browser and never stored. */
(function () {
  'use strict';
  const esc = (s) => escapeHtml(s == null ? '' : String(s));
  const fd = (d) => (d ? formatDate(d) : '—');
  const fdt = (d) => (d ? formatDateTime(d) : '—');
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const thisYm = () => today().slice(0, 7);
  const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const ymLabel = (ym) => { if (!ym) return '—'; const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }); };
  const n0 = (x) => Math.round(+x || 0).toLocaleString('en-US');
  const n1 = (x) => (Math.round((+x || 0) * 10) / 10).toLocaleString('en-US');
  const n2 = (x) => (+x || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rs = (x) => 'Rs ' + n0(x);
  const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
  const lc = (s) => String(s || '').trim().toLowerCase();
  const role = () => (state.profile && state.profile.role) || '';
  const full = () => isSuperAdmin() || role() === 'inventory_coordinator';

  const USE = { home_sampling: ['Home Sampling', 'n'], courier: ['Courier', 'a'], other: ['Other', 'x'] };
  const ST = { in_stock: ['In stock', 'g'], issued: ['Issued', 'n'], in_repair: ['In repair', 'a'], retired: ['Retired', 'x'] };
  const FST = { reported: ['Reported', 'a'], at_ho: ['At H/O for repair', 'n'], at_factory: ['Sent to factory', 'n'], repaired: ['Repaired', 'g'], irreparable: ['Could not be repaired', 'r'], cancelled: ['Cancelled', 'x'] };
  const KIND = { rider: 'Roster rider', outside: 'Staff not on roster', courier: 'Courier', pool: 'Kept by office' };
  const FAULTS = ['Battery not charging / low backup', 'Motor problem', 'Brakes', 'Tyre / puncture', 'Lights / indicators', 'Display / meter', 'Accident damage', 'Charger problem', 'Other'];
  const EXP = ['Purchase', 'Repair', 'Registration', 'Insurance', 'Accessories', 'Battery', 'Other'];
  const LOGO = { jbr: 'eb-jbr.png', zyp: 'eb-zyp.png' };
  const PAGES = ['eb_dash', 'eb_bikes', 'eb_faults', 'eb_bills', 'eb_savings'];
  const chip = (map, k) => { const [t, c] = map[k] || [k || '—', 'x']; return `<span class="eb-chip ${c}">${esc(t)}</span>`; };
  const SETUP = '<div class="empty-state"><p>The E-Bike Project is not set up yet.</p><p class="hint">Ask the Super Admin to run <b>migration_85.sql</b> in Supabase (SQL Editor), then reopen this page.</p></div>';
  const missing = (e) => e && /relation|does not exist|schema cache|ebike|fh_eb_/i.test(e.message || '') && !/duplicate|unique/i.test(e.message || '');
  const err = (e) => {
    const m = (e && e.message) || String(e || '');
    if (/ebikes_reg_uq/.test(m)) return 'This registration number is already in the list.';
    if (/ebikes_engine_uq/.test(m)) return 'This engine number is already in the list.';
    if (/ebikes_chassis_uq/.test(m)) return 'This chassis number is already in the list.';
    if (/ebike_issues_one_open/.test(m)) return 'This bike is already issued. Take it back first.';
    if (/ebike_faults_one_open/.test(m)) return 'This bike already has an open fault. Update that one.';
    if (/ebike_bills_uq/.test(m)) return 'A bill for this bike and month is already saved.';
    if (missing(e)) return 'Please run migration_85.sql in Supabase first.';
    if (/row-level security|permission/i.test(m)) return 'You do not have permission for this.';
    return m || 'Something went wrong';
  };
  const regAll = () => (typeof fhRegAll === 'function' ? fhRegAll() : state.regions) || [];
  const regName = (id) => (regAll().find((r) => r.id === id) || {}).name || '';
  const E = { d: null, t: 0, acc: null, mine: [], roster: null, people: null, f: { q: '', st: '', co: '', use: '', reg: '', city: '' }, shown: 200, ftab: 'open', btab: 'entry', bym: ymAdd(thisYm(), -1), rep: { from: ymAdd(thisYm(), -6), to: ymAdd(thisYm(), -1), by: 'month' }, sav: { from: ymAdd(thisYm(), -6), to: ymAdd(thisYm(), -1), by: 'month' } };

  // ---------------------------------------------------------------- who may do what (same rules as the database)
  function inScope(a, b) {
    return (!(a.region_ids || []).length || a.region_ids.includes(b.region_id))
      && (!(a.cities || []).length || a.cities.map(lc).includes(lc(b.city)))
      && (!(a.uses || []).length || a.uses.includes(b.use_for));
  }
  function canWrite(b) {
    if (full()) return true;
    if (E.acc && E.acc.can_manage && inScope(E.acc, b)) return true;
    return role() === 'courier_supervisor' && b.use_for === 'courier';
  }
  // read rule (the database applies the same; this keeps the screens tidy too)
  function canRead(b) {
    if (full() || role() === 'admin' || canWrite(b)) return true;
    if (E.acc && inScope(E.acc, b)) return true;
    if (['team_lead', 'regional_poc', 'coordinator'].includes(role())) return (state.myRegionIds || []).includes(b.region_id);
    return false;
  }
  const canAdd = () => full() || role() === 'courier_supervisor' || !!(E.acc && E.acc.can_manage);
  const anyWrite = () => canAdd();
  const useChoices = () => (full() || (E.acc && E.acc.can_manage && !(E.acc.uses || []).length) ? Object.keys(USE) : role() === 'courier_supervisor' && !(E.acc && E.acc.can_manage) ? ['courier'] : [...new Set([...(E.acc && E.acc.can_manage ? E.acc.uses : []), ...(role() === 'courier_supervisor' ? ['courier'] : [])])]);
  window.ebNavViews = function () {
    if (!state.profile) return [];
    const r = role(); const v = [];
    if (full() || ['admin', 'courier_supervisor', 'team_lead', 'regional_poc', 'coordinator'].includes(r)) v.push(...PAGES);
    else if (E.acc) v.push(...((E.acc.pages || []).length ? PAGES.filter((p) => E.acc.pages.includes(p)) : PAGES));
    if (full()) v.push('eb_access');
    if (E.mine.length) v.push('eb_my');
    return v;
  };
  window.fhEbInit = async function () {
    E.acc = null; E.mine = []; E.d = null; E.roster = null; E.people = null;
    if (!state.user) return;
    try { const { data, error } = await sb.from('ebike_access').select('*').eq('user_id', state.user.id).maybeSingle(); if (!error) E.acc = data || null; } catch (_e) { /* not set up */ }
    try {
      const id = state.user.id;
      const { data, error } = await sb.from('ebike_issues').select('id, bike_id, kind, holder1_id, holder1_name, holder2_id, holder2_name, issued_date').is('returned_date', null).or(`holder1_id.eq.${id},holder2_id.eq.${id}`);
      if (!error) E.mine = data || [];
    } catch (_e) { /* not set up */ }
  };

  // ---------------------------------------------------------------- styles
  function css() {
    if (document.getElementById('eb-css')) return;
    const s = document.createElement('style'); s.id = 'eb-css';
    s.textContent = `
    .eb-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}
    .eb-logos{display:flex;gap:8px;margin-left:auto}
    .eb-logo{display:inline-flex;align-items:center;justify-content:center;border-radius:9px;overflow:hidden;flex:none;vertical-align:middle;border:1px solid #e3e7f2}
    .eb-logo img{display:block;width:100%;height:100%;object-fit:contain}
    .eb-logo.jbr{background:#fff;padding:0 6px} .eb-logo.zyp{background:#000;border-color:#000} .eb-logo.tx{background:#eef1fb;color:#1E2A6E;font-weight:800;font-size:11px}
    .eb-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:14px}
    .eb-k{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:11px 14px;box-shadow:0 8px 18px -14px rgba(20,28,80,.35);position:relative}
    .eb-k[data-go]{cursor:pointer} .eb-k[data-go]:hover{border-color:#b9c3ee} .eb-k.on{outline:2px solid #4a5bc2}
    .eb-k small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:#6a7397}
    .eb-k b{font-family:'Space Grotesk',Inter,sans-serif;font-size:clamp(19px,1.75vw,25px);color:#151C3F;line-height:1.25;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .eb-k em{font-style:normal;font-size:11.5px;color:#7a819c}
    .eb-k.hero{background:linear-gradient(160deg,#26357F,#1E2A6E);border-color:transparent} .eb-k.hero small{color:#c8d0ff} .eb-k.hero b{color:#fff} .eb-k.hero em{color:#c8d0ff}
    .eb-k.good b{color:#1f7a45} .eb-k.warn b{color:#b9770e} .eb-k.bad b{color:#c0392b}
    .eb-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
    .eb-bar input[type=search]{flex:1 1 220px;min-width:180px;height:38px;border:1px solid #dfe3ee;border-radius:10px;padding:0 12px;font:inherit;font-size:13px;background:#fff}
    .eb-bar input[type=month],.eb-bar input[type=date]{height:38px;border:1px solid #dfe3ee;border-radius:10px;padding:0 10px;font:inherit;font-size:13px;background:#fff}
    .eb-acts{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
    .eb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:14px;margin-bottom:14px}
    .eb-card{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:13px 15px;box-shadow:0 8px 20px -16px rgba(20,28,80,.35);min-width:0}
    .eb-card h3{margin:0 0 10px;font-size:14px;color:#1E2A6E;display:flex;align-items:center;gap:8px}
    .eb-co{display:flex;gap:12px;align-items:center} .eb-co .nums{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;flex:1;text-align:center}
    .eb-co .nums b{display:block;font-size:19px;color:#151C3F;font-family:'Space Grotesk',Inter,sans-serif} .eb-co .nums small{font-size:10.5px;color:#6a7397;text-transform:uppercase;letter-spacing:.4px}
    .eb-hb{display:flex;flex-direction:column;gap:7px}
    .eb-hb div{display:grid;grid-template-columns:120px 1fr 74px;gap:8px;align-items:center;font-size:12.5px}
    .eb-hb i{height:10px;border-radius:9px;background:#eceff7;overflow:hidden;display:block} .eb-hb i em{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#4a5bc2,#1E2A6E)}
    .eb-hb i em.a{background:linear-gradient(90deg,#f0b43a,#c98a10)} .eb-hb i em.g{background:linear-gradient(90deg,#3cc47c,#1f7a45)} .eb-hb i em.r{background:linear-gradient(90deg,#ef7a63,#c0392b)} .eb-hb i em.x{background:#aab2d6}
    .eb-hb span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#3a426a} .eb-hb strong{text-align:right;font-variant-numeric:tabular-nums;color:#151C3F}
    .eb-cols{display:flex;align-items:flex-end;gap:6px;height:150px;padding-top:8px}
    .eb-cols div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%;min-width:0}
    .eb-cols i{display:block;width:100%;max-width:38px;border-radius:7px 7px 3px 3px;background:linear-gradient(180deg,#4a5bc2,#1E2A6E);min-height:2px}
    .eb-cols small{font-size:10.5px;color:#6a7397;white-space:nowrap} .eb-cols b{font-size:10.5px;color:#151C3F;font-weight:700;white-space:nowrap}
    .eb-tw{overflow:auto;max-height:calc(100vh - 300px);border:1px solid #e8ebf4;border-radius:12px;background:#fff}
    .eb-tw.free{max-height:none}
    .eb-t{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}
    .eb-t th{position:sticky;top:0;z-index:1;background:#eef1fb;color:#1c2b6e;font-size:11px;text-transform:uppercase;letter-spacing:.04em;padding:8px 10px;text-align:left;white-space:nowrap}
    .eb-t td{padding:7px 10px;border-bottom:1px solid #eef0f6;white-space:nowrap;vertical-align:middle} .eb-t tbody tr:hover td{background:#f8f9fd}
    .eb-t td.w{white-space:normal;min-width:150px} .eb-t td.acts{white-space:normal;min-width:190px;max-width:260px} .eb-t td.n,.eb-t th.n{text-align:right;font-variant-numeric:tabular-nums}
    .eb-t tfoot td{position:sticky;bottom:0;background:#eef1fb;font-weight:700;border-top:1px solid #dfe3ee}
    .eb-t .btn.small{padding:3px 9px!important;font-size:12px!important;height:27px;min-height:0!important;margin:1px}
    .eb-t input{height:30px;border:1px solid #dfe3ee;border-radius:7px;padding:0 7px;font:inherit;font-size:13px;width:100px;background:#fff} .eb-t input.w{width:120px} .eb-t input.chg{border-color:#4a5bc2;background:#f3f5ff}
    .eb-chip{display:inline-block;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:600;white-space:nowrap}
    .eb-chip.g{background:#e0f3e6;color:#1f6b3a} .eb-chip.a{background:#fdf0d5;color:#9a6a0a} .eb-chip.r{background:#fde7e1;color:#b0391b} .eb-chip.n{background:#e8eefc;color:#2c4aa8} .eb-chip.x{background:#eef0f6;color:#6a7397}
    .eb-sub{font-size:11.5px;color:#7a819c} .eb-mono{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px}
    .eb-tabs{display:inline-flex;flex-wrap:wrap;background:#f0f2f8;border-radius:12px;padding:3px;gap:2px;margin-bottom:12px}
    .eb-tabs button{all:unset;cursor:pointer;padding:8px 15px;border-radius:9px;font-size:13px;font-weight:600;color:#4a537a}
    .eb-tabs button.on{background:#1E2A6E;color:#fff;box-shadow:0 4px 10px -4px rgba(30,42,110,.6)} .eb-tabs b{display:inline-block;min-width:18px;padding:0 5px;margin-left:5px;border-radius:9px;background:rgba(0,0,0,.08);font-size:11px;text-align:center}
    .eb-tabs button.on b{background:rgba(255,255,255,.22)}
    .eb-seg{display:flex;gap:8px;flex-wrap:wrap} .eb-seg label{display:flex;gap:7px;align-items:center;border:1px solid #dfe3ee;border-radius:10px;padding:8px 12px;cursor:pointer;font-size:13px;font-weight:600;color:#1E2A6E}
    .eb-seg label:has(input:checked){background:#1E2A6E;color:#fff;border-color:#1E2A6E} .eb-seg input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none} .eb-seg label{position:relative} .eb-seg label:has(input:focus-visible){box-shadow:0 0 0 3px rgba(74,91,194,.3)}
    .eb-two{display:grid;grid-template-columns:1fr 1fr;gap:10px} .eb-three{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
    @media (max-width:560px){.eb-two,.eb-three{grid-template-columns:1fr}.eb-hb div{grid-template-columns:90px 1fr 60px}}
    .eb-box{border:1px solid #e3e7f2;border-radius:12px;padding:10px 12px;margin-bottom:10px;background:#fafbff}
    .eb-box h4{margin:0 0 8px;font-size:13px;color:#1E2A6E}
    .eb-log{display:flex;flex-direction:column;gap:0;max-height:60vh;overflow:auto}
    .eb-log div{display:grid;grid-template-columns:130px 1fr;gap:10px;padding:7px 2px;border-bottom:1px solid #eef0f6;font-size:12.5px} .eb-log small{color:#7a819c}
    .eb-my{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}
    .eb-my .eb-card dl{display:grid;grid-template-columns:auto 1fr;gap:5px 14px;margin:8px 0 12px;font-size:13px} .eb-my dt{color:#6a7397} .eb-my dd{margin:0;font-weight:600;color:#151C3F}
    .eb-good{color:#1f7a45;font-weight:700} .eb-bad{color:#c0392b;font-weight:700} .eb-warn{color:#b9770e;font-weight:700}
    .eb-note{font-size:12.5px;color:#4a537a;background:#f6f7fc;border-radius:10px;padding:9px 12px;margin-bottom:12px;line-height:1.55}
    html.fh-dark .eb-k,html.fh-dark .eb-card,html.fh-dark .eb-tw{background:#171e46;border-color:#273066} html.fh-dark .eb-k b,html.fh-dark .eb-co .nums b,html.fh-dark .eb-hb strong,html.fh-dark .eb-cols b,html.fh-dark .eb-my dd{color:#eef1ff}
    html.fh-dark .eb-k.hero{background:linear-gradient(160deg,#2c3a8f,#1b2560)} html.fh-dark .eb-card h3,html.fh-dark .eb-box h4{color:#c9d2ff} html.fh-dark .eb-hb span{color:#c3cae8} html.fh-dark .eb-hb i{background:#0f1538}
    html.fh-dark .eb-bar input,html.fh-dark .eb-t input{background:#0f1538;border-color:#273066;color:#e8ecff} html.fh-dark .eb-t input.chg{background:#1d2a66}
    html.fh-dark .eb-t th{background:#1d2558;color:#dfe5ff} html.fh-dark .eb-t td{border-color:#273066;color:#dfe5ff} html.fh-dark .eb-t tbody tr:hover td{background:#1d2558} html.fh-dark .eb-t tfoot td{background:#1d2558}
    html.fh-dark .eb-tabs{background:#0f1538} html.fh-dark .eb-tabs button{color:#c3cae8} html.fh-dark .eb-tabs button.on{background:#E0B23B;color:#151C3F}
    html.fh-dark .eb-seg label{border-color:#273066;color:#c9d2ff} html.fh-dark .eb-seg label:has(input:checked){background:#E0B23B;color:#151C3F;border-color:#E0B23B}
    html.fh-dark .eb-box,html.fh-dark .eb-note{background:#0f1538;border-color:#273066;color:#c3cae8} html.fh-dark .eb-log div{border-color:#273066}
    html.fh-dark .eb-logo{border-color:#273066} html.fh-dark .eb-logo.tx{background:#1d2558;color:#c9d2ff}
    html.fh-dark .eb-chip.g{background:#173d2b;color:#7ee2a8} html.fh-dark .eb-chip.a{background:#3d3115;color:#ffd27a} html.fh-dark .eb-chip.r{background:#45201a;color:#ffb0a6} html.fh-dark .eb-chip.n{background:#1d2a66;color:#b9c8ff} html.fh-dark .eb-chip.x{background:#262d55;color:#aab2d6}
    `;
    document.head.appendChild(s);
    // big numbers that do not fit their tile get a smaller font (never cut off)
    const fit = () => document.querySelectorAll('#main-content .eb-k b').forEach((b) => { if (b.dataset.fit) return; b.dataset.fit = '1'; let f = parseFloat(getComputedStyle(b).fontSize) || 24; while (b.scrollWidth > b.clientWidth + 1 && f > 13) { f -= 1; b.style.fontSize = f + 'px'; } });
    let t = 0; const m = document.getElementById('main-content');
    if (m) new MutationObserver(() => { if (!t) t = requestAnimationFrame(() => { t = 0; if (m.querySelector('.eb-k')) fit(); }); }).observe(m, { childList: true, subtree: true });
    window.addEventListener('resize', () => { document.querySelectorAll('#main-content .eb-k b').forEach((b) => { b.style.fontSize = ''; delete b.dataset.fit; }); fit(); });
  }

  // ---------------------------------------------------------------- data
  async function load(force) {
    if (E.d && !force && Date.now() - E.t < 60000) return E.d;
    const all = (t) => fvFetchAll(() => sb.from(t).select('*').order('created_at').order('id'));
    const [co, bikesAll, issues, faults, bills, exps, set] = await Promise.all([
      sb.from('ebike_companies').select('*').order('code'), all('ebikes'), all('ebike_issues'), all('ebike_faults'), all('ebike_bills'), all('ebike_expenses'), sb.from('ebike_settings').select('*')
    ]);
    if (co.error) throw co.error;
    let bikes = bikesAll;
    const vis = bikes.filter(canRead); const vid = new Set(vis.map((b) => b.id));
    const mineB = (x) => vid.has(x.bike_id);
    const d = { companies: co.data || [], bikes: vis, issues: issues.filter(mineB), faults: faults.filter(mineB), bills: bills.filter(mineB), exps: exps.filter((x) => (x.bike_id ? vid.has(x.bike_id) : full() || role() === 'admin')), set: {} };
    bikes = vis;
    (set.data || []).forEach((r) => { d.set[r.key] = r.value; });
    d.coById = new Map(d.companies.map((c) => [c.id, c]));
    d.bikeById = new Map(bikes.map((b) => [b.id, b]));
    d.openIssue = new Map(); issues.forEach((i) => { if (!i.returned_date) d.openIssue.set(i.bike_id, i); });
    d.openFault = new Map(); faults.forEach((f) => { if (['reported', 'at_ho', 'at_factory'].includes(f.status)) d.openFault.set(f.bike_id, f); });
    E.d = d; E.t = Date.now();
    return d;
  }
  async function loadRoster() {
    if (E.roster) return E.roster;
    let rows = [];
    try { rows = await fvFetchAll(() => sb.from('roster_entries').select('id, rider_id, region_id, sub_region_id, status, official_mobile, profiles!rider_id(full_name, employee_id, phone)').neq('status', 'removed').order('id')); } catch (_e) { rows = []; }
    let subs = [];
    try { const r = await sb.from('sub_regions').select('id, name, region_id'); subs = r.data || []; } catch (_e) { /* */ }
    const subName = new Map(subs.map((s) => [s.id, s.name]));
    E.subs = subs;
    if (!full() && role() !== 'admin') {
      const regs = E.acc && (E.acc.region_ids || []).length ? E.acc.region_ids : ['team_lead', 'regional_poc', 'coordinator'].includes(role()) ? (state.myRegionIds || []) : null;
      if (regs) rows = rows.filter((e) => regs.includes(e.region_id));
    }
    E.roster = rows.filter((e) => e.rider_id).map((e) => ({ entry: e.id, id: e.rider_id, name: (e.profiles || {}).full_name || '—', emp: (e.profiles || {}).employee_id || '', phone: e.official_mobile || (e.profiles || {}).phone || '', region_id: e.region_id, city: subName.get(e.sub_region_id) || regName(e.region_id) }));
    return E.roster;
  }
  async function loadPeople() {
    if (E.people) return E.people;
    let list = [];
    try { const r = await sb.rpc('fh_team_directory'); if (!r.error && Array.isArray(r.data)) list = r.data; } catch (_e) { /* */ }
    if (!list.length) { try { const r = await sb.from('profiles').select('id, full_name, employee_id, phone, role, status').eq('status', 'active'); list = r.data || []; } catch (_e) { /* */ } }
    E.people = list.filter((p) => p.full_name).map((p) => ({ id: p.id, name: p.full_name, emp: p.employee_id || '', phone: p.phone || '', role: p.role })).sort((a, b) => a.name.localeCompare(b.name));
    return E.people;
  }
  const coOf = (b) => (E.d && E.d.coById.get(b.company_id)) || {};
  function logo(c, h) {
    h = h || 26; c = c || {};
    const k = lc(c.code);
    if (LOGO[k]) return `<span class="eb-logo ${k}" style="height:${h}px;width:${k === 'jbr' ? Math.round(h * 2.9) : h}px" title="${esc(c.name || c.code)}"><img src="${LOGO[k]}" alt="${esc(c.name || c.code)}" loading="lazy"></span>`;
    return `<span class="eb-logo tx" style="height:${h}px;min-width:${h}px;padding:0 6px" title="${esc(c.name || '')}">${esc((c.code || c.name || '?').slice(0, 4).toUpperCase())}</span>`;
  }
  const holders = (i) => (!i ? '' : i.kind === 'pool' ? 'Office — ' + (i.managed_by || 'kept in hand') : [i.holder1_name, i.holder2_name].filter(Boolean).join(' & '));
  const holderCount = (i) => (!i || i.kind === 'pool' ? 0 : (i.holder1_name || i.holder1_id ? 1 : 0) + (i.holder2_name || i.holder2_id ? 1 : 0));
  const cities = (d) => [...new Set([...d.bikes.map((b) => b.city), ...(E.roster || []).map((r) => r.city), ...(E.subs || []).map((s) => s.name)].filter(Boolean).map((x) => String(x).trim()))].sort((a, b) => a.localeCompare(b));
  function bikeMatch(b, f) {
    f = f || E.f;
    if (f.co && b.company_id !== f.co) return false;
    if (f.use && b.use_for !== f.use) return false;
    if (f.reg && b.region_id !== f.reg) return false;
    if (f.city && lc(b.city) !== lc(f.city)) return false;
    if (f.st && b.status !== f.st) return false;
    if (f.q) {
      const i = E.d.openIssue.get(b.id); const t = lc(f.q);
      if (![b.reg_no, b.engine_no, b.chassis_no, b.battery_no, b.model, coOf(b).name, i && i.holder1_name, i && i.holder2_name, i && i.holder1_emp, i && i.holder2_emp, b.city, regName(b.region_id)].some((x) => lc(x).includes(t))) return false;
    }
    return true;
  }
  function filterBar(d, opt) {
    opt = opt || {};
    const regs = [...new Set(d.bikes.map((b) => b.region_id).filter(Boolean).concat((E.roster || []).map((r) => r.region_id)))].map((id) => [id, regName(id)]).filter((x) => x[1]).sort((a, b) => a[1].localeCompare(b[1]));
    const cs = cities(d);
    return `<div class="eb-bar">
      ${opt.search ? `<input type="search" id="eb-q" placeholder="Search reg no, engine, chassis, holder, employee ID…" value="${esc(E.f.q)}">` : ''}
      <select id="eb-fco"><option value="">All companies</option>${d.companies.map((c) => `<option value="${c.id}" ${E.f.co === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <select id="eb-fuse"><option value="">Riders & couriers</option>${Object.keys(USE).map((k) => `<option value="${k}" ${E.f.use === k ? 'selected' : ''}>${USE[k][0]}</option>`).join('')}</select>
      <select id="eb-freg"><option value="">All regions</option>${regs.map(([id, n]) => `<option value="${id}" ${E.f.reg === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <select id="eb-fcity"><option value="">All cities</option>${cs.map((c) => `<option ${lc(E.f.city) === lc(c) ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      ${opt.status ? `<select id="eb-fst"><option value="">Any status</option>${Object.keys(ST).map((k) => `<option value="${k}" ${E.f.st === k ? 'selected' : ''}>${ST[k][0]}</option>`).join('')}</select>` : ''}
      ${E.f.co || E.f.use || E.f.reg || E.f.city || E.f.st || E.f.q ? '<button class="btn outline small" type="button" id="eb-fclr">✕ Clear</button>' : ''}
      ${opt.extra || ''}
    </div>`;
  }
  function wireBar(redraw) {
    const on = (id, k) => { const el = document.getElementById(id); if (el) el.onchange = () => { E.f[k] = el.value; E.shown = 200; redraw(); }; };
    on('eb-fco', 'co'); on('eb-fuse', 'use'); on('eb-freg', 'reg'); on('eb-fcity', 'city'); on('eb-fst', 'st');
    const c = document.getElementById('eb-fclr'); if (c) c.onclick = () => { E.f = { q: '', st: '', co: '', use: '', reg: '', city: '' }; redraw(); };
    const q = document.getElementById('eb-q');
    if (q) q.oninput = () => { E.f.q = q.value; clearTimeout(E.qt); E.qt = setTimeout(() => { redraw(); const n = document.getElementById('eb-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
  }
  const hb = (rows, max, cls) => `<div class="eb-hb">${rows.map(([l, v, t, c]) => `<div><span title="${esc(l)}">${esc(l)}</span><i><em class="${c || cls || ''}" style="width:${max ? Math.max(2, Math.round((v / max) * 100)) : 0}%"></em></i><strong>${t != null ? t : n0(v)}</strong></div>`).join('') || '<p class="hint">No data yet.</p>'}</div>`;

  // ---------------------------------------------------------------- router
  window.renderEbike = async function (view) {
    css();
    const main = document.getElementById('main-content');
    document.getElementById('topbar-actions').innerHTML = '';
    if (!(window.ebNavViews() || []).includes(view)) { main.innerHTML = emptyState('You do not have access to this page.'); return; }
    main.innerHTML = '<div class="mono">Loading…</div>';
    if (E.lastView !== view) { E.f.q = ''; E.shown = 200; E.lastView = view; }   // the search box is per page; the other filters stay
    try {
      if (view === 'eb_my') { await pageMy(); return; }
      await load(true);
      if (view === 'eb_dash') { await loadRoster(); await pageDash(); }
      else if (view === 'eb_bikes') { await pageBikes(); loadRoster().then(() => {}); }
      else if (view === 'eb_faults') pageFaults();
      else if (view === 'eb_bills') pageBills();
      else if (view === 'eb_savings') await pageSavings();
      else if (view === 'eb_access') { await loadRoster(); await pageAccess(); }
    } catch (e) {
      console.error(e);
      main.innerHTML = missing(e) ? SETUP : `<div class="empty-state">${esc(err(e))}</div>`;
    }
  };
  const refresh = () => renderEbike(state.view);

  // ---------------------------------------------------------------- EXECUTIVE DASHBOARD
  let fuelCache = null;
  async function fuelRates() {
    if (fuelCache) return fuelCache;
    const out = { home_sampling: {}, courier: {}, all: {} };
    try {
      const { data, error } = await sb.rpc('fh_eb_fuel_rate', { p_from: null, p_to: null });
      if (!error) (data || []).forEach((r) => {
        const k = /courier/i.test(r.category) ? 'courier' : /home|sampl|rider|phleb/i.test(r.category) ? 'home_sampling' : null;
        const add = (o) => { const x = o[r.month] || (o[r.month] = { amount: 0, km: 0 }); x.amount += +r.amount || 0; x.km += +r.km || 0; };
        if (k) add(out[k]); add(out.all);
      });
    } catch (_e) { /* no fuel data */ }
    fuelCache = out; return out;
  }
  // Rs per KM for a bike's use in a month (Fuel Trends of that month, or the nearest earlier month; or the typed rate)
  function rateFor(rates, use, ym) {
    const cfg = (E.d.set.fuel_rate || {});
    if (cfg.mode === 'manual') { const v = +cfg[use] || +cfg.home_sampling || 0; return { rate: v, src: 'Typed rate' }; }
    const pickFrom = (o) => {
      const ms = Object.keys(o).filter((m) => o[m].km > 0).sort();
      if (!ms.length) return null;
      const m = ms.filter((x) => x <= ym).pop() || ms[0];
      return { rate: o[m].amount / o[m].km, src: 'Fuel Trends ' + ymLabel(m) };
    };
    return pickFrom(rates[use === 'courier' ? 'courier' : 'home_sampling']) || pickFrom(rates.all) || { rate: 0, src: 'No fuel data' };
  }
  async function pageDash() {
    const d = E.d; const main = document.getElementById('main-content');
    const f = E.f;
    const bikes = d.bikes.filter((b) => bikeMatch(b, { ...f, q: '', st: '' }));
    const ids = new Set(bikes.map((b) => b.id));
    const iss = bikes.map((b) => d.openIssue.get(b.id)).filter(Boolean);
    const cnt = (s) => bikes.filter((b) => b.status === s).length;
    const toRiders = iss.filter((i) => i.kind === 'rider').length, toCour = iss.filter((i) => i.kind === 'courier').length, toOut = iss.filter((i) => i.kind === 'outside').length, toPool = iss.filter((i) => i.kind === 'pool').length;
    const courierPeople = iss.filter((i) => i.kind === 'courier').reduce((a, i) => a + holderCount(i), 0);
    // riders on the roster (the bike filters for region / city apply; company does not)
    const showRiders = f.use !== 'courier' && f.use !== 'other' && !(role() === 'courier_supervisor' && !E.acc);   // the Courier Supervisor sees couriers only
    const roster = (E.roster || []).filter((r) => (!f.reg || r.region_id === f.reg) && (!f.city || lc(r.city) === lc(f.city)));
    const withBike = new Set(); d.issues.forEach((i) => { if (!i.returned_date) { if (i.holder1_id) withBike.add(i.holder1_id); if (i.holder2_id) withBike.add(i.holder2_id); } });
    const covered = roster.filter((r) => withBike.has(r.id)).length;
    const ct = d.set.courier_total || {};
    const courTotal = f.city ? (+ct[f.city] || 0) : (+ct._all || Object.keys(ct).filter((k) => k !== '_all').reduce((a, k) => a + (+ct[k] || 0), 0));
    const openF = d.faults.filter((x) => ids.has(x.bike_id) && ['reported', 'at_ho', 'at_factory'].includes(x.status));
    // billing: latest month that has bills
    const bl = d.bills.filter((b) => ids.has(b.bike_id));
    const months = [...new Set(bl.map((b) => String(b.month).slice(0, 7)))].sort();
    const lastM = months[months.length - 1];
    const sumM = (m) => bl.filter((b) => String(b.month).slice(0, 7) === m).reduce((a, b) => ({ amt: a.amt + (+b.amount || 0), km: a.km + (+b.km || 0) }), { amt: 0, km: 0 });
    const last = lastM ? sumM(lastM) : { amt: 0, km: 0 };
    const rates = await fuelRates();
    let saveLast = 0;
    if (lastM) bl.filter((b) => String(b.month).slice(0, 7) === lastM).forEach((b) => { const bk = d.bikeById.get(b.bike_id) || {}; saveLast += (+b.km || 0) * rateFor(rates, bk.use_for, lastM).rate - (+b.amount || 0); });
    const expTot = d.exps.filter((x) => !x.bike_id || ids.has(x.bike_id)).reduce((a, x) => a + (+x.amount || 0), 0) + d.faults.filter((x) => ids.has(x.bike_id)).reduce((a, x) => a + (+x.cost || 0), 0);
    const issuedN = cnt('issued');
    const k = (label, val, sub, cls, go) => `<div class="eb-k ${cls || ''}" ${go ? `data-go="${go}"` : ''}><small>${label}</small><b>${val}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;

    // company cards
    const coCards = d.companies.filter((c) => !f.co || c.id === f.co).map((c) => {
      const cb = bikes.filter((b) => b.company_id === c.id); const cids = new Set(cb.map((b) => b.id));
      const amt = bl.filter((b) => cids.has(b.bike_id)).reduce((a, b) => a + (+b.amount || 0), 0);
      return `<div class="eb-card"><div class="eb-co">${logo(c, 44)}<div style="min-width:0"><b style="color:inherit">${esc(c.name)}</b><div class="eb-sub">${n0(cb.length)} bikes · bills ${rs(amt)}</div></div></div>
        <div class="eb-co" style="margin-top:10px"><div class="nums"><div><b>${cb.filter((b) => b.status === 'issued').length}</b><small>Issued</small></div><div><b>${cb.filter((b) => b.status === 'in_stock').length}</b><small>In stock</small></div><div><b>${cb.filter((b) => b.status === 'in_repair').length}</b><small>Repair</small></div><div><b>${cb.filter((b) => b.status === 'retired').length}</b><small>Retired</small></div></div></div></div>`;
    }).join('');
    // region table
    const regIds = [...new Set([...bikes.map((b) => b.region_id), ...(showRiders ? roster.map((r) => r.region_id) : [])].filter(Boolean))];
    const regRows = regIds.map((id) => {
      const rb = bikes.filter((b) => b.region_id === id); const rr = roster.filter((r) => r.region_id === id);
      const cov = rr.filter((r) => withBike.has(r.id)).length;
      const ri = rb.map((b) => d.openIssue.get(b.id)).filter(Boolean);
      return { n: regName(id) || '—', riders: rr.length, cov, pend: rr.length - cov, bikes: rb.length, iss: rb.filter((b) => b.status === 'issued').length, stock: rb.filter((b) => b.status === 'in_stock').length, rep: rb.filter((b) => b.status === 'in_repair').length, cour: ri.filter((i) => i.kind === 'courier').length, rid: ri.filter((i) => i.kind === 'rider').length };
    }).sort((a, b) => b.bikes - a.bikes || b.riders - a.riders);
    const cityIds = [...new Set([...bikes.map((b) => b.city || '(no city)'), ...(showRiders ? roster.map((r) => r.city || '(no city)') : [])])];
    const cityRows = cityIds.map((c) => {
      const cb = bikes.filter((b) => (b.city || '(no city)') === c); const cr = roster.filter((r) => (r.city || '(no city)') === c);
      const ci = cb.map((b) => d.openIssue.get(b.id)).filter(Boolean);
      return { n: c, riders: cr.length, cov: cr.filter((r) => withBike.has(r.id)).length, bikes: cb.length, iss: ci.length, rid: ci.filter((i) => i.kind === 'rider').length, cour: ci.filter((i) => i.kind === 'courier').length, stock: cb.filter((b) => b.status === 'in_stock').length, rep: cb.filter((b) => b.status === 'in_repair').length, ct: +ct[c] || 0 };
    }).sort((a, b) => b.bikes - a.bikes || b.riders - a.riders);
    const trend = months.slice(-8).map((m) => [m, sumM(m)]);
    const tMax = Math.max(1, ...trend.map((x) => x[1].amt));
    const tot = issuedN || 1;
    const logs = full() || role() === 'admin' ? await sb.from('ebike_log').select('*').order('at', { ascending: false }).limit(12).then((r) => r.data || [], () => []) : [];

    main.innerHTML = `
      <div class="eb-head"><p class="hint" style="margin:0">Live position of the e-bike project. Use the buttons to look at one company, riders or couriers, a region or a city.</p>
        <div class="eb-logos">${d.companies.map((c) => logo(c, 30)).join('')}</div></div>
      ${filterBar(d)}
      <div class="eb-kpis">
        ${k('Total e-bikes', n0(bikes.length), `${n0(cnt('retired'))} retired`, 'hero', 'all')}
        ${k('Issued', n0(issuedN), pct(issuedN, bikes.length - cnt('retired')) + '% of usable bikes', '', 'issued')}
        ${k('In hand (stock)', n0(cnt('in_stock')), 'ready to issue', 'good', 'in_stock')}
        ${k('In repair', n0(cnt('in_repair')), `${n0(openF.length)} open faults`, cnt('in_repair') ? 'warn' : '', 'in_repair')}
        ${showRiders ? k('Riders on roster', n0(roster.length), `${n0(covered)} have an e-bike (${pct(covered, roster.length)}%)`) : ''}
        ${showRiders ? k('Riders pending', n0(roster.length - covered), 'on roster, no e-bike yet', roster.length - covered ? 'warn' : 'good') : ''}
        ${f.use !== 'home_sampling' ? k('Couriers with e-bike', n0(courierPeople), `${n0(toCour)} bikes (1 or 2 per bike)`) : ''}
        ${f.use !== 'home_sampling' ? k('Couriers pending', courTotal ? n0(Math.max(0, courTotal - courierPeople)) : '—', courTotal ? `of ${n0(courTotal)} couriers` : 'set the courier total in Settings', courTotal && courTotal > courierPeople ? 'warn' : '') : ''}
        ${k('Last bill month', lastM ? rs(last.amt) : '—', lastM ? `${ymLabel(lastM)} · ${n0(last.km)} km · Rs ${n2(last.km ? last.amt / last.km : 0)}/km` : 'no bills yet')}
        ${k('Saving vs fuel', lastM ? rs(saveLast) : '—', lastM ? ymLabel(lastM) + ' — same KM on fuel bikes' : '', saveLast > 0 ? 'good' : saveLast < 0 ? 'bad' : '')}
      </div>
      <div class="eb-grid">${coCards}</div>
      <div class="eb-grid">
        <div class="eb-card"><h3>Issuance — who has the bikes</h3>${hb([['Roster riders', toRiders, toRiders + ' · ' + pct(toRiders, tot) + '%'], ['Couriers', toCour, toCour + ' · ' + pct(toCour, tot) + '%', 'a'], ['Staff not on roster', toOut, toOut + ' · ' + pct(toOut, tot) + '%', 'g'], ['Kept by office', toPool, toPool + ' · ' + pct(toPool, tot) + '%', 'x']], Math.max(1, toRiders, toCour, toOut, toPool))}</div>
        <div class="eb-card"><h3>Bike status</h3>${hb([['Issued', issuedN, null], ['In hand (stock)', cnt('in_stock'), null, 'g'], ['In repair', cnt('in_repair'), null, 'a'], ['Retired', cnt('retired'), null, 'x']], Math.max(1, bikes.length))}</div>
        <div class="eb-card"><h3>Monthly bills (last ${trend.length || 0} months)</h3>${trend.length ? `<div class="eb-cols">${trend.map(([m, v]) => `<div title="${ymLabel(m)}: ${rs(v.amt)} · ${n0(v.km)} km"><b>${v.amt >= 1e5 ? n1(v.amt / 1e5) + 'L' : n0(v.amt / 1000) + 'k'}</b><i style="height:${Math.round((v.amt / tMax) * 100)}%"></i><small>${ymLabel(m).replace(' 20', " '")}</small></div>`).join('')}</div>` : '<p class="hint">No bills saved yet.</p>'}
          <div class="eb-sub" style="margin-top:8px">All costs so far: bills ${rs(bl.reduce((a, b) => a + (+b.amount || 0), 0))} · other expenses & repairs ${rs(expTot)}</div></div>
        <div class="eb-card"><h3>Faults</h3>${hb(['reported', 'at_ho', 'at_factory'].map((s) => [FST[s][0], openF.filter((x) => x.status === s).length, null, s === 'reported' ? 'r' : 'a']).concat([['Repaired (all time)', d.faults.filter((x) => ids.has(x.bike_id) && x.status === 'repaired').length, null, 'g']]), Math.max(1, ...['reported', 'at_ho', 'at_factory', 'repaired'].map((s) => d.faults.filter((x) => ids.has(x.bike_id) && x.status === s).length)))}
          ${openF.length ? `<div class="eb-sub" style="margin-top:8px">Oldest open fault: ${n0(Math.max(...openF.map((x) => (Date.now() - new Date(x.reported_date).getTime()) / 864e5)))} days</div>` : ''}</div>
      </div>
      <div class="eb-card" style="margin-bottom:14px"><h3>Region-wise</h3><div class="eb-tw free"><table class="eb-t"><thead><tr><th>Region</th>${showRiders ? '<th class="n">Riders on roster</th><th class="n">With e-bike</th><th class="n">% covered</th><th class="n">Pending</th>' : ''}<th class="n">E-bikes</th><th class="n">Issued</th><th class="n">To riders</th><th class="n">To couriers</th><th class="n">In stock</th><th class="n">In repair</th><th class="n">% of all issued</th></tr></thead>
        <tbody>${regRows.map((r) => `<tr><td>${esc(r.n)}</td>${showRiders ? `<td class="n">${n0(r.riders)}</td><td class="n">${n0(r.cov)}</td><td class="n">${pct(r.cov, r.riders)}%</td><td class="n ${r.pend ? 'eb-warn' : ''}">${n0(r.pend)}</td>` : ''}<td class="n">${n0(r.bikes)}</td><td class="n">${n0(r.iss)}</td><td class="n">${n0(r.rid)}</td><td class="n">${n0(r.cour)}</td><td class="n">${n0(r.stock)}</td><td class="n">${n0(r.rep)}</td><td class="n">${pct(r.iss, issuedN)}%</td></tr>`).join('') || '<tr><td colspan="12" class="hint">No data yet.</td></tr>'}</tbody></table></div></div>
      <div class="eb-card" style="margin-bottom:14px"><h3>City-wise</h3><div class="eb-tw free"><table class="eb-t"><thead><tr><th>City</th>${showRiders ? '<th class="n">Riders on roster</th><th class="n">With e-bike</th><th class="n">% covered</th>' : ''}<th class="n">E-bikes</th><th class="n">Issued</th><th class="n">To riders</th><th class="n">To couriers</th>${f.use !== 'home_sampling' ? '<th class="n">Couriers (total)</th>' : ''}<th class="n">In stock</th><th class="n">In repair</th><th class="n">% of all issued</th></tr></thead>
        <tbody>${cityRows.map((r) => `<tr><td>${esc(r.n)}</td>${showRiders ? `<td class="n">${n0(r.riders)}</td><td class="n">${n0(r.cov)}</td><td class="n">${pct(r.cov, r.riders)}%</td>` : ''}<td class="n">${n0(r.bikes)}</td><td class="n">${n0(r.iss)}</td><td class="n">${n0(r.rid)}</td><td class="n">${n0(r.cour)}</td>${f.use !== 'home_sampling' ? `<td class="n">${r.ct ? n0(r.ct) : '—'}</td>` : ''}<td class="n">${n0(r.stock)}</td><td class="n">${n0(r.rep)}</td><td class="n">${pct(r.iss, issuedN)}%</td></tr>`).join('') || '<tr><td colspan="12" class="hint">No data yet.</td></tr>'}</tbody></table></div>
        <p class="eb-sub" style="margin:8px 0 0">A rider’s city is the Sub-region / City of his roster entry. A bike’s city is the one saved on the bike.</p></div>
      ${logs.length ? `<div class="eb-card"><h3>Latest activity <button class="btn outline small" type="button" id="eb-alllog" style="margin-left:auto">Full log</button></h3><div class="eb-log">${logs.map(logRow).join('')}</div></div>` : ''}`;
    wireBar(() => pageDash());
    main.querySelectorAll('.eb-k[data-go]').forEach((x) => { x.onclick = () => { E.f.st = x.dataset.go === 'all' ? '' : x.dataset.go; navigateTo('eb_bikes'); }; });
    const al = document.getElementById('eb-alllog'); if (al) al.onclick = () => openLog(null);
  }

  // ---------------------------------------------------------------- LOG
  const F_LABEL = { reg_no: 'Reg no', engine_no: 'Engine no', chassis_no: 'Chassis no', battery_no: 'Battery no', status: 'Status', use_for: 'Used for', region_id: 'Region', city: 'City', model: 'Model', color: 'Colour', remark: 'Remark', company_id: 'Company', purchase_cost: 'Cost', monthly_rent: 'Monthly rent', received_date: 'Received', amount: 'Amount', km: 'KM', paid: 'Paid', bill_no: 'Bill no', cost: 'Repair cost', outcome: 'Outcome' };
  function val(k, v) {
    if (v == null || v === '') return '—';
    if (k === 'status') return (ST[v] || FST[v] || [v])[0];
    if (k === 'use_for') return (USE[v] || [v])[0];
    if (k === 'region_id') return regName(v) || v;
    if (k === 'company_id') return (E.d && E.d.coById.get(v) || {}).name || v;
    if (k === 'paid') return v ? 'Yes' : 'No';
    return String(v);
  }
  function logText(l) {
    const d = l.detail || {}; const b = E.d && E.d.bikeById.get(l.bike_id);
    const tag = b ? `<b>${esc(b.reg_no || b.chassis_no || 'bike')}</b> — ` : '';
    const ch = () => Object.keys(d).filter((k) => F_LABEL[k] && d[k] && typeof d[k] === 'object' && 'new' in d[k]).map((k) => `${F_LABEL[k]}: ${esc(val(k, d[k].old))} → ${esc(val(k, d[k].new))}`).join(' · ');
    switch (l.action) {
      case 'bike_added': return tag + `Bike added (${esc(val('use_for', d.use_for))}${d.city ? ', ' + esc(d.city) : ''})`;
      case 'bike_changed': return tag + (ch() || 'Details changed');
      case 'bike_deleted': return `Bike deleted: <b>${esc(d.reg_no || d.chassis_no || '')}</b>`;
      case 'issued': return tag + `Issued to ${esc(d.kind === 'pool' ? 'office (' + (d.managed_by || '') + ')' : [d.holder1_name, d.holder2_name].filter(Boolean).join(' & '))} <span class="eb-sub">(${esc(KIND[d.kind] || d.kind)})</span>`;
      case 'returned': return tag + `Taken back${d.return_note && d.return_note.new ? ': ' + esc(d.return_note.new) : ''}`;
      case 'fault_reported': return tag + `Fault reported: ${esc(d.fault || '')}`;
      case 'bill_saved': { const m = d.month && (d.month.new || d.month); return tag + `Bill ${m ? esc(ymLabel(String(m).slice(0, 7))) : ''} ${ch() || ('Amount ' + esc(val('amount', d.amount)) + ' · KM ' + esc(val('km', d.km)))}`; }
      case 'expense_saved': return tag + `Expense: ${esc(d.kind || '')} ${d.amount != null ? rs(d.amount && d.amount.new != null ? d.amount.new : d.amount) : ''}`;
      default:
        if (/^fault_/.test(l.action)) { const s = l.action.slice(6); return tag + `Repair: ${esc((FST[s] || [s])[0])}${ch() ? ' · ' + ch() : ''}`; }
        return tag + esc(l.action.replace(/_/g, ' ')) + (ch() ? ' · ' + ch() : '');
    }
  }
  const logRow = (l) => `<div><small>${fdt(l.at)}<br>${esc(l.by_name || '')}</small><span>${logText(l)}</span></div>`;
  async function openLog(bikeId) {
    const b = bikeId && E.d.bikeById.get(bikeId);
    openModal(`<h2 style="margin-top:0">${b ? 'History · ' + esc(b.reg_no || b.chassis_no || '') : 'E-bike activity log'}</h2><div id="eb-lg">Loading…</div>`);
    let q = sb.from('ebike_log').select('*').order('at', { ascending: false }).limit(b ? 500 : 400);
    if (b) q = q.eq('bike_id', bikeId);
    const { data, error } = await q;
    const box = document.getElementById('eb-lg'); if (!box) return;
    if (error) { box.innerHTML = `<p class="hint">${esc(err(error))}</p>`; return; }
    let extra = '';
    if (b) {
      const iss = E.d.issues.filter((i) => i.bike_id === bikeId).slice().reverse();
      extra = `<div class="eb-box"><h4>Who had it</h4>${iss.length ? `<table class="eb-t"><thead><tr><th>From</th><th>To</th><th>Holder</th><th>Type</th><th>Place</th></tr></thead><tbody>${iss.map((i) => `<tr><td>${fd(i.issued_date)}</td><td>${i.returned_date ? fd(i.returned_date) : '<span class="eb-good">now</span>'}</td><td class="w">${esc(holders(i))}</td><td>${esc(KIND[i.kind] || i.kind)}</td><td>${esc([regName(i.region_id), i.city].filter(Boolean).join(' · '))}</td></tr>`).join('')}</tbody></table>` : '<p class="hint" style="margin:0">Never issued.</p>'}</div>`;
    }
    box.innerHTML = extra + `<div class="eb-log">${(data || []).map(logRow).join('') || '<p class="hint">No changes logged yet.</p>'}</div>`;
  }

  // ---------------------------------------------------------------- BIKES & ISSUANCE
  async function pageBikes() {
    const d = E.d; const main = document.getElementById('main-content');
    const top = document.getElementById('topbar-actions');
    top.innerHTML = canAdd() ? '<button class="btn" type="button" id="eb-add">+ Add e-bike</button>' : '';
    const ab = document.getElementById('eb-add'); if (ab) ab.onclick = () => editBike(null);
    const list = d.bikes.filter((b) => bikeMatch(b)).sort((a, b) => String(a.reg_no || '~').localeCompare(String(b.reg_no || '~')));
    const base = d.bikes.filter((b) => bikeMatch(b, { ...E.f, st: '' }));
    const c = (s) => base.filter((b) => b.status === s).length;
    const kk = (label, v, st) => `<div class="eb-k ${E.f.st === st ? 'on' : ''} ${st === '' ? 'hero' : ''}" data-st="${st}"><small>${label}</small><b>${n0(v)}</b></div>`;
    main.innerHTML = `
      <div class="eb-kpis">${kk('All e-bikes', base.length, '')}${kk('Issued', c('issued'), 'issued')}${kk('In hand (stock)', c('in_stock'), 'in_stock')}${kk('In repair', c('in_repair'), 'in_repair')}${kk('Retired', c('retired'), 'retired')}</div>
      ${filterBar(d, { search: true, status: true })}
      <div class="eb-acts">
        ${canAdd() ? '<button class="btn outline small" type="button" id="eb-up">⬆ Upload bikes (Excel)</button>' : ''}
        <button class="btn outline small" type="button" id="eb-dl">⬇ Download Excel</button>
        ${full() || role() === 'admin' ? '<button class="btn outline small" type="button" id="eb-lgall">🕘 Activity log</button>' : ''}
        <span class="eb-sub" style="margin-left:auto;align-self:center">${n0(list.length)} shown</span>
      </div>
      <div class="eb-tw"><table class="eb-t"><thead><tr><th>Company</th><th>Reg no</th><th>Engine / Chassis no</th><th>Model</th><th>Used for</th><th>Status</th><th>With</th><th>Region · City</th><th>Since</th><th></th></tr></thead>
      <tbody>${list.slice(0, E.shown).map(row).join('') || '<tr><td colspan="10" class="hint" style="padding:18px">' + (d.bikes.length ? 'No e-bike matches these filters.' : 'No e-bikes yet.' + (canAdd() ? ' Use “+ Add e-bike” or “Upload bikes”.' : '')) + '</td></tr>'}</tbody></table></div>
      ${list.length > E.shown ? `<p style="text-align:center"><button class="btn outline small" type="button" id="eb-more">Show more (${list.length - E.shown} left)</button></p>` : ''}`;
    wireBar(() => pageBikes());
    main.querySelectorAll('.eb-k[data-st]').forEach((x) => { x.onclick = () => { E.f.st = x.dataset.st; pageBikes(); }; });
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    on('eb-up', upload); on('eb-dl', () => download(list)); on('eb-lgall', () => openLog(null));
    on('eb-more', () => { E.shown += 300; pageBikes(); });
    main.querySelectorAll('[data-a]').forEach((btn) => {
      btn.onclick = () => {
        const b = d.bikeById.get(btn.dataset.id); const a = btn.dataset.a;
        if (a === 'issue') issueBike(b); else if (a === 'back') takeBack(b); else if (a === 'edit') editBike(b); else if (a === 'log') openLog(b.id);
        else if (a === 'fault') faultForm(b, false); else if (a === 'del') delBike(b);
      };
    });
  }
  function row(b) {
    const i = E.d.openIssue.get(b.id); const w = canWrite(b);
    const acts = [];
    if (w && b.status === 'in_stock') acts.push(`<button class="btn small" type="button" data-a="issue" data-id="${b.id}">➜ Issue</button>`);
    if (w && b.status === 'issued') acts.push(`<button class="btn small outline" type="button" data-a="back" data-id="${b.id}">↩ Take back</button>`);
    if (w && b.status !== 'retired' && !E.d.openFault.get(b.id)) acts.push(`<button class="btn small outline" type="button" data-a="fault" data-id="${b.id}">⚠ Fault</button>`);
    if (w) acts.push(`<button class="btn small outline" type="button" data-a="edit" data-id="${b.id}">✎</button>`);
    acts.push(`<button class="btn small outline" type="button" data-a="log" data-id="${b.id}" title="History">🕘</button>`);
    if (isSuperAdmin()) acts.push(`<button class="btn small outline" type="button" data-a="del" data-id="${b.id}" title="Delete">✕</button>`);
    const fl = E.d.openFault.get(b.id);
    return `<tr><td>${logo(coOf(b), 24)}</td><td><b>${esc(b.reg_no || '—')}</b></td><td class="eb-mono">E ${esc(b.engine_no || '—')}<div>C ${esc(b.chassis_no || '—')}</div></td><td>${esc(b.model || '—')}${b.color ? `<div class="eb-sub">${esc(b.color)}</div>` : ''}</td>
      <td>${chip(USE, b.use_for)}</td><td>${chip(ST, b.status)}${fl ? `<div class="eb-sub" title="${esc(fl.fault)}">⚠ ${esc((FST[fl.status] || [''])[0])}</div>` : ''}</td>
      <td class="w">${i ? `${esc(holders(i))}<div class="eb-sub">${esc(KIND[i.kind] || '')}${i.holder1_emp ? ' · ' + esc([i.holder1_emp, i.holder2_emp].filter(Boolean).join(' & ')) : ''}</div>` : '<span class="eb-sub">—</span>'}</td>
      <td>${esc(regName(b.region_id) || '—')}<div class="eb-sub">${esc(b.city || '')}</div></td><td>${i ? fd(i.issued_date) : b.received_date ? '<span class="eb-sub">recv. </span>' + fd(b.received_date) : '—'}</td><td class="acts">${acts.join('')}</td></tr>`;
  }
  function regionOpts(sel, any) {
    return (any ? '<option value="">—</option>' : '') + regAll().filter((r) => r.active !== false || r.id === sel).map((r) => `<option value="${r.id}" ${r.id === sel ? 'selected' : ''}>${esc(r.name)}</option>`).join('');
  }
  const cityList = () => `<datalist id="eb-cities">${cities(E.d).map((c) => `<option value="${esc(c)}">`).join('')}</datalist>`;
  function editBike(b) {
    const d = E.d; const uses = b ? Object.keys(USE) : useChoices();
    openModal(`<h2 style="margin-top:0">${b ? 'Edit e-bike' : 'Add e-bike to stock'}</h2>${cityList()}
      <form id="eb-ef">
        <div class="eb-two"><div class="form-row"><label>Company</label><select id="eb-co" required>${d.companies.filter((c) => c.active !== false || (b && c.id === b.company_id)).map((c) => `<option value="${c.id}" ${b && b.company_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
          <div class="form-row"><label>Used for</label><select id="eb-use">${uses.map((k) => `<option value="${k}" ${b && b.use_for === k ? 'selected' : ''}>${USE[k][0]}</option>`).join('')}</select></div></div>
        <div class="eb-three"><div class="form-row"><label>Registration no</label><input id="eb-reg" value="${esc(b ? b.reg_no : '')}" placeholder="e.g. LEA-24-1234"></div>
          <div class="form-row"><label>Engine / motor no</label><input id="eb-eng" value="${esc(b ? b.engine_no : '')}" required></div>
          <div class="form-row"><label>Chassis no</label><input id="eb-chs" value="${esc(b ? b.chassis_no : '')}" required></div></div>
        <div class="eb-three"><div class="form-row"><label>Model</label><input id="eb-mod" value="${esc(b ? b.model : '')}"></div>
          <div class="form-row"><label>Colour</label><input id="eb-col" value="${esc(b ? b.color : '')}"></div>
          <div class="form-row"><label>Battery no</label><input id="eb-bat" value="${esc(b ? b.battery_no : '')}"></div></div>
        <div class="eb-two"><div class="form-row"><label>Region (kept at)</label><select id="eb-rg">${regionOpts(b && b.region_id, true)}</select></div>
          <div class="form-row"><label>City</label><input id="eb-city" list="eb-cities" value="${esc(b ? b.city : '')}"></div></div>
        <div class="eb-three"><div class="form-row"><label>Received on</label><input type="date" id="eb-rd" value="${esc(b ? b.received_date || '' : today())}"></div>
          <div class="form-row"><label>Purchase cost (Rs)</label><input type="number" min="0" step="1" id="eb-pc" value="${esc(b ? b.purchase_cost ?? '' : '')}"></div>
          <div class="form-row"><label>Monthly rent (Rs)</label><input type="number" min="0" step="1" id="eb-mr" value="${esc(b ? b.monthly_rent ?? '' : '')}"></div></div>
        <div class="form-row"><label>Receiving note / remark</label><input id="eb-rm" value="${esc(b ? b.remark || b.received_note || '' : '')}" placeholder="e.g. received with charger and 2 keys"></div>
        ${b && full() ? `<div class="form-row"><label>Status</label><select id="eb-st">${Object.keys(ST).map((k) => `<option value="${k}" ${b.status === k ? 'selected' : ''}>${ST[k][0]}</option>`).join('')}</select><p class="hint" style="margin:4px 0 0">Normally the status changes by itself (Issue, Take back, Repairs). Change it here only to correct a mistake.</p></div>` : ''}
        <button class="btn-primary" type="submit" id="eb-go">${b ? 'Save' : 'Add to stock'}</button>
      </form>`);
    const $ = (x) => document.getElementById(x);
    $('eb-ef').onsubmit = async (ev) => {
      ev.preventDefault();
      const t = (x) => ($(x).value || '').trim() || null; const nm = (x) => ($(x).value === '' ? null : +$(x).value);
      const p = { company_id: $('eb-co').value, use_for: $('eb-use').value, reg_no: t('eb-reg'), engine_no: t('eb-eng'), chassis_no: t('eb-chs'), model: t('eb-mod'), color: t('eb-col'), battery_no: t('eb-bat'), region_id: $('eb-rg').value || null, city: t('eb-city'), received_date: $('eb-rd').value || null, purchase_cost: nm('eb-pc'), monthly_rent: nm('eb-mr'), remark: t('eb-rm') };
      if (b && $('eb-st')) p.status = $('eb-st').value;
      if (b && b.status === 'issued' && p.status && p.status !== 'issued' && E.d.openIssue.get(b.id)) { toast('Use “Take back” to bring an issued bike back to stock.'); return; }
      const dup = (k, label) => p[k] && E.d.bikes.some((x) => x.id !== (b && b.id) && lc(x[k]) === lc(p[k])) ? label : null;
      const d1 = dup('reg_no', 'registration') || dup('engine_no', 'engine') || dup('chassis_no', 'chassis');
      if (d1) { toast(`This ${d1} number is already in the list.`); return; }
      $('eb-go').disabled = true;
      const r = b ? await sb.from('ebikes').update(p).eq('id', b.id).select('id') : await sb.from('ebikes').insert({ ...p, status: 'in_stock' }).select('id');
      $('eb-go').disabled = false;
      if (r.error) { toast(err(r.error)); return; }
      if (!r.data || !r.data.length) { toast('You do not have permission for this bike (check “Used for”, region and city).'); return; }
      closeModal(); toast(b ? 'Saved' : 'E-bike added to stock'); refresh();
    };
  }
  async function delBike(b) {
    if (!confirm(`Delete e-bike ${b.reg_no || b.chassis_no}? Its issue history, repairs and bills are deleted too. This cannot be undone.\n\nTip: use Edit → Status “Retired” to keep the history.`)) return;
    const { error } = await sb.from('ebikes').delete().eq('id', b.id);
    if (error) { toast(err(error)); return; } toast('Deleted'); refresh();
  }
  function personFields(n, x) {
    x = x || {};
    return `<div class="eb-box" id="eb-p${n}"><h4>${n === 2 ? 'Second courier' : 'Person'}</h4>
      <div class="form-row"><label>Name — type to pick a FieldHub user, or type any name</label><input id="eb-pn${n}" list="eb-ppl" value="${esc(x.name || '')}" autocomplete="off"></div>
      <div class="eb-two"><div class="form-row"><label>Employee ID</label><input id="eb-pe${n}" value="${esc(x.emp || '')}"></div><div class="form-row"><label>Mobile</label><input id="eb-pp${n}" value="${esc(x.phone || '')}"></div></div>
      <input type="hidden" id="eb-pi${n}" value="${esc(x.id || '')}"><div class="eb-sub" id="eb-pl${n}">${x.id ? '✓ FieldHub login — this person will see “My E-Bike”.' : 'No FieldHub login linked (the bike is managed by the office).'}</div></div>`;
  }
  async function issueBike(b, prefill) {
    const [roster, people] = await Promise.all([loadRoster(), loadPeople()]);
    const d = E.d; const withBike = new Map();
    d.issues.forEach((i) => { if (!i.returned_date) { const rb = d.bikeById.get(i.bike_id) || {}; [i.holder1_id, i.holder2_id].forEach((h) => { if (h) withBike.set(h, rb.reg_no || 'bike'); }); } });
    const defKind = (prefill && prefill.kind) || (b.use_for === 'courier' ? 'courier' : 'rider');
    openModal(`<h2 style="margin-top:0">Issue e-bike ${esc(b.reg_no || '')}</h2>
      <p class="hint" style="margin-top:0">${logo(coOf(b), 22)} ${esc(coOf(b).name || '')} · Engine ${esc(b.engine_no || '—')} · Chassis ${esc(b.chassis_no || '—')}</p>
      ${cityList()}<datalist id="eb-ppl">${people.map((p) => `<option value="${esc(p.name)}">${esc(p.emp || '')}${p.role ? ' · ' + esc(ROLE_LABEL[p.role] || p.role) : ''}</option>`).join('')}</datalist>
      <form id="eb-if">
        <div class="form-row"><label>Give it to</label><div class="eb-seg">
          ${Object.keys(KIND).map((k) => `<label><input type="radio" name="eb-k" value="${k}" ${k === defKind ? 'checked' : ''}> ${KIND[k]}</label>`).join('')}</div></div>
        <div id="eb-kr" class="form-row"><label>Roster rider</label><input type="search" id="eb-rs" placeholder="Type name or employee ID" style="margin-bottom:6px">
          <select id="eb-rr"><option value="">— Select the rider —</option>${roster.slice().sort((a, b2) => a.name.localeCompare(b2.name)).map((r) => `<option value="${r.id}" ${withBike.has(r.id) ? 'disabled' : ''}>${esc(r.name)} (${esc(r.emp || '—')}) · ${esc(regName(r.region_id))}${r.city ? ' · ' + esc(r.city) : ''}${withBike.has(r.id) ? ' — has ' + esc(withBike.get(r.id)) : ''}</option>`).join('')}</select>
          <p class="hint" style="margin:4px 0 0">Riders who already have an e-bike are greyed out. The rider sees the bike under “My E-Bike” with his normal login.</p></div>
        <div id="eb-ko">${personFields(1)}</div>
        <div id="eb-kc"><div class="form-row"><label>How many couriers share this bike?</label><div class="eb-seg"><label><input type="radio" name="eb-n" value="1" checked> 1 courier</label><label><input type="radio" name="eb-n" value="2"> 2 couriers</label></div></div><div id="eb-c2">${personFields(2)}</div></div>
        <div id="eb-kp" class="form-row"><label>Kept / managed by</label><input id="eb-mb" placeholder="e.g. Courier Supervisor, H/O store, Inventory Coordinator"></div>
        <div class="eb-two"><div class="form-row"><label>Region</label><select id="eb-irg">${regionOpts(b.region_id, true)}</select></div><div class="form-row"><label>City</label><input id="eb-icity" list="eb-cities" value="${esc(b.city || '')}"></div></div>
        <div class="eb-three"><div class="form-row"><label>Issue date</label><input type="date" id="eb-idt" value="${today()}" max="${today()}" required></div><div class="form-row"><label>Odometer (km)</label><input type="number" min="0" id="eb-odo"></div><div class="form-row"><label>Note</label><input id="eb-in" placeholder="e.g. with charger"></div></div>
        <button class="btn-primary" type="submit" id="eb-igo">Issue bike</button>
      </form>`);
    const $ = (x) => document.getElementById(x);
    const kind = () => document.querySelector('input[name=eb-k]:checked').value;
    const show = () => {
      const k = kind();
      $('eb-kr').style.display = k === 'rider' ? '' : 'none';
      $('eb-ko').style.display = k === 'outside' || k === 'courier' ? '' : 'none';
      $('eb-kc').style.display = k === 'courier' ? '' : 'none';
      $('eb-c2').style.display = k === 'courier' && document.querySelector('input[name=eb-n]:checked').value === '2' ? '' : 'none';
      $('eb-kp').style.display = k === 'pool' ? '' : 'none';
      document.querySelector('#eb-p1 h4').textContent = k === 'courier' ? 'Courier' : 'Staff member (not on the roster)';
    };
    document.querySelectorAll('input[name=eb-k],input[name=eb-n]').forEach((r) => { r.onchange = show; }); show();
    $('eb-rs').oninput = () => {
      const t = lc($('eb-rs').value);
      [...$('eb-rr').options].forEach((o, i) => { if (i) o.hidden = !!t && !lc(o.textContent).includes(t); });
      const vis = [...$('eb-rr').options].filter((o, i) => i && !o.hidden && !o.disabled); if (vis.length === 1) { $('eb-rr').value = vis[0].value; $('eb-rr').onchange(); }
    };
    $('eb-rr').onchange = () => { const r = roster.find((x) => x.id === $('eb-rr').value); if (r) { $('eb-irg').value = r.region_id || ''; $('eb-icity').value = r.city || ''; } };
    [1, 2].forEach((n) => {
      $('eb-pn' + n).onchange = () => {
        const p = people.find((x) => lc(x.name) === lc($('eb-pn' + n).value));
        $('eb-pi' + n).value = p ? p.id : '';
        if (p) { if (!$('eb-pe' + n).value) $('eb-pe' + n).value = p.emp; if (!$('eb-pp' + n).value) $('eb-pp' + n).value = toLocalPhone ? toLocalPhone(p.phone) : p.phone; }
        $('eb-pl' + n).textContent = p ? (withBike.has(p.id) ? '⚠ This person already has ' + withBike.get(p.id) + '.' : '✓ FieldHub login — this person will see “My E-Bike”.') : 'No FieldHub login linked (the bike is managed by the office).';
      };
    });
    $('eb-if').onsubmit = async (ev) => {
      ev.preventDefault();
      const k = kind(); const t = (x) => ($(x).value || '').trim() || null;
      const rec = { bike_id: b.id, kind: k, region_id: $('eb-irg').value || null, city: t('eb-icity'), issued_date: $('eb-idt').value, odo_out: $('eb-odo').value === '' ? null : +$('eb-odo').value, issue_note: t('eb-in') };
      if (k === 'rider') {
        const r = roster.find((x) => x.id === $('eb-rr').value); if (!r) { toast('Please select the rider'); return; }
        Object.assign(rec, { holder1_id: r.id, holder1_name: r.name, holder1_emp: r.emp || null, holder1_phone: r.phone || null });
      } else if (k === 'pool') {
        rec.managed_by = t('eb-mb') || 'Office';
      } else {
        const p1 = { id: $('eb-pi1').value || null, name: t('eb-pn1'), emp: t('eb-pe1'), phone: t('eb-pp1') };
        if (!p1.name) { toast('Please type the name'); return; }
        Object.assign(rec, { holder1_id: p1.id, holder1_name: p1.name, holder1_emp: p1.emp, holder1_phone: p1.phone });
        if (k === 'courier' && document.querySelector('input[name=eb-n]:checked').value === '2') {
          const p2 = { id: $('eb-pi2').value || null, name: t('eb-pn2'), emp: t('eb-pe2'), phone: t('eb-pp2') };
          if (!p2.name) { toast('Please type the second courier’s name, or choose “1 courier”'); return; }
          if (p2.id && p2.id === p1.id) { toast('The two couriers must be different people'); return; }
          Object.assign(rec, { holder2_id: p2.id, holder2_name: p2.name, holder2_emp: p2.emp, holder2_phone: p2.phone });
        }
      }
      $('eb-igo').disabled = true;
      const ins = await sb.from('ebike_issues').insert(rec).select('id');
      if (ins.error) { $('eb-igo').disabled = false; toast(err(ins.error)); return; }
      const up = await sb.from('ebikes').update({ status: 'issued', region_id: rec.region_id || b.region_id, city: rec.city || b.city }).eq('id', b.id);
      $('eb-igo').disabled = false;
      if (up.error) { toast(err(up.error)); }
      closeModal(); toast('E-bike issued to ' + (k === 'pool' ? 'the office' : [rec.holder1_name, rec.holder2_name].filter(Boolean).join(' & '))); refresh();
    };
  }
  function takeBack(b) {
    const i = E.d.openIssue.get(b.id);
    openModal(`<h2 style="margin-top:0">Take back e-bike ${esc(b.reg_no || '')}</h2>
      <p class="hint" style="margin-top:0">From <b>${esc(holders(i) || '—')}</b>${i ? ' · issued ' + fd(i.issued_date) : ''}</p>
      <form id="eb-bf"><div class="eb-three"><div class="form-row"><label>Date</label><input type="date" id="eb-bd" value="${today()}" max="${today()}" required></div><div class="form-row"><label>Odometer (km)</label><input type="number" min="0" id="eb-bo"></div>
        <div class="form-row"><label>Goes to</label><select id="eb-bs"><option value="in_stock">In hand (stock)</option><option value="retired">Retired (not usable)</option></select></div></div>
        <div class="form-row"><label>Reason / note</label><input id="eb-bn" placeholder="e.g. rider resigned, transferred, bike swapped" required></div>
        <button class="btn-primary" type="submit" id="eb-bgo">Take back</button></form>`);
    const $ = (x) => document.getElementById(x);
    $('eb-bf').onsubmit = async (ev) => {
      ev.preventDefault(); $('eb-bgo').disabled = true;
      if (i) { const r = await sb.from('ebike_issues').update({ returned_date: $('eb-bd').value, return_note: $('eb-bn').value.trim(), odo_in: $('eb-bo').value === '' ? null : +$('eb-bo').value, returned_by: state.user.id }).eq('id', i.id); if (r.error) { $('eb-bgo').disabled = false; toast(err(r.error)); return; } }
      const u = await sb.from('ebikes').update({ status: $('eb-bs').value }).eq('id', b.id);
      $('eb-bgo').disabled = false; if (u.error) { toast(err(u.error)); return; }
      closeModal(); toast('E-bike taken back'); refresh();
    };
  }
  async function download(list) {
    try {
      await ensureXLSX();
      const rows = list.map((b) => { const i = E.d.openIssue.get(b.id); const f = E.d.openFault.get(b.id); return {
        Company: coOf(b).name || '', 'Reg no': b.reg_no || '', 'Engine no': b.engine_no || '', 'Chassis no': b.chassis_no || '', 'Battery no': b.battery_no || '', Model: b.model || '', Colour: b.color || '',
        'Used for': (USE[b.use_for] || [b.use_for])[0], Status: (ST[b.status] || [b.status])[0], 'Issued to': holders(i), 'Issue type': i ? KIND[i.kind] : '', 'Employee ID(s)': i ? [i.holder1_emp, i.holder2_emp].filter(Boolean).join(' & ') : '',
        'Mobile(s)': i ? [i.holder1_phone, i.holder2_phone].filter(Boolean).join(' & ') : '', 'Issued on': i ? i.issued_date : '', Region: regName(b.region_id), City: b.city || '', 'Received on': b.received_date || '',
        'Purchase cost': b.purchase_cost ?? '', 'Monthly rent': b.monthly_rent ?? '', 'Open fault': f ? f.fault + ' (' + FST[f.status][0] + ')' : '', Remark: b.remark || '' }; });
      const wb = XLSX.utils.book_new(); const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Company: 'No e-bikes' }]);
      ws['!cols'] = [16, 14, 16, 18, 14, 12, 10, 14, 12, 28, 18, 16, 24, 12, 16, 14, 12, 12, 12, 26, 26].map((w) => ({ wch: w }));
      XLSX.utils.book_append_sheet(wb, ws, 'E-bikes'); XLSX.writeFile(wb, 'e-bikes-' + today() + '.xlsx');
    } catch (e) { toast('Could not make the file: ' + (e.message || e)); }
  }
  function upload() {
    const d = E.d;
    openModal(`<h2 style="margin-top:0">Upload e-bikes (Excel / CSV)</h2>
      <p class="hint" style="margin-top:0">Adds new bikes to stock. Columns: <b>Company</b> (JBR / ZYP or the full name), <b>Reg no</b>, <b>Engine no</b>, <b>Chassis no</b>, Battery no, Model, Colour, Used for (Home Sampling / Courier / Other), Region, City, Received on, Purchase cost, Monthly rent, Remark. The file itself is not saved anywhere.</p>
      <div class="eb-acts"><button class="btn outline small" type="button" id="eb-tpl">⬇ Download the template</button></div>
      <input type="file" id="eb-file" accept=".xlsx,.xls,.csv"><div id="eb-prev" style="margin-top:10px"></div>`);
    const $ = (x) => document.getElementById(x);
    $('eb-tpl').onclick = async () => {
      try { await ensureXLSX(); const wb = XLSX.utils.book_new(); const r0 = (regAll()[0] || {}).name || 'Lahore Center';
        const ws = XLSX.utils.aoa_to_sheet([['Company', 'Reg no', 'Engine no', 'Chassis no', 'Battery no', 'Model', 'Colour', 'Used for', 'Region', 'City', 'Received on', 'Purchase cost', 'Monthly rent', 'Remark'],
          ['JBR', 'LEA-24-1001', 'MTR00123', 'CHS00987', 'BT-5501', 'E-Swap 60V', 'Blue', 'Home Sampling', r0, 'Lahore', today(), 0, 0, ''], ['ZYP', 'LEB-24-2002', 'ZM-4455', 'ZC-7788', '', 'ZYP Cargo', 'Red', 'Courier', r0, 'Lahore', today(), 0, 0, '']]);
        ws['!cols'] = [10, 14, 14, 14, 12, 14, 10, 14, 18, 12, 12, 12, 12, 20].map((w) => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, 'E-bikes');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Companies'], ...d.companies.map((c) => [c.code + ' = ' + c.name]), [''], ['Region names'], ...regAll().map((g) => [g.name])]), 'Names you can use');
        XLSX.writeFile(wb, 'e-bike-upload-template.xlsx'); } catch (e) { toast(String(e.message || e)); }
    };
    $('eb-file').onchange = async () => {
      const f = $('eb-file').files[0]; if (!f) return;
      let raw; try { await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true }); raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }); } catch (e) { toast('Could not read the file'); return; }
      const g = (r, ...names) => { const keys = Object.keys(r); for (const n of names) { const k = keys.find((x) => lc(x).replace(/[^a-z]/g, '') === n); if (k != null && String(r[k]).trim() !== '') return String(r[k]).trim(); } return ''; };
      const dt = (v) => { if (!v) return null; if (v instanceof Date) return new Date(v.getTime() - v.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); const s = String(v).trim(); const m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null; };
      const have = { reg: new Set(d.bikes.map((b) => lc(b.reg_no)).filter(Boolean)), eng: new Set(d.bikes.map((b) => lc(b.engine_no)).filter(Boolean)), chs: new Set(d.bikes.map((b) => lc(b.chassis_no)).filter(Boolean)) };
      const ok = [], bad = [];
      raw.forEach((r, ix) => {
        const line = ix + 2; const co = g(r, 'company'); const c = d.companies.find((x) => lc(x.code) === lc(co) || lc(x.name) === lc(co) || (co && lc(x.name).startsWith(lc(co))));
        const reg = g(r, 'regno', 'registrationno', 'registration', 'reg'); const eng = g(r, 'engineno', 'engine', 'motorno'); const chs = g(r, 'chassisno', 'chassis', 'chesisno');
        if (!reg && !eng && !chs) return;
        const why = [];
        if (!c) why.push('company not found'); if (!eng) why.push('engine no missing'); if (!chs) why.push('chassis no missing');
        if (reg && have.reg.has(lc(reg))) why.push('reg no already in list'); if (eng && have.eng.has(lc(eng))) why.push('engine no already in list'); if (chs && have.chs.has(lc(chs))) why.push('chassis no already in list');
        const useRaw = lc(g(r, 'usedfor', 'use')); const use = /cour/.test(useRaw) ? 'courier' : /oth/.test(useRaw) ? 'other' : 'home_sampling';
        if (!useChoices().includes(use)) why.push('you cannot add ' + USE[use][0] + ' bikes');
        const rgN = g(r, 'region'); const rg = rgN ? regAll().find((x) => lc(x.name) === lc(rgN)) : null; if (rgN && !rg) why.push('region “' + rgN + '” not found');
        if (why.length) { bad.push(`Row ${line}: ${why.join(', ')}`); return; }
        if (reg) have.reg.add(lc(reg)); have.eng.add(lc(eng)); have.chs.add(lc(chs));
        const num = (v) => (v === '' ? null : +String(v).replace(/[, ]/g, '') || 0);
        ok.push({ company_id: c.id, reg_no: reg || null, engine_no: eng, chassis_no: chs, battery_no: g(r, 'batteryno', 'battery') || null, model: g(r, 'model') || null, color: g(r, 'colour', 'color') || null, use_for: use, region_id: rg ? rg.id : null, city: g(r, 'city') || null, received_date: dt(g(r, 'receivedon', 'received', 'receiveddate')), purchase_cost: num(g(r, 'purchasecost', 'cost')), monthly_rent: num(g(r, 'monthlyrent', 'rent')), remark: g(r, 'remark', 'remarks') || null, status: 'in_stock' });
      });
      $('eb-prev').innerHTML = `<p><span class="eb-good">${ok.length} ready to add</span>${bad.length ? ` · <span class="eb-bad">${bad.length} with problems</span>` : ''}</p>
        ${bad.length ? `<div class="eb-box" style="max-height:160px;overflow:auto;font-size:12.5px">${bad.slice(0, 200).map(esc).join('<br>')}</div>` : ''}
        ${ok.length ? `<button class="btn-primary" type="button" id="eb-upgo">Add ${ok.length} e-bikes to stock</button>` : ''}`;
      const go = $('eb-upgo'); if (go) go.onclick = async () => {
        go.disabled = true; let n = 0; const fails = [];
        for (let k = 0; k < ok.length; k += 200) { const part = ok.slice(k, k + 200); const { error } = await sb.from('ebikes').insert(part); if (error) fails.push(err(error)); else n += part.length; }
        closeModal(); toast(`${n} e-bikes added`); if (fails.length) alert('Some were not saved:\n' + fails.join('\n')); refresh();
      };
    };
  }

  // ---------------------------------------------------------------- FAULTS / REPAIRS
  function faultForm(b, fromHolder) {
    openModal(`<h2 style="margin-top:0">${fromHolder ? 'Report a problem with my e-bike' : 'Record a fault'}</h2>
      <p class="hint" style="margin-top:0">${logo(coOf(b), 22)} ${esc(b.reg_no || '')} · Chassis ${esc(b.chassis_no || '—')}</p>
      <form id="eb-ff"><div class="form-row"><label>What is the problem?</label><select id="eb-ft">${FAULTS.map((x) => `<option>${x}</option>`).join('')}</select></div>
        <div class="form-row"><label>Details</label><textarea id="eb-fdt" rows="3" placeholder="When did it start, what happens…"></textarea></div>
        ${fromHolder ? '' : `<div class="form-row"><label>Next step</label><div class="eb-seg"><label><input type="radio" name="eb-fs" value="reported" checked> Just record it</label><label><input type="radio" name="eb-fs" value="at_ho"> Taken to H/O for repair</label><label><input type="radio" name="eb-fs" value="at_factory"> Sent to factory</label></div></div>`}
        <button class="btn-primary" type="submit" id="eb-fgo">${fromHolder ? 'Send report' : 'Save'}</button></form>`);
    const $ = (x) => document.getElementById(x);
    $('eb-ff').onsubmit = async (ev) => {
      ev.preventDefault();
      const st = fromHolder ? 'reported' : document.querySelector('input[name=eb-fs]:checked').value;
      $('eb-fgo').disabled = true;
      const { error } = await sb.from('ebike_faults').insert({ bike_id: b.id, fault: $('eb-ft').value, detail: $('eb-fdt').value.trim() || null, status: 'reported', reported_by_name: state.profile.full_name || null });
      if (error) { $('eb-fgo').disabled = false; toast(err(error)); return; }
      if (st !== 'reported') { await load(true); const f = E.d.openFault.get(b.id); if (f) await moveFault(f, st, {}); }
      closeModal(); toast(fromHolder ? 'Thank you — the e-bike team has been told' : 'Fault recorded'); refresh();
    };
  }
  // change a repair's status and keep the bike in step
  async function moveFault(f, st, extra) {
    const b = E.d.bikeById.get(f.bike_id) || {};
    const p = { status: st, updated_at: new Date().toISOString(), ...extra };
    if ((st === 'at_ho' || st === 'at_factory') && !f.sent_date) p.sent_date = today();
    const r = await sb.from('ebike_faults').update(p).eq('id', f.id);
    if (r.error) { toast(err(r.error)); return false; }
    if (st === 'at_ho' || st === 'at_factory') {
      const i = E.d.openIssue.get(f.bike_id);
      if (i) await sb.from('ebike_issues').update({ returned_date: today(), return_note: 'Taken back for repair (' + f.fault + ')', returned_by: state.user.id }).eq('id', i.id);
      if (b.status !== 'in_repair') await sb.from('ebikes').update({ status: 'in_repair' }).eq('id', f.bike_id);
    } else if (st === 'irreparable') {
      await sb.from('ebikes').update({ status: 'retired' }).eq('id', f.bike_id);
    } else if (st === 'cancelled' && b.status === 'in_repair') {
      await sb.from('ebikes').update({ status: 'in_stock' }).eq('id', f.bike_id);
    }
    return true;
  }
  function pageFaults() {
    const d = E.d; const main = document.getElementById('main-content');
    const top = document.getElementById('topbar-actions');
    top.innerHTML = anyWrite() ? '<button class="btn" type="button" id="eb-nf">+ Record a fault</button>' : '';
    const nf = document.getElementById('eb-nf'); if (nf) nf.onclick = pickBikeForFault;
    const open = ['reported', 'at_ho', 'at_factory'];
    const base = d.faults.filter((f) => { const b = d.bikeById.get(f.bike_id); return b && bikeMatch(b, { ...E.f, st: '' }); });
    const tabs = { open: base.filter((f) => open.includes(f.status)), reported: base.filter((f) => f.status === 'reported'), at_ho: base.filter((f) => f.status === 'at_ho'), at_factory: base.filter((f) => f.status === 'at_factory'), done: base.filter((f) => !open.includes(f.status)), all: base };
    const list = (tabs[E.ftab] || tabs.open).slice().reverse();
    const cost = base.reduce((a, f) => a + (+f.cost || 0), 0);
    main.innerHTML = `
      <div class="eb-note">Flow: <b>Reported</b> → <b>At H/O</b> or <b>Sent to factory</b> (the bike is taken back from the rider and shows “In repair”) → <b>Repaired</b> (back to stock, or straight back to the same person) or <b>Could not be repaired</b> (bike retired). Every step is logged.</div>
      <div class="eb-tabs">${[['open', 'Open'], ['reported', 'Reported'], ['at_ho', 'At H/O'], ['at_factory', 'At factory'], ['done', 'Closed'], ['all', 'All']].map(([k, t]) => `<button type="button" data-t="${k}" class="${E.ftab === k ? 'on' : ''}">${t}<b>${tabs[k].length}</b></button>`).join('')}</div>
      ${filterBar(d, { search: true, extra: `<span class="eb-sub" style="margin-left:auto">Repair cost so far: <b>${rs(cost)}</b></span>` })}
      <div class="eb-tw"><table class="eb-t"><thead><tr><th>Bike</th><th>Fault</th><th>Reported</th><th>Status</th><th class="n">Days</th><th>Sent</th><th>Back</th><th class="n">Cost</th><th>Outcome</th><th></th></tr></thead>
      <tbody>${list.map((f) => {
        const b = d.bikeById.get(f.bike_id) || {}; const w = canWrite(b); const days = Math.round(((f.returned_date ? new Date(f.returned_date) : new Date()) - new Date(f.reported_date)) / 864e5);
        const acts = [];
        if (w && f.status === 'reported') acts.push(`<button class="btn small" type="button" data-f="at_ho" data-id="${f.id}">→ H/O</button>`, `<button class="btn small" type="button" data-f="at_factory" data-id="${f.id}">→ Factory</button>`);
        if (w && f.status === 'at_ho') acts.push(`<button class="btn small outline" type="button" data-f="at_factory" data-id="${f.id}">→ Factory</button>`);
        if (w && open.includes(f.status)) acts.push(`<button class="btn small success" type="button" data-f="repaired" data-id="${f.id}">✓ Repaired</button>`, `<button class="btn small outline" type="button" data-f="irreparable" data-id="${f.id}">✕ Not repairable</button>`, `<button class="btn small outline" type="button" data-f="cancelled" data-id="${f.id}" title="Reported by mistake">Cancel</button>`);
        acts.push(`<button class="btn small outline" type="button" data-lg="${f.bike_id}" title="History">🕘</button>`);
        return `<tr><td>${logo(coOf(b), 22)} <b>${esc(b.reg_no || b.chassis_no || '—')}</b><div class="eb-sub">${esc((USE[b.use_for] || [''])[0])} · ${esc(b.city || regName(b.region_id) || '')}</div></td>
          <td class="w"><b>${esc(f.fault)}</b>${f.detail ? `<div class="eb-sub">${esc(f.detail)}</div>` : ''}</td><td>${fd(f.reported_date)}<div class="eb-sub">${esc(f.reported_by_name || '')}</div></td>
          <td>${chip(FST, f.status)}</td><td class="n ${open.includes(f.status) && days > 7 ? 'eb-warn' : ''}">${days}</td><td>${fd(f.sent_date)}</td><td>${fd(f.returned_date)}</td><td class="n">${f.cost != null ? n0(f.cost) : '—'}</td><td class="w">${esc(f.outcome || '')}${f.back_to ? `<div class="eb-sub">→ ${f.back_to === 'holder' ? 'back to the same person' : 'stock'}</div>` : ''}</td><td class="acts">${acts.join('')}</td></tr>`;
      }).join('') || '<tr><td colspan="10" class="hint" style="padding:18px">Nothing here.</td></tr>'}</tbody></table></div>`;
    wireBar(() => pageFaults());
    main.querySelectorAll('.eb-tabs button').forEach((x) => { x.onclick = () => { E.ftab = x.dataset.t; pageFaults(); }; });
    main.querySelectorAll('[data-lg]').forEach((x) => { x.onclick = () => openLog(x.dataset.lg); });
    main.querySelectorAll('[data-f]').forEach((x) => { x.onclick = () => faultStep(d.faults.find((f) => f.id === x.dataset.id), x.dataset.f); });
  }
  function pickBikeForFault() {
    const d = E.d; const bikes = d.bikes.filter((b) => b.status !== 'retired' && canWrite(b) && !d.openFault.get(b.id));
    openModal(`<h2 style="margin-top:0">Record a fault — which bike?</h2><div class="form-row"><input type="search" id="eb-pbq" placeholder="Type reg no, chassis or holder"></div>
      <div class="form-row"><select id="eb-pb" size="8" style="height:auto">${bikes.map((b) => { const i = d.openIssue.get(b.id); return `<option value="${b.id}">${esc(b.reg_no || '—')} · ${esc(b.chassis_no || '')} · ${esc(coOf(b).code || '')}${i ? ' · ' + esc(holders(i)) : ''}</option>`; }).join('')}</select></div>
      <button class="btn-primary" type="button" id="eb-pbgo">Next</button>`);
    const $ = (x) => document.getElementById(x);
    $('eb-pbq').oninput = () => { const t = lc($('eb-pbq').value); [...$('eb-pb').options].forEach((o) => { o.hidden = !!t && !lc(o.textContent).includes(t); }); };
    $('eb-pbgo').onclick = () => { const b = d.bikeById.get($('eb-pb').value); if (!b) { toast('Please choose a bike'); return; } faultForm(b, false); };
  }
  function faultStep(f, st) {
    if (!f) return;
    const b = E.d.bikeById.get(f.bike_id) || {};
    const lastIssue = E.d.issues.filter((i) => i.bike_id === f.bike_id && i.returned_date).slice(-1)[0];
    const title = { at_ho: 'Taken to H/O for repair', at_factory: 'Sent to the factory', repaired: 'Repaired', irreparable: 'Could not be repaired', cancelled: 'Cancel this fault' }[st];
    openModal(`<h2 style="margin-top:0">${title}</h2><p class="hint" style="margin-top:0">${esc(b.reg_no || '')} · ${esc(f.fault)}</p>
      <form id="eb-sf">
        <div class="eb-two"><div class="form-row"><label>Date</label><input type="date" id="eb-sd" value="${today()}" max="${today()}"></div>
          ${st === 'repaired' || st === 'irreparable' ? `<div class="form-row"><label>Repair cost (Rs)</label><input type="number" min="0" id="eb-sc" value="${esc(f.cost ?? '')}"></div>` : '<div></div>'}</div>
        ${st === 'repaired' ? `<div class="form-row"><label>After repair the bike goes</label><div class="eb-seg"><label><input type="radio" name="eb-bt" value="stock" checked> To stock (in hand)</label>${lastIssue ? `<label><input type="radio" name="eb-bt" value="holder"> Back to ${esc(holders(lastIssue))}</label>` : ''}</div></div>` : ''}
        <div class="form-row"><label>${st === 'cancelled' ? 'Why?' : 'Note / what was done'}</label><input id="eb-so" value="${esc(f.outcome || '')}" ${st === 'cancelled' ? 'required' : ''}></div>
        ${st === 'at_ho' || st === 'at_factory' ? `<p class="hint">${E.d.openIssue.get(f.bike_id) ? 'The bike will be taken back from <b>' + esc(holders(E.d.openIssue.get(f.bike_id))) + '</b> and shown as “In repair”.' : 'The bike will be shown as “In repair”.'}</p>` : ''}
        ${st === 'irreparable' ? '<p class="hint">The bike will be marked <b>Retired</b>. You can change this later from Edit.</p>' : ''}
        <button class="btn-primary" type="submit" id="eb-sgo">Save</button></form>`);
    const $ = (x) => document.getElementById(x);
    $('eb-sf').onsubmit = async (ev) => {
      ev.preventDefault(); $('eb-sgo').disabled = true;
      const extra = { outcome: $('eb-so').value.trim() || null };
      if (st === 'at_ho' || st === 'at_factory') extra.sent_date = $('eb-sd').value;
      if (st === 'repaired' || st === 'irreparable') { extra.returned_date = $('eb-sd').value; extra.cost = $('eb-sc').value === '' ? null : +$('eb-sc').value; }
      let back = null; if (st === 'repaired') { back = document.querySelector('input[name=eb-bt]:checked').value; extra.back_to = back; }
      const ok = await moveFault(f, st, extra);
      if (ok && st === 'repaired') {
        if (back === 'holder' && lastIssue) {
          const n = { bike_id: f.bike_id, kind: lastIssue.kind, region_id: lastIssue.region_id, city: lastIssue.city, issued_date: $('eb-sd').value, issue_note: 'Back after repair' };
          ['holder1_id', 'holder1_name', 'holder1_emp', 'holder1_phone', 'holder2_id', 'holder2_name', 'holder2_emp', 'holder2_phone', 'managed_by'].forEach((k) => { n[k] = lastIssue[k]; });
          const r = await sb.from('ebike_issues').insert(n); if (r.error) toast(err(r.error));
          await sb.from('ebikes').update({ status: r.error ? 'in_stock' : 'issued' }).eq('id', f.bike_id);
        } else await sb.from('ebikes').update({ status: 'in_stock' }).eq('id', f.bike_id);
      }
      $('eb-sgo').disabled = false;
      if (ok) { closeModal(); toast('Saved'); refresh(); }
    };
  }

  // ---------------------------------------------------------------- BILLING
  function pageBills() {
    const main = document.getElementById('main-content');
    main.innerHTML = `<div class="eb-tabs">${[['entry', 'Monthly bills'], ['report', 'Billing report'], ['exp', 'Other expenses']].map(([k, t]) => `<button type="button" data-t="${k}" class="${E.btab === k ? 'on' : ''}">${t}</button>`).join('')}</div><div id="eb-bb"></div>`;
    main.querySelectorAll('.eb-tabs button').forEach((x) => { x.onclick = () => { E.btab = x.dataset.t; pageBills(); }; });
    if (E.btab === 'report') billReport(); else if (E.btab === 'exp') expenses(); else billEntry();
  }
  function billEntry() {
    const d = E.d; const box = document.getElementById('eb-bb');
    document.getElementById('topbar-actions').innerHTML = '';
    const ym = E.bym; const md = ym + '-01';
    const byBike = new Map(d.bills.filter((b) => String(b.month).slice(0, 7) === ym).map((b) => [b.bike_id, b]));
    const list = d.bikes.filter((b) => bikeMatch(b, { ...E.f, st: '' }) && (b.status !== 'retired' || byBike.has(b.id))).sort((a, b) => String(a.reg_no || '~').localeCompare(String(b.reg_no || '~')));
    const tot = list.reduce((a, b) => { const x = byBike.get(b.id); return x ? { amt: a.amt + (+x.amount || 0), km: a.km + (+x.km || 0), n: a.n + 1, paid: a.paid + (x.paid ? +x.amount || 0 : 0) } : a; }, { amt: 0, km: 0, n: 0, paid: 0 });
    const ww = list.some(canWrite);
    box.innerHTML = `
      ${filterBar(d, { search: true, extra: `<input type="month" id="eb-bm" value="${ym}" max="${thisYm()}">` })}
      <div class="eb-kpis"><div class="eb-k hero"><small>${ymLabel(ym)} — total bill</small><b>${rs(tot.amt)}</b><em>${tot.n} of ${list.length} bikes billed</em></div>
        <div class="eb-k"><small>KM used</small><b>${n0(tot.km)}</b><em>Rs ${n2(tot.km ? tot.amt / tot.km : 0)} per km</em></div>
        <div class="eb-k good"><small>Paid</small><b>${rs(tot.paid)}</b></div><div class="eb-k ${tot.amt - tot.paid > 0 ? 'warn' : ''}"><small>Unpaid</small><b>${rs(tot.amt - tot.paid)}</b></div></div>
      <div class="eb-acts">${ww ? '<button class="btn" type="button" id="eb-bsave">💾 Save changes</button><button class="btn outline small" type="button" id="eb-bup">⬆ Upload bills (Excel)</button>' : ''}<button class="btn outline small" type="button" id="eb-bdl">⬇ Download Excel</button>
        <span class="eb-sub" style="align-self:center">One bill per bike per month: amount and KM used.</span></div>
      <div class="eb-tw"><table class="eb-t"><thead><tr><th>Company</th><th>Reg no</th><th>With</th><th>Used for</th><th>Bill no</th><th class="n">Amount (Rs)</th><th class="n">KM used</th><th class="n">Rs / km</th><th>Paid</th><th>Note</th></tr></thead>
      <tbody>${list.map((b) => { const x = byBike.get(b.id) || {}; const w = canWrite(b); const i = d.openIssue.get(b.id);
        const inp = (k, v, cls, type) => (w ? `<input data-b="${b.id}" data-k="${k}" class="${cls || ''}" ${type ? `type="${type}" min="0" step="any"` : ''} value="${esc(v ?? '')}">` : esc(v ?? '—'));
        return `<tr><td>${logo(coOf(b), 20)}</td><td><b>${esc(b.reg_no || b.chassis_no || '—')}</b></td><td class="w">${esc(holders(i) || '—')}</td><td>${chip(USE, b.use_for)}</td><td>${inp('bill_no', x.bill_no, 'w')}</td><td class="n">${inp('amount', x.amount, '', 'number')}</td><td class="n">${inp('km', x.km, '', 'number')}</td>
          <td class="n">${x.km ? n2((+x.amount || 0) / x.km) : '—'}</td><td>${w ? `<input type="checkbox" data-b="${b.id}" data-k="paid" ${x.paid ? 'checked' : ''} style="width:auto;height:auto">` : x.paid ? '✓' : '—'}</td><td>${inp('note', x.note, 'w')}</td></tr>`; }).join('') || '<tr><td colspan="10" class="hint" style="padding:18px">No bikes.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="5">Total ${ymLabel(ym)}</td><td class="n">${n0(tot.amt)}</td><td class="n">${n0(tot.km)}</td><td class="n">${n2(tot.km ? tot.amt / tot.km : 0)}</td><td colspan="2"></td></tr></tfoot></table></div>`;
    wireBar(() => billEntry());
    document.getElementById('eb-bm').onchange = (e) => { if (e.target.value) { E.bym = e.target.value; billEntry(); } };
    const changed = new Set();
    box.querySelectorAll('input[data-b]').forEach((x) => { x.addEventListener('input', () => { changed.add(x.dataset.b); x.classList.add('chg'); }); x.addEventListener('change', () => { changed.add(x.dataset.b); x.classList.add('chg'); }); });
    const sv = document.getElementById('eb-bsave');
    if (sv) sv.onclick = async () => {
      if (!changed.size) { toast('Nothing changed'); return; }
      const rows = [...changed].map((id) => {
        const g = (k) => box.querySelector(`input[data-b="${id}"][data-k="${k}"]`); const old = byBike.get(id) || {};
        return { bike_id: id, month: md, bill_no: (g('bill_no').value || '').trim() || null, amount: +g('amount').value || 0, km: +g('km').value || 0, paid: g('paid').checked, paid_date: g('paid').checked ? (old.paid_date || today()) : null, note: (g('note').value || '').trim() || null, updated_at: new Date().toISOString() };
      }).filter((r) => r.amount || r.km || r.bill_no || byBike.has(r.bike_id));
      sv.disabled = true;
      const { error } = await sb.from('ebike_bills').upsert(rows, { onConflict: 'bike_id,month' });
      sv.disabled = false;
      if (error) { toast(err(error)); return; }
      toast(`${rows.length} bills saved for ${ymLabel(ym)}`); await load(true); billEntry();
    };
    document.getElementById('eb-bdl').onclick = async () => {
      try { await ensureXLSX(); const rows = list.map((b) => { const x = byBike.get(b.id) || {}; return { Month: ymLabel(ym), Company: coOf(b).name || '', 'Reg no': b.reg_no || '', 'Chassis no': b.chassis_no || '', With: holders(d.openIssue.get(b.id)), 'Used for': USE[b.use_for][0], Region: regName(b.region_id), City: b.city || '', 'Bill no': x.bill_no || '', Amount: +x.amount || 0, KM: +x.km || 0, 'Rs per km': x.km ? Math.round((x.amount / x.km) * 100) / 100 : '', Paid: x.paid ? 'Yes' : 'No', Note: x.note || '' }; });
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Bills ' + ym); XLSX.writeFile(wb, 'e-bike-bills-' + ym + '.xlsx'); } catch (e) { toast(String(e.message || e)); }
    };
    const bu = document.getElementById('eb-bup'); if (bu) bu.onclick = () => uploadBills(ym, list);
  }
  function uploadBills(ym, list) {
    openModal(`<h2 style="margin-top:0">Upload bills for ${ymLabel(ym)}</h2>
      <p class="hint" style="margin-top:0">Columns: <b>Reg no</b> (or Chassis no), <b>Amount</b>, <b>KM</b>, Bill no, Paid (Yes/No), Note. Existing bills of this month for the same bikes are replaced. The file is not saved.</p>
      <div class="eb-acts"><button class="btn outline small" type="button" id="eb-btpl">⬇ Template with your bikes</button></div><input type="file" id="eb-bf2" accept=".xlsx,.xls,.csv"><div id="eb-bp" style="margin-top:10px"></div>`);
    const $ = (x) => document.getElementById(x);
    $('eb-btpl').onclick = async () => { try { await ensureXLSX(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Reg no', 'Chassis no', 'Amount', 'KM', 'Bill no', 'Paid', 'Note'], ...list.filter(canWrite).map((b) => [b.reg_no || '', b.chassis_no || '', '', '', '', 'No', ''])]), 'Bills'); XLSX.writeFile(wb, 'e-bike-bills-template-' + ym + '.xlsx'); } catch (e) { toast(String(e.message || e)); } };
    $('eb-bf2').onchange = async () => {
      const f = $('eb-bf2').files[0]; if (!f) return; let raw;
      try { await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }); } catch (_e) { toast('Could not read the file'); return; }
      const g = (r, ...names) => { const keys = Object.keys(r); for (const n of names) { const k = keys.find((x) => lc(x).replace(/[^a-z]/g, '') === n); if (k != null && String(r[k]).trim() !== '') return String(r[k]).trim(); } return ''; };
      const ok = [], bad = []; const seen = new Set();
      raw.forEach((r, ix) => {
        const reg = g(r, 'regno', 'registrationno', 'reg'); const chs = g(r, 'chassisno', 'chassis'); if (!reg && !chs) return;
        const b = E.d.bikes.find((x) => (reg && lc(x.reg_no) === lc(reg)) || (chs && lc(x.chassis_no) === lc(chs)));
        if (!b) { bad.push(`Row ${ix + 2}: bike ${reg || chs} not found`); return; }
        if (!canWrite(b)) { bad.push(`Row ${ix + 2}: no permission for ${reg || chs}`); return; }
        if (seen.has(b.id)) { bad.push(`Row ${ix + 2}: ${reg || chs} is twice in the file`); return; } seen.add(b.id);
        const num = (v) => +String(v || '0').replace(/[, ]/g, '') || 0;
        ok.push({ bike_id: b.id, month: ym + '-01', amount: num(g(r, 'amount', 'bill', 'billamount')), km: num(g(r, 'km', 'kmused', 'kms')), bill_no: g(r, 'billno', 'invoiceno') || null, paid: /^y|paid|true|1/i.test(g(r, 'paid')), note: g(r, 'note', 'remark') || null, updated_at: new Date().toISOString() });
      });
      ok.forEach((x) => { if (x.paid) x.paid_date = today(); });
      $('eb-bp').innerHTML = `<p><span class="eb-good">${ok.length} bills ready</span>${bad.length ? ` · <span class="eb-bad">${bad.length} problems</span>` : ''}</p>${bad.length ? `<div class="eb-box" style="max-height:150px;overflow:auto;font-size:12.5px">${bad.map(esc).join('<br>')}</div>` : ''}${ok.length ? `<button class="btn-primary" type="button" id="eb-bpgo">Save ${ok.length} bills for ${ymLabel(ym)}</button>` : ''}`;
      const go = $('eb-bpgo'); if (go) go.onclick = async () => { go.disabled = true; const { error } = await sb.from('ebike_bills').upsert(ok, { onConflict: 'bike_id,month' }); if (error) { go.disabled = false; toast(err(error)); return; } closeModal(); toast(ok.length + ' bills saved'); await load(true); billEntry(); };
    };
  }
  const GROUPS = { month: 'Month', company: 'Company', region: 'Region', city: 'City', use: 'Riders / couriers', bike: 'Bike' };
  function groupKey(by, b, ym) {
    if (by === 'month') return [ym, ymLabel(ym)];
    if (by === 'company') { const c = coOf(b); return [c.id || '-', c.name || '—']; }
    if (by === 'region') return [b.region_id || '-', regName(b.region_id) || '(no region)'];
    if (by === 'city') return [lc(b.city) || '-', b.city || '(no city)'];
    if (by === 'use') return [b.use_for, (USE[b.use_for] || [b.use_for])[0]];
    return [b.id, (b.reg_no || b.chassis_no || '—') + ' · ' + (coOf(b).code || '')];
  }
  function rangeBar(o, id) {
    return `<div class="eb-bar"><label class="eb-sub">From</label><input type="month" id="${id}-f" value="${o.from}" max="${thisYm()}"><label class="eb-sub">to</label><input type="month" id="${id}-t" value="${o.to}" max="${thisYm()}">
      <select id="${id}-by">${Object.keys(GROUPS).map((k) => `<option value="${k}" ${o.by === k ? 'selected' : ''}>By ${GROUPS[k].toLowerCase()}</option>`).join('')}</select></div>`;
  }
  function wireRange(o, id, redraw) {
    document.getElementById(id + '-f').onchange = (e) => { if (e.target.value) { o.from = e.target.value; redraw(); } };
    document.getElementById(id + '-t').onchange = (e) => { if (e.target.value) { o.to = e.target.value; redraw(); } };
    document.getElementById(id + '-by').onchange = (e) => { o.by = e.target.value; redraw(); };
  }
  function billReport() {
    const d = E.d; const box = document.getElementById('eb-bb'); const o = E.rep;
    const inR = (ym) => ym >= o.from && ym <= o.to;
    const bikes = new Map(d.bikes.filter((b) => bikeMatch(b, { ...E.f, st: '', q: '' })).map((b) => [b.id, b]));
    const g = new Map();
    const add = (key, name) => { let x = g.get(key); if (!x) g.set(key, x = { name, bikes: new Set(), amt: 0, km: 0, paid: 0, exp: 0, rep: 0 }); return x; };
    d.bills.forEach((r) => { const ym = String(r.month).slice(0, 7); const b = bikes.get(r.bike_id); if (!b || !inR(ym)) return; const [k, n] = groupKey(o.by, b, ym); const x = add(k, n); x.bikes.add(b.id); x.amt += +r.amount || 0; x.km += +r.km || 0; if (r.paid) x.paid += +r.amount || 0; });
    d.exps.forEach((r) => { const ym = String(r.exp_date).slice(0, 7); if (!inR(ym)) return; const b = r.bike_id ? bikes.get(r.bike_id) : null; if (r.bike_id && !b) return;
      if (!b) { if (o.by === 'month') add(ym, ymLabel(ym)).exp += +r.amount || 0; else if (o.by === 'company' && r.company_id) { const c = d.coById.get(r.company_id) || {}; add(c.id, c.name).exp += +r.amount || 0; } else add('-gen', 'General (no bike)').exp += +r.amount || 0; return; }
      const [k, n] = groupKey(o.by, b, ym); add(k, n).exp += +r.amount || 0; });
    d.faults.forEach((r) => { if (!r.cost) return; const ym = String(r.returned_date || r.reported_date).slice(0, 7); const b = bikes.get(r.bike_id); if (!b || !inR(ym)) return; const [k, n] = groupKey(o.by, b, ym); add(k, n).rep += +r.cost || 0; });
    const rows = [...g.entries()].sort((a, b) => (o.by === 'month' ? a[0].localeCompare(b[0]) : (b[1].amt + b[1].exp + b[1].rep) - (a[1].amt + a[1].exp + a[1].rep)));
    const T = rows.reduce((a, [, x]) => ({ amt: a.amt + x.amt, km: a.km + x.km, paid: a.paid + x.paid, exp: a.exp + x.exp, rep: a.rep + x.rep }), { amt: 0, km: 0, paid: 0, exp: 0, rep: 0 });
    const allCost = T.amt + T.exp + T.rep;
    box.innerHTML = `${filterBar(d)}${rangeBar(o, 'eb-r')}
      <div class="eb-kpis"><div class="eb-k hero"><small>Total cost ${ymLabel(o.from)} – ${ymLabel(o.to)}</small><b>${rs(allCost)}</b><em>bills + expenses + repairs</em></div>
        <div class="eb-k"><small>Bills</small><b>${rs(T.amt)}</b><em>${n0(T.km)} km · Rs ${n2(T.km ? T.amt / T.km : 0)}/km</em></div><div class="eb-k"><small>Other expenses</small><b>${rs(T.exp)}</b></div><div class="eb-k"><small>Repairs</small><b>${rs(T.rep)}</b></div>
        <div class="eb-k ${T.amt - T.paid > 0 ? 'warn' : 'good'}"><small>Unpaid bills</small><b>${rs(T.amt - T.paid)}</b></div><div class="eb-k"><small>All-in cost per km</small><b>${n2(T.km ? allCost / T.km : 0)}</b></div></div>
      <div class="eb-acts"><button class="btn outline small" type="button" id="eb-rdl">⬇ Download Excel</button></div>
      <div class="eb-tw"><table class="eb-t"><thead><tr><th>${GROUPS[o.by]}</th><th class="n">Bikes billed</th><th class="n">KM</th><th class="n">Bills (Rs)</th><th class="n">Rs / km</th><th class="n">Paid</th><th class="n">Unpaid</th><th class="n">Expenses</th><th class="n">Repairs</th><th class="n">Total cost</th><th class="n">Share</th></tr></thead>
      <tbody>${rows.map(([, x]) => { const tc = x.amt + x.exp + x.rep; return `<tr><td>${esc(x.name)}</td><td class="n">${x.bikes.size}</td><td class="n">${n0(x.km)}</td><td class="n">${n0(x.amt)}</td><td class="n">${x.km ? n2(x.amt / x.km) : '—'}</td><td class="n">${n0(x.paid)}</td><td class="n ${x.amt - x.paid > 0 ? 'eb-warn' : ''}">${n0(x.amt - x.paid)}</td><td class="n">${n0(x.exp)}</td><td class="n">${n0(x.rep)}</td><td class="n"><b>${n0(tc)}</b></td><td class="n">${pct(tc, allCost)}%</td></tr>`; }).join('') || '<tr><td colspan="11" class="hint" style="padding:18px">No bills or expenses in this period.</td></tr>'}</tbody>
      <tfoot><tr><td>Total</td><td></td><td class="n">${n0(T.km)}</td><td class="n">${n0(T.amt)}</td><td class="n">${n2(T.km ? T.amt / T.km : 0)}</td><td class="n">${n0(T.paid)}</td><td class="n">${n0(T.amt - T.paid)}</td><td class="n">${n0(T.exp)}</td><td class="n">${n0(T.rep)}</td><td class="n">${n0(allCost)}</td><td class="n">100%</td></tr></tfoot></table></div>`;
    wireBar(() => billReport()); wireRange(o, 'eb-r', () => billReport());
    document.getElementById('eb-rdl').onclick = async () => {
      try { await ensureXLSX(); const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map(([, x]) => ({ [GROUPS[o.by]]: x.name, 'Bikes billed': x.bikes.size, KM: x.km, Bills: x.amt, 'Rs per km': x.km ? Math.round((x.amt / x.km) * 100) / 100 : '', Paid: x.paid, Unpaid: x.amt - x.paid, Expenses: x.exp, Repairs: x.rep, 'Total cost': x.amt + x.exp + x.rep }))), 'Report');
        const det = []; d.bills.forEach((r) => { const ym = String(r.month).slice(0, 7); const b = bikes.get(r.bike_id); if (!b || !inR(ym)) return; det.push({ Month: ymLabel(ym), Company: coOf(b).name || '', 'Reg no': b.reg_no || '', 'Chassis no': b.chassis_no || '', 'Used for': USE[b.use_for][0], Region: regName(b.region_id), City: b.city || '', 'Bill no': r.bill_no || '', Amount: +r.amount || 0, KM: +r.km || 0, Paid: r.paid ? 'Yes' : 'No' }); });
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(det.length ? det : [{ Month: 'No bills' }]), 'All bills');
        XLSX.writeFile(wb, `e-bike-billing-${o.from}-to-${o.to}.xlsx`); } catch (e) { toast(String(e.message || e)); }
    };
  }
  function expenses() {
    const d = E.d; const box = document.getElementById('eb-bb');
    const top = document.getElementById('topbar-actions');
    top.innerHTML = anyWrite() ? '<button class="btn" type="button" id="eb-xadd">+ Add expense</button>' : '';
    const xa = document.getElementById('eb-xadd'); if (xa) xa.onclick = () => expForm(null);
    const list = d.exps.filter((x) => { if (!x.bike_id) return !E.f.reg && !E.f.city && !E.f.use && (!E.f.co || x.company_id === E.f.co); const b = d.bikeById.get(x.bike_id); return b && bikeMatch(b, { ...E.f, st: '' }); }).slice().sort((a, b) => String(b.exp_date).localeCompare(String(a.exp_date)));
    const tot = list.reduce((a, x) => a + (+x.amount || 0), 0);
    box.innerHTML = `${filterBar(d, { search: true, extra: `<span class="eb-sub" style="margin-left:auto">Total: <b>${rs(tot)}</b></span>` })}
      <div class="eb-note">Costs other than the monthly bill: purchase, registration, insurance, accessories, battery, etc. Repair costs are entered on the Repairs page. A company-wide cost can be saved without a bike.</div>
      <div class="eb-tw"><table class="eb-t"><thead><tr><th>Date</th><th>Type</th><th>Bike</th><th>Company</th><th class="n">Amount</th><th>Note</th><th></th></tr></thead>
      <tbody>${list.map((x) => { const b = x.bike_id ? d.bikeById.get(x.bike_id) : null; const c = b ? coOf(b) : d.coById.get(x.company_id) || {}; const w = b ? canWrite(b) : full();
        return `<tr><td>${fd(x.exp_date)}</td><td>${esc(x.kind)}</td><td>${b ? `<b>${esc(b.reg_no || b.chassis_no || '')}</b>` : '<span class="eb-sub">General</span>'}</td><td>${c.name ? logo(c, 20) : '—'}</td><td class="n">${n0(x.amount)}</td><td class="w">${esc(x.note || '')}</td>
        <td>${w ? `<button class="btn small outline" type="button" data-xe="${x.id}">✎</button><button class="btn small outline" type="button" data-xd="${x.id}">✕</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="7" class="hint" style="padding:18px">No expenses yet.</td></tr>'}</tbody></table></div>`;
    wireBar(() => expenses());
    box.querySelectorAll('[data-xe]').forEach((x) => { x.onclick = () => expForm(d.exps.find((e) => e.id === x.dataset.xe)); });
    box.querySelectorAll('[data-xd]').forEach((x) => { x.onclick = async () => { if (!confirm('Delete this expense?')) return; const { error } = await sb.from('ebike_expenses').delete().eq('id', x.dataset.xd); if (error) { toast(err(error)); return; } toast('Deleted'); await load(true); expenses(); }; });
  }
  function expForm(x) {
    const d = E.d; const bikes = d.bikes.filter(canWrite);
    openModal(`<h2 style="margin-top:0">${x ? 'Edit expense' : 'Add expense'}</h2><form id="eb-xf">
      <div class="eb-three"><div class="form-row"><label>Date</label><input type="date" id="eb-xd" value="${esc(x ? x.exp_date : today())}" required></div><div class="form-row"><label>Type</label><select id="eb-xk">${EXP.map((k) => `<option ${x && x.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div><div class="form-row"><label>Amount (Rs)</label><input type="number" min="0" id="eb-xa" value="${esc(x ? x.amount : '')}" required></div></div>
      <div class="eb-two"><div class="form-row"><label>Bike</label><select id="eb-xb">${full() ? '<option value="">— General (no bike) —</option>' : ''}${bikes.map((b) => `<option value="${b.id}" ${x && x.bike_id === b.id ? 'selected' : ''}>${esc(b.reg_no || b.chassis_no || '')} · ${esc(coOf(b).code || '')}</option>`).join('')}</select></div>
        <div class="form-row"><label>Company (for a general cost)</label><select id="eb-xc"><option value="">—</option>${d.companies.map((c) => `<option value="${c.id}" ${x && x.company_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div></div>
      <div class="form-row"><label>Note</label><input id="eb-xn" value="${esc(x ? x.note || '' : '')}"></div><button class="btn-primary" type="submit" id="eb-xgo">Save</button></form>`);
    const $ = (q) => document.getElementById(q);
    $('eb-xf').onsubmit = async (ev) => {
      ev.preventDefault();
      const bid = $('eb-xb').value || null; const b = bid ? d.bikeById.get(bid) : null;
      const p = { exp_date: $('eb-xd').value, kind: $('eb-xk').value, amount: +$('eb-xa').value || 0, bike_id: bid, company_id: b ? b.company_id : ($('eb-xc').value || null), note: $('eb-xn').value.trim() || null };
      $('eb-xgo').disabled = true;
      const r = x ? await sb.from('ebike_expenses').update(p).eq('id', x.id) : await sb.from('ebike_expenses').insert(p);
      $('eb-xgo').disabled = false; if (r.error) { toast(err(r.error)); return; }
      closeModal(); toast('Saved'); await load(true); expenses();
    };
  }

  // ---------------------------------------------------------------- SAVINGS
  async function pageSavings() {
    const d = E.d; const main = document.getElementById('main-content'); const o = E.sav;
    const rates = await fuelRates();
    const cfg = d.set.fuel_rate || {};
    const bikes = new Map(d.bikes.filter((b) => bikeMatch(b, { ...E.f, st: '', q: '' })).map((b) => [b.id, b]));
    const g = new Map(); const used = new Map();
    d.bills.forEach((r) => {
      const ym = String(r.month).slice(0, 7); const b = bikes.get(r.bike_id); if (!b || ym < o.from || ym > o.to) return;
      const rt = rateFor(rates, b.use_for, ym); used.set(b.use_for + '|' + ym, Object.assign({ label: (USE[b.use_for] || [''])[0] + ' · ' + ymLabel(ym) }, rt));
      const [k, n] = groupKey(o.by, b, ym);
      let x = g.get(k); if (!x) g.set(k, x = { key: k, name: n, km: 0, bill: 0, fuel: 0 });
      x.km += +r.km || 0; x.bill += +r.amount || 0; x.fuel += (+r.km || 0) * rt.rate;
    });
    const rows = [...g.values()].sort((a, b) => (o.by === 'month' ? String(a.key).localeCompare(String(b.key)) : (b.fuel - b.bill) - (a.fuel - a.bill)));
    const T = rows.reduce((a, x) => ({ km: a.km + x.km, bill: a.bill + x.bill, fuel: a.fuel + x.fuel }), { km: 0, bill: 0, fuel: 0 });
    const save = T.fuel - T.bill;
    const maxV = Math.max(1, ...rows.map((x) => Math.max(x.fuel, x.bill)));
    main.innerHTML = `
      <div class="eb-note">For each monthly bill: <b>fuel cost</b> = KM used × fuel Rs per km. ${cfg.mode === 'manual' ? `Using the <b>typed rates</b> from Settings (Home Sampling Rs ${n2(cfg.home_sampling)}/km · Courier Rs ${n2(cfg.courier)}/km).` : 'Rs per km comes from <b>Fuel Trends</b> for the same month (Home Sampling bikes use the Home Sampling category, courier bikes the Courier category; if that month is not uploaded yet, the latest earlier month is used).'} ${full() ? 'You can switch to a typed rate in E-Bike Access & Settings.' : ''}</div>
      ${filterBar(d)}${rangeBar(o, 'eb-s')}
      <div class="eb-kpis"><div class="eb-k hero"><small>Saving ${ymLabel(o.from)} – ${ymLabel(o.to)}</small><b>${rs(save)}</b><em>${pct(save, T.fuel)}% less than fuel</em></div>
        <div class="eb-k"><small>KM on e-bikes</small><b>${n0(T.km)}</b></div><div class="eb-k"><small>E-bike bills</small><b>${rs(T.bill)}</b><em>Rs ${n2(T.km ? T.bill / T.km : 0)} per km</em></div>
        <div class="eb-k"><small>Same KM on fuel bikes</small><b>${rs(T.fuel)}</b><em>Rs ${n2(T.km ? T.fuel / T.km : 0)} per km</em></div></div>
      <div class="eb-grid"><div class="eb-card"><h3>E-bike bill vs fuel cost</h3>${rows.length ? `<div class="eb-hb">${rows.slice(0, 14).map((x) => `<div><span title="${esc(x.name)}">${esc(x.name)}</span><i style="display:flex;flex-direction:column;gap:2px;height:14px;background:none"><em class="a" style="height:6px;width:${Math.max(2, Math.round((x.fuel / maxV) * 100))}%"></em><em style="height:6px;width:${Math.max(2, Math.round((x.bill / maxV) * 100))}%"></em></i><strong class="${x.fuel - x.bill >= 0 ? 'eb-good' : 'eb-bad'}">${n0(x.fuel - x.bill)}</strong></div>`).join('')}</div>
        <div class="eb-sub" style="margin-top:8px"><span style="display:inline-block;width:10px;height:6px;border-radius:3px;background:#e0a02a"></span> fuel cost &nbsp; <span style="display:inline-block;width:10px;height:6px;border-radius:3px;background:#1E2A6E"></span> e-bike bill &nbsp; · right: saving (Rs)</div>` : '<p class="hint">No bills in this period.</p>'}</div>
        <div class="eb-card"><h3>Fuel rates used</h3>${used.size ? `<table class="eb-t"><tbody>${[...used.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(0, 24).map(([k, v]) => `<tr><td>${esc(v.label)}</td><td class="n">Rs ${n2(v.rate)}/km</td><td class="eb-sub">${esc(v.src)}</td></tr>`).join('')}</tbody></table>` : '<p class="hint">—</p>'}</div></div>
      <div class="eb-acts"><button class="btn outline small" type="button" id="eb-sdl">⬇ Download Excel</button></div>
      <div class="eb-tw free"><table class="eb-t"><thead><tr><th>${GROUPS[o.by]}</th><th class="n">KM</th><th class="n">E-bike bill</th><th class="n">E-bike Rs/km</th><th class="n">Fuel Rs/km</th><th class="n">Fuel cost (same KM)</th><th class="n">Saving (Rs)</th><th class="n">Saving %</th></tr></thead>
      <tbody>${rows.map((x) => `<tr><td>${esc(x.name)}</td><td class="n">${n0(x.km)}</td><td class="n">${n0(x.bill)}</td><td class="n">${x.km ? n2(x.bill / x.km) : '—'}</td><td class="n">${x.km ? n2(x.fuel / x.km) : '—'}</td><td class="n">${n0(x.fuel)}</td><td class="n ${x.fuel - x.bill >= 0 ? 'eb-good' : 'eb-bad'}">${n0(x.fuel - x.bill)}</td><td class="n">${pct(x.fuel - x.bill, x.fuel)}%</td></tr>`).join('') || '<tr><td colspan="8" class="hint" style="padding:18px">Add monthly bills (with KM) on the Billing page to see savings.</td></tr>'}</tbody>
      <tfoot><tr><td>Total</td><td class="n">${n0(T.km)}</td><td class="n">${n0(T.bill)}</td><td class="n">${n2(T.km ? T.bill / T.km : 0)}</td><td class="n">${n2(T.km ? T.fuel / T.km : 0)}</td><td class="n">${n0(T.fuel)}</td><td class="n">${n0(save)}</td><td class="n">${pct(save, T.fuel)}%</td></tr></tfoot></table></div>`;
    wireBar(() => pageSavings()); wireRange(o, 'eb-s', () => pageSavings());
    document.getElementById('eb-sdl').onclick = async () => { try { await ensureXLSX(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map((x) => ({ [GROUPS[o.by]]: x.name, KM: x.km, 'E-bike bill': x.bill, 'E-bike Rs/km': x.km ? +(x.bill / x.km).toFixed(2) : '', 'Fuel Rs/km': x.km ? +(x.fuel / x.km).toFixed(2) : '', 'Fuel cost (same KM)': Math.round(x.fuel), Saving: Math.round(x.fuel - x.bill), 'Saving %': pct(x.fuel - x.bill, x.fuel) }))), 'Savings'); XLSX.writeFile(wb, `e-bike-savings-${o.from}-to-${o.to}.xlsx`); } catch (e) { toast(String(e.message || e)); } };
  }

  // ---------------------------------------------------------------- ACCESS & SETTINGS
  async function pageAccess() {
    const d = E.d; const main = document.getElementById('main-content');
    const people = await loadPeople();
    let acc = [];
    try { const r = await sb.from('ebike_access').select('*'); acc = r.data || []; } catch (_e) { /* */ }
    const pName = (id) => (people.find((p) => p.id === id) || {}).name || '(unknown user)';
    const pRole = (id) => (people.find((p) => p.id === id) || {}).role;
    const ct = d.set.courier_total || {}; const fr = d.set.fuel_rate || {};
    const cs = cities(d);
    main.innerHTML = `
      <div class="eb-card" style="margin-bottom:14px"><h3>Who can do what — without any setting</h3>
        <div class="eb-sub" style="line-height:1.7">• <b>Super Admin</b> and <b>Inventory Coordinator</b>: everything (add, issue, repairs, bills, settings).<br>
        • <b>Courier Supervisor</b>: manages courier e-bikes and sees courier Fuel Trends.<br>• <b>Admin</b>: sees everything, changes nothing.<br>
        • <b>Area Incharge, Regional POC, Coordinator</b>: see their own regions, change nothing.<br>• <b>Riders / anyone holding a bike</b>: “My E-Bike” and fault reporting.<br>
        • Anyone else (e.g. a <b>General user</b>), or to give more: add the person below with the pages, regions, cities and riders / couriers they may see, and tick “Can manage” to let them add, issue and bill inside that scope.</div></div>
      ${isSuperAdmin() ? `<div class="eb-card" style="margin-bottom:14px"><h3>People with e-bike access <button class="btn small" type="button" id="eb-aadd" style="margin-left:auto">+ Give access</button></h3>
        <div class="eb-tw free"><table class="eb-t"><thead><tr><th>Person</th><th>Can manage</th><th>Pages</th><th>Regions</th><th>Cities</th><th>Riders / couriers</th><th></th></tr></thead><tbody>
        ${acc.map((a) => `<tr><td><b>${esc(pName(a.user_id))}</b><div class="eb-sub">${esc(ROLE_LABEL[pRole(a.user_id)] || '')}</div></td><td>${a.can_manage ? '<span class="eb-good">✓ Yes</span>' : 'Read only'}</td>
          <td class="w">${(a.pages || []).length ? a.pages.map((p) => esc(NAV_LABEL[p] || p)).join(', ') : 'All pages'}</td><td class="w">${(a.region_ids || []).length ? a.region_ids.map((r) => esc(regName(r))).join(', ') : 'All'}</td>
          <td class="w">${(a.cities || []).length ? esc(a.cities.join(', ')) : 'All'}</td><td>${(a.uses || []).length ? a.uses.map((u) => esc(USE[u][0])).join(', ') : 'All'}</td>
          <td><button class="btn small outline" type="button" data-ae="${a.user_id}">✎</button><button class="btn small outline" type="button" data-ad="${a.user_id}">✕</button></td></tr>`).join('') || '<tr><td colspan="7" class="hint">Nobody added yet.</td></tr>'}</tbody></table></div></div>` : ''}
      <div class="eb-grid">
        <div class="eb-card"><h3>Companies</h3>${d.companies.map((c) => `<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">${logo(c, 30)}<div style="flex:1"><b>${esc(c.name)}</b> <span class="eb-sub">${esc(c.code)}${c.contact ? ' · ' + esc(c.contact) : ''}${c.active === false ? ' · not used' : ''}</span></div><button class="btn small outline" type="button" data-ce="${c.id}">✎</button></div>`).join('')}
          <button class="btn outline small" type="button" id="eb-cadd">+ Add company</button></div>
        <div class="eb-card"><h3>Fuel rate for “Savings”</h3><form id="eb-frf">
          <div class="eb-seg" style="margin-bottom:10px"><label><input type="radio" name="eb-fm" value="trends" ${fr.mode !== 'manual' ? 'checked' : ''}> From Fuel Trends</label><label><input type="radio" name="eb-fm" value="manual" ${fr.mode === 'manual' ? 'checked' : ''}> Typed rate</label></div>
          <div class="eb-three"><div class="form-row"><label>Home Sampling Rs/km</label><input type="number" step="0.01" min="0" id="eb-fh" value="${esc(fr.home_sampling ?? '')}"></div><div class="form-row"><label>Courier Rs/km</label><input type="number" step="0.01" min="0" id="eb-fc" value="${esc(fr.courier ?? '')}"></div><div class="form-row"><label>Other Rs/km</label><input type="number" step="0.01" min="0" id="eb-fo" value="${esc(fr.other ?? '')}"></div></div>
          <button class="btn small" type="submit">Save</button></form></div>
        <div class="eb-card"><h3>Total couriers (for “Couriers pending”)</h3><p class="eb-sub" style="margin-top:0">Couriers are not on the roster, so type how many there are. Leave a city empty if not needed.</p><form id="eb-ctf">
          <div class="form-row"><label>All couriers (whole company)</label><input type="number" min="0" id="eb-ct-all" value="${esc(ct._all ?? '')}"></div>
          <div style="max-height:220px;overflow:auto">${cs.map((c) => `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><span style="flex:1">${esc(c)}</span><input type="number" min="0" data-ct="${esc(c)}" value="${esc(ct[c] ?? '')}" style="width:90px;height:32px;border:1px solid #dfe3ee;border-radius:7px;padding:0 7px"></div>`).join('')}</div>
          <button class="btn small" type="submit">Save</button></form></div>
      </div>`;
    const setSave = async (key, value) => { const { error } = await sb.from('ebike_settings').upsert({ key, value, updated_at: new Date().toISOString() }); if (error) { toast(err(error)); return false; } toast('Saved'); fuelCache = null; await load(true); return true; };
    document.getElementById('eb-frf').onsubmit = async (ev) => { ev.preventDefault(); const v = (id) => (document.getElementById(id).value === '' ? null : +document.getElementById(id).value); await setSave('fuel_rate', { mode: document.querySelector('input[name=eb-fm]:checked').value, home_sampling: v('eb-fh'), courier: v('eb-fc'), other: v('eb-fo') }); };
    document.getElementById('eb-ctf').onsubmit = async (ev) => { ev.preventDefault(); const o = {}; const all = document.getElementById('eb-ct-all').value; if (all !== '') o._all = +all; document.querySelectorAll('[data-ct]').forEach((x) => { if (x.value !== '') o[x.dataset.ct] = +x.value; }); await setSave('courier_total', o); };
    document.querySelectorAll('[data-ce]').forEach((x) => { x.onclick = () => coForm(d.coById.get(x.dataset.ce)); });
    document.getElementById('eb-cadd').onclick = () => coForm(null);
    const aa = document.getElementById('eb-aadd'); if (aa) aa.onclick = () => accForm(null, people, acc);
    document.querySelectorAll('[data-ae]').forEach((x) => { x.onclick = () => accForm(acc.find((a) => a.user_id === x.dataset.ae), people, acc); });
    document.querySelectorAll('[data-ad]').forEach((x) => { x.onclick = async () => { if (!confirm('Remove e-bike access for ' + pName(x.dataset.ad) + '?')) return; const { error } = await sb.from('ebike_access').delete().eq('user_id', x.dataset.ad); if (error) { toast(err(error)); return; } toast('Removed'); pageAccess(); }; });
  }
  function coForm(c) {
    openModal(`<h2 style="margin-top:0">${c ? 'Edit company' : 'Add company'}</h2><form id="eb-cf">
      <div class="eb-two"><div class="form-row"><label>Short code</label><input id="eb-cc" value="${esc(c ? c.code : '')}" required maxlength="8" placeholder="e.g. JBR"></div><div class="form-row"><label>Name</label><input id="eb-cn" value="${esc(c ? c.name : '')}" required></div></div>
      <div class="form-row"><label>Contact (person / phone)</label><input id="eb-cct" value="${esc(c ? c.contact || '' : '')}"></div>
      ${c ? `<div class="form-row"><label><input type="checkbox" id="eb-ca" ${c.active !== false ? 'checked' : ''} style="width:auto"> In use</label></div>` : ''}
      <p class="hint">JBR and ZYP show their logos. A new company shows its short code.</p><button class="btn-primary" type="submit">Save</button></form>`);
    document.getElementById('eb-cf').onsubmit = async (ev) => {
      ev.preventDefault();
      const p = { code: document.getElementById('eb-cc').value.trim().toUpperCase(), name: document.getElementById('eb-cn').value.trim(), contact: document.getElementById('eb-cct').value.trim() || null };
      if (c) p.active = document.getElementById('eb-ca').checked;
      const r = c ? await sb.from('ebike_companies').update(p).eq('id', c.id) : await sb.from('ebike_companies').insert(p);
      if (r.error) { toast(/unique|duplicate/i.test(r.error.message) ? 'This code is already used' : err(r.error)); return; }
      closeModal(); toast('Saved'); await load(true); pageAccess();
    };
  }
  function accForm(a, people, acc) {
    const d = E.d; const cs = cities(d);
    const has = new Set(acc.map((x) => x.user_id));
    const chk = (name, val, on, label) => `<label style="display:flex;gap:6px;align-items:center;font-size:13px;font-weight:500"><input type="checkbox" name="${name}" value="${esc(val)}" ${on ? 'checked' : ''} style="width:auto;height:auto"> ${esc(label)}</label>`;
    const grid = (html) => `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px;max-height:170px;overflow:auto;border:1px solid #e3e7f2;border-radius:10px;padding:8px">${html}</div>`;
    openModal(`<h2 style="margin-top:0">${a ? 'Change e-bike access' : 'Give e-bike access'}</h2><form id="eb-af">
      <div class="form-row"><label>Person</label>${a ? `<b>${esc((people.find((p) => p.id === a.user_id) || {}).name || '')}</b><input type="hidden" id="eb-au" value="${a.user_id}">` : `<select id="eb-au" required><option value="">— Select —</option>${people.filter((p) => !has.has(p.id)).map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.emp || '—')}) · ${esc(ROLE_LABEL[p.role] || p.role || '')}</option>`).join('')}</select>`}</div>
      <div class="form-row"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="eb-am" ${a && a.can_manage ? 'checked' : ''} style="width:auto;height:auto"> Can manage (add bikes, issue, take back, repairs, bills) inside the scope below</label></div>
      <div class="form-row"><label>Pages — none ticked = all</label>${grid(PAGES.map((p) => chk('eb-ap', p, a && (a.pages || []).includes(p), NAV_LABEL[p] || p)).join(''))}</div>
      <div class="form-row"><label>Regions — none ticked = all</label>${grid(regAll().filter((r) => r.active !== false).map((r) => chk('eb-ar', r.id, a && (a.region_ids || []).includes(r.id), r.name)).join(''))}</div>
      <div class="form-row"><label>Cities — none ticked = all</label>${grid(cs.map((c) => chk('eb-ac', c, a && (a.cities || []).map(lc).includes(lc(c)), c)).join('') || '<span class="eb-sub">No cities yet.</span>')}</div>
      <div class="form-row"><label>Riders / couriers — none ticked = all</label>${grid(Object.keys(USE).map((u) => chk('eb-auu', u, a && (a.uses || []).includes(u), USE[u][0])).join(''))}</div>
      <div class="form-row"><label>Note</label><input id="eb-an" value="${esc(a ? a.note || '' : '')}"></div>
      <button class="btn-primary" type="submit">Save</button></form>`);
    document.getElementById('eb-af').onsubmit = async (ev) => {
      ev.preventDefault();
      const uid = document.getElementById('eb-au').value; if (!uid) { toast('Please select the person'); return; }
      const vals = (n) => [...document.querySelectorAll(`input[name=${n}]:checked`)].map((x) => x.value);
      const p = { user_id: uid, can_manage: document.getElementById('eb-am').checked, pages: vals('eb-ap'), region_ids: vals('eb-ar'), cities: vals('eb-ac'), uses: vals('eb-auu'), note: document.getElementById('eb-an').value.trim() || null, updated_by: state.user.id, updated_at: new Date().toISOString() };
      const { error } = await sb.from('ebike_access').upsert(p);
      if (error) { toast(err(error)); return; }
      closeModal(); toast('Saved — the person sees the change after signing in again'); pageAccess();
    };
  }

  // ---------------------------------------------------------------- MY E-BIKE
  async function pageMy() {
    const main = document.getElementById('main-content');
    await window.fhEbInit();
    if (!E.mine.length) { main.innerHTML = emptyState('No e-bike is issued to you.'); return; }
    const ids = E.mine.map((i) => i.bike_id);
    const [bk, co, fl] = await Promise.all([sb.from('ebikes').select('*').in('id', ids), sb.from('ebike_companies').select('*'), sb.from('ebike_faults').select('*').in('bike_id', ids).order('created_at', { ascending: false })]);
    if (bk.error) { main.innerHTML = missing(bk.error) ? SETUP : `<div class="empty-state">${esc(err(bk.error))}</div>`; return; }
    const coById = new Map((co.data || []).map((c) => [c.id, c]));
    E.d = E.d || { coById, bikeById: new Map(), issues: [], openIssue: new Map(), openFault: new Map(), bikes: [], companies: co.data || [], faults: [], bills: [], exps: [], set: {} };
    E.d.coById = coById;
    main.innerHTML = `<div class="eb-my">${(bk.data || []).map((b) => { const i = E.mine.find((x) => x.bike_id === b.id) || {}; const c = coById.get(b.company_id) || {}; const other = i.holder1_id === state.user.id ? i.holder2_name : i.holder1_name; const open = (fl.data || []).find((f) => f.bike_id === b.id && ['reported', 'at_ho', 'at_factory'].includes(f.status));
      return `<div class="eb-card"><div class="eb-co">${logo(c, 40)}<div><b style="font-size:18px">${esc(b.reg_no || '—')}</b><div class="eb-sub">${esc(c.name || '')} ${esc(b.model || '')}</div></div></div>
        <dl><dt>Engine no</dt><dd class="eb-mono">${esc(b.engine_no || '—')}</dd><dt>Chassis no</dt><dd class="eb-mono">${esc(b.chassis_no || '—')}</dd><dt>Battery no</dt><dd>${esc(b.battery_no || '—')}</dd><dt>With me since</dt><dd>${fd(i.issued_date)}</dd>${other ? `<dt>Shared with</dt><dd>${esc(other)}</dd>` : ''}</dl>
        ${open ? `<p class="eb-warn" style="margin:0 0 8px">⚠ Problem reported: ${esc(open.fault)} — ${esc(FST[open.status][0])}</p>` : `<button class="btn" type="button" data-rf="${b.id}">⚠ Report a problem</button>`}</div>`; }).join('')}</div>
      ${(fl.data || []).length ? `<div class="eb-card" style="margin-top:14px"><h3>My reports</h3><table class="eb-t"><thead><tr><th>Date</th><th>Problem</th><th>Status</th><th>Note</th></tr></thead><tbody>${fl.data.map((f) => `<tr><td>${fd(f.reported_date)}</td><td class="w">${esc(f.fault)}${f.detail ? `<div class="eb-sub">${esc(f.detail)}</div>` : ''}</td><td>${chip(FST, f.status)}</td><td class="w">${esc(f.outcome || '')}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
    main.querySelectorAll('[data-rf]').forEach((x) => { x.onclick = () => { const b = (bk.data || []).find((y) => y.id === x.dataset.rf); faultForm(b, true); }; });
  }
})();
