// region-upload.js — v249 (29 Dec 2026) — Regions page: "⬆ Upload Excel" for regions + sub-regions / cities
//  * Columns: Region, Sub-region / City, Region approved headcount, City approved headcount (the last two optional).
//  * A region or city that is not there yet is ADDED. One that is there gets its approved headcount updated
//    (only when the cell has a number — an empty cell never erases anything). Nothing is renamed or removed.
//  * A deactivated region / city is not changed (reactivate it on the page first) — the preview says so.
//  * "⬇ Template / current list" downloads the present regions and cities in the same layout.
//  * The Excel file is only read in the browser; it is never stored.
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lc = (t) => String(t == null ? '' : t).trim().replace(/\s+/g, ' ').toLowerCase();
  const can = () => { try { return (typeof isAdmin === 'function' && isAdmin()) || (typeof hasPermission === 'function' && hasPermission('regions_add')); } catch (_e) { return false; } };
  const say = (t) => { try { toast(t); } catch (_e) { alert(t); } };

  function placeBtn() {
    if (!(state && state.view === 'regions') || !can()) return;
    const bar = document.getElementById('topbar-actions'); if (!bar || $('#reg-up-btn', bar)) return;
    if (!$('#new-region-btn', bar)) return;   // wait until the page drew its own button
    const b = document.createElement('button'); b.className = 'btn outline'; b.id = 'reg-up-btn'; b.type = 'button';
    b.textContent = '⬆ Upload Excel'; b.title = 'Add regions and sub-regions / cities from an Excel or CSV file';
    b.style.marginRight = '8px'; b.onclick = openUpload;
    bar.insertBefore(b, $('#new-region-btn', bar));
  }

  const FX = () => window.FHF;
  if (window.FHF) window.FHF.def('regions', 'Regions and cities', [['region', 'Region', { req: true }], ['city', 'Sub-region / City'], ['rh', 'Region approved headcount'], ['ch', 'City approved headcount']]);
  async function lists() {
    const [r, s] = await Promise.all([sb.from('regions').select('*').order('name'), sb.from('sub_regions').select('*').order('name')]);
    if (r.error) throw r.error; if (s.error) throw s.error;
    return { regs: r.data || [], subs: s.data || [] };
  }

  async function template() {
    try {
      await ensureXLSX();
      const { regs, subs } = await lists();
      const R = [];
      regs.forEach((g) => {
        const ss = subs.filter((x) => x.region_id === g.id);
        if (!ss.length) R.push({ region: g.name + (g.active === false ? ' (deactivated)' : ''), city: '', rh: g.approved_headcount == null ? '' : g.approved_headcount, ch: '', __extra: g.extra || {} });
        ss.forEach((x, i) => R.push({ region: g.name + (g.active === false ? ' (deactivated)' : ''), city: x.name + (x.active === false ? ' (deactivated)' : ''), rh: i === 0 && g.approved_headcount != null ? g.approved_headcount : '', ch: x.approved_headcount == null ? '' : x.approved_headcount, __extra: x.extra || {} }));
      });
      R.push({ region: 'Faisalabad', city: 'Faisalabad' }, { region: 'Faisalabad', city: 'Jaranwala' });
      const wb = XLSX.utils.book_new(); const ws = XLSX.utils.aoa_to_sheet(FX() ? FX().table('regions', R, { template: true }) : [['Region', 'Sub-region / City', 'Region approved headcount', 'City approved headcount']].concat(R.map((r) => [r.region, r.city, r.rh, r.ch])));
      ws['!cols'] = (FX() ? FX().cols('regions') : [1, 2, 3, 4]).map(() => ({ wch: 22 })); XLSX.utils.book_append_sheet(wb, ws, 'Regions and cities');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['How to fill'], ['One row per city. Repeat the region name on each row.'], ['A region with no city yet: leave "Sub-region / City" empty.'], ['New names are added; existing ones keep their name. Empty headcount cells change nothing.'], ['The last two rows (Faisalabad) are only an example — delete them if you do not need them.']]), 'Help');
      await fhSaveXlsx(wb, 'regions-and-cities.xlsx');
    } catch (e) { say('Could not make the file: ' + (e.message || e)); }
  }

  function openUpload() {
    openModal(`<h2 style="margin-top:0">⬆ Upload regions and cities</h2>
      <p class="hint" style="margin-top:0">Columns: <b>Region</b>, <b>Sub-region / City</b>, and if you like <b>Region approved headcount</b>, <b>City approved headcount</b>. One row per city — repeat the region name. New regions and cities are <b>added</b>; existing ones keep their name, only an approved headcount you fill in is updated. Nothing is removed. The file is not stored.</p>
      <p><button class="btn small outline" type="button" id="ru-tpl">⬇ Template / current list</button> ${FX() ? FX().button('regions', () => { closeModal(); openUpload(); }) : ''}</p>
      <div class="form-row"><label>Excel or CSV file</label><input type="file" id="ru-file" accept=".xlsx,.xls,.csv"></div><div id="ru-prev"></div>`);
    $('#ru-tpl').onclick = template;
    $('#ru-file').onchange = (ev) => readFile(ev.target.files[0]);
  }

  async function readFile(f) {
    const box = $('#ru-prev'); if (!f || !box) return;
    box.innerHTML = '<p class="hint">Reading…</p>';
    let raw, L;
    try { await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', raw: /\.csv$/i.test(f.name) }); raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: true }); if (FX()) raw = FX().remap('regions', raw); L = await lists(); }
    catch (e) { box.innerHTML = `<p style="color:#b3261e">Could not read the file: ${esc(e.message || e)}</p>`; return; }
    if (!raw.length) { box.innerHTML = '<p style="color:#b3261e">The file has no rows.</p>'; return; }
    if (raw.length > 3000) { box.innerHTML = '<p style="color:#b3261e">Please upload at most 3,000 rows at a time.</p>'; return; }
    const key = (o, ...names) => { const k = Object.keys(o).find((x) => names.includes(x.toLowerCase().replace(/[^a-z]/g, ''))); return k ? String(o[k]).trim() : ''; };
    const num = (t) => { if (t === '' || t == null) return null; const n = Number(String(t).replace(/,/g, '')); return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n) : NaN; };
    const clean = (t) => t.replace(/\s*\(deactivated\)\s*$/i, '').replace(/\s+/g, ' ').trim();
    const regBy = new Map(L.regs.map((g) => [lc(g.name), g]));
    const subBy = new Map(L.subs.map((x) => [x.region_id + '|' + lc(x.name), x]));
    const newRegs = new Map(), newSubs = new Set(), regHc = new Map(), seen = new Set();
    const rows = raw.map((o, i) => {
      const r = { n: i + 2, reg: clean(key(o, 'region', 'regionname')), city: clean(key(o, 'subregioncity', 'subregion', 'city', 'cityname', 'subregioncityname', 'subregionname')),
        rh: num(key(o, 'regionapprovedheadcount', 'regionheadcount', 'approvedheadcount', 'regionapproved')), ch: num(key(o, 'cityapprovedheadcount', 'cityheadcount', 'subregionapprovedheadcount', 'cityapproved')) };
      if (!r.reg && !r.city) return null;
      const g = regBy.get(lc(r.reg));
      r.g = g; r.sub = g && r.city ? subBy.get(g.id + '|' + lc(r.city)) : null;
      // your columns: kept on the city (or on the region when the row has no city); blank = blank
      const pres = raw.present || []; r.exNew = pres.length && FX() ? FX().merge(r.city ? (r.sub && r.sub.extra) : (g && g.extra), o.__extra, pres) : null;
      r.exChange = !!r.exNew && JSON.stringify(r.exNew) !== JSON.stringify((r.city ? (r.sub && r.sub.extra) : (g && g.extra)) || {});
      const k = lc(r.reg) + '|' + lc(r.city);
      r.problem = !r.reg ? 'Region is empty' : r.reg.length > 80 || r.city.length > 80 ? 'Name is too long' : Number.isNaN(r.rh) || Number.isNaN(r.ch) ? 'Headcount must be a number'
        : seen.has(k) ? 'Same region + city twice in the file (only the first row is used)' : g && g.active === false ? `Region "${g.name}" is deactivated — reactivate it on the page first`
        : r.sub && r.sub.active === false ? `City "${r.sub.name}" is deactivated — reactivate it in Settings → Sub-Regions first` : '';
      seen.add(k);
      if (!r.problem && r.rh != null) { const prev = regHc.get(lc(r.reg)); if (prev != null && prev !== r.rh) r.problem = 'A different region headcount is on another row of this region'; else regHc.set(lc(r.reg), r.rh); }
      if (!r.problem) {
        const w = [];
        if (!g) { if (!newRegs.has(lc(r.reg))) { newRegs.set(lc(r.reg), r.reg); w.push('➕ new region'); } }
        else if (r.rh != null && r.rh !== g.approved_headcount) w.push(`region headcount ${g.approved_headcount == null ? '—' : g.approved_headcount} → ${r.rh}`);
        if (r.city) {
          if (!r.sub) { if (!newSubs.has(k)) { newSubs.add(k); w.push('➕ new city'); } }
          else if (r.ch != null && r.ch !== r.sub.approved_headcount) w.push(`city headcount ${r.sub.approved_headcount == null ? '—' : r.sub.approved_headcount} → ${r.ch}`);
        }
        if (r.exChange && (r.city ? r.sub : g)) w.push('your columns updated');
        r.what = w.join(' · ') || 'Already there — no change';
        r.change = w.length > 0;
      }
      return r;
    }).filter(Boolean);
    const ok = rows.filter((r) => !r.problem), bad = rows.filter((r) => r.problem), todo = ok.filter((r) => r.change);
    box.innerHTML = `<p><b>${rows.length} rows</b> · <span style="color:#1e7e34">${todo.length} will change</span> · ${ok.length - todo.length} already there · <span style="color:#b3261e">${bad.length} with a problem (skipped)</span>
      ${newRegs.size ? ` · <b>${newRegs.size} new region(s)</b>` : ''}${newSubs.size ? ` · <b>${newSubs.size} new city / cities</b>` : ''}</p>
      <div style="max-height:320px;overflow:auto"><table><thead><tr><th>Row</th><th>Region</th><th>Sub-region / City</th><th>Will do</th></tr></thead><tbody>
      ${rows.slice(0, 400).map((r) => `<tr><td>${r.n}</td><td>${esc(r.reg)}</td><td>${esc(r.city)}</td><td style="color:${r.problem ? '#b3261e' : r.change ? '#1e7e34' : '#5b6290'}">${esc(r.problem || r.what)}</td></tr>`).join('')}
      </tbody></table></div>${rows.length > 400 ? `<p class="hint">Showing the first 400 rows.</p>` : ''}
      ${todo.length ? `<p style="margin-top:10px"><button class="btn" type="button" id="ru-go">Save ${todo.length} change(s)</button></p>` : '<p class="hint">Nothing to save.</p>'}<div id="ru-res"></div>`;
    const go = $('#ru-go'); if (go) go.onclick = () => save(todo, L, go);
  }

  async function save(todo, L, go) {
    if (!confirm(`Save ${todo.length} change(s) to regions and cities?`)) return;
    go.disabled = true; go.textContent = 'Saving…';
    const out = { regAdd: 0, regUpd: 0, subAdd: 0, subUpd: 0, fail: [] };
    const regId = new Map(L.regs.map((g) => [lc(g.name), g.id]));
    // 1. regions
    const doneR = new Set();
    for (const r of todo) {
      const k = lc(r.reg); if (doneR.has(k)) continue;
      if (!r.g) {
        const { data, error } = await sb.from('regions').insert({ name: r.reg, approved_headcount: r.rh == null ? null : r.rh, ...(r.exNew && !r.city ? { extra: r.exNew } : {}) }).select('id').single();
        if (error) { out.fail.push(`Row ${r.n}: region "${r.reg}" — ${error.message}`); doneR.add(k); continue; }
        regId.set(k, data.id); out.regAdd++; doneR.add(k);
      } else if ((r.rh != null && r.rh !== r.g.approved_headcount) || (!r.city && r.exChange)) {
        const up = {}; if (r.rh != null && r.rh !== r.g.approved_headcount) up.approved_headcount = r.rh; if (!r.city && r.exChange) up.extra = r.exNew;
        const { error } = await sb.from('regions').update(up).eq('id', r.g.id);
        if (error) out.fail.push(`Row ${r.n}: region "${r.reg}" — ${error.message}`); else out.regUpd++;
        doneR.add(k);
      }
    }
    // 2. cities
    const doneS = new Set();
    for (const r of todo) {
      if (!r.city) continue;
      const rid = regId.get(lc(r.reg)); const k = lc(r.reg) + '|' + lc(r.city); if (doneS.has(k)) continue; doneS.add(k);
      if (!rid) continue;   // its region failed
      if (!r.sub) {
        const row = { region_id: rid, name: r.city }; if (r.ch != null) row.approved_headcount = r.ch; if (r.exNew) row.extra = r.exNew;
        let { error } = await sb.from('sub_regions').insert(row);
        if (error && r.ch != null && /approved_headcount/.test(error.message || '')) ({ error } = await sb.from('sub_regions').insert({ region_id: rid, name: r.city }));
        if (error) out.fail.push(`Row ${r.n}: city "${r.city}" — ${error.message}`); else out.subAdd++;
      } else if ((r.ch != null && r.ch !== r.sub.approved_headcount) || r.exChange) {
        const up = {}; if (r.ch != null && r.ch !== r.sub.approved_headcount) up.approved_headcount = r.ch; if (r.exChange) up.extra = r.exNew;
        const { error } = await sb.from('sub_regions').update(up).eq('id', r.sub.id);
        if (error) out.fail.push(`Row ${r.n}: city "${r.city}" — ${error.message}`); else out.subUpd++;
      }
    }
    try { await sb.from('activity_log').insert({ actor_id: state.user.id, action: 'uploaded regions / cities', entity_type: 'regions', entity_label: `Excel: ${out.regAdd} region(s) added, ${out.regUpd} updated, ${out.subAdd} city / cities added, ${out.subUpd} updated` }); } catch (_e) {}
    $('#ru-res').innerHTML = `<p style="margin-top:10px"><span class="badge active">${out.regAdd} region(s) added · ${out.regUpd} updated · ${out.subAdd} city / cities added · ${out.subUpd} updated</span></p>${out.fail.length ? `<div class="hint" style="color:#b3261e;max-height:160px;overflow:auto">${out.fail.slice(0, 60).map(esc).join('<br>')}</div>` : ''}`;
    go.remove();
    try { if (typeof loadRegions === 'function') await loadRegions(); if (typeof renderRegions === 'function' && state.view === 'regions') renderRegions(); } catch (_e) {}
  }

  let t = 0;
  new MutationObserver(() => { if (!t) t = setTimeout(() => { t = 0; try { placeBtn(); } catch (_e) {} }, 150); }).observe(document.documentElement, { childList: true, subtree: true });
})();
