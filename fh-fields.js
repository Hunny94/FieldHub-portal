// fh-fields.js — v264 (31 Dec 2026): your own extra columns for a page (needs migration_131.sql)
//   window.FHF.load(entity)   → [{ key, label, active, sort }] (active ones first; cached 60 s)
//   window.FHF.manage(entity, title, onDone) → pop-up: add a column, rename it, switch it off/on, change the order.
//   A switched-off column disappears from the template / upload / form, but the data already saved is kept.
//   Used by POS now (entity 'pos'); other pages can use the same list later.
(function () {
  'use strict';
  if (window.FHF) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (m) => { try { toast(m); } catch (_e) { alert(m); } };
  const cache = new Map();
  const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'col';
  async function loadAll(entity, force) {
    const c = cache.get(entity); if (c && !force && Date.now() - c.at < 60000) return c.list;
    const { data, error } = await sb.from('fh_custom_fields').select('*').eq('entity', entity).order('sort').order('label');
    const list = error ? [] : (data || []);
    cache.set(entity, { at: Date.now(), list, missing: !!error });
    return list;
  }
  async function load(entity, force) { return (await loadAll(entity, force)).filter((f) => f.active); }
  async function manage(entity, title, onDone) {
    const list = await loadAll(entity, true);
    if ((cache.get(entity) || {}).missing) { say('Please run migration_131.sql in Supabase first.'); return; }
    const BUILT = ((window.FHF_BUILTIN || {})[entity] || []).map((x) => x.toLowerCase());
    openModal(`<div style="max-width:620px"><h2 style="margin-top:0">⚙ Columns — ${esc(title || entity)}</h2>
      <p class="hint" style="margin-top:-4px">Add your own columns. They appear by themselves in the <b>Template</b>, the <b>Excel upload</b>, the <b>Download</b> and the <b>Edit</b> form. Switching a column off hides it; what was saved in it is kept and comes back if you switch it on again.</p>
      <table style="width:100%;border-collapse:collapse;font-size:13.5px"><thead><tr><th style="text-align:left;padding:6px">Column name (as in Excel)</th><th style="padding:6px">On</th><th style="padding:6px">Order</th></tr></thead>
      <tbody id="fhf-b">${list.map((f) => `<tr data-id="${f.id}"><td style="padding:4px 6px"><input data-l value="${esc(f.label)}" style="width:100%"></td><td style="text-align:center"><input type="checkbox" data-a ${f.active ? 'checked' : ''}></td><td style="text-align:center"><input type="number" data-s value="${f.sort}" style="width:70px"></td></tr>`).join('') || '<tr><td colspan="3" class="hint" style="padding:8px">No extra columns yet.</td></tr>'}</tbody></table>
      <div style="display:flex;gap:8px;margin:12px 0"><input id="fhf-new" placeholder="New column name, e.g. Warranty till" style="flex:1"><button type="button" class="btn small outline" id="fhf-add">+ Add</button></div>
      <button type="button" class="btn" id="fhf-save">Save</button></div>`);
    document.getElementById('fhf-add').onclick = async () => {
      const lab = document.getElementById('fhf-new').value.trim(); if (!lab) { say('Type the column name.'); return; }
      if (BUILT.includes(lab.toLowerCase()) || list.some((f) => f.label.toLowerCase() === lab.toLowerCase())) { say('There is already a column with this name.'); return; }
      let key = slug(lab); while (list.some((f) => f.key === key)) key += '_2';
      const { error } = await sb.from('fh_custom_fields').insert({ entity, key, label: lab, sort: (list.reduce((m, f) => Math.max(m, f.sort), 0) || 0) + 10 });
      if (error) { say(error.message); return; }
      try { await sb.from('activity_log').insert({ actor_id: state.user.id, action: 'added a column', entity_type: 'settings', entity_label: (title || entity) + ': ' + lab }); } catch (_e) {}
      say('Column added'); try { closeModal(); } catch (_e) {} manage(entity, title, onDone); if (onDone) onDone();
    };
    document.getElementById('fhf-save').onclick = async () => {
      const rows = [...document.querySelectorAll('#fhf-b tr[data-id]')];
      for (const tr of rows) {
        const f = list.find((x) => x.id === tr.dataset.id); if (!f) continue;
        const label = tr.querySelector('[data-l]').value.trim() || f.label, active = tr.querySelector('[data-a]').checked, sort = Number(tr.querySelector('[data-s]').value) || f.sort;
        if (label === f.label && active === f.active && sort === f.sort) continue;
        const { error } = await sb.from('fh_custom_fields').update({ label, active, sort, updated_at: new Date().toISOString() }).eq('id', f.id);
        if (error) { say(error.message); return; }
      }
      cache.delete(entity); closeModal(); say('Saved'); if (onDone) onDone();
    };
  }
  window.FHF = { load, loadAll, manage, slug };
})();
