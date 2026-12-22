/* dash-fit.js (v216) — Dashboard: Top performers and "Needs my action" without wasted space.
   Web: the Top performers box is only as wide as its cards (same photo-on-top cards, no empty side space);
   the title, month and hint share one line with the Upload KPI Excel button; the month badge is not repeated
   on each card. "Needs my action" takes the rest of the row and its lines spread to the same height.
   No Top performers: "Needs my action" stays one slim strip (dash-plus).
   Phone: all four top performers on the front (2 x 2, compact), no sideways scrolling. CSS only. */
(function () {
  'use strict';
  if (document.getElementById('fh-dashfit-css')) return;
  var s = document.createElement('style'); s.id = 'fh-dashfit-css';
  s.textContent = `/* Top performers sized to its cards; Needs my action takes the rest (web) */
@media (min-width:761px){
 html:not(#fdf0) body.fhd-on .fhd-row:not(.solo){grid-template-columns:minmax(0,max-content) minmax(320px,1fr)!important;gap:14px!important}
 html:not(#fdf0) body.fhd-on .fhd-row:not(.solo)>#tp-wrap{max-width:100%}
}
/* header: title, month and hint on one line, Upload button beside them */
html:not(#fdf0) body.fhd-on #tp-wrap.tp-spot{padding:12px 14px 14px!important}
html:not(#fdf0) body.fhd-on #tp-wrap .tp-sh{margin:0 0 10px!important;gap:10px!important;align-items:center!important;min-height:0!important}
html:not(#fdf0) body.fhd-on #tp-wrap .tp-sh .tp-tr{width:30px!important;height:30px!important;font-size:16px!important;flex:0 0 auto}
html:not(#fdf0) body.fhd-on #tp-wrap .tp-sh>div:not(.tp-tr){display:flex!important;flex-wrap:wrap;align-items:baseline;column-gap:10px;row-gap:0;min-width:0;flex:1 1 auto;width:auto!important}
html:not(#fdf0) body.fhd-on #tp-wrap .tp-sh h3{margin:0!important;font-size:16px!important;white-space:nowrap}
html:not(#fdf0) body.fhd-on #tp-wrap .tp-sh small{font-size:12px!important;white-space:nowrap}
html:not(#fdf0) body.fhd-on #tp-wrap .tp-sh .tpk-hint{font-size:11.5px!important;margin:0!important;white-space:nowrap;opacity:.85}
html:not(#fdf0) body.fhd-on #tp-wrap .tp-sh #tpk-up{flex:0 0 auto;margin-left:auto!important;height:30px!important;padding:0 12px!important;font-size:12px!important}
/* cards: same look, no empty side space */
html:not(#fdf0) body.fhd-on #tp-eq.tp-eq{display:flex!important;flex-wrap:wrap!important;gap:10px!important}
html:not(#fdf0) body.fhd-on #tp-eq .tp-ec{flex:0 0 158px!important;width:158px!important;padding:12px 8px 10px!important;min-height:0!important}
html:not(#fdf0) body.fhd-on #tp-eq .tp-ring{width:84px!important;height:84px!important;margin:0 auto 10px!important}
html:not(#fdf0) body.fhd-on #tp-eq .tp-ec .n{font-size:14px!important;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html:not(#fdf0) body.fhd-on #tp-eq .tp-ec .s{font-size:11.5px!important;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html:not(#fdf0) body.fhd-on #tp-eq .tp-ec .m{font-size:11px!important;padding:2px 9px!important;margin:5px 0 0!important}
html:not(#fdf0) body.fhd-on #tp-eq .tp-ec .tp-act{margin-top:6px!important;gap:5px!important}
html:not(#fdf0) body.fhd-on #tp-eq .tp-ec .tp-act button{font-size:11.5px!important;padding:2px 8px!important}
/* phone: all four on the front, 2 x 2, compact */
@media (max-width:760px){
 html:not(#fdf0) body.fhd-on .fhd-row{grid-template-columns:minmax(0,1fr)!important}
 html:not(#fdf0) body.fhd-on #tp-wrap .tp-sh .tpk-hint{display:none!important}
 html:not(#fdf0) body.fhd-on #tp-eq.tp-eq{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}
 html:not(#fdf0) body.fhd-on #tp-eq .tp-ec{width:auto!important;flex:none!important;padding:10px 6px 8px!important}
 html:not(#fdf0) body.fhd-on #tp-eq .tp-ring{width:66px!important;height:66px!important;margin:0 auto 9px!important}
 html:not(#fdf0) body.fhd-on #tp-eq .tp-ring .ini{font-size:22px!important}
 html:not(#fdf0) body.fhd-on #tp-eq .tp-ring .tp-crown{transform:scale(.8)}
 html:not(#fdf0) body.fhd-on #tp-eq .tp-ring .tp-badge{transform:translateX(-50%) scale(.82)!important;left:50%!important}
 html:not(#fdf0) body.fhd-on #tp-eq .tp-ec .m{display:none!important}
}
/* the month is in the header, so each card does not repeat it */
html:not(#fdf0) body.fhd-on #tp-eq .tp-ec .m{display:none!important}
@media (min-width:761px){html:not(#fdf0) body.fhd-on #tp-eq .tp-ring{width:80px!important;height:80px!important}}
/* Needs my action fills the same height as Top performers: lines spread evenly, no empty space */
@media (min-width:761px){
 html:not(#fdf0) body.fhd-on .fhd-row:not(.solo){align-items:stretch!important}
 html:not(#fdf0) body.fhd-on .fhd-row:not(.solo)>.fh-needs{display:flex!important;flex-direction:column!important}
 html:not(#fdf0) body.fhd-on .fhd-row:not(.solo)>.fh-needs .fh-need{flex:1 1 auto;max-height:54px}
}
`;
  (document.head || document.documentElement).appendChild(s);
})();
