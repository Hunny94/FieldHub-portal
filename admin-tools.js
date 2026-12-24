// admin-tools.js — v220 (23 Dec 2026) — "🛠 Admin Tools" console for the Super Admin
// A code-editor style page: each tool is a small script (.sql) whose values you type right inside the code.
//   ▶ Preview  = runs only the SELECT part and prints what it found (changes nothing)
//   ⚡ Run     = makes the change, after the "check before saving" window; every run is logged
// The scripts call fixed, reviewed database functions / table rules — there is NO "run any code" door,
// so a typo can never touch other data. "JavaScript" tab shows what the portal really sends.
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const AT = { cur: 'find_person', tab: 'sql', explain: true, last: null, hist: [], text: {}, done: null };

  // ---- menu, label, icon, page (app.js reads these)
  try {
    NAV_LABEL.admin_tools = 'Admin Tools';
    const g = NAV_GROUPS.find((x) => x.id === 'g_admin'); if (g && !g.items.includes('admin_tools')) g.items.push('admin_tools');
    if (typeof NAV_ICON_DEFAULT === 'object') NAV_ICON_DEFAULT.admin_tools = 'svg:wrench';
  } catch (_e) {}
  window.FH_NAV_HOOKS = window.FH_NAV_HOOKS || [];
  window.FH_NAV_HOOKS.push(() => (typeof isSuperAdmin === 'function' && state && state.profile && isSuperAdmin() ? ['admin_tools'] : []));
  window.FH_VIEWS = window.FH_VIEWS || {};
  window.FH_VIEWS.admin_tools = (main) => page(main);

  // ---- helpers
  const trimQ = (v) => String(v == null ? '' : v).trim();
  const safeLike = (v) => trimQ(v).replace(/[%_,()*\\]/g, ' ').trim();
  const isYmd = (v) => /^\d{4}-\d{2}-\d{2}$/.test(trimQ(v));
  const isYm = (v) => /^\d{4}-\d{2}$/.test(trimQ(v));
  const regName = (id) => ((state.regions || []).find((r) => r.id === id) || {}).name || '';
  const fmtN = (n) => (n == null || n === '' ? '' : Number(n).toLocaleString('en-US'));
  const dShow = (iso) => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? String(iso) : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  async function logRun(file, summary, reason) {
    try { await sb.from('activity_log').insert({ actor_id: state.user.id, action: 'ran an Admin Tools script', entity_type: 'settings', entity_label: `${file}: ${summary}${reason ? ' — reason: ' + reason : ''}`.slice(0, 400) }); } catch (_e) {}
  }
  function need(cond, msg) { if (!cond) throw new Error(msg); }

  // ---- the scripts
  // code: lines; {name} = a value you type in the code. why: plain-English comment per line (shown with 💡 Explain).
  const R = {
    find_person: {
      pat: { q: [/employee_id\s*=\s*'([^']*)'/i, /full_name\s+ilike\s*'%?([^%']*)%?'/i] },
      file: 'find_person.sql', kind: 'read', title: 'Find everything about one person',
      params: { q: { def: '10846', hint: 'Employee ID or part of the name' } },
      code: [
        "select full_name, employee_id, role, status, phone",
        "from profiles",
        "where employee_id = '{q}' or full_name ilike '%{q}%';",
        "",
        "select region, shift, status from roster_entries where rider_id in (<ids above>);",
        "select full_name, status, joining_date from roster_ojt where employee_id = '{q}' or full_name ilike '%{q}%';",
        "select full_name, employee_id, status from fr_people where employee_id = '{q}' or full_name ilike '%{q}%';",
      ],
      why: ['Pick the columns you want to see', 'from the table of logins (profiles)', 'the rows whose Employee ID matches, or whose name contains the text', '', 'the same people in the Roster', 'anyone in On Job Training', 'anyone on the Fuel Reimbursement list'],
      js: (P) => [`await sb.from('profiles').select('id, full_name, employee_id, role, status, phone').or("employee_id.eq.${P.q},full_name.ilike.*${P.q}*")`, `await sb.from('roster_entries').select('*').in('rider_id', ids)`, `await sb.from('roster_ojt').select('*') …`, `await sb.from('fr_people').select('*') …`],
      async preview(P) {
        const q = trimQ(P.q); need(q.length >= 2, 'Type at least 2 letters or the Employee ID.');
        const like = safeLike(q), byId = (t, cols) => sb.from(t).select(cols).eq('employee_id', q).limit(50), byName = (t, cols) => like.length >= 2 ? sb.from(t).select(cols).ilike('full_name', '%' + like + '%').limit(50) : Promise.resolve({ data: [] });
        const both = async (t, cols) => { const [a, b] = await Promise.all([byId(t, cols), byName(t, cols)]); if (a.error) throw a.error; const m = new Map(); [...(a.data || []), ...((b && b.data) || [])].forEach((x) => m.set(x.id, x)); return [...m.values()]; };
        const prof = await both('profiles', 'id, full_name, employee_id, role, status, phone');
        const out = [{ head: `profiles (${prof.length})`, cols: ['full_name', 'employee_id', 'role', 'status', 'phone'], rows: prof }];
        if (prof.length) { const r = await sb.from('roster_entries').select('*').in('rider_id', prof.map((p) => p.id)).limit(100); const nm = new Map(prof.map((p) => [p.id, p.full_name])); out.push({ head: `roster_entries (${(r.data || []).length})`, cols: ['name', 'region', 'status', 'day_off'], rows: (r.data || []).map((x) => ({ name: nm.get(x.rider_id), region: regName(x.region_id), status: x.status, day_off: x.day_off || x.weekly_off || '' })) }); }
        try { const o = await both('roster_ojt', 'id, full_name, employee_id, status, joining_date, region_id'); out.push({ head: `roster_ojt (${o.length})`, cols: ['full_name', 'employee_id', 'status', 'joining_date', 'region'], rows: o.map((x) => Object.assign({}, x, { region: regName(x.region_id) })) }); } catch (_e) {}
        try { const f = await both('fr_people', 'id, full_name, employee_id, status'); out.push({ head: `fr_people (${f.length})`, cols: ['full_name', 'employee_id', 'status'], rows: f }); } catch (_e) {}
        return { tables: out, note: 'Read only — nothing was changed.' };
      }
    },
    delete_readings: {
      pat: { emp: [/employee_id\s*=\s*'([^']*)'/i], from: [/between\s*'([^']*)'\s*and\s*'[^']*'/i], to: [/between\s*'[^']*'\s*and\s*'([^']*)'/i], reason: [/fr_readings_delete\s*\([^,]*,\s*'([^']*)'/i] },
      file: 'delete_readings.sql', kind: 'change', title: 'Delete daily fuel readings of one person (e.g. test entries)',
      params: { emp: { def: '10846', hint: 'Employee ID on the fuel list' }, from: { def: '2026-11-16', hint: 'first day YYYY-MM-DD' }, to: { def: '2026-12-31', hint: 'last day YYYY-MM-DD' }, reason: { def: 'Test entries', hint: 'goes to the fuel log' } },
      code: [
        "-- 1) the person on the fuel list",
        "select id, full_name from fr_people where employee_id = '{emp}';",
        "",
        "-- 2) the readings that will be deleted",
        "select day, opening, closing, closing - opening as km",
        "from fr_readings",
        "where person_id = <id above>",
        "  and day between '{from}' and '{to}'",
        "order by day;",
        "",
        "-- 3) delete them (one log line per reading)",
        "select fr_readings_delete(array[<ids above>], '{reason}');",
      ],
      why: ['', 'find the person by Employee ID', '', '', 'show the day, both readings and the KM', 'from the daily readings table', 'only this person', 'only between the two dates (both included)', 'oldest first', '', '', 'a safe database function: Super Admin only, needs a reason, refuses closed HR cycles'],
      js: (P) => [`const { data: ppl } = await sb.from('fr_people').select('id, full_name').eq('employee_id', '${P.emp}')`, `const { data: rows } = await sb.from('fr_readings').select('*').in('person_id', ppl.map(p => p.id)).gte('day', '${P.from}').lte('day', '${P.to}').order('day')`, `await sb.rpc('fr_readings_delete', { p_ids: rows.map(r => String(r.id)), p_reason: '${P.reason}' })`],
      async preview(P) {
        need(trimQ(P.emp), 'Type the Employee ID.'); need(isYmd(P.from) && isYmd(P.to), 'Dates must look like 2026-11-16.'); need(P.from <= P.to, 'The first day must be before the last day.');
        const p = await sb.from('fr_people').select('id, full_name, employee_id, status').eq('employee_id', trimQ(P.emp));
        if (p.error) throw p.error;
        const ppl = p.data || []; need(ppl.length, `No one with Employee ID ${trimQ(P.emp)} on the fuel list.`);
        const nm = new Map(ppl.map((x) => [x.id, x.full_name]));
        const r = await sb.from('fr_readings').select('*').in('person_id', ppl.map((x) => x.id)).gte('day', P.from).lte('day', P.to).order('day').limit(2000);
        if (r.error) throw r.error;
        const rows = (r.data || []).map((x) => ({ id: x.id, name: nm.get(x.person_id), day: x.day, opening: fmtN(x.opening), closing: fmtN(x.closing), km: x.opening != null && x.closing != null ? fmtN(x.closing - x.opening) : '', status: x.status || '' }));
        return { tables: [{ head: `fr_people (${ppl.length})`, cols: ['full_name', 'employee_id', 'status'], rows: ppl }, { head: `fr_readings — ${rows.length} row(s) will be deleted`, cols: ['name', 'day', 'opening', 'closing', 'km', 'status'], rows, danger: true }], targets: rows, note: rows.length ? `Press ⚡ Run to delete these ${rows.length} reading(s).` : 'Nothing in this date range.' };
      },
      async run(P, pv) {
        need(trimQ(P.reason), 'Type a reason in the code.');
        const ids = pv.targets.map((x) => String(x.id));
        const ok = await fhReview({ title: `Delete ${ids.length} reading(s)?`, intro: `Employee ID <b>${esc(trimQ(P.emp))}</b>, ${esc(P.from)} → ${esc(P.to)}. They are deleted for good; those days show as missing again. Reason: “${esc(P.reason)}”.`, rows: pv.targets.slice(0, 40).map((x) => ({ what: `${x.name} · ${x.day}`, old: `${x.opening} → ${x.closing}${x.km ? ' (' + x.km + ' KM)' : ''}`, now: 'Deleted', kind: 'del' })).concat(pv.targets.length > 40 ? [{ what: `… and ${pv.targets.length - 40} more`, old: '', now: 'Deleted', kind: 'del' }] : []), ok: `Yes, delete ${ids.length}` });
        if (!ok) return null;
        const { data, error } = await sb.rpc('fr_readings_delete', { p_ids: ids, p_reason: trimQ(P.reason) });
        if (error) throw new Error(/fr_readings_delete|function/i.test(error.message || '') && /not find|does not exist/i.test(error.message || '') ? 'Run migration_104.sql in Supabase first.' : error.message);
        await logRun(this.file, `${data} reading(s) of ${trimQ(P.emp)} deleted (${P.from} → ${P.to})`, trimQ(P.reason));
        return `${data} reading(s) deleted. Fuel log: “reading deleted — ${trimQ(P.reason)}”.`;
      }
    },
    delete_fuel_trends_rows: {
      pat: { emp: [/employee_id\s*=\s*'([^']*)'/i], month: [/month\s*=\s*'(\d{4}-\d{1,2})(?:-01)?'/i], reason: [/reason\s*:\s*'([^']*)'/i] },
      file: 'delete_fuel_trends_rows.sql', kind: 'change', title: 'Delete one person’s rows in Fuel Trends for one month',
      params: { emp: { def: '10846', hint: 'Employee ID' }, month: { def: '2026-11', hint: 'month YYYY-MM' }, reason: { def: 'Test data', hint: 'goes to the activity log' } },
      code: [
        "-- the rows of this person in this month",
        "select id, rider_name, category, km, amount",
        "from fuel_records",
        "where employee_id = '{emp}' and month = '{month}-01';",
        "",
        "-- delete them (Fuel Trends logs one line)",
        "select fuel_delete_rows(array[<ids above>]);   -- reason: '{reason}'",
      ],
      why: ['', 'show who, which category, KM and amount', 'from the Fuel Trends table', 'only this Employee ID and this month (months are saved as the 1st)', '', '', 'the same function the Edit rows 🗑 button uses'],
      js: (P) => [`const { data: rows } = await sb.from('fuel_records').select('*').eq('employee_id', '${P.emp}').eq('month', '${P.month}-01')`, `await sb.rpc('fuel_delete_rows', { p_ids: rows.map(r => r.id) })`],
      async preview(P) {
        need(trimQ(P.emp), 'Type the Employee ID.'); need(isYm(P.month), 'Month must look like 2026-11.');
        const r = await sb.from('fuel_records').select('id, month, employee_id, rider_name, category, region_name, km, amount, approved_liters').eq('employee_id', trimQ(P.emp)).eq('month', P.month + '-01').limit(500);
        if (r.error) throw r.error;
        const rows = (r.data || []).map((x) => Object.assign({}, x, { km: fmtN(x.km), amount: fmtN(x.amount) }));
        return { tables: [{ head: `fuel_records — ${rows.length} row(s) will be deleted`, cols: ['rider_name', 'category', 'region_name', 'km', 'amount'], rows, danger: true }], targets: rows, note: rows.length ? 'Press ⚡ Run to delete them.' : 'Nothing found for this person and month.' };
      },
      async run(P, pv) {
        need(trimQ(P.reason), 'Type a reason in the code.');
        const ok = await fhReview({ title: `Delete ${pv.targets.length} Fuel Trends row(s)?`, intro: `Employee ID <b>${esc(trimQ(P.emp))}</b>, ${esc(P.month)}. Graphs and totals of that month change. Reason: “${esc(P.reason)}”.`, rows: pv.targets.map((x) => ({ what: `${x.rider_name || ''} · ${x.category || ''}`, old: `${x.km} KM · Rs ${x.amount}`, now: 'Deleted', kind: 'del' })), ok: 'Yes, delete' });
        if (!ok) return null;
        const { data, error } = await sb.rpc('fuel_delete_rows', { p_ids: pv.targets.map((x) => x.id) });
        if (error) throw error;
        await logRun(this.file, `${data} Fuel Trends row(s) of ${trimQ(P.emp)} in ${P.month} deleted`, trimQ(P.reason));
        if (window.FT) FT.rows = null;
        return `${data} row(s) deleted from Fuel Trends.`;
      }
    },
    move_ojt_to_roster: {
      pat: { q: [/employee_id\s*=\s*'([^']*)'/i, /full_name\s+ilike\s*'%?([^%']*)%?'/i] },
      file: 'move_ojt_to_roster.sql', kind: 'change', title: 'Move a trainee from On Job Training to the Roster',
      params: { q: { def: '', hint: 'Employee ID or name of the trainee' } },
      code: [
        "-- 1) find the trainee",
        "select full_name, employee_id, region, joining_date",
        "from roster_ojt",
        "where status = 'in_training'",
        "  and (employee_id = '{q}' or full_name ilike '%{q}%');",
        "",
        "-- 2) ⚡ Run opens the normal roster form, filled in. When you press Save there:",
        "insert into roster_entries (rider, region, shift, day_off, …) values (…);",
        "update roster_ojt set status = 'moved', moved_at = now() where id = <id above>;",
      ],
      why: ['', 'show name, ID, region and joining date', 'from the On Job Training table', 'only people still in training', 'whose ID matches or name contains the text', '', 'the form checks shift, day off and the rider login — the same rules as the Roster page', 'a new roster line', 'the trainee leaves On Job Training (kept in history)'],
      js: (P) => [`const { data } = await sb.from('roster_ojt').select('*').eq('status', 'in_training').or("employee_id.eq.${P.q},full_name.ilike.*${P.q}*")`, `openRosterModal(null, data[0])   // the normal "Add to Roster" form`],
      async preview(P) {
        const q = trimQ(P.q); need(q.length >= 2, 'Type the trainee’s Employee ID or at least 2 letters of the name.');
        const like = safeLike(q);
        const [a, b] = await Promise.all([sb.from('roster_ojt').select('*').eq('status', 'in_training').eq('employee_id', q), like.length >= 2 ? sb.from('roster_ojt').select('*').eq('status', 'in_training').ilike('full_name', '%' + like + '%') : Promise.resolve({ data: [] })]);
        if (a.error) throw a.error;
        const m = new Map(); [...(a.data || []), ...((b && b.data) || [])].forEach((x) => m.set(x.id, x)); const rows = [...m.values()];
        return { tables: [{ head: `roster_ojt — ${rows.length} trainee(s) found`, cols: ['full_name', 'employee_id', 'region', 'joining_date', 'trainer_name'], rows: rows.map((x) => Object.assign({}, x, { region: regName(x.region_id) })) }], targets: rows, note: rows.length === 1 ? 'Press ⚡ Run to open the roster form for this trainee.' : rows.length ? 'More than one trainee found — type the Employee ID to pick exactly one.' : 'No trainee found.', runOk: rows.length === 1 };
      },
      async run(P, pv) {
        need(pv.targets.length === 1, 'Pick exactly one trainee first (type the Employee ID).');
        if (typeof openRosterModal !== 'function') throw new Error('The roster form is not available on this screen.');
        await logRun(this.file, `opened the roster form for trainee ${pv.targets[0].full_name} (${pv.targets[0].employee_id || '—'})`, '');
        await openRosterModal(null, pv.targets[0]);
        return 'The roster form is open — check shift and day off, then press Save there.';
      }
    },
    remove_ebike_bill: {
      pat: { reg: [/reg_no\s+ilike\s*'([^']*)'/i], month: [/month\s*=\s*'(\d{4}-\d{1,2})(?:-01)?'/i], reason: [/reason\s*:\s*'([^']*)'/i] },
      file: 'remove_ebike_bill.sql', kind: 'change', title: 'Remove one saved e-bike bill',
      params: { reg: { def: '', hint: 'registration no, e.g. BLE-6245' }, month: { def: '2026-07', hint: 'month YYYY-MM' }, reason: { def: 'Entered by mistake', hint: 'goes to the activity log' } },
      code: [
        "-- the saved bill of this bike in this month",
        "select b.reg_no, x.km, x.rent, x.over_km_cost, x.repair_cost, x.amount",
        "from ebike_bills x join ebikes b on b.id = x.bike_id",
        "where b.reg_no ilike '{reg}' and x.month = '{month}-01';",
        "",
        "-- remove it (the e-bike history keeps a line)",
        "delete from ebike_bills where bike_id = <bike above> and month = '{month}-01';   -- reason: '{reason}'",
      ],
      why: ['', 'show the bill parts and the total', 'bills joined to their bike', 'this registration number and this month', '', '', 'the bike then shows as “not billed” for that month'],
      js: (P) => [`const { data: bike } = await sb.from('ebikes').select('id, reg_no').ilike('reg_no', '${P.reg}')`, `const { data: bill } = await sb.from('ebike_bills').select('*').eq('bike_id', bike[0].id).eq('month', '${P.month}-01')`, `await sb.from('ebike_bills').delete().eq('bike_id', bike[0].id).eq('month', '${P.month}-01')`],
      async preview(P) {
        need(trimQ(P.reg), 'Type the registration number.'); need(isYm(P.month), 'Month must look like 2026-07.');
        const b = await sb.from('ebikes').select('id, reg_no, chassis_no').ilike('reg_no', safeLike(P.reg)).limit(5);
        if (b.error) throw b.error;
        need((b.data || []).length, `No e-bike with registration ${trimQ(P.reg)}.`);
        const r = await sb.from('ebike_bills').select('*').in('bike_id', b.data.map((x) => x.id)).eq('month', P.month + '-01');
        if (r.error) throw r.error;
        const reg = new Map(b.data.map((x) => [x.id, x.reg_no]));
        const rows = (r.data || []).map((x) => ({ bike_id: x.bike_id, reg_no: reg.get(x.bike_id), bill_no: x.bill_no || '', km: fmtN(x.km), rent: fmtN(x.rent), over_km_cost: fmtN(x.over_km_cost), repair_cost: fmtN(x.repair_cost), amount: fmtN(x.amount) }));
        return { tables: [{ head: `ebike_bills — ${rows.length} bill(s) will be removed`, cols: ['reg_no', 'bill_no', 'km', 'rent', 'over_km_cost', 'repair_cost', 'amount'], rows, danger: true }], targets: rows, note: rows.length ? 'Press ⚡ Run to remove it.' : 'No saved bill for this bike and month.' };
      },
      async run(P, pv) {
        need(trimQ(P.reason), 'Type a reason in the code.');
        const ok = await fhReview({ title: 'Remove this bill?', intro: `${esc(P.month)} — the bike will show as not billed. Reason: “${esc(P.reason)}”.`, rows: pv.targets.map((x) => ({ what: x.reg_no, old: `KM ${x.km} · Rs ${x.amount}${x.bill_no ? ' · bill ' + x.bill_no : ''}`, now: 'Removed', kind: 'del' })), ok: 'Yes, remove' });
        if (!ok) return null;
        let n = 0; for (const x of pv.targets) { const r = await sb.from('ebike_bills').delete().eq('bike_id', x.bike_id).eq('month', P.month + '-01').select('bike_id'); if (r.error) throw r.error; n += (r.data || []).length; }
        need(n, 'Nothing was removed — no permission.');
        await logRun(this.file, `${n} e-bike bill(s) removed (${pv.targets.map((x) => x.reg_no).join(', ')}, ${P.month})`, trimQ(P.reason));
        return `${n} bill(s) removed.`;
      }
    },
    recent_errors: {
      pat: { days: [/interval\s*'(\d+)\s*days?'/i] },
      file: 'recent_errors.sql', kind: 'read', title: 'Errors of the last days (practice: a simple SELECT)',
      params: { days: { def: '3', hint: 'how many days back' } },
      code: [
        "select created_at, message, page",
        "from error_logs",
        "where created_at > now() - interval '{days} days'",
        "order by created_at desc",
        "limit 50;",
      ],
      why: ['the time, the message and the screen', 'from the errors table', 'only the last N days', 'newest first', 'at most 50 rows'],
      js: (P) => [`await sb.from('error_logs').select('created_at, message, page').gte('created_at', new Date(Date.now() - ${+P.days || 3} * 864e5).toISOString()).order('created_at', { ascending: false }).limit(50)`],
      async preview(P) {
        const d = Math.min(Math.max(parseInt(P.days, 10) || 0, 1), 60); need(d, 'Type a number of days (1–60).');
        const r = await sb.from('error_logs').select('created_at, message, page').gte('created_at', new Date(Date.now() - d * 864e5).toISOString()).order('created_at', { ascending: false }).limit(50);
        if (r.error) throw r.error;
        return { tables: [{ head: `error_logs (${(r.data || []).length})`, cols: ['created_at', 'message', 'page'], rows: (r.data || []).map((x) => Object.assign({}, x, { created_at: dShow(x.created_at), message: String(x.message || '').slice(0, 120) })) }], note: 'Read only — nothing was changed.' };
      }
    }
  };
  const ORDER = [['READ — safe, changes nothing', ['find_person', 'recent_errors']], ['CHANGE — preview first, asks before saving', ['delete_readings', 'delete_fuel_trends_rows', 'remove_ebike_bill', 'move_ojt_to_roster']]];


  // ================================================================ v224: a real editor — type, clear, write
  // You can change ANY text. On ▶ Preview the portal reads your values back out of the code
  // (for example the text between the quotes after  employee_id = ). If a needed line is missing it tells you which.
  AT.text = AT.text || {};
  const KW = /\b(select|from|where|and|or|between|order|by|desc|asc|limit|delete|insert|into|values|update|set|join|on|as|in|ilike|interval|now|array)\b/gi;
  function hlLine(t) {
    const ci = t.indexOf('--');
    const code = ci >= 0 ? t.slice(0, ci) : t, com = ci >= 0 ? t.slice(ci) : '';
    let out = '', i = 0; const re = /('(?:[^']*)'?)|(<[^>]+>)|(\b\d+(?:\.\d+)?\b)/g; let m;
    const kw = (x) => esc(x).replace(KW, (k) => `<span class="atc-k">${k}</span>`);
    while ((m = re.exec(code))) { out += kw(code.slice(i, m.index)); out += m[1] ? `<span class="atc-s">${esc(m[1])}</span>` : m[2] ? `<span class="atc-ph">${esc(m[2])}</span>` : `<span class="atc-n">${esc(m[3])}</span>`; i = re.lastIndex; }
    out += kw(code.slice(i));
    if (com) out += `<span class="atc-c">${esc(com)}</span>`;
    return out;
  }
  function template(rec, P, explain) {
    const lines = [];
    rec.code.forEach((t, i) => { if (explain && rec.why && rec.why[i]) lines.push('-- 💡 ' + rec.why[i]); lines.push(t.replace(/\{(\w+)\}/g, (_m, k) => (P && P[k] != null ? P[k] : (rec.params[k] || {}).def || ''))); });
    return lines.join('\n');
  }
  const defaults = (rec) => { const P = {}; Object.keys(rec.params).forEach((k) => { P[k] = rec.params[k].def; }); return P; };
  function textOf(rec) { if (AT.text[rec.file] == null) AT.text[rec.file] = template(rec, defaults(rec), AT.explain); return AT.text[rec.file]; }
  // read the values back out of the code
  function parse(rec, text) {
    const noCom = text.split('\n').map((l) => { const i = l.indexOf('--'); return i >= 0 ? l.slice(0, i) : l; }).join('\n');
    const P = {}, miss = [];
    Object.keys(rec.params).forEach((k) => {
      const src = k === 'reason' ? text : noCom; let v = null;
      for (const re of rec.pat[k]) { const m = re.exec(src); if (m) { v = m[1]; break; } }
      if (v == null) miss.push(k); else P[k] = trimQ(v);
    });
    if (miss.length) {
      const ex = miss.map((k) => { const line = rec.code.find((t) => t.includes('{' + k + '}')) || ''; return `  • ${rec.params[k].hint}  — needs a line like:  ${line.replace(/\{(\w+)\}/g, (_m, x) => rec.params[x].def || '…').trim()}`; }).join('\n');
      throw new Error(`I could not find these values in your code:\n${ex}\nTip: press ↺ Template to get the example code back.`);
    }
    return P;
  }

  function css() {
    if (document.getElementById('atc-css')) return;
    const st = document.createElement('style'); st.id = 'atc-css';
    const P = 'html body .atc';
    st.textContent = `
.atc{display:grid;grid-template-columns:250px minmax(0,1fr);border-radius:14px;overflow:hidden;border:1px solid #232a4d;background:#0f1428;color:#d7dcf5;font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;box-shadow:0 16px 40px rgba(10,14,40,.35);min-height:600px}
.atc-side{background:#131938;border-right:1px solid #232a4d;padding:10px 0;overflow:auto}
.atc-side h5{margin:12px 14px 6px;font-size:10.5px;letter-spacing:.08em;color:#7f88b8;font-weight:700;text-transform:uppercase;font-family:inherit}
.atc-side .ds{display:block;margin:2px 14px 0 27px;font-size:11px;color:#6c76a8;font-family:Inter,system-ui,sans-serif;line-height:1.3}
.atc-f .dot{width:8px;height:8px;border-radius:50%;flex:none}.atc-f .dot.read{background:#4cc38a}.atc-f .dot.change{background:#ff8a65}
.atc-main{display:flex;flex-direction:column;min-width:0}
.atc-tabs{display:flex;align-items:center;flex-wrap:wrap;background:#121733;border-bottom:1px solid #232a4d;padding:0 8px;min-height:42px}
.atc-sp{flex:1}
.atc-steps{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:10px 14px;background:#10163a;border-bottom:1px solid #232a4d;font-family:Inter,system-ui,sans-serif;font-size:12.5px}
.atc-steps .st{display:flex;align-items:center;gap:7px;padding:5px 10px;border-radius:999px;background:#18204a;color:#8f98c8;border:1px solid #263066}
.atc-steps .st b{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:#263066;color:#c9cff0;font-size:11px}
.atc-steps .st.now{background:#21306f;color:#fff;border-color:#7aa2ff;box-shadow:0 0 0 3px rgba(122,162,255,.18)}.atc-steps .st.now b{background:#7aa2ff;color:#0f1428}
.atc-steps .st.done{color:#9fe0bf;border-color:#2c6b4c}.atc-steps .st.done b{background:#2c8a5a;color:#fff}
.atc-steps .ar{color:#4c5690}
.atc-title{padding:10px 16px 4px;color:#9aa3d6;font-size:12px;font-family:Inter,system-ui,sans-serif}.atc-title b{color:#fff;font-weight:600}
.atc-edw{position:relative;display:flex;align-items:stretch;min-height:300px;max-height:52vh;overflow:auto;background:#0f1428}.atc-g{flex:0 0 44px}.atc-box{flex:1 0 auto;min-width:calc(100% - 44px);width:max-content;cursor:text}
.atc-g{color:#4c5690;text-align:right;padding:10px 12px 10px 0;user-select:none;line-height:21px;white-space:pre}
.atc-box{position:relative}
.atc-hl,.atc-ta{margin:0;padding:10px 16px 10px 2px;font:13px/21px 'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre;tab-size:2;letter-spacing:0;word-spacing:0}
.atc-hl{pointer-events:none;color:#d7dcf5;min-height:100%;display:block;width:max-content;min-width:100%;box-sizing:border-box}
.atc-k{color:#c792ea;font-weight:600}.atc-s{color:#c3e88d}.atc-n{color:#f78c6c}.atc-c{color:#6c78ad;font-style:italic}.atc-ph{color:#82aaff;font-style:italic}
.atc-con{border-top:1px solid #232a4d;background:#0a0e1f;min-height:180px;max-height:42vh;overflow:auto;padding:10px 14px 14px}
.atc-con .l{white-space:pre-wrap;word-break:break-word}.atc-con .p{color:#7aa2ff}.atc-con .ok{color:#4cc38a}.atc-con .er{color:#ff6b6b}.atc-con .mu{color:#6c78ad}
.atc-help{font-family:inherit;margin:0 0 12px;border-radius:14px;border:1px solid #d9def0;background:#fff;padding:12px 14px;color:#33406e;font-size:13px;line-height:1.55}
.atc-help h4{margin:0 0 6px;color:#1E2A6E;font-size:15px}.atc-help ol{margin:4px 0 0 18px;padding:0}.atc-help code{background:#eef1fb;border-radius:5px;padding:1px 5px;color:#1E2A6E;font-family:ui-monospace,Consolas,monospace}
html.fh-dark .atc-help{background:#161b30;border-color:#2e365a;color:#cfd5f3}html.fh-dark .atc-help h4{color:#e6e9ff}html.fh-dark .atc-help code{background:#1f2540;color:#e6e9ff}
${P} button,${P} textarea{box-shadow:none!important;text-shadow:none!important;transform:none!important;filter:none!important;letter-spacing:normal!important;text-transform:none!important;backdrop-filter:none!important}
${P} .atc-f{display:flex!important;gap:8px;align-items:center;width:100%!important;background:none!important;color:#c9cff0!important;border:0!important;border-left:3px solid transparent!important;border-radius:0!important;height:auto!important;min-height:0!important;padding:8px 14px 2px!important;font:inherit!important;font-size:12.5px!important;font-weight:400!important;justify-content:flex-start!important;text-align:left;cursor:pointer}
${P} .atc-fi{padding-bottom:8px;border-left:3px solid transparent;cursor:pointer}${P} .atc-fi:hover{background:#1b2250}${P} .atc-fi.on{background:#1f2860;border-left-color:#7aa2ff}${P} .atc-fi.on .atc-f{color:#fff!important}
${P} .atc-tab{background:none!important;color:#8f98c8!important;border:0!important;border-bottom:2px solid transparent!important;border-radius:0!important;height:auto!important;padding:11px 12px!important;font:inherit!important;font-size:12.5px!important;cursor:pointer}
${P} .atc-tab.on{color:#fff!important;border-bottom-color:#7aa2ff!important}
${P} .atc-btn{background:#1a2150!important;color:#dfe4ff!important;border:1px solid #2e3768!important;border-radius:8px!important;height:auto!important;min-height:0!important;padding:6px 11px!important;margin:4px 3px!important;font:inherit!important;font-size:12.5px!important;font-weight:500!important;cursor:pointer}
${P} .atc-btn:hover{background:#232c66!important}
${P} .atc-btn.go{background:#2e6be6!important;border-color:#2e6be6!important;color:#fff!important}
${P} .atc-btn.run{background:#c0392b!important;border-color:#c0392b!important;color:#fff!important}${P} .atc-btn.run:disabled{background:#3a2a33!important;border-color:#4a3440!important;color:#9a8790!important;cursor:not-allowed}
${P} textarea.atc-ta{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:0!important;max-height:none!important;resize:none!important;border:0!important;outline:none!important;border-radius:0!important;background:transparent!important;color:transparent!important;caret-color:#ffcc66!important;overflow:hidden!important;box-sizing:border-box!important;-webkit-text-fill-color:transparent!important}
${P} textarea.atc-ta::selection{background:rgba(122,162,255,.35)!important;-webkit-text-fill-color:transparent}
${P} table.atc-t{background:none!important;border:0!important;width:auto!important;box-shadow:none!important;border-collapse:collapse;margin:6px 0 10px}
${P} table.atc-t th,${P} table.atc-t td{background:none!important;font-family:inherit!important;font-size:12px!important;letter-spacing:normal!important;text-transform:none!important;position:static!important;text-align:left;max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${P} table.atc-t th{color:#9aa3d6!important;border-bottom:1px dashed #2e3768!important;padding:3px 14px 3px 0!important;font-weight:600!important}
${P} table.atc-t td{color:#e6e9ff!important;border-bottom:1px dotted #1d2448!important;padding:3px 14px 3px 0!important}
${P} table.atc-t.danger td{color:#ffb4a8!important}
@media (max-width:820px){.atc{grid-template-columns:1fr}.atc-side{display:flex;overflow-x:auto;padding:6px}.atc-side h5,.atc-side .ds{display:none}}`;
    document.head.appendChild(st);
  }

  async function page(main) {
    if (!isSuperAdmin()) { main.innerHTML = '<div class="empty-state">Admin Tools are for the Super Admin only.</div>'; return; }
    if (window.fhFuel2fa && fhFuel2fa.gate) { const ok = await fhFuel2fa.gate(main, () => { if (state.view === 'admin_tools') page(main); }); if (!ok) return; }
    css();
    const top = document.getElementById('topbar-actions'); if (top) top.innerHTML = '';
    let hide = false; try { hide = localStorage.getItem('fh_at_help') === '0'; } catch (_e) {}
    main.innerHTML = `${hide ? '<p style="margin:0 0 8px"><a href="#" id="atc-hs">❓ How to use Admin Tools</a></p>' : `<div class="atc-help" id="atc-help"><h4>❓ How to use Admin Tools — 3 steps</h4>
      <ol><li><b>Pick a script</b> on the left (🟢 green = only looks, 🟠 orange = changes data).</li>
      <li><b>Change the values in the code</b> — click inside the code and type, like in Notepad. Change only the text <b>between the quotes</b>, e.g. <code>employee_id = '<b>10846</b>'</code> or <code>month = '<b>2026-11</b>-01'</code>. <b>⌫ Clear code</b> empties it so you can write it yourself; <b>↺ Template</b> brings the example back.</li>
      <li>Press <b>▶ Preview</b> — the black box at the bottom shows what was found (nothing changes). For 🟠 scripts, then press <b style="color:#c0392b">⚡ Run</b> → a window shows exactly what will change → <b>Yes</b>. Every run is written to the log.</li></ol>
      <p style="margin:6px 0 0"><a href="#" id="atc-hh">Hide this help</a></p></div>`}<div class="atc" id="atc"></div>`;
    const hh = document.getElementById('atc-hh'); if (hh) hh.onclick = (e) => { e.preventDefault(); try { localStorage.setItem('fh_at_help', '0'); } catch (_e) {} page(main); };
    const hs = document.getElementById('atc-hs'); if (hs) hs.onclick = (e) => { e.preventDefault(); try { localStorage.removeItem('fh_at_help'); } catch (_e) {} page(main); };
    paint();
  }
  function stepOf(rec) {
    if (rec.kind === 'read') return AT.last && AT.last.cur === AT.cur ? 3 : 1;
    if (AT.done === AT.cur) return 4;
    return AT.last && AT.last.cur === AT.cur && AT.last.ok ? 3 : 1;
  }
  function paint() {
    const host = document.getElementById('atc'); if (!host) return;
    const rec = R[AT.cur];
    const step = stepOf(rec);
    const stp = (n, label) => `<span class="st ${step === n ? 'now' : step > n ? 'done' : ''}"><b>${step > n ? '✓' : n}</b>${label}</span>`;
    host.innerHTML = `<div class="atc-side">${ORDER.map(([g, ids]) => `<h5>${esc(g)}</h5>${ids.map((id) => `<div class="atc-fi ${id === AT.cur ? 'on' : ''}" data-f="${id}"><button type="button" data-fh-s="1" class="atc-f"><span class="dot ${R[id].kind}"></span>${esc(R[id].file)}</button><span class="ds">${esc(R[id].title)}</span></div>`).join('')}`).join('')}</div>
      <div class="atc-main">
        <div class="atc-tabs"><button type="button" data-fh-s="1" class="atc-tab ${AT.tab === 'sql' ? 'on' : ''}" data-tab="sql">${esc(rec.file)}</button><button type="button" data-fh-s="1" class="atc-tab ${AT.tab === 'js' ? 'on' : ''}" data-tab="js">what-the-portal-sends.js</button><span class="atc-sp"></span>
          ${AT.tab === 'sql' ? `<button type="button" data-fh-s="1" class="atc-btn" id="atc-tp" title="Put the example code back">↺ Template</button><button type="button" data-fh-s="1" class="atc-btn" id="atc-cc" title="Empty the editor so you can type the code yourself">⌫ Clear code</button><button type="button" data-fh-s="1" class="atc-btn" id="atc-ex" title="Show / hide a 💡 comment above each line">💡 Explain: ${AT.explain ? 'on' : 'off'}</button>` : ''}
          <button type="button" data-fh-s="1" class="atc-btn" id="atc-cp">⧉ Copy</button><button type="button" data-fh-s="1" class="atc-btn" id="atc-cl" title="Empty the black result box">🧹 Clear results</button>
          <button type="button" data-fh-s="1" class="atc-btn go" id="atc-pv">▶ ${rec.kind === 'read' ? 'Run' : 'Preview'}</button>${rec.kind === 'change' ? `<button type="button" data-fh-s="1" class="atc-btn run" id="atc-run" ${step === 3 ? '' : 'disabled'} title="${step === 3 ? 'Make the change (asks you first)' : 'Press ▶ Preview first'}">⚡ Run</button>` : ''}</div>
        <div class="atc-steps">${rec.kind === 'read' ? `${stp(1, 'Type the value in the code')}<span class="ar">→</span>${stp(2, 'Press ▶ Run')}<span class="ar">→</span>${stp(3, 'Read the result below')}` : `${stp(1, 'Type the values in the code')}<span class="ar">→</span>${stp(2, 'Press ▶ Preview')}<span class="ar">→</span>${stp(3, 'Check the list, press ⚡ Run')}<span class="ar">→</span>${stp(4, 'Confirm — done')}`}</div>
        <div class="atc-title"><b>${esc(rec.title)}</b> · ${rec.kind === 'read' ? '<span style="color:#4cc38a">only looks — changes nothing</span>' : '<span style="color:#ff8a65">changes data — preview first</span>'}${AT.tab === 'sql' ? ' · <span style="color:#ffcc66">click inside the code and type</span>' : ' · read only (this is what the portal sends to the database)'}</div>
        <div class="atc-edw" id="atc-edw"><div class="atc-g" id="atc-g"></div><div class="atc-box"><pre class="atc-hl" id="atc-hl"></pre>${AT.tab === 'sql' ? '<textarea class="atc-ta" id="atc-ta" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Code editor"></textarea>' : ''}</div></div>
        <div class="atc-con" id="atc-con">${AT.hist.length ? AT.hist.join('') : `<div class="l mu">Results appear here — signed in as ${esc((state.profile || {}).full_name || '')} (Super Admin).\nChange the values in the code above, then press ▶ ${rec.kind === 'read' ? 'Run' : 'Preview'}  (or Ctrl + Enter).</div>`}</div>
      </div>`;
    host.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { AT.cur = b.dataset.f; AT.last = null; AT.done = null; paint(); }));
    host.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { AT.tab = b.dataset.tab; paint(); }));
    const ta = document.getElementById('atc-ta'), hl = document.getElementById('atc-hl'), gut = document.getElementById('atc-g');
    const draw = (txt) => { const lines = txt.split('\n'); hl.innerHTML = lines.map(hlLine).join('\n') + '\n'; gut.textContent = lines.map((_l, i) => i + 1).join('\n'); };
    if (ta) {
      ta.value = textOf(rec); draw(ta.value);
      ta.oninput = () => { AT.text[rec.file] = ta.value; draw(ta.value); if (AT.last && AT.last.cur === AT.cur) { AT.last = null; AT.done = null; const rb = document.getElementById('atc-run'); if (rb) { rb.disabled = true; rb.title = 'Press ▶ Preview first'; } markSteps(1); } };
      ta.onkeydown = (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.shiftKey ? doRun() : doPreview(); return; }
        if (e.key === 'Tab') { e.preventDefault(); const a = ta.selectionStart, b = ta.selectionEnd; ta.value = ta.value.slice(0, a) + '  ' + ta.value.slice(b); ta.selectionStart = ta.selectionEnd = a + 2; ta.oninput(); }
      };
      setTimeout(() => { try { ta.focus({ preventScroll: true }); } catch (_e) {} }, 50);
    } else { draw(rec.js(safeVals(rec)).join('\n')); hl.innerHTML = rec.js(safeVals(rec)).map(hlJs).join('\n'); }
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    on('atc-tp', () => { if (!confirm('Put the example code back? What you typed in the editor will be replaced.')) return; AT.text[rec.file] = template(rec, defaults(rec), AT.explain); AT.last = null; paint(); });
    on('atc-cc', () => { AT.text[rec.file] = ''; AT.last = null; paint(); out('<div class="l mu">Editor cleared — type your code. Press ↺ Template any time to get the example back.</div>'); });
    on('atc-ex', () => { AT.explain = !AT.explain; let P; try { P = parse(rec, textOf(rec)); } catch (_e) { P = defaults(rec); } AT.text[rec.file] = template(rec, P, AT.explain); paint(); });
    on('atc-cp', async () => { const txt = AT.tab === 'sql' ? textOf(rec) : rec.js(safeVals(rec)).join('\n'); try { await navigator.clipboard.writeText(txt); say('Code copied'); } catch (_e) { say('Could not copy'); } });
    on('atc-cl', () => { AT.hist = []; paint(); });
    on('atc-pv', doPreview);
    on('atc-run', doRun);
    const con = document.getElementById('atc-con'); con.scrollTop = con.scrollHeight;
  }
  function markSteps(n) { const el = document.querySelector('.atc-steps'); if (!el) return; el.querySelectorAll('.st').forEach((s, i) => { s.classList.toggle('now', i + 1 === n); s.classList.toggle('done', i + 1 < n); s.querySelector('b').textContent = i + 1 < n ? '✓' : String(i + 1); }); }
  function safeVals(rec) { try { return parse(rec, textOf(rec)); } catch (_e) { return defaults(rec); } }
  function hlJs(t) { return esc(t).replace(/(&#39;[^&]*?&#39;|"[^"]*")/g, '<span class="atc-s">$1</span>').replace(/\b(await|const|new|return)\b/g, '<span class="atc-k">$1</span>').replace(/(\/\/.*)$/, '<span class="atc-c">$1</span>'); }
  function out(html) { AT.hist.push(html); if (AT.hist.length > 60) AT.hist.splice(0, AT.hist.length - 60); const con = document.getElementById('atc-con'); if (con) { if (AT.hist.length === 1) con.innerHTML = ''; con.insertAdjacentHTML('beforeend', html); con.scrollTop = con.scrollHeight; } }
  const stamp = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  function tableHtml(t) {
    return `<div class="l mu">${esc(t.head)}</div>${t.rows.length ? `<table class="atc-t ${t.danger ? 'danger' : ''}"><thead><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${t.rows.slice(0, 200).map((r) => `<tr>${t.cols.map((c) => `<td title="${esc(r[c])}">${esc(r[c] == null || r[c] === '' ? '·' : r[c])}</td>`).join('')}</tr>`).join('')}</tbody></table>${t.rows.length > 200 ? `<div class="l mu">… ${t.rows.length - 200} more rows</div>` : ''}` : '<div class="l mu">(0 rows)</div>'}`;
  }
  async function doPreview() {
    const rec = R[AT.cur]; AT.done = null;
    let P;
    try { P = parse(rec, textOf(rec)); } catch (e) { out(`<div class="l"><span class="p">fieldhub=# [${stamp()}]</span> ${esc(rec.file)}</div><div class="l er">${esc(e.message)}</div>`); return; }
    out(`<div class="l"><span class="p">fieldhub=# [${stamp()}]</span> ${esc(rec.file)}  <span class="mu">-- I read: ${esc(Object.entries(P).map(([k, v]) => `${k} = '${v}'`).join(', '))}</span></div>`);
    try {
      const pv = await rec.preview(P);
      pv.tables.forEach((t) => out(tableHtml(t)));
      out(`<div class="l ${pv.targets && !pv.targets.length ? 'mu' : 'ok'}">${esc(pv.note || 'Done.')}</div>`);
      AT.last = { cur: AT.cur, ok: rec.kind === 'change' && (pv.runOk != null ? pv.runOk : !!(pv.targets && pv.targets.length)), pv, P: JSON.stringify(P) };
    } catch (e) { out(`<div class="l er">ERROR: ${esc(e.message || e)}</div>`); AT.last = null; }
    const rb = document.getElementById('atc-run'); if (rb) { rb.disabled = !(AT.last && AT.last.ok); rb.title = rb.disabled ? 'Press ▶ Preview first' : 'Make the change (asks you first)'; }
    markSteps(rec.kind === 'read' ? 3 : (AT.last && AT.last.ok ? 3 : 1));
  }
  async function doRun() {
    const rec = R[AT.cur];
    if (rec.kind !== 'change') return doPreview();
    let P; try { P = parse(rec, textOf(rec)); } catch (e) { out(`<div class="l er">${esc(e.message)}</div>`); return; }
    if (!AT.last || AT.last.cur !== AT.cur || !AT.last.ok || AT.last.P !== JSON.stringify(P)) { out('<div class="l er">Press ▶ Preview first (the code changed since the last preview).</div>'); return; }
    out(`<div class="l"><span class="p">fieldhub=# [${stamp()}]</span> ${esc(rec.file)}  <span class="mu">-- ⚡ run</span></div>`);
    try {
      const msg = await rec.run(P, AT.last.pv);
      if (msg == null) { out('<div class="l mu">Cancelled — nothing was changed.</div>'); return; }
      out(`<div class="l ok">✓ ${esc(msg)}</div><div class="l mu">Logged: Settings → Logs${rec.file === 'delete_readings.sql' ? ' and the fuel log' : ''}.</div>`);
      AT.last = null; AT.done = AT.cur; const rb = document.getElementById('atc-run'); if (rb) rb.disabled = true; markSteps(4);
      document.querySelectorAll('.atc-steps .st')[3] && document.querySelectorAll('.atc-steps .st')[3].classList.replace('now', 'done');
    } catch (e) { out(`<div class="l er">ERROR: ${esc(e.message || e)} — nothing was changed.</div>`); }
  }
})();
