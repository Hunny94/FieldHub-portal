/* =====================================================================
   FieldHub DEMO: the server functions (demo/demo-rpc.js)
   Each live database function (RPC) the portal calls is answered here
   with the same shape of result, working on the demo's sample data.
   ===================================================================== */
(function () {
  'use strict';
  const D = window.FHDEMO;
  const T = (n) => D.tbl(n);
  const now = () => D.nowIso();
  const mLab = (m) => { const d = new Date(String(m).slice(0, 10) + 'T00:00:00'); return isNaN(d) ? String(m) : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }); };
  const ftLog = (c, action, rows, label, field) => {   // v217: one activity-log line per Fuel Trends upload / delete / edit
    try {
      if (!label) { if (!rows || !rows.length) return; label = rows.length + ' rows · ' + [...new Set(rows.map((r) => mLab(r.month)))].join(', ') + (field ? ' · ' + field : ''); }
      D.ins('activity_log', { actor_id: c && c.uid, action, entity_type: 'fuel trends', entity_label: label.slice(0, 400), created_at: now() });
    } catch (e) {}
  };
  const today = () => new Date().toISOString().slice(0, 10);
  const err = (msg, code) => D.pgErr(400, code || 'P0001', msg);
  const ok = (data) => D.J(200, data === undefined ? null : data);
  const prof = (id) => D.find('profiles', id);
  const isSuper = (c) => c.me && c.me.role === 'super_admin';
  // v241 (migration_121): reading rules for corrections and the next saved day
  const frIsMtr = (pid, day) => T('fr_readings').some((r) => r.person_id === pid && r.day === day && r.meter_change) || T('fr_corrections').some((q) => q.person_id === pid && q.day === day && q.kind === 'meter' && q.status === 'pending');
  const frNext = (pid, day) => { const n = T('fr_readings').filter((r) => r.person_id === pid && r.day > day && (r.opening != null || r.closing != null)).sort((x, y) => x.day < y.day ? -1 : 1)[0]; if (!n || frIsMtr(pid, n.day)) return null; return { day: n.day, v: +(n.opening != null ? n.opening : n.closing) }; };
  const frEff = (pid, day, kind, batch) => { const q = T('fr_corrections').filter((x) => x.person_id === pid && x.day === day && x.kind === kind && x.status === 'pending' && (!batch || batch.includes(String(x.id)))).pop(); if (q) return +q.new_value; const r = T('fr_readings').find((x) => x.person_id === pid && x.day === day); const v = r ? (kind === 'open' ? r.opening : r.closing) : null; return v == null ? null : +v; };
  function frRuleIssue(pid, day, kind, v, batch, rider, old) {
    const out = []; const o = kind === 'open' ? v : frEff(pid, day, 'open', batch), cl = kind === 'close' ? v : frEff(pid, day, 'close', batch);
    const hint = (d) => rider ? ' If the reading of ' + d + ' is wrong, send a correction for ' + d + ' first, then this one.' : '';
    if (o != null && cl != null && cl <= o && (old == null || (kind === 'open' && old < cl) || (kind === 'close' && old > o))) out.push('the Closing ' + cl + ' would not be more than the Opening ' + o + ' of the same day (' + day + ').' + (rider ? ' If the ' + (kind === 'open' ? 'Closing' : 'Opening') + ' of ' + day + ' is wrong, send a correction for it first, then this one.' : ''));
    const rows = T('fr_readings').filter((r) => r.person_id === pid && (r.opening != null || r.closing != null)).sort((x, y) => x.day < y.day ? -1 : 1);
    if (kind === 'open' && !frIsMtr(pid, day)) { const p = rows.filter((r) => r.day < day).pop(); if (p) { const po = frEff(pid, p.day, 'open', batch), pc = frEff(pid, p.day, 'close', batch), pv = pc != null ? pc : po;
      if (pc != null && v === pc) out.push('Opening ' + v + ' is the same as the Closing of ' + p.day + ' (' + pc + ') — home-to-duty distance must not be added, official mileage only.');
      else if (pv != null && v <= pv && (old == null || old > pv)) out.push('Opening ' + v + ' is ' + (v === pv ? 'the same as' : 'lower than') + ' the ' + (pc != null ? 'Closing' : 'Opening') + ' of ' + p.day + ' (' + pv + ') — a meter cannot go back.' + hint(p.day)); } }
    if (kind === 'close' || cl == null) { const n = rows.find((r) => r.day > day); if (n && !frIsMtr(pid, n.day)) { const no = frEff(pid, n.day, 'open', batch), nc = frEff(pid, n.day, 'close', batch), nv = no != null ? no : nc;
      if (kind === 'close' && no != null && v === no) out.push('Closing ' + v + ' is the same as the Opening of ' + n.day + ' (' + no + ') — home-to-duty distance must not be added, official mileage only.');
      else if (nv != null && v >= nv && (old == null || old < nv)) out.push((kind === 'open' ? 'Opening ' : 'Closing ') + v + ' is ' + (v === nv ? 'the same as' : 'more than') + ' the ' + (no != null ? 'Opening' : 'Closing') + ' of ' + n.day + ' (' + nv + ') — a meter cannot go back.' + hint(n.day)); } }
    return out.length ? out.join(' · ') : null;
  }
  const isAdm = (c) => c.me && (c.me.role === 'super_admin' || c.me.role === 'admin');
  const notice = (userId, kind, title, body) => D.ins('expiry_notices', { user_id: userId, kind, title, body, read_at: null });
  const toolName = (it) => { const t = D.find('tool_types', it.tool_type_id); return t ? t.name : 'Tool'; };
  const hoursSince = (iso) => iso ? (Date.now() - new Date(iso).getTime()) / 36e5 : 0;
  const ackSettings = () => T('fh_ack_settings')[0] || { force_enabled: true, min_hours: 48, auto_enabled: false, auto_hours: 72, remind_enabled: true, remind_hours: 6, rider_prompt: true };
  const issAcked = (id) => T('tool_issuance_acks').some((a) => a.tool_issuance_id === id);

  // items waiting for a rider's acknowledgement (resolved requests + unacknowledged tools)
  function pendingAcks(riderFilter) {
    const items = [];
    T('requests').filter((r) => r.status === 'resolved' && !r.deleted_at && (!riderFilter || r.rider_id === riderFilter)).forEach((r) => {
      const p = prof(r.rider_id); if (!p || p.status !== 'active') return;
      const h = prof(r.assigned_poc_id);
      items.push({ kind: 'req', id: r.id, name: p.full_name, emp: p.employee_id, rider_id: p.id, what: r.category + ' request', handler: h ? h.full_name : null, since: r.resolved_at || r.updated_at || r.created_at });
    });
    const openReq = new Set(T('requests').filter((r) => ['open', 'in_progress', 'resolved'].includes(r.status) && !r.deleted_at).map((r) => r.id));
    const disputed = new Set(T('fh_ack_disputes').filter((d) => !d.closed_at).map((d) => d.issuance_id));
    T('tool_issuances').filter((it) => !issAcked(it.id) && !it.recovered_on && (!riderFilter || it.rider_id === riderFilter) && !(it.request_id && openReq.has(it.request_id)) && !disputed.has(it.id)).forEach((it) => {
      const p = prof(it.rider_id); if (!p || p.status !== 'active') return;
      const h = prof(it.recorded_by);
      items.push({ kind: 'iss', id: it.id, name: p.full_name, emp: p.employee_id, rider_id: p.id, what: toolName(it), handler: h ? h.full_name : null, since: it.created_at || it.issued_date });
    });
    const S = ackSettings();
    items.forEach((x) => { x.hours = Math.floor(hoursSince(x.since)); x.wait = Math.max(0, Math.ceil(S.min_hours - x.hours)); });
    return items.sort((a, b) => b.hours - a.hours);
  }
  function closeRequest(r, actor, note) {
    D.upd('requests', [r], { status: 'closed', closed_at: now(), updated_at: now() });
    D.ins('request_updates', { request_id: r.id, message: note, created_by: actor, new_status: 'closed' });
    T('tool_issuances').filter((it) => it.request_id === r.id && !issAcked(it.id)).forEach((it) => D.ins('tool_issuance_acks', { tool_issuance_id: it.id, user_id: r.rider_id, acknowledged_at: now() }));
  }
  function forceAck(c, reqIds, issIds, check) {
    const S = ackSettings(); const out = { requests_closed: 0, notified: 0, refused: [], items: [] };
    const list = pendingAcks();
    (reqIds || []).concat(issIds || []).forEach((id) => {
      const x = list.find((i) => i.id === id); if (!x) return;
      if (check && x.hours < S.min_hours) { out.refused.push({ what: x.what, name: x.name, msg: 'wait ' + (S.min_hours - x.hours) + ' more hours' }); return; }
      if (x.kind === 'req') { closeRequest(D.find('requests', id), c.uid, 'Acknowledged by the Super Admin on behalf of the rider.'); out.requests_closed++; }
      else D.ins('tool_issuance_acks', { tool_issuance_id: id, user_id: x.rider_id, acknowledged_at: now() });
      notice(x.rider_id, 'force_ack', 'Marked as received', x.what + ' was marked as received on your behalf.'); out.notified++;
      out.items.push({ rider_id: x.rider_id, name: x.name, what: x.what });
    });
    return out;
  }
  function fvBuild(rider, date, type, payload, c, centerId, lat, lng) {
    const cps = T('fv_checkpoints');
    const answers = (payload || []).map((a) => { const cp = cps.find((x) => x.id === a.checkpoint_id) || {}; return { cp: a.checkpoint_id, text: cp.name || '', weight: Number(cp.weight) || 0, status: a.status, obs: a.observation || '' }; });
    const score = Math.round(answers.reduce((s, a) => s + (a.status === 'OK' ? a.weight : 0), 0) * 10) / 10;
    const rp = prof(rider) || {}; const rid = D.riderRegion(rider); const reg = D.find('regions', rid) || {};
    const ros = T('roster_entries').find((e) => e.rider_id === rider && e.status !== 'removed'); const sr = ros ? D.find('sub_regions', ros.sub_region_id) : null;
    return { rider_id: rider, rider_name: rp.full_name, rider_employee_id: rp.employee_id, region_id: rid, region_name: reg.name || null, sub_region_name: sr ? sr.name : null, submitted_by: c.uid, submitted_by_name: c.me && c.me.full_name,
      visit_date: date, visit_type: type, score, ok_count: answers.filter((a) => a.status === 'OK').length, issue_count: answers.filter((a) => a.status !== 'OK').length, edit_count: 0, answers, center_id: centerId || null, lat: lat || null, lng: lng || null };
  }
  function fvIssues(v) {
    v.answers.filter((a) => a.status !== 'OK').forEach((a) => D.ins('fv_issues', { visit_id: v.id, rider_id: v.rider_id, rider_name: v.rider_name, region_id: v.region_id, visit_date: v.visit_date, cp_key: a.cp, cp_text: a.text, observation: a.obs, status: 'open', resolved_at: null }));
  }
  const frLog = (c, entity, action, nv, reason) => D.ins('fr_log', { at: now(), actor: c.uid, entity, entity_id: null, action, old_val: null, new_val: nv || null, reason: reason || null });
  const frPerson = (id) => D.find('fr_people', id);

  // v185: write an approved roster change request into the roster (demo copy of fh_rc_apply_one)
  const rcApply = (q) => {
    const e = D.find('roster_entries', q.entry_id);
    if (!e || e.status === 'removed') { D.upd('roster_change_requests', [q], { status: 'failed', apply_note: 'The rider is no longer on the roster.', applied_at: now() }); return 'failed'; }
    const patch = {}; Object.keys(q.changes || {}).forEach((k) => { patch[k] = q.changes[k].new == null || q.changes[k].new === '' ? null : q.changes[k].new; });
    D.upd('roster_entries', [e], patch);
    D.ins('roster_change_log', { id: T('roster_change_log').length + 1, entry_id: e.id, rider_id: e.rider_id, rider_name: q.rider_name, employee_id: q.employee_id, action: 'changed', changes: q.changes, changed_by: q.decided_by, changed_by_name: (q.decided_by_name || 'Super Admin') + ' — approved request by ' + (q.requested_by_name || 'Area Incharge'), changed_at: now() });
    D.upd('roster_change_requests', [q], { status: 'applied', applied_at: now() });
    return 'applied';
  };
  const R = {
    // ---------------- general
    fh_touch_activity: (a, c) => { const u = T('user_activity').find((x) => x.user_id === c.uid); if (u) D.upd('user_activity', [u], { last_active_at: now() }); return null; },
    fh_track: () => null,
    // ---------------- v185: roster change requests + e-bike fuel rate
    fh_roster_req_decide: (a, c) => {
      const q = D.find('roster_change_requests', a.p_id); if (!q) throw new Error('Request not found.');
      if (!c.me || c.me.role !== 'super_admin') throw new Error('Only the Super Admin can approve roster changes.');
      if (q.status !== 'pending') throw new Error('This request was already ' + q.status + '.');
      const base = { decided_by: c.uid, decided_by_name: c.me.full_name, decided_at: now(), decision_note: a.p_note || null };
      if (!a.p_approve) { if (!a.p_note) throw new Error('Please write why it is rejected.'); D.upd('roster_change_requests', [q], Object.assign(base, { status: 'rejected' })); return 'rejected'; }
      if ((q.kind || 'change') === 'ojt_add') {
        const pr = q.person || {}; const mob = (x) => String(x || '').replace(/\D/g, '').slice(-10);
        if (T('roster_ojt').some((t) => t.status === 'in_training' && mob(t.mobile) === mob(pr.mobile))) throw new Error('This mobile number is already on On Job Training.');
        // v193 (migration_89): the same Employee ID already on On Job Training
        const emp = String(pr.employee_id || '').trim().toLowerCase();
        const same = emp ? T('roster_ojt').filter((t) => String(t.employee_id || '').trim().toLowerCase() === emp) : [];
        const busy = same.find((t) => t.status === 'in_training'), gone = same.find((t) => t.status === 'moved');
        if (busy) throw new Error(`Employee ID ${pr.employee_id} is already on On Job Training (${busy.full_name}).`);
        if (gone) throw new Error(`Employee ID ${pr.employee_id} (${gone.full_name}) was already moved from On Job Training to the roster.`);
        if (same.length) {
          D.upd('roster_ojt', [same[0]], { full_name: pr.full_name, mobile: pr.mobile, region_id: q.region_id, sub_region_id: pr.sub_region_id || null, designation_id: pr.designation_id || null, joining_date: pr.joining_date || now().slice(0, 10), expected_end: pr.expected_end || null, trainer_name: pr.trainer_name || null, notes: 'Re-joined · asked by ' + (q.requested_by_name || 'Area Incharge'), status: 'in_training', moved_rider_id: null, moved_at: null, updated_at: now() });
          D.upd('roster_change_requests', [q], Object.assign(base, { status: 'applied', applied_at: now(), ojt_id: same[0].id }));
          return 'applied';
        }
        const t = D.ins('roster_ojt', { full_name: pr.full_name, mobile: pr.mobile, employee_id: pr.employee_id || null, region_id: q.region_id, sub_region_id: pr.sub_region_id || null, designation_id: pr.designation_id || null, joining_date: pr.joining_date || now().slice(0, 10), expected_end: pr.expected_end || null, trainer_name: pr.trainer_name || null, notes: [pr.notes, 'Asked by ' + (q.requested_by_name || 'Area Incharge')].filter(Boolean).join(' · '), status: 'in_training', moved_rider_id: null, moved_at: null, created_by: q.requested_by, created_at: now(), updated_at: now() })[0];
        D.upd('roster_change_requests', [q], Object.assign(base, { status: 'applied', applied_at: now(), ojt_id: t && t.id }));
        return 'applied';
      }
      if (q.kind === 'ojt_move') {
        const t = D.find('roster_ojt', q.ojt_id);
        if (!t || t.status !== 'moved') throw new Error('Move the trainee to the roster first (On Job Training → Move to Roster), then approve.');
        D.upd('roster_change_requests', [q], Object.assign(base, { status: 'applied', applied_at: now() }));
        return 'applied';
      }
      const dt = (a.p_mode || q.when_mode) === 'date' ? (a.p_date || q.effective_date) : null;
      const today = now().slice(0, 10);
      D.upd('roster_change_requests', [q], Object.assign(base, { when_mode: dt ? 'date' : 'now', effective_date: dt }));
      if (dt && dt > today) { D.upd('roster_change_requests', [q], { status: 'scheduled' }); return 'scheduled'; }
      return rcApply(q);
    },
    // v194 (migration_90): may this rider add this request? / withdraw
    fh_req_block: (a) => {
      const cat = D.find('categories', a.p_category) || {}; const dd = (x) => new Date(x).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      const busy = T('requests').filter((r) => r.rider_id === a.p_rider && r.category_id === a.p_category && !r.deleted_at && ['open', 'in_progress', 'resolved'].includes(r.status)).sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))[0];
      if (busy) return { kind: 'busy', request_id: busy.id, status: busy.status, message: `Your "${cat.name || 'same'}" request added on ${dd(busy.created_at)} is already in progress (${busy.store_pending ? 'pending from store' : busy.status === 'open' ? 'open' : busy.status === 'in_progress' ? 'in progress' : 'resolved — waiting for you to accept'}). Please wait for it, or open it from the list to add a comment.` };
      const today = now().slice(0, 10); let best = null;
      T('request_category_tools').filter((l) => l.category_id === a.p_category).forEach((l) => {
        const t = D.find('tool_types', l.tool_type_id); if (!t || !['months', 'years'].includes(t.reissue_basis) || !(t.interval_months > 0)) return;
        const plus = (d) => { const x = new Date(String(d).slice(0, 10) + 'T00:00:00Z'); if (t.reissue_basis === 'years') x.setUTCFullYear(x.getUTCFullYear() + t.interval_months); else x.setUTCMonth(x.getUTCMonth() + t.interval_months); return x.toISOString().slice(0, 10); };
        const i = T('tool_issuances').filter((x) => x.rider_id === a.p_rider && x.tool_type_id === t.id).sort((x, y) => String(y.issued_date).localeCompare(String(x.issued_date)))[0];
        if (i) { const n = i.next_due_date || plus(i.issued_date); if (!best || n > best.next) best = { tool: t.name, last: i.issued_date, next: n }; }
        const r = T('requests').filter((x) => x.rider_id === a.p_rider && x.category_id === a.p_category && !x.deleted_at && ['resolved', 'closed'].includes(x.status)).sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))[0];
        if (r) { const d = String(r.resolved_at || r.closed_at || r.created_at).slice(0, 10), n = plus(d); if (!best || n > best.next) best = { tool: t.name, last: d, next: n }; }
      });
      if (best && best.next > today) return { kind: 'early', tool: best.tool, last: best.last, next_due: best.next, message: `You received ${best.tool} on ${dd(best.last)}. The next issue is due on ${dd(best.next)}, so a new "${cat.name || best.tool}" request cannot be added yet. If it was lost or damaged (for example in an accident), please contact your supervisor.` };
      return null;
    },
    fh_req_withdraw: (a, c) => {
      const r = D.find('requests', a.p_id); if (!r || r.deleted_at) throw new Error('Request not found.');
      if (r.rider_id !== c.uid) throw new Error('Only the person who added the request can withdraw it.');
      if (r.status !== 'open') throw new Error('It is already being handled, so it cannot be withdrawn. Ask the handler to cancel it.');
      D.upd('requests', [r], { status: 'cancelled', store_pending: false, withdrawn_at: now(), withdrawn_by: c.uid });
      D.ins('request_updates', { request_id: r.id, message: '↩ Withdrawn by ' + ((c.me && c.me.full_name) || 'the rider') + ' (added by mistake)', created_by: c.uid, new_status: 'cancelled', created_at: now() });
      return 'withdrawn';
    },
    fh_roster_req_cancel: (a, c) => { const q = D.find('roster_change_requests', a.p_id); if (!q || q.status !== 'pending') throw new Error('Only your own pending request can be withdrawn.'); D.upd('roster_change_requests', [q], { status: 'cancelled', decided_by: c.uid, decided_by_name: c.me && c.me.full_name, decided_at: now(), decision_note: 'Withdrawn by the requester' }); return 'cancelled'; },
    fh_roster_req_apply_due: () => { const today = now().slice(0, 10); let n = 0; T('roster_change_requests').filter((q) => q.status === 'scheduled' && q.effective_date <= today).forEach((q) => { if (rcApply(q) === 'applied') n++; }); return n; },
    fh_eb_fuel_rate: () => {
      const m = new Map();
      T('fuel_records').forEach((r) => { const k = String(r.month).slice(0, 7) + '|' + (r.category || 'Uncategorised'); const x = m.get(k) || { month: String(r.month).slice(0, 7), category: r.category || 'Uncategorised', amount: 0, km: 0 }; x.amount += +r.amount || 0; x.km += +r.km || 0; m.set(k, x); });
      return [...m.values()].sort((a, b) => (a.month + a.category).localeCompare(b.month + b.category));
    },
    fh_register_push_token: () => null,
    fh_unregister_push_token: () => null,
    fh_purge_expired_perms: () => 0,
    check_employee_id: (a) => T('profiles').filter((p) => String(p.employee_id || '').toLowerCase() === String(a.p_employee_id || '').trim().toLowerCase()).map((p) => ({ full_name: p.full_name, phone: p.phone })),
    fh_phone_exists: (a) => T('profiles').some((p) => p.phone === a.p_phone),
    fh_set_recovery_email: (a, c) => { D.upd('profiles', [c.me], { recovery_email: a.p_email, email: a.p_email }); return a.p_email; },
    get_storage_usage: () => {
      const rows = Object.keys(D.db.t).map((n) => { const k = T(n).length; return { table_name: n, row_count: k, size_bytes: 16384 + JSON.stringify(T(n)).length * 2 }; });
      return rows.sort((a, b) => b.size_bytes - a.size_bytes);
    },
    fh_team_directory: (a, c) => T('profiles').filter((p) => p.status === 'active').map((p) => { const e = T('roster_entries').find((x) => x.rider_id === p.id && x.status !== 'removed'); return Object.assign({}, p, { region_ids: D.regionsOf(p), hotspot: e ? e.hotspot : null, official_mobile: e ? e.official_mobile : null }); }),
    fh_hotspot_mates: (a, c) => {
      const mine = T('roster_entries').find((e) => e.rider_id === c.uid && e.status !== 'removed'); if (!mine) return [];
      return T('roster_entries').filter((e) => e.hotspot === mine.hotspot && e.rider_id !== c.uid && e.status !== 'removed').map((e) => { const p = prof(e.rider_id) || {}; return { full_name: p.full_name, employee_id: p.employee_id, phone: p.phone, role: p.role, official_mobile: e.official_mobile, hotspot: e.hotspot }; });
    },
    fh_rider_hotspot: (a) => {
      const p = T('profiles').find((x) => String(x.employee_id).toLowerCase() === String(a.p_emp).toLowerCase()); if (!p) return [];
      const e = T('roster_entries').find((x) => x.rider_id === p.id && x.status !== 'removed'); const r = e ? D.find('regions', e.region_id) : null;
      return e ? [{ full_name: p.full_name, employee_id: p.employee_id, hotspot: e.hotspot, region: r && r.name, region_name: r && r.name, day_off: e.day_off }] : [];
    },
    fh_circular_remind: (a) => { const ack = new Set(T('circular_acks').filter((x) => x.circular_id === a.p_circular).map((x) => x.user_id)); const ppl = T('profiles').filter((p) => p.status === 'active' && !ack.has(p.id) && p.role !== 'super_admin'); ppl.forEach((p) => notice(p.id, 'circ_remind', 'Please acknowledge a circular', 'A circular is waiting for your acknowledgement.')); return ppl.length; },
    fh_expiry_notify: (a, c) => {
      const items = T('expiry_items').filter((i) => String(i.group_id || i.id) === String(a.p_group));
      let n = 0; items.forEach((i) => { if (i.rider_id) { notice(i.rider_id, a.p_kind === 'closed' ? 'expiry_closed' : 'expiry', a.p_kind === 'closed' ? 'Expiry item closed' : 'Expiry reminder', a.p_message || (i.item_label + ' expires on ' + i.expiry_date)); n++; } });
      if (a.p_kind === 'closed') D.upd('expiry_items', items, { status: 'closed', closed_note: a.p_note || null, closed_at: now(), closed_by: c.uid });
      return n || 1;
    },
    // ---------------- requests & tools
    fh_force_acknowledge: (a, c) => forceAck(c, a.p_request_ids, a.p_issuance_ids, false),
    fh_force_ack_v2: (a, c) => forceAck(c, a.p_request_ids, a.p_issuance_ids, true),
    fh_revert_request: (a, c) => {
      const r = D.find('requests', a.p_request_id); if (!r) return err('Request not found');
      const patch = { status: a.p_status, updated_at: now() }; if (a.p_status !== 'closed') patch.closed_at = null; if (a.p_status === 'open' || a.p_status === 'in_progress') patch.resolved_at = null;
      D.upd('requests', [r], patch);
      D.ins('request_updates', { request_id: r.id, message: 'Reverted by the Super Admin: ' + (a.p_remark || ''), created_by: c.uid, new_status: a.p_status });
      if (a.p_remove_ack) D.del('tool_issuance_acks', T('tool_issuance_acks').filter((x) => T('tool_issuances').some((it) => it.request_id === r.id && it.id === x.tool_issuance_id)));
      return null;
    },
    fh_request_edit: (a, c) => { const r = D.find('requests', a.p_id); if (!r) return err('Request not found'); const p = Object.assign({}, a.p || {}); if (p.category_id) { const cat = D.find('categories', p.category_id); if (cat) p.category = cat.name; } delete p.reason; D.upd('requests', [r], Object.assign(p, { updated_at: now() })); D.ins('request_updates', { request_id: r.id, message: 'Details edited' + (a.p && a.p.reason ? ': ' + a.p.reason : ''), created_by: c.uid, new_status: null }); return null; },
    fh_issuance_edit: (a) => { const it = D.find('tool_issuances', a.p_id); if (!it) return err('Not found'); const p = Object.assign({}, a.p || {}); delete p.reason; D.upd('tool_issuances', [it], p); return null; },
    fh_tool_mark_recovered: (a) => { const rows = T('tool_issuances').filter((x) => (a.p_ids || []).includes(x.id)); D.upd('tool_issuances', rows, a.p_undo ? { recovered_on: null, recovered_note: null } : { recovered_on: a.p_date || today(), recovered_note: a.p_note || null }); return rows.length; },
    // ---------------- acknowledgements (v102)
    fh_ack_list: () => ({ settings: ackSettings(), items: pendingAcks(), disputes: T('fh_ack_disputes').filter((d) => !d.closed_at).map((d) => { const it = D.find('tool_issuances', d.issuance_id) || {}; const p = prof(d.rider_id) || {}; return { id: d.id, name: p.full_name, emp: p.employee_id, what: toolName(it), remark: d.remark, at: d.created_at }; }) }),
    fh_ack_settings_save: (a) => { const s = T('fh_ack_settings')[0]; if (s) D.upd('fh_ack_settings', [s], a.p || {}); else D.ins('fh_ack_settings', Object.assign({ id: 1 }, a.p || {})); return null; },
    fh_ack_dispute_close: (a) => { const d = D.find('fh_ack_disputes', a.p_id); if (d) D.upd('fh_ack_disputes', [d], { closed_at: now() }); return null; },
    fh_ack_email_take: () => [],
    fh_my_pending_acks: (a, c) => { const S = ackSettings(); if (!c.me || c.me.role !== 'rider') return { prompt: false, items: [] }; return { prompt: !!S.rider_prompt, items: pendingAcks(c.uid) }; },
    fh_rider_ack: (a, c) => {
      if (a.p_kind === 'req') {
        const r = D.find('requests', a.p_id); if (!r) return err('Not found');
        if (a.p_received) closeRequest(r, c.uid, 'Received, thank you.' + (a.p_remark ? ' ' + a.p_remark : ''));
        else { if (!a.p_remark) return err('Please write a short remark'); D.upd('requests', [r], { status: 'in_progress', resolved_at: null, updated_at: now() }); D.ins('request_updates', { request_id: r.id, message: 'Not received: ' + a.p_remark, created_by: c.uid, new_status: 'in_progress' }); }
      } else {
        if (a.p_received) D.ins('tool_issuance_acks', { tool_issuance_id: a.p_id, user_id: c.uid, acknowledged_at: now() });
        else D.ins('fh_ack_disputes', { issuance_id: a.p_id, rider_id: c.uid, remark: a.p_remark, closed_at: null });
      }
      return null;
    },
    // ---------------- field visits
    fv_submit_visit_geo: (a, c) => { const v = D.ins('fv_visits', fvBuild(a.p_rider, a.p_date, a.p_type, a.p_answers, c, a.p_center, a.p_lat, a.p_lng))[0]; fvIssues(v); return v.id; },
    fv_submit_visit: (a, c) => { const v = D.ins('fv_visits', fvBuild(a.p_rider, a.p_date, a.p_type, a.p_answers, c))[0]; fvIssues(v); return v.id; },
    fv_update_visit: (a, c) => {
      const v = D.find('fv_visits', a.p_visit); if (!v) return err('Visit not found');
      const nb = fvBuild(v.rider_id, a.p_date, a.p_type, a.p_answers, c); delete nb.submitted_by; delete nb.submitted_by_name;
      D.upd('fv_visits', [v], Object.assign(nb, { edit_count: (v.edit_count || 0) + 1 }));
      D.del('fv_issues', T('fv_issues').filter((i) => i.visit_id === v.id && i.status === 'open')); fvIssues(v); return null;
    },
    fv_delete_visits: (a) => { const rows = T('fv_visits').filter((v) => (a.p_ids || []).includes(v.id)); D.del('fv_issues', T('fv_issues').filter((i) => (a.p_ids || []).includes(i.visit_id))); D.del('fv_visits', rows); return rows.length; },
    fv_set_issue_status: (a, c) => { const i = D.find('fv_issues', a.p_issue); if (i) D.upd('fv_issues', [i], a.p_resolved ? { status: 'resolved', resolved_at: now(), resolved_note: a.p_note || null, resolved_by: c.uid } : { status: 'open', resolved_at: null, resolved_note: null }); return null; },
    fv_set_scope: (a) => {
      const tb = a.p_kind === 'region' ? 'fv_region_settings' : 'fv_rider_settings', col = a.p_kind === 'region' ? 'region_id' : 'rider_id';
      const ex = T(tb).find((x) => x[col] === a.p_id); if (ex) D.upd(tb, [ex], { enabled: !!a.p_enabled }); else D.ins(tb, { [col]: a.p_id, enabled: !!a.p_enabled }); return null;
    },
    fv_set_targets: (a) => { D.ins('fv_targets', { profile_id: a.p_profile || null, onsite_kpi: a.p_onsite, online_target: a.p_online, effective_from: a.p_from, note: a.p_note }); return null; },
    fv_publish_checklist: (a, c) => {
      const keep = new Set((a.p_items || []).filter((i) => i.id).map((i) => i.id));
      D.del('fv_checkpoints', T('fv_checkpoints').filter((x) => !keep.has(x.id)));
      (a.p_items || []).forEach((it, i) => { if (it.id) { const x = D.find('fv_checkpoints', it.id); if (x) D.upd('fv_checkpoints', [x], { name: it.name, weight: it.weight, active: it.active, sort_order: (i + 1) * 10 }); } else D.ins('fv_checkpoints', { name: it.name, weight: it.weight, active: it.active !== false, sort_order: (i + 1) * 10 }); });
      D.ins('fv_checkpoint_log', { action: 'published', detail: (a.p_items || []).length + ' checkpoints', changed_by: c.uid, changed_by_name: c.me && c.me.full_name, changed_at: now() });
      return null;
    },
    // ---------------- POS
    fh_pos_take_back_v2: (a, c) => {
      const m = D.find('pos_machines', a.p_machine); if (!m) return err('Machine not found');
      const to = /repair|fault/i.test(a.p_reason || '') ? 'in_repair' : 'in_stock';
      D.upd('pos_machines', [m], { status: to, rider_id: to === 'in_stock' ? null : m.rider_id, charger_in_stock: !!a.p_charger, updated_at: now() });
      D.ins('pos_events', { machine_id: m.id, action: 'taken_back', detail: (a.p_reason || '') + (a.p_remark ? ' — ' + a.p_remark : ''), actor: c.uid });
      if (to === 'in_repair') D.ins('pos_repairs', { machine_id: m.id, rider_id: m.rider_id, rider_name: m.rider_name, rider_employee_id: m.employee_id, fault_type_id: a.p_fault || null, fault_name: (D.find('pos_fault_types', a.p_fault) || {}).name || a.p_reason, remark: a.p_remark, reported_by_rider: false, status: 'with_accounts' });
      return null;
    },
    fh_pos_delete: (a, c) => {   // v226: like migration_109 — the history stays and a "deleted" line is added
      const ids = new Set(a.p_ids || []), rows = T('pos_machines').filter((m) => ids.has(m.id));
      rows.forEach((m) => D.ins('pos_events', { machine_id: m.id, action: 'deleted', detail: 'S/N ' + (m.sn || '—') + (m.rider_name ? ' (was with ' + m.rider_name + (m.employee_id ? ' ' + m.employee_id : '') + ')' : ''), by_user: c && c.uid, created_at: now() }));
      D.del('pos_repairs', T('pos_repairs').filter((r) => ids.has(r.machine_id))); D.del('pos_machines', rows); return rows.length;
    },
    fh_pos_bulk2: (a) => { let ins = 0, upd = 0; const has = a.p_cols || [];
      (a.p_rows || []).forEach((r) => { const ex = T('pos_machines').find((m) => String(m.sn).toLowerCase() === String(r.sn).toLowerCase());
        const row = {}; [['mid', 'mid'], ['tid', 'tid'], ['bank', 'bank_name'], ['nexus_id', 'nexus_id'], ['model', 'model'], ['employee_id', 'employee_id'], ['rider_name', 'rider_name'], ['issued_date', 'issued_date']].forEach(([k, c]) => { if (has.includes(k) && (ex || r[k])) row[c] = r[k] || null; });
        if (has.includes('charger')) row.charger_given = /^(y|yes|1|true)$/i.test(r.charger || '');
        const e = Object.assign({}, (ex && ex.extra) || {}); has.filter((c) => c.startsWith('x:')).forEach((c) => { const k = c.slice(2), v = (r.extra || {})[k]; if (v) e[k] = v; else delete e[k]; }); row.extra = e;
        if (ex) { if (!r.employee_id) delete row.employee_id; if (!r.rider_name) delete row.rider_name; D.upd('pos_machines', [ex], row); upd++; }
        else { D.ins('pos_machines', Object.assign({ sn: r.sn, status: r.employee_id || r.rider_name ? 'issued' : 'in_stock', charger_given: false }, row)); ins++; } });
      return { inserted: ins, updated: upd, skipped: 0, warnings: [] }; },
    fh_pos_bulk: (a) => { let n = 0; (a.p_rows || []).forEach((r) => { const ex = T('pos_machines').find((m) => m.sn === r.sn); if (ex) D.upd('pos_machines', [ex], r); else D.ins('pos_machines', Object.assign({ status: r.rider_id || r.employee_id ? 'issued' : 'in_stock' }, r)); n++; }); return { added: n, updated: 0, done: n }; },
    // ---------------- top performers
    fh_top_cleanup: () => 0,
    // ---------------- Fuel Trends
    fuel_set_limits: (a) => { const ex = T('fuel_limits').find((x) => x.category === a.p_cat); const p = { category: a.p_cat, max_liters: a.p_liters, max_amount: a.p_amount, max_km: a.p_km, max_lpv: a.p_lpv }; if (ex) D.upd('fuel_limits', [ex], p); else D.ins('fuel_limits', p); return null; },
    fuel_set_rate: (a) => { const ex = T('fuel_rates').find((x) => x.month === a.p_month); if (a.p_rate == null) { if (ex) D.del('fuel_rates', [ex]); } else if (ex) D.upd('fuel_rates', [ex], { rs_per_km: a.p_rate }); else D.ins('fuel_rates', { month: a.p_month, rs_per_km: a.p_rate }); return null; },
    fuel_centers_bulk: (a) => { let n = 0; (a.p_rows || []).forEach((r) => { const ex = T('fuel_centers').find((x) => x.month === r.month && x.region_name === r.region_name && x.category === r.category); if (ex) D.upd('fuel_centers', [ex], { centers: r.centers }); else D.ins('fuel_centers', r); n++; }); return n; },
    // v217: like migration_99 + 102 on live — uploads, deletes and edits each write one activity-log line; edits stamp updated_at
    // v226: nationwide riders (like migration_109)
    // v227: correction requests + approved headcount (like migration_110)
    fr_correction_request: (a, c) => {
      const r = T('fr_readings').find((y) => y.person_id === a.p_person && y.day === a.p_day); const old = r ? (a.p_kind === 'open' ? r.opening : r.closing) : null;
      if (old == null) throw new Error('There is no saved reading to correct — just fill it in.');
      if (r.status === 'check' && r.check_kind === a.p_kind) throw new Error('This reading is still waiting for a check — just tap ✎ Change and type the right value.');   // v240
      if (!isSuper(c)) { const bad = frRuleIssue(a.p_person, a.p_day, a.p_kind, +a.p_value, null, true, +old); if (bad) throw new Error('NOT SENT — ' + bad); }   // v241
      if (!String(a.p_reason || '').trim()) throw new Error('Please write why the reading is wrong.');
      if (T('fr_corrections').some((x) => x.person_id === a.p_person && x.day === a.p_day && x.kind === a.p_kind && x.status === 'pending')) throw new Error('A correction for this reading is already waiting for the Super Admin.');
      return D.ins('fr_corrections', { person_id: a.p_person, day: a.p_day, kind: a.p_kind, old_value: old, new_value: +a.p_value, reason: a.p_reason, status: 'pending', requested_by: c.uid, requested_at: now() })[0].id;
    },
    fh_client_seen_set: (a, c) => { const uid = c && c.uid; if (!uid) return null; const x = T('fh_client_seen').find((y) => y.user_id === uid); if (x) D.upd('fh_client_seen', [x], { portal_ver: a.p_portal, app_ver: a.p_app, device: a.p_device, seen_at: now() }); else D.ins('fh_client_seen', { user_id: uid, portal_ver: a.p_portal, app_ver: a.p_app, device: a.p_device, seen_at: now() }); return null; },   // v231
    fr_unsaved_seen: (a, c) => { const ids = (a.p_ids || []).map(String); const rows = T('fr_unsaved').filter((u) => ids.includes(String(u.id)) && !u.seen_at); D.upd('fr_unsaved', rows, { seen_at: now(), seen_by: c && c.uid }); return rows.length; },   // v236
    fr_unsaved_note: (a, c) => { D.ins('fr_unsaved', { person_id: a.p_person, day: a.p_day, kind: a.p_kind, value: a.p_value, problem: a.p_problem, tried_at: now() }); return null; },   // v228
    fr_correction_cancel: (a, c) => { const x = T('fr_corrections').find((y) => String(y.id) === String(a.p_id) && y.status === 'pending'); if (!x) throw new Error('This request cannot be cancelled.'); D.upd('fr_corrections', [x], { status: 'cancelled', decided_at: now() }); return null; },
    // v248 🩺 Data check (demo: a few of the real checks, worked out from the sample data)
    // v254 device lock (demo: every device is the person's own, nothing is blocked)
    fh_device_hello: (a, c) => { const ex = T('fh_devices').find((x) => x.device_id === a.p_device && x.user_id === c.uid); if (ex) D.upd('fh_devices', [ex], { last_seen: now() }); else D.ins('fh_devices', { id: a.p_device + '|' + c.uid, device_id: a.p_device, user_id: c.uid, fp: a.p_fp, label: a.p_label, kind: a.p_kind || 'phone', status: 'approved', note: 'demo', first_seen: now(), last_seen: now() }); return { ok: true, status: 'approved', locked: false, session: true, label: a.p_label }; },
    fh_dev_locked_list: () => [],
    fh_device_decide: (a, c) => { if (!isSuper(c)) throw new Error('Only the Super Admin can do this.'); const d = T('fh_devices').find((x) => x.id === a.p_id); if (!d) throw new Error('Device not found.'); if (a.p_action === 'remove') { D.del('fh_devices', [d]); return 'removed'; } D.upd('fh_devices', [d], { status: a.p_action === 'approve' ? 'approved' : 'blocked' }); return a.p_action; },
    fh_dc_mark: (a, c) => { if (!isSuper(c)) throw new Error('Only the Super Admin can do this.'); const ex = T('fh_dc_ok').filter((x) => x.check_key === a.p_check && x.item_key === a.p_item); if (a.p_ok === false) { D.del('fh_dc_ok', ex); return null; } if (!ex.length) D.ins('fh_dc_ok', { id: a.p_check + '|' + a.p_item, check_key: a.p_check, item_key: a.p_item, note: a.p_note || null, ok_by: c.uid, ok_at: now() }); return null; },
    fh_data_check: (a, c) => {
      if (!isSuper(c)) throw new Error('Only the Super Admin can see the data check.');
      const out = [], td = now().slice(0, 10), P = {}; T('profiles').forEach((p) => { P[p.id] = p; });
      const nm = (id) => { const p = P[id]; return p ? (p.full_name || '?') + (p.employee_id ? ' · ' + p.employee_id : '') : '?'; };
      const add = (area, k, title, fix, item, label, detail, day, pid, target) => out.push({ area, check_key: k, title, fix, item_key: String(item), label, detail, day: day || null, person_id: pid || null, target: target || null });
      // fuel: meter went back / closing above the next opening
      const FP = {}; T('fr_people').forEach((x) => { FP[x.id] = x; });
      const byP = {}; T('fr_readings').filter((r) => r.opening != null || r.closing != null).forEach((r) => { (byP[r.person_id] = byP[r.person_id] || []).push(r); });
      Object.values(byP).forEach((rs) => { rs.sort((x, y) => x.day < y.day ? -1 : 1); rs.forEach((r, i) => { const p = rs[i - 1], n = rs[i + 1], lab = FP[r.person_id] ? FP[r.person_id].full_name + ' · ' + (FP[r.person_id].employee_id || '') : '?';
        if (p && r.opening != null && !r.meter_change) { const pv = p.closing != null ? p.closing : p.opening; if (pv != null && +r.opening < +pv) add('Fuel', 'fuel_meter_back', 'Opening lower than the reading before (meter went back)', 'Open the rider\'s month. Usually one of the two days was typed wrong: correct it (✎) or clear it so the rider types it again.', r.person_id + '|' + r.day, lab, r.day + ': Opening ' + r.opening + ' is lower than ' + pv + ' (' + p.day + ').', r.day, r.person_id, 'mon:' + r.person_id + '|' + r.day);
          if (p.closing != null && +r.opening === +p.closing) add('Fuel', 'fuel_home_km', 'Opening the same as the Closing before (home distance added)', 'Official mileage only: the Opening should be the meter when duty STARTS. Ask the rider, then correct the reading (✎) or clear it.', r.person_id + '|' + r.day, lab, r.day + ': Opening ' + r.opening + ' = Closing of ' + p.day + '.', r.day, r.person_id, 'mon:' + r.person_id + '|' + r.day); }
        if (n && r.closing != null && !n.meter_change) { const nv = n.opening != null ? n.opening : n.closing; if (nv != null && +r.closing >= +nv) add('Fuel', 'fuel_close_next', 'Closing higher than the next day\'s Opening', 'A meter cannot go back. Open the month: either this Closing or the next Opening is wrong — correct (✎) or clear it.', r.person_id + '|' + r.day, lab, r.day + ': Closing ' + r.closing + ' vs next reading ' + nv + ' (' + n.day + ').', r.day, r.person_id, 'mon:' + r.person_id + '|' + r.day); }
      }); });
      // people / roster
      T('profiles').filter((p) => p.status === 'active' && p.role === 'rider' && !T('roster_entries').some((e) => e.rider_id === p.id && e.status === 'active')).forEach((p) => add('Roster', 'rider_no_roster', 'Active riders who are not on the roster', 'Add them to the Roster, or disable the login if they have left.', p.id, nm(p.id), 'Active rider login, no active roster entry.', null, null, 'nav:roster'));
      T('roster_entries').filter((e) => e.status === 'active' && P[e.rider_id] && P[e.rider_id].status === 'disabled').forEach((e) => add('Roster', 'roster_disabled', 'On the roster but login disabled', 'Remove them from the Roster (with a reason) or enable the login again.', e.id, nm(e.rider_id), 'Roster entry is active.', null, null, 'nav:roster'));
      T('profiles').filter((p) => p.status === 'active' && ['team_lead', 'regional_poc', 'coordinator'].includes(p.role) && !p.region_id && !T('profile_regions').some((x) => x.profile_id === p.id)).forEach((p) => add('People', 'staff_no_region', 'Staff without a region', 'Open Profiles and give them their region(s) — without one they see nothing of their area.', p.id, nm(p.id), p.role === 'team_lead' ? 'Area Incharge' : p.role, null, null, 'nav:team'));
      // requests / tasks / inventory / e-bike
      T('requests').filter((q) => !q.deleted_at && ['open', 'in_progress'].includes(q.status) && !q.assigned_poc_id && q.created_at < new Date(Date.now() - 864e5).toISOString()).forEach((q) => add('Requests', 'req_unassigned', 'Open requests nobody is assigned to (older than a day)', 'Open Requests and assign them, or check the routing in Settings → Categories.', q.id, nm(q.rider_id), (q.category || '?') + ' — since ' + String(q.created_at).slice(0, 10) + '.', String(q.created_at).slice(0, 10), null, 'nav:requests'));
      T('tasks').filter((t) => !t.deleted_at && t.due_date && t.due_date < td && !['completed', 'done', 'cancelled'].includes(t.status)).forEach((t) => add('Tasks', 'task_overdue', 'Tasks past their due date', 'Open Tasks: finish them, change the due date or remove them.', t.id, t.title || '?', 'Due ' + t.due_date + ' — ' + t.status + ', assigned to ' + nm(t.assigned_to) + '.', t.due_date, null, 'nav:tasks'));
      T('expiry_items').filter((e) => !e.deleted_at && e.status === 'active' && e.expiry_date && e.expiry_date < td).forEach((e) => add('Inventory', 'expiry_passed', 'Expiry items already expired and still open', 'Open Expiry Tracker: renew the item (new date) or close it.', e.id, e.rider_id ? nm(e.rider_id) : (e.item_label || '?'), (e.item_type || 'Item') + ' — expired ' + e.expiry_date + '.', e.expiry_date, null, 'nav:expiries'));
      T('ebikes').filter((b) => b.status === 'issued' && !T('ebike_issues').some((i) => i.bike_id === b.id && !i.returned_date)).forEach((b) => add('E-Bike', 'eb_issued_no_holder', 'Bikes marked "issued" with nobody holding them', 'Open E-Bikes & Issuance: issue the bike to its holder or mark it in stock.', b.id, b.reg_no || b.engine_no || 'Bike', 'Status issued, no open issue.', null, null, 'nav:eb_bikes'));
      const ok = new Set(T('fh_dc_ok').map((x) => x.check_key + '|' + x.item_key));
      return out.filter((r) => !ok.has(r.check_key + '|' + r.item_key));
    },
    fr_correction_issues: (a, c) => isSuper(c) ? T('fr_corrections').filter((x) => (a.p_ids || []).map(String).includes(String(x.id)) && x.status === 'pending' && x.kind !== 'meter').map((x) => ({ id: x.id, issue: frRuleIssue(x.person_id, x.day, x.kind, +x.new_value, null, false, null) })) : [],   // v241
    fr_correction_decide: (a, c) => {
      if (!isSuper(c)) throw new Error('Only the Super Admin can do this.');
      if (!a.p_approve && !String(a.p_note || '').trim()) throw new Error('Please write why the correction is rejected.');
      if (a.p_approve && !a.p_confirm) {   // v241: breaks the rules → ask again
        const ids = (a.p_ids || []).map(String), lines = [];
        T('fr_corrections').filter((x) => ids.includes(String(x.id)) && x.status === 'pending' && x.kind !== 'meter').forEach((x) => { const b = frRuleIssue(x.person_id, x.day, x.kind, +x.new_value, ids, false, null); if (b) { const pp = T('fr_people').find((q) => q.id === x.person_id) || {}; lines.push((pp.full_name || '') + ' · ' + x.day + ' ' + (x.kind === 'open' ? 'Opening' : 'Closing') + ' → ' + x.new_value + ': ' + b); } });
        if (lines.length) throw new Error('CONFIRM|' + lines.join('\n'));
      }
      let n = 0; T('fr_corrections').filter((x) => (a.p_ids || []).map(String).includes(String(x.id)) && x.status === 'pending').forEach((x) => {
        const r = T('fr_readings').find((y) => y.person_id === x.person_id && y.day === x.day);
        if (x.kind === 'meter') { if (r) D.upd('fr_readings', [r], a.p_approve ? { status: 'ok', check_kind: null, meter_change: true, check_note: (r.check_note || '') + ' — Meter change approved' } : { opening: null, open_photo: null, status: 'ok', check_kind: null, check_note: 'Cleared by reviewer: meter change rejected — ' + a.p_note }); }   // v240
        else if (a.p_approve && r) { const ck = r.status === 'check' && r.check_kind === x.kind; D.upd('fr_readings', [r], Object.assign(x.kind === 'open' ? { opening: x.new_value } : { closing: x.new_value }, ck ? { status: 'ok', check_kind: null, check_note: (r.check_note || '') + ' — replaced by correction' } : {})); }
        D.upd('fr_corrections', [x], { status: a.p_approve ? 'approved' : 'rejected', decided_by: c.uid, decided_at: now(), decision_note: a.p_note || null }); n++; });
      return n;
    },
    fh_nw_approved_save: (a) => { let n = 0; (a.p_rows || []).forEach((r) => { if (!String(r.region || '').trim()) return; const k = (v) => String(v || '').trim().toLowerCase(); const ex = T('fh_nw_approved').find((x) => k(x.region) === k(r.region) && k(x.city) === k(r.city)); if (ex) D.upd('fh_nw_approved', [ex], { approved: +r.approved || 0 }); else D.ins('fh_nw_approved', { region: String(r.region).trim(), city: String(r.city || '').trim(), approved: +r.approved || 0 }); n++; }); return n; },
    fh_nw_finalize: (a, c) => { const b = T('fh_nw_batches').find((x) => String(x.id) === String(a.p_batch)); if (!b) throw new Error('This list was not found.'); if (b.status === 'final') throw new Error('This list is already finalized.'); const n = T('fh_nw_riders').filter((r) => String(r.batch_id) === String(b.id)).length; if (!n) throw new Error('The list is empty — add riders first.'); D.upd('fh_nw_batches', [b], { status: 'final', rows_n: n, finalized_at: now() }); return n; },
    fh_nw_tools: () => {
      const fin = new Set(T('fh_nw_batches').filter((b) => b.status === 'final').map((b) => String(b.id))), k = (v) => String(v || '').trim().toLowerCase();
      const bikes = new Map(T('ebikes').map((b) => [b.id, b]));
      return T('fh_nw_riders').filter((r) => fin.has(String(r.batch_id)) && (r.status || 'active') === 'active').map((r) => ({
        employee_id: r.employee_id, full_name: r.full_name, mobile: r.mobile, region: r.region, city: r.city, centre: r.centre, category: r.category, designation: r.designation, joined_on: r.joined_on,
        pos_sn: T('pos_machines').filter((m) => k(m.employee_id) === k(r.employee_id) && ['issued', 'in_repair'].includes(m.status)).map((m) => m.sn).join(', ') || null,
        printer_sn: T('prn_printers').filter((m) => k(m.employee_id) === k(r.employee_id) && ['issued', 'in_repair'].includes(m.status)).map((m) => m.sn || 'printer').join(', ') || null,
        ebike_reg: T('ebike_issues').filter((i) => !i.returned_date && (k(i.holder1_emp) === k(r.employee_id) || k(i.holder2_emp) === k(r.employee_id))).map((i) => (bikes.get(i.bike_id) || {}).reg_no || 'e-bike').join(', ') || null }));
    },
    fr_readings_delete: (a, c) => {   // v220: like migration_104 on live
      if (!String(a.p_reason || '').trim()) throw new Error('Please give a reason.');
      const ids = new Set((a.p_ids || []).map(String)); const rows = T('fr_readings').filter((r) => ids.has(String(r.id)));
      rows.forEach((r) => { try { D.ins('fr_log', { at: now(), actor: c && c.uid, entity: 'reading', entity_id: String(r.id), action: 'deleted', old_val: { day: r.day, opening: r.opening, closing: r.closing }, new_val: null, reason: a.p_reason }); } catch (_e) {} });
      D.del('fr_readings', rows); return rows.length;
    },
    fuel_delete_months: (a, c) => { const m = new Set(a.p_months || []); const rows = T('fuel_records').filter((r) => m.has(String(r.month).slice(0, 10))); D.del('fuel_records', rows); ftLog(c, 'deleted fuel data', rows); return rows.length; },
    fuel_delete_rows: (a, c) => { const rows = T('fuel_records').filter((r) => (a.p_ids || []).includes(r.id)); D.del('fuel_records', rows); ftLog(c, 'deleted fuel data', rows); return rows.length; },
    fuel_update_row: (a, c) => { const r = D.find('fuel_records', a.p_id); if (r) { const ch = Object.keys(a.p || {}).filter((k) => String(r[k] ?? '') !== String(a.p[k] ?? '')).map((k) => `${k} ${r[k] ?? '—'} → ${a.p[k] ?? '—'}`).join(', '); D.upd('fuel_records', [r], Object.assign({}, a.p || {}, { updated_at: now() })); if (ch) ftLog(c, 'changed fuel data', null, `${r.rider_name || r.employee_id || 'row ' + r.id} · ${mLab(r.month)} · ${ch}`); } return null; },
    fuel_rename: (a, c) => { const rows = T('fuel_records').filter((r) => r[a.p_field] === a.p_old); D.upd('fuel_records', rows, { [a.p_field]: a.p_new, updated_at: now() }); if (rows.length) ftLog(c, 'changed fuel data', rows, null, a.p_field); return rows.length; },
    fuel_clean_names: () => 0,
    fuel_import_rows: (a, c) => { if (a.p_replace && (a.p_months || []).length) R.fuel_delete_months({ p_months: a.p_months }, c); const rows = (a.p_rows || []).map((r) => Object.assign({}, r)); D.ins('fuel_records', rows); ftLog(c, 'added fuel data', rows); return rows.length; },
    // ---------------- 2-step code for fuel pages: switched off in the demo
    fh_totp_status: () => ({ required: false, has: false, unlocked: true }),
    fh_totp_remove: () => null, fh_fuel_2fa_set: () => null, fh_2fa_list: () => [], fh_2fa_reset: (a) => { T('fh_2fa_demo').filter((x) => x.user_id === a.p_user).forEach((x) => D.upd('fh_2fa_demo', [x], { has: false, given: false })); return 1; },
    // v187: authenticator per person (demo: no real codes; any 6 digits confirm)
    fh_2fa_users: () => T('profiles').filter((p) => p.status === 'active').map((p) => { const x = T('fh_2fa_demo').find((y) => y.user_id === p.id) || {}; return { user_id: p.id, full_name: p.full_name, employee_id: p.employee_id, role: p.role, has: !!x.has || p.role === 'super_admin', given: !!x.given, login_required: p.role === 'super_admin' ? true : !!x.login_required, since: null }; }).sort((a, b) => String(a.full_name).localeCompare(b.full_name)),
    fh_2fa_user_set: (a) => { const x = T('fh_2fa_demo').find((y) => y.user_id === a.p_user); if (x) D.upd('fh_2fa_demo', [x], { login_required: !!a.p_login_required }); else D.ins('fh_2fa_demo', { id: a.p_user, user_id: a.p_user, login_required: !!a.p_login_required }); return !!a.p_login_required; },
    fh_2fa_admin_issue: (a) => { const al = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let k = ''; for (let i = 0; i < 32; i++) k += al[Math.floor(Math.random() * 32)]; const x = T('fh_2fa_demo').find((y) => y.user_id === a.p_user); if (x) D.upd('fh_2fa_demo', [x], { has: false, given: true }); else D.ins('fh_2fa_demo', { id: a.p_user, user_id: a.p_user, given: true }); const p = T('profiles').find((y) => y.id === a.p_user) || {}; return { secret: k, uri: 'otpauth://totp/FieldHub:' + String(p.employee_id || 'user').replace(/[^A-Za-z0-9._-]/g, '') + '?secret=' + k + '&issuer=FieldHub&algorithm=SHA1&digits=6&period=30' }; },
    fh_2fa_admin_confirm: (a) => { if (!/^\d{6}$/.test(String(a.p_code || ''))) return false; const x = T('fh_2fa_demo').find((y) => y.user_id === a.p_user); if (x) D.upd('fh_2fa_demo', [x], { has: true, given: false }); return true; },
    // ---------------- Fuel Reimbursement
    // v132: closing a region (same rules as migration_80, on the demo's sample data)
    fh_can_close_region: (a, c) => isSuper(c),
    fh_region_close_preview: (a, c) => {
      if (!isSuper(c)) return err('You do not have permission to close regions.');
      const reg = D.find('regions', a.p_region); if (!reg) return err('Region not found.');
      const live = (p) => p && p.status !== 'disabled';
      const onRoster = T('roster_entries').filter((e) => e.region_id === reg.id && e.status !== 'removed');
      const ids = new Set(onRoster.map((e) => e.rider_id));
      T('profiles').filter((p) => p.role === 'rider' && live(p) && p.region_id === reg.id && !T('roster_entries').some((e) => e.rider_id === p.id && e.status !== 'removed')).forEach((p) => ids.add(p.id));
      const riders = [...ids].map((id) => { const p = prof(id); if (!live(p)) return null; const e = onRoster.find((x) => x.rider_id === id); const sub = e && D.find('sub_regions', e.sub_region_id);
        return { rider_id: id, name: p.full_name, emp: p.employee_id, on_roster: !!e, sub: sub ? sub.name : null, hotspot: e ? e.hotspot : null,
          tools: T('tool_issuances').filter((t) => t.rider_id === id && !t.recovered_on).length,
          pos: T('pos_machines').filter((m) => m.rider_id === id && ['issued', 'in_repair'].includes(m.status)).length,
          printers: T('prn_printers').filter((m) => m.rider_id === id && ['issued', 'in_repair'].includes(m.status)).length }; }).filter(Boolean).sort((x, y) => String(x.name).localeCompare(String(y.name)));
      const activeReg = (id) => { const r = D.find('regions', id); return r && r.active !== false; };
      const staff = T('profiles').filter((p) => p.role !== 'rider' && p.role !== 'super_admin' && live(p) && (T('profile_regions').some((g) => g.profile_id === p.id && g.region_id === reg.id) || (p.region_id === reg.id && !T('profile_regions').some((g) => g.profile_id === p.id))))
        .map((p) => ({ profile_id: p.id, name: p.full_name, emp: p.employee_id, role: p.role, other_regions: T('profile_regions').filter((g) => g.profile_id === p.id && g.region_id !== reg.id && activeReg(g.region_id)).map((g) => g.region_id) }));
      const pos = T('pos_machines').filter((m) => m.region_id === reg.id && !m.rider_id), prn = T('prn_printers').filter((m) => m.region_id === reg.id && !m.rider_id);
      return { region: { id: reg.id, name: reg.name, active: reg.active !== false, deactivated_at: reg.deactivated_at || null }, riders, staff,
        pos_no_login: pos.filter((m) => ['issued', 'in_repair'].includes(m.status)).length, pos_stock: pos.filter((m) => !['issued', 'in_repair'].includes(m.status)).length,
        prn_area: prn.filter((m) => ['issued', 'in_repair'].includes(m.status)).length, prn_stock: prn.filter((m) => !['issued', 'in_repair'].includes(m.status)).length,
        open_requests: T('requests').filter((q) => q.region_id === reg.id && !q.deleted_at && ['open', 'in_progress'].includes(q.status)).length,
        sub_regions: T('sub_regions').filter((x) => x.region_id === reg.id && x.active !== false).length };
    },
    fh_region_close: (a, c) => {
      if (!isSuper(c)) return err('You do not have permission to close regions.');
      const reg = D.find('regions', a.p_region); if (!reg) return err('Region not found.');
      const wasActive = reg.active !== false, d = a.p_date || today(), plan = a.p_plan || {}, stock = plan.stock_region || null;
      const P = R.fh_region_close_preview(a, c); if (P instanceof Response) return P;
      const isAct = (id) => { const r = D.find('regions', id); return r && r.active !== false && id !== reg.id; };
      for (const r of P.riders) if (!(plan.riders || []).some((x) => x.rider_id === r.rider_id)) return err(`Choose what happens to rider ${r.name} (${r.emp || ''}).`);
      for (const s of P.staff) if (!(plan.staff || []).some((x) => x.profile_id === s.profile_id)) return err(`Choose what happens to ${s.name} (${s.emp || ''}).`);
      const n = { riders_moved: 0, riders_removed: 0, tools_in_hand: 0, tools_handed_over: 0, staff: 0, pos: 0, printers: 0, open_requests: P.open_requests };
      for (const it of plan.riders || []) {
        const rid = it.rider_id;
        if (it.action === 'move') {
          if (!isAct(it.to_region)) return err('Choose an active region to move each rider to.');
          D.upd('roster_entries', T('roster_entries').filter((e) => e.rider_id === rid && e.status !== 'removed' && e.region_id === reg.id), { region_id: it.to_region, sub_region_id: it.to_sub || null });
          D.upd('profiles', T('profiles').filter((p) => p.id === rid && (p.region_id === reg.id || !p.region_id)), { region_id: it.to_region });
          D.upd('tool_issuances', T('tool_issuances').filter((t) => t.rider_id === rid && !t.recovered_on && t.region_id === reg.id), { region_id: it.to_region });
          const pm = T('pos_machines').filter((m) => m.rider_id === rid && ['issued', 'in_repair'].includes(m.status)); D.upd('pos_machines', pm, { region_id: it.to_region, sub_region_id: it.to_sub || null }); n.pos += pm.length;
          D.upd('prn_printers', T('prn_printers').filter((m) => m.rider_id === rid && ['issued', 'in_repair'].includes(m.status)), { region_id: it.to_region, city: null });
          n.riders_moved++;
        } else {
          D.upd('roster_entries', T('roster_entries').filter((e) => e.rider_id === rid && e.status !== 'removed'), { status: 'removed', removal_reason: it.reason || 'Other', status_date: d, removal_note: it.note || ('Region ' + reg.name + ' closed'), replacement_pending: false });
          D.upd('profiles', T('profiles').filter((p) => p.id === rid && p.role === 'rider'), { status: 'disabled' });
          const open = T('tool_issuances').filter((t) => t.rider_id === rid && !t.recovered_on);
          if (it.tools === 'handover') {
            const to = prof(it.handover_to); if (!to || to.status !== 'active') return err('Choose an active person to hand the tools over to.');
            const toE = T('roster_entries').find((e) => e.rider_id === to.id && e.status !== 'removed');
            open.forEach((t) => { const tt = D.find('tool_types', t.tool_type_id) || {}; let nx = null; if (tt.interval_months && (tt.reissue_basis === 'months' || tt.reissue_basis === 'years')) { const x = new Date(d + 'T12:00:00'); if (tt.reissue_basis === 'months') x.setMonth(x.getMonth() + tt.interval_months); else x.setFullYear(x.getFullYear() + tt.interval_months); nx = x.toISOString().slice(0, 10); }
              D.ins('tool_issuances', { rider_id: to.id, region_id: (toE && toE.region_id) || to.region_id, tool_type_id: t.tool_type_id, issued_date: d, next_due_date: nx, serial_number: t.serial_number || null, recorded_by: c.uid });
              D.upd('tool_issuances', [t], { recovered_on: d, recovered_note: `Handed over to ${to.full_name} (${to.employee_id || ''}) — region ${reg.name} closed`, recovered_by: c.uid }); n.tools_handed_over++; });
          } else if (it.tools !== 'keep') { D.upd('tool_issuances', open, { recovered_on: d, recovered_note: 'Taken in hand — region ' + reg.name + ' closed', recovered_by: c.uid }); n.tools_in_hand += open.length; }
          const pm = T('pos_machines').filter((m) => m.rider_id === rid && ['issued', 'in_repair'].includes(m.status)), pp = T('prn_printers').filter((m) => m.rider_id === rid && ['issued', 'in_repair'].includes(m.status));
          if ((pm.length || pp.length) && !stock) return err('Choose the region whose stock receives the devices.');
          pm.forEach((m) => D.upd('pos_machines', [m], { status: m.status === 'in_repair' ? 'in_repair' : 'in_stock', rider_id: null, employee_id: null, rider_name: null, region_id: stock, sub_region_id: null })); n.pos += pm.length;
          pp.forEach((m) => D.upd('prn_printers', [m], { status: m.status === 'in_repair' ? 'in_repair' : 'in_stock', rider_id: null, rider_name: null, employee_id: null, region_id: stock, city: null, charger_given: false, remark: 'Taken back: region ' + reg.name + ' closed' })); n.printers += pp.length;
          n.riders_removed++;
        }
      }
      for (const it of plan.staff || []) {
        const pid = it.profile_id, had = T('profile_regions').some((g) => g.profile_id === pid);
        D.del('profile_regions', T('profile_regions').filter((g) => g.profile_id === pid && g.region_id === reg.id));
        if (it.to_region && had && !T('profile_regions').some((g) => g.profile_id === pid && g.region_id === it.to_region)) D.ins('profile_regions', { profile_id: pid, region_id: it.to_region });
        const p = prof(pid);
        if (p && p.region_id === reg.id) D.upd('profiles', [p], { region_id: it.to_region || (T('profile_regions').find((g) => g.profile_id === pid) || {}).region_id || null });
        if (!T('profile_regions').some((g) => g.profile_id === pid) && !(p && p.region_id && p.region_id !== reg.id)) return err(`${p ? p.full_name : 'This person'} has no other region. Choose a region to move them to.`);
        n.staff++;
      }
      const leftP = T('pos_machines').filter((m) => m.region_id === reg.id), leftQ = T('prn_printers').filter((m) => m.region_id === reg.id);
      if ((leftP.length || leftQ.length) && !stock) return err('Choose the region whose stock receives the devices.');
      leftP.forEach((m) => D.upd('pos_machines', [m], m.status === 'issued' ? { region_id: stock, sub_region_id: null, status: 'in_stock', rider_id: null, employee_id: null, rider_name: null } : { region_id: stock, sub_region_id: null })); n.pos += leftP.length;
      leftQ.forEach((m) => D.upd('prn_printers', [m], m.status === 'issued' ? { region_id: stock, city: null, status: 'in_stock', rider_id: null, rider_name: null, employee_id: null, issued_date: null } : { region_id: stock, city: null })); n.printers += leftQ.length;
      const subs = T('sub_regions').filter((x) => x.region_id === reg.id && x.active !== false);
      D.upd('sub_regions', subs, { active: false });
      D.upd('regions', [reg], { active: false, deactivated_at: wasActive ? d + 'T00:00:00Z' : (reg.deactivated_at || d + 'T00:00:00Z') });
      D.ins('region_close_log', { region_id: reg.id, action: wasActive ? 'closed' : 'cleanup', effective_date: d, sub_regions: subs.map((x) => x.id), summary: n });
      return n;
    },
    fh_region_reopen: (a, c) => {
      if (!isSuper(c)) return err('You do not have permission to reopen regions.');
      const reg = D.find('regions', a.p_region); if (!reg) return err('Region not found.');
      const log = T('region_close_log').filter((x) => x.region_id === reg.id && x.action === 'closed').slice(-1)[0];
      D.upd('regions', [reg], { active: true, deactivated_at: null });
      if (log) D.upd('sub_regions', T('sub_regions').filter((x) => (log.sub_regions || []).includes(x.id)), { active: true });
      D.ins('region_close_log', { region_id: reg.id, action: 'reopened', effective_date: today() });
      return null;
    },
    fh_set_bike_number: (a, c) => { const m = String(a.p_number || '').trim().toUpperCase().match(/^([A-Z]{1,3})[\s-]*(\d{1,4})$/); if (!m) return err('Please type the bike number like ABC-1234 (1 to 3 letters, a dash, 1 to 4 digits).'); const v = m[1] + '-' + m[2]; D.upd('profiles', [c.me], { bike_number: v }); return v; },
    fr_set_bike_number: (a) => { const p = prof(a.p_user || a.p_profile); const v = String(a.p_number || '').trim().toUpperCase(); if (p) D.upd('profiles', [p], { bike_number: v || null }); return v; },
    fr_bike_list: () => T('profiles').filter((p) => p.role === 'rider' && p.status === 'active').map((p) => { const e = T('roster_entries').find((x) => x.rider_id === p.id && x.status !== 'removed'); const r = D.find('regions', e ? e.region_id : p.region_id); return { id: p.id, profile_id: p.id, full_name: p.full_name, employee_id: p.employee_id, bike_number: p.bike_number, region_id: r && r.id, region_name: r && r.name, region: r && r.name, phone: p.phone }; }),
    fr_pending_count: () => T('fr_people').filter((x) => x.status === 'pending').length,
    fr_photo_rule_for: () => (T('fr_photo_rules').find((r) => r.scope === 'all') || {}).rule || 'optional',
    fr_staff_list: () => T('profiles').filter((p) => p.status === 'active' && p.role !== 'rider').map((p) => ({ id: p.id, user_id: p.id, full_name: p.full_name, employee_id: p.employee_id, role: p.role, region_id: p.region_id })),
    fr_save_settings: (a, c) => { const s = T('fr_settings')[0]; D.upd('fr_settings', [s], Object.assign({}, a.p || {}, { updated_at: now() })); frLog(c, 'settings', 'changed', a.p); return null; },
    fr_save_group: (a, c) => { const p = Object.assign({}, a.p || {}); const id = p.id; delete p.id; if (p.max_km_per_visit === '') p.max_km_per_visit = null; if (id) D.upd('fr_groups', [D.find('fr_groups', id)], p); else D.ins('fr_groups', Object.assign({ active: true }, p)); frLog(c, 'group', id ? 'changed' : 'added', a.p); return null; },
    fr_group_delete: (a) => { if (T('fr_people').some((x) => x.group_id === a.p_id)) return err('People are in this group. Move them first, or make the group Inactive instead.'); D.del('fr_groups', T('fr_groups').filter((g) => g.id === a.p_id)); return null; },
    fr_copy_groups_from_trends: () => { let n = 0; T('fuel_categories').forEach((fc) => { if (!T('fr_groups').some((g) => g.name.toLowerCase() === fc.name.toLowerCase())) { D.ins('fr_groups', { name: fc.name, visit_based: /home/i.test(fc.name), active: true }); n++; } }); return n; },
    fr_save_vehicle: (a) => { const p = Object.assign({}, a.p || {}); const id = p.id; delete p.id; if (id) D.upd('fr_vehicle_types', [D.find('fr_vehicle_types', id)], p); else D.ins('fr_vehicle_types', Object.assign({ active: true }, p)); return null; },
    fr_set_reviewer: (a) => { const ex = T('fr_region_cfg').find((x) => x.region_id === a.p_region); if (ex) D.upd('fr_region_cfg', [ex], { reviewer: a.p_reviewer }); else D.ins('fr_region_cfg', { region_id: a.p_region, reviewer: a.p_reviewer }, { noStamp: true }); return null; },
    fr_set_photo_rule: (a) => { const ex = T('fr_photo_rules').find((x) => x.scope === a.p_scope && (x.scope_id || null) === (a.p_scope_id || null)); if (a.p_rule === 'inherit') { if (ex) D.del('fr_photo_rules', [ex]); } else if (ex) D.upd('fr_photo_rules', [ex], { rule: a.p_rule }); else D.ins('fr_photo_rules', { scope: a.p_scope, scope_id: a.p_scope_id || null, rule: a.p_rule }); return null; },
    fr_save_access: (a, c) => { const ex = T('fr_access').find((x) => x.user_id === a.p_user); if (!a.p || a.p.remove) { if (ex) D.del('fr_access', [ex]); return null; } const p = { regions: a.p.regions || [], groups: a.p.groups || [], can_review: !!a.p.can_review, can_enter: !!a.p.can_enter, can_request: !!a.p.can_request, title: a.p.title || null, updated_at: now() }; if (ex) D.upd('fr_access', [ex], p); else D.ins('fr_access', Object.assign({ user_id: a.p_user }, p)); return null; },
    fr_make_fuel_login: (a) => { const p = prof(a.p_user); if (p) D.upd('profiles', [p], { status: 'active', role: 'coordinator', full_name: a.p_name || p.full_name, employee_id: a.p_emp || p.employee_id, region_id: a.p_region || p.region_id }); D.ins('custom_permissions', { profile_id: a.p_user, permission_key: 'viewer_only', granted_by: null }); return null; },
    fr_bulk_regions: (a) => { let nr = 0, nc = 0, same = 0; (a.p_rows || []).forEach((r) => { if (!r.region) return; let reg = T('regions').find((x) => x.name.toLowerCase() === String(r.region).trim().toLowerCase()); if (!reg) { reg = D.ins('regions', { name: String(r.region).trim(), active: true })[0]; nr++; } if (r.city) { const ex = T('sub_regions').find((s) => s.region_id === reg.id && s.name.toLowerCase() === String(r.city).trim().toLowerCase()); if (ex) same++; else { D.ins('sub_regions', { region_id: reg.id, name: String(r.city).trim(), active: true }); nc++; } } }); return { new_regions: nr, new_cities: nc, already: same, warnings: [] }; },
    fr_save_visit_limits: (a) => { let n = 0, d = 0; (a.p_rows || []).forEach((r) => { const ex = T('fr_visit_limits').find((x) => x.city_id === r.city_id && x.group_id === r.group_id); if (r.km === '' || r.km == null) { if (ex) { D.del('fr_visit_limits', [ex]); d++; } } else { if (ex) D.upd('fr_visit_limits', [ex], { max_km_per_visit: +r.km }); else D.ins('fr_visit_limits', { city_id: r.city_id, group_id: r.group_id, max_km_per_visit: +r.km }); n++; } }); return { set: n, cleared: d }; },
    fr_save_person: (a, c) => {
      const p = Object.assign({}, a.p || {}); const id = p.id; const reason = p.reason; delete p.id; delete p.reason;
      Object.keys(p).forEach((k) => { if (p[k] === '') p[k] = null; });
      if (p.employee_id && T('fr_people').some((x) => x.id !== id && x.employee_id && x.employee_id.toLowerCase() === String(p.employee_id).toLowerCase() && x.status !== 'rejected')) return err('That Employee ID is already on the fuel list.');
      if (id) { D.upd('fr_people', [frPerson(id)], Object.assign(p, { updated_at: now() })); frLog(c, 'people', 'changed', p, reason); return id; }
      const row = D.ins('fr_people', Object.assign({ status: isSuper(c) ? 'active' : 'pending', source: isSuper(c) ? 'manual' : 'request', requested_by: c.uid, vehicle_type_id: (T('fr_vehicle_types')[0] || {}).id, updated_at: now() }, p))[0];
      frLog(c, 'people', 'added', p, reason); return row.id;
    },
    fr_decide_person: (a, c) => { const x = frPerson(a.p_id); if (x) D.upd('fr_people', [x], { status: a.p_approve ? 'active' : 'rejected', decided_by: c.uid, decided_at: now(), updated_at: now() }); return null; },
    fr_sync_roster: (a) => {
      let added = 0; T('roster_entries').filter((e) => e.status !== 'removed').forEach((e) => { if (T('fr_people').some((x) => x.profile_id === e.rider_id)) return; const p = prof(e.rider_id); if (!p) return; D.ins('fr_people', { profile_id: p.id, full_name: p.full_name, employee_id: p.employee_id, region_id: e.region_id, city_id: e.sub_region_id, group_id: a.p_group, vehicle_type_id: a.p_vehicle, status: 'active', source: 'roster', updated_at: now() }); added++; });
      return { added, skipped: 0, back: 0 };
    },
    fr_people_bulk_update: (a) => { const rows = T('fr_people').filter((x) => (a.p_ids || []).includes(x.id) && x.status !== 'pending'); const p = {}; ['region_id', 'city_id', 'group_id', 'vehicle_type_id'].forEach((k) => { if (a.p && k in a.p) p[k] = a.p[k] || null; }); if (a.p && ['active', 'inactive'].includes(a.p.status)) p.status = a.p.status; D.upd('fr_people', rows, p); return rows.length; },
    fr_people_delete: (a) => { const ids = a.p_ids || []; const rd = T('fr_readings').filter((x) => ids.includes(x.person_id)); const mo = T('fr_monthly').filter((x) => ids.includes(x.person_id)); D.del('fr_readings', rd); D.del('fr_monthly', mo); const pp = T('fr_people').filter((x) => ids.includes(x.id)); D.del('fr_people', pp); return { people: pp.length, readings: rd.length, monthly: mo.length }; },
    fr_save_reading: (a, c) => {
      const x = frPerson(a.p_person); if (!x) return err('You cannot enter readings for this person.');
      const v = Math.trunc(Number(a.p_value) * 10) / 10; if (!(v >= 0)) return err('Please type the meter reading (numbers only).');
      if (a.p_day > today()) return err('You cannot enter a reading for a future day.');
      const veh = D.find('fr_vehicle_types', x.vehicle_type_id) || {};
      let r = T('fr_readings').find((y) => y.person_id === x.id && y.day === a.p_day);
      // v227: like migration_110 — a saved value is locked except for the Super Admin
      if (r && !isSuper(c) && !(r.status === 'check' && r.check_kind === a.p_kind) && ((a.p_kind === 'open' && r.opening != null && +r.opening !== v) || (a.p_kind === 'close' && r.closing != null && +r.closing !== v))) return err('LOCKED|This reading is already saved and cannot be changed. Please send a correction request to the Super Admin.');
      const prev = T('fr_readings').filter((y) => y.person_id === x.id && y.day < a.p_day && (y.closing != null || y.opening != null)).sort((p, q) => q.day < p.day ? -1 : 1)[0];
      const prevV = prev ? (prev.closing != null ? prev.closing : prev.opening) : null;
      let problem = null;
      if (a.p_kind === 'open') {
        if (r && r.closing != null && v >= r.closing) return err('Opening must be less than this day\'s Closing (' + r.closing + ').');
        if (!isSuper(c) && prev && prev.opening != null && prev.closing == null) return err('Please add the Closing of ' + prev.day + ' first (its Opening is ' + prev.opening + '). A new day can start only after the last day is closed.');   // v237 (migration_117)
        if (!isSuper(c) && prev && prev.closing != null && v === +prev.closing) return err('Opening ' + v + ' is the same as your last Closing (' + prev.closing + ' on ' + prev.day + '). Home-to-duty distance must not be added — official mileage only. Please type the meter reading when you START duty today.');
        const csd = String((T('fr_settings')[0] || {}).cycle_start_day || 16).padStart(2, '0'), first = a.p_day.slice(8) === csd;   // v240 meter change on the first day
        if (prevV != null && v < prevV && String(a.p_reason || '').startsWith('METER|')) {
          if (!first && !isSuper(c)) return err('A meter change can only be entered on the first day of the month, not in the middle of the month. Ask your Area Incharge.');
          const why = String(a.p_reason).slice(6).trim(); if (!why) return err('Please write why the meter was changed.');
          const patch = { opening: v, open_photo: a.p_photo || null, status: 'check', check_kind: 'open', check_note: '🔧 Meter changed: last reading ' + prevV + ' (' + prev.day + ') → new meter starts at ' + v + ' — Reason: ' + why, entered_by: c.uid, updated_at: now() };
          if (r) D.upd('fr_readings', [r], patch); else r = D.ins('fr_readings', Object.assign({ person_id: x.id, day: a.p_day, closing: null }, patch))[0];
          const ex = T('fr_corrections').find((q) => q.person_id === x.id && q.day === a.p_day && q.kind === 'meter' && q.status === 'pending');
          if (ex) D.upd('fr_corrections', [ex], { new_value: v, old_value: prevV, reason: why }); else D.ins('fr_corrections', { person_id: x.id, day: a.p_day, kind: 'meter', old_value: prevV, new_value: v, reason: why, status: 'pending', requested_by: c.uid, requested_at: now() });
          return { id: r.id, status: 'check' };
        }
        if (prevV != null && v < prevV && first && !isSuper(c)) return err('LOWER|Opening ' + v + ' is lower than your last reading ' + prevV + ' (' + prev.day + '). If it is a typing mistake, change it. If your meter was changed, choose "My meter was changed" and add a photo of the new meter.');
        if (prevV != null && v <= prevV && !isSuper(c)) return err('Opening ' + v + ' is ' + (v === +prevV ? 'the same as' : 'lower than') + ' your last reading ' + prevV + ' (' + prev.day + '). A meter cannot go back — please type the correct meter reading when you START duty (official mileage only). If the meter was changed, ask your Area Incharge.');   // v239 (migration_119)
        if (prevV != null && v <= prevV) problem = 'Opening ' + v + ' must be more than the last reading ' + prevV + ' (' + prev.day + ').';
        // v238 (migration_118): overnight km above the limit are saved without approval (shown with 🌙 on Daily Readings)
      } else {
        if (!r || r.opening == null) return err('Please add the Opening of this day first.');
        if (v <= r.opening) return err('Closing must be more than this day\'s Opening (' + r.opening + ').');
        { const nx = frNext(x.id, a.p_day); if (nx && !isSuper(c) && v >= nx.v) return err(v === nx.v ? 'Closing ' + v + ' is the same as your Opening of ' + nx.day + ' (' + nx.v + '). Home-to-duty distance must not be added — official mileage only.' : 'Closing ' + v + ' is more than your next reading ' + nx.v + ' (' + nx.day + '). A meter cannot go back — please type the correct Closing. If the reading of ' + nx.day + ' is wrong, send a correction for ' + nx.day + ' first.'); }   // v241
        if (veh.max_km_day && v - r.opening > veh.max_km_day) problem = 'That is ' + (v - r.opening) + ' KM in one day (Opening ' + r.opening + ' → Closing ' + v + '). The limit is ' + veh.max_km_day + ' KM.';
      }
      if (a.p_kind === 'open' && !(r && r.closing != null) && !isSuper(c)) { const nx = frNext(x.id, a.p_day); if (nx && v >= nx.v) return err('Opening ' + v + ' is not lower than your next reading ' + nx.v + ' (' + nx.day + '). A meter cannot go back — please type the correct Opening.'); }   // v241
      const ref = a.p_kind === 'open' ? prevV : (r && r.opening);
      if (ref != null && String(Math.trunc(v)).length > String(Math.trunc(ref)).length && !a.p_confirm) return err('DIGITS|' + v + ' has more digits than the last reading ' + ref + '. Please type it again to confirm.');
      if (problem && !String(a.p_reason || '').trim()) return err('CHECK|' + problem);
      const patch = a.p_kind === 'open' ? { opening: v, open_photo: a.p_photo || (r && r.open_photo) || null } : { closing: v, close_photo: a.p_photo || (r && r.close_photo) || null };
      Object.assign(patch, problem ? { status: 'check', check_kind: a.p_kind, check_note: problem + ' — Reason: ' + String(a.p_reason).trim() } : (r && r.status === 'check' && r.check_kind === a.p_kind ? { status: 'ok', check_kind: null, check_note: null } : {}), { entered_by: c.uid, updated_at: now() });
      if (r) D.upd('fr_readings', [r], patch); else r = D.ins('fr_readings', Object.assign({ person_id: x.id, day: a.p_day, opening: null, closing: null, status: 'ok' }, patch))[0];
      return { id: r.id, status: problem ? 'check' : 'ok' };
    },
    fr_check_decide: (a) => {
      const r = D.find('fr_readings', a.p_id); if (!r || r.status !== 'check') return err('This reading is not waiting for a check any more.');
      if (a.p_approve) D.upd('fr_readings', [r], { status: 'ok', check_kind: null, check_note: r.check_note + ' — Approved' + (a.p_note ? ': ' + a.p_note : '') });
      else D.upd('fr_readings', [r], Object.assign({ status: 'ok', check_kind: null, check_note: 'Cleared by reviewer' + (a.p_note ? ': ' + a.p_note : '') }, r.check_kind === 'open' ? { opening: null, open_photo: null } : { closing: null, close_photo: null }));
      return null;
    },
    fr_save_monthly: (a, c) => {
      let n = 0; const warns = [];
      (a.p_rows || []).forEach((r, i) => {
        let pid = r.person_id; if (!pid && r.employee_id) { const x = T('fr_people').find((y) => String(y.employee_id).toLowerCase() === String(r.employee_id).trim().toLowerCase() && y.status === 'active'); pid = x && x.id; }
        if (!pid) { warns.push({ row: i + 1, msg: 'Person not found on the fuel list: ' + (r.employee_id || '?') }); return; }
        const o = Number(r.opening), cl = Number(r.closing); if (!(cl > o)) { warns.push({ row: i + 1, msg: 'Closing must be more than Opening' }); return; }
        const ex = T('fr_monthly').find((m) => m.person_id === pid && m.cycle_start === a.p_cycle);
        if (ex) D.upd('fr_monthly', [ex], { opening: o, closing: cl, note: r.note || null, entered_by: c.uid, updated_at: now() }); else D.ins('fr_monthly', { person_id: pid, cycle_start: a.p_cycle, opening: o, closing: cl, note: r.note || null, entered_by: c.uid, updated_at: now() });
        n++;
      });
      return { saved: n, warnings: warns };
    },
    fr_monthly_delete: (a) => { const rows = T('fr_monthly').filter((m) => m.id === a.p_id || (a.p_ids || []).includes(m.id)); D.del('fr_monthly', rows); return rows.length; }
  };
  // ---------------- v199: Fuel month-end review (demo copy of migration_93)
  (function () {
    const pad = (n) => String(n).padStart(2, '0'), ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const csd = () => ((T('fr_settings')[0] || {}).cycle_start_day) || 16;
    const cStart = (s) => { const d = new Date(String(s).slice(0, 10) + 'T00:00:00'), S = csd(); return ymd(d.getDate() >= S ? new Date(d.getFullYear(), d.getMonth(), S) : new Date(d.getFullYear(), d.getMonth() - 1, S)); };
    const cEnd = (st) => { const d = new Date(st + 'T00:00:00'); return ymd(new Date(d.getFullYear(), d.getMonth() + 1, d.getDate() - 1)); };
    const addD = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
    const pkToday = () => { try { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Karachi' }); } catch (_e) { return today(); } };
    const r1 = (v) => Math.round(v * 10) / 10;
    const cfgOf = (rid) => T('fr_region_cfg').find((x) => x.region_id === rid) || { reviewer: 'area' };
    const rights = (c, rid, gid) => {
      if (isSuper(c)) return { edit: true, approve: true, super: true };
      const cfg = cfgOf(rid);
      if (cfg.reviewer === 'super_admin') return { edit: !!cfg.hod_user && cfg.hod_user === c.uid, approve: false };
      const a = T('fr_access').find((x) => x.user_id === c.uid && (x.regions || []).includes(rid) && (!(x.groups || []).length || !gid || x.groups.includes(gid)));
      return { edit: !!a && !!(a.can_review || a.can_approve), approve: false };
    };
    const sees = (c, rid, gid) => isSuper(c) || T('fr_access').some((x) => x.user_id === c.uid && (x.regions || []).includes(rid) && (!(x.groups || []).length || !gid || x.groups.includes(gid))) || (cfgOf(rid).reviewer === 'super_admin' && cfgOf(rid).hod_user === c.uid);
    const cycRow = (st) => T('fr_cycles').find((x) => x.cycle_start === st) || { cycle_start: st, locked: false, hr_final: false, hr_version: 0 };
    const putCyc = (st, patch) => { const ex = T('fr_cycles').find((x) => x.cycle_start === st); if (ex) D.upd('fr_cycles', [ex], patch); else D.ins('fr_cycles', Object.assign({ cycle_start: st, locked: false, hr_final: false, hr_version: 0 }, patch)); };
    const km = (x, st) => {
      const end = cEnd(st);
      if (!x.profile_id) { const m = T('fr_monthly').find((y) => y.person_id === x.id && y.cycle_start === st); return m ? { covered: +m.closing - +m.opening, gap: 0, days_full: 0, days_missing: 0, source: 'monthly', opening: +m.opening, closing: +m.closing } : { covered: null, gap: 0, days_full: 0, days_missing: 0, source: 'monthly' }; }
      const rs = T('fr_readings').filter((r) => r.person_id === x.id && r.day >= addD(st, -1) && r.day <= end).sort((a, b) => a.day < b.day ? -1 : 1);
      let cov = 0, gap = 0, full = 0, prev = null; const last = [end, addD(pkToday(), -1)].sort()[0];
      rs.forEach((r) => { if (r.day >= st) { if (r.opening != null && r.closing != null) { cov += +r.closing - +r.opening; full++; } if (r.opening != null && prev != null && +r.opening > +prev) gap += +r.opening - +prev; } prev = r.closing; });
      const fullTo = rs.filter((r) => r.day >= st && r.day <= last && r.opening != null && r.closing != null).length;
      const span = Math.max(0, Math.round((new Date(last) - new Date(st)) / 864e5) + 1);
      const inC = rs.filter((r) => r.day >= st);
      const op = (inC.find((r) => r.opening != null) || {}).opening, cl = (inC.slice().reverse().find((r) => r.closing != null) || {}).closing;
      return { covered: cov, gap, days_full: full, days_missing: Math.max(0, span - fullTo), source: 'daily', opening: op == null ? null : +op, closing: cl == null ? null : +cl };
    };
    const rate = (x, rid, cid) => { const V = T('fr_visit_rates'); const f = (s, id) => (V.find((v) => v.scope === s && (v.scope_id || null) === (id || null)) || {}).km;
      const lim = (T('fr_visit_limits').find((l) => l.city_id === cid && l.group_id === x.group_id) || {}).max_km_per_visit;
      const v = [f('person', x.id), f('city', cid), lim, f('region', rid), f('all', null)].find((y) => y != null); return v == null ? null : +v; };
    const hodName = (rid, gid) => { const cfg = cfgOf(rid); if (cfg.reviewer === 'super_admin') { const p = prof(cfg.hod_user) || T('profiles').find((y) => y.role === 'super_admin'); return p ? p.full_name : null; }
      const n = [...new Set(T('fr_access').filter((a) => (a.regions || []).includes(rid) && (a.can_review || a.can_approve) && (!(a.groups || []).length || !gid || a.groups.includes(gid))).map((a) => (prof(a.user_id) || {}).full_name).filter(Boolean))].slice(0, 2); return n.join(', ') || null; };
    const rosterSub = (x) => { if (!x.profile_id) return null; const e = T('roster_entries').find((y) => y.rider_id === x.profile_id && y.status !== 'removed'); return e ? D.find('sub_regions', e.sub_region_id) : null; };
    const nm = (t, id) => (D.find(t, id) || {}).name || null;
    const claimOf = (pid, st) => T('fr_claims').find((y) => y.person_id === pid && y.cycle_start === st);
    const log = (c, entity, action, nv, reason) => frLog(c, entity, action, nv, reason);
    const lockedErr = (c, cy, reason) => { if (cy.hr_final) return err('The Final Sheet for HR of this cycle is closed. Reopen it (with a reason) first.'); if (cy.locked && !isSuper(c)) return err('This cycle is locked by the Super Admin.'); if (cy.locked && reason !== undefined && !String(reason || '').trim()) return err('This cycle is locked. Please write the reason for the change.'); return null; };
    Object.assign(R, {
      fr_review_list2: (a, c) => {
        const st = cStart(a.p_cycle), cy = cycRow(st);
        const rows = T('fr_people').filter((x) => !['pending', 'rejected'].includes(x.status) && (x.status === 'active' || claimOf(x.id, st)) && sees(c, x.region_id, x.group_id)).map((x) => {
          const k = km(x, st), cl = claimOf(x.id, st), info = T('fr_person_info').find((i) => i.person_id === x.id) || null, sub = rosterSub(x), p = prof(x.profile_id) || {};
          const g = D.find('fr_groups', x.group_id) || {}, vt = D.find('fr_vehicle_types', x.vehicle_type_id) || {}, vis = T('fr_visits').find((v) => v.person_id === x.id && v.cycle_start === st);
          return { person_id: x.id, full_name: x.full_name, employee_id: x.employee_id, has_login: !!x.profile_id, region_id: x.region_id, region_name: nm('regions', x.region_id), group_id: x.group_id, group_name: g.name || null, visit_based: !!g.visit_based, city_id: x.city_id,
            official: k.covered, personal: k.gap, total: k.covered == null ? null : k.covered + (k.gap || 0), days_full: k.days_full, days_missing: k.days_missing, source: k.source, opening: k.opening == null ? null : k.opening, closing: k.closing == null ? null : k.closing,
            bike_no: (info && info.bike_no) || p.bike_number || null, hod_name: (info && info.hod_name) || hodName(x.region_id, x.group_id), region_label: (info && info.region_label) || nm('regions', x.region_id),
            city_label: (info && info.city_label) || (sub && sub.name) || nm('sub_regions', x.city_id), category: info ? info.category || null : null, has_info: !!info,
            visits: vis ? vis.visits : null, visit_rate: rate(x, x.region_id, x.city_id || (sub && sub.id)), km_per_litre: vt.km_per_litre || 40,
            claim_id: cl ? cl.id : null, hod_deduction_km: cl ? cl.hod_deduction_km : null, approved_km: cl ? cl.approved_km : null, remark: cl ? cl.remark : null, status: cl ? cl.status : 'none', back_comment: cl ? cl.back_comment : null,
            review_ded_km: cl ? cl.review_ded_km : null, final_km: cl ? cl.final_km : null, final_src: cl ? cl.final_src : null, review_remark: cl ? cl.review_remark : null, liters: cl ? cl.liters : null, amount: cl ? cl.amount : null,
            submitted_by_name: cl && prof(cl.submitted_by) ? prof(cl.submitted_by).full_name : null, reviewed_by_name: cl && prof(cl.reviewed_by) ? prof(cl.reviewed_by).full_name : null, sent_back_by_me: !!cl && cl.sent_back_by === c.uid,
            rights: rights(c, x.region_id, x.group_id), reviewer: cfgOf(x.region_id).reviewer };
        }).sort((p, q) => String(p.region_name).localeCompare(String(q.region_name)) || p.full_name.localeCompare(q.full_name));
        return { cycle: st, cycle_end: cEnd(st), rows, super: isSuper(c), cycle_info: Object.assign({}, cy, { pushed_by_name: cy.pushed_by && prof(cy.pushed_by) ? prof(cy.pushed_by).full_name : null, hr_final_by_name: cy.hr_final_by && prof(cy.hr_final_by) ? prof(cy.hr_final_by).full_name : null }) };
      },
      fr_review_save2: (a, c) => {
        const st = cStart(a.p_cycle), cy = cycRow(st); const e0 = lockedErr(c, cy, cy.locked && isSuper(c) ? a.p_reason : undefined); if (e0) return e0;
        let n = 0; const warns = [];
        (a.p_rows || []).forEach((r, i) => {
          const x = frPerson(r.person_id); if (!x) return; const rt = rights(c, x.region_id, x.group_id), cl = claimOf(x.id, st);
          const W = (m) => warns.push({ row: i + 1, msg: x.full_name + ': ' + m });
          if (!rt.edit) return W('you cannot change this one');
          if (cl && ['submitted', 'approved', 'final'].includes(cl.status) && !rt.super) return W('already approved (ask the Super Admin to send it back to change it)');
          const k = km(x, st); if (k.covered == null) return W('no readings for this cycle');
          const tot = k.covered + (k.gap || 0), hasH = 'hod_deduction' in r, hasR = rt.super && ('review_deduction' in r || 'final_km' in r);
          const nb = (v) => v == null || String(v).trim() === '' ? null : +v;
          const ded = hasH ? (nb(r.hod_deduction) || 0) : (cl ? +cl.hod_deduction_km || 0 : 0);
          if (isNaN(ded) || ded < 0 || ded > k.covered) return W('HOD deduction must be between 0 and ' + k.covered + ' (official KM)');
          const apr = r1(k.covered - ded); let rd = null, fin = null, src = null;
          if (hasR) { fin = nb(r.final_km); if (fin != null) { if (fin < 0 || fin > tot) return W('final KM must be between 0 and ' + tot + ' (total covered)'); rd = r1(apr - fin); src = r.final_src || 'typed'; } else { rd = nb(r.review_deduction) || 0; if (rd < 0 || rd > apr) return W('deduction after review must be between 0 and ' + apr + ' (approved by HOD)'); fin = r1(apr - rd); src = 'auto'; } }
          else if (cl && cl.final_km != null && ['typed', 'visits'].includes(cl.final_src)) { fin = Math.min(cl.final_km, tot); rd = r1(apr - fin); src = cl.final_src; }
          else if (cl && cl.review_ded_km != null) { rd = Math.min(cl.review_ded_km, apr); fin = r1(apr - rd); src = cl.final_src; }
          const patch = { covered_km: k.covered, total_km: tot, personal_km: k.gap || 0, hod_deduction_km: ded, approved_km: apr, remark: 'remark' in r ? (String(r.remark || '').trim() || null) : (cl ? cl.remark : null),
            region_id: x.region_id, group_id: x.group_id, review_ded_km: rd, final_km: fin, final_src: src, review_remark: hasR && 'review_remark' in r ? (String(r.review_remark || '').trim() || null) : (cl ? cl.review_remark : null),
            reviewed_by: hasR ? c.uid : (cl ? cl.reviewed_by : null), updated_at: now() };
          if (cl) D.upd('fr_claims', [cl], Object.assign(patch, { status: cl.status === 'sent_back' ? 'draft' : cl.status })); else D.ins('fr_claims', Object.assign({ person_id: x.id, cycle_start: st, status: 'draft', entered_by: c.uid }, patch));
          log(c, 'claim', cl ? 'changed' : 'added', { person: x.full_name, cycle: st, hod: ded, approved_by_hod: apr, review_ded: rd, final: fin }, a.p_reason); n++;
        });
        return { saved: n, warnings: warns };
      },
      fr_review_act2: (a, c) => {
        const st = cStart(a.p_cycle), cy = cycRow(st); const e0 = lockedErr(c, cy); if (e0) return e0;
        if (a.p_action === 'send_back' && !String(a.p_comment || '').trim()) return err('Please write why it is sent back.');
        let n = 0; const warns = [];
        T('fr_claims').filter((cl) => cl.cycle_start === st && (a.p_person_ids || []).includes(cl.person_id)).forEach((cl) => {
          const x = frPerson(cl.person_id) || {}, rt = rights(c, cl.region_id, cl.group_id), W = (m) => warns.push({ msg: x.full_name + ': ' + m });
          if (a.p_action === 'approve') { if (!rt.edit) return W('you cannot approve this one'); if (!['draft', 'sent_back'].includes(cl.status)) return W('already ' + (cl.status === 'final' ? 'final' : 'approved')); D.upd('fr_claims', [cl], { status: 'approved', submitted_by: c.uid, submitted_at: now(), back_comment: null, sent_back_by: null }); }
          else if (a.p_action === 'final') { if (!rt.super) return W('only the Super Admin does the final review'); if (cl.status === 'final') return W('already final'); D.upd('fr_claims', [cl], { status: 'final', final_km: cl.final_km == null ? cl.approved_km : cl.final_km, review_ded_km: cl.review_ded_km == null ? 0 : cl.review_ded_km, final_src: cl.final_src || 'auto', reviewed_by: c.uid, reviewed_at: now(), back_comment: null, sent_back_by: null, submitted_by: cl.submitted_by || c.uid }); }
          else if (a.p_action === 'send_back') { if (!rt.super) return W('only the Super Admin can send back'); if (!['submitted', 'approved', 'final'].includes(cl.status)) return W('it is ' + cl.status.replace('_', ' ')); D.upd('fr_claims', [cl], { status: 'sent_back', back_comment: String(a.p_comment).trim(), sent_back_by: c.uid }); }
          log(c, 'claim', a.p_action.replace('_', ' '), { person: x.full_name, cycle: st }, a.p_comment); n++;
        });
        if ((a.p_person_ids || []).length > T('fr_claims').filter((cl) => cl.cycle_start === st && a.p_person_ids.includes(cl.person_id)).length) warns.push({ msg: 'Some people have nothing saved yet — Save their HOD deduction first (blank = 0)' });
        return { done: n, warnings: warns };
      },
      fr_review_todo_list: (a, c) => { const prev = cStart(addD(cStart(pkToday()), -1));
        return T('fr_claims').filter((cl) => cl.cycle_start >= prev && !cycRow(cl.cycle_start).hr_final && ((['submitted', 'approved'].includes(cl.status) && rights(c, cl.region_id, cl.group_id).approve) || (cl.status === 'sent_back' && cl.sent_back_by && cl.sent_back_by !== c.uid && rights(c, cl.region_id, cl.group_id).edit)))
          .map((cl) => { const x = frPerson(cl.person_id) || {}; return { cycle: cl.cycle_start, person_id: cl.person_id, name: x.full_name, employee_id: x.employee_id, region: nm('regions', cl.region_id), status: cl.status, comment: cl.back_comment, why: cl.status === 'sent_back' ? 'Sent back to you — fix and Approve again' : 'Approved by HOD — waiting for your final review' }; }); },
      fr_review_todo: (a, c) => R.fr_review_todo_list(a, c).length,
      fr_readings_bulk: (a, c) => { const t = { added: 0, filled: 0, replaced: 0, skipped: 0, warnings: [] };
        (a.p_rows || []).forEach((r, i) => { const e = String(r.employee_id || '').trim().toLowerCase(), x = e && T('fr_people').find((p) => (p.employee_id || '').toLowerCase() === e && !['rejected', 'pending'].includes(p.status)), W = (m) => t.warnings.push({ row: i + 1, msg: m });
          if (!x) return W((r.employee_id || 'no ID') + ': not on the fuel list'); const d = String(r.date || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > pkToday()) return W(x.full_name + ': date missing or in the future');
          const o = String(r.opening ?? '').trim() === '' ? null : +r.opening, cl = String(r.closing ?? '').trim() === '' ? null : +r.closing; if (o == null && cl == null) return W(x.full_name + ' ' + d + ': no reading'); if (o != null && cl != null && cl < o) return W(x.full_name + ' ' + d + ': Closing is less than Opening');
          const ex = T('fr_readings').find((y) => y.person_id === x.id && y.day === d);
          if (!ex) { D.ins('fr_readings', { person_id: x.id, day: d, opening: o, closing: cl, status: 'ok', entered_by: c.uid }); t.added++; }
          else if (ex.opening != null && ex.closing != null) { if (!a.p_overwrite) { t.skipped++; return; } D.upd('fr_readings', [ex], { opening: o ?? ex.opening, closing: cl ?? ex.closing }); t.replaced++; }
          else { D.upd('fr_readings', [ex], { opening: ex.opening ?? o, closing: ex.closing ?? cl }); t.filled++; }
          log(c, 'reading', 'added (Excel)', { person: x.full_name, day: d, opening: o, closing: cl }, a.p_reason); });
        return t; },
      fr_missing_days: (a, c) => { const st = cStart(a.p_cycle), last = [cEnd(st), addD(pkToday(), -1)].sort()[0], out = [];
        T('fr_people').filter((x) => x.profile_id && !['pending', 'rejected'].includes(x.status) && (!a.p_person_ids || a.p_person_ids.includes(x.id)) && sees(c, x.region_id, x.group_id)).forEach((x) => {
          for (let d = st; d <= last; d = addD(d, 1)) { const r = T('fr_readings').find((y) => y.person_id === x.id && y.day === d); if (!r || r.opening == null || r.closing == null) out.push({ person_id: x.id, name: x.full_name, employee_id: x.employee_id, region: nm('regions', x.region_id), day: d, what: !r ? 'No reading' : r.opening == null ? 'No opening' : 'No closing' }); } });
        return out; },
      fr_info_save: (a, c) => { const x = frPerson(a.p_person); if (!x) return err('Person not found.'); if (!isSuper(c) && !(x.status === 'pending' && x.requested_by === c.uid)) return err('Only the Super Admin can change these details.');
        const ex = T('fr_person_info').find((i) => i.person_id === x.id), p = a.p || {};
        if (p.remove) { if (ex) D.del('fr_person_info', [ex]); } else { const v = { category: p.category || null, bike_no: String(p.bike_no || '').trim().toUpperCase() || null, hod_name: String(p.hod_name || '').trim() || null, region_label: String(p.region_label || '').trim() || null, city_label: String(p.city_label || '').trim() || null, updated_at: now(), updated_by: c.uid };
          if (ex) D.upd('fr_person_info', [ex], v); else D.ins('fr_person_info', Object.assign({ person_id: x.id }, v)); }
        log(c, 'person_info', p.remove ? 'removed' : 'changed', Object.assign({ person: x.full_name }, p), a.p_reason); return null; },
      fr_info_category: (a, c) => { (a.p_person_ids || []).forEach((id) => { const ex = T('fr_person_info').find((i) => i.person_id === id); if (ex) D.upd('fr_person_info', [ex], { category: a.p_category || null }); else D.ins('fr_person_info', { person_id: id, category: a.p_category || null }); }); log(c, 'person_info', 'category', { category: a.p_category }); return (a.p_person_ids || []).length; },
      fr_visits_upload: (a, c) => { const st = cStart(a.p_cycle); if (cycRow(st).hr_final) return err('The Final Sheet for HR of this cycle is closed. Reopen it (with a reason) first.');
        if (a.p_replace) D.del('fr_visits', T('fr_visits').filter((v) => v.cycle_start === st)); let n = 0; const warns = [];
        (a.p_rows || []).forEach((r, i) => { const e = String(r.employee_id || '').trim(); const x = e && T('fr_people').find((p) => p.employee_id && p.employee_id.toLowerCase() === e.toLowerCase() && !['rejected', 'pending'].includes(p.status));
          if (!x) return warns.push({ row: i + 1, msg: (r.name || '') + ' (' + (e || 'no ID') + '): not on the fuel list' }); const v = Math.round(+r.visits); if (String(r.visits).trim() === '' || isNaN(v) || v < 0) return warns.push({ row: i + 1, msg: e + ': visits must be a number' });
          const ex = T('fr_visits').find((y) => y.cycle_start === st && y.person_id === x.id); if (ex) D.upd('fr_visits', [ex], { visits: v }); else D.ins('fr_visits', { cycle_start: st, person_id: x.id, employee_id: e, name: r.name || null, visits: v }); n++; });
        log(c, 'visits', 'uploaded', { cycle: st, saved: n }); return { saved: n, warnings: warns }; },
      fr_visit_rate_save: (a, c) => { const ids = a.p_scope === 'all' ? [null] : (a.p_ids || []); ids.forEach((id) => { D.del('fr_visit_rates', T('fr_visit_rates').filter((v) => v.scope === a.p_scope && (v.scope_id || null) === (id || null))); if (a.p_km != null) D.ins('fr_visit_rates', { scope: a.p_scope, scope_id: id, km: +a.p_km, updated_at: now(), updated_by: c.uid }); }); log(c, 'visit_rate', a.p_km == null ? 'removed' : 'set', { scope: a.p_scope, km: a.p_km }); return ids.length; },
      fr_apply_visit_km: (a, c) => { const st = cStart(a.p_cycle); let n = 0; const warns = [];
        T('fr_claims').filter((cl) => cl.cycle_start === st && (a.p_person_ids || []).includes(cl.person_id)).forEach((cl) => { const x = frPerson(cl.person_id), vis = T('fr_visits').find((v) => v.person_id === x.id && v.cycle_start === st), sub = rosterSub(x);
          if (!vis) return warns.push({ msg: x.full_name + ': no visits uploaded' }); const rt = rate(x, x.region_id, x.city_id || (sub && sub.id)); if (rt == null) return warns.push({ msg: x.full_name + ': no per-visit KM set for his region / city' });
          const fin = Math.min(r1(vis.visits * rt), cl.approved_km, cl.total_km == null ? cl.approved_km : cl.total_km); D.upd('fr_claims', [cl], { final_km: fin, review_ded_km: r1(cl.approved_km - fin), final_src: 'visits', visits: vis.visits, visit_km: rt, reviewed_by: c.uid }); n++; });
        return { done: n, warnings: warns }; },
      fr_push_trends: (a, c) => { const st = cStart(a.p_cycle), cy = cycRow(st); if (cy.hr_final) return err('The Final Sheet for HR of this cycle is closed. Reopen it (with a reason) first.'); if (!(+a.p_price > 0)) return err('Please enter the fuel price (Rs per litre).');
        const old = T('fuel_records').filter((r) => r.fr_cycle === st); D.del('fuel_records', old); let n = 0;
        T('fr_claims').filter((cl) => cl.cycle_start === st && cl.status === 'final').forEach((cl) => { const x = frPerson(cl.person_id), vt = D.find('fr_vehicle_types', x.vehicle_type_id) || {}, kpl = +vt.km_per_litre || 40, lit = Math.round(cl.final_km / kpl * 100) / 100, amt = Math.round(cl.final_km * a.p_price);
          D.upd('fr_claims', [cl], { liters: lit, amount: amt }); const info = T('fr_person_info').find((i) => i.person_id === x.id) || {}, vis = T('fr_visits').find((v) => v.person_id === x.id && v.cycle_start === st);
          const city = info.city_label || nm('sub_regions', x.city_id) || nm('regions', cl.region_id);
          D.ins('fuel_records', { month: String(a.p_month).slice(0, 7) + '-01', employee_id: x.employee_id, rider_name: x.full_name, lead_name: info.hod_name || hodName(cl.region_id, cl.group_id), region_name: info.region_label || nm('regions', cl.region_id), city, location: city, category: nm('fr_groups', cl.group_id) || 'Uncategorised', approved_liters: lit, amount: amt, km: cl.final_km, visits: vis ? vis.visits : 0, fr_cycle: st }); n++; });
        putCyc(st, { fuel_price: +a.p_price, trends_month: String(a.p_month).slice(0, 7) + '-01', pushed_at: now(), pushed_by: c.uid, pushed_rows: n, locked: true, locked_at: cy.locked_at || now() });
        log(c, 'cycle', 'pushed to Fuel Trends', { cycle: st, rows: n }); return { pushed: n, replaced: old.length, not_final: T('fr_claims').filter((cl) => cl.cycle_start === st && cl.status !== 'final').length }; },
      fr_cycle_set: (a, c) => { const st = cStart(a.p_cycle), cy = cycRow(st); if (!a.p_on && !String(a.p_reason || '').trim()) return err('Please write the reason (kept in the log).');
        if (a.p_what === 'lock') { if (!a.p_on && cy.hr_final) return err('Reopen the Final Sheet for HR first.'); putCyc(st, { locked: !!a.p_on, locked_at: a.p_on ? now() : cy.locked_at }); }
        else { if (a.p_on && T('fr_claims').some((cl) => cl.cycle_start === st && cl.status !== 'final') && !String(a.p_reason || '').trim()) return err('Some people are not final yet. Make them final, or write a reason to close the HR sheet anyway.');
          putCyc(st, a.p_on ? { hr_final: true, hr_final_at: now(), hr_final_by: c.uid, hr_version: (cy.hr_version || 0) + 1, locked: true } : { hr_final: false }); }
        log(c, 'cycle', a.p_what === 'lock' ? (a.p_on ? 'locked' : 'unlocked') : (a.p_on ? 'HR sheet final' : 'HR sheet reopened'), { cycle: st }, a.p_reason); return cycRow(st); },
      fr_set_region_hod: (a, c) => { const ex = T('fr_region_cfg').find((x) => x.region_id === a.p_region); if (ex) D.upd('fr_region_cfg', [ex], { hod_user: a.p_user || null }); else D.ins('fr_region_cfg', { region_id: a.p_region, reviewer: 'super_admin', hod_user: a.p_user || null }, { noStamp: true }); log(c, 'region_hod', 'changed', { hod_user: a.p_user }); return null; }
    });
  })();
  // ---------------- v200: Rider Queries (demo copy of migration_95)
  (function () {
    const QT = () => T('hq_queries'), MT = () => T('hq_messages');
    const ref = (n) => 'Q-' + String(n).padStart(6, '0');
    const handler = (c) => isSuper(c) || T('custom_permissions').some((x) => x.profile_id === c.uid && x.permission_key === 'queries_manage');
    const sees = (c, q) => handler(c) || q.raised_by === c.uid || q.assigned_to === c.uid || MT().some((m) => m.query_id === q.id && m.author_id === c.uid);
    const handlers = () => T('profiles').filter((p) => p.role === 'super_admin' && p.status !== 'disabled').map((p) => p.id);
    const note = (c, u, title, body) => { if (!u || u === c.uid) return; D.ins('expiry_notices', { user_id: u, kind: 'query', title, body: body || '', read_at: null }); };
    const msg = (c, q, kind, body) => D.ins('hq_messages', { query_id: q.id, author_id: c.uid, kind, body, created_at: now() });
    const waitAdd = (q) => (q.status === 'waiting_rider' && q.wait_started_at ? Math.round((Date.now() - new Date(q.wait_started_at)) / 1000) : 0);
    const getQ = (c, id) => { const q = QT().find((x) => x.id === id); return q && sees(c, q) ? q : null; };
    const T_ = (s) => String(s || '').trim();
    const U = (q, p) => D.upd('hq_queries', [q], Object.assign({ updated_at: now() }, p));
    Object.assign(R, {
      hq_todo: (a, c) => { const m = QT().filter((q) => q.raised_by === c.uid && (q.status === 'waiting_rider' || (q.last_by === 'staff' && q.status !== 'resolved' && (!q.rider_seen_at || q.updated_at > q.rider_seen_at)))).length;
        const as = QT().filter((q) => q.assigned_to === c.uid && q.status === 'assigned').length;
        const hh = handler(c) ? QT().filter((q) => ['new', 'team_done'].includes(q.status) || (q.status === 'open' && q.last_by === 'rider')).length : 0;
        return { mine: m, assigned: as, handle: hh, total: m + as + hh }; },
      hq_list: (a, c) => { if (a.p_scope === 'all' && !handler(c)) return err('Only the query handlers can see all queries.'); const since = Date.now() - (a.p_days || 120) * 864e5;
        return QT().filter((q) => (q.status !== 'resolved' || new Date(q.resolved_at) > since) && (a.p_scope === 'mine' ? q.raised_by === c.uid : a.p_scope === 'assigned' ? q.assigned_to === c.uid : true)).map((q) => {
          const p = prof(q.raised_by) || {}, cat = D.find('hq_categories', q.category_id) || {}, w = (q.wait_secs || 0) + waitAdd(q);
          return Object.assign({}, q, { ref: ref(q.ref_no), raised_name: p.full_name, raised_emp: p.employee_id, raised_role: p.role, region: (D.find('regions', q.region_id) || {}).name || null, category: cat.name, first_reply_hours: cat.first_reply_hours, tat_hours: cat.tat_hours,
            assigned_name: (prof(q.assigned_to) || {}).full_name || null, assigned_by_name: (prof(q.assigned_by) || {}).full_name || null, resolved_by_name: (prof(q.resolved_by) || {}).full_name || null,
            due_at: new Date(new Date(q.created_at).getTime() + (cat.tat_hours || 72) * 36e5 + w * 1000).toISOString(), msgs: MT().filter((m) => m.query_id === q.id && m.kind === 'msg').length,
            unread: q.raised_by === c.uid ? (q.last_by === 'staff' && (!q.rider_seen_at || q.updated_at > q.rider_seen_at)) : (q.last_by === 'rider' && (!q.staff_seen_at || q.updated_at > q.staff_seen_at)) });
        }).sort((x, y) => (x.updated_at < y.updated_at ? 1 : -1)); },
      hq_get: (a, c) => { const q = getQ(c, a.p_id); if (!q) return err('Query not found.'); const st = handler(c) || q.assigned_to === c.uid;
        return { staff: st, handler: handler(c), messages: MT().filter((m) => m.query_id === q.id && (m.kind !== 'internal' || st)).sort((x, y) => (x.created_at < y.created_at ? -1 : 1)).map((m) => { const p = prof(m.author_id) || {}; return Object.assign({}, m, { author: p.full_name, author_role: p.role, mine: m.author_id === c.uid }); }) }; },
      hq_seen: (a, c) => { const q = getQ(c, a.p_id); if (!q) return null; D.upd('hq_queries', [q], q.raised_by === c.uid ? { rider_seen_at: now() } : { staff_seen_at: now() }, { noStamp: true }); return null; },
      hq_create: (a, c) => { const cat = D.find('hq_categories', a.p_category); if (!cat || !cat.active) return err('Please choose a category.'); if (!T_(a.p_subject)) return err('Please write a short subject.'); if (T_(a.p_body).length < 10) return err('Please explain your query (at least a full sentence).');
        const no = QT().reduce((m, q) => Math.max(m, q.ref_no || 0), 0) + 1;
        const q = D.ins('hq_queries', [{ ref_no: no, raised_by: c.uid, region_id: c.me.region_id, category_id: cat.id, subject: T_(a.p_subject).slice(0, 150), priority: a.p_priority === 'urgent' ? 'urgent' : 'normal', status: 'new', last_by: 'rider', wait_secs: 0, reopen_count: 0, rider_seen_at: now(), created_at: now(), updated_at: now() }])[0];
        msg(c, q, 'msg', T_(a.p_body)); handlers().forEach((u) => note(c, u, 'New query ' + ref(no) + ' — ' + cat.name, c.me.full_name + ': ' + q.subject)); return { id: q.id, ref: ref(no) }; },
      hq_reply: (a, c) => { const q = getQ(c, a.p_id); if (!q) return err('Query not found.'); if (!T_(a.p_body)) return err('Please write something.'); if (q.status === 'resolved') return err('This query is resolved. Use "Not solved" to reopen it.');
        if (q.raised_by === c.uid) { msg(c, q, 'msg', T_(a.p_body)); const back = q.status === 'waiting_rider'; U(q, { last_by: 'rider', rider_seen_at: now(), status: back ? (q.assigned_to ? 'assigned' : 'open') : q.status, wait_secs: (q.wait_secs || 0) + waitAdd(q), wait_started_at: back ? null : q.wait_started_at });
          (q.assigned_by ? [q.assigned_by] : handlers()).forEach((u) => note(c, u, ref(q.ref_no) + ': ' + c.me.full_name + ' replied', T_(a.p_body))); return null; }
        if (!(handler(c) || q.assigned_to === c.uid)) return err('You cannot reply to this query.');
        msg(c, q, a.p_mode === 'internal' ? 'internal' : 'msg', T_(a.p_body));
        if (a.p_mode === 'internal') { U(q, { staff_seen_at: now() }); return null; }
        U(q, { last_by: 'staff', staff_seen_at: now(), first_reply_at: q.first_reply_at || now(), status: a.p_mode === 'ask' ? 'waiting_rider' : q.status === 'new' ? 'open' : q.status, wait_started_at: a.p_mode === 'ask' && q.status !== 'waiting_rider' ? now() : q.wait_started_at });
        note(c, q.raised_by, ref(q.ref_no) + (a.p_mode === 'ask' ? ': more details needed' : ': reply to your query'), T_(a.p_body)); return null; },
      hq_assign: (a, c) => { if (!handler(c)) return err('Only the query handlers can assign.'); const q = getQ(c, a.p_id), u = prof(a.p_user); if (!q || !u) return err('Choose an active team member.');
        U(q, { assigned_to: u.id, assigned_by: c.uid, assigned_at: now(), status: q.status === 'waiting_rider' ? q.status : 'assigned' }); msg(c, q, 'event', 'Assigned to ' + u.full_name); if (T_(a.p_note)) msg(c, q, 'internal', T_(a.p_note));
        note(c, u.id, ref(q.ref_no) + ' assigned to you', q.subject); return null; },
      hq_team_done: (a, c) => { const q = getQ(c, a.p_id); if (!q || q.assigned_to !== c.uid) return err('This query is not assigned to you.'); if (!T_(a.p_note)) return err('Please write what was done.');
        msg(c, q, 'internal', T_(a.p_note)); U(q, { status: 'team_done', wait_secs: (q.wait_secs || 0) + waitAdd(q), wait_started_at: null }); msg(c, q, 'event', c.me.full_name + ' marked it resolved and sent it back for checking'); note(c, q.assigned_by, ref(q.ref_no) + ': resolved by ' + c.me.full_name + ' — please check', T_(a.p_note)); return null; },
      hq_team_back: (a, c) => { if (!handler(c)) return err('Only the query handlers can do this.'); const q = getQ(c, a.p_id); if (!q || q.status !== 'team_done') return err('Nothing to send back.'); msg(c, q, 'internal', T_(a.p_note)); U(q, { status: 'assigned' }); msg(c, q, 'event', 'Sent back to the team member'); note(c, q.assigned_to, ref(q.ref_no) + ': sent back to you', T_(a.p_note)); return null; },
      hq_resolve: (a, c) => { if (!handler(c)) return err('Only the query handlers can resolve.'); const q = getQ(c, a.p_id); if (!q) return err('Query not found.'); if (q.status === 'resolved') return err('Already resolved.'); if (!T_(a.p_answer)) return err('Please write the final answer for the rider.');
        msg(c, q, 'msg', T_(a.p_answer)); U(q, { status: 'resolved', resolved_at: now(), resolved_by: c.uid, resolution: T_(a.p_answer), first_reply_at: q.first_reply_at || now(), last_by: 'staff', staff_seen_at: now(), wait_secs: (q.wait_secs || 0) + waitAdd(q), wait_started_at: null });
        msg(c, q, 'event', 'Resolved — query closed'); note(c, q.raised_by, ref(q.ref_no) + ' resolved', T_(a.p_answer)); return null; },
      hq_reopen: (a, c) => { const q = getQ(c, a.p_id); if (!q || q.status !== 'resolved') return err('It is not resolved.'); if (!T_(a.p_reason)) return err('Please write why it is not solved.');
        if (!handler(c) && (q.raised_by !== c.uid || Date.now() - new Date(q.resolved_at) > 3 * 864e5)) return err('It was resolved more than 3 days ago. Please raise a new query.');
        msg(c, q, 'msg', T_(a.p_reason)); U(q, { status: q.assigned_to ? 'assigned' : 'open', reopen_count: (q.reopen_count || 0) + 1, resolved_at: null, resolved_by: null, rating: null, rating_note: null, last_by: q.raised_by === c.uid ? 'rider' : 'staff' }); msg(c, q, 'event', 'Reopened (not solved)');
        handlers().forEach((u) => note(c, u, ref(q.ref_no) + ' reopened', T_(a.p_reason))); return null; },
      hq_rate: (a, c) => { const q = QT().find((x) => x.id === a.p_id && x.raised_by === c.uid && x.status === 'resolved'); if (!q) return err('You can rate only your own resolved query.'); U(q, { rating: a.p_rating, rating_note: a.p_note || null }); return null; },
      hq_staff: (a, c) => (handler(c) ? T('profiles').filter((p) => p.role !== 'rider' && p.status !== 'disabled').map((p) => ({ id: p.id, name: p.full_name, role: p.role, employee_id: p.employee_id, regions: T('profile_regions').filter((r) => r.profile_id === p.id).map((r) => r.region_id).concat(p.region_id ? [p.region_id] : []) })) : []),
      hq_cat_save: (a, c) => { if (!isSuper(c)) return err('You cannot change query categories.'); const p = a.p || {}; if (!T_(p.name)) return err('Please write the category name.');
        const v = { name: T_(p.name), first_reply_hours: +p.first_reply_hours || 24, tat_hours: +p.tat_hours || 72, hint: T_(p.hint) || null, active: p.active !== false, sort: +p.sort || 100, updated_at: now() };
        const ex = p.id && D.find('hq_categories', p.id); if (ex) { D.upd('hq_categories', [ex], v); return ex.id; } return D.ins('hq_categories', Object.assign({ created_at: now() }, v))[0].id; }
    });
  })();
  // ---------------- v200 round 2 (demo copy of migration_96)
  (function () {
    const todayD = () => new Date().toLocaleDateString('sv-SE');
    const dd = (a, b) => Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 864e5);
    const addM = (iso, m) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + m); return d.toISOString().slice(0, 10); };
    const canExit = (c) => isSuper(c) || ['admin', 'inventory_coordinator'].includes(c.me.role);
    const canDue = (c) => isSuper(c) || c.me.role === 'inventory_coordinator';
    const activeRoster = (rid) => T('roster_entries').find((e) => e.rider_id === rid && e.status !== 'removed');
    const nm = (t, id) => (D.find(t, id) || {}).name || null;
    const RX = { uniform: /(uniform|shirt)/, helmet: /helmet/, large_bag: /large\s*bag/, small_bag: /small\s*bag/, thermopore: /therm/, barcode: /(barcode|printer)/, pos: /(^|[^a-z])pos([^a-z]|$)/, bike: /bike/ };
    const hqH = (c) => isSuper(c) || T('custom_permissions').some((x) => x.profile_id === c.uid && x.permission_key === 'queries_manage');
    const overdue = (q) => { const cat = D.find('hq_categories', q.category_id) || {}; return q.status !== 'resolved' && !q.wait_started_at && new Date(q.created_at).getTime() + (cat.tat_hours || 72) * 36e5 + (q.wait_secs || 0) * 1000 < Date.now(); };
    const prevCreate = R.hq_create, prevResolve = R.hq_resolve, prevCat = R.hq_cat_save;
    Object.assign(R, {
      hq_create: (a, c) => {
        const out = prevCreate(a, c); if (!out || out.error || !out.id) return out;
        const cat = D.find('hq_categories', a.p_category) || {}; let to = null;
        if (cat.route === 'region_lead') { const reg = (activeRoster(c.uid) || {}).region_id || c.me.region_id; to = T('profiles').find((p) => p.role === 'team_lead' && p.status !== 'disabled' && (T('profile_regions').some((r) => r.profile_id === p.id && r.region_id === reg) || p.region_id === reg)); }
        else if (cat.route === 'person') to = prof(cat.route_user);
        if (to && to.id !== c.uid) { const q = D.find('hq_queries', out.id); D.upd('hq_queries', [q], { assigned_to: to.id, assigned_at: now(), status: 'assigned' }); D.ins('hq_messages', { query_id: q.id, author_id: null, kind: 'event', body: 'Assigned automatically to ' + to.full_name + ' (category rule)', created_at: now() }); out.assigned_to = to.full_name; }
        return out; },
      hq_resolve: (a, c) => { const q = D.find('hq_queries', a.p_id); if (q && q.assigned_to === c.uid && !hqH(c)) { const me = c.me; c.me = Object.assign({}, me, { role: 'super_admin' }); const r = prevResolve(a, c); c.me = me; return r; } return prevResolve(a, c); },
      hq_delete: (a, c) => { if (!(isSuper(c) || T('custom_permissions').some((x) => x.profile_id === c.uid && x.permission_key === 'queries_delete'))) return err('Only the Super Admin (or someone with "Queries — delete") can delete queries.');
        const qs = T('hq_queries').filter((q) => (a.p_ids || []).includes(q.id)); const nt = (a.p_note || '').trim();
        qs.forEach((q) => { const rf = 'Q-' + String(q.ref_no).padStart(6, '0');
          D.del('hq_messages', T('hq_messages').filter((m) => m.query_id === q.id));
          D.del('expiry_notices', T('expiry_notices').filter((n) => n.kind === 'query' && ((n.title || '').includes(rf) || (n.body || '').includes(rf))));
          if (q.raised_by && q.raised_by !== c.uid) D.ins('expiry_notices', { user_id: q.raised_by, kind: 'query', title: 'Query ' + rf + ' removed', body: ('Your query "' + q.subject + '" was removed as not relevant / duplicate.' + (nt ? ' Note: ' + nt.replace(/\.$/, '') + '.' : '') + ' If you still need help, please raise a new query.').slice(0, 500), read_at: null }); });
        D.del('hq_queries', qs); return qs.length; },
      hq_cat_save: (a, c) => { const id = prevCat(a, c); if (id && !id.error) { const cat = D.find('hq_categories', id); if (cat) D.upd('hq_categories', [cat], { route: (a.p || {}).route || 'me', route_user: (a.p || {}).route === 'person' ? (a.p || {}).route_user || null : null }); } return id; },
      hq_dash: (a, c) => { const Q = T('hq_queries'), H = hqH(c);
        const out = { handler: H, mine_reply: Q.filter((q) => q.raised_by === c.uid && (q.status === 'waiting_rider' || (q.last_by === 'staff' && q.status !== 'resolved' && (!q.rider_seen_at || q.updated_at > q.rider_seen_at)))).length,
          mine_open: Q.filter((q) => q.raised_by === c.uid && q.status !== 'resolved').length, assigned_open: Q.filter((q) => q.assigned_to === c.uid && !['resolved', 'team_done'].includes(q.status)).length };
        if (H) { const wk = Date.now() - 7 * 864e5; const by = {}; Q.filter((q) => q.assigned_to && ['assigned', 'team_done', 'open', 'waiting_rider'].includes(q.status)).forEach((q) => { const b = by[q.assigned_to] = by[q.assigned_to] || { name: (prof(q.assigned_to) || {}).full_name, n: 0, late: 0 }; b.n++; if (overdue(q)) b.late++; });
          Object.assign(out, { todo: Q.filter((q) => ['new', 'team_done'].includes(q.status) || (q.status === 'open' && q.last_by === 'rider')).length, open: Q.filter((q) => q.status !== 'resolved').length, waiting: Q.filter((q) => q.status === 'waiting_rider').length,
            with_team: Q.filter((q) => ['assigned', 'team_done'].includes(q.status)).length, overdue: Q.filter(overdue).length, resolved_7: Q.filter((q) => q.status === 'resolved' && new Date(q.resolved_at) > wk).length,
            by_team_7: Q.filter((q) => q.status === 'resolved' && new Date(q.resolved_at) > wk && q.assigned_to && q.resolved_by === q.assigned_to).length, people: Object.values(by).sort((x, y) => y.n - x.n).slice(0, 6) }); }
        return out; },
      fh_reissue_due: (a, c) => { if (!canDue(c)) return []; const lim = addDaysIso(todayD(), a.p_days == null ? 7 : a.p_days), last = new Map();
        T('tool_issuances').forEach((i) => { const k = i.rider_id + '|' + i.tool_type_id, o = last.get(k); if (!o || i.issued_date > o.issued_date) last.set(k, i); });
        const out = [];
        last.forEach((i) => { const t = D.find('tool_types', i.tool_type_id); if (!t || !['months', 'years'].includes(t.reissue_basis) || !(t.interval_months > 0) || i.recovered_on) return;
          const p = prof(i.rider_id), ro = activeRoster(i.rider_id); if (!p || p.status === 'disabled' || !ro) return;
          const due = i.next_due_date || addM(i.issued_date, t.reissue_basis === 'years' ? 12 * t.interval_months : t.interval_months); if (due > lim) return;
          const links = T('request_category_tools').filter((k) => k.tool_type_id === t.id).map((k) => k.category_id);
          const rq = T('requests').filter((r) => r.rider_id === i.rider_id && links.includes(r.category_id) && !r.deleted_at && ['open', 'in_progress'].includes(r.status)).sort((x, y) => (x.created_at < y.created_at ? 1 : -1))[0];
          out.push({ rider_id: i.rider_id, rider_name: p.full_name, employee_id: p.employee_id, region: nm('regions', ro.region_id), sub_region: nm('sub_regions', ro.sub_region_id), tool_type_id: t.id, tool_name: t.name, issued_date: i.issued_date, due_date: due, days_left: dd(due, todayD()),
            open_request: rq ? { id: rq.id, status: rq.status, store: !!rq.store_pending, at: rq.created_at } : null, has_category: links.length > 0 }); });
        return out.sort((x, y) => (x.due_date < y.due_date ? -1 : x.due_date > y.due_date ? 1 : String(x.rider_name).localeCompare(y.rider_name))); },
      fh_reissue_request: (a, c) => { if (!canDue(c)) return err('Not allowed.'); const t = D.find('tool_types', a.p_tool_type) || {};
        const link = T('request_category_tools').find((k) => k.tool_type_id === a.p_tool_type), cat = link && D.find('categories', link.category_id);
        if (!cat) return err('Link "' + (t.name || 'this tool') + '" to a request category first (Settings → Request Categories → Linked tools).');
        const ex = T('requests').find((r) => r.rider_id === a.p_rider && r.category_id === cat.id && !r.deleted_at && ['open', 'in_progress'].includes(r.status));
        if (ex) { D.upd('requests', [ex], { store_pending: true, store_pending_at: now(), store_pending_by: c.uid, store_note: a.p_note || 'Re-issue due — asked from the store' }); return { request_id: ex.id, existing: true }; }
        const rider = prof(a.p_rider) || {};
        const r = D.ins('requests', [{ rider_id: a.p_rider, region_id: ((activeRoster(a.p_rider) || {}).region_id) || rider.region_id, category: cat.name, category_id: cat.id, assigned_poc_id: a.p_handler || null, status: 'open', description: a.p_note || (t.name + ' re-issue is due. Raised by ' + c.me.full_name + ' from "Tools due for re-issue".'),
          store_pending: true, store_pending_at: now(), store_pending_by: c.uid, store_note: 'Re-issue due — asked from the store', created_at: now(), updated_at: now() }])[0];
        return { request_id: r.id, existing: false }; },
      fh_exit_data: (a, c) => { if (!canExit(c)) return err('Not allowed.'); const out = {};
        (a.p_riders || []).forEach((rid) => { const chk = {}; T('fh_exit_checklist').filter((x) => x.rider_id === rid).forEach((x) => { chk[x.item] = { status: x.status, note: x.note, at: x.done_at, by: (prof(x.done_by) || {}).full_name }; });
          out[rid] = { pos: T('pos_machines').filter((m) => m.rider_id === rid && ['issued', 'in_repair'].includes(m.status)).map((m) => ({ id: m.id, sn: m.sn, charger: m.charger_given, status: m.status })),
            printers: T('prn_printers').filter((p) => p.rider_id === rid && p.status === 'issued').map((p) => ({ id: p.id, sn: p.sn, charger: p.charger_given })),
            bikes: T('ebike_issues').filter((i) => !i.returned_date && (i.holder1_id === rid || i.holder2_id === rid)).map((i) => ({ id: i.id, bike_id: i.bike_id, reg_no: (D.find('ebikes', i.bike_id) || {}).reg_no, since: i.issued_date })), check: chk }; });
        return out; },
      fh_exit_set: (a, c) => { if (!canExit(c)) return err('Only the Super Admin, Admin or Inventory Coordinator can update the exit checklist.'); let done = '';
        const ex = T('fh_exit_checklist').find((x) => x.rider_id === a.p_rider && x.item === a.p_item);
        if (a.p_status === 'clear') { if (ex) D.del('fh_exit_checklist', [ex]); return { ok: true }; }
        if (a.p_status === 'received') {
          if (a.p_item === 'pos') T('pos_machines').filter((m) => m.rider_id === a.p_rider && m.status === 'issued').forEach((m) => { R.fh_pos_take_back_v2({ p_machine: m.id, p_reason: 'Rider resigned / left', p_remark: a.p_note || 'Exit checklist', p_charger: a.p_charger !== false }, c); done += 'POS ' + m.sn + ' back in stock. '; });
          if (a.p_item === 'barcode') T('prn_printers').filter((p) => p.rider_id === a.p_rider && p.status === 'issued').forEach((p) => { D.upd('prn_printers', [p], { status: 'in_stock', rider_id: null, rider_name: null, employee_id: null, city: null, issued_date: null, charger_given: false, remark: 'Rider resigned / left' }); done += 'Barcode printer back in stock. '; });
          if (a.p_item === 'bike') T('ebike_issues').filter((i) => !i.returned_date && (i.holder1_id === a.p_rider || i.holder2_id === a.p_rider)).forEach((i) => { D.upd('ebike_issues', [i], { returned_date: todayD(), return_note: 'Rider resigned / left', returned_by: c.uid }); const b = D.find('ebikes', i.bike_id); if (b) D.upd('ebikes', [b], { status: 'in_stock' }); done += 'E-bike back in stock. '; });
          const rx = RX[a.p_item]; if (rx) { const ids = T('tool_issuances').filter((i) => i.rider_id === a.p_rider && !i.recovered_on && rx.test(String((D.find('tool_types', i.tool_type_id) || {}).name || '').toLowerCase())).map((i) => i.id);
            if (ids.length) { R.fh_tool_mark_recovered({ p_ids: ids, p_date: todayD(), p_note: a.p_note || 'Exit checklist', p_undo: false }, c); done += ids.length + ' tool record(s) marked recovered. '; } } }
        const v = { status: a.p_status, note: a.p_note || null, done_by: c.uid, done_at: now() };
        if (ex) D.upd('fh_exit_checklist', [ex], v); else D.ins('fh_exit_checklist', Object.assign({ rider_id: a.p_rider, item: a.p_item }, v));
        D.ins('fh_exit_log', { rider_id: a.p_rider, item: a.p_item, status: a.p_status, note: a.p_note || null, detail: done.trim() || null, done_by: c.uid, done_at: now() });
        return { ok: true, done: done.trim() || null }; }
    });
    function addDaysIso(iso, n) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  })();
  // ---------------- v202: Logs (demo copy of migration_97)
  (function () {
    const CATS = ['roster', 'profiles', 'requests', 'tasks', 'circulars', 'tools', 'resigned', 'fuel', 'devices', 'queries', 'settings', 'errors'];
    const can = (c, cat) => isSuper(c) || T('custom_permissions').some((x) => x.profile_id === c.uid && (x.permission_key === 'logs:all' || x.permission_key === 'logs:' + cat));
    const ACT = { profiles: /(team|member|profile|user|account|password|permission|access|role|sign)/, requests: /request/, tasks: /task/, circulars: /circular/, tools: /(tool|issu|expir|uniform|helmet)/, settings: /(setting|region|categor|designation|shift|hotspot|top perf|banner|knowledge|resource)/, queries: /quer/, roster: /roster/, fuel: /fuel/ };   // v206: fuel line = migration_99
    const src = (name, table, col, from, to, n, f) => T(table).filter((r) => r[col] && r[col] >= from && r[col] < to && (!f || f(r))).sort((a, b) => (a[col] < b[col] ? 1 : -1)).slice(0, n).map((r) => Object.assign({}, r, { src: name, at_: r[col] }));
    Object.assign(R, {
      fh_log_cats: (a, c) => CATS.filter((k) => can(c, k)),
      fh_logs: (a, c) => {
        const from = a.p_from || new Date(Date.now() - 30 * 864e5).toISOString(), to = a.p_to || new Date(Date.now() + 6e4).toISOString(), n = Math.min(a.p_limit || 300, 2000); let out = [];
        (a.p_cats || []).filter((k) => can(c, k)).forEach((k) => {
          if (ACT[k]) out = out.concat(src('activity:' + k, 'activity_log', 'created_at', from, to, n, (r) => ACT[k].test(((r.entity_type || '') + ' ' + (r.action || '')).toLowerCase())));
          const more = { roster: [['roster', 'roster_change_log', 'changed_at']], requests: [['request_update', 'request_updates', 'created_at']], tasks: [['task_update', 'task_updates', 'created_at']], fuel: [['fuel', 'fr_log', 'at']],
            devices: [['pos', 'pos_events', 'created_at'], ['printer', 'prn_events', 'created_at'], ['ebike', 'ebike_log', 'at']], resigned: [['exit', 'fh_exit_log', 'done_at']], queries: [['query', 'hq_messages', 'created_at']], errors: [['error', 'error_logs', 'created_at']] }[k] || [];
          more.forEach(([nm, tb, col]) => { out = out.concat(src(nm, tb, col, from, to, n, nm === 'query' ? (r) => r.kind === 'event' : null)); });
        });
        return out; },
      // v206: Super Admin — space & clean-up (demo copy of migration_99)
      fh_logs_space: (a, c) => { if (!isSuper(c)) return err('Only the Super Admin can see this.');
        const L = [['activity_log', 'created_at', 'Activity log (changes, sign-ins, settings)'], ['error_logs', 'created_at', 'Errors & failed sign-ins'], ['fr_log', 'at', 'Fuel reimbursement log'], ['roster_change_log', 'changed_at', 'Roster change history'], ['ebike_log', 'at', 'E-bike history'], ['pos_events', 'created_at', 'POS machine history'], ['prn_events', 'created_at', 'Barcode printer history'], ['fh_exit_log', 'done_at', 'Resigned-staff checklist log'], ['fh_bike_backup', 'changed_at', 'Bike-number tidy backup']];
        return { tables: L.map(([tb, col, label]) => { const rows = T(tb); const ts = rows.map((r) => r[col]).filter(Boolean).sort(); return { tbl: tb, label, rows: rows.length, oldest: ts[0] || null, bytes: JSON.stringify(rows).length + 8192 }; }), db_bytes: 48 * 1048576 }; },
      fh_logs_purge: (a, c) => { if (!isSuper(c)) return err('Only the Super Admin can delete logs.');
        const col = { activity_log: 'created_at', error_logs: 'created_at', fr_log: 'at', roster_change_log: 'changed_at', ebike_log: 'at', pos_events: 'created_at', prn_events: 'created_at', fh_exit_log: 'done_at', fh_bike_backup: 'changed_at' }[a.p_tbl];
        if (!col) return err('This table cannot be cleaned here.');
        if (!a.p_before || a.p_before > new Date(Date.now() - 864e5).toISOString()) return err('Choose a date at least one day in the past.');
        const old = T(a.p_tbl).filter((r) => r[col] && r[col] < a.p_before);
        if (a.p_dry !== false) return old.length;
        D.del(a.p_tbl, old); D.ins('activity_log', { actor_id: c.uid, action: 'cleaned logs', entity_type: 'settings', entity_label: a.p_tbl + ': ' + old.length + ' records', created_at: now() });
        return old.length; }
    });
  })();
  D.rpc = R;

  D.callRpc = function (fn, args, ctx) {
    const f = R[fn];
    if (!f) { console.info('[demo] server function answered with a default:', fn, args); return ok(null); }
    try {
      const res = f(args || {}, ctx);
      if (res instanceof Response) return res;
      return ok(res);
    } catch (e) { console.error('[demo rpc]', fn, e); return err(String(e && e.message || e)); }
  };

  // ---------------- Edge functions (bulk riders, password reset, WhatsApp, e-mail, backup)
  D.callFunction = async function (name, body, ctx) {
    const action = body && body.action;
    if (name === 'fieldhub-actions') {
      if (action === 'bulk_create_riders') {
        const results = (body.riders || body.rows || []).map((r) => {
          const phone = '+92' + String(r.phone || '').replace(/[^0-9]/g, '').replace(/^0|^92/, '');
          if (T('profiles').some((p) => p.phone === phone)) return { phone: r.phone, ok: false, success: false, error: 'Phone already registered' };
          const p = D.ins('profiles', { full_name: r.full_name || r.name, phone, employee_id: r.employee_id || null, role: r.role || 'rider', status: 'active', region_id: r.region_id || null, must_change_password: true })[0];
          const U = 'ABCDEFGHJKLMNPQRSTUVWXYZ', L = 'abcdefghjkmnpqrstuvwxyz', N = '23456789', pk = (x) => x[Math.floor(Math.random() * x.length)];
          const temp_password = pk(U) + pk(L) + pk(L) + pk(L) + pk(L) + '@' + pk(N) + pk(N) + pk(N) + pk(N);   // v176: like the real helper, a random first password per rider
          return { phone: r.phone, ok: true, success: true, id: p.id, user_id: p.id, full_name: r.full_name || r.name || '', temp_password };
        });
        return { results, created: results.filter((x) => x.ok).length };
      }
      if (action === 'reset_password') return { success: true, ok: true, message: 'Password reset (demo).' };
      if (action === 'delete_user') { const p = prof(body.user_id || body.id); if (p) D.upd('profiles', [p], { status: 'disabled' }); return { success: true, ok: true }; }
      if (action === 'send_whatsapp') return { success: true, ok: true, sent: (body.recipients || []).length, demo: true };
      if (action === 'force_signout_self') return { success: true, ok: true };
      if (action === 'expiry_reminders_batch') return { success: true, ok: true, sent: 0 };
      return { success: true, ok: true };
    }
    if (name === 'fieldhub-otp') {
      if (action === 'force_ack_email') return { ok: true, sent: (body.items || []).length, skipped: 0 };
      if (action === 'request' || action === 'send_code') return { ok: true, sent: true, demo: true, message: 'In the demo the code is 123456.' };
      if (action === 'verify') return { ok: String(body.code) === '123456', error: String(body.code) === '123456' ? null : 'Wrong code. In the demo the code is 123456.' };
      return { ok: true };
    }
    if (/backup/i.test(name)) return { ok: true, sent: true, message: 'Backup e-mail is not sent from the demo.' };
    return { ok: true };
  };
  // ---------------- Google Drive script (Fuel pictures): pretend it works
  D.callDrive = async function (b) {
    if (b.action === 'test' || b.action === 'ping') return { ok: true, folder: 'FieldHub Fuel (demo)', name: 'FieldHub Fuel (demo)' };
    if (b.action === 'upload') return { ok: true, id: 'demo-' + Date.now(), file_id: 'demo-' + Date.now() };
    return { ok: true };
  };
})();
