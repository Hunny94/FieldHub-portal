// rq-tat.js — v258 (30 Dec 2026)
//   Requests page (staff only: Super Admin, Admin, Inventory Coordinator, POC, Area Incharge, Coordinator …):
//   small TAT cards above the search / filters box — Overall + one card per category.
//   TAT = time from "raised" to "resolved" (or closed, if it has no resolved time). Uses the requests this person
//   can see on the page, the period chosen here (or the From / To dates and Handler chosen in the filters).
//   Each card: average TAT, how many were finished within the category's TAT (hours, from Settings → Categories),
//   and how many are open now (and how many of them are already past the TAT). Click a category card = filter by it.
(function () {
  'use strict';
  if (window.__fhRqTat) return; window.__fhRqTat = true;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const K = { per: '30', open: false };
  try { const v = localStorage.getItem('fh_rqtat_per'); if (v) K.per = v; } catch (_e) {}

  const css = document.createElement('style'); css.id = 'rqt-css';
  css.textContent = `
  .rqt{margin:0 0 12px}.rqt-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 8px}
  .rqt-h b{font:700 13.5px var(--font-display,'Space Grotesk',sans-serif);color:#1E2A6E}.rqt-h .s{font-size:12px;color:#6a7397}
  .rqt-h select{height:30px;border:1px solid #dfe3f0;border-radius:9px;padding:0 8px;font-size:12.5px;background:#fff}
  .rqt-h .t{margin-left:auto;all:unset;cursor:pointer;font-size:12px;font-weight:600;color:#1E2A6E;background:#EEF1FA;border:1px solid rgba(30,42,110,.18);border-radius:99px;padding:4px 11px}
  .rqt-row{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:thin}
  .rqt-c{flex:0 0 auto;min-width:150px;max-width:190px;background:rgba(255,255,255,.8);border:1px solid #e6e9f4;border-radius:14px;padding:9px 12px;cursor:pointer;transition:transform .12s,box-shadow .12s}
  .rqt-c:hover{transform:translateY(-1px);box-shadow:0 8px 18px -12px rgba(20,28,80,.45)}
  .rqt-c.all{background:linear-gradient(135deg,#1E2A6E,#3b4aa8);color:#fff;border-color:transparent;cursor:default}
  .rqt-c.on{outline:2px solid #4a5bc2}
  .rqt-c .n{font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#1E2A6E}.rqt-c.all .n{color:#fff}
  .rqt-c .v{font:800 20px var(--font-display,'Space Grotesk',sans-serif);line-height:1.2;margin-top:2px}
  .rqt-c .v small{font-size:11.5px;font-weight:600;opacity:.75;margin-left:4px}
  .rqt-c .m{font-size:11.5px;color:#6a7397;line-height:1.35}.rqt-c.all .m{color:#dfe4ff}
  .rqt-c .ok{color:#1e7e34;font-weight:700}.rqt-c .bad{color:#b3261e;font-weight:700}.rqt-c.all .ok{color:#9ff0bb}.rqt-c.all .bad{color:#ffc2bb}
  html.fh-dark .rqt-c{background:rgba(255,255,255,.04);border-color:#2c3672}html.fh-dark .rqt-c .n,html.fh-dark .rqt-h b{color:#dfe4ff}html.fh-dark .rqt-c .m{color:#aab3e0}
  html.fh-dark .rqt-h select{background:#10163a;border-color:#2c3672;color:#eef1ff}html.fh-dark .rqt-h .t{background:#222A5E;color:#E8ECFF;border-color:rgba(255,255,255,.16)}`;
  document.head.appendChild(css);

  const staff = () => { try { return state && state.profile && state.profile.role !== 'rider'; } catch (_e) { return false; } };
  const fmt = (h) => h == null || !isFinite(h) ? '—' : h < 1 ? Math.max(1, Math.round(h * 60)) + ' min' : h < 48 ? (Math.round(h * 10) / 10) + ' h' : (Math.round(h / 24 * 10) / 10) + ' days';
  const endOf = (r) => r.resolved_at || (r.status === 'closed' ? (r.closed_at || null) : null);
  const pk = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });

  function draw() {
    const main = document.getElementById('main-content'); if (!main || state.view !== 'requests' || !staff()) return;
    const bar = main.querySelector('.rq-bar'); if (!bar) return;
    const R = (typeof currentRequestsList !== 'undefined' && currentRequestsList) || [];
    let box = main.querySelector('.rqt');
    if (!box) { box = document.createElement('div'); box.className = 'rqt'; }
    if (box.nextElementSibling !== bar) bar.before(box);
    // the same handler / dates the filters use
    const H = (document.getElementById('req-h') || {}).value || '', F = (document.getElementById('req-from') || {}).value || '', T = (document.getElementById('req-to') || {}).value || '';
    const C = (document.getElementById('req-cat') || {}).value || '';
    const from = F || (K.per === 'all' ? '' : pk(Date.now() - (+K.per - 1) * 864e5)), to = T || '';
    const inH = (r) => !H || (H === 'none' ? !r.assigned_poc_id : r.assigned_poc_id === H);
    const cats = (state.categories || []), tatOf = (name, id) => { const c = cats.find((x) => (id && x.id === id) || x.name === name); const v = c && Number(c.tat_hours); return v > 0 ? v : null; };
    const done = [], open = [];
    R.forEach((r) => {
      if (!inH(r) || r.status === 'cancelled') return;
      if (r.status === 'open' || r.status === 'in_progress') { open.push(r); return; }
      const e = endOf(r); if (!e) return;
      const d = pk(r.created_at); if (from && d < from) return; if (to && d > to) return;
      done.push({ r, h: (new Date(e) - new Date(r.created_at)) / 36e5 });
    });
    const group = new Map();
    const add = (k, x, isOpen) => { if (!group.has(k)) group.set(k, { name: k, id: x.category_id, hs: [], within: 0, withT: 0, open: 0, late: 0 }); const g = group.get(k);
      if (isOpen) { g.open++; const t = tatOf(x.category, x.category_id); if (t && (Date.now() - new Date(x.created_at)) / 36e5 > t) g.late++; }
      else { g.hs.push(x.h); const t = tatOf(x.r.category, x.r.category_id); if (t) { g.withT++; if (x.h <= t) g.within++; } } };
    done.forEach((x) => add(x.r.category || 'Other', x, false));
    open.forEach((r) => add(r.category || 'Other', r, true));
    const avg = (a) => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
    const med = (a) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
    const all = { hs: done.map((x) => x.h), within: 0, withT: 0, open: open.length, late: 0 };
    group.forEach((g) => { all.within += g.within; all.withT += g.withT; all.late += g.late; });
    const list = [...group.values()].sort((a, b) => (b.hs.length + b.open) - (a.hs.length + a.open));
    const pct = (g) => g.withT ? `<span class="${g.within / g.withT >= 0.8 ? 'ok' : 'bad'}">${Math.round(g.within / g.withT * 100)}% within TAT</span>` : '';
    const card = (g, isAll) => {
      const t = isAll ? null : tatOf(g.name, g.id);
      return `<div class="rqt-c${isAll ? ' all' : ''}${!isAll && C === g.name ? ' on' : ''}" ${isAll ? '' : `data-rqt="${esc(g.name)}" title="Click to show only ${esc(g.name)}"`}>
        <div class="n">${isAll ? 'Overall TAT' : esc(g.name)}</div>
        <div class="v">${esc(fmt(avg(g.hs)))}<small>avg</small></div>
        <div class="m">${g.hs.length} done${g.hs.length > 1 ? ' · middle ' + esc(fmt(med(g.hs))) : ''}${t ? ' · target ' + esc(fmt(t)) : ''}</div>
        <div class="m">${pct(g)}${pct(g) ? ' · ' : ''}${g.open} open${g.late ? ` · <span class="bad">${g.late} past TAT</span>` : ''}</div></div>`;
    };
    const perSel = `<select id="rqt-per" title="Requests raised in …">${[['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']].map(([v, l]) => `<option value="${v}" ${K.per === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
    const sub = (F || T) ? 'dates from the filters below' : '';
    const html = `<div class="rqt-h"><b>⏱ TAT — time to resolve</b>${F || T ? `<span class="s">${esc(sub)}</span>` : perSel}${H ? '<span class="s">· chosen handler only</span>' : ''}<span class="s">· raised → resolved</span></div>
      <div class="rqt-row">${card(all, true)}${list.map((g) => card(g, false)).join('')}</div>`;
    if (box.dataset.h !== html) { box.dataset.h = html; box.innerHTML = html;
      const s = box.querySelector('#rqt-per'); if (s) s.onchange = () => { K.per = s.value; try { localStorage.setItem('fh_rqtat_per', K.per); } catch (_e) {} box.dataset.h = ''; draw(); };
      box.querySelectorAll('[data-rqt]').forEach((c) => (c.onclick = () => {
        const sel = document.getElementById('req-cat'); if (!sel) return;
        const v = sel.value === c.dataset.rqt ? '' : c.dataset.rqt;
        if (![...sel.options].some((o) => o.value === v)) return;
        sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true }));
        box.dataset.h = ''; draw();
      }));
    }
  }
  let t = 0;
  const later = () => { if (!t) t = setTimeout(() => { t = 0; try { draw(); } catch (_e) {} }, 120); };
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('change', (e) => { if (e.target && /^req-(h|from|to|cat)$/.test(e.target.id || '')) { const b = document.querySelector('.rqt'); if (b) b.dataset.h = ''; later(); } }, true);
})();
