// =====================================================================================
// fuel-review.js — Fuel Reimbursement: new month-end review (v199, needs migration_93)
//   Total / Official / Personal (overnight) KM, opening & closing, bike no, HOD, region, city, Fleet/CRM
//   HOD step: HOD deduction (blank = 0) -> Save -> summary pop-up -> Approve (= sent to the Super Admin)
//   Super Admin: deduction after review / typed final KM / visits x per-visit KM -> Final
//   Push to Fuel Trends, lock, Final Sheet for HR (reopen only with a reason), missing days, test-data removal
// Loaded after fuel-reimb.js. Remove its line from index.html to go back to the old review page.
// =====================================================================================
(function () {
  'use strict';
  const RV = { cycle: '', region: '', group: '', status: '', cat: '', q: '', sel: new Set(), edits: {}, data: null };
  const ST = {
    none: ['x', 'Not started'], draft: ['', 'Saved (not approved)'], sent_back: ['r', 'Sent back'],
    submitted: ['o', 'Approved by region (old step) — waiting review'], approved: ['o', 'Approved by HOD — waiting review'], final: ['g', 'Final']
  };
  const ST2 = { none: 'Not started', draft: 'Saved', sent_back: 'Sent back', submitted: 'By region (old)', approved: 'Approved by HOD', final: 'Final' };
  let X = null;   // helpers handed over by fuel-reimb.js
  const h = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const em = (e) => String((e && e.message) || e || 'Something went wrong').replace(/^.*?:\s*(?=[A-Z])/, '');
  const num = (v) => (v == null || v === '' ? '' : Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 }));
  const r1 = (v) => Math.round((+v || 0) * 10) / 10;
  const isNum = (s) => String(s).trim() !== '' && !isNaN(+s);
  const closeAll = () => { while (document.getElementById('active-modal')) closeModal(); };
  const notReady = (e) => /fr_review_list2|fr_review_save2|fr_review_act2|fr_missing_days|fr_visits|fr_cycle|function .* does not exist|schema cache/i.test(String((e && e.message) || e));
  const NEED = 'Please run <b>migration_93.sql</b> in Supabase → SQL Editor first, then reload.';

  function css() {
    if (document.getElementById('frv-css')) return;
    const st = document.createElement('style'); st.id = 'frv-css';
    st.textContent = `
      .frv-how{font-size:12.5px;color:#4a5170;margin:0 0 8px}.frv-how summary{cursor:pointer;font-weight:600}.frv-how p{margin:6px 0 0}
      .frv-todo{display:flex;gap:6px;flex-wrap:wrap;align-items:center;background:#fff4e5;border:1px solid #f0d3a4;border-radius:10px;padding:7px 10px;margin-bottom:8px;font-size:12.5px;color:#7a4e14}
      .frv-todo.ok{background:#eaf6ee;border-color:#bfe2cb;color:#25603d}
      .frv-chip{border:1px solid #e2b877;background:#fff;color:#7a4e14;border-radius:999px;padding:3px 10px;font-size:12px;cursor:pointer}.frv-chip:hover{background:#ffe9c7}
      .frv-regs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
      .frv-reg{border:1px solid #e1e4f2;background:var(--card,#fff);border-radius:10px;padding:5px 9px;font-size:12px;cursor:pointer;display:flex;gap:5px;align-items:center;color:#1E2A6E}
      .frv-reg.on{border-color:#1E2A6E;box-shadow:0 0 0 2px rgba(30,42,110,.15)}.frv-reg span{color:#6b7290}
      .frv-reg i{font-style:normal;font-size:11px;border-radius:999px;padding:1px 7px;background:#eef0f7;color:#4a5170}.frv-reg i.g{background:#e3f3e8;color:#25603d}.frv-reg i.o{background:#fff0dc;color:#9a5b12}.frv-reg i.r{background:#fde4e1;color:#a5281b}.frv-reg i.x{background:#f1f2f5;color:#777}
      .frv-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:0 0 8px}
      .frv-kpi{background:var(--card,#fff);border:1px solid #e6e8f2;border-radius:10px;padding:6px 10px}
      .frv-kpi b{display:block;font-size:16px;color:#1E2A6E;font-variant-numeric:tabular-nums}.frv-kpi span{font-size:11px;color:#6b7290}
      @media(max-width:900px){.frv-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}}
      .frv-bar{display:flex;gap:5px;flex-wrap:wrap;align-items:center;background:#f6f7fc;border:1px solid #e6e8f2;border-radius:10px;padding:6px 8px;margin-bottom:6px}
      .frv-bar select,.frv-bar input:not([type=checkbox]){padding:4px 28px 4px 10px!important;font-size:12.5px!important;min-height:0!important;height:32px!important}.frv-bar input:not([type=checkbox]){padding:4px 10px!important}
      .frv-bar .fv-btn{padding:5px 9px;font-size:12px}.frv-sep{width:1px;height:22px;background:#d6daec;margin:0 3px}
      .frv-selbar{background:#eef0fb}
      .frv-wrap{max-height:calc(100vh - 150px);overflow:auto}
      .frv-t{font-size:12px;width:100%;table-layout:auto}.frv-t th{position:sticky;top:0;background:#f6f7fc;z-index:1;font-size:10.5px;line-height:1.25;padding:6px 5px;white-space:nowrap}
      .frv-t th small{font-weight:500;text-transform:none;letter-spacing:0}
      .frv-t td{padding:4px 5px;vertical-align:middle;line-height:1.3}.frv-t td.c,.frv-t th.c{width:22px;padding-left:6px}
      .frv-t td.w{min-width:120px;max-width:200px;white-space:normal}.frv-t .s{font-size:11px;color:#6b7290;white-space:nowrap}.frv-t td.w .s{white-space:normal}
      .frv-t td.st{white-space:nowrap}.frv-t .fr-pill{font-size:10.5px;padding:1px 7px}
      .frv-t input.frv-in{width:62px!important;height:26px!important;min-height:0!important;padding:2px 5px!important;border:1px solid #d6daec;border-radius:7px!important;text-align:right;font-size:12px!important;background:#fff;box-shadow:none}
      .frv-t input.frv-in.rv{border-color:#d9b26b;background:#fffaf0}.frv-t input.frv-in.bad{border-color:#c0392b;background:#fdeceb}
      .frv-ic{display:inline-flex;gap:2px;margin-left:4px;vertical-align:middle}.frv-ic button{border:1px solid #e1e4f2;background:#fff;border-radius:7px;padding:1px 5px;font-size:12px;cursor:pointer;line-height:1.4}
      .frv-ic button[data-rem]:not(.on){border-color:transparent;background:transparent;filter:grayscale(1);opacity:.4}.frv-ic button[data-rem]:not(.on):hover{opacity:.8}
      .frv-ic button.on{border-color:#e0a020;background:#ffd76a;box-shadow:0 0 0 2px rgba(224,160,32,.25)}.frv-ic sup{font-size:10px;font-weight:800;color:#7a4e14;margin-left:1px}
      .frv-miss{cursor:pointer;border:0;margin-top:2px}.frv-miss:hover{filter:brightness(.92)}
      .frv-lock{background:#fff3df;border:1px solid #f0d3a4;color:#7a4e14;border-radius:10px;padding:7px 10px;margin-bottom:8px;font-size:12.5px}
      .frv-sum td,.frv-sum th{padding:6px 8px;font-size:13px}
      .frv-modal-wide{max-width:min(980px,96vw)!important;width:96vw}
      html.fh-dark .frv-kpi,html.fh-dark .frv-bar,html.fh-dark .frv-reg{background:#161c3a;border-color:#2a3260}html.fh-dark .frv-kpi b,html.fh-dark .frv-reg{color:#cdd3ff}
      html.fh-dark .frv-selbar{background:#1b2350}html.fh-dark .frv-t th{background:#1b2350}html.fh-dark .frv-in,html.fh-dark .frv-ic button{background:#10152e;color:#e6e9ff;border-color:#2f3870}
      html.fh-dark .frv-ic button.on{background:#7a5a10;border-color:#e0a020}html.fh-dark .frv-ic sup{color:#ffe7a8}
      html.fh-dark .frv-in.rv{background:#2a2410;border-color:#7a6430}html.fh-dark .frv-lock,html.fh-dark .frv-todo{background:#2a2410;border-color:#7a6430;color:#f3d9a8}
      html.fh-dark .frv-todo.ok{background:#12301f;border-color:#2c6b45;color:#bfe8cf}html.fh-dark .frv-chip{background:#10152e;color:#f3d9a8;border-color:#7a6430}
      html.fh-dark .frv-how{color:#b8bfe6}`;
    document.head.appendChild(st);
  }
  const wide = () => { const m = document.querySelector('#active-modal .modal'); if (m) m.classList.add('frv-modal-wide'); };

  async function call(fn, args) {
    const { data, error } = await sb.rpc(fn, args || {});
    if (error) { say(notReady(error) ? 'Please run migration_93.sql in Supabase first.' : em(error)); return { ok: false, error }; }
    return { ok: true, data };
  }
  const report = (d, verb) => {
    const w = (d && d.warnings) || [];
    say(`${(d && (d.saved != null ? d.saved : d.done)) || 0} ${verb}${w.length ? ', ' + w.length + ' not done' : ''}`);
    if (w.length) alert('Not done:\n' + w.slice(0, 40).map(x => (x.row ? 'Row ' + x.row + ': ' : '') + x.msg).join('\n') + (w.length > 40 ? `\n… and ${w.length - 40} more` : ''));
  };
  async function saveXlsx(sheets, file) {
    await ensureXLSX();
    const wb = XLSX.utils.book_new();
    sheets.forEach(([name, rows, head]) => {
      const ws = head ? XLSX.utils.aoa_to_sheet(head) : null;
      if (ws) XLSX.utils.sheet_add_json(ws, rows.length ? rows : [{ '': 'Nothing to show' }], { origin: head.length + 1 });
      XLSX.utils.book_append_sheet(wb, ws || XLSX.utils.json_to_sheet(rows.length ? rows : [{ '': 'Nothing to show' }]), name.slice(0, 31));
    });
    if (typeof fhSaveXlsx === 'function') return fhSaveXlsx(wb, file);
    XLSX.writeFile(wb, file);
  }

  // ---------------------------------------------------------------- figures of one row (with what is typed but not saved)
  function calc(r) {
    const e = RV.edits[r.person_id] || {};
    const off = r.official == null ? null : +r.official, tot = r.total == null ? null : +r.total;
    const dedS = e.hod != null ? e.hod : (r.hod_deduction_km == null ? '' : String(r.hod_deduction_km));
    const ded = isNum(dedS) ? +dedS : 0;
    const apr = off == null ? null : r1(off - ded);
    const finS = e.fin != null ? e.fin : (r.final_src === 'typed' || r.final_src === 'visits' ? String(r.final_km == null ? '' : r.final_km) : '');
    const rdS = e.rd != null ? e.rd : (r.final_src === 'auto' && r.review_ded_km != null ? String(r.review_ded_km) : '');
    let fin = null, rd = null;
    if (isNum(finS)) { fin = +finS; rd = apr == null ? null : r1(apr - fin); }
    else if (isNum(rdS)) { rd = +rdS; fin = apr == null ? null : r1(apr - rd); }
    else if (r.final_km != null && e.hod == null) { fin = +r.final_km; rd = r.review_ded_km == null ? null : +r.review_ded_km; }
    const auto = r.visits != null && r.visit_rate != null ? r1(r.visits * r.visit_rate) : null;
    const bad = { hod: off != null && (ded < 0 || ded > off), rd: rd != null && apr != null && isNum(rdS) && !isNum(finS) && (rd < 0 || rd > apr), fin: fin != null && tot != null && isNum(finS) && (fin < 0 || fin > tot) };
    return { off, tot, ded, dedS, apr, fin, rd, finS, rdS, auto, bad };
  }

  // ---------------------------------------------------------------- page
  async function page(main, ctx) {
    X = ctx; css();
    const today = X.pkToday(), cur = X.cycleStart(today);
    const cycles = [cur]; for (let i = 0; i < 4; i++) cycles.push(X.cycleStart(X.addDays(cycles[cycles.length - 1], -1)));
    if (!RV.cycle) RV.cycle = cycles[1];
    main.innerHTML = '<p class="fr-hint">Loading…</p>';
    const { data, error } = await sb.rpc('fr_review_list2', { p_cycle: RV.cycle });
    if (error) { main.innerHTML = `<div class="fr-card fr-empty">${notReady(error) ? NEED : h(em(error))}</div>`; return; }
    RV.data = data;
    const S = !!data.super, all = data.rows || [], cy = data.cycle_info || {};
    const hr = !!cy.hr_final, locked = !!cy.locked;
    const regions = [...new Map(all.filter(r => r.region_id).map(r => [r.region_id, r.region_name])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1])));
    const groups = [...new Map(all.filter(r => r.group_id).map(r => [r.group_id, r.group_name])).entries()];
    const rows = all.filter(r => (!RV.region || r.region_id === RV.region) && (!RV.group || r.group_id === RV.group) && (!RV.status || r.status === RV.status || (RV.status === 'approved' && r.status === 'submitted'))
      && (!RV.cat || (RV.cat === '-' ? !r.category : r.category === RV.cat))
      && (!RV.q || (r.full_name + ' ' + (r.employee_id || '') + ' ' + (r.bike_no || '') + ' ' + (r.city_label || '')).toLowerCase().includes(RV.q.toLowerCase())));
    const ids = new Set(all.map(r => r.person_id)); [...RV.sel].forEach(i => { if (!ids.has(i)) RV.sel.delete(i); });
    const canHod = all.some(r => r.rights && r.rights.edit);
    const hodOpen = (r) => r.rights && r.rights.edit && r.official != null && !hr && (S || (!locked && ['none', 'draft', 'sent_back'].includes(r.status)));
    const revOpen = (r) => S && r.official != null && !hr;
    const board = {}; all.forEach(r => { const k = r.region_name || '—'; const b = board[k] = board[k] || { n: 0 }; b[r.status === 'submitted' ? 'approved' : r.status] = (b[r.status === 'submitted' ? 'approved' : r.status] || 0) + 1; b.n++; });
    const T = { tot: 0, per: 0, off: 0, apr: 0, fin: 0 }; rows.forEach(r => { const c = calc(r); T.tot += c.tot || 0; T.per += +r.personal || 0; T.off += c.off || 0; T.apr += c.apr || 0; T.fin += c.fin || 0; });
    const nEdits = Object.keys(RV.edits).length;
    let todo = []; try { const t = await sb.rpc('fr_review_todo_list'); if (!t.error) todo = t.data || []; } catch (_e) {}
    RV.todo = todo;
    const remN = (r) => { const e = RV.edits[r.person_id] || {}; return ((e.rem != null ? e.rem : r.remark) ? 1 : 0) + ((e.rrem != null ? e.rrem : r.review_remark) ? 1 : 0) + (r.back_comment ? 1 : 0); };
    const todoBy = {}; todo.forEach(t => { const k = t.cycle + '|' + t.status; (todoBy[k] = todoBy[k] || { cycle: t.cycle, status: t.status, why: t.why, n: 0, regions: new Set() }).n++; todoBy[k].regions.add(t.region || '—'); });
    main.innerHTML = `
      <details class="frv-how"><summary>ⓘ How the figures are worked out — cycle ${h(X.cycLabel(RV.cycle))}</summary><p><b>Total</b> = Official + Personal. <b>Personal</b> = overnight KM (one day's Closing → next day's Opening). <b>Approved by HOD</b> = Official − HOD deduction. <b>Approved after review</b> = Approved by HOD − deduction after review (or typed by the Super Admin, or visits × per-visit KM) — never more than Total. <b>Amount</b> = Approved after review × fuel price per KM.</p></details>
      ${todo.length ? `<div class="frv-todo"><b>🔔 ${todo.length} waiting for you</b>${Object.values(todoBy).map(g => `<button class="frv-chip" type="button" data-todo="${h(g.cycle)}|${h(g.status)}">${g.n} × ${h(g.why)} · ${h(X.cycLabel(g.cycle))} · ${h([...g.regions].join(', '))} →</button>`).join('')}</div>`
        : `<div class="frv-todo ok">✓ Nothing is waiting for you. (The number on the menu shows only work that needs you.)</div>`}
      ${hr ? `<div class="frv-lock">📄 <b>Final Sheet for HR is closed</b>${cy.hr_final_at ? ' on ' + h(new Date(cy.hr_final_at).toLocaleString('en-GB')) : ''}${cy.hr_final_by_name ? ' by ' + h(cy.hr_final_by_name) : ''} (version ${h(cy.hr_version)}). Nothing can change until the Super Admin reopens it with a reason.</div>`
        : locked ? `<div class="frv-lock">🔒 <b>This cycle is locked</b>${cy.pushed_at ? ` — pushed to Fuel Trends on ${h(new Date(cy.pushed_at).toLocaleString('en-GB'))} (${h(cy.pushed_rows)} rows)` : ''}. ${S ? 'You can still change figures (a reason is asked) and push again.' : 'Only the Super Admin can change it now.'}</div>` : ''}
      <div class="frv-regs">${Object.keys(board).sort().map(k => { const b = board[k], id = (regions.find(x => x[1] === k) || [])[0] || ''; return `<button class="frv-reg${RV.region && RV.region === id ? ' on' : ''}" type="button" data-reg="${h(id)}"><b>${h(k)}</b> <span>${b.n}</span>${b.final ? `<i class="g">${b.final} final</i>` : ''}${b.approved ? `<i class="o">${b.approved} by HOD</i>` : ''}${b.draft ? `<i>${b.draft} saved</i>` : ''}${b.sent_back ? `<i class="r">${b.sent_back} sent back</i>` : ''}${b.none ? `<i class="x">${b.none} not started</i>` : ''}</button>`; }).join('') || '<span class="fr-hint">Nobody in your regions for this cycle.</span>'}</div>
      <div class="frv-kpis"><div class="frv-kpi"><b>${num(T.tot)}</b><span>Total KM</span></div><div class="frv-kpi"><b>${num(T.per)}</b><span>Personal KM</span></div><div class="frv-kpi"><b>${num(T.off)}</b><span>Official KM</span></div>
        <div class="frv-kpi"><b>${num(T.apr)}</b><span>Approved by HOD</span></div><div class="frv-kpi"><b>${num(T.fin)}</b><span>Approved after review</span></div><div class="frv-kpi"><b>${rows.length}</b><span>People shown</span></div></div>
      <div class="frv-bar">
        <select id="rv-c">${cycles.map(c => `<option value="${c}"${c === RV.cycle ? ' selected' : ''}>${h(X.cycLabel(c))}${c === cur ? ' (running)' : ''}</option>`).join('')}</select>
        <select id="rv-r"><option value="">All regions</option>${regions.map(([id, n]) => `<option value="${h(id)}"${id === RV.region ? ' selected' : ''}>${h(n)}</option>`).join('')}</select>
        <select id="rv-g"><option value="">All groups</option>${groups.map(([id, n]) => `<option value="${h(id)}"${id === RV.group ? ' selected' : ''}>${h(n)}</option>`).join('')}</select>
        <select id="rv-k"><option value="">Fleet + CRM</option>${['Fleet', 'CRM'].map(k => `<option${RV.cat === k ? ' selected' : ''}>${k}</option>`).join('')}<option value="-"${RV.cat === '-' ? ' selected' : ''}>No category</option></select>
        <select id="rv-s"><option value="">Any status</option>${['none', 'draft', 'sent_back', 'approved', 'final'].map(k => `<option value="${k}"${RV.status === k ? ' selected' : ''}>${ST[k][1]}</option>`).join('')}</select>
        <input id="rv-q" placeholder="Search name / ID / bike / city" value="${h(RV.q)}">
        <span style="flex:1"></span>
        <button class="fv-btn ghost" id="rv-mall" type="button" title="Missing days of the people shown (or ticked)">⬇ Missing days</button>
        <button class="fv-btn ghost" id="rv-xl" type="button">⬇ Excel</button>
        ${S ? `<span class="frv-sep"></span><button class="fv-btn ghost" id="v-up" type="button" title="Visits per person (Excel / CSV)">⬆ Visits</button><button class="fv-btn ghost" id="v-rd" type="button" title="Missing daily readings of many riders (Excel)">⬆ Readings</button><button class="fv-btn ghost" id="v-rates" type="button">⚙ Per-visit KM</button>
          <button class="fv-btn ghost" id="v-push" type="button"${hr ? ' disabled' : ''}>⛽ Push to Trends</button><button class="fv-btn ghost" id="v-lock" type="button"${hr ? ' disabled' : ''}>${locked ? '🔓 Unlock' : '🔒 Lock'}</button><button class="fv-btn ghost" id="v-hr" type="button">📄 HR sheet${hr ? ' ✓' : ''}</button>` : ''}
      </div>
      <div class="frv-bar frv-selbar">
        <label style="display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" id="rv-all"> All shown</label><b id="rv-n" style="font-size:12.5px">${RV.sel.size} selected</b>
        ${canHod && !hr ? `<button class="fv-btn ghost" id="rv-fill" type="button" title="The same HOD deduction for every selected person">Same HOD deduction</button>` : ''}
        ${S && !hr ? `<button class="fv-btn ghost" id="rv-fill2" type="button">Same review deduction</button><button class="fv-btn ghost" id="rv-vis" type="button" title="Approved after review = visits × per-visit KM (never more than Approved by HOD)">🧮 Visits × KM</button><button class="fv-btn ghost" id="rv-cat" type="button">Fleet / CRM</button>` : ''}
        <span style="flex:1"></span>
        ${canHod && !hr ? `<button class="fv-btn" id="rv-save" type="button">💾 Save${nEdits ? ' (' + nEdits + ')' : ''}</button>` : ''}
        ${canHod && !hr ? `<button class="fv-btn" id="rv-ok" type="button" style="background:#2e7d4f" title="HOD step: sends the selected people to the Super Admin for review">✓ Approve</button>` : ''}
        ${S && !hr ? `<button class="fv-btn" id="rv-fin" type="button" style="background:#1E2A6E">★ Final</button><button class="fv-btn ghost" id="rv-back" type="button" style="color:#c0392b">↩ Send back</button>` : ''}
      </div>
      <div class="fr-wrap frv-wrap"><table class="fv-table frv-t"><thead><tr><th class="c"></th><th>Rider</th><th>HOD · Bike</th><th class="fr-n">Opening<br>Closing</th><th class="fr-n" title="Total = Official + Personal (overnight)">KM<br><small>personal · official</small></th><th class="fr-n">Days</th><th class="fr-n">Visits</th>
        <th class="fr-n">HOD<br>deduction</th><th class="fr-n">Approved<br>by HOD</th>${S ? '<th class="fr-n">Review<br>deduction</th>' : ''}<th class="fr-n">Approved<br>after review</th><th>Status</th></tr></thead><tbody>
      ${rows.slice(0, 1500).map(r => { const c = calc(r), ho = hodOpen(r), ro = revOpen(r), rn = remN(r); return `<tr data-p="${h(r.person_id)}">
        <td class="c"><input type="checkbox" data-sel="${h(r.person_id)}"${RV.sel.has(r.person_id) ? ' checked' : ''}></td>
        <td class="w"><b>${h(r.full_name)}</b>${r.category ? ` <span class="fr-pill ${r.category === 'Fleet' ? '' : 'g'}">${h(r.category)}</span>` : ''}<div class="s">${h(r.employee_id || '')} · ${h(r.region_label || '–')}${r.city_label ? ' · ' + h(r.city_label) : ''}</div></td>
        <td class="w">${h(r.hod_name || '–')}<div class="s">${r.bike_no ? '🏍 ' + h(r.bike_no) : '<span style="color:#c0392b">no bike no</span>'}</div></td>
        <td class="fr-n">${num(r.opening) || '–'}<div class="s">${num(r.closing) || '–'}</div></td>
        <td class="fr-n">${r.official == null ? '<span class="fr-pill r">no readings</span>' : `<b>${num(c.tot)}</b><div class="s">${r.source === 'monthly' ? 'monthly' : num(r.personal)} · ${num(r.official)}</div>`}</td>
        <td class="fr-n">${r.source === 'monthly' ? '–' : `${h(r.days_full)}${r.days_missing ? `<div><button class="fr-pill r frv-miss" data-miss="${h(r.person_id)}" type="button" title="Show the dates">${h(r.days_missing)} missing</button></div>` : ''}`}</td>
        <td class="fr-n">${r.visits == null ? '–' : num(r.visits)}${r.visit_rate != null ? `<div class="s" title="per-visit KM">×${num(r.visit_rate)}${r.visits != null ? '=' + num(c.auto) : ''}</div>` : ''}</td>
        <td class="fr-n">${ho ? `<input class="frv-in${c.bad.hod ? ' bad' : ''}" type="number" min="0" step="0.1" data-hod="${h(r.person_id)}" value="${h(c.dedS)}" placeholder="0">` : num(r.hod_deduction_km)}</td>
        <td class="fr-n"><b data-apr="${h(r.person_id)}">${num(c.apr)}</b></td>
        ${S ? `<td class="fr-n">${ro ? `<input class="frv-in rv${c.bad.rd ? ' bad' : ''}" type="number" min="0" step="0.1" data-rd="${h(r.person_id)}" value="${h(isNum(c.finS) ? '' : c.rdS)}" placeholder="${h(c.rd == null ? '0' : c.rd)}">` : num(c.rd)}</td>` : ''}
        <td class="fr-n">${ro ? `<input class="frv-in rv${c.bad.fin ? ' bad' : ''}" type="number" min="0" step="0.1" data-fin="${h(r.person_id)}" value="${h(c.finS)}" placeholder="${h(c.fin == null ? (c.apr == null ? '' : c.apr) : c.fin)}" title="Type only to set it yourself (max ${h(num(c.tot))} = total)">${r.final_src === 'visits' ? '<div class="s">from visits</div>' : r.final_src === 'typed' ? '<div class="s">typed</div>' : ''}` : `<b>${r.status === 'final' || S ? num(r.final_km) : ''}</b>`}</td>
        <td class="st"><span class="fr-pill ${ST[r.status][0]}" title="${h(r.back_comment ? 'Sent back: ' + r.back_comment : '')}">${h(S || r.status !== 'approved' ? ST2[r.status] : 'With Super Admin')}</span>
          <span class="frv-ic"><button type="button" data-rem="${h(r.person_id)}" class="${rn ? 'on' : ''}" title="Remarks${rn ? ' (' + rn + ')' : ''}">💬${rn ? '<sup>' + rn + '</sup>' : ''}</button>${S ? `<button type="button" data-info="${h(r.person_id)}" title="Category, bike no, HOD, region, city">✎</button>` : ''}</span>
          ${r.status === 'final' && r.reviewed_by_name ? `<div class="s">by ${h(r.reviewed_by_name)}</div>` : (r.submitted_by_name && (r.status === 'approved' || r.status === 'submitted') ? `<div class="s">by ${h(r.submitted_by_name)}</div>` : '')}</td></tr>`; }).join('') || `<tr><td colspan="${S ? 12 : 11}" class="fr-empty">Nobody matches.</td></tr>`}
      </tbody></table></div>
      ${rows.length > 1500 ? `<p class="fr-hint">Showing 1500 of ${rows.length}. Use the filters.</p>` : ''}
      ${nEdits ? `<p class="fr-hint" style="color:#a0672b">You have ${nEdits} unsaved change(s) — press Save.</p>` : ''}`;
    wire(main, { S, all, rows, cy, hr, locked, hodOpen, revOpen });
  }

  function wire(main, P) {
    const { S, all, rows, cy, hr, locked } = P;
    const redraw = () => page(main, X);
    const find = (id) => all.find(x => x.person_id === id);
    const keepEdits = () => {
      const put = (attr, key, base) => main.querySelectorAll(`[data-${attr}]`).forEach(i => { const id = i.dataset[attr], r = find(id); const v = i.value.trim(); if (v !== base(r)) (RV.edits[id] = RV.edits[id] || {})[key] = v; else if (RV.edits[id]) { delete RV.edits[id][key]; if (!Object.keys(RV.edits[id]).length) delete RV.edits[id]; } });
      put('hod', 'hod', r => r.hod_deduction_km == null ? '' : String(r.hod_deduction_km));
      put('rd', 'rd', r => r.final_src === 'auto' && r.review_ded_km != null ? String(r.review_ded_km) : '');
      put('fin', 'fin', r => (r.final_src === 'typed' || r.final_src === 'visits') && r.final_km != null ? String(r.final_km) : '');
    };
    const leave = (fn) => () => { keepEdits(); fn(); redraw(); };
    main.querySelector('#rv-c').onchange = (e) => { keepEdits(); if (Object.keys(RV.edits).length && !confirm('You have unsaved changes. Change cycle anyway?')) { e.target.value = RV.cycle; return; } RV.edits = {}; RV.sel.clear(); RV.cycle = e.target.value; redraw(); };
    main.querySelector('#rv-r').onchange = (e) => leave(() => { RV.region = e.target.value; })();
    main.querySelector('#rv-g').onchange = (e) => leave(() => { RV.group = e.target.value; })();
    main.querySelector('#rv-k').onchange = (e) => leave(() => { RV.cat = e.target.value; })();
    main.querySelector('#rv-s').onchange = (e) => leave(() => { RV.status = e.target.value; })();
    let tq; main.querySelector('#rv-q').oninput = (e) => { clearTimeout(tq); tq = setTimeout(leave(() => { RV.q = e.target.value; }), 450); };
    // live figures while typing
    const live = (id) => {
      keepEdits(); const r = find(id), c = calc(r), tr = main.querySelector(`tr[data-p="${id}"]`); if (!tr) return;
      const a = tr.querySelector('[data-apr]'); if (a) a.textContent = num(c.apr);
      const rd = tr.querySelector('[data-rd]'), fin = tr.querySelector('[data-fin]'), hod = tr.querySelector('[data-hod]');
      if (rd) { rd.placeholder = c.rd == null ? '0' : String(c.rd); rd.classList.toggle('bad', !!c.bad.rd); }
      if (fin) { fin.placeholder = c.fin == null ? (c.apr == null ? '' : String(c.apr)) : String(c.fin); fin.classList.toggle('bad', !!c.bad.fin); }
      if (hod) hod.classList.toggle('bad', !!c.bad.hod);
    };
    main.querySelectorAll('[data-hod],[data-rd],[data-fin]').forEach(i => i.oninput = () => {
      const id = i.dataset.hod || i.dataset.rd || i.dataset.fin, tr = main.querySelector(`tr[data-p="${id}"]`);
      if (i.dataset.fin != null && i.value.trim() !== '') { const o = tr.querySelector('[data-rd]'); if (o) o.value = ''; }
      if (i.dataset.rd != null && i.value.trim() !== '') { const o = tr.querySelector('[data-fin]'); if (o) o.value = ''; }
      live(id);
    });
    const n = main.querySelector('#rv-n'), upd = () => { n.textContent = RV.sel.size + ' selected'; };
    main.querySelectorAll('[data-sel]').forEach(c => c.onchange = () => { c.checked ? RV.sel.add(c.dataset.sel) : RV.sel.delete(c.dataset.sel); upd(); });
    main.querySelector('#rv-all').onchange = (e) => { main.querySelectorAll('[data-sel]').forEach(c => { c.checked = e.target.checked; c.checked ? RV.sel.add(c.dataset.sel) : RV.sel.delete(c.dataset.sel); }); upd(); };
    main.querySelectorAll('[data-miss]').forEach(b => b.onclick = () => missingModal([find(b.dataset.miss)]));
    main.querySelector('#rv-mall').onclick = () => { const list = (RV.sel.size ? rows.filter(r => RV.sel.has(r.person_id)) : rows).filter(r => r.days_missing > 0); if (!list.length) { say('No missing days for the people shown'); return; } missingModal(list); };
    main.querySelector('#rv-xl').onclick = () => download(rows, false);
    main.querySelectorAll('[data-info]').forEach(b => b.onclick = () => infoModal(find(b.dataset.info), redraw));
    main.querySelectorAll('[data-reg]').forEach(b => b.onclick = leave(() => { RV.region = RV.region === b.dataset.reg ? '' : b.dataset.reg; }));
    main.querySelectorAll('[data-todo]').forEach(b => b.onclick = () => { const [cyc, st] = b.dataset.todo.split('|'); keepEdits(); if (cyc !== RV.cycle && Object.keys(RV.edits).length && !confirm('You have unsaved changes. Open that cycle anyway?')) return; if (cyc !== RV.cycle) { RV.edits = {}; RV.sel.clear(); } RV.cycle = cyc; RV.status = st === 'submitted' ? 'approved' : st; RV.region = ''; redraw(); });
    main.querySelectorAll('[data-rem]').forEach(b => b.onclick = () => { keepEdits(); remarkModal(find(b.dataset.rem)); });
    const remarkModal = (r) => {
      const e = RV.edits[r.person_id] || {}, ho = P.hodOpen(r), ro = P.revOpen(r);
      const hv = e.rem != null ? e.rem : (r.remark || ''), rv = e.rrem != null ? e.rrem : (r.review_remark || '');
      closeAll();
      openModal(`<h2>💬 Remarks — ${h(r.full_name)}</h2>
        ${r.back_comment ? `<div class="frv-lock" style="margin-top:8px">↩ <b>Sent back:</b> ${h(r.back_comment)}</div>` : ''}
        <div class="fr-f" style="margin:10px 0"><label>HOD remark</label>${ho ? `<textarea id="rm-h" rows="3" style="width:100%">${h(hv)}</textarea>` : `<p>${h(hv || '—')}</p>`}</div>
        ${S || rv ? `<div class="fr-f" style="margin:10px 0"><label>Review remark (Super Admin)</label>${ro ? `<textarea id="rm-r" rows="3" style="width:100%">${h(rv)}</textarea>` : `<p>${h(rv || '—')}</p>`}</div>` : ''}
        ${ho || ro ? '<button class="btn-primary" id="rm-s" type="button">Save remarks</button>' : ''}`);
      const sv = document.getElementById('rm-s');
      if (sv) sv.onclick = async () => {
        const ed = RV.edits[r.person_id] = RV.edits[r.person_id] || {};
        const a = document.getElementById('rm-h'), b2 = document.getElementById('rm-r');
        if (a) ed.rem = a.value.trim(); if (b2) ed.rrem = b2.value.trim();
        closeAll(); const res = await save(); if (res) { if (res.saved) say('Remarks saved'); redraw(); }
      };
    };

    // ---- save
    const save = async () => {
      keepEdits();
      const ids = Object.keys(RV.edits);
      if (!ids.length) return { saved: 0, ids: [] };
      const list = ids.map(id => {
        const e = RV.edits[id], r = find(id), o = { person_id: id };
        if (e.hod != null) o.hod_deduction = e.hod;
        if (e.rem != null) o.remark = e.rem;
        if (S && (e.rd != null || e.fin != null)) { const c = calc(r); if (isNum(c.finS)) o.final_km = c.finS; else o.review_deduction = c.rdS; }
        if (S && e.rrem != null) { o.review_remark = e.rrem; if (o.final_km == null && o.review_deduction == null) { const c = calc(r); if (isNum(c.finS)) o.final_km = c.finS; else o.review_deduction = c.rdS; } }
        return o;
      });
      let reason = null;
      if (locked && S) { reason = prompt('This cycle is locked. Why are you changing it? (kept in the log)', ''); if (!reason || !reason.trim()) return null; }
      const res = await call('fr_review_save2', { p_cycle: RV.cycle, p_rows: list, p_reason: reason });
      if (!res.ok) return null;
      const bad = new Set(((res.data && res.data.warnings) || []).map(w => w.row && list[w.row - 1] && list[w.row - 1].person_id).filter(Boolean));
      ids.forEach(id => { if (!bad.has(id)) delete RV.edits[id]; });
      if ((res.data.warnings || []).length) report(res.data, 'saved');
      return { saved: res.data.saved, ids: ids.filter(id => !bad.has(id)) };
    };
    const b = (id) => main.querySelector('#' + id);
    if (b('rv-save')) b('rv-save').onclick = async () => {
      const res = await save(); if (!res) return;
      if (res.saved) say(res.saved + ' saved');
      // HOD summary pop-up: everyone he can still approve (blank = 0) with his deduction, then Approve
      const d = await sb.rpc('fr_review_list2', { p_cycle: RV.cycle }); if (d.error) { redraw(); return; }
      RV.data = d.data; const fresh = d.data.rows || [];
      // HOD: everyone shown that he can still approve (not touched = blank = 0). Super Admin: only what is saved and not approved yet.
      const shown = new Set(rows.map(r => r.person_id)), justSaved = new Set(res.ids || []);
      const open = fresh.filter(r => shown.has(r.person_id) && r.rights && r.rights.edit && r.official != null && (S ? (r.claim_id && ['draft', 'sent_back'].includes(r.status) && (justSaved.has(r.person_id) || r.status === 'draft')) : ['none', 'draft', 'sent_back'].includes(r.status)));
      if (!open.length) { redraw(); return; }
      summaryModal(open, redraw);
    };
    if (b('rv-fill')) b('rv-fill').onclick = () => {
      if (!RV.sel.size) { say('Tick the people first'); return; }
      const v = prompt(`HOD deduction (KM) for the ${RV.sel.size} selected people:`, '0'); if (v === null || !isNum(v)) return;
      keepEdits(); RV.sel.forEach(id => { const r = find(id); if (r && P.hodOpen(r)) (RV.edits[id] = RV.edits[id] || {}).hod = v.trim(); }); redraw();
    };
    if (b('rv-fill2')) b('rv-fill2').onclick = () => {
      if (!RV.sel.size) { say('Tick the people first'); return; }
      const v = prompt(`Deduction after review (KM) for the ${RV.sel.size} selected people:`, '0'); if (v === null || !isNum(v)) return;
      keepEdits(); RV.sel.forEach(id => { const r = find(id); if (r && P.revOpen(r)) { const e = RV.edits[id] = RV.edits[id] || {}; e.rd = v.trim(); e.fin = ''; } }); redraw();
    };
    if (b('rv-vis')) b('rv-vis').onclick = async () => {
      const list = RV.sel.size ? [...RV.sel] : rows.map(r => r.person_id);
      if (!confirm(`Set "Approved after review" = visits × per-visit KM for ${RV.sel.size ? RV.sel.size + ' selected' : 'all ' + list.length + ' shown'} people?\n\nIt is never more than Approved by HOD. You can still change any figure afterwards. People without visits or without a per-visit KM are skipped.`)) return;
      if (Object.keys(RV.edits).length && !(await save())) return;
      const res = await call('fr_apply_visit_km', { p_cycle: RV.cycle, p_person_ids: list }); if (res.ok) { report(res.data, 'filled from visits'); redraw(); }
    };
    if (b('rv-cat')) b('rv-cat').onclick = async () => {
      if (!RV.sel.size) { say('Tick the people first'); return; }
      const v = prompt(`Category for the ${RV.sel.size} selected people — type Fleet or CRM (leave empty to clear):`, 'Fleet'); if (v === null) return;
      const k = v.trim().toLowerCase() === 'crm' ? 'CRM' : v.trim().toLowerCase() === 'fleet' ? 'Fleet' : v.trim() === '' ? '' : null;
      if (k === null) { say('Please type Fleet or CRM'); return; }
      const res = await call('fr_info_category', { p_person_ids: [...RV.sel], p_category: k }); if (res.ok) { say(res.data + ' updated'); redraw(); }
    };
    const act = async (action, verb, list) => {
      list = list || [...RV.sel];
      if (!list.length) { say('Tick the people first'); return false; }
      let comment = null;
      if (action === 'send_back') { comment = prompt(`Why are these ${list.length} sent back? (the HOD will see this)`, ''); if (!comment || !comment.trim()) return false; }
      if (Object.keys(RV.edits).length) { if (!(await save())) return false; }
      const res = await call('fr_review_act2', { p_cycle: RV.cycle, p_person_ids: list, p_action: action, p_comment: comment });
      if (!res.ok) return false;
      report(res.data, verb); RV.sel.clear(); if (window.frTodoBadge) frTodoBadge(true);
      return true;
    };
    if (b('rv-ok')) b('rv-ok').onclick = async () => { if (!RV.sel.size) { say('Tick the people first'); return; } if (!confirm(`Approve ${RV.sel.size} selected?\n\nThey go to the Super Admin for the final review. Blank HOD deduction = 0.`)) return; if (await act('approve', 'approved')) redraw(); };
    if (b('rv-fin')) b('rv-fin').onclick = async () => {
      if (!RV.sel.size) { say('Tick the people first'); return; }
      const sel = [...RV.sel].map(find).filter(Boolean), noDed = sel.filter(r => r.final_km == null && !(RV.edits[r.person_id] || {}).rd && !(RV.edits[r.person_id] || {}).fin);
      if (!confirm(`Make ${sel.length} selected final?${noDed.length ? `\n\n${noDed.length} of them have no review deduction — their final = Approved by HOD.` : ''}`)) return;
      if (await act('final', 'made final')) redraw();
    };
    if (b('rv-back')) b('rv-back').onclick = async () => { if (await act('send_back', 'sent back')) redraw(); };
    window.__frvAct = act;
    // ---- cycle tools
    if (b('v-up')) b('v-up').onclick = () => visitsModal(redraw);
    if (b('v-rates')) b('v-rates').onclick = () => { if (X.openSettingsTab) X.openSettingsTab('vrate'); };
    if (b('v-push')) b('v-push').onclick = () => pushModal(all, cy, redraw);
    if (b('v-lock')) b('v-lock').onclick = async () => {
      let reason = null;
      if (locked) { reason = prompt('Why are you unlocking this cycle? (kept in the log)', ''); if (!reason || !reason.trim()) return; }
      else if (!confirm('Lock this cycle?\n\nHODs can no longer change it. You can still change figures (with a reason) and push again.')) return;
      const res = await call('fr_cycle_set', { p_cycle: RV.cycle, p_what: 'lock', p_on: !locked, p_reason: reason }); if (res.ok) { say(locked ? 'Unlocked' : 'Locked'); redraw(); }
    };
    if (b('v-hr')) b('v-hr').onclick = () => hrModal(all, cy, redraw);
    if (b('v-rd')) b('v-rd').onclick = () => readingsModal(redraw);
  }

  // ---------------------------------------------------------------- HOD summary after Save
  function summaryModal(open, redraw) {
    closeAll();
    const t = { off: 0, ded: 0, apr: 0 }; open.forEach(r => { t.off += +r.official || 0; t.ded += +r.hod_deduction_km || 0; t.apr += r.claim_id ? +r.approved_km || 0 : +r.official || 0; });
    openModal(`<h2>Check before you approve</h2><p class="hint">${open.length} ${open.length === 1 ? 'person is' : 'people are'} saved but not approved yet. Blank HOD deduction = 0. If something is missing or extra, close this, fix it and press Save again.</p>
      <div class="fr-wrap" style="max-height:52vh"><table class="fv-table frv-sum"><thead><tr><th><input type="checkbox" id="sm-all" checked></th><th>Name</th><th>Region</th><th class="fr-n">Total</th><th class="fr-n">Personal</th><th class="fr-n">Official</th><th class="fr-n">HOD deduction</th><th class="fr-n">Approved by HOD</th><th>Remark</th></tr></thead><tbody>
      ${open.map(r => `<tr><td><input type="checkbox" data-sm="${h(r.person_id)}" checked></td><td>${h(r.full_name)}<div class="fr-hint" style="margin:0">${h(r.employee_id || '')}</div></td><td>${h(r.region_label || '')}</td><td class="fr-n">${num(r.total)}</td><td class="fr-n">${num(r.personal)}</td><td class="fr-n">${num(r.official)}</td><td class="fr-n"><b>${num(r.hod_deduction_km || 0)}</b>${r.claim_id ? '' : ' <span class="fr-hint">(blank)</span>'}</td><td class="fr-n"><b>${num(r.claim_id ? r.approved_km : r.official)}</b></td><td>${h(r.remark || '')}</td></tr>`).join('')}
      <tr><td></td><td colspan="4"><b>Total</b></td><td class="fr-n"><b>${num(t.off)}</b></td><td class="fr-n"><b>${num(t.ded)}</b></td><td class="fr-n"><b>${num(t.apr)}</b></td><td></td></tr></tbody></table></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn-primary" id="sm-ok" type="button" style="background:#2e7d4f">✓ Approve & send for review</button><button class="btn outline" id="sm-x" type="button">Close — keep as saved</button></div>`);
    wide();
    const boxes = () => [...document.querySelectorAll('[data-sm]')];
    document.getElementById('sm-all').onchange = (e) => boxes().forEach(c => { c.checked = e.target.checked; });
    document.getElementById('sm-x').onclick = () => { closeAll(); redraw(); };
    document.getElementById('sm-ok').onclick = async () => {
      const ids = boxes().filter(c => c.checked).map(c => c.dataset.sm); if (!ids.length) { say('Tick at least one'); return; }
      // blanks (never saved) are saved as 0 first
      const blank = open.filter(r => !r.claim_id && ids.includes(r.person_id)).map(r => ({ person_id: r.person_id, hod_deduction: '' }));
      if (blank.length) { const s0 = await call('fr_review_save2', { p_cycle: RV.cycle, p_rows: blank, p_reason: null }); if (!s0.ok) return; if ((s0.data.warnings || []).length) report(s0.data, 'saved'); }
      const res = await call('fr_review_act2', { p_cycle: RV.cycle, p_person_ids: ids, p_action: 'approve', p_comment: null });
      if (!res.ok) return; closeAll(); report(res.data, 'approved — sent for review'); if (window.frTodoBadge) frTodoBadge(true); redraw();
    };
  }

  // ---------------------------------------------------------------- missing days pop-up + download
  async function missingModal(list) {
    const ids = list.map(r => r.person_id);
    const res = await call('fr_missing_days', { p_cycle: RV.cycle, p_person_ids: ids }); if (!res.ok) return;
    const days = res.data || [];
    const fmt = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
    const by = {}; days.forEach(d => { (by[d.person_id] = by[d.person_id] || { name: d.name, emp: d.employee_id, region: d.region, days: [] }).days.push(d); });
    closeAll();
    openModal(`<h2>Missing days${list.length === 1 ? ' — ' + h(list[0].full_name) : ''}</h2><p class="hint">Cycle ${h(X.cycLabel(RV.cycle))}, up to yesterday. ${days.length} missing day(s) for ${Object.keys(by).length} ${Object.keys(by).length === 1 ? 'person' : 'people'}.</p>
      <div style="max-height:56vh;overflow:auto">${Object.keys(by).map(pid => { const p = by[pid]; return `<div class="fr-card" style="padding:10px 12px;margin-bottom:8px"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1">${h(p.name)} <span class="fr-hint">${h(p.emp || '')} · ${h(p.region || '')}</span></b><span class="fr-pill r">${p.days.length}</span>${list.length > 1 ? `<button class="fv-btn ghost" data-one="${h(pid)}" type="button">⬇</button>` : ''}</div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">${p.days.map(d => `<span class="fr-pill ${d.what === 'No reading' ? 'x' : 'o'}" title="${h(d.what)}">${h(fmt(d.day))}${d.what !== 'No reading' ? ' · ' + h(d.what.replace('No ', 'no ')) : ''}</span>`).join('')}</div></div>`; }).join('') || '<p class="fr-empty">No missing days.</p>'}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn-primary" id="md-x" type="button">⬇ Download ${list.length === 1 ? '' : 'all '}(Excel)</button></div>${(RV.data || {}).super ? '<p class="fr-hint">The file has empty Opening / Closing columns: fill them and upload with <b>⬆ Readings</b>.</p>' : ''}`);
    const rowsFor = (pids) => days.filter(d => !pids || pids.includes(d.person_id)).map(d => ({ 'Employee ID': d.employee_id || '', Name: d.name, Region: d.region || '', Date: d.day, Day: new Date(d.day + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long' }), Missing: d.what, Opening: '', Closing: '' }));
    document.getElementById('md-x').onclick = () => saveXlsx([['Missing days', rowsFor(null)]], `fuel-missing-days-${list.length === 1 ? (list[0].employee_id || 'rider') + '-' : ''}${RV.cycle}.xlsx`);
    document.querySelectorAll('[data-one]').forEach(b => b.onclick = () => saveXlsx([['Missing days', rowsFor([b.dataset.one])]], `fuel-missing-days-${by[b.dataset.one].emp || 'rider'}-${RV.cycle}.xlsx`));
  }

  // ---------------------------------------------------------------- Excel of the review (and the HR sheet)
  function sheetRows(rows, hr) {
    const cy = (RV.data && RV.data.cycle_info) || {}, price = cy.fuel_price;
    return rows.map(r => {
      const kmpl = +r.km_per_litre || 40, fin = r.final_km == null ? null : +r.final_km;
      const o = { 'Employee ID': r.employee_id || '', Name: r.full_name, Category: r.category || '', Group: r.group_name || '', Region: r.region_label || '', 'City / Sub-region': r.city_label || '', 'HOD / RM': r.hod_name || '', 'Bike no': r.bike_no || '',
        Opening: r.opening == null ? '' : +r.opening, Closing: r.closing == null ? '' : +r.closing, 'Total KM': r.total == null ? '' : +r.total, 'Personal (overnight) KM': r.source === 'monthly' ? '' : +r.personal || 0, 'Official KM': r.official == null ? '' : +r.official,
        'Days complete': r.source === 'monthly' ? 'monthly' : r.days_full, 'Days missing': r.source === 'monthly' ? '' : r.days_missing, Visits: r.visits == null ? '' : +r.visits, 'Per-visit KM': r.visit_rate == null ? '' : +r.visit_rate,
        'HOD deduction': r.hod_deduction_km == null ? '' : +r.hod_deduction_km, 'Approved by HOD': r.approved_km == null ? '' : +r.approved_km, 'Deduction after review': r.review_ded_km == null ? '' : +r.review_ded_km, 'Approved after review': fin == null ? '' : fin };
      if (hr) Object.assign(o, { 'KM per litre': kmpl, Litres: r.liters != null ? +r.liters : (fin == null ? '' : Math.round(fin / kmpl * 100) / 100), 'Fuel price per KM (Rs)': price == null ? '' : +price, 'Amount (Rs)': r.amount != null ? +r.amount : (fin == null || price == null ? '' : Math.round(fin * price)) });
      return Object.assign(o, { 'HOD remark': r.remark || '', 'Review remark': r.review_remark || '', Status: ST[r.status][1] });
    });
  }
  function download(rows) { return saveXlsx([['Month-end review', sheetRows(rows, false)]], `fuel-review-${RV.cycle}.xlsx`); }

  // ---------------------------------------------------------------- Super Admin: per-person details
  function infoModal(r, redraw) {
    closeAll();
    openModal(`<h2>Details — ${h(r.full_name)}</h2><p class="hint">Empty boxes use the roster / fuel list (shown in grey). Every change is logged.</p>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Category (Home Sampling)</label><select id="i-c"><option value="">—</option>${['Fleet', 'CRM'].map(k => `<option${r.category === k ? ' selected' : ''}>${k}</option>`).join('')}</select><p class="fr-hint">Only shown in the month-end review, not in Fuel Trends.</p></div>
      <div class="fr-f" style="margin:8px 0"><label>Bike no</label><input id="i-b" placeholder="${h(r.bike_no || '')}"></div></div>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>HOD / RM name</label><input id="i-h" placeholder="${h(r.hod_name || '')}"></div>
      <div class="fr-f" style="margin:8px 0"><label>Region (shown)</label><input id="i-r" placeholder="${h(r.region_label || '')}"></div></div>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>City / Sub-region</label><input id="i-t" placeholder="${h(r.city_label || '')}"></div>
      <div class="fr-f" style="margin:8px 0"><label>Reason (kept in the log)</label><input id="i-w"></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-primary" id="i-s" type="button">Save</button>${r.has_info ? '<button class="btn outline" id="i-d" type="button" style="color:#c0392b">Remove my changes (back to roster)</button>' : ''}</div>`);
    // prefill only what was set by hand (stored), so the roster value keeps showing as the grey hint otherwise
    sb.from('fr_person_info').select('*').eq('person_id', r.person_id).maybeSingle().then(({ data }) => { if (!data) return; const f = (id, v) => { const el = document.getElementById(id); if (el && v) el.value = v; }; f('i-b', data.bike_no); f('i-h', data.hod_name); f('i-r', data.region_label); f('i-t', data.city_label); });
    const g = (id) => document.getElementById(id).value;
    document.getElementById('i-s').onclick = async () => {
      const res = await call('fr_info_save', { p_person: r.person_id, p: { category: g('i-c'), bike_no: g('i-b'), hod_name: g('i-h'), region_label: g('i-r'), city_label: g('i-t') }, p_reason: g('i-w') });
      if (res.ok) { closeAll(); say('Saved'); redraw(); }
    };
    const d = document.getElementById('i-d');
    if (d) d.onclick = async () => { if (!confirm('Remove the hand-typed details? Category is removed too.')) return; const res = await call('fr_info_save', { p_person: r.person_id, p: { remove: true }, p_reason: g('i-w') }); if (res.ok) { closeAll(); say('Back to roster details'); redraw(); } };
  }

  // ---------------------------------------------------------------- visits upload
  function visitsModal(redraw) {
    closeAll();
    openModal(`<h2>Upload visits</h2><p class="hint">Cycle ${h(X.cycLabel(RV.cycle))}. An Excel or CSV file with <b>Employee ID</b>, <b>Name</b> and <b>Visits</b> (visit count of the month). People are matched by Employee ID. The file itself is not stored.</p>
      <div class="fr-f" style="margin:10px 0"><input type="file" id="vu-f" accept=".xlsx,.xls,.csv"></div>
      <label class="fh-risk" style="display:flex;gap:8px;align-items:center;font-size:13px;margin:6px 0"><input type="checkbox" id="vu-r"> Replace all visits of this cycle (otherwise only the people in the file change)</label>
      <div id="vu-p" class="fr-hint"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn-primary" id="vu-s" type="button" disabled>Save visits</button><button class="btn outline" id="vu-t" type="button">⬇ Template</button></div>`);
    let parsed = [];
    document.getElementById('vu-t').onclick = () => { const rows = ((RV.data && RV.data.rows) || []).map(r => ({ 'Employee ID': r.employee_id || '', Name: r.full_name, Visits: r.visits == null ? '' : r.visits })); saveXlsx([['Visits', rows.length ? rows : [{ 'Employee ID': '', Name: '', Visits: '' }]]], 'fuel-visits-template.xlsx'); };
    document.getElementById('vu-f').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const rows = await X.readSheet(f);
        parsed = rows.map(r => ({ employee_id: X.pick(r, ['employee id', 'emp id', 'employeeid', 'empid', 'emp code', 'employee code', 'code', 'id', 'rider id']), name: X.pick(r, ['name', 'employee name', 'rider name', 'employee']), visits: X.pick(r, ['visits', 'visit count', 'visit', 'no of visits', 'total visits', 'cases', 'no. of visits']) })).filter(r => r.employee_id || r.visits);
        const noId = parsed.filter(r => !r.employee_id).length, noV = parsed.filter(r => r.visits === '' || isNaN(+r.visits)).length;
        document.getElementById('vu-p').innerHTML = `<b>${parsed.length}</b> row(s) read.${noId ? ` <span style="color:#c0392b">${noId} without Employee ID.</span>` : ''}${noV ? ` <span style="color:#c0392b">${noV} without a visit number.</span>` : ''} Total visits: <b>${num(parsed.reduce((s, r) => s + (+r.visits || 0), 0))}</b>`;
        document.getElementById('vu-s').disabled = !parsed.length;
      } catch (err) { say('Could not read the file: ' + em(err)); }
    };
    document.getElementById('vu-s').onclick = async () => {
      const replace = document.getElementById('vu-r').checked;
      if (replace && !confirm('Replace ALL visits of this cycle with this file?')) return;
      let saved = 0; const warns = [];
      for (let i = 0; i < parsed.length; i += 500) {
        const res = await call('fr_visits_upload', { p_cycle: RV.cycle, p_rows: parsed.slice(i, i + 500), p_replace: replace && i === 0 });
        if (!res.ok) return; saved += res.data.saved; (res.data.warnings || []).forEach(w => warns.push({ msg: w.msg }));
      }
      closeAll(); report({ saved, warnings: warns }, 'visit rows saved'); redraw();
    };
  }

  // ---------------------------------------------------------------- push to Fuel Trends
  function pushModal(all, cy, redraw) {
    const fin = all.filter(r => r.status === 'final'), open = all.filter(r => r.claim_id && r.status !== 'final').length, none = all.filter(r => !r.claim_id && r.official != null).length;
    const defMonth = (cy.trends_month || RV.cycle).slice(0, 7);
    const km = fin.reduce((s, r) => s + (+r.final_km || 0), 0);
    closeAll();
    openModal(`<h2>Push to Fuel Trends</h2><p class="hint">Cycle ${h(X.cycLabel(RV.cycle))}. Only <b>final</b> people are pushed. <b>Amount = Approved after review (KM) × fuel price per KM.</b> Litres = KM ÷ KM per litre of the vehicle (bike = 40, change it in Fuel Settings → Vehicle types). Pushing again replaces the earlier push of this cycle only — uploaded Excel data is not touched. The cycle is locked after pushing.</p>
      <div class="frv-kpis"><div class="frv-kpi"><b>${fin.length}</b><span>Final — will be pushed</span></div><div class="frv-kpi"><b>${open}</b><span>Not final yet — left out</span></div><div class="frv-kpi"><b>${none}</b><span>Not started</span></div><div class="frv-kpi"><b>${num(km)}</b><span>KM to push</span></div></div>
      <div class="two-col"><div class="fr-f" style="margin:8px 0"><label>Fuel Trends month</label><input type="month" id="pu-m" value="${h(defMonth)}"></div>
      <div class="fr-f" style="margin:8px 0"><label>Fuel price per KM (Rs) *</label><input type="number" id="pu-p" min="1" step="0.01" value="${h(cy.fuel_price || '')}"></div></div>
      <p class="fr-hint" id="pu-e"></p>
      ${cy.pushed_at ? `<p class="fr-hint">Last pushed ${h(new Date(cy.pushed_at).toLocaleString('en-GB'))}${cy.pushed_by_name ? ' by ' + h(cy.pushed_by_name) : ''} — ${h(cy.pushed_rows)} rows.</p>` : ''}
      <button class="btn-primary" id="pu-s" type="button"${fin.length ? '' : ' disabled'}>⛽ Push ${fin.length} to Fuel Trends</button>`);
    const est = () => { const p = +document.getElementById('pu-p').value; document.getElementById('pu-e').innerHTML = p > 0 ? `About <b>${num(fin.reduce((s, r) => s + (+r.final_km || 0) / (+r.km_per_litre || 40), 0))}</b> litres · Amount <b>Rs ${num(fin.reduce((s, r) => s + Math.round((+r.final_km || 0) * p), 0))}</b>` : ''; };
    document.getElementById('pu-p').oninput = est; est();
    document.getElementById('pu-s').onclick = async () => {
      const m = document.getElementById('pu-m').value, p = +document.getElementById('pu-p').value;
      if (!m) { say('Choose the month'); return; } if (!(p > 0)) { say('Enter the fuel price per KM'); return; }
      if (open && !confirm(`${open} people are not final and will be left out. Push anyway?`)) return;
      const res = await call('fr_push_trends', { p_cycle: RV.cycle, p_month: m + '-01', p_price: p }); if (!res.ok) return;
      closeAll(); say(`${res.data.pushed} rows pushed to Fuel Trends${res.data.replaced ? ' (replaced ' + res.data.replaced + ' from the earlier push)' : ''}. Cycle locked.`); redraw();
    };
  }

  // ---------------------------------------------------------------- Final Sheet for HR
  function hrModal(all, cy, redraw) {
    const rows = all.filter(r => r.claim_id), notFinal = rows.filter(r => r.status !== 'final').length;
    closeAll();
    openModal(`<h2>📄 Final Sheet for HR</h2><p class="hint">Cycle ${h(X.cycLabel(RV.cycle))}. ${cy.hr_final ? `<b>Closed</b> (version ${h(cy.hr_version)})${cy.hr_final_at ? ' on ' + h(new Date(cy.hr_final_at).toLocaleString('en-GB')) : ''}${cy.hr_final_by_name ? ' by ' + h(cy.hr_final_by_name) : ''}. Nothing can change until you reopen it with a reason. Every reopen is logged and the next closing becomes a new version.` : `Not closed yet. When you close it, the review is frozen (nobody can change it, not even you, until you reopen it with a reason).`}</p>
      ${!cy.hr_final && notFinal ? `<p class="fr-hint" style="color:#c0392b">${notFinal} people are not final yet.</p>` : ''}
      ${!cy.pushed_at ? '<p class="fr-hint" style="color:#a0672b">This cycle has not been pushed to Fuel Trends yet (the amount uses the fuel price per KM entered when pushing).</p>' : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button class="btn outline" id="hr-d" type="button">⬇ Download HR sheet (Excel)</button>
        ${cy.hr_final ? '<button class="btn outline" id="hr-o" type="button" style="color:#c0392b">Reopen (with reason)</button>' : '<button class="btn-primary" id="hr-c" type="button">Close as Final Sheet for HR</button>'}</div>`);
    document.getElementById('hr-d').onclick = () => saveXlsx([['HR sheet', sheetRows(rows.filter(r => r.status === 'final').concat(rows.filter(r => r.status !== 'final')), true),
      [[`Fuel reimbursement — Final Sheet for HR`], [`Cycle ${X.cycLabel(RV.cycle)}`], [cy.hr_final ? `Closed, version ${cy.hr_version}${cy.hr_final_at ? ', ' + new Date(cy.hr_final_at).toLocaleString('en-GB') : ''}` : 'DRAFT — not closed yet'], [`Fuel price: ${cy.fuel_price == null ? 'not entered' : 'Rs ' + cy.fuel_price + ' per KM'}`], ['Amount = Approved after review (KM) × fuel price per KM']]]],
      `fuel-HR-sheet-${RV.cycle}${cy.hr_final ? '-v' + cy.hr_version : '-draft'}.xlsx`);
    const c = document.getElementById('hr-c');
    if (c) c.onclick = async () => {
      let reason = null;
      if (notFinal) { reason = prompt(`${notFinal} people are not final. Write a reason to close the HR sheet anyway:`, ''); if (!reason || !reason.trim()) return; }
      else if (!confirm('Close as Final Sheet for HR? Nothing can change after this until you reopen it with a reason.')) return;
      const res = await call('fr_cycle_set', { p_cycle: RV.cycle, p_what: 'hr', p_on: true, p_reason: reason }); if (res.ok) { closeAll(); say('Final Sheet for HR closed'); redraw(); }
    };
    const o = document.getElementById('hr-o');
    if (o) o.onclick = async () => {
      const reason = prompt('Why does the HR sheet need to change? (kept in the log)', ''); if (!reason || !reason.trim()) return;
      const res = await call('fr_cycle_set', { p_cycle: RV.cycle, p_what: 'hr', p_on: false, p_reason: reason }); if (res.ok) { closeAll(); say('Reopened — make the changes, push again if needed, then close it again'); redraw(); }
    };
  }

  // ---------------------------------------------------------------- Super Admin: missing readings of many riders from Excel
  function readingsModal(redraw) {
    closeAll();
    openModal(`<h2>⬆ Upload missing readings</h2><p class="hint">Excel or CSV with <b>Employee ID</b>, <b>Date</b>, <b>Opening</b>, <b>Closing</b> — many riders and days in one file. Tip: <b>⬇ Missing days</b> gives a file with exactly the missing dates; fill Opening / Closing and upload it here.<br>Empty day → added. Day with only Opening or only Closing → the missing side is filled. Complete day → skipped (unless you tick "replace"). Every change is logged. The file itself is not stored.</p>
      <div class="fr-f" style="margin:10px 0"><input type="file" id="ru-f" accept=".xlsx,.xls,.csv"></div>
      <label class="fh-risk" style="display:flex;gap:8px;align-items:center;font-size:13px;margin:6px 0"><input type="checkbox" id="ru-o"> Replace readings of days that are already complete</label>
      <div class="fr-f" style="margin:8px 0"><label>Reason (kept in the log)</label><input id="ru-w" placeholder="e.g. rider phone broken — readings from the logbook"></div>
      <div id="ru-p" class="fr-hint"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn-primary" id="ru-s" type="button" disabled>Save readings</button><button class="btn outline" id="ru-t" type="button">⬇ Template</button></div>`);
    let parsed = [];
    const isoDay = (v) => {
      if (v == null || v === '') return '';
      if (v instanceof Date) return new Date(v.getTime() - v.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      if (typeof v === 'number') { const d = new Date(Math.round((v - 25569) * 864e5)); return d.toISOString().slice(0, 10); }
      const t = String(v).trim(); let m;
      if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
      if ((m = t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/))) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;   // day/month/year
      const d = new Date(t); return isNaN(d) ? '' : new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    };
    document.getElementById('ru-t').onclick = () => saveXlsx([['Readings', [{ 'Employee ID': '', Name: '', Date: 'YYYY-MM-DD', Opening: '', Closing: '' }]]], 'fuel-readings-template.xlsx');
    document.getElementById('ru-f').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const rows = await X.readSheet(f);
        parsed = rows.map(r => ({ employee_id: X.pick(r, ['employee id', 'emp id', 'employeeid', 'emp code', 'employee code', 'code', 'id']), date: isoDay(X.pick(r, ['date', 'day', 'reading date'])), opening: X.pick(r, ['opening', 'opening reading', 'open', 'start']), closing: X.pick(r, ['closing', 'closing reading', 'close', 'end']) }))
          .filter(r => r.employee_id && (String(r.opening).trim() !== '' || String(r.closing).trim() !== ''));
        const noDate = parsed.filter(r => !r.date).length;
        document.getElementById('ru-p').innerHTML = `<b>${parsed.length}</b> reading row(s) for <b>${new Set(parsed.map(r => r.employee_id)).size}</b> rider(s).${noDate ? ` <span style="color:#c0392b">${noDate} without a valid date.</span>` : ''} Rows with no Opening and no Closing are ignored.`;
        document.getElementById('ru-s').disabled = !parsed.length;
      } catch (err) { say('Could not read the file: ' + em(err)); }
    };
    document.getElementById('ru-s').onclick = async () => {
      const over = document.getElementById('ru-o').checked, why = document.getElementById('ru-w').value.trim();
      if (over && !confirm('Replace readings of days that are already complete?')) return;
      const t = { added: 0, filled: 0, replaced: 0, skipped: 0 }, warns = [];
      for (let i = 0; i < parsed.length; i += 400) {
        const res = await call('fr_readings_bulk', { p_rows: parsed.slice(i, i + 400), p_overwrite: over, p_reason: why || null }); if (!res.ok) return;
        Object.keys(t).forEach(k => { t[k] += res.data[k] || 0; }); (res.data.warnings || []).forEach(w => warns.push({ msg: (w.row ? 'Row ' + (w.row + i) + ': ' : '') + w.msg }));
      }
      closeAll();
      alert(`Readings saved:\n• ${t.added} days added\n• ${t.filled} days completed (missing side filled)\n• ${t.replaced} days replaced\n• ${t.skipped} skipped (already complete)` + (warns.length ? `\n\nNot saved (${warns.length}):\n` + warns.slice(0, 30).map(w => w.msg).join('\n') + (warns.length > 30 ? `\n… and ${warns.length - 30} more` : '') : ''));
      redraw();
    };
  }

  // ---------------------------------------------------------------- Fuel Settings tab: per-visit KM
  async function ratesTab(body, ctx) {
    X = ctx || X; css();
    body.innerHTML = '<p class="fr-hint">Loading…</p>';
    const [rr, pp] = await Promise.all([sb.from('fr_visit_rates').select('*'), sb.from('fr_people').select('id,full_name,employee_id,status').neq('status', 'rejected').order('full_name')]);
    if (rr.error) { body.innerHTML = `<div class="fr-card fr-empty">${notReady(rr.error) || /fr_visit_rates/.test(rr.error.message) ? NEED : h(em(rr.error))}</div>`; return; }
    const D = X.FR.d, regionName = (id) => X.nm(D.regions, id);
    const lists = { region: D.regions.map(r => ({ id: r.id, name: r.name })), city: D.cities.map(c => ({ id: c.id, name: c.name + (regionName(c.region_id) ? ' — ' + regionName(c.region_id) : '') })), person: (pp.data || []).map(p => ({ id: p.id, name: p.full_name + (p.employee_id ? ' (' + p.employee_id + ')' : '') + (p.status === 'inactive' ? ' — inactive' : '') })) };
    const SL = { all: 'Everyone', region: 'Region', city: 'City / Sub-region', person: 'Team member' }, ORD = ['all', 'region', 'city', 'person'];
    const rules = (rr.data || []).slice().sort((a, b) => ORD.indexOf(a.scope) - ORD.indexOf(b.scope) || String(X.nm(lists[a.scope] || [], a.scope_id)).localeCompare(String(X.nm(lists[b.scope] || [], b.scope_id))));
    body.innerHTML = `<div class="fr-card"><h4>Per-visit KM (used in the month-end review)</h4><p class="fr-hint">Approved after review can be filled as <b>visits × per-visit KM</b> (never more than Approved by HOD). The most specific rule wins: team member → city → (old "KM per visit" by city & group) → region → everyone. Then press <b>🧮 Visits × KM</b> in the month-end review, or "Apply now" below.</p></div>
      <div class="fr-card"><h4>Set per-visit KM</h4><div class="fr-grid">
        <div class="fr-f"><label>For</label><select id="vr-sc">${ORD.map(k => `<option value="${k}">${SL[k]}</option>`).join('')}</select></div>
        <div class="fr-f"><label>KM per visit</label><input type="number" id="vr-km" min="0" step="0.1" placeholder="e.g. 12"></div></div>
        <div class="fr-f" id="vr-pick" style="margin-top:10px;display:none"><label>Choose (tick one or many)</label><input id="vr-q" placeholder="Search…" style="margin-bottom:6px"><div class="fr-checks" id="vr-list"></div></div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="fv-btn" id="vr-s" type="button">Save</button><button class="fv-btn ghost" id="vr-apply" type="button">🧮 Apply now to a month-end review…</button></div></div>
      <div class="fr-wrap"><table class="fv-table"><thead><tr><th>For</th><th>Who</th><th class="fr-n">KM per visit</th><th>Changed</th><th></th></tr></thead><tbody>
      ${rules.map(r => `<tr><td>${SL[r.scope]}</td><td>${r.scope === 'all' ? 'Everyone' : h(X.nm(lists[r.scope], r.scope_id) || '(removed)')}</td><td class="fr-n"><b>${num(r.km)}</b></td><td>${h(new Date(r.updated_at).toLocaleDateString('en-GB'))}</td><td style="text-align:right"><button class="fv-btn ghost" data-rm="${h(r.scope)}|${h(r.scope_id || '')}" type="button" style="color:#c0392b">Remove</button></td></tr>`).join('') || '<tr><td colspan="5" class="fr-empty">No per-visit KM set yet.</td></tr>'}
      </tbody></table></div>`;
    const sc = body.querySelector('#vr-sc'), pick = body.querySelector('#vr-pick'), list = body.querySelector('#vr-list'), q = body.querySelector('#vr-q');
    const paint = () => { const l = lists[sc.value]; pick.style.display = l ? '' : 'none'; list.innerHTML = l ? l.map(o => `<label><input type="checkbox" data-vid="${h(o.id)}"> ${h(o.name)}</label>`).join('') : ''; q.value = ''; };
    sc.onchange = paint; paint();
    q.oninput = () => { const t = q.value.toLowerCase(); list.querySelectorAll('label').forEach(l => { l.style.display = !t || l.textContent.toLowerCase().includes(t) ? '' : 'none'; }); };
    body.querySelector('#vr-s').onclick = async () => {
      const km = body.querySelector('#vr-km').value; if (!isNum(km) || +km < 0) { say('Enter the KM per visit'); return; }
      const ids = [...list.querySelectorAll('[data-vid]')].filter(c => c.checked).map(c => c.dataset.vid);
      if (sc.value !== 'all' && !ids.length) { say('Tick who it is for'); return; }
      const res = await call('fr_visit_rate_save', { p_scope: sc.value, p_ids: sc.value === 'all' ? null : ids, p_km: +km }); if (res.ok) { say(res.data + ' saved'); ratesTab(body); }
    };
    body.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { const [s, i] = b.dataset.rm.split('|'); const res = await call('fr_visit_rate_save', { p_scope: s, p_ids: s === 'all' ? null : [i], p_km: null }); if (res.ok) { say('Removed'); ratesTab(body); } });
    body.querySelector('#vr-apply').onclick = async () => {
      const today = X.pkToday(), cur = X.cycleStart(today), cs = [cur]; for (let i = 0; i < 3; i++) cs.push(X.cycleStart(X.addDays(cs[cs.length - 1], -1)));
      closeAll();
      openModal(`<h2>Apply per-visit KM</h2><p class="hint">For everyone in the chosen cycle who has visits uploaded and a per-visit KM: Approved after review = visits × KM (never more than Approved by HOD). You can still change any figure in the review.</p>
        <div class="fr-f" style="margin:10px 0"><label>Cycle</label><select id="ap-c">${cs.map(c => `<option value="${c}"${c === (RV.cycle || cs[1]) ? ' selected' : ''}>${h(X.cycLabel(c))}</option>`).join('')}</select></div>
        <button class="btn-primary" id="ap-s" type="button">Apply</button>`);
      document.getElementById('ap-s').onclick = async () => {
        const c = document.getElementById('ap-c').value;
        const l = await call('fr_review_list2', { p_cycle: c }); if (!l.ok) return;
        const ids = (l.data.rows || []).filter(r => r.claim_id && r.visits != null).map(r => r.person_id);
        if (!ids.length) { say('Nobody in that cycle has both a saved review and visits'); return; }
        const res = await call('fr_apply_visit_km', { p_cycle: c, p_person_ids: ids }); if (!res.ok) return; closeAll(); report(res.data, 'filled from visits');
      };
    };
  }

  window.frReview2 = page;
  window.frVisitRatesTab = ratesTab;
})();
