/* fh-polish.js (v214) — look fixes for every page (top buttons, search boxes, smooth scrolling).
   1) Top buttons (#topbar-actions) sit on the RIGHT, next to Logs, in one tidy row of the same height,
      instead of floating in the middle of the title bar. On a phone they wrap under the title.
   2) Smoother scrolling: in the "Glass" look every card and button had its own live blur
      (backdrop-filter), so a long page re-painted dozens of blurs on each scroll step (stutter and
      blank patches). Inside the page area the cards keep their see-through glass colour, without the
      live blur; the title bar, side panel and pop-ups keep it. Animations pause while you scroll. */
(function () {
  'use strict';
  if (window.__fhPolish) return; window.__fhPolish = true;
  var P = 'html:not(#fhp0):not(#fhp1) body #app-shell';   // strong enough to win over the look files
  var css = [
    /* ---------- 1. top buttons on the right ---------- */
    P + ' .topbar{gap:12px!important}',
    P + ' .topbar>#topbar-actions{margin-left:auto!important;margin-right:0!important;display:flex!important;flex-wrap:wrap;align-items:center;justify-content:flex-end!important;gap:8px!important;min-width:0;order:2}',
    P + ' .topbar>#topbar-actions:empty{display:none!important}',
    P + ' .topbar>#fh-logbtn{order:3;margin-left:0!important}',
    P + ' .topbar>#topbar-actions:not(:empty)~#fh-logbtn{position:relative;margin-left:8px!important}',
    P + ' .topbar>#topbar-actions:not(:empty)~#fh-logbtn::before{content:"";position:absolute;left:-11px;top:50%;width:1px;height:24px;margin-top:-12px;background:currentColor;opacity:.18;pointer-events:none}',
    P + ' .topbar>#topbar-actions :is(button,.btn,a.btn,.fv-btn){height:38px!important;min-height:38px!important;padding:0 16px!important;border-radius:12px!important;font-size:13.5px!important;line-height:1!important;white-space:nowrap;display:inline-flex!important;align-items:center;gap:7px;margin:0!important;transition:transform .18s cubic-bezier(.22,1,.36,1),box-shadow .2s ease,filter .2s ease!important}',
    P + ' .topbar>#topbar-actions :is(button,.btn,a.btn,.fv-btn):hover{transform:translateY(-1px)}',
    P + ' .topbar>#topbar-actions :is(button,.btn,a.btn,.fv-btn):active{transform:translateY(1px)}',
    P + ' .topbar>#topbar-actions :is(select,input){height:38px;border-radius:12px}',
    '@media (max-width:900px){' +
      P + ' .topbar{flex-wrap:wrap!important}' +
      P + ' .topbar>#topbar-actions{flex:1 1 100%;order:4;justify-content:flex-start!important;margin-left:0!important}' +
      P + ' .topbar>#topbar-actions :is(button,.btn,a.btn,.fv-btn){height:36px!important;min-height:36px!important;padding:0 13px!important;font-size:13px!important}' +
      P + ' .topbar>#topbar-actions:not(:empty)~#fh-logbtn::before{display:none}' +
    '}',
    /* ---------- search boxes: wide enough to read, normal height ---------- */
    P + ' #main-content input:is([type=search],[placeholder^="Search" i],[placeholder^="Find" i]){min-width:min(300px,100%)!important;max-width:100%!important;flex:1 1 300px;height:42px!important;min-height:42px!important;max-height:44px!important;box-sizing:border-box!important;padding:0 14px!important;line-height:normal!important;text-overflow:ellipsis}',
    P + ' #main-content input:is([type=search],[placeholder^="Search" i],[placeholder^="Find" i])::placeholder{text-overflow:ellipsis;opacity:.75}',
    '@media (max-width:600px){' + P + ' #main-content input:is([type=search],[placeholder^="Search" i],[placeholder^="Find" i]){flex-basis:100%;min-width:0!important}}',
    /* ---------- 2. smooth scrolling ---------- */
    P + ' #main-content *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',
    /* the glass cards were 52% white plus blur: a little more white keeps them as readable without the blur */
    'html.fhl-glass:not(.fh-dark):not(#fhp0) body #app-shell #main-content :is(.card,.stat-card,.ft-card,.eb-k,.rq-card,.fh-card):not([style*="background"]):not(.fh-hero):not(.hero){background-color:rgba(255,255,255,.66)!important}',
    'html.fhl-glass.fh-dark:not(#fhp0) body #app-shell #main-content :is(.card,.stat-card,.ft-card,.eb-k,.rq-card,.fh-card):not([style*="background"]):not(.fh-hero):not(.hero){background-color:rgba(23,30,70,.74)!important}',
    /* bars that stay on top while the page scrolls under them must not be see-through */
    P + ' #main-content :is(.rq-bar.rqp,.stuck){background-color:rgba(246,248,253,.97)!important}',
    'html.fh-dark:not(#fhp0) body #app-shell #main-content :is(.rq-bar.rqp,.stuck){background-color:rgba(23,30,70,.97)!important}',
    /* the browser can skip work for parts of the page that are off screen */
    P + ' .main-area{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}',
    'body.fh-scrolling #main-content *,body.fh-scrolling #main-content *::before,body.fh-scrolling #main-content *::after{animation-play-state:paused!important}',
    'body.fh-scrolling #main-content{pointer-events:none}'
  ].join('\n');
  function addCss() {
    if (document.getElementById('fh-polish-css')) return;
    var s = document.createElement('style'); s.id = 'fh-polish-css'; s.textContent = css;
    document.head.appendChild(s);
  }
  // keep this style last in <head>, so no look file added later can win
  function keepLast() { var s = document.getElementById('fh-polish-css'); if (s && s !== document.head.lastElementChild) document.head.appendChild(s); }

  /* while scrolling: pause decorations and hover effects; back 150 ms after the scroll stops */
  var scT = 0;
  function onScroll() {
    if (!document.body.classList.contains('fh-scrolling')) document.body.classList.add('fh-scrolling');
    clearTimeout(scT); scT = setTimeout(function () { document.body.classList.remove('fh-scrolling'); }, 150);
  }
  function bind() {
    var m = document.querySelector('.main-area');
    if (m && !m.__fhPol) { m.__fhPol = true; m.addEventListener('scroll', onScroll, { passive: true }); }
  }
  function start() { addCss(); bind(); setTimeout(keepLast, 1500); setTimeout(keepLast, 5000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('scroll', onScroll, { passive: true });
  setInterval(function () { bind(); keepLast(); }, 3000);
})();
