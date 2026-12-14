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
  const today = () => new Date().toISOString().slice(0, 10);
  const err = (msg, code) => D.pgErr(400, code || 'P0001', msg);
  const ok = (data) => D.J(200, data === undefined ? null : data);
  const prof = (id) => D.find('profiles', id);
  const isSuper = (c) => c.me && c.me.role === 'super_admin';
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
    fh_pos_bulk: (a) => { let n = 0; (a.p_rows || []).forEach((r) => { const ex = T('pos_machines').find((m) => m.sn === r.sn); if (ex) D.upd('pos_machines', [ex], r); else D.ins('pos_machines', Object.assign({ status: r.rider_id || r.employee_id ? 'issued' : 'in_stock' }, r)); n++; }); return { added: n, updated: 0, done: n }; },
    // ---------------- top performers
    fh_top_cleanup: () => 0,
    // ---------------- Fuel Trends
    fuel_set_limits: (a) => { const ex = T('fuel_limits').find((x) => x.category === a.p_cat); const p = { category: a.p_cat, max_liters: a.p_liters, max_amount: a.p_amount, max_km: a.p_km, max_lpv: a.p_lpv }; if (ex) D.upd('fuel_limits', [ex], p); else D.ins('fuel_limits', p); return null; },
    fuel_set_rate: (a) => { const ex = T('fuel_rates').find((x) => x.month === a.p_month); if (a.p_rate == null) { if (ex) D.del('fuel_rates', [ex]); } else if (ex) D.upd('fuel_rates', [ex], { rs_per_km: a.p_rate }); else D.ins('fuel_rates', { month: a.p_month, rs_per_km: a.p_rate }); return null; },
    fuel_centers_bulk: (a) => { let n = 0; (a.p_rows || []).forEach((r) => { const ex = T('fuel_centers').find((x) => x.month === r.month && x.region_name === r.region_name && x.category === r.category); if (ex) D.upd('fuel_centers', [ex], { centers: r.centers }); else D.ins('fuel_centers', r); n++; }); return n; },
    fuel_delete_months: (a) => { const m = new Set(a.p_months || []); const rows = T('fuel_records').filter((r) => m.has(String(r.month).slice(0, 10))); D.del('fuel_records', rows); return rows.length; },
    fuel_delete_rows: (a) => { const rows = T('fuel_records').filter((r) => (a.p_ids || []).includes(r.id)); D.del('fuel_records', rows); return rows.length; },
    fuel_update_row: (a) => { const r = D.find('fuel_records', a.p_id); if (r) D.upd('fuel_records', [r], a.p || {}); return null; },
    fuel_rename: (a) => { const rows = T('fuel_records').filter((r) => r[a.p_field] === a.p_old); D.upd('fuel_records', rows, { [a.p_field]: a.p_new }); return rows.length; },
    fuel_clean_names: () => 0,
    fuel_import_rows: (a) => { if (a.p_replace && (a.p_months || []).length) R.fuel_delete_months({ p_months: a.p_months }); D.ins('fuel_records', (a.p_rows || []).map((r) => Object.assign({}, r))); return (a.p_rows || []).length; },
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
    fh_set_bike_number: (a, c) => { const v = String(a.p_number || '').trim().toUpperCase(); D.upd('profiles', [c.me], { bike_number: v }); return v; },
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
      const prev = T('fr_readings').filter((y) => y.person_id === x.id && y.day < a.p_day && (y.closing != null || y.opening != null)).sort((p, q) => q.day < p.day ? -1 : 1)[0];
      const prevV = prev ? (prev.closing != null ? prev.closing : prev.opening) : null;
      let problem = null;
      if (a.p_kind === 'open') {
        if (r && r.closing != null && v >= r.closing) return err('Opening must be less than this day\'s Closing (' + r.closing + ').');
        if (prevV != null && v <= prevV) problem = 'Opening ' + v + ' must be more than the last reading ' + prevV + ' (' + prev.day + ').';
        else if (prevV != null && veh.max_gap_km && v - prevV > veh.max_gap_km) problem = 'That is ' + (v - prevV) + ' KM after the last reading ' + prevV + '. The limit is ' + veh.max_gap_km + ' KM.';
      } else {
        if (!r || r.opening == null) return err('Please add the Opening of this day first.');
        if (v <= r.opening) return err('Closing must be more than this day\'s Opening (' + r.opening + ').');
        if (veh.max_km_day && v - r.opening > veh.max_km_day) problem = 'That is ' + (v - r.opening) + ' KM in one day (Opening ' + r.opening + ' → Closing ' + v + '). The limit is ' + veh.max_km_day + ' KM.';
      }
      const ref = a.p_kind === 'open' ? prevV : (r && r.opening);
      if (ref != null && String(Math.trunc(v)).length > String(Math.trunc(ref)).length && !a.p_confirm) return err('DIGITS|' + v + ' has more digits than the last reading ' + ref + '. Please type it again to confirm.');
      if (problem && !String(a.p_reason || '').trim()) return err('CHECK|' + problem);
      const patch = a.p_kind === 'open' ? { opening: v, open_photo: a.p_photo || (r && r.open_photo) || null } : { closing: v, close_photo: a.p_photo || (r && r.close_photo) || null };
      Object.assign(patch, problem ? { status: 'check', check_kind: a.p_kind, check_note: problem + ' — Reason: ' + String(a.p_reason).trim() } : {}, { entered_by: c.uid, updated_at: now() });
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
