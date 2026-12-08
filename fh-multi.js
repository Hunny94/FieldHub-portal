// =====================================================================================
// fh-multi.js (v179) — filter boxes where you can tick several choices, with "Select all".
// Add-on file. A page turns a filter <select> into a tick-list with fhMulti(select).
// The <select> stays in the page (hidden), so the page's own code keeps working:
//   nothing ticked / all ticked = "All"     → select.value = ''
//   one ticked                               → select.value = that choice
//   several ticked                           → select.value = '__multi__', the list is in fhMv(select)
// Pages read the choices with fhMv(select) → [] means "all".
// TO REMOVE IT: delete this file and its line in index.html (pages fall back to normal single boxes).
// =====================================================================================
(function () {
  'use strict';
  const MULTI = '__multi__';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fhMv(el) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (!el) return [];
    if (el.value === MULTI) { try { const a = JSON.parse(el.dataset.multi || '[]'); return Array.isArray(a) ? a : []; } catch (_e) { return []; } }
    return el.value ? [el.value] : [];
  }
  function choices(el) { return [...el.options].filter((o) => o.value !== '' && o.value !== MULTI && !o.disabled).map((o) => ({ v: o.value, t: o.textContent })); }
  function fhMvSet(el, arr, quiet) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (!el) return;
    const have = new Set(choices(el).map((c) => c.v));
    const list = (Array.isArray(arr) ? arr : (arr ? [arr] : [])).filter((v) => have.has(v));
    if (!list.length || list.length === have.size) { el.value = ''; delete el.dataset.multi; }
    else if (list.length === 1) { el.value = list[0]; delete el.dataset.multi; }
    else {
      let o = el.querySelector('option[value="' + MULTI + '"]');
      if (!o) { o = document.createElement('option'); o.value = MULTI; o.hidden = true; el.appendChild(o); }
      o.textContent = list.length + ' selected';
      el.dataset.multi = JSON.stringify(list); el.value = MULTI;
    }
    paint(el);
    if (!quiet) el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function allText(el) { const o = el.querySelector('option[value=""]'); return o ? o.textContent.trim() : 'All'; }
  function noun(el) { return allText(el).replace(/^all\s+/i, '').trim() || 'Choices'; }
  function paint(el) {
    const b = el.__fhmBtn; if (!b) return;
    const v = fhMv(el), map = new Map(choices(el).map((c) => [c.v, c.t]));
    const lbl = !v.length ? allText(el) : v.length === 1 ? (map.get(v[0]) || v[0]) : noun(el) + ': ' + v.length + ' selected';
    b.querySelector('.fhm-t').textContent = lbl;
    b.classList.toggle('on', v.length > 0);
    b.title = v.length > 1 ? v.map((x) => map.get(x) || x).join(', ') : lbl;
  }

  let openEl = null;
  function close() {
    const p = document.getElementById('fhm-pan'); if (p) p.remove();
    if (openEl && openEl.__fhmBtn) { openEl.__fhmBtn.setAttribute('aria-expanded', 'false'); }
    openEl = null;
    document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', key, true);
    window.removeEventListener('resize', close); window.removeEventListener('scroll', reposition, true);
  }
  function outside(e) { if (!e.target.closest('#fhm-pan') && !(openEl && e.target.closest('.fhm-btn') === openEl.__fhmBtn)) close(); }
  function key(e) { if (e.key === 'Escape') { const b = openEl && openEl.__fhmBtn; close(); if (b) b.focus(); } }
  function reposition() {
    const p = document.getElementById('fhm-pan'); if (!p || !openEl) return;
    const r = openEl.__fhmBtn.getBoundingClientRect(), w = Math.max(240, Math.min(340, r.width + 60));
    p.style.width = Math.min(w, window.innerWidth - 16) + 'px';
    p.style.left = Math.max(8, Math.min(window.innerWidth - p.offsetWidth - 8, r.left)) + 'px';
    const below = window.innerHeight - r.bottom - 8, h = Math.min(380, Math.max(below, r.top - 8));
    p.style.maxHeight = h + 'px';
    p.style.top = (below >= 220 || below >= r.top ? r.bottom + 6 : Math.max(8, r.top - 6 - Math.min(p.scrollHeight, h))) + 'px';
  }
  function open(el) {
    if (openEl === el) { close(); return; }
    close(); openEl = el;
    const list = choices(el), sel = new Set(fhMv(el));
    const p = document.createElement('div'); p.id = 'fhm-pan'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', allText(el));
    p.innerHTML = (list.length > 8 ? '<input type="search" class="fhm-q" placeholder="Search…" aria-label="Search the choices" autocomplete="off">' : '') +
      '<label class="fhm-row fhm-all"><input type="checkbox" data-all><span>Select all</span></label><div class="fhm-list">' +
      list.map((c) => '<label class="fhm-row"><input type="checkbox" value="' + esc(c.v) + '"' + (sel.has(c.v) ? ' checked' : '') + '><span>' + esc(c.t) + '</span></label>').join('') +
      '</div><div class="fhm-foot"><button type="button" class="fhm-clear">Clear</button><button type="button" class="fhm-done">Done</button></div>';
    document.body.appendChild(p);
    const boxes = () => [...p.querySelectorAll('.fhm-list input')];
    const allBox = p.querySelector('[data-all]');
    const syncAll = () => { const vis = boxes().filter((b) => b.closest('.fhm-row').style.display !== 'none'); const n = vis.filter((b) => b.checked).length; allBox.checked = vis.length > 0 && n === vis.length; allBox.indeterminate = n > 0 && n < vis.length; };
    const apply = () => { fhMvSet(el, boxes().filter((b) => b.checked).map((b) => b.value)); syncAll(); };
    syncAll();
    p.addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches('[data-all]')) { boxes().forEach((b) => { if (b.closest('.fhm-row').style.display !== 'none') b.checked = t.checked; }); }
      if (t.matches('input[type=checkbox]')) apply();
    });
    const q = p.querySelector('.fhm-q');
    if (q) q.addEventListener('input', () => { const s = q.value.trim().toLowerCase(); boxes().forEach((b) => { b.closest('.fhm-row').style.display = !s || b.parentNode.textContent.toLowerCase().includes(s) ? '' : 'none'; }); syncAll(); });
    p.querySelector('.fhm-clear').onclick = () => { boxes().forEach((b) => { b.checked = false; }); apply(); };
    p.querySelector('.fhm-done').onclick = () => { const b = el.__fhmBtn; close(); if (b) b.focus(); };
    el.__fhmBtn.setAttribute('aria-expanded', 'true');
    reposition();
    setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', key, true); window.addEventListener('resize', close); window.addEventListener('scroll', reposition, true); (q || allBox).focus(); }, 0);
  }

  function fhMulti(el) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (!el || el.__fhm || el.multiple) return el;
    el.__fhm = 1;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'fhm-btn';
    b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<span class="fhm-t"></span><span class="fhm-c" aria-hidden="true">▾</span>';
    b.style.minWidth = Math.max(120, Math.min(220, el.offsetWidth || 150)) + 'px';
    b.onclick = (e) => { e.preventDefault(); open(el); };
    el.__fhmBtn = b; el.style.display = 'none'; el.setAttribute('aria-hidden', 'true'); el.tabIndex = -1;
    el.insertAdjacentElement('afterend', b);
    el.addEventListener('change', () => paint(el));
    // options rebuilt by the page (e.g. sub-regions after a region): keep the label right
    new MutationObserver(() => paint(el)).observe(el, { childList: true });
    paint(el);
    return el;
  }
  function fhMultiRefresh(root) { (root || document).querySelectorAll('select').forEach((s) => { if (s.__fhmBtn) paint(s); }); }

  const css = document.createElement('style'); css.id = 'fhm-css';
  css.textContent = `
    .fhm-btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px;height:42px;max-width:260px;padding:0 12px 0 14px;border:1px solid #D6DAEC;border-radius:12px;background:#fff;color:#151C3F;font:500 14px/1.2 Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 1px 2px rgba(20,28,80,.06);transition:border-color .15s,box-shadow .15s}
    .fhm-btn:hover{border-color:#8e9ee0}
    .fhm-btn:focus-visible{outline:2px solid #4a63ff;outline-offset:2px}
    .fhm-btn.on{border-color:#1E2A6E;background:#DFE5FF;font-weight:700}
    .fhm-btn .fhm-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .fhm-btn .fhm-c{font-size:12px;opacity:.7}
    html.fh-dark .fhm-btn{background:#141a3f;color:#E8ECFF;border-color:#2B3470}
    html.fh-dark .fhm-btn.on{background:#27317A;border-color:#8DA0FF}
    #fhm-pan{position:fixed;z-index:10080;box-sizing:border-box;display:flex;flex-direction:column;background:#fff;color:#151C3F;border:1px solid #D6DAEC;border-radius:14px;box-shadow:0 18px 40px rgba(20,28,80,.25);padding:8px;font:14px/1.3 Inter,system-ui,sans-serif}
    html.fh-dark #fhm-pan{background:#171E46;color:#E8ECFF;border-color:#2B3470}
    #fhm-pan .fhm-q{box-sizing:border-box;width:100%;margin:0 0 6px;padding:9px 12px;border:1px solid #D6DAEC;border-radius:10px;font:inherit;background:#fff;color:inherit}
    html.fh-dark #fhm-pan .fhm-q{background:#0D1230;border-color:#2B3470}
    #fhm-pan .fhm-list{overflow-y:auto;min-height:0;flex:1 1 auto;overscroll-behavior:contain}
    #fhm-pan .fhm-row{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:9px;cursor:pointer;min-height:40px;box-sizing:border-box}
    #fhm-pan .fhm-row:hover{background:rgba(30,42,110,.06)} html.fh-dark #fhm-pan .fhm-row:hover{background:rgba(255,255,255,.06)}
    #fhm-pan .fhm-row input{width:18px;height:18px;margin:0;accent-color:#1E2A6E;flex:0 0 18px}
    html.fh-dark #fhm-pan .fhm-row input{accent-color:#8DA0FF}
    #fhm-pan .fhm-all{font-weight:700;border-bottom:1px solid #D6DAEC;border-radius:9px 9px 0 0;margin-bottom:4px}
    html.fh-dark #fhm-pan .fhm-all{border-bottom-color:#2B3470}
    #fhm-pan .fhm-foot{display:flex;justify-content:space-between;gap:8px;padding-top:8px;margin-top:4px;border-top:1px solid #D6DAEC}
    html.fh-dark #fhm-pan .fhm-foot{border-top-color:#2B3470}
    #fhm-pan .fhm-foot button{all:unset;cursor:pointer;padding:8px 14px;border-radius:9px;font-weight:700;font-size:13.5px}
    #fhm-pan .fhm-clear{color:#5C6480} html.fh-dark #fhm-pan .fhm-clear{color:#AAB3D6}
    #fhm-pan .fhm-done{background:#1E2A6E;color:#fff} html.fh-dark #fhm-pan .fhm-done{background:#8DA0FF;color:#0D1233}
    #fhm-pan .fhm-foot button:focus-visible{outline:2px solid #4a63ff;outline-offset:2px}
  `;
  document.head.appendChild(css);
  window.fhMv = fhMv; window.fhMvSet = fhMvSet; window.fhMulti = fhMulti; window.fhMultiRefresh = fhMultiRefresh;
})();
