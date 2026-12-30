/* =====================================================================
   FieldHub DEMO sample data  (demo/demo-data.js)
   Made-up people and records only. No patient data. Dates are counted
   back from today, so the demo always looks current.
   window.FHDEMO_SEED(todayIso) -> { tableName: [rows] }
   ===================================================================== */
window.FHDEMO_LOGINS = [
  { role: 'super_admin', label: 'Super Admin', phone: '03000000001', name: 'Sana Malik' },
  { role: 'admin', label: 'Admin', phone: '03000000002', name: 'Bilal Ahmed' },
  { role: 'regional_poc', label: 'Regional POC', phone: '03000000003', name: 'Usman Tariq' },
  { role: 'team_lead', label: 'Area Incharge', phone: '03000000004', name: 'Kamran Shah' },
  { role: 'coordinator', label: 'Coordinator', phone: '03000000005', name: 'Ayesha Noor' },
  { role: 'inventory_coordinator', label: 'Inventory Coordinator', phone: '03000000006', name: 'Faisal Iqbal' },
  { role: 'rider', label: 'Rider', phone: '03000000007', name: 'Ali Hassan' },
  { role: 'courier_supervisor', label: 'Courier Supervisor', phone: '03000000008', name: 'Zahid Rafiq' }
];
window.FHDEMO_PASSWORD = 'demo1234';
window.FHDEMO_DATA_VERSION = 15;   // raise when the sample data below changes (old demo changes are then cleared)

