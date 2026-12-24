// =====================================================================================
// logs.js — Logs (needs migration_97; migration_99 adds Fuel Trends upload lines + space & clean-up)
//   v206: new look (timeline grouped by day, who + one plain sentence, coloured area icons, summary with a small
//         activity chart), custom dates, each screen's 🕘 Logs shows ONLY that screen's records (e.g. E-Bike pages =
//         e-bike history only), Settings → Logs: one area at a time with counts (active area highlighted),
//         Super Admin: "Space & clean-up" (delete old log records).
//   Access: Super Admin, or "Logs — <area>" / "Logs — all" in Access Control.
// =====================================================================================
(function () {
  'use strict';
  const h = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dLocal = (iso) => new Date(iso);
  const dayKey = (iso) => { const d = dLocal(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const hhmm = (iso) => { const d = dLocal(iso); let H = d.getHours(); const ap = H >= 12 ? 'pm' : 'am'; H = H % 12 || 12; return `${H}:${String(d.getMinutes()).padStart(2, '0')} ${ap}`; };
  const dt = (iso) => (iso ? `${dLocal(iso).getDate()} ${MON[dLocal(iso).getMonth()]} ${dLocal(iso).getFullYear()}, ${hhmm(iso)}` : '');
  const ymd = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? `${+m[3]} ${MON[+m[2] - 1]} ${m[1]}` : String(s || ''); };
  const CAT = { roster: 'Roster', profiles: 'Profiles & access', requests: 'Requests', tasks: 'Tasks', circulars: 'Circulars', tools: 'Tools', resigned: 'Resigned staff', fuel: 'Fuel', devices: 'POS / Printers / E-bikes', queries: 'Queries', settings: 'Settings', errors: 'Errors & failed sign-ins' };
  const ICON = { roster: ['📋', '#2a8fa8'], profiles: ['👤', '#6a4fb3'], requests: ['📨', '#1E2A6E'], tasks: ['✅', '#2e7d4f'], circulars: ['📢', '#d9962b'], tools: ['🧰', '#8a5a2b'], resigned: ['🚪', '#b5483a'], fuel: ['⛽', '#e07b2a'], devices: ['🔌', '#4a5fb5'], queries: ['💬', '#0f8f8f'], settings: ['⚙️', '#5a6385'], errors: ['⚠️', '#c0392b'] };
  // which records each screen shows (only that screen's own records)
  function PAGE(v) {
    const S = (cats, keep) => ({ cats, keep: keep || null });
    if (/^(roster|roster_ai|roster_log|rc_requests|hierarchy)$/.test(v)) return S(['roster']);
    if (v === 'team') return S(['profiles']);
    if (['requests', 'tasks', 'circulars', 'queries'].includes(v)) return S([v]);
    if (/^(tools|expiries)$/.test(v)) return S(['tools'], (r) => r.src !== 'bike_backup');
    if (v === 'resigned') return S(['resigned']);
    if (/^fr_/.test(v)) return S(['fuel'], (r) => r.src === 'fuel');
    if (/^ft_/.test(v)) return S(['fuel'], (r) => r.src === 'activity:fuel' || (r.src === 'fuel' && /cycle/i.test(r.entity || '')));
    if (/^eb_/.test(v)) return S(['devices'], (r) => r.src === 'ebike');
    if (/^pos_/.test(v)) return S(['devices'], (r) => r.src === 'pos');
    if (/^prn_/.test(v)) return S(['devices'], (r) => r.src === 'printer');
    if (/^(settings|regions)$/.test(v)) return S(['settings']);
    if (v === 'activitylog') return S(Object.keys(CAT));
    return S([]);
  }
  let MY = null, MYU = null;      // areas I may read (per signed-in person)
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

  // ---------------------------------------------------------------- one record → who + one plain sentence
  const WHO_ID = ['actor_id', 'actor', 'by_user', 'changed_by', 'created_by', 'done_by', 'author_id', 'entered_by', 'recorded_by', 'user_id', 'requested_by', 'decided_by'];
  const NAMES = {};
  async function names(rows) {
    const ids = [...new Set(rows.flatMap(r => WHO_ID.map(k => r[k]).filter(v => typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v))))].filter(id => !(id in NAMES));
    for (let i = 0; i < ids.length; i += 150) {
      try { const { data } = await sb.from('profiles').select('id, full_name, employee_id').in('id', ids.slice(i, i + 150)); (data || []).forEach(p => { NAMES[p.id] = p.full_name + (p.employee_id ? ' (' + p.employee_id + ')' : ''); }); } catch (_e) {}
      ids.slice(i, i + 150).forEach(id => { if (!(id in NAMES)) NAMES[id] = ''; });
    }
  }
  // e-bike registration / POS and printer serial numbers, so a line can name the item
  const ITEM = {};
  async function items(rows) {
    const want = [['ebike', 'bike_id', 'ebikes', 'id, reg_no, chassis_no', (x) => x.reg_no || x.chassis_no], ['pos', 'machine_id', 'pos_machines', 'id, sn', (x) => x.sn], ['printer', 'printer_id', 'prn_printers', 'id, sn', (x) => x.sn]];
    for (const [src, col, tb, sel, lab] of want) {
      const ids = [...new Set(rows.filter(r => r.src === src && r[col]).map(r => r[col]))].filter(id => !(id in ITEM));
      for (let i = 0; i < ids.length; i += 150) {
        try { const { data } = await sb.from(tb).select(sel).in('id', ids.slice(i, i + 150)); (data || []).forEach(x => { ITEM[x.id] = lab(x) || ''; }); } catch (_e) {}
        ids.slice(i, i + 150).forEach(id => { if (!(id in ITEM)) ITEM[id] = ''; });
      }
    }
  }
  const who = (r) => r.changed_by_name || r.by_name || (WHO_ID.map(k => NAMES[r[k]]).find(Boolean)) || (r.src === 'error' ? 'Not signed in' : r.src === 'bike_backup' ? 'System' : 'System');
  const catOf = (r) => { const s = r.src || ''; if (s.startsWith('activity:')) return s.split(':')[1]; return { roster: 'roster', roster_req: 'roster', request_update: 'requests', task_update: 'tasks', fuel: 'fuel', pos: 'devices', printer: 'devices', ebike: 'devices', exit: 'resigned', query: 'queries', bike_backup: 'tools', error: 'errors' }[s] || 'settings'; };
  const J = (v) => { if (v == null) return {}; if (typeof v === 'object') return v; try { const x = JSON.parse(v); return typeof x === 'object' && x ? x : { value: x }; } catch (_e) { return { value: v }; } };
  const words = (s) => String(s == null ? '' : s).replace(/_/g, ' ').trim();
  const lc1 = (s) => { s = words(s); return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; };
  const why = (r) => (r.reason && !/^[\s.\-–—]*$/.test(r.reason) ? ` — reason: “${r.reason}”` : '');
  const num = (v) => (v == null || v === '' || isNaN(+v) ? v : (+v).toLocaleString('en-US'));
  const brief = (o, skip) => Object.entries(J(o)).filter(([k, x]) => x != null && x !== '' && !(skip || []).includes(k) && typeof x !== 'object').slice(0, 4).map(([k, x]) => `${words(k)} ${/^\d{4}-\d{2}-\d{2}/.test(String(x)) ? ymd(x) : num(x)}`).join(', ');
  function sentence(r) {
    const src = r.src || '';
    if (src === 'fuel') {
      const nv = J(r.new_val), ov = J(r.old_val), P = nv.person || ov.person || '', Ps = P ? `${P}’s` : 'a';
      const cyc = nv.cycle || ov.cycle ? ` (cycle from ${ymd(nv.cycle || ov.cycle)})` : '';
      const a = words(r.action).toLowerCase(), e = words(r.entity).toLowerCase();
      if (e === 'claim') {
        const km = nv.approved != null ? ` — ${num(nv.approved)} KM approved` : nv.final != null ? ` — ${num(nv.final)} KM` : '';
        if (/send ?back/.test(a)) return `sent ${Ps} fuel claim back to the HOD${cyc}${why(r)}`;
        if (/submit/.test(a)) return `submitted ${Ps} fuel claim to the Super Admin${cyc}${km}`;
        if (/approv/.test(a)) return `approved ${Ps} fuel claim${cyc}${km}`;
        if (/reject/.test(a)) return `rejected ${Ps} fuel claim${cyc}${why(r)}`;
        if (/visits x km/.test(a)) return `worked out ${Ps} KM from visits: ${num(nv.visits)} visits × ${num(nv.per_visit_km)} KM${nv.final_km != null ? ' = ' + num(nv.final_km) + ' KM' : ''}`;
        return `${a} ${Ps} fuel claim${cyc}${why(r)}`;
      }
      if (/reading/.test(e)) {   // v226: "his own" when the rider edits his own reading, plus what changed
        const me = String(who(r) || '').replace(/\s*\(.*$/, '').trim().toLowerCase(), own = P && me && me === String(P).trim().toLowerCase();
        const day = nv.day || ov.day, whose = own ? 'his own' : Ps;
        const ch = ['opening', 'closing'].filter((k) => k in nv && nv[k] !== ov[k] && (ov[k] != null || nv[k] != null)).map((k) => `${k === 'opening' ? 'Opening' : 'Closing'} ${ov[k] != null ? num(ov[k]) : '—'} → ${nv[k] != null ? num(nv[k]) : '—'}`).join(', ');
        const what = `${e === 'reading' ? 'daily reading' : e}${day ? ' of ' + ymd(day) : ''}${ch ? ' — ' + ch : ''}`;
        if (/correction requested/.test(a)) return `asked the Super Admin to correct ${whose} ${what}${why(r)}`;   // v227
        if (/not saved/.test(a)) { const k = 'tried_closing' in nv ? 'Closing' : 'Opening', v = nv.tried_closing != null ? nv.tried_closing : nv.tried_opening; return `typed ${k} ${num(v)} for ${whose} daily reading${day ? ' of ' + ymd(day) : ''} — NOT saved (above the limit, not sent for a check)${nv.problem ? ': ' + String(nv.problem).split('\n')[0] : ''}`; }   // v228
        if (/^corrected/.test(a)) return `corrected ${Ps} ${what} (correction request approved)${why(r)}`;
        const verb = /^chang|^updat|^edit/.test(a) ? (own ? 'updated' : 'changed') : /^add|^sav|^enter/.test(a) ? 'entered' : a;
        return `${verb} ${whose} ${what}${why(r)}`;
      }
      if (e === 'bike number') { const o = typeof r.old_val === 'string' ? r.old_val : ov.value, n = typeof r.new_val === 'string' ? r.new_val : nv.value; return a === 'added' ? `added bike number ${n || ''}` : a === 'deleted' ? `deleted bike number ${o || ''}` : `changed a bike number${o ? ' from ' + o : ''}${n ? ' to ' + n : ''}${/exception/.test(a) ? ' (exception format)' : ''}`; }
      if (e === 'region hod') return 'changed the HOD of a fuel region';
      if (e === 'person info') return a === 'category' ? `set the fuel category of ${num(nv.people)} people${nv.category ? ' to ' + nv.category : ''}` : `${a} fuel details of ${P || 'a person'}`;
      if (e === 'visits') return `uploaded visits${cyc} — ${num(nv.saved)} saved${nv.not_found ? ', ' + num(nv.not_found) + ' not found' : ''}`;
      if (e === 'visit rate') return nv.km == null ? `removed the per-visit KM for ${words(nv.scope)}` : `set the per-visit KM for ${words(nv.scope)} to ${num(nv.km)}`;
      if (e === 'cycle') return `${a} for the cycle from ${ymd(r.entity_id || nv.cycle)}`;
      if (e === 'cleanup') return 'removed test data from the fuel review';
      return `updated ${e}${P ? ' of ' + P : ''}: ${a}${brief(nv, ['person']) ? ' (' + brief(nv, ['person']) + ')' : ''}${why(r)}`;
    }
    switch (src) {
      case 'roster': {
        const ch = J(r.changes), ks = Object.keys(ch), nm = `${r.rider_name || 'a rider'}${r.employee_id ? ' (' + r.employee_id + ')' : ''}`;
        if (r.action === 'added') return `added ${nm} to the roster`;
        if (r.action === 'deleted') return `deleted ${nm} from the roster`;
        if (r.action === 'removed') return `marked ${nm} as ${(ch.removal_reason && ch.removal_reason.new) || 'removed'}`;
        const parts = ks.map(k => `${words(k.replace(/_id$/, ''))} ${(ch[k] && ch[k].old) || '—'} → ${(ch[k] && ch[k].new) || '—'}`);
        return parts.length ? `changed ${nm}: ${parts.join('; ')}` : `${lc1(r.action)} ${nm}`;
      }
      case 'roster_req': return `asked for a roster change${r.kind ? ' (' + words(r.kind) + ')' : ''}${r.status ? ' — now ' + words(r.status) : ''}`;
      case 'request_update': { const m = r.message || r.note || r.comment || ''; return r.new_status || r.status ? `set a request to “${words(r.new_status || r.status)}”${m ? ': ' + m : ''}` : `wrote on a request${m ? ': ' + m : ''}`; }
      case 'task_update': { const m = r.message || r.note || r.comment || ''; return r.new_status || r.status ? `set a task to “${words(r.new_status || r.status)}”${m ? ': ' + m : ''}` : `wrote on a task${m ? ': ' + m : ''}`; }
      case 'pos': { const sn = ITEM[r.machine_id]; if (r.action === 'deleted') return `deleted POS machine${r.detail ? ' ' + r.detail : ''}`; return `updated POS machine${sn ? ' ' + sn : ''}: ${lc1(r.action)}${r.detail ? ' — ' + r.detail : ''}`; }
      case 'printer': { if (r.action === 'deleted') return `deleted barcode printer${r.detail ? ' ' + r.detail : ''}`; }
      // falls through
      case 'printer_': { const sn = ITEM[r.printer_id], dd = r.detail ? (typeof r.detail === 'object' ? brief(r.detail) : String(r.detail)) : ''; return `updated barcode printer${sn ? ' ' + sn : ''}: ${lc1(r.action)}${dd ? ' — ' + dd : ''}`; }
      case 'ebike': {
        const d = J(r.detail), reg = ITEM[r.bike_id] || d.reg_no || d.reg || '', bk = reg ? 'e-bike ' + reg : 'an e-bike', a = words(r.action).toLowerCase(); let m;
        if (/^issued/.test(a)) return `issued ${bk}${d.holder1_name ? ' to ' + d.holder1_name : ''}${d.holder2_name ? ' and ' + d.holder2_name : ''}${d.kind ? ' (' + words(d.kind) + ')' : ''}`;
        if (/return|taken back|took back/.test(a)) return `took back ${bk}${d.return_note ? ' — ' + d.return_note : ''}`;
        if (/^fault reported/.test(a)) return `reported a fault on ${bk}${d.fault ? ': ' + d.fault : ''}`;
        if ((m = /^fault (.+)$/.exec(a))) return `moved the fault of ${bk} to “${m[1].replace(/\bho\b/, 'HO')}”${d.cost ? ' — cost Rs ' + num(d.cost) : ''}`;
        if (/^bike added|^added/.test(a)) return `added ${bk}${d.use_for ? ' (for ' + words(d.use_for) + (d.city ? ', ' + d.city : '') + ')' : ''}`;
        if (/bill/.test(a)) return `saved ${d.month ? 'the ' + ymd(d.month).replace(/^\d+ /, '') + ' ' : 'a '}bill of ${bk}${d.amount != null ? ' — Rs ' + num(d.amount) : ''}${d.km != null ? ', ' + num(d.km) + ' KM' : ''}`;
        if (/expense/.test(a)) return `added an expense${reg ? ' for ' + bk : ''}${d.amount != null ? ' — Rs ' + num(d.amount) : ''}`;
        const rest = typeof r.detail === 'string' ? r.detail : brief(d, ['reg_no', 'reg', 'id', 'bike_id']);
        return `updated ${bk}: ${a}${rest ? ' (' + rest + ')' : ''}`;
      }
      case 'exit': return `marked “${words(r.item)}” as ${words(r.status)} on a resigned person’s exit checklist${r.note ? ' — ' + r.note : ''}`;
      case 'query': return r.body ? lc1(r.body) : 'updated a query';
      case 'bike_backup': return `tidied a bike number: ${r.old_value || '—'} → ${r.new_value || '—'}`;
      case 'error': { const m = String(r.message || 'something went wrong'); return /sign-?in|login|password/i.test(m) ? `could not sign in — ${m}` : `saw an error${r.page ? ' on “' + words(r.page) + '”' : ''}: ${m.length > 160 ? m.slice(0, 157) + '…' : m}`; }
      default: {   // activity log
        const a = words(r.action), t = words(r.entity_type).toLowerCase(), l = r.entity_label || '';
        if (/fuel data/.test(a)) return `${lc1(a)} in Fuel Trends — ${l}`;
        if (/cleaned logs/.test(a)) return `deleted old log records — ${l}`;
        return `${lc1(a)}${t && !a.toLowerCase().includes(t) && !/ (to|for)$/.test(a) ? ' ' + t : ''}${l ? (/ (to|for)$/.test(a) ? ' ' : ': ') + l : ''}`;
      }
    }
  }
  const kind = (s) => /delet|remov|clean|cancel/.test(s) ? ['del', 'Deleted'] : /reject|send back|sent .* back|could not|error|fail/.test(s) ? ['bad', 'Problem'] : /approv|resolv|clos|returned|done|submitted/.test(s) ? ['ok', 'Approved / done'] : /^(added|uploaded|created|issued|asked|wrote)/.test(s) ? ['add', 'Added'] : ['chg', 'Changed'];
  const plain = (r) => { const w = who(r), s = sentence(r); return (w && w !== 'System' ? w + ' ' : (w === 'System' ? 'The system ' : '')) + s; };

  async function load(cats, from, to, limit) {
    const { data, error } = await sb.rpc('fh_logs', { p_cats: cats, p_from: from || null, p_to: to || null, p_limit: limit || 500 });
    if (error) throw error;
    const rows = (data || []).sort((a, b) => String(b.at_).localeCompare(String(a.at_)));
    await Promise.all([names(rows), items(rows)]);
    return rows;
  }
  const NOTON = (e) => `<div class="flg-empty">${/fh_logs|fh_log_cats|schema cache|does not exist/i.test((e && e.message) || '') ? 'Logs are not switched on yet. Please run <b>migration_97.sql</b> in Supabase → SQL Editor.' : h((e && e.message) || e)}</div>`;

  // ---------------------------------------------------------------- the look
  function css() {
    if (document.getElementById('flg-css')) return;
    const s = document.createElement('style'); s.id = 'flg-css';
    s.textContent = `#fh-logbtn{margin-left:8px}.topbar{gap:6px}
#fh-errchip{background:#c0392b!important;color:#fff!important;border-radius:999px;font-weight:700}#fh-errchip.ok{background:rgba(255,255,255,.14)!important;color:#E8ECFF!important;font-weight:600;border:1px solid rgba(255,255,255,.22)}
.flg-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0 10px}
.flg-seg{display:inline-flex;background:#eef0f8;border-radius:999px;padding:3px;gap:2px;flex-wrap:wrap}
.flg-seg button{all:unset;cursor:pointer;font-size:12.5px;font-weight:600;color:#46506e;padding:5px 12px;border-radius:999px;white-space:nowrap}
.flg-seg button:hover{color:#1E2A6E}.flg-seg button.on{background:#1E2A6E;color:#fff;box-shadow:0 4px 10px -4px rgba(30,42,110,.6)}
.flg-cust{display:none;align-items:center;gap:5px;font-size:12.5px;color:#5a6385}.flg-cust.on{display:inline-flex}
.flg-cust input{height:30px;padding:0 6px;border:1px solid #d9deee;border-radius:8px;font:inherit;font-size:12.5px;width:auto}
.flg-q{height:32px;border:1px solid #d9deee;border-radius:999px;padding:0 12px;font:inherit;font-size:12.5px;min-width:170px;max-width:240px;flex:1}
.flg-sum{display:flex;flex-wrap:wrap;gap:14px;align-items:center;background:linear-gradient(135deg,#f5f7ff,#eef2ff);border:1px solid rgba(30,42,110,.08);border-radius:14px;padding:10px 14px;margin:0 0 10px}
.flg-sum .k b{display:block;font-size:20px;color:#1c2b6e;line-height:1.1}.flg-sum .k small{font-size:11.5px;color:#6b7390}
.flg-spark{margin-left:auto;display:flex;align-items:flex-end;gap:2px;height:34px}.flg-spark i{display:block;width:6px;border-radius:2px 2px 0 0;background:#9aa8e8;min-height:2px}.flg-spark i.hi{background:#1E2A6E}
.flg-list{max-height:58vh;overflow:auto;padding-right:4px}
.flg-day{position:sticky;top:0;z-index:1;background:rgba(255,255,255,.94);backdrop-filter:blur(6px);font-size:12px;font-weight:700;color:#5a6385;text-transform:uppercase;letter-spacing:.04em;padding:8px 2px 6px;border-bottom:1px solid #eef0f7}
.flg-day span{font-weight:500;text-transform:none;letter-spacing:0;color:#9aa1bb;margin-left:6px}
.flg-it{display:grid;grid-template-columns:62px 34px 1fr;gap:10px;align-items:start;padding:9px 2px;border-bottom:1px solid #f2f3f9;position:relative}
.flg-it:hover{background:#fafbff}
.flg-tm{font-size:11.5px;color:#7a829e;padding-top:8px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.flg-ic{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;font-size:15px;background:#f1f3fa;background:color-mix(in srgb,var(--c) 14%,#fff);border:1px solid color-mix(in srgb,var(--c) 30%,#fff)}
.flg-ln{font-size:13.5px;line-height:1.45;color:#232a45}.flg-ln b{color:#1c2b6e}
.flg-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:3px}
.flg-c{font-size:10.5px;font-weight:700;border-radius:999px;padding:1px 8px;background:#eef0f9;background:color-mix(in srgb,var(--c) 12%,#fff);color:var(--c);white-space:nowrap}
.flg-k{font-size:10.5px;font-weight:700;border-radius:6px;padding:1px 6px}.flg-k.add{background:#e6f4ec;color:#2e7d4f}.flg-k.chg{background:#eef0f9;color:#46506e}.flg-k.del{background:#fdecea;color:#b5483a}.flg-k.ok{background:#e3f2fb;color:#1f6f99}.flg-k.bad{background:#fff1e0;color:#b4630f}
.flg-d{all:unset;cursor:pointer;font-size:11.5px;color:#4a5fd0;font-weight:600}.flg-d:hover{text-decoration:underline}
.flg-tech{white-space:pre-wrap;word-break:break-word;background:#f6f7fc;border:1px solid #e3e6f2;border-radius:8px;padding:8px;font-size:11.5px;margin:6px 0 0;max-height:240px;overflow:auto;font-family:ui-monospace,Menlo,monospace}
.flg-more{display:block;margin:10px auto 4px}
.flg-empty{padding:30px 10px;text-align:center;color:#6b7390;font-size:13.5px}
.flg-wrap{display:grid;grid-template-columns:230px 1fr;gap:14px;align-items:start}
.flg-areas{display:flex;flex-direction:column;gap:3px;position:sticky;top:8px;background:#fff;border:1px solid rgba(30,42,110,.08);border-radius:14px;padding:8px}
.flg-areas button{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:10px;font-size:13px;color:#2b3350}
.flg-areas button em{font-style:normal;margin-left:auto;font-size:11.5px;color:#7a829e;background:#f1f3fa;border-radius:999px;padding:0 7px;min-width:18px;text-align:center}
.flg-areas button:hover{background:#f4f6ff}.flg-areas button.on{background:#1E2A6E;color:#fff;font-weight:700}.flg-areas button.on em{background:rgba(255,255,255,.2);color:#fff}
.flg-areas .ic{width:22px;text-align:center}
.flg-sp table{width:100%;border-collapse:collapse;font-size:12.8px}.flg-sp th,.flg-sp td{padding:7px 8px;border-bottom:1px solid #eef0f7;text-align:left}.flg-sp .n{text-align:right}
@media(max-width:760px){.flg-wrap{grid-template-columns:1fr}.flg-areas{position:static;flex-direction:row;flex-wrap:wrap}.flg-it{grid-template-columns:52px 30px 1fr;gap:8px}.flg-spark{display:none}}
html.fh-dark .flg-seg{background:#1b2350}html.fh-dark .flg-seg button{color:#c3ccf5}html.fh-dark .flg-seg button.on{background:#6d7ff0;color:#fff}
html.fh-dark .flg-q,html.fh-dark .flg-cust input{background:#141a3e;border-color:#2b3470;color:#e6e9ff}
html.fh-dark .flg-sum{background:linear-gradient(135deg,#1a2152,#161d48);border-color:#262f62}html.fh-dark .flg-sum .k b{color:#e6e9ff}
html.fh-dark .flg-day{background:rgba(20,26,62,.94);color:#aab4e6;border-color:#262f62}html.fh-dark .flg-it{border-color:#20285a}html.fh-dark .flg-it:hover{background:#1a2152}
html.fh-dark .flg-ln{color:#dfe5ff}html.fh-dark .flg-ln b{color:#fff}html.fh-dark .flg-ic{background:color-mix(in srgb,var(--c) 22%,#141a3e);border-color:color-mix(in srgb,var(--c) 40%,#141a3e)}
html.fh-dark .flg-c{background:color-mix(in srgb,var(--c) 25%,#141a3e);color:#e6e9ff}html.fh-dark .flg-tech{background:#10152e;border-color:#2f3870;color:#e6e9ff}
html.fh-dark .flg-areas{background:#171e46;border-color:#262f62}html.fh-dark .flg-areas button{color:#dfe5ff}html.fh-dark .flg-areas button:hover{background:#202a5c}html.fh-dark .flg-areas button.on{background:#6d7ff0}html.fh-dark .flg-areas button em{background:#202a5c;color:#c3ccf5}
html.fh-dark .flg-spark i{background:#4a5aa8}html.fh-dark .flg-spark i.hi{background:#9fb0ff}`;
    document.head.appendChild(s);
  }
  // period: preset days or custom from/to (dates, inclusive)
  const PER = [['1', 'Today'], ['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['365', '1 year'], ['c', 'Custom']];
  function range(P) {
    if (P.p === 'c' && P.from) { const f = new Date(P.from + 'T00:00:00'), t = P.to ? new Date(P.to + 'T23:59:59') : null; return [f.toISOString(), t ? t.toISOString() : null]; }
    if (P.p === '1') { const d = new Date(); d.setHours(0, 0, 0, 0); return [d.toISOString(), null]; }
    return [new Date(Date.now() - (+P.p || 30) * 864e5).toISOString(), null];
  }
  const barHtml = (P, pre) => `<div class="flg-bar"><div class="flg-seg" id="${pre}-per">${PER.map(([k, l]) => `<button type="button" data-p="${k}" class="${P.p === k ? 'on' : ''}" title="${k === 'c' ? 'Choose your own dates' : 'Show ' + l.toLowerCase()}">${l}</button>`).join('')}</div>
    <span class="flg-cust ${P.p === 'c' ? 'on' : ''}" id="${pre}-cust">From <input type="date" id="${pre}-f" value="${P.from || ''}"> to <input type="date" id="${pre}-t" value="${P.to || ''}"><button class="btn small" type="button" id="${pre}-go">Show</button></span>
    <span style="flex:1"></span><input class="flg-q" id="${pre}-q" placeholder="Search who or what…" value="${h(P.q || '')}"><button class="btn small outline" type="button" id="${pre}-x" title="Download these logs as Excel">⬇ Excel</button></div>`;
  function wireBar(root, pre, P, reload, redraw, rowsFn, name) {
    root.querySelectorAll(`#${pre}-per [data-p]`).forEach(b => b.onclick = () => {
      P.p = b.dataset.p; root.querySelectorAll(`#${pre}-per [data-p]`).forEach(x => { x.classList.toggle('on', x === b); x.style.removeProperty('background-color'); x.style.removeProperty('color'); delete x.dataset.fhA11yB; delete x.dataset.fhA11yC; });
      root.querySelector(`#${pre}-cust`).classList.toggle('on', P.p === 'c');
      if (P.p === 'c') { const f = root.querySelector(`#${pre}-f`); if (!f.value) { f.value = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10); } { const tt = root.querySelector(`#${pre}-t`); if (!tt.value) tt.value = new Date().toISOString().slice(0, 10); } f.focus(); return; }
      reload();
    });
    root.querySelector(`#${pre}-go`).onclick = () => { P.from = root.querySelector(`#${pre}-f`).value; P.to = root.querySelector(`#${pre}-t`).value; if (!P.from) { say('Choose the first date'); return; } if (P.to && P.to < P.from) { say('The second date is before the first'); return; } reload(); };
    let t; root.querySelector(`#${pre}-q`).oninput = (e) => { P.q = e.target.value; clearTimeout(t); t = setTimeout(redraw, 220); };
    root.querySelector(`#${pre}-x`).onclick = () => excel(rowsFn(), name());
  }
  const match = (r, q) => !q || (plain(r) + ' ' + (CAT[catOf(r)] || '')).toLowerCase().includes(q.toLowerCase());
  function summary(rows, P) {
    if (!rows.length) return '';
    const people = new Set(rows.map(who).filter(w => w && w !== 'System' && w !== 'Not signed in')).size;
    const byDay = new Map(); rows.forEach(r => { const k = dayKey(r.at_); byDay.set(k, (byDay.get(k) || 0) + 1); });
    const [f] = range(P), start = new Date(f), days = [];
    const end = P.p === 'c' && P.to ? new Date(P.to + 'T12:00:00') : new Date();
    for (let d = new Date(start); d <= end && days.length < 120; d.setDate(d.getDate() + 1)) days.push(dayKey(d.toISOString()));
    const vals = days.map(k => byDay.get(k) || 0), mx = Math.max(1, ...vals), busiest = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];
    const areas = new Map(); rows.forEach(r => { const c = catOf(r); areas.set(c, (areas.get(c) || 0) + 1); }); const topA = [...areas.entries()].sort((a, b) => b[1] - a[1])[0];
    return `<div class="flg-sum"><div class="k"><b>${rows.length.toLocaleString()}</b><small>record${rows.length === 1 ? '' : 's'}</small></div><div class="k"><b>${people}</b><small>${people === 1 ? 'person' : 'people'}</small></div>
      ${busiest ? `<div class="k"><b>${ymd(busiest[0]).replace(/ \d{4}$/, '')}</b><small>busiest day · ${busiest[1]}</small></div>` : ''}${topA && areas.size > 1 ? `<div class="k"><b>${ICON[topA[0]][0]} ${h(CAT[topA[0]])}</b><small>most active area</small></div>` : ''}
      ${days.length > 1 ? `<div class="flg-spark" title="Records per day">${vals.map((v, i) => `<i class="${v === mx && v ? 'hi' : ''}" style="height:${Math.max(2, Math.round(v / mx * 34))}px" title="${ymd(days[i])}: ${v}"></i>`).join('')}</div>` : ''}</div>`;
  }
  function timeline(rows, limit) {
    if (!rows.length) return '<div class="flg-empty">🗒️ No records for this period.<br><small>Try a longer period or another area.</small></div>';
    const today = dayKey(new Date().toISOString()), yest = dayKey(new Date(Date.now() - 864e5).toISOString());
    let out = '', last = '';
    rows.slice(0, limit).forEach((r, i) => {
      const k = dayKey(r.at_);
      if (k !== last) { last = k; const d = dLocal(r.at_); out += `<div class="flg-day">${k === today ? 'Today' : k === yest ? 'Yesterday' : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()]}<span>${ymd(k)}</span></div>`; }
      const c = catOf(r), [ic, col] = ICON[c] || ['•', '#5a6385'], s = sentence(r), [kc, kl] = kind(s), w = who(r);
      out += `<div class="flg-it" style="--c:${col}"><div class="flg-tm">${hhmm(r.at_)}</div><div class="flg-ic" title="${h(CAT[c] || '')}">${ic}</div>
        <div><div class="flg-ln"><b>${h(w === 'System' ? 'The system' : w)}</b> ${h(s)}</div>
          <div class="flg-meta"><span class="flg-c">${h(CAT[c] || '')}</span><span class="flg-k ${kc}">${kl}</span><button type="button" class="flg-d" data-tech="${i}" title="Show the exact record as saved (for checking)">details ▸</button></div>
          <div class="flg-tech" id="flg-t${i}" hidden>${h(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([kk]) => kk !== 'at_')), null, 2))}</div></div></div>`;
    });
    if (rows.length > limit) out += `<button type="button" class="btn small outline flg-more" data-more="1">Show more (${(rows.length - limit).toLocaleString()} left)</button>`;
    return out;
  }
  function wireList(box, rows, getLimit, setLimit) {
    box.querySelectorAll('[data-tech]').forEach(b => b.onclick = () => { const t = box.querySelector('#flg-t' + b.dataset.tech); t.hidden = !t.hidden; b.textContent = t.hidden ? 'details ▸' : 'hide ▾'; });
    const m = box.querySelector('[data-more]'); if (m) m.onclick = () => { setLimit(getLimit() + 200); };
  }
  async function excel(rows, name) {
    if (!rows.length) { say('Nothing to download'); return; }
    await ensureXLSX();
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map(r => ({ When: dt(r.at_), Who: who(r), Area: CAT[catOf(r)] || '', 'What happened': sentence(r), Technical: JSON.stringify(r) }))), 'Logs');
    const f = `fieldhub-logs-${name}-${new Date().toISOString().slice(0, 10)}.xlsx`;
    if (typeof fhSaveXlsx === 'function') fhSaveXlsx(wb, f); else XLSX.writeFile(wb, f);
  }

  // ---------------------------------------------------------------- pop-up for one screen
  async function popup(pg, title) {
    css();
    while (document.getElementById('active-modal')) closeModal();
    const P = { p: '30', q: '' }; let rows = [], lim = 150;
    openModal(`<div id="flg-pop"><h2 style="margin:0 0 4px">🕘 Logs — ${h(title)}</h2><p class="hint" style="margin:0 0 6px">Who changed what on this screen, newest first. All areas together are in Settings → Logs.</p>${barHtml(P, 'fp')}<div id="fp-sum"></div><div class="flg-list" id="fp-b"><div class="flg-empty">Loading…</div></div></div>`);
    const m = document.querySelector('#active-modal .modal'); if (m) { m.style.maxWidth = 'min(1080px,96vw)'; m.style.width = '96vw'; }
    const root = document.getElementById('flg-pop');
    const shown = () => rows.filter(r => match(r, P.q));
    const draw = () => { const list = shown(); root.querySelector('#fp-sum').innerHTML = summary(list, P); const b = root.querySelector('#fp-b'); b.innerHTML = timeline(list, lim); wireList(b, list, () => lim, (v) => { lim = v; draw(); }); };
    const reload = async () => {
      root.querySelector('#fp-b').innerHTML = '<div class="flg-empty">Loading…</div>'; lim = 150;
      try { const [f, t] = range(P); rows = (await load(pg.cats, f, t, 800)).filter(r => !pg.keep || pg.keep(r)); } catch (e) { root.querySelector('#fp-b').innerHTML = NOTON(e); return; }
      draw();
    };
    wireBar(root, 'fp', P, reload, draw, shown, () => (title || 'screen').toLowerCase().replace(/[^a-z0-9]+/g, '-'));
    reload();
  }
  window.fhLogsPopup = (cats, title) => popup({ cats, keep: null }, title);

  // ---------------------------------------------------------------- Settings → Logs (every area)
  const C = { cat: '*', p: '7', q: '', rows: [], lim: 150, key: '' };
  window.fhLogsCentre = async function (body) {
    css();
    const mine = await myCats();
    if (!mine.ready) { body.innerHTML = NOTON({ message: 'fh_log_cats' }); return; }
    if (C.cat !== '*' && !mine.includes(C.cat)) C.cat = '*';
    body.innerHTML = `<div class="flg-bar" style="margin-top:0"><p class="hint" style="margin:0;flex:1;min-width:240px">Every change the portal records, newest first. Pick an area on the left. Each screen also has its own 🕘 Logs button with only that screen's records.</p>${isSuperAdmin() ? '<button class="btn small outline" type="button" id="flg-space" title="See how much space the logs use and delete old records">🧹 Space & clean-up</button>' : ''}</div>
      ${barHtml(C, 'fc')}
      <div class="flg-wrap"><div class="flg-areas" id="fc-areas"></div><div><div id="fc-sum"></div><div class="flg-list" id="fc-b" style="max-height:66vh"><div class="flg-empty">Loading…</div></div></div></div>`;
    const shown = () => C.rows.filter(r => (C.cat === '*' || catOf(r) === C.cat) && match(r, C.q));
    const areas = () => {
      const cnt = {}; C.rows.filter(r => match(r, C.q)).forEach(r => { const c = catOf(r); cnt[c] = (cnt[c] || 0) + 1; });
      const tot = Object.values(cnt).reduce((a, b) => a + b, 0);
      body.querySelector('#fc-areas').innerHTML = `<button type="button" data-a="*" class="${C.cat === '*' ? 'on' : ''}" title="Show every area"><span class="ic">🗂️</span>All areas<em>${tot}</em></button>` +
        mine.map(k => `<button type="button" data-a="${k}" class="${C.cat === k ? 'on' : ''}" title="Show only ${h(CAT[k] || k)}"><span class="ic">${(ICON[k] || ['•'])[0]}</span>${h(CAT[k] || k)}<em>${cnt[k] || 0}</em></button>`).join('');
      body.querySelectorAll('#fc-areas [data-a]').forEach(b => b.onclick = () => { C.cat = b.dataset.a; C.lim = 150; areas(); draw(); });
    };
    const draw = () => { const list = shown(); body.querySelector('#fc-sum').innerHTML = summary(list, C); const b = body.querySelector('#fc-b'); b.innerHTML = timeline(list, C.lim); wireList(b, list, () => C.lim, (v) => { C.lim = v; draw(); }); };
    const reload = async () => {
      body.querySelector('#fc-b').innerHTML = '<div class="flg-empty">Loading…</div>'; C.lim = 150;
      try { const [f, t] = range(C); C.rows = await load(mine.slice(), f, t, 600); } catch (e) { body.querySelector('#fc-b').innerHTML = NOTON(e); return; }
      areas(); draw();
    };
    wireBar(body, 'fc', C, reload, () => { areas(); draw(); }, shown, () => (C.cat === '*' ? 'all' : C.cat));
    const sp = body.querySelector('#flg-space'); if (sp) sp.onclick = () => space();
    reload();
  };
  window.fhLogsErrors = () => { C.cat = 'errors'; C.p = '1'; settingsTab = 'logs'; navigateTo('settings'); };

  // ---------------------------------------------------------------- Super Admin: space & clean-up
  const mb = (b) => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  async function space() {
    openModal('<div class="flg-sp" id="flg-sp"><h2 style="margin-top:0">🧹 Logs — space & clean-up</h2><div class="flg-empty">Loading…</div></div>');
    const m = document.querySelector('#active-modal .modal'); if (m) m.style.maxWidth = 'min(860px,96vw)';
    const box = document.getElementById('flg-sp');
    const { data, error } = await sb.rpc('fh_logs_space');
    if (error) { box.innerHTML = `<h2 style="margin-top:0">🧹 Logs — space & clean-up</h2><div class="flg-empty">${/fh_logs_space|schema cache|does not exist/i.test(error.message || '') ? 'Please run <b>migration_99.sql</b> in Supabase → SQL Editor first.' : h(error.message)}</div>`; return; }
    const T = (data && data.tables) || [], tot = T.reduce((a, x) => a + (+x.bytes || 0), 0), def = new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10);
    box.innerHTML = `<h2 style="margin-top:0">🧹 Logs — space & clean-up</h2>
      <p class="hint" style="margin-top:0">Logs use <b>${mb(tot)}</b> of the database's ${mb(+data.db_bytes || 0)} (the free plan allows 500 MB). Deleting removes old records for good — download them first if you may need them. Requests, tasks and query conversations are never deleted here.</p>
      <table><thead><tr><th>Log</th><th class="n">Records</th><th class="n">Space</th><th>Oldest</th><th>Delete records older than</th><th></th></tr></thead><tbody>
      ${T.map((x, i) => `<tr><td>${h(x.label)}</td><td class="n">${(+x.rows).toLocaleString()}</td><td class="n">${mb(+x.bytes)}</td><td>${x.oldest ? ymd(x.oldest) : '—'}</td>
        <td><input type="date" id="fsp-d${i}" value="${def}" max="${new Date(Date.now() - 864e5).toISOString().slice(0, 10)}" style="height:30px;width:auto"></td><td><button class="btn small outline" type="button" data-sp="${i}" ${+x.rows ? '' : 'disabled'} title="Count and delete the older records">Delete…</button></td></tr>`).join('')}</tbody></table>`;
    box.querySelectorAll('[data-sp]').forEach(b => b.onclick = async () => {
      const x = T[+b.dataset.sp], d = box.querySelector('#fsp-d' + b.dataset.sp).value; if (!d) { say('Choose a date'); return; }
      const before = new Date(d + 'T00:00:00').toISOString();
      const c = await sb.rpc('fh_logs_purge', { p_tbl: x.tbl, p_before: before, p_dry: true });
      if (c.error) { say(c.error.message); return; }
      if (!+c.data) { say(`No ${x.label.toLowerCase()} records older than ${ymd(d)}`); return; }
      if (!confirm(`Delete ${(+c.data).toLocaleString()} records of "${x.label}" older than ${ymd(d)}?\n\nThis cannot be undone.`)) return;
      b.disabled = true;
      const r = await sb.rpc('fh_logs_purge', { p_tbl: x.tbl, p_before: before, p_dry: false });
      if (r.error) { b.disabled = false; say(r.error.message); return; }
      say(`${(+r.data).toLocaleString()} old records deleted`); space();
    });
  }

  // ---------------------------------------------------------------- the 🕘 Logs button on each screen + the errors chip
  let errAt = 0;
  async function tick() {
    if (typeof state === 'undefined' || !state.profile || !state.view) return;
    const tb = document.querySelector('.main-area .topbar'); if (!tb) return;
    const pg = PAGE(state.view), mine = await myCats();
    const can = pg.cats.filter(c => mine.includes(c));
    let b = document.getElementById('fh-logbtn');
    if (!can.length || state.view === 'settings' && settingsTab === 'logs') { if (b) b.remove(); }
    else {
      const key = state.view + ':' + can.join(',');
      if (!b) { b = document.createElement('button'); b.id = 'fh-logbtn'; b.type = 'button'; b.className = 'btn outline small'; tb.appendChild(b); }
      if (b.dataset.k !== key) {
        b.dataset.k = key; b.textContent = '🕘 Logs'; b.dataset.fht = '1';
        const title = (typeof NAV_LABEL === 'object' && NAV_LABEL[state.view]) || can.map(c => CAT[c]).join(', ');
        b.title = 'See who changed what and when on this screen';
        b.onclick = () => popup({ cats: can, keep: pg.keep }, title);
      }
    }
    // errors (Super Admin), checked every 5 minutes — v219: only errors NOT yet marked "handled" count; red when there are any; click = pop-up
    if (isSuperAdmin() && Date.now() - errAt > 300000) { errAt = Date.now(); errCount().catch(() => {}); }
  }
  // ---------------------------------------------------------------- v222: error button + pop-up — three steps: New → Read (to handle) → Handled
  //   Read     = seen_at (migration_103): hides it from the red button, stays in "Read — to handle"
  //   Handled  = handled_at + handled_note (migration_105): what you did, kept in "Handled"
  //   Without those columns everything is remembered on this device only.
  const ERR_DAYS = 14, LSK = () => 'fh_err_st_' + ((state.user && state.user.id) || '');
  const lsGet = () => { try { return JSON.parse(localStorage.getItem(LSK()) || '{}') || {}; } catch (_e) { return {}; } };
  const lsPut = (o) => { try { const k = Object.keys(o); if (k.length > 3000) k.slice(0, k.length - 3000).forEach((x) => delete o[x]); localStorage.setItem(LSK(), JSON.stringify(o)); } catch (_e) {} };
  let ERR_DB = null;   // true = read + handled columns exist on the server
  async function errFetch(limit) {
    const since = new Date(Date.now() - ERR_DAYS * 864e5).toISOString();
    if (ERR_DB !== false) {
      const r = await sb.from('error_logs').select('id, user_id, message, source, page, device, created_at, seen_at, handled_at, handled_note').gte('created_at', since).order('created_at', { ascending: false }).limit(limit || 500);
      if (!r.error) { ERR_DB = true; return r.data || []; }
      if (!/seen_at|handled_at|handled_note|column/i.test(r.error.message || '')) throw r.error;
      ERR_DB = false;
    }
    const r2 = await sb.from('error_logs').select('id, user_id, message, source, page, device, created_at').gte('created_at', since).order('created_at', { ascending: false }).limit(limit || 500);
    if (r2.error) throw r2.error;
    const st = lsGet(); return (r2.data || []).map((e) => { const x = st[e.id] || {}; return Object.assign(e, { seen_at: x.r || null, handled_at: x.h || null, handled_note: x.n || null }); });
  }
  const stOf = (e) => (e.handled_at ? 'done' : e.seen_at ? 'read' : 'new');
  function errCss() {
    if (document.getElementById('fher-css')) return;
    const st = document.createElement('style'); st.id = 'fher-css';
    st.textContent = `html body #fh-errchip.bad,html body .top-ribbon-actions #fh-errchip.bad{animation:fherPulse 2.2s ease-in-out infinite}
@keyframes fherPulse{0%,100%{box-shadow:0 0 0 3px rgba(217,48,37,.25)}50%{box-shadow:0 0 0 6px rgba(217,48,37,.08)}}
.fher-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px}
.fher-tabs button{border:1px solid #d6dbec;background:#fff;color:#33406e;border-radius:999px;padding:6px 13px;font:inherit;font-size:13px;cursor:pointer}
.fher-tabs button.on{background:#1E2A6E;border-color:#1E2A6E;color:#fff}.fher-tabs button b{margin-left:4px}
.fher-tabs button.n b{color:#d93025}.fher-tabs button.on b{color:#fff}
.fher-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 8px;padding:8px 10px;border-radius:10px;background:#f3f5fb;border:1px solid #e3e7f3;font-size:13px}
.fher-bar .sp{flex:1}
.fher-l{max-height:48vh;overflow:auto;border:1px solid #e6e9f3;border-radius:12px}
.fher-r{display:grid;grid-template-columns:auto 26px minmax(0,1fr);gap:10px;padding:10px 12px;border-bottom:1px solid #eef0f6;align-items:start}
.fher-r:last-child{border-bottom:0}.fher-r.pick{background:#f2f5ff}
.fher-r input[type=checkbox]{width:16px;height:16px;margin:4px 0 0;accent-color:#1E2A6E}
.fher-r .ic{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px}
.fher-r .ic.new{background:#ffe3e0;color:#b3261e}.fher-r .ic.read{background:#fff1d6;color:#a35a00}.fher-r .ic.done{background:#e3f4ea;color:#1f7a45}
.fher-r .m{font-weight:600;color:#1E2A6E;word-break:break-word}.fher-r .s{font-size:12px;color:#6b7392;margin-top:2px}
.fher-r .nt{font-size:12.5px;color:#1f7a45;margin-top:4px}
.fher-r details{font-size:12px;color:#6b7392;margin-top:4px}.fher-r details pre{white-space:pre-wrap;word-break:break-word;margin:4px 0 0;font-size:11.5px;background:#f6f7fb;border-radius:8px;padding:6px 8px}
.fher-hd{margin-top:10px;border:1.5px solid #9fd3b3;border-radius:12px;padding:10px 12px;background:#f1faf4}
.fher-hd h4{margin:0 0 6px;color:#1f7a45;font-size:14px}
.fher-hd .row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:8px;align-items:center;margin:6px 0;font-size:12.5px;line-height:1.35}
.fher-hd input{width:100%;box-sizing:border-box;height:32px;border:1px solid #cfe6d8;border-radius:8px;padding:0 9px;font:inherit;font-size:12.5px}
html.fh-dark .fher-tabs button{background:#1a2036;border-color:#343d63;color:#d5daf5}html.fh-dark .fher-tabs button.on{background:#4a5bd0;border-color:#4a5bd0}
html.fh-dark .fher-bar{background:#1f2540;border-color:#2e365a}html.fh-dark .fher-l{border-color:#2e365a}html.fh-dark .fher-r{border-color:#262d4a}html.fh-dark .fher-r.pick{background:#1d2547}
html.fh-dark .fher-r .m{color:#e6e9ff}html.fh-dark .fher-r details pre{background:#1f2540;color:#cfd5f3}html.fh-dark .fher-hd{background:#132a1e;border-color:#2c5a3e}html.fh-dark .fher-hd input{background:#0f1f17;border-color:#2c5a3e;color:#e6ffe9}`;
    document.head.appendChild(st);
  }
  async function errCount() {
    errCss();
    const host = document.querySelector('.top-ribbon-actions'); if (!host) return;
    let c = document.getElementById('fh-errchip');
    if (!c) { c = document.createElement('button'); c.id = 'fh-errchip'; c.className = 'ribbon-link'; c.type = 'button'; host.prepend(c); }
    c.onclick = () => errPopup();
    let list = []; try { list = await errFetch(500); } catch (_e) { return; }
    const n = list.filter((e) => stOf(e) === 'new').length;
    c.classList.toggle('ok', !n); c.classList.toggle('bad', !!n);
    [['background', 'linear-gradient(180deg,#ef4b3f,#c62a1f)'], ['color', '#fff'], ['border', '1px solid #ff8a80'], ['font-weight', '800']].forEach(([k, v]) => { if (n) c.style.setProperty(k, v, 'important'); else c.style.removeProperty(k); });
    c.textContent = n ? `⚠ ${n} new error${n === 1 ? '' : 's'}` : '✓ No new errors';
    c.title = n ? `${n} new error${n === 1 ? '' : 's'} (last ${ERR_DAYS} days) — click to read them` : `No new errors — click to see read and handled ones`; c.dataset.fht = '1';
  }
  window.fhErrRefresh = () => { errAt = Date.now(); return errCount(); };
  async function errPopup() {
    errCss();
    openModal(`<h2 style="margin-top:0">⚠ Errors & failed sign-ins</h2><div id="fher">Loading…</div>`);
    const box = document.getElementById('fher'); if (!box) return;
    const modal = box.closest('.modal'); if (modal) modal.style.maxWidth = 'min(900px, 96vw)';
    let list = [];
    try { list = await errFetch(500); } catch (e) { box.innerHTML = `<p class="hint">Could not load errors: ${h(e.message || e)}</p>`; return; }
    const ids = [...new Set(list.map((e) => e.user_id).filter(Boolean))]; const who = {};
    if (ids.length) { try { const r = await sb.from('profiles').select('id, full_name, employee_id').in('id', ids); (r.data || []).forEach((p) => { who[p.id] = p; }); } catch (_e) {} }
    const plain = (m) => { m = String(m || ''); if (/sign-?in|login|password|invalid login/i.test(m)) return 'Could not sign in: ' + m; if (/network|fetch|failed to fetch|offline/i.test(m)) return 'Network problem: ' + m; return m; };
    const S = { tab: list.some((e) => stOf(e) === 'new') ? 'new' : 'read', pick: new Set(), handling: false };
    async function save(arr, patch) {   // patch: { read: true } or { handled: { id: note } }
      const at = new Date().toISOString();
      if (ERR_DB) {
        if (patch.read) { const r = await sb.from('error_logs').update({ seen_at: at, seen_by: state.user.id }).in('id', arr.map((e) => e.id)).select('id'); if (r.error || !(r.data || []).length) { say(r.error ? 'Could not save: ' + r.error.message : 'Could not save — run migration_105 in Supabase first'); return false; } }
        else for (const e of arr) { const r = await sb.from('error_logs').update({ seen_at: e.seen_at || at, seen_by: state.user.id, handled_at: at, handled_by: state.user.id, handled_note: patch.handled[e.id] || null }).eq('id', e.id).select('id'); if (r.error || !(r.data || []).length) { say(r.error ? 'Could not save: ' + r.error.message : 'Could not save — run migration_105 in Supabase first'); return false; } }
      } else {
        const st = lsGet(); arr.forEach((e) => { const x = st[e.id] || {}; x.r = x.r || at; if (patch.handled) { x.h = at; x.n = patch.handled[e.id] || ''; } st[e.id] = x; }); lsPut(st);
      }
      arr.forEach((e) => { e.seen_at = e.seen_at || at; if (patch.handled) { e.handled_at = at; e.handled_note = patch.handled[e.id] || null; } });
      window.fhErrRefresh(); return true;
    }
    const paint = () => {
      const cnt = { new: 0, read: 0, done: 0 }; list.forEach((e) => cnt[stOf(e)]++);
      const shown = list.filter((e) => stOf(e) === S.tab);
      S.pick.forEach((id) => { if (!shown.some((e) => String(e.id) === id)) S.pick.delete(id); });
      const picked = shown.filter((e) => S.pick.has(String(e.id)));
      box.innerHTML = `<div class="fher-tabs">
          <button type="button" data-tab="new" class="${S.tab === 'new' ? 'on' : ''} n">🔴 New<b>${cnt.new}</b></button>
          <button type="button" data-tab="read" class="${S.tab === 'read' ? 'on' : ''}">👁 Read — to handle<b>${cnt.read}</b></button>
          <button type="button" data-tab="done" class="${S.tab === 'done' ? 'on' : ''}">✓ Handled<b>${cnt.done}</b></button>
          <span style="flex:1"></span><button type="button" id="fher-set">Open Settings → Logs</button></div>
        <div class="hint" style="margin:0 0 8px;font-size:12.5px">${S.tab === 'new' ? 'Tick the errors you have seen and press <b>👁 Mark as read</b> — they leave the red button and wait under “Read — to handle”.' : S.tab === 'read' ? 'Open <b>Details</b>, fix the problem, then tick and press <b>✓ Mark handled…</b> — write what you did for each one.' : 'Errors you have handled, with what you did. Nothing is ever deleted here.'}${ERR_DB === false ? ' <span style="color:#a35a00">(Remembered on this device only — run migration_103 and migration_105 to keep it on every device.)</span>' : ''}</div>
        ${S.tab !== 'done' && shown.length ? `<div class="fher-bar"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="fher-all" ${picked.length && picked.length === shown.length ? 'checked' : ''}> Select all</label><span>${picked.length} selected</span><span class="sp"></span>
          ${S.tab === 'new' ? `<button class="btn small outline" type="button" id="fher-read" ${picked.length ? '' : 'disabled'}>👁 Mark as read</button>` : ''}
          <button class="btn small" type="button" id="fher-hd" ${picked.length ? '' : 'disabled'}>✓ Mark handled…</button></div>` : ''}
        <div class="fher-l">${shown.map((e) => { const p = who[e.user_id] || {}, k = String(e.id), st = stOf(e); return `<div class="fher-r ${S.pick.has(k) ? 'pick' : ''}">${st !== 'done' ? `<input type="checkbox" data-pk="${h(k)}" ${S.pick.has(k) ? 'checked' : ''}>` : '<span></span>'}<div class="ic ${st}">${st === 'done' ? '✓' : st === 'read' ? '👁' : '!'}</div><div>
          <div class="m">${h(plain(e.message).slice(0, 220))}</div>
          <div class="s">${h(dt(e.created_at))} · ${h(p.full_name || (e.user_id ? 'a user' : 'not signed in'))}${p.employee_id ? ' (' + h(p.employee_id) + ')' : ''}${e.page ? ' · on “' + h(e.page) + '”' : ''}${e.handled_at ? ' · handled ' + h(dt(e.handled_at)) : e.seen_at ? ' · read ' + h(dt(e.seen_at)) : ''}</div>
          ${e.handled_at ? `<div class="nt">✓ ${h(e.handled_note || 'Handled (no remark)')}</div>` : ''}
          <details><summary>Details</summary><pre>${h(e.message || '')}\n\nWhere: ${h(e.source || '—')}\nDevice: ${h(e.device || '—')}</pre></details></div></div>`; }).join('') || `<p class="hint" style="padding:16px;margin:0">${S.tab === 'new' ? 'No new errors. 🎉' : S.tab === 'read' ? 'Nothing waiting to be handled.' : 'Nothing handled in the last ' + ERR_DAYS + ' days.'}</p>`}</div>
        ${S.handling && picked.length ? `<div class="fher-hd" id="fher-hdbox"><h4>✓ Mark ${picked.length} error(s) as handled — what did you do?</h4>
          <div class="row"><b>Same remark for all</b><input id="fher-same" placeholder="e.g. Reset his password and told him"></div>
          ${picked.map((e) => `<div class="row"><span>${h(plain(e.message).slice(0, 70))}<br><small style="color:#7a83a6;font-size:11.5px">${h(dt(e.created_at))}${(who[e.user_id] || {}).full_name ? ' · ' + h(who[e.user_id].full_name) : ''}</small></span><input data-nt="${h(String(e.id))}" placeholder="remark for this one"></div>`).join('')}
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button class="btn small outline" type="button" id="fher-hx">Cancel</button><button class="btn small" type="button" id="fher-hgo">Save as handled</button></div></div>` : ''}`;
      box.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { S.tab = b.dataset.tab; S.pick.clear(); S.handling = false; paint(); }));
      box.querySelector('#fher-set').onclick = () => { closeModal(); window.fhLogsErrors(); };
      box.querySelectorAll('[data-pk]').forEach((cb) => (cb.onchange = () => { if (cb.checked) S.pick.add(cb.dataset.pk); else S.pick.delete(cb.dataset.pk); paint(); }));
      const all = box.querySelector('#fher-all'); if (all) all.onchange = () => { if (all.checked) shown.forEach((e) => S.pick.add(String(e.id))); else S.pick.clear(); paint(); };
      const rd = box.querySelector('#fher-read'); if (rd) rd.onclick = async () => { if (await save(picked, { read: true })) { S.pick.clear(); say(`${picked.length} marked as read`); paint(); } };
      const hd = box.querySelector('#fher-hd'); if (hd) hd.onclick = () => { S.handling = true; paint(); const f = box.querySelector('#fher-same'); if (f) { f.focus(); f.closest('.fher-hd').scrollIntoView({ block: 'nearest' }); } };
      const same = box.querySelector('#fher-same'); if (same) same.oninput = () => box.querySelectorAll('[data-nt]').forEach((i) => { if (!i.dataset.own) i.value = same.value; });
      box.querySelectorAll('[data-nt]').forEach((i) => (i.oninput = () => { i.dataset.own = '1'; }));
      const hx = box.querySelector('#fher-hx'); if (hx) hx.onclick = () => { S.handling = false; paint(); };
      const hg = box.querySelector('#fher-hgo'); if (hg) hg.onclick = async () => {
        const notes = {}; let empty = 0; box.querySelectorAll('[data-nt]').forEach((i) => { notes[i.dataset.nt] = i.value.trim(); if (!notes[i.dataset.nt]) empty++; });
        if (empty && !confirm(`${empty} error(s) have no remark. Save them as handled anyway?`)) return;
        hg.disabled = true;
        if (await save(picked, { handled: notes })) { say(`${picked.length} marked as handled`); S.pick.clear(); S.handling = false; paint(); } else hg.disabled = false;
      };
    };
    paint();
  }
  window.fhErrPopup = errPopup;

  let q = 0;
  new MutationObserver(() => { if (!q) q = setTimeout(() => { q = 0; tick().catch(() => {}); }, 200); }).observe(document.documentElement, { childList: true, subtree: true });
})();
