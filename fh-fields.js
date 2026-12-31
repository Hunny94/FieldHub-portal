// fh-fields.js — v265 (31 Dec 2026): ⚙ Columns for a page (needs migration_131 + migration_132)
//   The Super Admin can, per page: add new columns, rename any column (also the standard ones), change the order and
//   hide / show columns. The page's Template, Excel upload, Download and Edit form follow by themselves.
//   Every change is written to the Activity Log. A hidden column keeps its saved data.
//   API (everything is synchronous after the first load; FHF loads all pages' columns once and again after a change):
//     FHF.def(entity, title, builtins)   builtins = [[key, label, {req:true, tpl:true}], …] in the normal order
//     FHF.cols(entity)                   → [{ key, label, builtin, hidden, req }] in the chosen order (hidden included)
//     FHF.extras(entity)                 → active extra columns [{ key, label }]
//     FHF.table(entity, rows, {template})→ array of arrays: headings + rows (rows = objects by key, extra values in row.__extra)
//     FHF.json(entity, rows, {template}) → array of objects with the headings shown (for json_to_sheet)
//     FHF.remap(entity, raw)             → raw rows with renamed headings turned back into the normal ones, extra values
//                                          in row.__extra; .present = extra keys that are in the file
//     FHF.merge(old, rowExtra, present)  → saved extra values (blank cell in a column that is in the file = removed)
//     FHF.formHtml(entity, extra) / FHF.formRead(entity, root, oldExtra)
//     FHF.manage(entity, onDone)         → the ⚙ Columns window
//     FHF.button(entity, onDone)         → HTML of a "⚙ Columns" button (Super Admin only; bind with FHF.bind(root))
(function () {
  'use strict';
  if (window.FHF && window.FHF.v >= 2) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const norm = (s) => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'col';
  const DEF = {}, CB = {};
  let ROWS = [], at = 0, missing = false, loading = null;
  const isSA = () => { try { return isSuperAdmin(); } catch (_e) { return false; } };

  async function refresh(force) {
    if (!force && Date.now() - at < 60000) return ROWS;
    if (loading) return loading;
    loading = (async () => {
      try { const { data, error } = await sb.from('fh_custom_fields').select('*').order('sort').order('label'); missing = !!error; ROWS = error ? [] : (data || []); }
      catch (_e) { ROWS = []; missing = true; }
      at = Date.now(); loading = null; return ROWS;
    })();
    return loading;
  }
  const kindOf = (r) => r.kind || 'extra';
  function def(entity, title, builtins) { DEF[entity] = { title, b: builtins.map(([key, label, o]) => ({ key, label, req: !!(o && o.req), tpl: !(o && o.tpl === false), dl: !(o && o.dl === false) })) }; }
  function cols(entity) {
    const d = DEF[entity] || { b: [] }, mine = ROWS.filter((r) => r.entity === entity);
    const out = d.b.map((b, i) => { const r = mine.find((x) => kindOf(x) === 'builtin' && x.key === b.key);
      return { key: b.key, label: r ? r.label : b.label, std: b.label, builtin: true, hidden: r ? !r.active && !b.req : false, req: b.req, tpl: b.tpl, dl: b.dl, sort: r ? r.sort : (i + 1) * 10 }; });
    mine.filter((r) => kindOf(r) === 'extra').forEach((r) => out.push({ key: r.key, label: r.label, builtin: false, hidden: !r.active, req: false, tpl: true, dl: true, sort: r.sort, id: r.id }));
    return out.sort((a, b) => a.sort - b.sort);
  }
  function extras(entity) { return cols(entity).filter((c) => !c.builtin && !c.hidden); }
  function visible(entity, template) { return cols(entity).filter((c) => !c.hidden && (template ? c.tpl : c.dl)); }
  function table(entity, rows, o) {
    const v = visible(entity, o && o.template);
    return [v.map((c) => c.label)].concat((rows || []).map((r) => v.map((c) => { const x = c.builtin ? r[c.key] : (r.__extra || {})[c.key]; return x == null ? '' : x; })));
  }
  function json(entity, rows, o) {
    const v = visible(entity, o && o.template);
    return (rows || []).map((r) => { const out = {}; v.forEach((c) => { const x = c.builtin ? r[c.key] : (r.__extra || {})[c.key]; out[c.label] = x == null ? '' : x; }); return out; });
  }
  // a file with renamed headings → the normal headings again (so the page reads it as before) + extra values
  function remap(entity, raw) {
    const all = cols(entity), ren = new Map(), ext = new Map();
    all.forEach((c) => { if (c.builtin && norm(c.label) !== norm(c.std)) ren.set(norm(c.label), c.std); if (!c.builtin && !c.hidden) ext.set(norm(c.label), c.key); });
    const present = new Set();
    const out = (raw || []).map((row) => {
      const o = {}; const ex = {};
      Object.keys(row).forEach((k) => {
        const n = norm(k);
        if (ext.has(n)) { const key = ext.get(n); ex[key] = row[k] instanceof Date ? row[k].toISOString().slice(0, 10) : String(row[k] == null ? '' : row[k]).trim(); present.add(key); }
        else if (ren.has(n) && !(ren.get(n) in row)) o[ren.get(n)] = row[k];
        else o[k] = row[k];
      });
      Object.defineProperty(o, '__extra', { value: ex, enumerable: false, writable: true });
      return o;
    });
    out.present = [...present];
    return out;
  }
  function merge(old, rowExtra, present) {
    const e = Object.assign({}, old || {});
    (present || Object.keys(rowExtra || {})).forEach((k) => { const v = (rowExtra || {})[k]; if (v == null || String(v).trim() === '') delete e[k]; else e[k] = String(v).trim(); });
    return e;
  }
  function formHtml(entity, extra) {
    const x = extras(entity); if (!x.length) return '';
    return `<div class="fhf-form" data-fhf="${esc(entity)}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:0 12px">${x.map((c) => `<div class="form-row"><label>${esc(c.label)}</label><input data-fhfk="${esc(c.key)}" value="${esc((extra || {})[c.key] || '')}"></div>`).join('')}</div>`;
  }
  function formRead(entity, root, oldExtra) {
    const e = Object.assign({}, oldExtra || {});
    (root || document).querySelectorAll(`.fhf-form[data-fhf="${entity}"] [data-fhfk]`).forEach((i) => { const t = i.value.trim(); if (t) e[i.dataset.fhfk] = t; else delete e[i.dataset.fhfk]; });
    return e;
  }
  async function log(action, label) { try { await sb.from('activity_log').insert({ actor_id: state.user.id, action, entity_type: 'Columns', entity_label: label }); } catch (_e) {} }

  async function manage(entity, onDone) {
    if (!isSA()) { say('Only the Super Admin can change columns.'); return; }
    await refresh(true);
    if (missing) { say('Please run migration_131.sql and migration_132.sql in Supabase first.'); return; }
    const d = DEF[entity] || { title: entity, b: [] }; if (onDone) CB[entity] = onDone;
    const list = cols(entity);
    openModal(`<div style="max-width:700px"><h2 style="margin-top:0">⚙ Columns — ${esc(d.title)}</h2>
      <p class="hint" style="margin-top:-4px">Rename, reorder (↑ ↓), hide or show columns, and add your own. The <b>Template</b>, <b>Excel upload</b>, <b>Download</b> and <b>Edit</b> form follow by themselves. A hidden column keeps what was saved in it. Columns marked 🔒 are needed and cannot be hidden. Every change is kept in the Activity Log.</p>
      <div style="max-height:52vh;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px"><thead><tr><th style="text-align:left;padding:6px">Column name</th><th style="padding:6px;text-align:left">Kind</th><th style="padding:6px">Show</th><th style="padding:6px">Order</th></tr></thead>
      <tbody id="fhf-b">${list.map((c, i) => `<tr data-k="${esc(c.key)}" data-b="${c.builtin ? 1 : 0}" style="border-top:1px solid #eef0f6"><td style="padding:4px 6px"><input data-l value="${esc(c.label)}" style="width:100%">${c.builtin && norm(c.label) !== norm(c.std) ? `<div class="hint" style="font-size:11px">normal name: ${esc(c.std)}</div>` : ''}</td>
        <td class="hint" style="padding:4px 6px;white-space:nowrap">${c.builtin ? (c.req ? '🔒 standard' : 'standard') : 'your column'}</td>
        <td style="text-align:center"><input type="checkbox" data-a ${c.hidden ? '' : 'checked'} ${c.req ? 'disabled' : ''}></td>
        <td style="text-align:center;white-space:nowrap"><button type="button" class="btn small outline" data-up ${i ? '' : 'disabled'}>↑</button> <button type="button" class="btn small outline" data-dn ${i < list.length - 1 ? '' : 'disabled'}>↓</button></td></tr>`).join('')}</tbody></table></div>
      <div style="display:flex;gap:8px;margin:12px 0"><input id="fhf-new" placeholder="New column name, e.g. Warranty till" style="flex:1"><button type="button" class="btn small outline" id="fhf-add">+ Add column</button></div>
      <div style="display:flex;gap:8px"><button type="button" class="btn" id="fhf-save">Save</button><button type="button" class="btn outline" id="fhf-reset" title="Normal names, order and all standard columns shown (your columns stay)">Reset standard columns</button></div></div>`);
    const tb = document.getElementById('fhf-b');
    const fixBtns = () => { const trs = [...tb.children]; trs.forEach((tr, i) => { tr.querySelector('[data-up]').disabled = !i; tr.querySelector('[data-dn]').disabled = i === trs.length - 1; }); };
    tb.addEventListener('click', (e) => { const tr = e.target.closest('tr'); if (!tr) return;
      if (e.target.matches('[data-up]') && tr.previousElementSibling) { tb.insertBefore(tr, tr.previousElementSibling); fixBtns(); }
      if (e.target.matches('[data-dn]') && tr.nextElementSibling) { tb.insertBefore(tr.nextElementSibling, tr); fixBtns(); } });
    document.getElementById('fhf-add').onclick = () => {
      const lab = document.getElementById('fhf-new').value.trim(); if (!lab) { say('Type the column name.'); return; }
      if ([...tb.querySelectorAll('[data-l]')].some((i) => norm(i.value) === norm(lab)) || d.b.some((b) => norm(b.label) === norm(lab))) { say('There is already a column with this name.'); return; }
      let key = slug(lab); const keys = new Set([...tb.children].map((t) => t.dataset.k)); while (keys.has(key)) key += '_2';
      tb.insertAdjacentHTML('beforeend', `<tr data-k="${esc(key)}" data-b="0" data-new="1" style="border-top:1px solid #eef0f6"><td style="padding:4px 6px"><input data-l value="${esc(lab)}" style="width:100%"></td><td class="hint" style="padding:4px 6px">your column (new)</td><td style="text-align:center"><input type="checkbox" data-a checked></td><td style="text-align:center;white-space:nowrap"><button type="button" class="btn small outline" data-up>↑</button> <button type="button" class="btn small outline" data-dn disabled>↓</button></td></tr>`);
      document.getElementById('fhf-new').value = ''; fixBtns();
    };
    document.getElementById('fhf-reset').onclick = async () => {
      if (!confirm('Put the standard columns back to their normal names and order, and show them all? Your own columns are not changed.')) return;
      const ids = ROWS.filter((r) => r.entity === entity && kindOf(r) === 'builtin').map((r) => r.id);
      if (ids.length) { const { error } = await sb.from('fh_custom_fields').delete().in('id', ids); if (error) { say(error.message); return; } }
      await log('reset standard columns', d.title); await refresh(true); closeModal(); say('Standard columns reset'); if (CB[entity]) CB[entity]();
    };
    document.getElementById('fhf-save').onclick = async (ev) => {
      ev.target.disabled = true; const changes = [];
      const trs = [...tb.children];
      for (let i = 0; i < trs.length; i++) {
        const tr = trs[i], key = tr.dataset.k, b = tr.dataset.b === '1', sort = (i + 1) * 10;
        const label = tr.querySelector('[data-l]').value.trim(), active = tr.querySelector('[data-a]').checked || (b && (d.b.find((x) => x.key === key) || {}).req);
        const old = ROWS.find((r) => r.entity === entity && r.key === key && kindOf(r) === (b ? 'builtin' : 'extra'));
        const before = list.find((c) => c.key === key && c.builtin === b);
        if (!label) { ev.target.disabled = false; say('A column name cannot be empty.'); return; }
        if (old) {
          if (old.label === label && old.active === active && old.sort === sort) continue;
          const { error } = await sb.from('fh_custom_fields').update({ label, active, sort, updated_at: new Date().toISOString() }).eq('id', old.id);
          if (error) { ev.target.disabled = false; say(error.message); return; }
        } else {
          if (b && before && before.label === label && !before.hidden === active && before.sort === sort) continue;
          const { error } = await sb.from('fh_custom_fields').insert({ entity, key, label, active, sort, kind: b ? 'builtin' : 'extra' });
          if (error) { ev.target.disabled = false; say(/kind/.test(error.message) ? 'Please run migration_132.sql in Supabase first.' : error.message); return; }
        }
        if (!before) changes.push('added "' + label + '"');
        else { if (before.label !== label) changes.push('renamed "' + before.label + '" → "' + label + '"'); if (!before.hidden !== active) changes.push((active ? 'showed' : 'hid') + ' "' + label + '"'); }
      }
      const orderBefore = list.map((c) => c.key).join(','), orderNow = trs.filter((t) => !t.dataset.new).map((t) => t.dataset.k).join(',');
      if (orderBefore !== orderNow) changes.push('changed the order');
      if (changes.length) await log('changed columns', d.title + ': ' + changes.join('; ').slice(0, 450));
      await refresh(true); closeModal(); say(changes.length ? 'Columns saved' : 'Nothing changed'); if (CB[entity]) CB[entity]();
    };
  }
  function button(entity, onDone) { if (onDone) CB[entity] = onDone; return isSA() ? `<button type="button" class="btn small outline" data-fhf-cols="${esc(entity)}" title="Rename, reorder, hide or add columns (template, upload, download, form)">⚙ Columns</button>` : ''; }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-fhf-cols]'); if (b) { e.preventDefault(); manage(b.dataset.fhfCols); } }, true);

  // v264 compatibility (POS)
  async function load(entity, force) { await refresh(force); return extras(entity); }
  window.FHF = { v: 2, def, cols, extras, table, json, remap, merge, formHtml, formRead, manage, button, refresh, load, loadAll: async (e) => { await refresh(true); return cols(e).filter((c) => !c.builtin); }, slug, norm };
  // load once after sign-in
  let tries = 0; const t = setInterval(() => { try { if (state && state.user) { clearInterval(t); refresh(true); } } catch (_e) {} if (++tries > 120) clearInterval(t); }, 500);
})();