window.FHDEMO_SEED = function (todayIso) {
  'use strict';
  // ---------- deterministic random numbers (same sample data on every open)
  let s = 20261126;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const chance = (p) => rnd() < p;
  const hex = (n) => { let o = ''; for (let i = 0; i < n; i++) o += Math.floor(rnd() * 16).toString(16); return o; };
  const uid = () => hex(8) + '-' + hex(4) + '-4' + hex(3) + '-' + (8 + Math.floor(rnd() * 4)).toString(16) + hex(3) + '-' + hex(12);

  // ---------- dates
  const T0 = new Date(todayIso + 'T00:00:00Z');
  const day = (n) => new Date(T0.getTime() - n * 864e5).toISOString().slice(0, 10);              // n days ago (yyyy-mm-dd)
  const ts = (n, h, m) => new Date(T0.getTime() - n * 864e5 + ((h == null ? ri(4, 13) : h) * 60 + (m == null ? ri(0, 59) : m)) * 6e4).toISOString();   // UTC; 4-13 UTC = 9am-6pm PKT
  const ym = (back) => { const d = new Date(Date.UTC(T0.getUTCFullYear(), T0.getUTCMonth() - back, 1)); return d.toISOString().slice(0, 7); };
  const T = {};
  const add = (t, row) => { (T[t] = T[t] || []).push(row); return row; };

  // ---------- regions, cities, shifts
  const REG = [
    ['Lahore Center', 26, ['Gulberg', 'Model Town', 'Garden Town']],
    ['Lahore South', 22, ['Johar Town', 'Township', 'Wapda Town']],
    ['Lahore North', 18, ['Shadman', 'Shahdara', 'Samanabad']],
    ['DHA Lahore', 16, ['DHA Phase 5', 'DHA Phase 6', 'Cantt']],
    ['Multan', 12, ['Multan Cantt', 'Gulgasht']],
    ['Faisalabad', 12, ['Madina Town', 'Peoples Colony']],
    ['Raiwind', 6, ['Raiwind City']]
  ];
  const regions = REG.map(([name, hc, subs]) => {
    const r = add('regions', { id: uid(), name, approved_headcount: hc, active: true, created_at: ts(400, 6) });
    r._subs = subs.map((sn) => add('sub_regions', { id: uid(), region_id: r.id, name: sn, active: true, approved_headcount: Math.ceil(hc / subs.length), created_at: ts(400, 6) }));
    return r;
  });
  const lahore = regions.slice(0, 4);
  const RG = (n) => regions.find((r) => r.name === n);
  const shifts = ['Morning (7am–3pm)', 'Evening (3pm–11pm)', 'Split (7am–11am, 5pm–9pm)'].map((name) => add('shift_types', { id: uid(), name, active: true, created_at: ts(400, 6) }));

  // ---------- designations
  const desig = [['Senior Rider', 'rider'], ['Trainee Rider', 'rider'], ['Phlebotomist Rider', 'rider'], ['Area Incharge', 'team_lead'], ['Coordinator', 'coordinator']]
    .map(([name, base_role], i) => add('designations', { id: uid(), name, base_role, active: true, sort_order: (i + 1) * 10, created_at: ts(300, 6) }));

  // ---------- people
  const FIRST = ['Ali', 'Ahmed', 'Hamza', 'Usman', 'Bilal', 'Imran', 'Zeeshan', 'Waqas', 'Adeel', 'Kashif', 'Naveed', 'Shahid', 'Tariq', 'Asif', 'Rizwan', 'Fahad', 'Junaid', 'Saad', 'Umair', 'Danish', 'Haris', 'Arslan', 'Noman', 'Talha', 'Sohail', 'Kamran', 'Yasir', 'Farhan', 'Atif', 'Sajid', 'Azhar', 'Babar', 'Shoaib', 'Irfan', 'Mudassar', 'Raheel'];
  const LAST = ['Khan', 'Ahmed', 'Butt', 'Malik', 'Raza', 'Iqbal', 'Hussain', 'Javed', 'Akhtar', 'Shah', 'Chaudhry', 'Mirza', 'Qureshi', 'Siddiqui', 'Aslam', 'Rana', 'Sheikh', 'Anwar', 'Latif', 'Haider'];
  let empN = 1000, phoneN = 100;
  const usedNames = new Set();
  const nameGen = () => { let n; do { n = pick(FIRST) + ' ' + pick(LAST); } while (usedNames.has(n)); usedNames.add(n); return n; };
  const person = (o) => { Object.keys(o).forEach((k) => { if (o[k] === undefined) delete o[k]; }); if (o.phone) o.phone = '+92' + String(o.phone).replace(/^0/, ''); return add('profiles', Object.assign({
    id: uid(), full_name: o.full_name || nameGen(), employee_id: 'CL-' + (++empN), phone: '+92' + String(o.phone || ('3011' + String(++phoneN).padStart(6, '0'))).replace(/^0/, ''),
    role: 'rider', status: 'active', region_id: null, designation_id: null, email: null, must_change_password: false,
    created_at: ts(ri(200, 700), 6), notifications_last_seen_at: ts(1, 5), bike_number: null, recovery_email: null
  }, o)); };
  const L = window.FHDEMO_LOGINS;
  const P = {};
  P.super = person({ full_name: L[0].name, phone: L[0].phone, role: 'super_admin', region_id: RG('Lahore Center').id, employee_id: 'CL-0001', email: 'sana.malik@example.com', recovery_email: 'sana.malik@example.com' });
  P.admin = person({ full_name: L[1].name, phone: L[1].phone, role: 'admin', region_id: RG('Lahore Center').id, employee_id: 'CL-0002' });
  P.poc = person({ full_name: L[2].name, phone: L[2].phone, role: 'regional_poc', region_id: RG('Lahore Center').id, employee_id: 'CL-0003' });
  P.ai = person({ full_name: L[3].name, phone: L[3].phone, role: 'team_lead', region_id: RG('Lahore Center').id, employee_id: 'CL-0004', designation_id: desig[3].id });
  P.coord = person({ full_name: L[4].name, phone: L[4].phone, role: 'coordinator', region_id: RG('Lahore Center').id, employee_id: 'CL-0005' });
  P.inv = person({ full_name: L[5].name, phone: L[5].phone, role: 'inventory_coordinator', region_id: RG('Lahore Center').id, employee_id: 'CL-0006' });
  [P.super, P.admin, P.poc, P.ai, P.coord, P.inv].forEach((p) => { usedNames.add(p.full_name); p.recovery_email = p.email = p.full_name.toLowerCase().replace(/ /g, '.') + '@example.com'; });
  usedNames.add(L[6].name);
  const link = (p, rs) => rs.forEach((r) => add('profile_regions', { id: uid(), profile_id: p.id, region_id: r.id, created_at: ts(300, 6) }));
  link(P.poc, [RG('Lahore Center'), RG('Lahore South')]);
  link(P.ai, [RG('Lahore Center')]);
  link(P.coord, [RG('Lahore Center')]);
  link(P.inv, lahore);
  // other supervisors (one Area Incharge + one Coordinator per other region, a POC for out-station)
  const leads = { [RG('Lahore Center').id]: P.ai };
  const coords = { [RG('Lahore Center').id]: P.coord };
  regions.slice(1).forEach((r) => {
    const a = person({ role: 'team_lead', region_id: r.id, designation_id: desig[3].id }); link(a, [r]); leads[r.id] = a;
    const c = person({ role: 'coordinator', region_id: r.id }); link(c, [r]); coords[r.id] = c;
  });
  const poc2 = person({ role: 'regional_poc', region_id: RG('Multan').id }); link(poc2, [RG('Multan'), RG('Faisalabad'), RG('Raiwind')]);
  const poc3 = person({ role: 'regional_poc', region_id: RG('Lahore North').id }); link(poc3, [RG('Lahore North'), RG('DHA Lahore')]);
  const inv2 = person({ role: 'inventory_coordinator', region_id: RG('Multan').id }); link(inv2, [RG('Multan'), RG('Faisalabad'), RG('Raiwind')]);
  const staff = T.profiles.filter((p) => p.role !== 'rider');

  // riders
  const riders = [];
  const riderCount = { 'Lahore Center': 14, 'Lahore South': 12, 'Lahore North': 10, 'DHA Lahore': 9, 'Multan': 7, 'Faisalabad': 7, 'Raiwind': 4 };
  const HOT = {};
  regions.forEach((r) => {
    r._subs.forEach((sr) => {
      const base = sr.name.replace(/ (City|Cantt)$/, '');
      HOT[sr.id] = [base + ' Block A', base + ' Block B', base + ' Main Boulevard', base + ' Market'].map((n) => add('hotspots', { id: uid(), region_id: r.id, sub_region_id: sr.id, name: n, active: true, lat: 31.45 + rnd() * 0.15, lng: 74.25 + rnd() * 0.15, created_at: ts(300, 6) }));
    });
    const n = riderCount[r.name];
    for (let i = 0; i < n; i++) {
      const me = r.name === 'Lahore Center' && i === 0;
      const p = person({ full_name: me ? L[6].name : undefined, phone: me ? L[6].phone : undefined, employee_id: me ? 'CL-0007' : undefined, role: 'rider', region_id: r.id,
        designation_id: chance(0.2) ? desig[0].id : chance(0.15) ? desig[2].id : null, bike_number: me ? 'LEA-4471' : (chance(0.85) ? pick(['LEA', 'LEB', 'LEC', 'MNA', 'FDA']) + '-' + ri(1000, 9999) : null), created_at: ts(ri(60, 800), 6) });
      p._region = r; p._sub = r._subs[i % r._subs.length];
      riders.push(p);
    }
  });
  const me = riders[0]; P.rider = me; me.recovery_email = me.email = 'ali.hassan@example.com';
  // a few disabled / pending logins (so Team shows real states)
  const gone = []; for (let i = 0; i < 4; i++) { const r = pick(regions); const p = person({ role: 'rider', region_id: r.id, status: 'disabled', created_at: ts(ri(300, 600), 6) }); p._region = r; p._sub = r._subs[0]; gone.push(p); }
  for (let i = 0; i < 3; i++) person({ role: 'rider', status: 'pending', region_id: null, created_at: ts(ri(0, 3)) });

  // ---------- roster
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  riders.forEach((p, i) => {
    add('roster_entries', { id: uid(), rider_id: p.id, region_id: p._region.id, sub_region_id: p._sub.id, hotspot: pick(HOT[p._sub.id]).name, shift_id: (i % 5 === 4 ? shifts[1] : i % 7 === 6 ? shifts[2] : shifts[0]).id,
      day_off: DAYS[i % 7], personal_mobile: '03' + ri(0, 4) + ri(1, 9) + String(ri(1000000, 9999999)), official_mobile: '0321' + String(ri(1000000, 9999999)), status: 'active', status_date: null,
      removal_reason: null, removal_note: null, replacement_pending: false, created_by: leads[p._region.id].id, created_at: ts(ri(30, 400), 6) });
  });
  gone.forEach((p, i) => add('roster_entries', { id: uid(), rider_id: p.id, region_id: p._region.id, sub_region_id: p._sub.id, hotspot: pick(HOT[p._sub.id]).name, shift_id: shifts[0].id, day_off: DAYS[i], official_mobile: '0321' + ri(1000000, 9999999), personal_mobile: null,
    status: 'removed', removal_reason: pick(['Resigned', 'Terminated', 'Absconded']), status_date: day(ri(10, 60)), removal_note: 'Sample record', replacement_pending: chance(0.5), created_by: P.ai.id, created_at: ts(ri(200, 400), 6) }));
  for (let i = 0; i < 25; i++) {
    const p = pick(riders), d = ri(0, 40);
    add('roster_change_log', { id: 1000 + i, rider_id: p.id, rider_name: p.full_name, employee_id: p.employee_id, region_id: p._region.id, action: pick(['day_off_changed', 'hotspot_changed', 'shift_changed', 'added']), field: 'day_off', old_value: pick(DAYS), new_value: pick(DAYS), changed_by: P.ai.id, changed_by_name: P.ai.full_name, changed_at: ts(d) });
  }

  // ---------- On Job Training
  for (let i = 0; i < 8; i++) {
    const r = pick(regions); const st = i < 5 ? 'in_training' : i < 7 ? 'moved' : 'dropped';
    add('roster_ojt', { id: uid(), full_name: nameGen(), mobile: '0300' + ri(1000000, 9999999), employee_id: 'CL-' + (2000 + i), region_id: r.id, sub_region_id: r._subs[0].id, designation_id: desig[1].id,
      joining_date: day(ri(3, 25)), expected_end: day(-ri(3, 20)), trainer_name: leads[r.id].full_name, notes: i % 3 === 0 ? 'Good progress with sample handling.' : null, status: st,
      moved_rider_id: st === 'moved' ? pick(riders).id : null, moved_at: st === 'moved' ? ts(ri(1, 5)) : null, created_by: leads[r.id].id, created_at: ts(ri(5, 30)), updated_at: ts(ri(0, 5)) });
  }

  // ---------- request categories + routing
  const CATS = [['Bike Maintenance', 'team_lead', 48, true], ['Uniform', 'inventory_coordinator', 72, true], ['Sample Box / Cooler', 'inventory_coordinator', 24, true], ['Glucometer / Strips', 'inventory_coordinator', 24, true],
    ['Mobile Phone / SIM', 'coordinator', 48, true], ['Fuel Card', 'team_lead', 24, true], ['Salary / Allowance Query', 'regional_poc', 72, true], ['Leave Request', 'team_lead', 24, true], ['POS Machine Fault', 'coordinator', 24, true], ['Other', 'coordinator', 72, false], ['Jacket', 'inventory_coordinator', 72, true], ['Barcode Printer', 'inventory_coordinator', 24, true]];
  const cats = CATS.map(([name, primary_role, tat_hours, rc]) => add('categories', { id: uid(), name, primary_role, tat_hours, active: true, riders_can_request: rc, created_at: ts(400, 6) }));
  add('categories', { id: uid(), name: 'Raincoat (old)', primary_role: 'inventory_coordinator', tat_hours: 72, active: false, riders_can_request: true, created_at: ts(500, 6) });
  regions.forEach((r) => cats.slice(0, 4).forEach((c) => add('request_routing_rules', { id: uid(), region_id: r.id, category_id: c.id, target_role: c.primary_role, created_at: ts(300, 6) })));
  add('category_region_overrides', { id: uid(), category_id: cats[1].id, region_id: RG('Multan').id, role: 'team_lead', created_at: ts(200, 6) });

  const DESC = {
    'Bike Maintenance': ['Rear brake is weak, needs adjustment before evening shift.', 'Front tyre puncture twice this week, please arrange a new tube.', 'Chain is loose and making noise.', 'Headlight not working, unsafe for evening visits.'],
    'Uniform': ['Need two new shirts, size L.', 'Jacket zip broken, please replace.', 'Cap and ID card holder required.'],
    'Sample Box / Cooler': ['Cooler box lid cracked, temperature not holding.', 'Need extra ice packs for summer shift.', 'Sample box strap torn.'],
    'Glucometer / Strips': ['Strips finished, need one new pack.', 'Glucometer showing error E-3.'],
    'Mobile Phone / SIM': ['Official SIM balance finished.', 'Phone screen cracked, touch not working on one side.', 'Need a new SIM, old one damaged.'],
    'Fuel Card': ['Fuel card not accepted at the pump.', 'Fuel card limit reached before month end.'],
    'Salary / Allowance Query': ['Night allowance for last month not added.', 'Please confirm overtime hours for the 2nd week.'],
    'Leave Request': ['Requesting leave for two days for a family event.', 'Need half-day leave on Thursday.'],
    'POS Machine Fault': ['POS machine not printing receipts.', 'POS battery drains in two hours.'],
    'Other': ['Please update my bike number in the system.', 'Need training on the new sample labelling.'],
    'Jacket': ['Winter jacket needed, size M.', 'Jacket zip broken, please replace.', 'Reflective jacket torn at the sleeve.'],
    'Barcode Printer': ['Barcode printer not printing labels.', 'Label roll finished, need a new roll.', 'Printer battery not charging.']
  };
  const handlerFor = (cat, r) => {
    if (cat.primary_role === 'team_lead') return leads[r.id];
    if (cat.primary_role === 'coordinator') return coords[r.id];
    if (cat.primary_role === 'inventory_coordinator') return lahore.includes(r) ? P.inv : inv2;
    if (cat.primary_role === 'regional_poc') return [RG('Lahore Center'), RG('Lahore South')].includes(r) ? P.poc : lahore.includes(r) ? poc3 : poc2;
    return null;
  };
  const REMARK = { in_progress: ['Noted, arranging it today.', 'Forwarded to the workshop.', 'Checking with the store.'], resolved: ['Done, please confirm.', 'Replaced. Please acknowledge.', 'Issued from store.'], cancelled: ['Duplicate request.', 'Cancelled on rider\'s request.'], closed: ['Received, thank you.', 'Confirmed by rider.'] };
  const reqs = [];
  const mkReq = (rider, ageDays, status, catIdx) => {
    const cat = catIdx == null ? pick(cats) : cats[catIdx];
    const h = handlerFor(cat, rider._region);
    const created = ts(ageDays);
    const r = add('requests', { id: uid(), rider_id: rider.id, region_id: rider._region.id, category_id: cat.id, category: cat.name, description: pick(DESC[cat.name]), status, assigned_poc_id: h ? h.id : null,
      created_at: created, updated_at: created, resolved_at: null, closed_at: null, deleted_at: null, deleted_by: null });
    const thread = [];
    if (status !== 'open') thread.push({ s: status === 'cancelled' ? 'cancelled' : 'in_progress', by: h || P.admin, d: Math.max(ageDays - 1, 0) });
    if (status === 'resolved' || status === 'closed') thread.push({ s: 'resolved', by: h || P.admin, d: Math.max(ageDays - ri(1, 3), 0) });
    if (status === 'closed') thread.push({ s: 'closed', by: rider, d: Math.max(ageDays - ri(3, 5), 0) });
    thread.forEach((t) => {
      const at = ts(t.d);
      add('request_updates', { id: uid(), request_id: r.id, message: pick(REMARK[t.s] || REMARK.in_progress), created_by: t.by.id, new_status: t.s, created_at: at });
      if (t.s === 'resolved') r.resolved_at = at;
      if (t.s === 'closed') r.closed_at = at;
      r.updated_at = at;
    });
    if (status === 'open' && chance(0.3)) add('request_updates', { id: uid(), request_id: r.id, message: 'Any update please?', created_by: rider.id, new_status: null, created_at: ts(Math.max(ageDays - 1, 0)) });
    reqs.push(r); return r;
  };
  riders.forEach((rd) => { const n = rd === me ? 0 : ri(1, 4); for (let i = 0; i < n; i++) { const age = ri(0, 75); mkReq(rd, age, age < 3 ? pick(['open', 'open', 'in_progress']) : age < 10 ? pick(['open', 'in_progress', 'resolved', 'closed', 'closed']) : pick(['closed', 'closed', 'closed', 'closed', 'closed', 'closed', 'resolved', 'cancelled'])); } });
  // the demo rider's own requests: one of each state
  mkReq(me, 0, 'open', 11); mkReq(me, 2, 'in_progress', 10); mkReq(me, 4, 'resolved', 1); mkReq(me, 12, 'closed', 2); mkReq(me, 30, 'closed', 4);
  // two deleted ones for Trash
  const delR = mkReq(pick(riders), 1, 'open'); delR.deleted_at = ts(0, 5); delR.deleted_by = P.ai.id;

  // ---------- tool types + issuances
  // v198: the same tool types and re-issue rules as the live portal (Settings → Tool Types, 15 Dec 2026)
  const tools = [['Helmet', 'months', 12], ['Uniform', 'months', 4], ['Large Bag', 'months', 8], ['Small Bag', 'months', 6], ['Raincoat', 'months', 24], ['Winter Jacket', 'years', 1],
    ['Barcode Machine', 'after_review', null], ['Ice Pouch', 'wear_tear', null], ['Thermopore Box', 'wear_tear', null]]
    .map(([name, reissue_basis, interval_months]) => add('tool_types', { id: uid(), name, reissue_basis, interval_months, active: true, created_at: ts(400, 6) }));
  // v194: request category ↔ tool links (migration_90)
  { const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/s$/, '');
    T.categories.forEach((c) => { let t = tools.find((x) => norm(x.name) === norm(c.name)); if (!t && /(jacket|shirt|trouser|uniform)/i.test(c.name)) t = tools.find((x) => /uniform/i.test(x.name)); if (t) add('request_category_tools', { category_id: c.id, tool_type_id: t.id, created_at: ts(30, 6) }); }); }
  const addMonths = (iso, m) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10); };
  const issuances = [];
  riders.concat(gone).forEach((rd) => {
    tools.forEach((tt, k) => {
      if (k > 4 && !chance(0.4)) return;
      const span = tt.reissue_basis === 'months' ? tt.interval_months * 30 : tt.reissue_basis === 'years' ? tt.interval_months * 365 : 400;
      const issued = day(chance(0.1) ? ri(span, span + 40) : ri(5, Math.max(10, span - 15)));
      const next = tt.reissue_basis === 'months' ? addMonths(issued, tt.interval_months) : tt.reissue_basis === 'years' ? addMonths(issued, 12 * tt.interval_months) : null;
      const it = add('tool_issuances', { id: uid(), rider_id: rd.id, region_id: rd._region.id, tool_type_id: tt.id, issued_date: issued, next_due_date: next, serial_number: chance(0.5) ? tt.name.slice(0, 2).toUpperCase() + '-' + ri(10000, 99999) : null,
        recorded_by: P.inv.id, request_id: null, recovered_on: null, recovered_note: null, created_at: ts(ri(5, 500)) });
      issuances.push(it);
      if (chance(it.issued_date < day(10) ? 0.97 : 0.4)) add('tool_issuance_acks', { id: uid(), tool_issuance_id: it.id, user_id: rd.id, acknowledged_at: it.issued_date + 'T12:00:00+05:00', seen_at: it.issued_date + 'T12:00:00+05:00', created_at: it.issued_date + 'T12:00:00+05:00' });
    });
  });
  // tools issued against resolved requests (waiting for the rider's acknowledgement)
  reqs.filter((r) => r.status === 'resolved').slice(0, 10).forEach((r, i) => {
    const it = add('tool_issuances', { id: uid(), rider_id: r.rider_id, region_id: r.region_id, tool_type_id: tools[i % 3].id, issued_date: (r.resolved_at || ts(1)).slice(0, 10), next_due_date: addMonths((r.resolved_at || ts(1)).slice(0, 10), 12), serial_number: null, recorded_by: r.assigned_poc_id, request_id: r.id, created_at: r.resolved_at });
    issuances.push(it);
  });
  // a resigned rider who still holds tools
  gone.forEach((g) => issuances.filter((x) => x.rider_id === g.id).slice(0, 2).forEach((x, i) => { if (i === 1) { x.recovered_on = day(ri(1, 9)); x.recovered_note = 'Returned to store'; } }));

  // ---------- warnings
  const wtypes = ['Late arrival', 'Uniform not worn', 'Sample handling lapse', 'Rude behaviour', 'Absent without notice'].map((name) => add('warning_types', { id: uid(), name, active: true, created_at: ts(400, 6) }));
  for (let i = 0; i < 22; i++) {
    const rd = i === 0 ? me : pick(riders), wt = pick(wtypes), d = ri(1, 90);
    add('disciplinary_actions', { id: uid(), rider_id: rd.id, warning_type_id: wt.id, action_type: wt.name, description: pick(['Reached the first visit 40 minutes late.', 'Second reminder this month.', 'Verbal warning given, written copy shared.', 'Was not wearing the company shirt during visits.', 'Late sample drop-off at the lab.']), recorded_by: leads[rd._region.id].id, created_at: ts(d) });
  }

  // ---------- expiry tracker
  const etypes = ['Driving Licence', 'Bike Token Tax', 'Bike Insurance', 'Medical Fitness', 'Hepatitis B Vaccination'].map((name) => add('expiry_item_types', { id: uid(), name, active: true, created_at: ts(400, 6) }));
  riders.forEach((rd, i) => {
    const n = rd === me ? 2 : ri(0, 2);
    for (let k = 0; k < n; k++) {
      const et = etypes[(i + k) % etypes.length]; const exp = day(-ri(-25, 150)); const g = uid();
      add('expiry_items', { id: uid(), group_id: g, rider_id: rd.id, region_id: rd._region.id, applies_to_role: 'Rider', item_type_id: et.id, item_type: et.name, item_label: et.name + ' — ' + rd.full_name.split(' ')[0],
        expiry_date: exp, status: chance(0.1) ? 'closed' : 'active', created_by: leads[rd._region.id].id, created_at: ts(ri(20, 200)), deleted_at: null, deleted_by: null });
    }
  });
  regions.forEach((r) => add('expiry_items', { id: uid(), group_id: uid(), rider_id: null, region_id: r.id, applies_to_role: 'All', item_type_id: null, item_type: 'Rental Agreement', item_label: r.name + ' office rental agreement', expiry_date: day(-ri(10, 200)), status: 'active', created_by: P.super.id, created_at: ts(100), deleted_at: null }));

  // ---------- compliance
  const ctypes = ['Uniform photo', 'Bike fitness check', 'Kit check (cooler, tourniquet, strips)', 'Monthly training quiz'].map((name) => add('compliance_item_types', { id: uid(), name, active: true, created_at: ts(400, 6) }));
  [ym(0), ym(1), ym(2)].forEach((period, pi) => riders.forEach((rd) => ctypes.forEach((ct) => { if (chance(pi === 0 ? 0.55 : 0.9)) add('compliance_submissions', { id: uid(), rider_id: rd.id, region_id: rd._region.id, item_type_id: ct.id, period, submitted_at: ts(pi * 30 + ri(0, 20)), created_at: ts(pi * 30 + ri(0, 20)) }); })));

  // ---------- tasks
  const TASKS = ['Collect monthly kit-check photos from all riders', 'Update roster day-offs for next week', 'Arrange bike service camp for South region', 'Share the new sample labelling SOP with riders', 'Verify fuel cards for new joiners', 'Plan Eid duty roster', 'Follow up on pending uniform requests', 'Prepare weekly TAT report', 'Conduct field visit for two riders', 'Collect expired driving licence copies'];
  const supervisors = [P.poc, P.ai, P.coord, P.inv, poc2, poc3].concat(Object.values(leads), Object.values(coords));
  [[P.super, P.admin, 'Review the monthly KPI dashboard', 'in_progress'], [P.super, P.admin, 'Approve the new uniform vendor', 'pending'], [P.admin, P.super, 'Share the Q4 hiring plan', 'pending'], [P.admin, P.super, 'Check fuel reimbursement for Multan', 'completed']].forEach(([to, by, title, st], i) => {
    add('tasks', { id: uid(), title, description: 'Please complete and update here.', assigned_to: to.id, assigned_by: by.id, region_id: null, due_date: day(-ri(1, 7)), status: st, created_at: ts(i + 1), deleted_at: null, deleted_by: null });
  });
  for (let i = 0; i < 36; i++) {
    const to = i < 6 ? [P.ai, P.coord, P.inv, P.poc, P.ai, P.coord][i] : pick(supervisors); const by = to.role === 'regional_poc' ? P.admin : pick([P.super, P.admin, P.poc]);
    const age = ri(0, 40); const st = age < 5 ? pick(['pending', 'in_progress']) : pick(['completed', 'completed', 'in_progress', 'pending']);
    const t = add('tasks', { id: uid(), title: pick(TASKS), description: 'Please complete and update here.', assigned_to: to.id, assigned_by: by.id, region_id: to.region_id, due_date: day(age - ri(2, 10)), status: st, created_at: ts(age), deleted_at: null, deleted_by: null });
    if (st !== 'pending') add('task_updates', { id: uid(), task_id: t.id, message: st === 'completed' ? 'Completed.' : 'Working on it.', new_status: st, created_by: to.id, created_at: ts(Math.max(age - 1, 0)) });
  }

  // ---------- circulars
  const ccats = ['Operations', 'HR', 'Safety', 'Quality'].map((name) => add('circular_categories', { id: uid(), name, active: true, created_at: ts(400, 6) }));
  const CIRC = [
    ['Winter shift timings', 'From 1st December the morning shift starts at 7:30am. Please plan your first visits accordingly.', 0],
    ['Helmet is compulsory', 'Riding without a helmet is not allowed during duty hours. Area Incharges will check during field visits.', 2],
    ['Sample drop-off cut-off time', 'All morning samples must reach the lab by 1:00pm. Late samples must be reported to the Coordinator.', 3],
    ['Eid holidays roster', 'Day-offs during Eid will be shared by each Area Incharge one week before.', 0],
    ['New uniform distribution', 'New winter jackets will be issued region-wise. Requests can be made from the Requests page.', 1],
    ['Fuel reimbursement: daily meter readings', 'Please enter your bike meter opening and closing reading every day in the app.', 0],
    ['Cooler temperature checks', 'Check the ice packs before every shift. Report damaged coolers the same day.', 3],
    ['Quarterly performance review', 'Top performers of the quarter will be announced on the home page.', 1]
  ];
  const circs = CIRC.map(([title, body, ci], i) => add('circulars', { id: uid(), title, body, category_id: ccats[ci].id, created_by: i % 2 ? P.admin.id : P.super.id, target_region_id: null, target_region_ids: null, target_role: null, target_roles: null, push_to_kb: i === 2 || i === 6, created_at: ts(i * 6 + 1), deleted_at: null, deleted_by: null }));
  circs.forEach((c, i) => T.profiles.filter((p) => p.status === 'active' && p.id !== c.created_by).forEach((p) => { if (p.id === me.id && i < 2) return; if (chance(i < 2 ? 0.5 : 0.85)) add('circular_acks', { id: uid(), circular_id: c.id, user_id: p.id, acknowledged_at: ts(Math.max(i * 6 - 1, 0)), created_at: ts(Math.max(i * 6 - 1, 0)) }); }));

  // ---------- knowledge base, resources, release notes, notices, popups
  [['How to raise a request', 'Open Requests → New Request, choose the category, write a short description and submit. You can follow the progress in the same page.'],
    ['Sample handling checklist', '1. Label every tube at the patient\'s home.\n2. Keep samples in the cooler with ice packs.\n3. Drop off before the cut-off time.'],
    ['Bike maintenance policy', 'Minor repairs are paid by the company after approval from the Area Incharge. Keep the receipt.'],
    ['Leave policy for riders', 'Leave must be requested at least 2 days before, except emergencies.'],
    ['Using the POS machine', 'Charge the POS every night. Report faults from My POS → Report a fault.'],
    ['Fuel reimbursement guide', 'Enter Opening in the morning and Closing at the end of the day. Add a meter picture when asked.']]
    .forEach(([title, body], i) => add('knowledge_base_articles', { id: uid(), title, body, table_data: null, created_by: i % 2 ? P.admin.id : P.super.id, created_at: ts(20 + i * 9) }));
  [['Lab test price list', 'Lab', 'https://example.com/price-list'], ['Rider training videos', 'Training', 'https://example.com/training'], ['HR leave form', 'HR', 'https://example.com/leave-form'], ['Emergency contacts', 'Operations', 'https://example.com/contacts'], ['Uniform size chart', 'HR', 'https://example.com/sizes'], ['Safety SOP', 'Operations', 'https://example.com/safety']]
    .forEach(([title, category, url]) => add('resource_links', { id: uid(), title, category, url, created_by: P.super.id, created_at: ts(60) }));
  [['Acknowledgements screen', 'Force acknowledge now opens a clear list with preview and settings.'], ['Fuel Reimbursement', 'Daily meter readings for riders, monthly entry for couriers.'], ['Request details panel', 'Requests open in a side panel with all actions in the header.'], ['Top performers', 'Monthly top performers on the home page.']]
    .forEach(([title, body], i) => add('release_notes', { id: uid(), title, body, created_by: P.super.id, created_at: ts(i * 7 + 1) }));
  add('home_notices', { id: uid(), message: 'Bike service camp this Saturday at the Gulberg office, 10am to 4pm.', active: true, expires_at: day(-5), created_by: P.super.id, created_at: ts(2) });
  add('home_notices', { id: uid(), message: 'Please acknowledge the new winter shift circular.', active: true, expires_at: null, created_by: P.admin.id, created_at: ts(1) });
  add('popup_announcements', { id: uid(), title: 'Welcome to FieldHub', body: 'This is the demo version with sample data. Feel free to click around: changes stay on this device only.', active: true, created_by: P.super.id, created_at: ts(1) });

  // ---------- field visits
  const CPS = [['Rider in full uniform', 15], ['Helmet worn', 15], ['Cooler with ice packs', 15], ['Samples labelled correctly', 20], ['Tourniquet & strips available', 10], ['Polite with customer', 15], ['On time for the visit', 10]];
  const cps = CPS.map(([name, weight], i) => add('fv_checkpoints', { id: uid(), name, weight, active: true, sort_order: (i + 1) * 10, created_at: ts(300, 6) }));
  const centers = [];
  regions.forEach((r) => r._subs.forEach((sr, k) => centers.push(add('fv_centers', { id: uid(), name: 'Chughtai Lab ' + sr.name, code: 'C' + (100 + centers.length), city: r.name.indexOf('Lahore') === 0 || r.name === 'DHA Lahore' || r.name === 'Raiwind' ? 'Lahore' : r.name, latitude: 31.45 + rnd() * 0.15, longitude: 74.25 + rnd() * 0.15, radius_m: 150, active: true, created_by: P.super.id, created_at: ts(200, 6) }))));
  const fvRiders = riders.filter((x, i) => i % 2 === 0 || x === me);
  fvRiders.forEach((rd) => {
    const nV = ri(1, 4);
    for (let k = 0; k < nV; k++) {
      const age = ri(1, 80), by = leads[rd._region.id];
      const answers = cps.map((c) => { const ok = chance(0.86); return { cp: c.id, text: c.name, weight: c.weight, status: ok ? 'OK' : 'Issue', obs: ok ? '' : pick(['Not available at the time of visit.', 'Advised and corrected on the spot.', 'Needs a replacement.']) }; });
      const score = Math.round(answers.reduce((a, x) => a + (x.status === 'OK' ? x.weight : 0), 0) * 10) / 10;
      const v = add('fv_visits', { id: uid(), rider_id: rd.id, rider_name: rd.full_name, rider_employee_id: rd.employee_id, region_id: rd._region.id, region_name: rd._region.name, sub_region_name: rd._sub.name, submitted_by: by.id, submitted_by_name: by.full_name,
        visit_date: day(age), visit_type: chance(0.7) ? 'onsite' : 'online', score, ok_count: answers.filter((a) => a.status === 'OK').length, issue_count: answers.filter((a) => a.status !== 'OK').length, edit_count: 0, answers, center_id: pick(centers).id, created_at: ts(age) });
      answers.filter((a) => a.status !== 'OK').forEach((a) => { const res = age > 10 && chance(0.7); add('fv_issues', { id: uid(), visit_id: v.id, rider_id: rd.id, rider_name: rd.full_name, region_id: rd._region.id, visit_date: v.visit_date, cp_key: a.cp, cp_text: a.text, observation: a.obs, status: res ? 'resolved' : 'open', resolved_at: res ? ts(age - 3) : null, resolved_note: res ? 'Corrected' : null, created_at: v.created_at }); });
    }
  });
  T.profiles.filter((p) => p.role === 'team_lead').forEach((p) => add('fv_targets', { id: uid(), profile_id: p.id, onsite_kpi: 6, online_target: 20, effective_from: day(120), note: 'Monthly target', created_at: ts(120) }));
  add('fv_checkpoint_log', { id: 1, action: 'published', detail: '7 checkpoints', changed_by: P.super.id, changed_by_name: P.super.full_name, changed_at: ts(90) });

  // ---------- POS
  const faults = ['Not printing', 'Battery issue', 'Screen broken', 'Network / SIM error', 'Card reader not working'].map((name, i) => add('pos_fault_types', { id: uid(), name, active: true, sort_order: (i + 1) * 10, created_at: ts(200, 6) }));
  const banks = ['HBL', 'Meezan Bank', 'UBL', 'Bank Alfalah'];
  riders.forEach((rd, i) => {
    if (i % 3 === 2 && rd !== me) return;
    const m = add('pos_machines', { id: uid(), sn: 'SN' + ri(100000, 999999), bank_name: pick(banks), mid: 'M' + ri(10000, 99999), tid: 'T' + ri(10000, 99999), employee_id: rd.employee_id, rider_id: rd.id, rider_name: rd.full_name, nexus_id: 'NX-' + ri(1000, 9999),
      device_type: pick(['Android', 'Non-Android']), region_id: rd._region.id, sub_region_id: rd._sub.id, issued_date: day(ri(10, 300)), charger_given: chance(0.8), status: chance(0.08) ? 'in_repair' : 'issued', created_at: ts(ri(10, 300)), updated_at: ts(ri(0, 10)) });
    add('pos_events', { id: 5000 + T.pos_events?.length || 5000, machine_id: m.id, action: 'issued', detail: 'Issued to ' + rd.full_name, actor: P.inv.id, created_at: m.created_at });
    if (m.status === 'in_repair') add('pos_repairs', { id: uid(), machine_id: m.id, rider_id: rd.id, rider_name: rd.full_name, rider_employee_id: rd.employee_id, fault_type_id: faults[0].id, fault_name: faults[0].name, remark: 'Stopped printing in the morning.', reported_by_rider: true, status: 'reported', created_at: ts(ri(0, 4)) });
  });
  for (let i = 0; i < 9; i++) add('pos_machines', { id: uid(), sn: 'SN' + ri(100000, 999999), bank_name: pick(banks), mid: 'M' + ri(10000, 99999), tid: 'T' + ri(10000, 99999), employee_id: null, rider_id: null, rider_name: null, nexus_id: null, device_type: pick(['Android', 'Non-Android']), region_id: pick(lahore).id, sub_region_id: null, issued_date: null, charger_given: false, charger_in_stock: true, status: i < 7 ? 'in_stock' : 'retired', created_at: ts(ri(30, 300)), updated_at: ts(ri(0, 30)) });
  (T.pos_events || []).forEach((e, i) => { e.id = 5000 + i; });

  // ---------- top performers
  [riders[3], riders[16], riders[30], me].forEach((rd, i) => add('top_performers', { id: uid(), rider_id: rd.id, rider_name: rd.full_name, employee_id: rd.employee_id, region_name: rd._region.name, perf_month: ym(1) + '-01', expires_on: day(-20), note: pick(['Highest visits with zero complaints', 'Best TAT in the region', '100% field-visit score']), photo: null, photos: [], created_by: P.super.id, created_at: ts(5 + i),
    kpis: i === 1 ? null : { score: [95.13, 0, 93.4, 91.8][i], note: null, source: 'excel', updated_at: ts(4),
      elig: [{ label: 'Minimum orders', value: (246 - i * 12) + ' orders', target: '≥ 200', ok: true }, { label: 'HS Rider', value: 'HS rider', target: 'not tagged Non-HS', ok: true }, { label: 'Non-Tech Complaints', value: '0', target: '0', ok: true }, { label: 'Pre-Analytical Errors', value: '0', target: '0', ok: true }],
      rank: [{ label: 'On-Time %', value: '98.80%', target: '≥ 90%', ok: true, weight: 25, points: 24.7 }, { label: 'Online %', value: '94.72%', target: '≥ 95%', ok: false, weight: 20, points: 18.94 }, { label: 'Pin Accuracy %', value: '95.26%', target: '≥ 98%', ok: false, weight: 20, points: 19.05 },
        { label: 'Feedback (30+ at 4.8+)', value: '38 feedbacks · 5.00 of 5', target: '≥ 30 at ≥ 4.8', ok: true, weight: 20, points: 17.43 }, { label: 'Hotspot %', value: '100.00%', target: '≥ 85%', ok: true, weight: 15, points: 15 }] } }));

  // ---------- Fuel Trends (monthly history)
  const fcats = ['Home Sampling', 'Home Care', 'Accounts Courier', 'Sample Collection Courier', 'Maintenance Team'];
  fcats.forEach((name) => add('fuel_categories', { id: uid(), name, created_at: ts(400, 6) }));
  [['Home Sampling', 90, null, 3000, 1.6], ['Home Care', 80, null, 2600, 1.8], ['Accounts Courier', 70, null, 2200, null], ['Sample Collection Courier', 110, null, 3400, null], ['Maintenance Team', 60, null, 1800, null]]
    .forEach(([category, max_liters, max_amount, max_km, max_lpv]) => add('fuel_limits', { id: uid(), category, max_liters, max_amount, max_km, max_lpv }));
  for (let b = 12; b >= 1; b--) add('fuel_rates', { id: uid(), month: ym(b) + '-01', rs_per_km: Math.round((6.5 + (12 - b) * 0.15) * 100) / 100 });
  let frId = 1;
  for (let b = 12; b >= 1; b--) {
    const month = ym(b) + '-01';
    riders.forEach((rd, i) => {
      const cat = i % 6 === 5 ? 'Home Care' : 'Home Sampling';
      const visits = ri(70, 160), km = Math.round(visits * (6 + rnd() * 5) * (i % 13 === 4 ? 3.6 : 1)), lit = Math.round(km / 38);
      add('fuel_records', { id: frId++, month, employee_id: rd.employee_id, rider_name: rd.full_name, lead_name: leads[rd._region.id].full_name, region_name: rd._region.name, city: rd._region.name.indexOf('Lahore') >= 0 || rd._region.name === 'DHA Lahore' ? 'Lahore' : rd._region.name, location: rd._sub.name, category: cat, approved_liters: lit, amount: Math.round(lit * 265), km, visits });
    });
    ['Accounts Courier', 'Sample Collection Courier', 'Maintenance Team'].forEach((cat, k) => { for (let j = 0; j < 3; j++) { const km = ri(1400, 3200), lit = Math.round(km / 35); add('fuel_records', { id: frId++, month, employee_id: 'CR-' + (300 + k * 10 + j), rider_name: 'Courier ' + String.fromCharCode(65 + k * 3 + j), lead_name: 'Courier Manager', region_name: pick(['Lahore Center', 'Lahore South', 'Multan']), city: 'Lahore', location: 'Head Office', category: cat, approved_liters: lit, amount: Math.round(lit * 265), km, visits: 0 }); } });
  }
  regions.forEach((r) => [ym(3), ym(1)].forEach((m) => add('fuel_centers', { id: T.fuel_centers ? T.fuel_centers.length + 1 : 1, month: m + '-01', category: 'Home Sampling', region_name: r.name, centers: ri(2, 9) })));

  // ---------- Fuel Reimbursement
  add('fr_settings', { id: 1, cycle_start_day: 16, back_days: 2, allow_equal: false, drive_url: 'https://demo-drive.invalid/exec', updated_at: ts(30) });
  const groups = [['Home Sampling', true, 12], ['Home Care', true, 15], ['Accounts Courier', false, null], ['Sample Collection Courier', false, null]].map(([name, visit_based, mk]) => add('fr_groups', { id: uid(), name, visit_based, max_km_per_visit: mk, active: true, created_at: ts(30) }));
  const bike = add('fr_vehicle_types', { id: uid(), name: 'Motorbike', km_per_litre: 40, maint_per_km: 1.5, max_km_day: 250, max_gap_km: 60, active: true, created_at: ts(30) });
  add('fr_vehicle_types', { id: uid(), name: 'Car', km_per_litre: 12, maint_per_km: 4, max_km_day: 400, max_gap_km: 100, active: true, created_at: ts(30) });
  regions.forEach((r) => add('fr_region_cfg', { region_id: r.id, reviewer: lahore.includes(r) ? 'area' : 'super_admin' }));
  add('fr_photo_rules', { id: uid(), scope: 'all', scope_id: null, rule: 'optional', created_at: ts(30) });
  add('fr_access', { id: uid(), user_id: P.ai.id, regions: [RG('Lahore Center').id], groups: [], can_review: true, can_enter: true, can_request: true, title: 'Area Lead', updated_at: ts(20) });
  add('fr_access', { id: uid(), user_id: P.poc.id, regions: [RG('Lahore Center').id, RG('Lahore South').id], groups: [], can_review: true, can_enter: false, can_request: true, title: 'Regional Lead', updated_at: ts(20) });
  const frp = [];
  riders.forEach((rd, i) => frp.push(add('fr_people', { id: uid(), profile_id: rd.id, full_name: rd.full_name, employee_id: rd.employee_id, region_id: rd._region.id, city_id: rd._sub.id, group_id: (i % 6 === 5 ? groups[1] : groups[0]).id, vehicle_type_id: bike.id, status: 'active', source: 'roster', created_at: ts(25), updated_at: ts(25) })));
  const couriers = [];
  for (let j = 0; j < 5; j++) couriers.push(add('fr_people', { id: uid(), profile_id: null, full_name: 'Courier ' + String.fromCharCode(65 + j), employee_id: 'CR-' + (300 + j), region_id: RG('Lahore Center').id, city_id: RG('Lahore Center')._subs[0].id, group_id: groups[2 + (j % 2)].id, vehicle_type_id: bike.id, status: 'active', source: 'manual', created_at: ts(25), updated_at: ts(25) }));
  add('fr_people', { id: uid(), profile_id: null, full_name: nameGen(), employee_id: 'CR-399', region_id: RG('Lahore South').id, city_id: RG('Lahore South')._subs[0].id, group_id: groups[2].id, vehicle_type_id: bike.id, status: 'pending', source: 'request', requested_by: P.poc.id, created_at: ts(1), updated_at: ts(1) });
  // readings for the current and previous cycle
  const cycStart = (() => { const d = new Date(T0); if (d.getUTCDate() >= 16) d.setUTCDate(16); else { d.setUTCMonth(d.getUTCMonth() - 1); d.setUTCDate(16); } return d; })();
  const daysBack = Math.round((T0 - cycStart) / 864e5) + 30;
  frp.forEach((x, i) => {
    let meter = ri(12000, 48000);
    for (let n = daysBack; n >= 0; n--) {
      if (n === 0 && i % 3 === 0) continue;           // some riders have not entered today yet
      if (chance(0.12)) { meter += ri(5, 40); continue; }  // day off
      const check = n > 0 && chance(0.007);
      const open = meter + ri(4, 25),   // v248: a few personal KM overnight (equal readings = home distance, which the rules refuse)
      km = check ? ri(255, 295) : ri(35, 95), close = open + km; meter = close;
      add('fr_readings', { id: uid(), person_id: x.id, day: day(n), opening: open, closing: n === 0 && chance(0.6) ? null : close, open_photo: null, close_photo: null, status: check ? 'check' : 'ok', check_kind: check ? 'close' : null, check_note: check ? 'That is ' + km + ' KM in one day (Opening ' + open + ' → Closing ' + close + '). The limit is 250 KM. — Reason: ' + pick(['Long route to Raiwind for a home visit', 'Two extra visits in Kasur', 'Sample drop to the main lab twice']) : null, entered_by: x.profile_id, updated_at: ts(n, 13) });
    }
  });
  couriers.forEach((c) => { const prev = new Date(cycStart); prev.setUTCMonth(prev.getUTCMonth() - 1); const o = ri(20000, 60000); add('fr_monthly', { id: uid(), person_id: c.id, cycle_start: prev.toISOString().slice(0, 10), opening: o, closing: o + ri(1500, 3000), note: null, entered_by: P.super.id, updated_at: ts(10) }); });
  // v199: month-end review samples — visits of the last cycle, per-visit KM, Fleet / CRM tags
  { const prev = new Date(cycStart); prev.setUTCMonth(prev.getUTCMonth() - 1); const pc = prev.toISOString().slice(0, 10);
    frp.forEach((x, i) => { add('fr_visits', { id: uid(), cycle_start: pc, person_id: x.id, employee_id: x.employee_id, name: x.full_name, visits: ri(90, 170), uploaded_at: ts(3) }); if (i % 4 !== 3) add('fr_person_info', { id: uid(), person_id: x.id, category: i % 3 === 0 ? 'CRM' : 'Fleet', updated_at: ts(5) }); });
    add('fr_visit_rates', { id: uid(), scope: 'all', scope_id: null, km: 10, updated_at: ts(5) });
    add('fr_visit_rates', { id: uid(), scope: 'region', scope_id: RG('Lahore Center').id, km: 9, updated_at: ts(5) }); }
  for (let i = 0; i < 12; i++) add('fr_log', { id: i + 1, at: ts(i * 2), actor: P.super.id, entity: pick(['people', 'settings', 'reading', 'access']), entity_id: null, action: pick(['changed', 'added', 'entered by staff', 'check approved']), old_val: null, new_val: { note: 'sample' }, reason: null });

  // ---------- acknowledgements (v102)
  add('fh_ack_settings', { id: 1, force_enabled: true, min_hours: 48, auto_enabled: false, auto_hours: 72, remind_enabled: true, remind_hours: 6, rider_prompt: true });

  // ---------- notifications for the demo logins
  // ---------- v200: Rider Queries samples
  { const cats = [['Salary / payment', 24, 72, 'Salary, deductions, allowances'], ['Fuel reimbursement', 24, 72, 'Fuel claim, readings, approved KM'], ['Tools / uniform', 24, 72, 'Helmet, bags, uniform, POS'], ['Roster / day off / shift', 12, 48, 'Day off, shift timing'], ['Leave', 12, 48, 'Leave request or balance'], ['Bike / E-bike', 12, 48, 'Bike problem, charging'], ['App / login problem', 8, 24, 'Cannot sign in, app not working'], ['Other', 24, 72, 'Anything else']]
      .map(([n, f, t, hh], i) => add('hq_categories', { id: uid(), name: n, first_reply_hours: f, tat_hours: t, hint: hh, active: true, sort: (i + 1) * 10, route: i === 3 || i === 4 ? 'region_lead' : 'me', route_user: null, created_at: ts(60), updated_at: ts(60) }));
    let no = 0; const hrsAgo = (x) => new Date(T0 - x * 36e5).toISOString();
    const qq = (rider, cat, subject, body, ageH, extra, msgs) => { no++; const q = add('hq_queries', Object.assign({ id: uid(), ref_no: no, raised_by: rider.id, region_id: rider.region_id, category_id: cat.id, subject, priority: 'normal', status: 'new', last_by: 'rider', assigned_to: null, assigned_by: null, assigned_at: null, first_reply_at: null, wait_started_at: null, wait_secs: 0, resolved_at: null, resolved_by: null, resolution: null, reopen_count: 0, rating: null, rating_note: null, rider_seen_at: hrsAgo(ageH), staff_seen_at: null, created_at: hrsAgo(ageH), updated_at: hrsAgo(ageH) }, extra));
      add('hq_messages', { id: uid(), query_id: q.id, author_id: rider.id, kind: 'msg', body, created_at: hrsAgo(ageH) }); (msgs || []).forEach(([a, k, b, hA]) => add('hq_messages', { id: uid(), query_id: q.id, author_id: a ? a.id : null, kind: k, body: b, created_at: hrsAgo(hA) })); return q; };
    const r2 = riders[3] || me, r3 = riders[7] || me, r4 = riders[12] || me;
    qq(me, cats[1], 'November fuel amount not received', 'My fuel claim for 16 Oct – 15 Nov is not in my account yet. Please check.', 30, { status: 'waiting_rider', last_by: 'staff', first_reply_at: hrsAgo(26), wait_started_at: hrsAgo(26), updated_at: hrsAgo(26) }, [[P.super, 'msg', 'Please share your bank account last 4 digits so accounts can check.', 26]]);
    qq(r2, cats[2], 'Helmet strap broken', 'The strap of my helmet broke today. I need a new one.', 5);
    qq(r3, cats[3], 'Day off change for Friday', 'I need Friday off this week instead of Sunday for a family event.', 52, { status: 'assigned', last_by: 'staff', first_reply_at: hrsAgo(48), assigned_to: P.ai.id, assigned_by: P.super.id, assigned_at: hrsAgo(48), updated_at: hrsAgo(48) }, [[P.super, 'event', 'Assigned to ' + P.ai.full_name, 48], [P.super, 'internal', 'Please check the roster and reply.', 48]]);
    qq(r4, cats[6], 'Cannot sign in on new phone', 'I changed my phone and the app says invalid password.', 80, { status: 'resolved', last_by: 'staff', first_reply_at: hrsAgo(78), resolved_at: hrsAgo(70), resolved_by: P.super.id, resolution: 'Password reset done — please sign in with the new password sent by SMS.', rating: 5, updated_at: hrsAgo(70) }, [[P.super, 'msg', 'Password reset done — please sign in with the new password sent by SMS.', 70], [P.super, 'event', 'Resolved — query closed', 70]]);
  }
  const notice = (u, kind, title, body, age) => add('expiry_notices', { id: uid(), user_id: u.id, kind, title, body, created_at: ts(age), read_at: null });
  notice(me, 'expiry', 'Driving Licence expires soon', 'Your Driving Licence expires in 12 days. Please renew it and share a copy with your Area Incharge.', 1);
  notice(me, 'pos_issued', 'POS machine issued', 'A POS machine was issued to you. Please keep it charged.', 6);
  notice(P.ai, 'expiry', '3 items expire this week', 'Bike Token Tax and Driving Licence items in Lahore Center expire within 7 days.', 0);

  // ---------- settings rows
  add('system_settings', { id: 1, portal_active: true, maintenance_message: 'FieldHub is temporarily unavailable for maintenance. Please check back shortly.', welcome_title: 'Welcome to FieldHub', welcome_text: 'Home Sampling operations in one place: requests, roster, tools, field visits and fuel.',
    app_apk_url: null, app_min_build: 0, app_latest_build: 0, app_update_message: null, circular_word_limit: 300, request_remark_word_limit: 80, task_remark_word_limit: 80, warning_word_limit: 120, fv_geo_required: false, fv_issue_min_words: 3,
    session_timeout_minutes: 0, web_auto_signout_enabled: false, notification_retain_count: 50, nav_icons: null, updated_by: P.super.id, updated_at: ts(10) });
  add('branding_settings', { id: 1, tagline: 'Operational Excellence | FieldHub Portal', subtitle: 'Secure access for authorized personnel', login_title: 'Home Sampling FieldHub Login', login_subtitle: 'Enter your mobile number and password to continue', logo_url: null, sidebar_bg_url: null, login_bg_url: null, favicon_url: null, login_style: 'city', updated_at: ts(30) });
  add('home_banner', { id: 1, image_url: null, image_path: null, title: null, expires_at: null, updated_at: ts(30) });
  add('fh_fuel_security', { id: 1, required: false });
  [['How do I raise a request?', 'Open Requests and press + New Request.', null], ['Where is my roster?', 'Open Roster from the menu to see your hotspot, shift and day off.', ['rider']], ['How do I reset a password?', 'Team → choose the person → Reset password.', ['super_admin', 'admin', 'team_lead']]]
    .forEach(([label, answer, roles], i) => add('chat_quick_questions', { id: uid(), label, answer, roles, sort_order: (i + 1) * 10, active: true, created_at: ts(50) }));
  add('password_reset_requests', { id: uid(), phone: riders[5].phone, note: 'Forgot my password after phone change', status: 'pending', created_at: ts(0, 5) });
  for (let i = 0; i < 40; i++) { const p = pick(T.profiles); add('activity_log', { id: uid(), actor_id: p.id, action: pick(['created a request', 'updated a task', 'acknowledged a circular', 'added a roster entry', 'issued a tool', 'submitted a field visit']), entity_type: pick(['Request', 'Task', 'Circular', 'Roster', 'Tool', 'Field Visit']), entity_label: p.full_name, archived: false, created_at: ts(ri(0, 20)) }); }
  const views = ['dashboard', 'requests', 'roster', 'tasks', 'circulars', 'tools', 'expiry', 'fieldvisits', 'reports'];
  for (let n = 0; n < 14; n++) views.forEach((v, i) => add('usage_daily', { id: T.usage_daily ? T.usage_daily.length + 1 : 1, day: day(n), view: v, hits: ri(5, 120) - i * 4 }));
  T.profiles.forEach((p) => { if (p.status === 'active') add('user_activity', { user_id: p.id, last_active_at: ts(ri(0, 6)), last_source: chance(0.7) ? 'app' : 'web', web_last_at: ts(ri(0, 9)), app_last_at: ts(ri(0, 3)) }); });

  // ---------- v185: E-Bike Project + roster change requests (added last so the older sample data stays the same)
  {
    const csup = person({ full_name: 'Zahid Rafiq', phone: '03000000008', role: 'courier_supervisor', region_id: RG('Lahore Center').id, employee_id: 'CL-0008' });
    csup.recovery_email = csup.email = 'zahid.rafiq@example.com';
    const coJ = add('ebike_companies', { id: uid(), code: 'JBR', name: 'JBR Eswap', contact: 'Sales desk 042-1234567', active: true, created_at: ts(150) });
    const coZ = add('ebike_companies', { id: uid(), code: 'ZYP', name: 'ZYP Technologies', contact: null, active: true, created_at: ts(150) });
    const live = T.roster_entries.filter((e) => e.status !== 'removed').map((e) => ({ e, p: T.profiles.find((x) => x.id === e.rider_id) })).filter((x) => x.p);
    const subN = (id) => (T.sub_regions.find((x) => x.id === id) || {}).name || null;
    const firstSub = (r) => (T.sub_regions.find((x) => x.region_id === r.id) || {}).name || r.name;
    const bikes = [];
    for (let i = 0; i < 46; i++) {
      const co = i % 3 === 2 ? coZ : coJ; const courier = i >= 34;
      const rg = courier ? RG(['Lahore Center', 'Lahore South', 'Multan'][i % 3]) : (i < 26 ? RG(live[i * 3 % live.length].e.region_id ? T.regions.find((r) => r.id === live[i * 3 % live.length].e.region_id).name : 'Lahore Center') : pick(regions));
      bikes.push(add('ebikes', { id: uid(), company_id: co.id, model: co === coJ ? 'E-Swap 60V' : 'ZYP Cargo X', color: pick(['Blue', 'White', 'Black']), engine_no: (co === coJ ? 'JM' : 'ZM') + (240100 + i), chassis_no: (co === coJ ? 'JC' : 'ZC') + (880200 + i * 7),
        reg_no: i >= 44 ? null : 'LE' + String.fromCharCode(65 + (i % 5)) + '-24-' + (3100 + i), battery_no: 'BT-' + (5500 + i), use_for: courier ? 'courier' : 'home_sampling', status: 'in_stock', region_id: rg.id, city: firstSub(rg),
        received_date: day(ri(95, 160)), purchase_cost: null, monthly_rent: co === coJ ? 9500 : 8800, remark: null, created_at: ts(ri(95, 160)), updated_at: ts(3) }));
    }
    const issue = (b, o) => { const r = add('ebike_issues', Object.assign({ id: uid(), bike_id: b.id, kind: 'rider', holder1_id: null, holder1_name: null, holder1_emp: null, holder1_phone: null, holder2_id: null, holder2_name: null, holder2_emp: null, holder2_phone: null, managed_by: null, region_id: b.region_id, city: b.city, issued_date: day(ri(25, 90)), issue_note: null, odo_out: null, returned_date: null, return_note: null, odo_in: null, issued_by: P.inv.id, returned_by: null, created_at: ts(ri(25, 90)) }, o)); if (!r.returned_date) b.status = 'issued'; return r; };
    // riders: the demo rider (Ali Hassan) first
    const meIdx = live.findIndex((x) => x.p.id === P.rider.id); if (meIdx > 0) live.unshift(live.splice(meIdx, 1)[0]);
    for (let i = 0; i < 26; i++) { const x = live[(i * 2) % live.length]; const b = bikes[i]; b.region_id = x.e.region_id; b.city = subN(x.e.sub_region_id) || b.city;
      issue(b, { kind: 'rider', holder1_id: x.p.id, holder1_name: x.p.full_name, holder1_emp: x.p.employee_id, holder1_phone: x.e.official_mobile || null, region_id: b.region_id, city: b.city }); }
    issue(bikes[2], { kind: 'rider', holder1_name: 'Shahid Mehmood', holder1_emp: 'CL-0990', issued_date: day(140), returned_date: day(100), return_note: 'Rider resigned', created_at: ts(140) });
    bikes[30].status = 'in_repair'; bikes[31].status = 'in_repair'; bikes[32].status = 'retired';
    issue(bikes[33], { kind: 'pool', managed_by: 'H/O store (spare for breakdowns)' });
    const cour = [['Imtiaz Ali', 'CR-301'], ['Naveed Akhtar', 'CR-302'], ['Rashid Khan', 'CR-303'], ['Waqas Javed', 'CR-304'], ['Sajid Hussain', 'CR-305'], ['Tariq Mehmood', 'CR-306'], ['Junaid Iqbal', 'CR-307'], ['Asif Raza', 'CR-308'], ['Kashif Nadeem', 'CR-309'], ['Adnan Saeed', 'CR-310'], ['Umair Aslam', 'CR-311'], ['Fahad Latif', 'CR-312']];
    let ci = 0;
    for (let i = 34; i < 42; i++) { const two = i < 38; const a = cour[ci++]; const b2 = two ? cour[ci++] : null;
      issue(bikes[i], { kind: 'courier', holder1_name: a[0], holder1_emp: a[1], holder1_phone: '0300' + ri(1000000, 9999999), holder2_name: b2 ? b2[0] : null, holder2_emp: b2 ? b2[1] : null, holder2_phone: b2 ? '0300' + ri(1000000, 9999999) : null }); }
    issue(bikes[44], { kind: 'outside', holder1_name: 'Hamza Yousaf', holder1_emp: 'CL-0712', holder1_phone: '03214567890', issue_note: 'Lab staff for urgent pick-ups' });
    issue(bikes[45], { kind: 'outside', holder1_name: 'Saad Anwar', holder1_emp: 'CL-0715', holder1_phone: '03334567812' });
    // repairs
    const fault = (b, o) => add('ebike_faults', Object.assign({ id: uid(), bike_id: b.id, fault: 'Battery not charging / low backup', detail: null, status: 'reported', reported_date: day(3), reported_by: P.inv.id, reported_by_name: P.inv.full_name, sent_date: null, returned_date: null, cost: null, outcome: null, back_to: null, created_at: ts(3), updated_at: ts(2) }, o));
    fault(bikes[30], { fault: 'Motor problem', detail: 'Motor makes noise above 30 km/h', status: 'at_ho', reported_date: day(6), sent_date: day(5) });
    fault(bikes[31], { fault: 'Accident damage', detail: 'Front fork bent', status: 'at_factory', reported_date: day(15), sent_date: day(13) });
    fault(bikes[3], { fault: 'Brakes', detail: 'Rear brake weak', status: 'reported', reported_date: day(1), reported_by: null, reported_by_name: 'Rider (self-reported)' });
    fault(bikes[5], { fault: 'Tyre / puncture', status: 'repaired', reported_date: day(40), sent_date: day(39), returned_date: day(37), cost: 1800, outcome: 'Tube changed', back_to: 'holder' });
    fault(bikes[7], { fault: 'Display / meter', status: 'repaired', reported_date: day(70), sent_date: day(68), returned_date: day(60), cost: 6500, outcome: 'Display replaced under warranty part', back_to: 'stock' });
    fault(bikes[32], { fault: 'Accident damage', detail: 'Frame cracked', status: 'irreparable', reported_date: day(50), sent_date: day(49), returned_date: day(30), cost: 0, outcome: 'Factory: frame not repairable' });
    // monthly bills (last 6 months) for bikes that were in use
    for (let m = 1; m <= 6; m++) {
      bikes.forEach((b, i) => {
        if (b.status === 'retired' || (b.status === 'in_stock' && i !== 2) || (i >= 26 && i < 34 && i !== 33)) return;
        if (m >= 5 && i % 4 === 1) return;   // some bikes came later
        const km = b.use_for === 'courier' ? ri(1300, 2400) : ri(650, 1450);
        add('ebike_bills', { id: uid(), bike_id: b.id, month: ym(m) + '-01', amount: Math.round(km * (2.2 + rnd() * 0.8)), km, bill_no: (b.company_id === coJ.id ? 'JBR-' : 'ZYP-') + ym(m).replace('-', '') + '-' + (100 + i), paid: m > 1 || i % 3 !== 0, paid_date: m > 1 ? day(m * 30 - 20) : null, note: null, created_by: P.inv.id, created_at: ts(m * 30 - 25), updated_at: ts(m * 30 - 25) });
      });
    }
    bikes.slice(0, 12).forEach((b) => add('ebike_expenses', { id: uid(), bike_id: b.id, company_id: b.company_id, exp_date: day(ri(90, 120)), kind: 'Registration', amount: 2500, note: 'Number plate and token', created_by: P.inv.id, created_at: ts(100) }));
    add('ebike_expenses', { id: uid(), bike_id: null, company_id: coJ.id, exp_date: day(45), kind: 'Insurance', amount: 45000, note: 'Fleet insurance — JBR bikes', created_by: P.super.id, created_at: ts(45) });
    add('ebike_expenses', { id: uid(), bike_id: null, company_id: null, exp_date: day(20), kind: 'Accessories', amount: 18000, note: 'Helmets and phone holders', created_by: P.inv.id, created_at: ts(20) });
    add('ebike_settings', { key: 'courier_total', value: { _all: 26, 'Gulberg': 8, 'Johar Town': 6, 'Multan Cantt': 4 }, updated_by: P.super.id, updated_at: ts(30) });
    add('ebike_settings', { key: 'fuel_rate', value: { mode: 'trends' }, updated_by: P.super.id, updated_at: ts(30) });
    // v206: sample schedule of charges (rent per bike, free KM, Rs per KM above that)
    add('ebike_settings', { key: 'charges', value: { [coJ.id]: [{ from: ym(8), rent: 4500, free_km: 3000, bands: [{ from: 3001, to: 4000, rate: 2 }, { from: 4001, to: null, rate: 3 }] }], [coZ.id]: [{ from: ym(8), rent: 5000, free_km: 3000, bands: [{ from: 3001, to: null, rate: 2.5 }] }] }, updated_by: P.super.id, updated_at: ts(30) });
    add('ebike_access', { user_id: P.poc.id, can_manage: false, pages: ['eb_dash', 'eb_bikes'], region_ids: [], cities: [], uses: [], note: 'Sample', updated_by: P.super.id, updated_at: ts(10) });
    let lid = 1;
    const lg = (b, action, detail, who, n) => add('ebike_log', { id: lid++, bike_id: b ? b.id : null, action, detail, by_user: who.id, by_name: who.full_name, at: ts(n) });
    lg(bikes[3], 'fault_reported', { fault: 'Brakes', status: 'reported' }, P.rider, 1);
    lg(bikes[30], 'fault_at_ho', { status: { old: 'reported', new: 'at_ho' } }, P.inv, 5);
    lg(bikes[44], 'issued', { kind: 'outside', holder1_name: 'Hamza Yousaf' }, P.inv, 8);
    lg(bikes[31], 'fault_at_factory', { status: { old: 'reported', new: 'at_factory' } }, P.inv, 13);
    lg(bikes[42], 'bike_added', { use_for: 'courier', city: bikes[42].city }, P.inv, 20);
    // v187: e-bike regions (Lahore = all Lahore regions + DHA; courier regions with their own names) and charging stations
    const lhr = regions.filter((r) => /lahore/i.test(r.name)).map((r) => r.id);
    const er = (name, use, hs, cities, tot) => add('ebike_regions', { id: uid(), name, use_for: use, hs_region_ids: hs, cities, couriers_total: tot == null ? null : tot, active: true, sort: 100, created_at: ts(60) });
    const eL = er('Lahore', 'home_sampling', lhr, [], null), eM = er('Multan', 'home_sampling', [RG('Multan').id], [], null), eF = er('Faisalabad', 'home_sampling', [RG('Faisalabad').id], [], null), eR = er('Raiwind', 'home_sampling', [RG('Raiwind').id], [], null);
    const cC = er('Lahore Central Courier', 'courier', [], ['Gulberg', 'Mall Road', 'Model Town'], 14), cS = er('Lahore South Courier', 'courier', [], ['Johar Town', 'Township'], 8), cM = er('Multan Courier', 'courier', [], ['Multan Cantt'], 4);
    const hsMap = new Map(); [[eL, lhr], [eM, [RG('Multan').id]], [eF, [RG('Faisalabad').id]], [eR, [RG('Raiwind').id]]].forEach(([e, ids]) => ids.forEach((id) => hsMap.set(id, e.id)));
    bikes.forEach((b, i) => { if (b.use_for === 'courier') b.eb_region_id = [cC, cS, cM][i % 3].id; else b.eb_region_id = hsMap.get(b.region_id) || eL.id; });
    T.ebike_issues.forEach((x) => { const b = bikes.find((y) => y.id === x.bike_id); if (b) x.eb_region_id = b.eb_region_id; });
    const stn = (o) => add('ebike_stations', Object.assign({ id: uid(), code: null, company_id: coJ.id, eb_region_id: eL.id, city: 'Gulberg', address: null, lat: null, lng: null, in_premises: true, premises_name: null, location_type: null, location_detail: null, status: 'operational', batteries_total: 20, batteries_charged: 14, slots: 10, chargers: 2, power_kw: 6, hours: '24 hours', contact_name: null, contact_phone: null, installed_date: day(120), last_check: day(3), monthly_rent: null, electricity_by: 'Chughtai Lab', remarks: null, created_by: P.inv.id, created_at: ts(120), updated_at: ts(3) }, o));
    stn({ name: 'Jail Road Main Lab', code: 'JBR-LHR-01', address: 'Jail Road, Lahore', lat: 31.5402, lng: 74.3355, premises_name: 'Chughtai Lab, Jail Road', contact_name: 'Store keeper', contact_phone: '03001112233' });
    stn({ name: 'Johar Town Collection Centre', code: 'JBR-LHR-02', city: 'Johar Town', lat: 31.4697, lng: 74.2728, premises_name: 'Johar Town collection centre', batteries_total: 12, batteries_charged: 7, slots: 6, status: 'under_repair', remarks: 'One charger burnt — company informed' });
    stn({ name: 'Model Town Swap Point', code: 'ZYP-LHR-05', company_id: coZ.id, city: 'Model Town', lat: 31.4834, lng: 74.3256, in_premises: false, location_type: 'Petrol pump', location_detail: 'PSO pump, Model Town Link Road', batteries_total: 16, batteries_charged: 11, monthly_rent: 15000, electricity_by: 'Company (JBR / ZYP)' });
    stn({ name: 'Multan Cantt Centre', code: 'JBR-MUL-01', eb_region_id: eM.id, city: 'Multan Cantt', lat: 30.1798, lng: 71.4527, premises_name: 'Chughtai Lab, Multan Cantt', batteries_total: 8, batteries_charged: 3, status: 'under_process', installed_date: null, remarks: 'Electric connection pending' });
    // a General user (made-up) who may only look at the E-Bike charging stations and Fuel Trends
    const gu = person({ full_name: 'Nadia Karim', role: 'coordinator', region_id: null, employee_id: 'GU00001' });
    ['viewer_only', 'ft_trend', 'eb_stations_view', 'page:resources', 'page_ro:resources'].forEach((k) => add('custom_permissions', { id: uid(), profile_id: gu.id, permission_key: k, granted_by: P.super.id, expires_at: null, created_at: ts(5) }));

    // roster change requests from the Area Incharge (Lahore Center)
    const mine = live.filter((x) => x.e.region_id === RG('Lahore Center').id && x.p.id !== P.rider.id).slice(0, 6);
    const DAYS7 = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const rq = (x, changes, reason, o) => add('roster_change_requests', Object.assign({ id: uid(), entry_id: x.e.id, rider_id: x.p.id, rider_name: x.p.full_name, employee_id: x.p.employee_id, region_id: x.e.region_id, changes, reason, when_mode: 'now', effective_date: null, status: 'pending', requested_by: P.ai.id, requested_by_name: P.ai.full_name, requested_at: ts(1), decided_by: null, decided_by_name: null, decided_at: null, decision_note: null, applied_at: null, apply_note: null }, o));
    const dOff = (x, nd) => ({ day_off: { old: x.e.day_off, new: nd, old_label: x.e.day_off || '—', new_label: nd } });
    if (mine.length >= 5) {
      rq(mine[0], dOff(mine[0], DAYS7[(DAYS7.indexOf(mine[0].e.day_off) + 2) % 7]), 'Rider asked for a different day off for family reasons; swapped with a teammate.', { requested_at: ts(0, 6) });
      rq(mine[1], { shift_id: { old: mine[1].e.shift_id, new: shifts[1].id, old_label: (shifts.find((s) => s.id === mine[1].e.shift_id) || {}).name || '—', new_label: shifts[1].name } }, 'Evening orders are growing in his area.', { when_mode: 'date', effective_date: day(-5), requested_at: ts(1, 9) });
      rq(mine[2], { hotspot: { old: mine[2].e.hotspot, new: 'Liberty Market', old_label: mine[2].e.hotspot || '—', new_label: 'Liberty Market' } }, 'Cover for the rider on leave.', { requested_at: ts(2, 7) });
      rq(mine[3], dOff(mine[3], 'Sunday'), 'Sunday off as per new plan.', { status: 'applied', decided_by: P.super.id, decided_by_name: P.super.full_name, decided_at: ts(6), applied_at: ts(6), requested_at: ts(7) });
      rq(mine[4], dOff(mine[4], 'Friday'), 'Wants Friday off.', { status: 'rejected', decided_by: P.super.id, decided_by_name: P.super.full_name, decided_at: ts(9), decision_note: 'Fridays already have too many riders off in Gulberg.', requested_at: ts(10) });
      // v188: a new trainee and a trainee → roster request
      const lc = RG('Lahore Center'); const lcSub = (T.sub_regions || []).find((x) => x.region_id === lc.id) || {};
      const base = { entry_id: null, rider_id: null, region_id: lc.id, when_mode: 'now', effective_date: null, status: 'pending', requested_by: P.ai.id, requested_by_name: P.ai.full_name, decided_by: null, decided_by_name: null, decided_at: null, decision_note: null, applied_at: null, apply_note: null };
      add('roster_change_requests', Object.assign({}, base, { id: uid(), kind: 'ojt_add', rider_name: 'Hamid Raza', employee_id: null, changes: {}, reason: 'Replacement for the rider who left Gulberg; area is short of riders.', requested_at: ts(0, 3),
        person: { full_name: 'Hamid Raza', mobile: '03214567890', employee_id: null, designation_id: desig[1].id, region_id: lc.id, sub_region_id: lcSub.id || null, joining_date: day(2), expected_end: day(-30), trainer_name: P.ai.full_name, notes: null } }));
      const tr = { id: uid(), full_name: 'Usman Ghani', mobile: '03219876543', employee_id: 'CL-2101', region_id: lc.id, sub_region_id: lcSub.id || null, designation_id: desig[1].id, joining_date: day(28), expected_end: day(1), trainer_name: P.ai.full_name, notes: null, status: 'in_training', moved_rider_id: null, moved_at: null, created_by: P.ai.id, created_at: ts(28), updated_at: ts(2) };
      add('roster_ojt', tr);
      add('roster_change_requests', Object.assign({}, base, { id: uid(), kind: 'ojt_move', ojt_id: tr.id, rider_name: tr.full_name, employee_id: tr.employee_id, reason: 'Training complete — ready for his own area.', requested_at: ts(0, 5),
        changes: { day_off: { old: null, new: 'Sunday', new_label: 'Sunday' }, shift_id: { old: null, new: shifts[0].id, new_label: shifts[0].name } } }));
    }
  }

  // v262: monthly KPI score cards for many riders (kpi_scores)
  const kpiCard = (rd, b) => { const ot = 85 + Math.random() * 15, on = 90 + Math.random() * 10, pin = 93 + Math.random() * 7, hot = 75 + Math.random() * 25, fbn = ri(15, 45), fbr = 4.4 + Math.random() * 0.6, ord = ri(150, 280);
    const r2 = (x) => Math.round(x * 100) / 100, pts = (v, w) => r2(Math.min(w, v * w / 100)), fbp = r2(20 * Math.min(1, fbn / 30) * Math.min(1, fbr / 5));
    const rank = [{ label: 'On-Time %', value: ot.toFixed(2) + '%', target: '≥ 90%', ok: ot >= 90, weight: 25, points: pts(ot, 25) }, { label: 'Online %', value: on.toFixed(2) + '%', target: '≥ 95%', ok: on >= 95, weight: 20, points: pts(on, 20) },
      { label: 'Pin Accuracy %', value: pin.toFixed(2) + '%', target: '≥ 98%', ok: pin >= 98, weight: 20, points: pts(pin, 20) }, { label: 'Feedback (30+ at 4.8+)', value: fbn + ' feedbacks · ' + fbr.toFixed(2) + ' of 5', target: '≥ 30 at ≥ 4.8', ok: fbn >= 30 && fbr >= 4.8, weight: 20, points: fbp },
      { label: 'Hotspot %', value: hot.toFixed(2) + '%', target: '≥ 85%', ok: hot >= 85, weight: 15, points: pts(hot, 15) }];
    const score = r2(rank.reduce((x, y) => x + y.points, 0)), ntc = chance(0.15) ? 1 : 0;
    return { employee_id: rd.employee_id, profile_id: rd.id, rider_name: rd.full_name, region_id: rd._region.id, perf_month: ym(b) + '-01', score, source: 'excel', created_at: ts(b * 30 - 5), updated_at: ts(b * 30 - 5),
      kpis: { score, note: null, source: 'excel', elig: [{ label: 'Minimum orders', value: ord + ' orders', target: '≥ 200', ok: ord >= 200 }, { label: 'HS Rider', value: 'HS rider', target: 'not tagged Non-HS', ok: true },
        { label: 'Non-Tech Complaints', value: String(ntc), target: '0', ok: !ntc }, { label: 'Pre-Analytical Errors', value: '0', target: '0', ok: true }], rank } }; };
  [...new Set(riders.slice(0, 40).concat([me]))].forEach((rd) => { if (!rd || !rd.employee_id || !rd._region) return; [1, 2, 3].forEach((b) => add('kpi_scores', Object.assign({ id: uid() }, kpiCard(rd, b)))); });

  // clean helper fields
  T.profiles.forEach((p) => { delete p._region; delete p._sub; });
  regions.forEach((r) => delete r._subs);
  // v254: device lock (switched off in the demo until someone is chosen)
  add('fh_dev_settings', { id: 1, lock_all: false, lock_roles: [], lock_designations: [], lock_regions: [], lock_subregions: [], lock_users: [], max_phones: 1, max_computers: 1 });
  [['fv_visits', 'Add / edit Field Visits', true], ['fv_issues', 'Resolve / update Field Visit issues', true], ['requests', 'Create / change requests', true], ['request_updates', 'Request updates (receive, confirm, comment)', true],
   ['tool_issuance_acks', 'Tool receipt (confirm tools received)', true], ['circular_acks', 'Acknowledge circulars', true], ['fr_readings', 'Fuel readings (Opening / Closing)', true], ['fr_corrections', 'Fuel correction requests', false],
   ['roster_change_requests', 'Roster change requests', false], ['tasks', 'Create / edit tasks', false], ['task_updates', 'Task updates', false], ['expiry_items', 'Expiry Tracker entries', false], ['disciplinary_actions', 'Warnings', false],
   ['ebike_issues', 'E-Bike issue / return', false], ['ebike_faults', 'E-Bike repairs', false], ['pos_machines', 'POS machines', false], ['hq_messages', 'Ask HQ messages', false]].forEach(([key, label, enabled], i) => add('fh_dev_actions', { id: key, key, label, enabled, sort: i * 10 }));
  return T;
};
