/* FieldHub — v188: look of the Settings page and the side menu (look only; nothing is saved).
   • Side menu: long names (e.g. "E-Bike Access & Settings") wrap to a second line instead of being cut; the menu never
     scrolls sideways (that is what cut "Operations" to "perations").
   • Settings: a compact menu with an icon for every item that stays in view while you scroll; a title line with an icon
     and a short description above every tab; tighter rows; buttons sit next to their status instead of below it.
   • Field Visit Centers → Wild card: the list of people is shown in columns instead of one long column.
   TO REMOVE: delete settings-plus.js on GitHub and its line in index.html. */
(function () {
  'use strict';
  if (window.__fhSetPlus) return; window.__fhSetPlus = true;
  const ICON = {
    categories: 'inbox', circularcategories: 'megaphone', requestrouting: 'sitemap', warningtypes: 'alert', expirytypes: 'clock', tooltypes: 'wrench',
    compliancetypes: 'shield', shifttypes: 'calendar', posfaults: 'card', designations: 'tag', subregions: 'pin', hotspots: 'target', notice: 'bell',
    branding: 'star', menuicons: 'grid', homebanner: 'camera', welcome: 'home', popups: 'megaphone', permissions: 'lock', storage: 'box', trash: 'file',
    maintenance: 'gear', fv_centers: 'pin', appupdate: 'phone', shortcuts: 'key', chatbot: 'mail', health: 'heart'
  };
  const DESC = {
    categories: 'What riders and staff can ask for, who handles it and how fast.', circularcategories: 'Groups for circulars.', requestrouting: 'Send requests of a region or category to a chosen role automatically.',
    warningtypes: 'Kinds of warnings that can be issued.', expirytypes: 'Items whose expiry dates are tracked.', tooltypes: 'Tool categories for Tool Issuance.', compliancetypes: 'Compliance checklist items.',
    shifttypes: 'Shifts used in the roster.', posfaults: 'Fault types for POS machines.', designations: 'Titles shown on top of a role (e.g. Trainee Rider).', subregions: 'Sub-regions / cities inside each region.',
    hotspots: 'Hotspots / areas used in the roster.', notice: 'Short notice on everyone’s home page.', branding: 'Text and look of the sign-in page.', menuicons: 'Change or remove the icons of the side menu.',
    homebanner: 'Picture banner on the home page.', welcome: 'Welcome text on the home page.', popups: 'Pop-up messages shown once to users.', permissions: 'Give pages, settings tabs and actions as View only or Can edit.',
    storage: 'How much of the free space is used.', trash: 'Restore deleted requests, tasks, circulars and expiry items (48 hours).', maintenance: 'Switch the portal off for maintenance; word limits.',
    fv_centers: 'Collection centres, their location and the wild card list.', appupdate: 'Tell app users about a new Android version.', shortcuts: 'Keyboard shortcuts — see and change your own.',
    chatbot: 'Quick questions of the chatbot and its log.', health: 'Health checks, backups and privacy.'
  };
  const svg = (k) => { try { const inner = NAV_ICON_LIB[ICON[k] || 'gear']; return inner ? `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>` : ''; } catch (_e) { return ''; } };
  const css = document.createElement('style'); css.id = 'fhsp-css';
  css.textContent = `
  /* side menu: wrap long names, never scroll sideways */
  html body .sidebar,html body #nav-links,html body .nav-group-items{overflow-x:hidden!important}
  html body #nav-links .nav-link{min-width:0;height:auto!important;min-height:38px}
  html body #nav-links .nav-txt{white-space:normal!important;overflow-wrap:break-word;line-height:1.22;text-overflow:clip;min-width:0}
  /* v192b: folded menu (icons only): names stay on one hidden line, so buttons keep their normal size */
  html body.fh-rail:not(.fh-rail-open) #nav-links .nav-txt{white-space:nowrap!important;overflow:hidden!important;max-height:1.3em}
  html body.fh-rail:not(.fh-rail-open) #nav-links .nav-link{min-height:0!important}
  /* v192c: side menu buttons fill on hover — same size and look as the selected (active) button */
  html body .sidebar #nav-links :is(.nav-link,.nav-group-header){border-radius:10px!important;transition:background .15s,box-shadow .15s,color .15s}
  html body .sidebar #nav-links :is(.nav-link:not(.active),.nav-group-header):hover,html body .sidebar #nav-links :is(.nav-link:not(.active),.nav-group-header):focus-visible{
    background:linear-gradient(rgb(255,255,255),rgb(238,241,251))!important;color:#1E2A6E!important;
    box-shadow:0 1px 2px rgba(30,42,110,.12),0 4px 12px -4px rgba(30,42,110,.25),inset 0 1px 0 #fff!important}
  html.fh-dark body .sidebar #nav-links :is(.nav-link:not(.active),.nav-group-header):hover,html.fh-dark body .sidebar #nav-links :is(.nav-link:not(.active),.nav-group-header):focus-visible{
    background:linear-gradient(rgba(130,145,255,.35),rgba(90,105,220,.25))!important;color:#fff!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 4px 14px -4px rgba(0,0,0,.5)!important}
  html body #nav-links .nav-ghead{min-width:0} html body #nav-links .nav-ghead>span:not(.nav-ico){white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
  /* settings menu */
  @media (min-width:901px){
    #main-content .fh-set-grid{grid-template-columns:248px minmax(0,1fr)!important;gap:18px!important}
    #main-content .fh-set-nav{position:sticky;top:8px;max-height:calc(100vh - 120px);overflow:auto;background:rgba(255,255,255,.78);border:1px solid #e3e7f2;border-radius:18px;padding:10px 8px;box-shadow:0 10px 26px -18px rgba(20,28,80,.4);scrollbar-width:thin}
    #main-content .fh-set-grp{margin-bottom:10px!important}
    #main-content .fh-set-lbl{padding:6px 10px 4px!important;font-size:10.5px!important;letter-spacing:.8px!important;color:#8a93bf!important}
    #main-content #fh-set-search{margin:0 2px 10px!important;width:calc(100% - 4px)!important;box-sizing:border-box}
  }
  #main-content .fh-set-nav [data-settings-tab]{position:relative!important;overflow:hidden!important;box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:10px!important;width:100%!important;padding:7px 10px!important;margin:1px 0!important;border-radius:10px!important;cursor:pointer;
    border:0!important;background:transparent!important;box-shadow:none!important;transform:none!important;min-height:0!important;height:auto!important;text-align:left!important;
    font:600 13px var(--font-body,Inter,sans-serif)!important;color:#3a426a!important;line-height:1.25!important;letter-spacing:0!important;text-transform:none!important;transition:background .15s,color .15s}
  #main-content .fh-set-nav [data-settings-tab]::before,#main-content .fh-set-nav [data-settings-tab]::after{display:none!important}
  #main-content .fh-set-nav [data-settings-tab]:hover{background:#eef1fa!important;color:#1E2A6E!important}
  #main-content .fh-set-nav [data-settings-tab]:focus-visible{outline:2px solid #4a5bc2;outline-offset:1px}
  #main-content .fh-set-nav [data-settings-tab]:not(.outline){background:linear-gradient(135deg,#2c3b93,#1E2A6E)!important;color:#fff!important;box-shadow:0 6px 14px -8px rgba(30,42,110,.8)!important}
  #main-content .fh-set-nav .fhs-ic{flex:0 0 26px;height:26px;border-radius:8px;display:grid;place-items:center;background:#eef1fa;color:#1E2A6E}
  #main-content .fh-set-nav [data-settings-tab]:not(.outline) .fhs-ic{background:rgba(255,255,255,.18);color:#fff}
  @media (max-width:900px){#main-content #fh-set-search{flex:0 0 210px!important;min-width:210px!important;width:210px!important} #main-content .fh-set-nav [data-settings-tab]{width:auto!important;white-space:nowrap;padding:7px 12px!important;border:1px solid #e3e7f2!important;background:#fff!important}#main-content .fh-set-nav .fhs-ic{display:none}}
  /* settings content */
  #settings-body{padding:16px 18px!important;border-radius:18px!important}
  .fhs-head{display:flex;align-items:center;gap:12px;margin:-2px 0 14px;padding:0 0 12px;border-bottom:1px solid #eef0f6}
  .fhs-head i{flex:0 0 40px;height:40px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(160deg,#2c3b93,#1E2A6E);color:#fff;font-style:normal}
  .fhs-head i svg{width:20px;height:20px} .fhs-head b{display:block;font:700 17px var(--font-display,'Space Grotesk',sans-serif);color:#151C3F} .fhs-head span{font-size:12.5px;color:#6a7397}
  #settings-body table td,#settings-body table th{padding:9px 10px!important;vertical-align:middle!important}
  #settings-body td > div[style*="margin-top:4px"]{display:inline-block!important;margin:0 0 0 8px!important;vertical-align:middle}
  #settings-body td .btn.small{margin:2px!important}
  #settings-body > .card,#settings-body .card{box-shadow:none!important;border:1px solid #e8ebf4!important;border-radius:14px!important;margin-bottom:12px!important}
  /* wild card list in columns */
  #fvc-wl{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));column-gap:18px;max-height:440px;overflow:auto}
  #fvc-wl>label{min-width:0} #fvc-wl>label span{min-width:0;overflow:hidden;text-overflow:ellipsis}
  html.fh-dark #main-content .fh-set-nav{background:rgba(23,30,70,.78);border-color:#273066}
  html.fh-dark #main-content .fh-set-nav [data-settings-tab]{color:#c3cae8!important} html.fh-dark #main-content .fh-set-nav [data-settings-tab]:hover{background:#1d2558!important;color:#fff!important}
  html.fh-dark #main-content .fh-set-nav [data-settings-tab]:not(.outline){background:linear-gradient(135deg,#E0B23B,#c99a2e)!important;color:#151C3F!important}
  html.fh-dark #main-content .fh-set-nav .fhs-ic{background:#1d2558;color:#c9d2ff} html.fh-dark #main-content .fh-set-nav [data-settings-tab]:not(.outline) .fhs-ic{background:rgba(0,0,0,.12);color:#151C3F}
  html.fh-dark .fhs-head{border-color:#273066} html.fh-dark .fhs-head b{color:#eef1ff} html.fh-dark .fhs-head span{color:#9aa6d6}
  html.fh-dark #settings-body .card{border-color:#273066!important}`;
  document.head.appendChild(css);

  function tidy() {
    // the side menu must never stay scrolled sideways
    ['.sidebar', '#nav-links'].forEach((q) => { const el = document.querySelector(q); if (el && el.scrollLeft) el.scrollLeft = 0; });
    const nav = document.querySelector('#main-content .fh-set-nav'); if (!nav) return;
    nav.querySelectorAll('[data-settings-tab]').forEach((b) => {
      if (b.querySelector('.fhs-ic')) return;
      const t = b.textContent.trim(); b.textContent = '';
      const ic = document.createElement('span'); ic.className = 'fhs-ic'; ic.innerHTML = svg(b.dataset.settingsTab);
      const tx = document.createElement('span'); tx.textContent = t;
      b.append(ic, tx); b.title = t;
      b.classList.remove('btn', 'small'); b.classList.add('fhs-item'); // leave the portal's big-button looks behind
    });
    const body = document.getElementById('settings-body');
    const act = nav.querySelector('[data-settings-tab]:not(.outline)');
    if (body && act && body.firstChild && !(body.firstElementChild && body.firstElementChild.classList.contains('fhs-head')) && body.children.length) {
      const k = act.dataset.settingsTab, h = document.createElement('div'); h.className = 'fhs-head';
      h.innerHTML = `<i>${svg(k)}</i><div><b></b><span></span></div>`;
      h.querySelector('b').textContent = act.textContent.trim(); h.querySelector('span').textContent = DESC[k] || '';
      body.prepend(h);
    }
  }
  let t = 0;
  const run = () => { if (t) return; t = requestAnimationFrame(() => { t = 0; try { tidy(); } catch (_e) { /* look only */ } }); };
  const start = () => { new MutationObserver(run).observe(document.body, { childList: true, subtree: true }); run(); document.addEventListener('scroll', (e) => { const s = e.target; if (s && s.classList && (s.classList.contains('sidebar') || s.id === 'nav-links') && s.scrollLeft) s.scrollLeft = 0; }, true); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
