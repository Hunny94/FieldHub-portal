/* FieldHub — closing a region step by step (v132). Settings → Regions → "Deactivate…" (or "Check / clean up" on a closed region).
   Shows everything still in the region and asks one decision per rider and staff member:
     riders  → move to another region (and city), or mark Resigned / Terminated / Transfer / Other — their tools are taken in hand,
               handed over to another rider, or left as they are; their POS / printers go back to stock
     staff   → the region is taken away (and another one given when it was their only region)
     devices → follow the rider; stock, region-issued printers and machines of people without a login go to the stock of the region you choose
   Open requests stay open (a warning is shown). Everything is saved by the database in one step (fh_region_close, migration_80):
   if anything is missing, nothing changes. Who: Super Admin, or anyone with "Regions — Close / reopen a region". */
(function () {
  'use strict';
  const esc = (s) => escapeHtml(s == null ? '' : String(s));
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const REASONS = ['Resigned', 'Terminated', 'Transfer', 'Other'];
  const needMig = (e) => /fh_region_close|function|schema cache/i.test((e && e.message) || '');

  function css() {
    if (document.getElementById('rc-css')) return;
    const s = document.createElement('style'); s.id = 'rc-css';
    s.textContent = `
    .modal:has(#rc-root){max-width:min(1180px,96vw)!important;width:96vw}
    #rc-root .rc-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 12px} #rc-root .rc-chips span{background:#eef1fb;border-radius:99px;padding:4px 11px;font-size:12.5px;color:#1c2b6e} #rc-root .rc-chips b{font-size:14px}
    #rc-root .rc-chips .w{background:#fdf0d5;color:#8a5a00}
    #rc-root h3{margin:14px 0 6px;font-size:15px} #rc-root .rc-step{border:1px solid #e3e7f2;border-radius:12px;padding:10px 12px;margin-bottom:10px}
    #rc-root .rc-quick{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#f6f7fc;border-radius:10px;padding:7px 9px;margin-bottom:8px;font-size:12.5px}
    #rc-root select,#rc-root input{height:32px;border:1px solid #dfe3ee;border-radius:8px;padding:0 7px;font:inherit;font-size:12.5px;background:#fff;max-width:100%}
    #rc-root .rc-tw{max-height:46vh;overflow:auto;border:1px solid #eef0f6;border-radius:10px}
    #rc-root table{width:100%;border-collapse:separate;border-spacing:0;font-size:12.5px} #rc-root th{position:sticky;top:0;background:#eef1fb;text-align:left;padding:6px 8px;font-size:11px;text-transform:uppercase;letter-spacing:.04em;z-index:1}
    #rc-root td{padding:6px 8px;border-bottom:1px solid #eef0f6;vertical-align:top} #rc-root td .s{color:#6a7397;font-size:11.5px}
    #rc-root .rc-cell{display:flex;flex-wrap:wrap;gap:5px} #rc-root .rc-cell[hidden],#rc-root [hidden]{display:none!important}
    #rc-root tr.bad td{background:#fff4f2}
    #rc-root .rc-ok{color:#1e8a5a;font-weight:700}
    html.fh-dark #rc-root .rc-step,html.fh-dark #rc-root .rc-tw{border-color:#273066} html.fh-dark #rc-root .rc-quick,html.fh-dark #rc-root .rc-chips span{background:#1d2558;color:#dfe5ff}
    html.fh-dark #rc-root th{background:#1d2558;color:#dfe5ff} html.fh-dark #rc-root td{border-color:#273066} html.fh-dark #rc-root select,html.fh-dark #rc-root input{background:#0f1538;border-color:#273066;color:#e8ecff}
    html.fh-dark #rc-root tr.bad td{background:#3a1d22}`;
    document.head.appendChild(s);
  }

  window.fhRegionCloseModal = async function (regionId) {
    css();
    const pv = await sb.rpc('fh_region_close_preview', { p_region: regionId });
    if (pv.error) { toast(needMig(pv.error) ? 'Please run migration_80.sql in Supabase first.' : 'Could not load: ' + pv.error.message); return; }
    const P = pv.data, reg = P.region, closed = reg.active === false;
    await loadRegions();
    const others = (state.regions || []).filter((r) => r.id !== regionId);
    const subs = await sb.from('sub_regions').select('id, name, region_id').eq('active', true).order('name').then((r) => r.data || []);
    await loadScopedProfiles().catch(() => {});
    const handTo = (state.profilesInScope || []).filter((p) => p.role === 'rider' && fhLive(p) && p.region_id !== regionId && !P.riders.some((x) => x.rider_id === p.id));
    const regOpts = (sel, blank) => (blank ? `<option value="">${blank}</option>` : '') + others.map((r) => `<option value="${r.id}" ${r.id === sel ? 'selected' : ''}>${esc(r.name)}</option>`).join('');
    const subOpts = (rid) => '<option value="">— city (optional) —</option>' + subs.filter((x) => x.region_id === rid).map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('');
    const nDev = P.pos_stock + P.pos_no_login + P.prn_area + P.prn_stock + P.riders.reduce((a, r) => a + r.pos + r.printers, 0);
    const empty = !P.riders.length && !P.staff.length && !(P.pos_stock + P.pos_no_login + P.prn_area + P.prn_stock);
    const roleName = (r) => (typeof ROLE_LABEL !== 'undefined' && ROLE_LABEL[r]) || r;
    const regName = (id) => (typeof fhRegName === 'function' ? fhRegName(id) : '') || '';

    openModal(`<div id="rc-root">
      <h2 style="margin-top:0">${closed ? 'Closed region: ' : 'Close region: '}${esc(reg.name)}</h2>
      <p class="hint" style="margin-top:0">${closed ? `Closed since <b>${formatDate(reg.deactivated_at)}</b>. Anything still linked to it is listed below; give each one a place so the region disappears completely.` : 'Give every rider, staff member and device a place. When you press <b>Close region</b>, everything is saved in one step; if something is missing, nothing changes. Reports before the closing date keep showing this region.'}</p>
      <div class="rc-chips"><span><b>${P.riders.length}</b> riders</span><span><b>${P.staff.length}</b> staff</span><span><b>${nDev}</b> devices</span><span><b>${P.sub_regions}</b> sub-regions / cities</span>${P.open_requests ? `<span class="w">⚠ <b>${P.open_requests}</b> open requests stay open — finish them in Requests</span>` : ''}</div>
      ${empty ? `<div class="rc-step"><p class="rc-ok" style="margin:0">✓ Nothing is left in this region.</p></div>` : ''}
      ${closed ? '' : `<div class="form-row" style="max-width:260px"><label>Closing date</label><input type="date" id="rc-date" max="${today()}" value="${today()}"></div>`}

      ${P.riders.length ? `<div class="rc-step"><h3 style="margin-top:0">1 · Riders (${P.riders.length})</h3>
        <div class="rc-quick">For all riders: <select id="rc-q-reg">${regOpts('', '— move to region —')}</select><select id="rc-q-sub"><option value="">— city (optional) —</option></select><button type="button" class="btn small outline" id="rc-q-move">Move all</button>
          <span style="opacity:.6">or</span> <select id="rc-q-why">${REASONS.map((x) => `<option>${x}</option>`).join('')}</select><select id="rc-q-tools"><option value="in_hand">tools taken in hand</option><option value="keep">tools left with them</option></select><button type="button" class="btn small outline" id="rc-q-rem">Mark all</button></div>
        <div class="rc-tw"><table><thead><tr><th>Rider</th><th>Has</th><th>Decision</th><th>Details</th></tr></thead><tbody>
        ${P.riders.map((r, i) => `<tr data-i="${i}"><td><b>${esc(r.name)}</b> <span class="s">${esc(r.emp || '')}</span><div class="s">${esc(r.sub || '')}${r.hotspot ? ' · ' + esc(r.hotspot) : ''}${r.on_roster ? '' : ' · not on the roster'}</div></td>
          <td class="s">${r.tools} tool${r.tools === 1 ? '' : 's'}<br>${r.pos} POS · ${r.printers} printer${r.printers === 1 ? '' : 's'}</td>
          <td><select class="rc-act"><option value="">— choose —</option><option value="move">Move to another region</option>${REASONS.map((x) => `<option value="r:${x}">Mark ${x}</option>`).join('')}</select></td>
          <td><div class="rc-cell rc-move" hidden><select class="rc-reg">${regOpts('', '— region —')}</select><select class="rc-sub"><option value="">— city (optional) —</option></select></div>
            <div class="rc-cell rc-rem" hidden>${r.tools ? `<select class="rc-tools"><option value="in_hand">Tools: taken in hand</option><option value="handover">Tools: hand over to…</option><option value="keep">Tools: leave as they are</option></select><input class="rc-to" list="rc-dl-r" placeholder="Name · Employee ID" hidden style="min-width:190px">` : '<span class="s">no tools</span>'}
              <input class="rc-note" maxlength="160" placeholder="Note (optional)" style="min-width:160px">${r.pos + r.printers ? '<span class="s">devices → stock (step 3)</span>' : ''}</div></td></tr>`).join('')}
        </tbody></table></div>
        <datalist id="rc-dl-r">${handTo.map((p) => `<option value="${esc(p.full_name + ' · ' + (p.employee_id || ''))}">`).join('')}</datalist>
        <p class="hint" style="margin:6px 0 0">Moved riders keep their tools, POS and printers. A moved rider's hotspot should be updated on the Roster afterwards. Marked riders are taken off the roster and their login is disabled, as with “Change Status” on the Roster.</p></div>` : ''}

      ${P.staff.length ? `<div class="rc-step"><h3 style="margin-top:0">2 · Staff with this region (${P.staff.length})</h3>
        <div class="rc-tw"><table><thead><tr><th>Name</th><th>Role</th><th>Other regions</th><th>Decision</th></tr></thead><tbody>
        ${P.staff.map((s, i) => `<tr data-s="${i}"><td><b>${esc(s.name)}</b> <span class="s">${esc(s.emp || '')}</span></td><td>${esc(roleName(s.role))}</td><td class="s">${(s.other_regions || []).map(regName).filter(Boolean).map(esc).join(', ') || '— none —'}</td>
          <td><select class="rc-sreg">${(s.other_regions || []).length ? '<option value="">Only take this region away</option>' : '<option value="">— choose their new region —</option>'}${others.map((r) => `<option value="${r.id}">Move to ${esc(r.name)}</option>`).join('')}</select></td></tr>`).join('')}
        </tbody></table></div></div>` : ''}

      ${nDev ? `<div class="rc-step"><h3 style="margin-top:0">3 · Devices</h3>
        <p class="hint" style="margin:0 0 6px">${P.pos_stock} POS in stock / repair, ${P.pos_no_login} POS with people who have no portal login, ${P.prn_stock} printers in stock / repair, ${P.prn_area} printers given to the region / city, plus the devices of riders you mark above, go to the stock of:</p>
        <select id="rc-stock">${regOpts('', '— choose a region —')}</select><p class="hint" style="margin:6px 0 0">Devices of moved riders go with them.</p></div>` : ''}

      ${empty ? '' : `<button class="btn-primary" type="button" id="rc-go" style="margin-top:4px">${closed ? 'Clean up this region' : 'Close region'}</button>`}
      <div id="rc-msg" class="hint" style="margin-top:8px"></div></div>`);

    const root = document.getElementById('rc-root'); if (!root) return;
    const rows = [...root.querySelectorAll('tr[data-i]')];
    const setRow = (tr) => {
      const a = tr.querySelector('.rc-act').value;
      tr.querySelector('.rc-move').hidden = a !== 'move'; tr.querySelector('.rc-rem').hidden = !a.startsWith('r:');
      const t = tr.querySelector('.rc-tools'), to = tr.querySelector('.rc-to'); if (t && to) to.hidden = t.value !== 'handover';
    };
    rows.forEach((tr) => {
      tr.querySelector('.rc-act').onchange = () => setRow(tr);
      tr.querySelector('.rc-reg').onchange = (e) => { tr.querySelector('.rc-sub').innerHTML = subOpts(e.target.value); };
      const t = tr.querySelector('.rc-tools'); if (t) t.onchange = () => setRow(tr);
    });
    const qReg = root.querySelector('#rc-q-reg'); if (qReg) qReg.onchange = () => { root.querySelector('#rc-q-sub').innerHTML = subOpts(qReg.value); };
    const qMove = root.querySelector('#rc-q-move'); if (qMove) qMove.onclick = () => {
      if (!qReg.value) { toast('Choose the region to move them to'); return; }
      const sub = root.querySelector('#rc-q-sub').value;
      rows.forEach((tr) => { tr.querySelector('.rc-act').value = 'move'; tr.querySelector('.rc-reg').value = qReg.value; tr.querySelector('.rc-sub').innerHTML = subOpts(qReg.value); tr.querySelector('.rc-sub').value = sub; setRow(tr); });
    };
    const qRem = root.querySelector('#rc-q-rem'); if (qRem) qRem.onclick = () => {
      const why = root.querySelector('#rc-q-why').value, tl = root.querySelector('#rc-q-tools').value;
      rows.forEach((tr) => { tr.querySelector('.rc-act').value = 'r:' + why; const t = tr.querySelector('.rc-tools'); if (t) t.value = tl; setRow(tr); });
    };
    const go = root.querySelector('#rc-go'); if (!go) return;
    go.onclick = async () => {
      const msg = root.querySelector('#rc-msg'); msg.textContent = ''; root.querySelectorAll('tr.bad').forEach((x) => x.classList.remove('bad'));
      const plan = { riders: [], staff: [], stock_region: (root.querySelector('#rc-stock') || {}).value || null };
      const bad = [];
      rows.forEach((tr) => {
        const r = P.riders[+tr.dataset.i], a = tr.querySelector('.rc-act').value;
        if (!a) { bad.push(tr); return; }
        if (a === 'move') { const to = tr.querySelector('.rc-reg').value; if (!to) { bad.push(tr); return; } plan.riders.push({ rider_id: r.rider_id, action: 'move', to_region: to, to_sub: tr.querySelector('.rc-sub').value || null }); return; }
        const t = tr.querySelector('.rc-tools'), tools = t ? t.value : 'keep';
        let handover = null;
        if (tools === 'handover') { const v = tr.querySelector('.rc-to').value.trim().toLowerCase(); const p = handTo.find((x) => (x.full_name + ' · ' + (x.employee_id || '')).toLowerCase() === v || (x.employee_id || '').toLowerCase() === v); if (!p) { bad.push(tr); return; } handover = p.id; }
        plan.riders.push({ rider_id: r.rider_id, action: 'remove', reason: a.slice(2), tools, handover_to: handover, note: tr.querySelector('.rc-note').value.trim() || null });
      });
      root.querySelectorAll('tr[data-s]').forEach((tr) => {
        const s = P.staff[+tr.dataset.s], to = tr.querySelector('.rc-sreg').value;
        if (!to && !(s.other_regions || []).length) { bad.push(tr); return; }
        plan.staff.push({ profile_id: s.profile_id, to_region: to || null });
      });
      const needStock = root.querySelector('#rc-stock') && (P.pos_stock + P.pos_no_login + P.prn_area + P.prn_stock > 0 || plan.riders.some((x) => x.action === 'remove' && (P.riders.find((r) => r.rider_id === x.rider_id) || {}).pos + (P.riders.find((r) => r.rider_id === x.rider_id) || {}).printers > 0));
      if (bad.length) { bad.forEach((x) => x.classList.add('bad')); bad[0].scrollIntoView({ block: 'center' }); msg.innerHTML = `<b style="color:#c0392b">${bad.length} row${bad.length === 1 ? '' : 's'} still need a decision</b> (marked in red).`; return; }
      if (needStock && !plan.stock_region) { msg.innerHTML = '<b style="color:#c0392b">Choose the region whose stock receives the devices (step 3).</b>'; return; }
      const nm = plan.riders.filter((x) => x.action === 'move').length, nr = plan.riders.length - nm;
      if (!confirm(`${closed ? 'Clean up' : 'Close'} ${reg.name}?\n\n• ${nm} rider${nm === 1 ? '' : 's'} moved, ${nr} marked and taken off the roster (login disabled)\n• ${plan.staff.length} staff updated\n• devices moved as shown\n${closed ? '' : '• the region and its sub-regions are switched off from ' + (root.querySelector('#rc-date').value) + '\n'}\nThis is saved in one step.`)) return;
      go.disabled = true; go.textContent = 'Saving…';
      const res = await sb.rpc('fh_region_close', { p_region: regionId, p_date: closed ? null : root.querySelector('#rc-date').value, p_plan: plan });
      go.disabled = false; go.textContent = closed ? 'Clean up this region' : 'Close region';
      if (res.error) { msg.innerHTML = `<b style="color:#c0392b">Nothing was changed:</b> ${esc(needMig(res.error) ? 'please run migration_80.sql in Supabase first.' : res.error.message)}`; return; }
      const x = res.data || {};
      closeModal();
      toast(`${reg.name} ${closed ? 'cleaned up' : 'closed'}: ${x.riders_moved || 0} riders moved, ${x.riders_removed || 0} marked, ${(x.tools_handed_over || 0)} tools handed over, ${(x.tools_in_hand || 0)} taken in hand, ${(x.pos || 0) + (x.printers || 0)} devices updated`);
      await loadRegions(); if (state.view === 'settings' || typeof renderRegions === 'function') { try { await renderRegions(); } catch (_e) {} }
    };
  };

  window.fhRegionReopen = async function (regionId) {
    const r = (typeof fhRegAll === 'function' ? fhRegAll() : state.regions).find((x) => x.id === regionId);
    if (!confirm(`Reactivate ${r ? r.name : 'this region'}? It shows again in all lists. Riders and devices that were moved are NOT moved back.`)) return;
    const res = await sb.rpc('fh_region_reopen', { p_region: regionId });
    if (res.error) { toast(needMig(res.error) ? 'Please run migration_80.sql in Supabase first.' : 'Could not reactivate: ' + res.error.message); return; }
    toast((r ? r.name : 'Region') + ' reactivated'); await loadRegions(); try { await renderRegions(); } catch (_e) {}
  };
})();
