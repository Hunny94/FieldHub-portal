/* FieldHub — v186/v187: tidier Dashboard (look only; nothing is saved). v187: number-card lines show each day on hover;
   "Needs my action" lists roster change requests; "Requests trend" card with period, region and Opened / Closed filters.
   • The 4 number cards are shorter (smaller padding, number and trend line).
   • "Needs my action" no longer fills a whole row: it sits beside the Top performers spotlight, as a short list;
     without top performers it becomes one slim strip of buttons.
   • The summary section gets a proper header row ("Requests overview" + a Show / Hide button), so the button can
     never slide behind a card again (fixed on every page that has a summary).
   TO REMOVE: delete dash-plus.js on GitHub and its line in index.html. */
(function () {
  'use strict';
  if (window.__fhDashPlus) return; window.__fhDashPlus = true;
  const D = 'body.fhd-on #main-content';   // set below when the Dashboard is on screen
  const css = document.createElement('style'); css.id = 'fhd-css';
  css.textContent = `
  /* number cards: shorter */
  ${D} .grid-4.fh-stagger{gap:12px!important;margin-bottom:12px!important}
  ${D} .grid-4.fh-stagger .stat-card{padding:12px 16px 10px!important;min-height:0!important;display:flex;flex-direction:column}
  ${D} .grid-4.fh-stagger .stat-number{font-size:27px!important;line-height:1.1!important}
  ${D} .grid-4.fh-stagger .stat-label{font-size:12.5px!important;margin-top:1px}
  ${D} .grid-4.fh-stagger .sico{width:30px!important;height:30px!important;top:10px!important;right:12px!important}
  ${D} .grid-4.fh-stagger .fh-spark{margin-top:4px!important}
  ${D} .grid-4.fh-stagger .fh-spark svg{height:22px!important;max-height:22px}
  ${D} .grid-4.fh-stagger .fh-chg{font-size:11.5px!important;margin-top:2px!important}
  ${D} .grid-4.fh-stagger .go{margin-top:auto;padding-top:2px;font-size:11.5px!important;font-weight:600}
  ${D} .fh-spark .fhd-hit{cursor:pointer} ${D} .fh-spark .fhd-hit:hover{fill:rgba(30,42,110,.08)} html.fh-dark ${D} .fh-spark .fhd-hit:hover{fill:rgba(255,255,255,.08)}
  ${D} .fh-row .fh-week svg{max-height:170px}
  /* hero: a little shorter */
  ${D} .fh-hero{margin-bottom:12px!important}
  /* spotlight + needs row */
  .fhd-row{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(260px,1fr);gap:12px;margin:0 0 12px;align-items:stretch}
  .fhd-row>.card{margin:0!important;min-width:0}
  .fhd-row.solo{grid-template-columns:minmax(0,1fr)}
  @media (max-width:980px){.fhd-row{grid-template-columns:minmax(0,1fr)}}
  /* "Needs my action": compact list */
  ${D} .fh-needs{padding:12px 14px!important}
  ${D} .fh-needs h3{font-size:15px!important;margin:0 0 4px!important;display:flex;align-items:center;gap:8px}
  ${D} .fh-needs h3 .fhd-ok{margin-left:auto;font-size:11.5px;font-weight:700;color:#1E7A4C;background:#E8F3EC;border-radius:99px;padding:2px 9px}
  ${D} .fh-needs .fh-need{min-height:38px!important;padding:3px 6px!important;gap:10px!important}
  ${D} .fh-needs .nb{width:26px!important;height:26px!important;border-radius:8px!important;font-size:12.5px}
  ${D} .fh-needs .tx{font-size:13px!important}
  /* no spotlight: one slim strip of buttons */
  ${D} .fh-needs.fhd-strip{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 12px!important}
  ${D} .fh-needs.fhd-strip h3{margin:0 6px 0 0!important;font-size:14px!important}
  ${D} .fh-needs.fhd-strip h3 .fhd-ok{margin-left:6px}
  ${D} .fh-needs.fhd-strip .fh-need{border:1px solid rgba(30,42,110,.12)!important;border-radius:99px!important;min-height:32px!important;padding:2px 12px 2px 4px!important;background:rgba(255,255,255,.6)}
  ${D} .fh-needs.fhd-strip .fh-need .ar{display:none}
  ${D} .fh-needs.fhd-strip .nb{width:24px!important;height:24px!important;border-radius:50%!important}
  html.fh-dark ${D} .fh-needs.fhd-strip .fh-need{background:rgba(255,255,255,.04);border-color:rgba(141,160,255,.2)!important}
  html.fh-dark ${D} .fh-needs h3 .fhd-ok{background:#173d2b;color:#7ee2a8}
  /* requests trend card with filters */
  .fhd-wk .hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}
  .fhd-wk .hd h3{margin:0!important;font-size:16px!important}
  .fhd-wk .ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-left:auto}
  .fhd-wk .seg{display:inline-flex;background:#f0f2f8;border-radius:10px;padding:3px} .fhd-wk .seg button{all:unset;cursor:pointer;padding:5px 11px;border-radius:8px;font-size:12.5px;font-weight:600;color:#4a537a} .fhd-wk .seg button.on{background:#1E2A6E;color:#fff}
  .fhd-wk input[type=date]{height:32px;border:1px solid #dfe3ee;border-radius:9px;padding:0 8px;font:inherit;font-size:12.5px;background:#fff;color:#151C3F}
  .fhd-wk .lg{display:flex;gap:14px;font-size:12.5px;color:#4a537a;margin:2px 0 6px} .fhd-wk .lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px} .fhd-wk .lg b{color:#151C3F}
  .fhd-wk svg{display:block;width:100%;height:190px;overflow:visible} .fhd-wk .ax{font-size:11px;fill:#8a93bf} .fhd-wk .gl{stroke:rgba(120,130,170,.2)}
  html.fh-dark .fhd-wk .seg{background:#0f1538} html.fh-dark .fhd-wk .seg button{color:#c3cae8} html.fh-dark .fhd-wk .seg button.on{background:#E0B23B;color:#151C3F}
  html.fh-dark .fhd-wk input[type=date]{background:#0f1538;border-color:#273066;color:#e8ecff} html.fh-dark .fhd-wk .lg{color:#c3cae8} html.fh-dark .fhd-wk .lg b{color:#fff}
  /* summary header with a real button (all pages) */
  .fhi{position:relative;z-index:2}
  .fhi-top,.fhi-show{display:flex!important;align-items:center;gap:10px;margin:2px 0 10px!important;position:relative;z-index:3}
  .fhi-top .fhd-t,.fhi-show .fhd-t{font:700 14px var(--font-display,'Space Grotesk',sans-serif);color:#1E2A6E;letter-spacing:.2px}
  .fhi-top .fhd-t::before,.fhi-show .fhd-t::before{content:"";display:inline-block;width:4px;height:14px;border-radius:3px;background:#4a5bc2;margin-right:8px;vertical-align:-2px}
  .fhi-top::after,.fhi-show::after{content:"";flex:1;height:1px;background:rgba(30,42,110,.12);order:1}
  .fhi-hide,.fhi-show button{all:unset;order:2;cursor:pointer;font-size:12px!important;font-weight:600!important;color:#1E2A6E!important;background:#EEF1FA;border:1px solid rgba(30,42,110,.18);border-radius:99px;padding:5px 12px;margin:0!important;white-space:nowrap}
  .fhi-hide:hover,.fhi-show button:hover{background:#E2E7F7;text-decoration:none!important}
  html.fh-dark .fhi-top .fhd-t,html.fh-dark .fhi-show .fhd-t{color:#c9d2ff} html.fh-dark .fhi-top::after,html.fh-dark .fhi-show::after{background:rgba(141,160,255,.18)}
  html.fh-dark .fhi-hide,html.fh-dark .fhi-show button{background:#222A5E;color:#E8ECFF!important;border-color:rgba(255,255,255,.16)}
  @media (max-width:640px){${D} .grid-4.fh-stagger .stat-card{padding:10px 12px 8px!important}${D} .grid-4.fh-stagger .stat-number{font-size:24px!important}${D} .grid-4.fh-stagger .fh-spark svg{display:none!important}${D} .grid-4.fh-stagger .fh-chg{font-size:11px!important}}`;
  document.head.appendChild(css);

  const TITLES = { dashboard: 'Requests overview', requests: 'Requests overview', tools: 'Tools overview', fuel: 'Fuel overview', ft: 'Fuel overview', health: 'Usage overview', fv: 'Visits overview' };
  function titleFor(key) { const k = String(key || ''); for (const t in TITLES) if (k.indexOf(t) === 0) return TITLES[t]; return 'Summary'; }
  function tidy() {
    // summary headers on any page
    document.querySelectorAll('#main-content .fhi').forEach((w) => {
      const bar = w.querySelector(':scope > .fhi-top, :scope > .fhi-show');
      if (bar && !bar.querySelector('.fhd-t')) { const t = document.createElement('span'); t.className = 'fhd-t'; t.textContent = titleFor(w.dataset.fhi); bar.prepend(t); }
    });
    const main = document.getElementById('main-content'); if (!main) return;
    const grid = main.querySelector('.grid-4.fh-stagger');
    const on = !!(grid && main.querySelector('.fh-hero'));
    if (document.body.classList.contains('fhd-on') !== on) document.body.classList.toggle('fhd-on', on);
    if (!on) return;
    const tp = main.querySelector('#tp-wrap'), needs = main.querySelector('.fh-needs');
    if (!tp && !needs) return;
    let row = main.querySelector('.fhd-row');
    if (!row) { row = document.createElement('div'); row.className = 'fhd-row'; grid.insertAdjacentElement('afterend', row); }
    else if (row.previousElementSibling !== grid) grid.insertAdjacentElement('afterend', row);
    if (tp && tp.parentElement !== row) row.prepend(tp);
    if (needs && needs.parentElement !== row) row.appendChild(needs);
    row.classList.toggle('solo', !(tp && needs));
    if (needs) {
      needs.classList.toggle('fhd-strip', !tp);
      const h = needs.querySelector('h3');
      const waiting = [...needs.querySelectorAll('.fh-need .nb')].reduce((a, b) => a + (parseInt(b.textContent, 10) || 0), 0);
      if (h && !h.querySelector('.fhd-ok')) { const s = document.createElement('span'); s.className = 'fhd-ok'; h.appendChild(s); }
      const ok = h && h.querySelector('.fhd-ok'); if (ok) { ok.textContent = waiting ? waiting + ' waiting' : '✓ All clear'; ok.style.cssText = waiting ? 'background:#FDE7E7;color:#A32D2D' : ''; }
    }
    try { sparks(main); } catch (_e) { /* */ }
    needsRoster(main).catch(() => {});
    weekCard(main).catch(() => {});
    // the old "Requests this week" row may now be empty
    main.querySelectorAll('.fh-row').forEach((r) => { const vis = [...r.children].some((c) => c.style.display !== 'none'); r.style.display = vis ? '' : 'none'; });
  }
  // ---------------------------------------------------------------- number-card lines: hover shows each day, click opens the page
  function sparks(main) {
    const grid = main.querySelector('.grid-4.fh-stagger'); if (!grid || !grid.dataset.fhTrend) return;
    let D = null; try { D = JSON.parse(sessionStorage.getItem('fh_dash_' + state.user.id) || 'null'); } catch (_e) { /* */ }
    if (!D || !D.start) return;
    try { if (typeof fvTipInit === 'function') fvTipInit(); } catch (_e) { /* */ }
    const MAP = { requests: [D.req, 'new requests'], tasks: [D.task, 'new tasks'], circulars: [D.circ, 'circulars posted'] };
    grid.querySelectorAll('.stat-card').forEach((c) => {
      const box = c.querySelector('.fh-spark'); if (!box || box.dataset.fhd) return;
      const m = /navigateTo\('([a-z_]+)'\)/.exec(c.getAttribute('onclick') || ''); const def = m && MAP[m[1]]; if (!def || !def[0]) return;
      const svg = box.querySelector('svg'); if (!svg) return;
      box.dataset.fhd = '1'; box.removeAttribute('title');
      const vals = def[0].slice(7);
      const X = (i) => i * 100 / (vals.length - 1);
      let add = '';
      vals.forEach((v, i) => {
        const day = new Date(D.start + (i + 7) * 864e5).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' });
        add += `<rect class="fhd-hit" x="${Math.max(0, X(i) - 50 / (vals.length - 1))}" y="0" width="${100 / (vals.length - 1)}" height="30" fill="transparent" data-fvtip="${day}&#10;${v} ${def[1]}"></rect>`;
      });
      svg.insertAdjacentHTML('beforeend', add);
    });
  }

  // ---------------------------------------------------------------- "Needs my action": roster change requests
  async function needsRoster(main) {
    const needs = main.querySelector('.fh-needs'); if (!needs || needs.dataset.fhdRc) return;
    const r = (state.profile && state.profile.role) || '';
    const sa = r === 'super_admin', asker = ['team_lead', 'regional_poc'].includes(r);
    if (!sa && !asker) return;
    needs.dataset.fhdRc = '1';
    let q = sb.from('roster_change_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending');
    if (!sa) q = q.eq('requested_by', state.user.id);
    const { count, error } = await q; if (error) return;   // not set up yet
    const n = count || 0;
    const a = document.createElement('a'); a.className = 'fh-need'; a.onclick = () => navigateTo('rc_requests');
    a.innerHTML = `<span class="nb" style="${n ? 'background:#E8E4FD;color:#4A2FA8' : ''}">${n || '✓'}</span><span class="tx">${sa ? 'Roster change requests to approve' : 'My roster change requests waiting'}</span><span class="ar">›</span>`;
    needs.appendChild(a); run();
  }

  // ---------------------------------------------------------------- requests trend with filters (replaces "Requests this week")
  const W = { per: 'l7', from: '', to: '', show: 'both', reg: '' };
  const pkd = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
  function range() {
    const t = new Date(pkd(new Date()) + 'T12:00:00'), day = 864e5, mon = new Date(t.getTime() - ((t.getDay() + 6) % 7) * day);
    const f = (d) => pkd(d);
    switch (W.per) {
      case 'tw': return [f(mon), f(t)];
      case 'lw': return [f(new Date(mon.getTime() - 7 * day)), f(new Date(mon.getTime() - day))];
      case 'l14': return [f(new Date(t.getTime() - 13 * day)), f(t)];
      case 'l30': return [f(new Date(t.getTime() - 29 * day)), f(t)];
      case 'tm': return [f(new Date(t.getFullYear(), t.getMonth(), 1, 12)), f(t)];
      case 'lm': return [f(new Date(t.getFullYear(), t.getMonth() - 1, 1, 12)), f(new Date(t.getFullYear(), t.getMonth(), 0, 12))];
      case 'c': if (W.from && W.to) return [W.from, W.to]; return [f(new Date(t.getTime() - 6 * day)), f(t)];
      default: return [f(new Date(t.getTime() - 6 * day)), f(t)];
    }
  }
  async function weekCard(main) {
    const card = main.querySelector('.fh-week'); if (!card || card.dataset.fhd) return;
    card.dataset.fhd = '1'; card.classList.add('fhd-wk');
    await drawWeek(card);
  }
  async function drawWeek(card) {
    const [a, b] = range();
    const days = []; for (let d = new Date(a + 'T12:00:00'); pkd(d) <= b && days.length < 120; d = new Date(d.getTime() + 864e5)) days.push(pkd(d));
    const regs = ((typeof fhRegAll === 'function' ? fhRegAll() : state.regions) || []).filter((r) => r.active !== false).sort((x, y) => String(x.name).localeCompare(y.name));
    const sinceIso = new Date(a + 'T00:00:00+05:00').toISOString();
    card.innerHTML = '<div class="hint" style="padding:8px">Loading…</div>';
    let rows = [];
    try {
      let q = sb.from('requests').select('created_at, closed_at, resolved_at, region_id').is('deleted_at', null).or(`created_at.gte.${sinceIso},closed_at.gte.${sinceIso},resolved_at.gte.${sinceIso}`).limit(10000);
      if (W.reg) q = q.eq('region_id', W.reg);
      const r = await q; rows = r.data || [];
    } catch (_e) { /* */ }
    const op = days.map((d) => rows.filter((r) => pkd(r.created_at) === d).length);
    const cl = days.map((d) => rows.filter((r) => (r.closed_at || r.resolved_at) && pkd(r.closed_at || r.resolved_at) === d).length);
    const sum = (x) => x.reduce((p, q) => p + q, 0);
    const PER = [['tw', 'This week'], ['lw', 'Last week'], ['l7', 'Last 7 days'], ['l14', 'Last 14 days'], ['l30', 'Last 30 days'], ['tm', 'This month'], ['lm', 'Last month'], ['c', 'Choose dates']];
    const w = Math.max(300, (card.clientWidth || 1000) - 40), h = 190, L = 34, B = 24, n = days.length, mx = Math.max(4, ...(W.show !== 'c' ? op : [0]), ...(W.show !== 'o' ? cl : [0])), top = Math.ceil(mx / 4) * 4;
    const X = (i) => L + (n === 1 ? (w - L) / 2 : i * (w - L - 10) / (n - 1)), Y = (v) => h - B - v / top * (h - B - 12);
    const path = (arr) => arr.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ');
    let svg = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Requests opened and closed per day">`;
    for (let g = 0; g <= 4; g++) { const y = Y(top * g / 4); svg += `<line class="gl" x1="${L}" x2="${w}" y1="${y}" y2="${y}" vector-effect="non-scaling-stroke"/><text class="ax" x="${L - 6}" y="${y + 4}" text-anchor="end">${top * g / 4}</text>`; }
    if (W.show !== 'c') svg += `<path d="${path(op)} L${X(n - 1)},${h - B} L${X(0)},${h - B} Z" fill="rgba(59,80,184,.12)"/><path d="${path(op)}" fill="none" stroke="#3B50B8" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
    if (W.show !== 'o') svg += `<path d="${path(cl)}" fill="none" stroke="#1B9E8A" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
    const step = Math.max(1, Math.ceil(n / 10));
    days.forEach((d, i) => {
      const lbl = new Date(d + 'T12:00:00').toLocaleDateString('en-GB', n <= 7 ? { weekday: 'short' } : { day: '2-digit', month: 'short' });
      if (i % step === 0 || i === n - 1) svg += `<text class="ax" x="${X(i)}" y="${h - 6}" text-anchor="middle">${lbl}</text>`;
      if (W.show !== 'c') svg += `<circle cx="${X(i)}" cy="${Y(op[i])}" r="3.5" fill="#3B50B8"/>`;
      if (W.show !== 'o') svg += `<circle cx="${X(i)}" cy="${Y(cl[i])}" r="3.5" fill="#1B9E8A"/>`;
      const full = new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'short' });
      const x0 = i === 0 ? L : (X(i - 1) + X(i)) / 2, x1 = i === n - 1 ? w : (X(i) + X(i + 1)) / 2;
      svg += `<rect class="fv-hit" x="${x0}" y="0" width="${Math.max(1, x1 - x0)}" height="${h - B}" data-fvtip="${full}&#10;Opened: ${op[i]}&#10;Closed: ${cl[i]}"></rect>`;
    });
    svg += '</svg>';
    try { if (typeof fvTipInit === 'function') fvTipInit(); } catch (_e) { /* */ }
    card.innerHTML = `<div class="hd"><h3>Requests trend</h3><div class="ctl">
        <select class="fhd-per">${PER.map(([k, t]) => `<option value="${k}" ${W.per === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
        ${W.per === 'c' ? `<input type="date" class="fhd-f" value="${W.from}" max="${pkd(new Date())}"><input type="date" class="fhd-t2" value="${W.to}" max="${pkd(new Date())}">` : ''}
        <select class="fhd-reg"><option value="">All regions</option>${regs.map((r) => `<option value="${r.id}" ${W.reg === r.id ? 'selected' : ''}>${escapeHtml(r.name)}</option>`).join('')}</select>
        <div class="seg">${[['both', 'Both'], ['o', 'Opened'], ['c', 'Closed']].map(([k, t]) => `<button type="button" data-s="${k}" class="${W.show === k ? 'on' : ''}">${t}</button>`).join('')}</div></div></div>
      <div class="lg"><span><i style="background:#3B50B8"></i>Opened <b>${sum(op)}</b></span><span><i style="background:#1B9E8A"></i>Closed <b>${sum(cl)}</b></span><span>${escapeHtml(new Date(a + 'T12:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }))} – ${escapeHtml(new Date(b + 'T12:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }))}</span></div>${svg}`;
    const redo = () => drawWeek(card);
    card.querySelector('.fhd-per').onchange = (e) => { W.per = e.target.value; if (W.per !== 'c') redo(); else { W.from = W.from || a; W.to = W.to || b; redo(); } };
    card.querySelector('.fhd-reg').onchange = (e) => { W.reg = e.target.value; redo(); };
    card.querySelectorAll('.seg button').forEach((x) => { x.onclick = () => { W.show = x.dataset.s; redo(); }; });
    const f1 = card.querySelector('.fhd-f'), f2 = card.querySelector('.fhd-t2');
    const ch = () => { if (f1.value && f2.value && f1.value <= f2.value) { W.from = f1.value; W.to = f2.value; redo(); } };
    if (f1) { f1.onchange = ch; f2.onchange = ch; }
  }

  let t = 0;
  const run = () => { if (t) return; t = requestAnimationFrame(() => { t = 0; try { tidy(); } catch (_e) { /* look only */ } }); };
  const start = () => {
    const m = document.getElementById('main-content'); if (!m) { setTimeout(start, 400); return; }
    new MutationObserver(run).observe(m, { childList: true, subtree: true }); run();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
