// v203 — keep open drop-down menus on top.
// The glass look gives panels a blur, and a blurred panel becomes its own layer, so a menu inside it could
// slide BEHIND the cards that come after it (seen on Fuel Trends). While any menu is open, every such layer
// around it is lifted just above its neighbours (still under the top bar), and put back when the menu closes.
(function () {
  'use strict';
  const PANELS = '.ft-dd.open>.ft-dd-p, .rq-openmenu:not([hidden]), .fe-ms.open>.fe-pop, .frms-pop, .fh-more-pan, [data-fh-pop]';
  const Z = '4';            // the sticky top bar is 5
  const lifted = new Set();
  const isLayer = (s) => s.backdropFilter !== 'none' || (s.webkitBackdropFilter && s.webkitBackdropFilter !== 'none') ||
    s.transform !== 'none' || s.filter !== 'none' || +s.opacity < 1 || s.isolation === 'isolate' || /transform|opacity|filter/.test(s.willChange) ||
    (s.zIndex !== 'auto' && s.position !== 'static');
  function lift(el) {
    if (lifted.has(el)) return;
    const s = getComputedStyle(el);
    el.__fhly = { p: el.style.position, z: el.style.zIndex };
    if (s.position === 'static') el.style.position = 'relative';
    if (s.zIndex === 'auto' || +s.zIndex < +Z) el.style.zIndex = Z;
    lifted.add(el);
  }
  function drop(el) { const o = el.__fhly || {}; el.style.position = o.p || ''; el.style.zIndex = o.z || ''; delete el.__fhly; lifted.delete(el); }
  function scan() {
    const keep = new Set();
    document.querySelectorAll(PANELS).forEach((p) => {
      if (!p.isConnected || getComputedStyle(p).display === 'none') return;
      for (let e = p.parentElement; e && e !== document.body && !e.matches('#main-content, .modal-overlay'); e = e.parentElement) {
        if (lifted.has(e) || isLayer(getComputedStyle(e))) { keep.add(e); lift(e); }
      }
    });
    [...lifted].forEach((e) => { if (!keep.has(e)) drop(e); });
  }
  let t1 = 0;
  const soon = () => { clearTimeout(t1); setTimeout(scan, 0); t1 = setTimeout(scan, 260); };
  ['click', 'keyup', 'focusin', 'pointerup'].forEach((ev) => document.addEventListener(ev, soon, true));
  window.addEventListener('hashchange', () => setTimeout(scan, 50));
})();
