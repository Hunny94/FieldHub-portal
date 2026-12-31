/* v262: every uploaded row is also saved as the rider's monthly score card (kpi_scores, migration_129) — kept after the
   top performer is removed. New top performers from the Excel only where the column "Top performer" says Yes.
   window.fhKpi = { build, cardHtml, edit } is used by kpi-scores.js.
   FieldHub — v196: Top performers — pop-up with pictures and the KPI score card (needs migration_92.sql)
   • Everyone: click a top performer on the home page → pop-up with the big picture (and extra pictures),
     name, month, note and the KPI score card (eligibility checks + ranking score with targets, weights, points).
   • Super Admin: "✎ KPIs" (type the score card), "🖼 Pictures" (up to 3 extra, ~15 KB each),
     and "⬆ Upload KPI Excel" on the home block — one row per rider; adds the score card to that month's
     top performer, and (if ticked) marks him as top performer when he is not yet.
   TO REMOVE: delete tp-kpi.js and its line in index.html (the saved score cards stay in the database). */
(function () {
  'use strict';
  if (window.__fhTpKpi) return; window.__fhTpKpi = true;
  const esc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const monthLabel = (d) => { try { return new Date(String(d).slice(0, 10) + 'T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); } catch (_e) { return d; } };
  const ini = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  const r2 = (n) => Math.round(Number(n) * 100) / 100;
  const SETUP = 'Run migration_92.sql in Supabase (SQL Editor) first.';
  // one window at a time (openModal adds a new layer on top of the old one)
  const openOne = (h) => { let n = 0; while (document.getElementById('active-modal') && n++ < 5) closeModal(); openModal(h); };

  // the score card used by the company (targets and weights can be changed per person in "✎ KPIs")
  const RULES = {
    elig: [{ key: 'orders', label: 'Minimum orders', target: '≥ 200', min: 200, unit: ' orders' },
      { key: 'hs', label: 'HS Rider', target: 'not tagged Non-HS' },
      { key: 'ntc', label: 'Non-Tech Complaints', target: '0', max: 0 },
      { key: 'pae', label: 'Pre-Analytical Errors', target: '0', max: 0 }],
    rank: [{ key: 'ontime', label: 'On-Time %', min: 90, weight: 25 },
      { key: 'online', label: 'Online %', min: 95, weight: 20 },
      { key: 'pin', label: 'Pin Accuracy %', min: 98, weight: 20 },
      { key: 'fb', label: 'Feedback (30+ at 4.8+)', fbN: 30, fbR: 4.8, weight: 20 },
      { key: 'hot', label: 'Hotspot %', min: 85, weight: 15 }]
  };

  // ---------------------------------------------------------------- look
  const css = document.createElement('style');
  css.textContent = `
  .modal:has(.tpk),.modal:has(.tpk-ed){max-width:min(920px,96vw)!important;width:min(920px,96vw)!important}
  #tp-wrap .tp-ec,#tp-wrap .tp-feat,#tp-wrap .tp-card{cursor:pointer} #tp-wrap .tp-ec:focus-visible,#tp-wrap .tp-feat:focus-visible{outline:2px solid #4a5bc2;outline-offset:2px}
  .tpk-hint{font-size:11px;color:#8a6a1a;margin-top:2px} html.fh-dark .tpk-hint{color:#e6c46a}
  .tpk{display:grid;grid-template-columns:240px minmax(0,1fr);gap:20px;align-items:start}
  .tpk-pic{position:relative;border-radius:18px;overflow:hidden;background:linear-gradient(160deg,#fff4cf,#ffe39a);border:3px solid #f0c24b;aspect-ratio:1/1;display:grid;place-items:center}
  .tpk-pic img{width:100%;height:100%;object-fit:cover;object-position:center top} .tpk-pic .i{font:800 54px var(--font-display,'Space Grotesk',sans-serif);color:#1E2A6E}
  .tpk-pic .cr{position:absolute;top:6px;right:8px;font-size:28px;transform:rotate(18deg);filter:drop-shadow(0 2px 3px rgba(0,0,0,.3))}
  .tpk-th{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap} .tpk-th button{all:unset;cursor:pointer;width:52px;height:52px;border-radius:10px;overflow:hidden;border:2px solid #e3e7f2}
  .tpk-th button.on{border-color:#e9a91c} .tpk-th img{width:100%;height:100%;object-fit:cover;object-position:center top}
  .tpk h2{margin:0;font-size:22px} .tpk .sub{color:#5c6480;font-size:13px;margin:2px 0 8px}
  .tpk .chip{display:inline-block;font-size:12px;font-weight:700;color:#7a4f00;background:linear-gradient(90deg,#ffe8a3,#ffd36b);padding:3px 10px;border-radius:99px}
  .tpk .score{display:flex;gap:12px;align-items:center;margin:12px 0 4px;padding:10px 14px;border-radius:14px;background:#f4f6fd;border:1px solid #e3e7f2}
  .tpk .score b{font:800 30px var(--font-display,'Space Grotesk',sans-serif);color:#1E2A6E} .tpk .score span{font-size:12.5px;color:#5c6480;line-height:1.35}
  .tpk h4{margin:14px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.6px;color:#6a7397}
  .tpk table{width:100%;border-collapse:collapse;font-size:13px} .tpk th{text-align:left;font-size:11px;color:#6a7397;text-transform:uppercase;letter-spacing:.4px;padding:6px 8px;border-bottom:1px solid #e3e7f2}
  .tpk td{padding:7px 8px;border-bottom:1px solid #eef0f6} .tpk td.n{text-align:right;font-variant-numeric:tabular-nums} .tpk .ok{color:#1f8a46;font-weight:700} .tpk .no{color:#c0392b;font-weight:700}
  .tpk tfoot td{font-weight:800;background:#f6f7fc}
  .tpk .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:14px}
  .tpk>div{min-width:0}
  /* v236 phone: picture beside the name, tables fit the screen (no sideways scrolling) */
  @media (max-width:700px){.tpk{grid-template-columns:92px minmax(0,1fr);gap:10px 12px}.tpk>div:first-child{grid-row:1 / span 3;align-self:center}.tpk>div:last-child{display:contents}
    .tpk-pic{width:92px;max-width:92px;border-width:2px;border-radius:14px}.tpk-pic .cr{font-size:18px;top:2px;right:4px}.tpk-th{display:none}
    .tpk h2{font-size:18px;grid-column:2;align-self:end;margin-top:2px}.tpk .sub{grid-column:2;margin:0}.tpk .chip-row{grid-column:2}
    .tpk>div:last-child>*:not(h2):not(.sub):not(.chip-row){grid-column:1 / -1}
    .tpk .score{margin:4px 0 0;padding:8px 10px}.tpk .score b{font-size:24px}.tpk .score span{font-size:11.5px}
    .tpk h4{margin:10px 0 4px}.tpk table{font-size:11.5px;table-layout:fixed}.tpk td,.tpk th{padding:5px 4px;word-break:break-word;white-space:normal}.tpk th{font-size:9.5px;letter-spacing:.2px}
    .tpk div[style*="overflow:auto"]{overflow:visible!important}.tpk .chip{font-size:11px}}
  html.fh-dark .tpk .sub{color:#b8c0e6} html.fh-dark .tpk .score{background:#1b2152;border-color:#2b3470} html.fh-dark .tpk .score b{color:#ffd36b} html.fh-dark .tpk .score span{color:#c3cae8}
  html.fh-dark .tpk th{border-color:#2b3470;color:#9aa6d6} html.fh-dark .tpk td{border-color:#222a5c} html.fh-dark .tpk tfoot td{background:#1b2152} html.fh-dark .tpk .ok{color:#6fe0a0} html.fh-dark .tpk .no{color:#ff9b8f}
  .tpk-ed input{width:100%;box-sizing:border-box;min-width:0;padding:5px 7px!important;font-size:12.5px} .tpk-ed td{padding:3px 4px!important} .tpk-ed select{padding:4px!important;font-size:12.5px}
  `;
  document.head.appendChild(css);

  // ---------------------------------------------------------------- score card from numbers (Excel)
  function pct(v) { if (v === '' || v == null) return null; let n = Number(String(v).replace(/[%,\s]/g, '')); if (isNaN(n)) return null; if (n > 0 && n <= 1.5 && !/%/.test(String(v))) n *= 100; return r2(n); }
  function num(v) { if (v === '' || v == null) return null; const n = Number(String(v).replace(/[,\s]/g, '')); return isNaN(n) ? null : n; }
  function build(x) {
    const elig = [], rank = [];
    const o = num(x.orders); elig.push({ label: 'Minimum orders', value: o == null ? '—' : o + ' orders', target: '≥ 200', ok: o == null ? null : o >= 200 });
    const hsRaw = String(x.hs == null ? '' : x.hs).trim(); const hsOk = hsRaw === '' ? null : !/^(no|n|non|non-hs|nonhs|false|0)$/i.test(hsRaw);
    elig.push({ label: 'HS Rider', value: hsOk == null ? '—' : hsOk ? 'HS rider' : 'Non-HS', target: 'not tagged Non-HS', ok: hsOk });
    const ntc = num(x.ntc); elig.push({ label: 'Non-Tech Complaints', value: ntc == null ? '—' : String(ntc), target: '0', ok: ntc == null ? null : ntc <= 0 });
    const pae = num(x.pae); elig.push({ label: 'Pre-Analytical Errors', value: pae == null ? '—' : String(pae), target: '0', ok: pae == null ? null : pae <= 0 });
    RULES.rank.forEach((m) => {
      if (m.key === 'fb') {
        const n = num(x.fbN), r = num(x.fbR); const ok = n == null || r == null ? null : n >= m.fbN && r >= m.fbR;
        const given = num(x.fbPts); const pts = given != null ? given : (n == null || r == null ? 0 : r2(m.weight * Math.min(1, n / m.fbN) * Math.min(1, r / 5)));
        rank.push({ label: m.label, value: n == null ? '—' : `${n} feedbacks · ${r == null ? '—' : Number(r).toFixed(2)} of 5`, target: `≥ ${m.fbN} at ≥ ${m.fbR}`, ok, weight: m.weight, points: pts });
      } else {
        const v = pct(x[m.key]); const given = num(x[m.key + 'Pts']);
        rank.push({ label: m.label, value: v == null ? '—' : v.toFixed(2) + '%', target: `≥ ${m.min}%`, ok: v == null ? null : v >= m.min, weight: m.weight, points: given != null ? given : (v == null ? 0 : r2(Math.min(m.weight, v * m.weight / 100))) });
      }
    });
    const sum = r2(rank.reduce((a, b) => a + (Number(b.points) || 0), 0));
    const score = num(x.score) != null ? r2(num(x.score)) : sum;
    return { elig, rank, score, note: x.note || '', source: 'excel', updated_at: new Date().toISOString() };
  }
  const allOk = (rows) => rows.length && rows.every((r) => r.ok === true);

  // the score card (eligibility + ranking score) as HTML — also used by kpi-scores.js
  const mark = (ok) => (ok === true ? '<span class="ok">✓</span>' : ok === false ? '<span class="no">✗</span>' : '');
  const res = (ok) => (ok === true ? '<span class="ok">✓ Pass</span>' : ok === false ? '<span class="no">✗ Not met</span>' : '—');
  function cardHtml(k) {
    const ex = k && k.extra && Object.keys(k.extra).length ? k.extra : null;
    const lab = (key) => { try { const c = window.FHF.cols('kpi').find((x) => x.key === key); return c ? c.label : key; } catch (_e) { return key; } };
    return `

      <div class="score"><b>${esc(r2(k.score || 0))}</b><span>Ranking score<br>${allOk(k.elig || []) ? 'Eligible on every check' : 'Eligibility: see below'} · ${allOk(k.rank || []) ? 'all targets met' : 'not all targets met'}</span></div>
      ${(k.elig || []).length ? `<h4>1. Eligibility</h4><div style="overflow:auto"><table><thead><tr><th>Check</th><th>This rider</th><th>Needed</th><th>Result</th></tr></thead><tbody>
        ${k.elig.map((r) => `<tr><td>${esc(r.label)}</td><td>${esc(r.value)}</td><td>${esc(r.target)}</td><td>${res(r.ok)}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${(k.rank || []).length ? `<h4>2. Ranking score</h4><div style="overflow:auto"><table><thead><tr><th>Measure</th><th>This rider</th><th>Target</th><th class="n">Weight</th><th class="n">Points</th></tr></thead><tbody>
        ${k.rank.map((r) => `<tr><td>${esc(r.label)}</td><td>${esc(r.value)}</td><td>${esc(r.target)} ${mark(r.ok)}</td><td class="n">${esc(r.weight)}</td><td class="n">${esc(r2(r.points || 0).toFixed(2))}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td colspan="2">Ranking score</td><td>${allOk(k.rank) ? 'All met' : 'Not all met'}</td><td class="n">${esc(k.rank.reduce((a, b) => a + (Number(b.weight) || 0), 0))}</td><td class="n">${esc(r2(k.score || 0).toFixed(2))}</td></tr></tfoot></table></div>` : ''}
      ${ex ? `<h4>Other details</h4><div style="overflow:auto"><table><tbody>${Object.entries(ex).map(([kk, v]) => `<tr><td>${esc(lab(kk))}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>` : ''}`
;
  }

  // ---------------------------------------------------------------- pop-up (everyone)
  async function view(id) {
    const { data: t, error } = await sb.from('top_performers').select('*').eq('id', id).maybeSingle();
    if (error || !t) { toast('Could not open: ' + (error ? error.message : 'not found')); return; }
    const pics = [t.photo].concat(Array.isArray(t.photos) ? t.photos : []).filter(Boolean);
    const k = t.kpis || null, sa = isSuperAdmin();
    const kpiHtml = !k ? `<p class="hint" style="margin-top:14px">${sa ? 'No KPI score card yet — add it with “✎ KPIs” or “⬆ Upload KPI Excel”.' : 'The KPI details for this month are not added yet.'}</p>` : cardHtml(k);
    openOne(`<div class="tpk" style="max-width:860px">
      <div><div class="tpk-pic" id="tpk-big"><span class="cr" aria-hidden="true">👑</span>${pics[0] ? `<img src="${pics[0]}" alt="${esc(t.rider_name)}">` : `<span class="i">${esc(ini(t.rider_name))}</span>`}</div>
        ${pics.length > 1 ? `<div class="tpk-th">${pics.map((p, i) => `<button type="button" data-pi="${i}" class="${i ? '' : 'on'}" aria-label="Picture ${i + 1}"><img src="${p}" alt=""></button>`).join('')}</div>` : ''}</div>
      <div><h2>${esc(t.rider_name)}</h2><div class="sub">${esc(t.employee_id || '')}${t.region_name ? ' · ' + esc(t.region_name) : ''}</div>
        <div class="chip-row"><span class="chip">⭐ Top performer · ${esc(monthLabel(t.perf_month))}</span></div>
        ${t.note || (k && k.note) ? `<p style="margin:10px 0 0">${esc((k && k.note) || t.note)}</p>` : ''}
        ${kpiHtml}
        ${sa ? `<div class="acts"><button type="button" class="btn small" id="tpk-kpi">✎ KPIs</button><button type="button" class="btn small outline" id="tpk-pics">🖼 Pictures</button><button type="button" class="btn small outline" id="tpk-edit">✎ Name, month, main picture</button></div>` : ''}
      </div></div>`);
    document.querySelectorAll('[data-pi]').forEach((b) => { b.onclick = () => { document.querySelectorAll('[data-pi]').forEach((x) => x.classList.toggle('on', x === b)); document.getElementById('tpk-big').innerHTML = `<span class="cr" aria-hidden="true">👑</span><img src="${pics[+b.dataset.pi]}" alt="">`; }; });
    const g = (i, f) => { const el = document.getElementById(i); if (el) el.onclick = f; };
    g('tpk-kpi', () => kpiEdit(t)); g('tpk-pics', () => photosEdit(t)); g('tpk-edit', () => window.fhTopEdit && window.fhTopEdit(t.id));
  }
  window.fhTopView = view;

  // ---------------------------------------------------------------- Super Admin: type the score card
  function kpiEdit(t) {
    const save = async (kpis) => { const r = await sb.from('top_performers').update({ kpis }).eq('id', t.id); if (r.error) { toast(/kpis/.test(r.error.message) ? SETUP : r.error.message); return; } toast(kpis ? 'Score card saved' : 'Score card removed'); view(t.id); };
    edit({ k: t.kpis, title: '✎ KPI score card — ' + t.rider_name + ' · ' + monthLabel(t.perf_month), note: t.note, onSave: save,
      onClear: () => { if (confirm('Remove the KPI score card of ' + t.rider_name + ' from the top performer? (His monthly score in “KPI scores” stays.)')) save(null); } });
  }
  // generic score-card editor: opt = { k, title, note, onSave(kpis), onClear, clearText, top }  (top = extra HTML above the tables)
  function edit(opt) {
    const k = opt.k || build({});
    const sel = (ok) => `<select data-f="ok"><option value="">—</option><option value="1" ${ok === true ? 'selected' : ''}>✓</option><option value="0" ${ok === false ? 'selected' : ''}>✗</option></select>`;
    const er = (r) => `<tr data-row="elig"><td><input data-f="label" value="${esc(r.label)}"></td><td><input data-f="value" value="${esc(r.value)}"></td><td><input data-f="target" value="${esc(r.target)}"></td><td>${sel(r.ok)}</td><td><button type="button" class="btn small outline" data-x>✕</button></td></tr>`;
    const rr = (r) => `<tr data-row="rank"><td><input data-f="label" value="${esc(r.label)}"></td><td><input data-f="value" value="${esc(r.value)}"></td><td><input data-f="target" value="${esc(r.target)}"></td><td>${sel(r.ok)}</td><td><input data-f="weight" type="number" step="any" value="${esc(r.weight)}" style="width:62px"></td><td><input data-f="points" type="number" step="0.01" value="${esc(r.points)}" style="width:72px"></td><td><button type="button" class="btn small outline" data-x>✕</button></td></tr>`;
    openOne(`<div class="tpk-ed" style="max-width:860px"><h2 style="margin-top:0">${esc(opt.title || '✎ KPI score card')}</h2>${opt.top || ''}
      <h4 style="margin:8px 0 4px">1. Eligibility</h4><div style="overflow:auto"><table><thead><tr><th>Check</th><th>This rider</th><th>Needed</th><th>Result</th><th></th></tr></thead><tbody id="tpk-e">${(k.elig || []).map(er).join('')}</tbody></table></div>
      <button type="button" class="btn small outline" id="tpk-ae">+ Check</button>
      <h4 style="margin:14px 0 4px">2. Ranking score</h4><div style="overflow:auto"><table><thead><tr><th>Measure</th><th>This rider</th><th>Target</th><th>Met</th><th>Weight</th><th>Points</th><th></th></tr></thead><tbody id="tpk-r">${(k.rank || []).map(rr).join('')}</tbody></table></div>
      <button type="button" class="btn small outline" id="tpk-ar">+ Measure</button>
      <div class="two-col" style="margin-top:12px"><div class="form-row"><label>Ranking score (total)</label><input type="number" step="0.01" id="tpk-score" value="${esc(r2(k.score || 0))}"><div class="hint">Adds up the points by itself; you can type your own total.</div></div>
      <div class="form-row"><label>Note shown in the pop-up (optional)</label><input id="tpk-note" maxlength="200" value="${esc(k.note || opt.note || '')}"></div></div>
      <button type="button" class="btn" id="tpk-save">Save score card</button>${opt.onClear ? ` <button type="button" class="btn outline" id="tpk-clear">${esc(opt.clearText || 'Remove score card')}</button>` : ''}</div>`);
    const sum = () => { const s = r2([...document.querySelectorAll('#tpk-r [data-f="points"]')].reduce((a, i) => a + (Number(i.value) || 0), 0)); document.getElementById('tpk-score').value = s; };
    const wire = () => { document.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { b.closest('tr').remove(); sum(); }; }); document.querySelectorAll('#tpk-r [data-f="points"]').forEach((i) => { i.oninput = sum; }); };
    wire();
    document.getElementById('tpk-ae').onclick = () => { document.getElementById('tpk-e').insertAdjacentHTML('beforeend', er({ label: '', value: '', target: '', ok: null })); wire(); };
    document.getElementById('tpk-ar').onclick = () => { document.getElementById('tpk-r').insertAdjacentHTML('beforeend', rr({ label: '', value: '', target: '', ok: null, weight: 0, points: 0 })); wire(); };
    const read = (sel2) => [...document.querySelectorAll(sel2)].map((tr) => { const o = {}; tr.querySelectorAll('[data-f]').forEach((i) => { const f = i.dataset.f; o[f] = f === 'ok' ? (i.value === '' ? null : i.value === '1') : (f === 'weight' || f === 'points') ? (Number(i.value) || 0) : i.value.trim(); }); return o; }).filter((o) => o.label);
    const save = opt.onSave;
    document.getElementById('tpk-save').onclick = () => save({ elig: read('#tpk-e tr'), rank: read('#tpk-r tr'), score: Number(document.getElementById('tpk-score').value) || 0, note: document.getElementById('tpk-note').value.trim(), source: 'manual', updated_at: new Date().toISOString() });
    const cl = document.getElementById('tpk-clear'); if (cl) cl.onclick = opt.onClear;
  }

  // ---------------------------------------------------------------- Super Admin: extra pictures (max 3)
  function shrink(file, max) {
    return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error('Could not read the picture')); fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('Not a picture')); im.onload = () => {
      const s = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      let q = 0.72, d = c.toDataURL('image/jpeg', q); while (d.length > 22000 && q > 0.35) { q -= 0.08; d = c.toDataURL('image/jpeg', q); } res(d); }; im.src = fr.result; }; fr.readAsDataURL(file); });
  }
  function photosEdit(t) {
    let list = Array.isArray(t.photos) ? t.photos.slice() : [];
    const draw = () => {
      openOne(`<div style="max-width:560px"><h2 style="margin-top:0">🖼 Extra pictures — ${esc(t.rider_name)}</h2><p class="hint" style="margin-top:-4px">Up to 3 more pictures for the pop-up (e.g. receiving the award). Each is shrunk to about 15 KB. The main picture is changed with “✎ Name, month, main picture”.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin:10px 0">${list.map((p, i) => `<div style="position:relative"><img src="${p}" alt="" style="width:120px;height:120px;object-fit:cover;border-radius:12px;border:2px solid #f0c24b"><button type="button" class="btn small danger" data-rm="${i}" style="position:absolute;top:4px;right:4px">✕</button></div>`).join('') || '<p class="hint">No extra pictures yet.</p>'}</div>
        ${list.length < 3 ? '<label class="btn outline" style="cursor:pointer;margin:0">+ Add picture<input type="file" id="tpk-add" accept="image/*" style="display:none"></label>' : ''}
        <button type="button" class="btn" id="tpk-psave" style="margin-left:6px">Save</button></div>`);
      document.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => { list.splice(+b.dataset.rm, 1); draw(); }; });
      const a = document.getElementById('tpk-add'); if (a) a.onchange = async () => { const f = a.files[0]; if (!f) return; try { list.push(await shrink(f, 480)); draw(); } catch (e) { toast(e.message); } };
      document.getElementById('tpk-psave').onclick = async () => { const r = await sb.from('top_performers').update({ photos: list }).eq('id', t.id); if (r.error) { toast(/photos/.test(r.error.message) ? SETUP : r.error.message); return; } toast('Pictures saved'); t.photos = list; view(t.id); };
    };
    draw();
  }

  // ---------------------------------------------------------------- Super Admin: Excel upload
  const HEAD = ['Employee ID', 'Name', 'Month (YYYY-MM)', 'Top performer (Yes/No)', 'Show until (YYYY-MM-DD)', 'Orders', 'HS Rider (Yes/No)', 'Non-Tech Complaints', 'Pre-Analytical Errors', 'On-Time %', 'Online %', 'Pin Accuracy %', 'Feedback count', 'Feedback rating', 'Hotspot %', 'Feedback points', 'Score', 'Note'];
  const MAP = [[/^top/i, 'tp'], [/^employee|^emp|^id$/i, 'emp'], [/^name/i, 'name'], [/^month/i, 'month'], [/^show/i, 'until'], [/^orders?|minimum orders/i, 'orders'], [/^hs/i, 'hs'], [/non.?tech/i, 'ntc'], [/pre.?anal/i, 'pae'],
    [/on.?time/i, 'ontime'], [/^online/i, 'online'], [/^pin/i, 'pin'], [/feedback.*(count|no|number|qty)/i, 'fbN'], [/feedback.*(rating|avg|average|score of)/i, 'fbR'], [/hotspot/i, 'hot'], [/feedback.*points?/i, 'fbPts'], [/^(ranking )?score|^total/i, 'score'], [/^note|remark/i, 'note']];
  if (window.FHF) window.FHF.def('kpi', 'KPI scores (Excel)', [['emp', 'Employee ID', { req: true }], ['name', 'Name'], ['month', 'Month (YYYY-MM)', { req: true }], ['tp', 'Top performer (Yes/No)'], ['until', 'Show until (YYYY-MM-DD)'],
    ['orders', 'Orders'], ['hs', 'HS Rider (Yes/No)'], ['ntc', 'Non-Tech Complaints'], ['pae', 'Pre-Analytical Errors'], ['ontime', 'On-Time %'], ['online', 'Online %'], ['pin', 'Pin Accuracy %'], ['fbN', 'Feedback count'], ['fbR', 'Feedback rating'],
    ['hot', 'Hotspot %'], ['fbPts', 'Feedback points'], ['score', 'Score'], ['note', 'Note']]);
  const keyOf = (h) => { for (const [re, k] of MAP) if (re.test(String(h).trim())) return k; return null; };
  function ym(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') { const d = new Date(Math.round((v - 25569) * 86400000)); return d.toISOString().slice(0, 7); }   // Excel date number
    const s = String(v).trim(); let m = /^(\d{4})-(\d{1,2})/.exec(s); if (m) return m[1] + '-' + m[2].padStart(2, '0');
    m = /^(\d{1,2})[\/-](\d{4})$/.exec(s); if (m) return m[2] + '-' + m[1].padStart(2, '0');
    const d = new Date('1 ' + s); if (!isNaN(d)) return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    const d2 = new Date(s); return isNaN(d2) ? null : d2.getFullYear() + '-' + String(d2.getMonth() + 1).padStart(2, '0');
  }
  function day(v) { if (v == null || v === '') return null; if (typeof v === 'number') return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10); const d = new Date(String(v)); return isNaN(d) ? null : d.toLocaleDateString('sv-SE'); }
  async function upload() {
    const SA = isSuperAdmin();
    if (!SA && !(typeof hasPermission === 'function' && hasPermission('kpi_manage'))) return;
    openOne(`<div style="max-width:880px"><h2 style="margin-top:0">⬆ Upload KPI scores (Excel)</h2>
      <p class="hint" style="margin-top:-4px">One row per rider — all riders, not only top performers. Every row is saved as that rider's <b>KPI score of the month</b> (he sees it in “My KPI score”; it stays after the top performer is removed). Uploading the same month again replaces that rider's score of that month. The file is read in your browser and is not stored.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn outline small" id="tpx-tpl">⬇ Download the Excel format</button>
        <label class="btn small" style="cursor:pointer;margin:0">📄 Choose Excel / CSV file<input type="file" id="tpx-file" accept=".xlsx,.xls,.csv" style="display:none"></label></div>
      <label style="display:${SA ? 'flex' : 'none'};gap:8px;align-items:center;margin:10px 0"><input type="checkbox" id="tpx-add" data-tick ${SA ? 'checked' : ''}> Make the rows with <b>Top performer = Yes</b> top performers of that month (if not yet)</label>
      <p class="hint" style="margin:-4px 0 8px">A rider who is already a top performer of that month gets his score card there too. Riders without “Yes” only get their monthly score.</p>
      <div id="tpx-out"></div></div>`);
    document.getElementById('tpx-tpl').onclick = async () => {
      try { await ensureXLSX(); } catch (_e) { toast('Could not load the Excel tool'); return; }
      const now = new Date(), m = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
      const ex = { emp: '12345', name: 'Example Rider', month: m, tp: 'Yes', until: '', orders: 246, hs: 'Yes', ntc: 0, pae: 0, ontime: '98.80%', online: '94.72%', pin: '95.26%', fbN: 38, fbR: 5, hot: '100%', fbPts: 17.43, score: '', note: 'Best on-time in the region' };
      const ws = XLSX.utils.aoa_to_sheet(window.FHF ? window.FHF.table('kpi', [ex], { template: true }) : [HEAD, Object.values(ex)]);
      ws['!cols'] = HEAD.map((h) => ({ wch: Math.max(12, h.length + 2) }));
      const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Top performers KPIs'); XLSX.writeFile(wb, 'top-performers-kpi-format.xlsx');
    };
    document.getElementById('tpx-file').onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return; const out = document.getElementById('tpx-out'); out.innerHTML = '<p class="hint">Reading…</p>';
      let rows;
      try { await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: true }); if (window.FHF) rows = window.FHF.remap('kpi', rows); }
      catch (e) { out.innerHTML = `<p class="hint">Could not read the file: ${esc(e.message || e)}</p>`; return; }
      if (!rows.length) { out.innerHTML = '<p class="hint">The file is empty.</p>'; return; }
      const items = rows.map((r) => { const x = {}; Object.keys(r).forEach((h) => { const k = keyOf(h); if (k && x[k] == null) x[k] = r[h]; }); x.__extra = r.__extra || {}; return x; }).filter((x) => String(x.emp || '').trim());
      const emps = [...new Set(items.map((x) => String(x.emp).trim()))];
      const [{ data: profs }, { data: tps, error: te }] = await Promise.all([sb.from('profiles').select('id, full_name, employee_id, region_id').in('employee_id', emps), sb.from('top_performers').select('id, rider_id, employee_id, perf_month, rider_name')]);
      if (te) { out.innerHTML = `<p class="hint">${esc(te.message)}</p>`; return; }
      const thisM = new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0');
      const plan = items.map((x) => {
        const emp = String(x.emp).trim(), month = ym(x.month) || thisM;
        const p = (profs || []).find((q) => String(q.employee_id).trim().toLowerCase() === emp.toLowerCase());
        const ex = (tps || []).find((q) => String(q.perf_month).slice(0, 7) === month && ((p && q.rider_id === p.id) || String(q.employee_id || '').trim().toLowerCase() === emp.toLowerCase()));
        const kp = build(x); { const e = {}; Object.entries(x.__extra || {}).forEach(([k, v]) => { if (String(v).trim() !== '') e[k] = String(v).trim(); }); if (Object.keys(e).length) kp.extra = e; }   // your columns
        const tp = /^(y|yes|1|true|✓)$/i.test(String(x.tp == null ? '' : x.tp).trim());
        return { emp, month, p, ex, kp, tp, until: day(x.until), name: (ex && ex.rider_name) || (p && p.full_name) || x.name || '' };
      });
      const st = (r) => r.ex ? ['Monthly score + score card on his top-performer entry', '#1f6b3a'] : (r.tp && r.p) ? ['Monthly score + new top performer', '#2c4aa8']
        : r.p ? ['Monthly score', '#1E2A6E'] : ['Monthly score (Employee ID not in FieldHub yet — he sees it once his account has this ID)', '#9a6a0a'];
      out.innerHTML = `<div style="max-height:46vh;overflow:auto"><table><thead><tr><th>Employee ID</th><th>Name</th><th>Month</th><th>Score</th><th>Eligible</th><th>What happens</th></tr></thead><tbody>
        ${plan.map((r) => { const s = st(r); return `<tr><td>${esc(r.emp)}</td><td>${esc(r.name)}</td><td>${esc(monthLabel(r.month + '-01'))}</td><td>${esc(r.kp.score)}</td><td>${allOk(r.kp.elig) ? '✓' : '✗'}</td><td style="color:${s[1]};font-weight:600">${s[0]}</td></tr>`; }).join('')}</tbody></table></div>
        <button type="button" class="btn" id="tpx-go" style="margin-top:10px">Save ${plan.length} row(s)</button> <span id="tpx-msg" class="hint"></span>`;
      document.getElementById('tpx-go').onclick = async () => {
        const add = document.getElementById('tpx-add').checked; let ok = 0, sc = 0; const bad = [];
        const go = document.getElementById('tpx-go'); go.disabled = true; go.textContent = 'Saving…';
        // 1) every row → monthly KPI score (kpi_scores, migration_129)
        const months = [...new Set(plan.map((r) => r.month + '-01'))];
        const exq = await sb.from('kpi_scores').select('*').in('perf_month', months);
        if (exq.error) bad.push('Monthly scores not saved: ' + (/kpi_scores|schema cache|does not exist/i.test(exq.error.message) ? 'please run migration_129.sql in Supabase first' : exq.error.message));
        else {
          const have = new Map((exq.data || []).map((e) => [String(e.employee_id).trim().toLowerCase() + '|' + String(e.perf_month).slice(0, 7), e]));
          for (const r of plan) {
            const row = { employee_id: r.emp, perf_month: r.month + '-01', kpis: r.kp, source: 'excel', profile_id: r.p ? r.p.id : null, rider_name: r.name || null };
            const ex = have.get(r.emp.toLowerCase() + '|' + r.month), id = ex && ex.id;
            if (ex && ex.deleted_at) { row.deleted_at = null; row.deleted_by = null; }   // in the Trash → back with the new numbers
            const q = id ? await sb.from('kpi_scores').update(row).eq('id', id) : await sb.from('kpi_scores').insert(row);
            if (q.error) bad.push(r.emp + ' (monthly score): ' + q.error.message); else sc++;
          }
        }
        // 2) top performers, as before (Super Admin only)
        for (const r of (SA ? plan : [])) {
          if (r.ex) { const q = await sb.from('top_performers').update({ kpis: r.kp }).eq('id', r.ex.id); if (q.error) bad.push(r.emp + ': ' + (/kpis/.test(q.error.message) ? SETUP : q.error.message)); else ok++; continue; }
          if (!r.p || !r.tp || !add) continue;
          const [yy, mm] = r.month.split('-').map(Number); const nowD = new Date();
          let until = r.until; if (!until) { const ref = new Date(Math.max(new Date(yy, mm, 0), new Date(nowD.getFullYear(), nowD.getMonth() + 1, 0))); until = ref.toLocaleDateString('sv-SE'); }
          const reg = ((state.regions || []).find((g) => g.id === r.p.region_id) || {}).name || '';
          const q = await sb.from('top_performers').insert({ rider_id: r.p.id, employee_id: r.p.employee_id, rider_name: r.p.full_name, region_name: reg, perf_month: r.month + '-01', expires_on: until, created_by: state.user.id, kpis: r.kp, note: r.kp.note || null });
          if (q.error) bad.push(r.emp + ': ' + (/kpis/.test(q.error.message) ? SETUP : q.error.message)); else ok++;
        }
        go.disabled = false; go.textContent = 'Save again';
        toast(`${sc} monthly score(s) saved${ok ? ' · ' + ok + ' top performer(s)' : ''}${bad.length ? ' · ' + bad.length + ' problem(s)' : ''}`);
        document.getElementById('tpx-msg').textContent = bad.length ? 'Not saved: ' + bad.join(' | ') : 'Done.';
        if (!bad.length) { closeModal(); try { if (state.view === 'dashboard' || state.view === 'kpi_scores') navigateTo(state.view); } catch (_e) { /* */ } }
      };
    };
  }
  window.fhTopKpiUpload = upload;
  window.fhKpi = { build, cardHtml, edit, monthLabel, allOk };

  // ---------------------------------------------------------------- hook into the home block
  document.addEventListener('click', (e) => {
    const wrap = e.target.closest && e.target.closest('#tp-wrap'); if (!wrap) return;
    if (e.target.closest('button, a, input, select, label, [data-edit-tp], [data-revert]')) return;
    const list = window.__tpList || [];
    let t = null;
    const ec = e.target.closest('.tp-ec'); if (ec) t = list[+ec.dataset.i];
    if (!t && e.target.closest('.tp-feat')) { const on = wrap.querySelector('.tp-av2.on'); t = list[on ? +on.dataset.i : 0]; }
    if (!t && e.target.closest('.tp-card')) { const cards = [...wrap.querySelectorAll('.tp-card')]; t = list[cards.indexOf(e.target.closest('.tp-card'))]; }
    if (t && t.id) view(t.id);
  });
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('#tp-wrap .tp-ec, #tp-wrap .tp-feat')) { e.preventDefault(); e.target.click(); } });
  function tick() {
    const wrap = document.getElementById('tp-wrap'); if (!wrap) return;
    wrap.querySelectorAll('.tp-ec:not([tabindex]), .tp-feat:not([tabindex])').forEach((c) => { c.tabIndex = 0; c.setAttribute('role', 'button'); c.title = 'Open details and KPIs'; });
    if (!wrap.querySelector('.tpk-hint')) { const sh = wrap.querySelector('.tp-sh > div'); if (sh) { const h = document.createElement('div'); h.className = 'tpk-hint'; h.textContent = 'Tap a person to see pictures and KPIs'; sh.appendChild(h); } }
    if (isSuperAdmin() && !wrap.querySelector('#tpk-up')) { const sh = wrap.querySelector('.tp-sh'); if (sh) { const b = document.createElement('button'); b.type = 'button'; b.id = 'tpk-up'; b.className = 'btn small outline'; b.style.marginLeft = 'auto'; b.textContent = '⬆ Upload KPI Excel'; b.onclick = (ev) => { ev.stopPropagation(); upload(); }; const nav = sh.querySelector('.tp-nav'); if (nav) nav.before(b); else sh.appendChild(b); } }
  }
  let tk = 0;
  const start = () => { new MutationObserver(() => { if (tk) return; tk = requestAnimationFrame(() => { tk = 0; try { tick(); } catch (_e) { /* */ } }); }).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
