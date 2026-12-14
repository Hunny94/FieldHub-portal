/* FieldHub — v194: re-issue rules for requests and Tool Issuance (needs migration_90.sql)
   • fhReqBlock: may this rider add this request? (already waiting / re-issue time not over) — asks the database
   • fhEarly: is this tool being issued before its next due date? → "Wild card issuance" box with a reason
   • fhLastIssuedModal: every tool issued to one person, last date + next due, in one click
     (Tool Issuance → "🕘 Last issued", and "🕘 Issued before" on each request card for staff)
   • Settings → Request Categories → "Linked tools": which tool a request category stands for
     (Helmet request → Helmet; Jacket request → Uniform). Super Admin only; "Auto-link by name".
   TO REMOVE: delete reissue.js and its line in index.html (the checks then fall back to the old ones). */
(function () {
  'use strict';
  if (window.__fhReissue) return; window.__fhReissue = true;
  const esc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const fd = (d) => (d ? (typeof formatDate === 'function' ? formatDate(d) : String(d).slice(0, 10)) : '—');
  const today = () => new Date().toLocaleDateString('sv-SE');
  const addInt = (dateStr, t) => {
    const d = new Date(String(dateStr).slice(0, 10) + 'T00:00:00');
    if (t.reissue_basis === 'months') d.setMonth(d.getMonth() + Number(t.interval_months)); else if (t.reissue_basis === 'years') d.setFullYear(d.getFullYear() + Number(t.interval_months)); else return null;
    return d.toLocaleDateString('sv-SE');
  };
  const fixed = (t) => t && ['months', 'years'].includes(t.reissue_basis) && Number(t.interval_months) > 0;
  let TT = null, LINKS = null;
  async function toolTypes(force) { if (TT && !force) return TT; const { data } = await sb.from('tool_types').select('*').order('name'); TT = data || []; return TT; }
  async function links(force) {
    if (LINKS && !force) return LINKS;
    const { data, error } = await sb.from('request_category_tools').select('category_id, tool_type_id');
    LINKS = error ? [] : (data || []); LINKS.missing = !!error; return LINKS;
  }

  // ---------------------------------------------------------------- may this rider add this request?
  // returns null (allowed), {kind, message} (blocked) or undefined (database not ready → old check is used)
  window.fhReqBlock = async function (riderId, categoryId) {
    if (!riderId || !categoryId) return null;
    const { data, error } = await sb.rpc('fh_req_block', { p_rider: riderId, p_category: categoryId });
    if (error) return undefined;
    return data || null;
  };

  // ---------------------------------------------------------------- early issue?
  window.fhEarly = async function (riderId, toolTypeId, date) {
    if (!riderId || !toolTypeId) return null;
    const on = (date || today()).slice(0, 10);
    const t = (await toolTypes()).find((x) => x.id === toolTypeId);
    if (!fixed(t)) return null;   // wear & tear / after review: no fixed time
    let best = null;
    const { data: iss } = await sb.from('tool_issuances').select('issued_date, next_due_date').eq('rider_id', riderId).eq('tool_type_id', toolTypeId).lte('issued_date', on).order('issued_date', { ascending: false }).limit(1);
    if (iss && iss[0]) best = { last: iss[0].issued_date, next: iss[0].next_due_date || addInt(iss[0].issued_date, t), src: 'Tool Issuance' };
    // resolved / closed requests of the request categories linked to this tool
    const cats = (await links()).filter((l) => l.tool_type_id === toolTypeId).map((l) => l.category_id);
    if (cats.length) {
      const { data: rq } = await sb.from('requests').select('resolved_at, closed_at, created_at').eq('rider_id', riderId).in('category_id', cats).in('status', ['resolved', 'closed']).is('deleted_at', null).order('created_at', { ascending: false }).limit(5);
      (rq || []).forEach((r) => { const d = new Date(r.resolved_at || r.closed_at || r.created_at).toLocaleDateString('sv-SE'); if (d > on) return; const n = addInt(d, t); if (!best || n > best.next) best = { last: d, next: n, src: 'request' }; });
    }
    if (best && best.next && on < best.next) return { tool: t.name, last: best.last, next: best.next, src: best.src };
    return null;
  };
  window.fhWildHtml = function (p, e) {
    return `<div id="${p}-wild-box" role="alert" style="margin:8px 0;padding:10px 12px;border-radius:10px;background:#fde7e1;border:1px solid #f0c0b2;color:#8a2f17;line-height:1.45">
      <b>Not due yet.</b> ${esc(e.tool)} was issued on <b>${esc(fd(e.last))}</b>${e.src === 'request' ? ' (through a request)' : ''}; the next issue is due on <b>${esc(fd(e.next))}</b>.
      <label style="display:flex;gap:8px;align-items:center;margin-top:8px;font-weight:700;color:#5a1f0e"><input type="checkbox" id="${p}-wild" data-tick> Wild card issuance — issue early anyway</label>
      <input type="text" id="${p}-wild-why" maxlength="200" placeholder="Reason (required), e.g. damaged in an accident, lost, stolen" style="margin-top:6px;width:100%;box-sizing:border-box"></div>`;
  };
  window.fhWildRead = function (p) {
    const c = document.getElementById(p + '-wild'), w = document.getElementById(p + '-wild-why');
    if (!c) return { reason: '' };
    if (!c.checked) { toast('Not due yet — tick “Wild card issuance” to issue early.'); c.focus(); return null; }
    const reason = (w && w.value || '').trim();
    if (!reason) { toast('Please write the reason for the wild card issuance.'); if (w) w.focus(); return null; }
    return { reason };
  };

  // ---------------------------------------------------------------- last issued per person (one click)
  window.fhLastIssuedModal = async function (riderId) {
    try { if (typeof loadScopedProfiles === 'function' && !(state.profilesInScope || []).length) await loadScopedProfiles(); } catch (_e) { /* */ }
    const people = (state.profilesInScope || []).filter((p) => p.status !== 'disabled').sort((a, b) => String(a.full_name).localeCompare(String(b.full_name)));
    openModal(`<h2 style="margin-top:0">🕘 Last issued — per person</h2>
      <div class="form-row"><label>Person</label><input list="rei-pl" id="rei-p" placeholder="Type a name or Employee ID" autocomplete="off"><datalist id="rei-pl">${people.map((p) => `<option value="${esc(p.full_name)}${p.employee_id ? ' · ' + esc(p.employee_id) : ''}"></option>`).join('')}</datalist></div>
      <div id="rei-out"><p class="hint">Pick a person to see every tool already issued to him, with the next due dates.</p></div>`);
    const inp = document.getElementById('rei-p');
    const show = async (pid) => {
      const out = document.getElementById('rei-out'); if (!out) return;
      out.innerHTML = '<p class="hint">Loading…</p>';
      const [tt, { data: iss, error }] = await Promise.all([toolTypes(), sb.from('tool_issuances').select('*').eq('rider_id', pid).order('issued_date', { ascending: false }).limit(500)]);
      if (error) { out.innerHTML = `<p class="hint">${esc(error.message)}</p>`; return; }
      const by = new Map(); (iss || []).forEach((i) => { if (!by.has(i.tool_type_id)) by.set(i.tool_type_id, []); by.get(i.tool_type_id).push(i); });
      const now = today();
      const rows = tt.filter((t) => t.active !== false || by.has(t.id)).map((t) => {
        const l = by.get(t.id) || [], last = l[0];
        const next = last ? (last.next_due_date || addInt(last.issued_date, t)) : null;
        const st = !last ? ['Never issued', '#6a7397'] : !fixed(t) ? ['As needed', '#4a5bc2'] : next > now ? ['Not due yet', '#b0391b'] : ['Due now', '#1f6b3a'];
        return `<tr><td><b>${esc(t.name)}</b></td><td>${last ? esc(fd(last.issued_date)) : '—'}</td><td>${next ? esc(fd(next)) : fixed(t) ? '—' : 'no fixed time'}</td>
          <td><span style="font-weight:700;color:${st[1]}">${st[0]}</span></td><td>${last ? (last.early_issue ? '🃏 wild card' + (last.early_reason ? ': ' + esc(last.early_reason) : '') : last.request_id ? 'request' : 'issued') : ''}${last && last.serial_number ? ' · SN ' + esc(last.serial_number) : ''}</td><td>${l.length || ''}</td></tr>`;
      });
      const p = people.find((x) => x.id === pid) || {};
      out.innerHTML = `<p style="margin:4px 0 8px"><b>${esc(p.full_name || '')}</b> ${p.employee_id ? '· ' + esc(p.employee_id) : ''}</p>
        <div style="max-height:56vh;overflow:auto"><table><thead><tr><th>Tool</th><th>Last issued</th><th>Next due</th><th>Status</th><th>How</th><th>Times</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
    };
    inp.oninput = () => { const v = inp.value.trim().toLowerCase(); const p = people.find((x) => (x.full_name + (x.employee_id ? ' · ' + x.employee_id : '')).toLowerCase() === v) || people.find((x) => x.employee_id && x.employee_id.toLowerCase() === v); if (p) show(p.id); };
    if (riderId) { const p = people.find((x) => x.id === riderId); if (p) inp.value = p.full_name + (p.employee_id ? ' · ' + p.employee_id : ''); show(riderId); } else inp.focus();
  };

  // ---------------------------------------------------------------- Settings → Request Categories: linked tools
  async function linkCard(body) {
    const card = document.createElement('div'); card.className = 'card'; card.id = 'rct-card'; card.style.marginBottom = '14px';
    body.prepend(card);   // the page title line (settings-plus.js) is put back above it
    const draw = async () => {
      const [{ data: cats }, tt, ls] = await Promise.all([sb.from('categories').select('id, name, active').order('name'), toolTypes(true), links(true)]);
      if (ls.missing) { card.innerHTML = '<h3 style="margin-top:0">Linked tools (re-issue rule)</h3><p class="hint">Not set up yet: run <b>migration_90.sql</b> in Supabase (SQL Editor), then reopen this tab.</p>'; return; }
      const sa = isSuperAdmin(), name = (id) => (tt.find((t) => t.id === id) || {}).name || '?';
      const basis = (t) => fixed(t) ? `every ${t.interval_months} ${t.reissue_basis === 'years' ? 'year' : 'month'}${Number(t.interval_months) > 1 ? 's' : ''}` : 'no fixed time';
      card.innerHTML = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><h3 style="margin:0">Linked tools (re-issue rule)</h3>
        ${sa ? '<button type="button" class="btn small outline" id="rct-auto" style="margin-left:auto" title="Link categories that have no tool yet, by matching names (Jacket / Shirt / Trouser → Uniform)">⚡ Auto-link by name</button>' : ''}</div>
        <p class="hint" style="margin:6px 0 10px">A request for a linked category is refused while the tool's re-issue time is not over, and when the same request is still waiting. Categories without a linked tool only get the “already waiting” check.</p>
        <div style="max-height:46vh;overflow:auto"><table><thead><tr><th>Request category</th><th>Linked tool(s)</th>${sa ? '<th>Add</th>' : ''}</tr></thead><tbody>
        ${(cats || []).map((c) => { const mine = ls.filter((l) => l.category_id === c.id);
          return `<tr><td>${esc(c.name)}${c.active === false ? ' <span class="hint">(off)</span>' : ''}</td>
            <td>${mine.length ? mine.map((l) => { const t = tt.find((x) => x.id === l.tool_type_id) || {}; return `<span style="display:inline-flex;gap:4px;align-items:center;background:#eef1fb;color:#1E2A6E;border-radius:99px;padding:2px 9px;margin:1px;font-size:12px">${esc(name(l.tool_type_id))} <small style="opacity:.7">${esc(basis(t))}</small>${sa ? `<button type="button" data-rm="${c.id}|${l.tool_type_id}" title="Remove link" style="all:unset;cursor:pointer;font-weight:800;margin-left:2px">✕</button>` : ''}</span>`; }).join('') : '<span class="hint" style="margin:0">—</span>'}</td>
            ${sa ? `<td><select data-add="${c.id}"><option value="">+ link a tool…</option>${tt.filter((t) => !mine.some((l) => l.tool_type_id === t.id)).map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></td>` : ''}</tr>`; }).join('')}
        </tbody></table></div>`;
      card.querySelectorAll('[data-add]').forEach((sel) => { sel.onchange = async () => { if (!sel.value) return; const { error } = await sb.from('request_category_tools').insert({ category_id: sel.dataset.add, tool_type_id: sel.value }); if (error) toast(error.message); else toast('Linked'); draw(); }; });
      card.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = async () => { const [c, t] = b.dataset.rm.split('|'); const { error } = await sb.from('request_category_tools').delete().eq('category_id', c).eq('tool_type_id', t); if (error) toast(error.message); else toast('Link removed'); draw(); }; });
      const au = card.querySelector('#rct-auto'); if (au) au.onclick = async () => {
        const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/s$/, '');
        const add = [];
        (cats || []).forEach((c) => { if (ls.some((l) => l.category_id === c.id)) return;
          let t = tt.find((x) => norm(x.name) === norm(c.name));
          if (!t && /(jacket|shirt|trouser|uniform)/i.test(c.name)) t = tt.find((x) => /uniform/i.test(x.name));
          if (t) add.push({ category_id: c.id, tool_type_id: t.id }); });
        if (!add.length) { toast('Nothing new to link by name.'); return; }
        if (!confirm(`Link ${add.length} categor${add.length > 1 ? 'ies' : 'y'}?\n\n` + add.map((a) => `${(cats.find((c) => c.id === a.category_id) || {}).name} → ${name(a.tool_type_id)}`).join('\n'))) return;
        const { error } = await sb.from('request_category_tools').insert(add); toast(error ? error.message : add.length + ' linked'); draw();
      };
    };
    draw();
  }

  // ---------------------------------------------------------------- hooks into the pages
  function tick() {
    try {
      // Tool Issuance: "🕘 Last issued" button
      if (state.view === 'tools' && isStaff && isStaff()) {
        const top = document.getElementById('topbar-actions');
        if (top && !document.getElementById('ti-last-btn')) { const b = document.createElement('button'); b.className = 'btn outline'; b.id = 'ti-last-btn'; b.type = 'button'; b.textContent = '🕘 Last issued'; b.title = 'Every tool issued to one person, with the next due dates'; b.onclick = () => fhLastIssuedModal(null); top.prepend(b); }
      }
      // Settings → Request Categories: linked tools card
      const act = document.querySelector('#main-content .fh-set-nav [data-settings-tab="categories"]:not(.outline)');
      const body = document.getElementById('settings-body');
      if (act && body && !document.getElementById('rct-card') && body.children.length && !/Loading/.test(body.textContent.slice(0, 40))) linkCard(body);
    } catch (_e) { /* never break a page */ }
  }
  let t = 0;
  const start = () => { new MutationObserver(() => { if (t) return; t = requestAnimationFrame(() => { t = 0; tick(); }); }).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
