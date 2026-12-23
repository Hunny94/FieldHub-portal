// fh-review.js — v218 (23 Dec 2026)
// "Check before saving" window used across the portal when a save would change or remove data that is already saved.
//   const ok = await fhReview({ title, intro, rows: [{ what, old, now, kind: 'chg' | 'del' | 'add' }], groups: [{ head, rows }], warn, ok: 'Save' });
//   fhDiff(oldObj, newObj, labels) → rows for the fields that really change (labels: { key: 'Label' } or { key: ['Label', fmt] }).
// It opens on top of any other window and never saves anything itself.
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function css() {
    if (document.getElementById('fhr-css')) return;
    const st = document.createElement('style'); st.id = 'fhr-css';
    st.textContent = `
.fhr-ov{position:fixed;inset:0;z-index:100050;background:rgba(15,20,45,.45);display:flex;align-items:center;justify-content:center;padding:14px;animation:fhrIn .16s ease-out}
@keyframes fhrIn{from{opacity:0}to{opacity:1}}
.fhr{background:#fff;border-radius:16px;box-shadow:0 24px 60px rgba(15,20,45,.35);width:min(680px,100%);max-height:88vh;display:flex;flex-direction:column;overflow:hidden;font-size:13px;color:#24305e}
.fhr-h{padding:16px 18px 8px;display:flex;gap:10px;align-items:flex-start}
.fhr-h .ic{flex:none;width:34px;height:34px;border-radius:50%;background:#fff1d6;color:#a35a00;display:flex;align-items:center;justify-content:center;font-size:18px}
.fhr-h .ic.red{background:#ffe3e0;color:#b3261e}
.fhr-h h3{margin:0;font-size:17px;color:#1E2A6E}.fhr-h p{margin:3px 0 0;color:#5a6385;line-height:1.45}
.fhr-b{padding:4px 18px 10px;overflow:auto}
.fhr-g{margin:10px 0 4px;font-weight:700;color:#1E2A6E;font-size:13px}
.fhr-t{width:100%;border-collapse:collapse}
.fhr-t th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:#7a83a6;padding:5px 8px;border-bottom:1px solid #e6e9f3;background:#f7f8fc}
.fhr-t td{padding:6px 8px;border-bottom:1px solid #eef0f6;vertical-align:top}
.fhr-t .o{color:#8a90a8;text-decoration:line-through;text-decoration-color:#c9ccd9}
.fhr-t .n{font-weight:600;color:#1E2A6E}
.fhr-t tr.del td{background:#fff4f3}.fhr-t tr.del .n{color:#b3261e}
.fhr-t tr.add td .n{color:#1f7a45}
.fhr-w{margin:10px 0 0;padding:8px 11px;border-radius:9px;border:1px solid #f1b5b0;border-left:4px solid #d93025;background:#fff4f3;color:#7a1f19;line-height:1.45}
.fhr-f{display:flex;gap:8px;justify-content:flex-end;padding:12px 18px;border-top:1px solid #eef0f6;background:#fafbfe;flex-wrap:wrap}
.fhr-f button{height:36px;padding:0 16px;border-radius:10px;font:inherit;font-weight:600;cursor:pointer;border:1px solid #d6dbec;background:#fff;color:#33406e}
.fhr-f button.go{background:#1E2A6E;border-color:#1E2A6E;color:#fff}.fhr-f button.go.red{background:#b3261e;border-color:#b3261e}
html.fh-dark .fhr{background:#161b30;color:#d5daf5}html.fh-dark .fhr-h h3,html.fh-dark .fhr-g,html.fh-dark .fhr-t .n{color:#e6e9ff}
html.fh-dark .fhr-h p{color:#aab2d6}html.fh-dark .fhr-t th{background:#1f2540;border-color:#2e365a;color:#97a0c8}html.fh-dark .fhr-t td{border-color:#262d4a}
html.fh-dark .fhr-t tr.del td{background:#3a1a1c}html.fh-dark .fhr-t tr.del .n{color:#ff8a80}html.fh-dark .fhr-w{background:#3a1a1c;border-color:#7a2f2a;color:#ffcdc7}
html.fh-dark .fhr-f{background:#1a2036;border-color:#262d4a}html.fh-dark .fhr-f button{background:#1a2036;border-color:#343d63;color:#d5daf5}html.fh-dark .fhr-f button.go{background:#4a5bd0;border-color:#4a5bd0;color:#fff}html.fh-dark .fhr-f button.go.red{background:#b3261e;border-color:#b3261e}`;
    document.head.appendChild(st);
  }
  const show = (v) => (v === null || v === undefined || v === '' ? '—' : esc(v));
  function table(rows) {
    return `<table class="fhr-t"><thead><tr><th>What</th><th>Saved now</th><th>After saving</th></tr></thead><tbody>${rows.map((r) => `<tr class="${r.kind || ''}"><td>${esc(r.what)}</td><td class="${r.kind === 'add' ? '' : 'o'}">${r.kind === 'add' ? '<i>new</i>' : show(r.old)}</td><td class="n">${r.kind === 'del' ? (r.now != null && r.now !== '' ? esc(r.now) : 'Removed') : show(r.now)}</td></tr>`).join('')}</tbody></table>`;
  }
  window.fhReview = function (o) {
    css(); o = o || {};
    const groups = o.groups || (o.rows ? [{ head: '', rows: o.rows }] : []);
    const anyDel = o.danger || groups.some((g) => (g.rows || []).some((r) => r.kind === 'del'));
    return new Promise((resolve) => {
      const ov = document.createElement('div'); ov.className = 'fhr-ov';
      ov.innerHTML = `<div class="fhr" role="dialog" aria-modal="true"><div class="fhr-h"><div class="ic ${anyDel ? 'red' : ''}">${anyDel ? '⚠' : '✎'}</div><div><h3>${esc(o.title || 'Check before saving')}</h3><p>${o.intro || 'These saved details will change. Please check them, then decide.'}</p></div></div>
        <div class="fhr-b">${groups.map((g) => `${g.head ? `<div class="fhr-g">${esc(g.head)}</div>` : ''}${(g.rows || []).length ? table(g.rows) : ''}${g.note ? `<div class="fhr-g" style="font-weight:400;color:#6b7392">${g.note}</div>` : ''}`).join('')}${o.warn ? `<div class="fhr-w">⚠ ${o.warn}</div>` : ''}</div>
        <div class="fhr-f"><button type="button" data-x>Go back — don't save</button><button type="button" class="go ${anyDel ? 'red' : ''}" data-ok>${esc(o.ok || 'Yes, save these changes')}</button></div></div>`;
      const done = (v) => { document.removeEventListener('keydown', key, true); ov.remove(); resolve(v); };
      const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(false); } };
      document.addEventListener('keydown', key, true);
      ov.querySelector('[data-x]').onclick = () => done(false);
      ov.querySelector('[data-ok]').onclick = () => done(true);
      ov.onclick = (e) => { if (e.target === ov) done(false); };
      document.body.appendChild(ov);
      setTimeout(() => { const b = ov.querySelector('[data-x]'); if (b) b.focus(); }, 30);
    });
  };
  const norm = (v) => (v === null || v === undefined ? '' : typeof v === 'number' ? String(v) : String(v).trim());
  window.fhDiff = function (oldObj, newObj, labels) {
    const out = []; oldObj = oldObj || {}; newObj = newObj || {};
    Object.keys(labels).forEach((k) => {
      if (!(k in newObj)) return;
      const L = labels[k], name = Array.isArray(L) ? L[0] : L, fmt = Array.isArray(L) && L[1] ? L[1] : (v) => v;
      const a = norm(oldObj[k]), b = norm(newObj[k]);
      const same = a === b || (a !== '' && b !== '' && !isNaN(+a) && !isNaN(+b) && +a === +b);
      if (!same) out.push({ what: name, old: a === '' ? '' : fmt(oldObj[k]), now: b === '' ? '' : fmt(newObj[k]) });
    });
    return out;
  };
})();
