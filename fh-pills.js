/* FieldHub — v185: every filter drop-down on a page (e.g. "In training ▾", "All regions ▾") looks like a button,
   the same style everywhere. A filter that is switched on (anything other than its first choice) turns navy so it is easy to see.
   Forms (Add / Edit windows) keep their normal boxes. Light and dark themes. Nothing is stored. */
(function () {
  'use strict';
  const NAVY = '%231E2A6E', WHITE = '%23ffffff', LIGHT = '%23C9D2FF';
  const chev = (c) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='${c}' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;
  // a filter drop-down: on the page, not inside a form row / form / pop-up window / table cell
  const SEL = 'html body #main-content#main-content select:not([multiple]):not([size]):not(.fh-nopill):not(.form-row select):not(form select):not(.modal select):not(td select):not(.fv-form select)';
  const SELD = SEL.replace('html body', 'html.fh-dark body');
  const css = `
  ${SEL}{-webkit-appearance:none!important;appearance:none!important;height:38px!important;min-height:38px!important;padding:0 34px 0 15px!important;
    border-radius:999px!important;border:1px solid rgba(30,42,110,.20)!important;background-color:#EEF1FA!important;color:#1E2A6E!important;
    font-weight:600!important;font-size:13px!important;line-height:36px!important;cursor:pointer!important;box-shadow:0 1px 2px rgba(30,42,110,.08)!important;
    background-image:${chev(NAVY)}!important;background-repeat:no-repeat!important;background-position:right 13px center!important;background-size:12px 12px!important;
    transition:background-color .15s,border-color .15s,box-shadow .15s,color .15s!important;text-overflow:ellipsis;max-width:100%}
  ${SEL}:hover{background-color:#E2E7F7!important;border-color:rgba(30,42,110,.38)!important}
  ${SEL}:focus-visible{outline:none!important;box-shadow:0 0 0 3px rgba(74,91,194,.28)!important;border-color:#4A5BC2!important}
  ${SEL}.fhp-on{background-color:#1E2A6E!important;color:#fff!important;border-color:#1E2A6E!important;background-image:${chev(WHITE)}!important;box-shadow:0 4px 10px -4px rgba(30,42,110,.55)!important}
  ${SEL}.fhp-on:hover{background-color:#2A3A8F!important}
  ${SEL} option{color:#151C3F;background:#fff;font-weight:500}
  ${SELD}{background-color:#222A5E!important;color:#E8ECFF!important;border-color:rgba(255,255,255,.16)!important;background-image:${chev(LIGHT)}!important;box-shadow:none!important}
  ${SELD}:hover{background-color:#2B3572!important;border-color:rgba(255,255,255,.3)!important}
  ${SELD}.fhp-on{background-color:#E0B23B!important;color:#151C3F!important;border-color:#E0B23B!important;background-image:${chev(NAVY)}!important}
  ${SELD} option{color:#E8ECFF;background:#171E46}
  @media (max-width:640px){${SEL}{height:40px!important;min-height:40px!important}}`;
  function addCss() {
    if (document.getElementById('fhp-css')) return;
    const s = document.createElement('style'); s.id = 'fhp-css'; s.textContent = css;
    document.head.appendChild(s);   // last in <head>: wins over the older look files
  }
  // "switched on" = not the first choice and not an empty value
  function mark(el) {
    if (!el || el.tagName !== 'SELECT' || el.multiple) return;
    const on = el.selectedIndex > 0 && el.value !== '' && !/^(all|any)$/i.test(el.value);
    el.classList.toggle('fhp-on', on);
  }
  function markAll(root) { (root || document).querySelectorAll('#main-content select').forEach(mark); }
  function start() {
    addCss();
    document.addEventListener('change', (e) => { if (e.target && e.target.tagName === 'SELECT') mark(e.target); }, true);
    document.addEventListener('input', (e) => { if (e.target && e.target.tagName === 'SELECT') mark(e.target); }, true);
    let t = 0;
    const main = () => document.getElementById('main-content');
    const watch = () => {
      const m = main(); if (!m) { setTimeout(watch, 500); return; }
      new MutationObserver(() => { if (t) return; t = requestAnimationFrame(() => { t = 0; markAll(m); }); }).observe(m, { childList: true, subtree: true });
      markAll(m);
    };
    watch();
    // pages that set a value from code (no change event): check again now and then while the page is open
    setInterval(() => { if (!document.hidden) { const m = main(); if (m) markAll(m); } }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
