/* FieldHub — v186: tidier Dashboard (look only; nothing is saved, no data is read).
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
  ${D} .grid-4.fh-stagger .go{display:none!important}   /* the whole card opens the page */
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
    // the old "Requests this week" row may now be empty
    main.querySelectorAll('.fh-row').forEach((r) => { const vis = [...r.children].some((c) => c.style.display !== 'none'); r.style.display = vis ? '' : 'none'; });
  }
  let t = 0;
  const run = () => { if (t) return; t = requestAnimationFrame(() => { t = 0; try { tidy(); } catch (_e) { /* look only */ } }); };
  const start = () => {
    const m = document.getElementById('main-content'); if (!m) { setTimeout(start, 400); return; }
    new MutationObserver(run).observe(m, { childList: true, subtree: true }); run();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
