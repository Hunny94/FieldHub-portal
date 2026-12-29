// topbar-plus.js — v223 (23 Dec 2026)
//  * One polished look for the top-bar buttons (Ask FieldHub, errors, Admin Tools, bell, profile).
//  * Super Admin: "</> Admin Tools" button in the top bar on every page (phone: inside the profile menu).
//  * Appearance moved from the top bar into the profile menu (with your name and role on top).
// Only looks and shortcuts: every item presses the original button, so nothing else changes.
(function () {
  'use strict';
  const PHONE = 760;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isSA = () => { try { return typeof isSuperAdmin === 'function' && state && state.profile && isSuperAdmin(); } catch (_e) { return false; } };
  const SVG = {
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7l-5 5 5 5"/><path d="M16 7l5 5-5 5"/><path d="M13.5 4l-3 16"/></svg>',
    pal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/><circle cx="7.5" cy="10.5" r="1.2"/><circle cx="10.5" cy="6.8" r="1.2"/><circle cx="15" cy="6.8" r="1.2"/></svg>'
  };

  function css() {
    if (document.getElementById('tbp-css')) return;
    const st = document.createElement('style'); st.id = 'tbp-css';
    const P = 'html:not(#tbp0):not(#tbp1) body .top-ribbon-actions';
    st.textContent = `
${P}{gap:8px!important;align-items:center}
${P} #fh-appear-btn{display:none!important}
${P} :is(#fh-bot-btn,#fh-errchip,#fh-at-btn,#fh-dc-btn,#notif-bell-btn,#fh-more-btn){height:40px!important;min-height:40px!important;border-radius:12px!important;
  background:linear-gradient(180deg,rgba(255,255,255,.18),rgba(255,255,255,.06))!important;border:1px solid rgba(255,255,255,.24)!important;color:#fff!important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 4px 12px rgba(8,12,40,.22)!important;font-weight:700!important;font-size:13.5px!important;letter-spacing:.1px;
  display:inline-flex!important;align-items:center!important;gap:8px!important;padding:0 14px!important;white-space:nowrap;cursor:pointer;
  transition:transform .18s cubic-bezier(.34,1.56,.64,1),background .2s,box-shadow .2s!important;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
${P} :is(#fh-bot-btn,#fh-errchip,#fh-at-btn,#fh-dc-btn,#notif-bell-btn,#fh-more-btn):hover{transform:translateY(-1px)!important;background:linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,.1))!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 8px 18px rgba(8,12,40,.3)!important}
${P} :is(#fh-bot-btn,#fh-errchip,#fh-at-btn,#fh-dc-btn,#notif-bell-btn,#fh-more-btn):active{transform:translateY(0) scale(.97)!important}
${P} :is(#fh-bot-btn,#fh-errchip,#fh-at-btn,#fh-dc-btn,#notif-bell-btn,#fh-more-btn):focus-visible{outline:3px solid #e0b23b!important;outline-offset:2px}
${P} .tbp-ic{width:24px;height:24px;border-radius:8px;display:inline-grid;place-items:center;flex:0 0 24px}
${P} .tbp-ic svg{width:15px;height:15px}
${P} #fh-bot-btn .tbp-ic{background:linear-gradient(135deg,#f6d365,#e0b23b);color:#1E2A6E;box-shadow:0 0 0 2px rgba(224,178,59,.25)}
${P} #fh-at-btn .tbp-ic{background:linear-gradient(135deg,#7aa2ff,#4a5bd0);color:#fff}
${P} #fh-at-btn{font-family:'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace!important;font-size:12.5px!important}
/* v252: Admin Tools + Data check = compact square icon buttons (name shows on hover) */
${P} :is(#fh-at-btn,#fh-dc-btn){width:40px!important;min-width:40px!important;padding:0!important;justify-content:center!important;position:relative}
${P} :is(#fh-at-btn,#fh-dc-btn) .tbp-t{display:none!important}
${P} :is(#fh-at-btn,#fh-dc-btn) .tbp-ic{width:28px;height:28px;flex:0 0 28px;border-radius:9px}
${P} :is(#fh-at-btn,#fh-dc-btn) .tbp-ic svg{width:16px;height:16px}
${P} #fh-dc-btn .tbp-ic{background:linear-gradient(135deg,#5eead4,#0e9488);color:#fff}
${P} #fh-dc-btn.on{background:linear-gradient(180deg,rgba(94,234,212,.4),rgba(14,148,136,.3))!important;border-color:rgba(150,240,225,.6)!important}
${P} :is(#fh-at-btn,#fh-dc-btn)[data-tip]:hover::after{content:attr(data-tip);position:absolute;top:calc(100% + 8px);left:50%;transform:translateX(-50%);background:#141a3f;color:#fff;font:600 12px system-ui;padding:5px 9px;border-radius:8px;white-space:nowrap;pointer-events:none;box-shadow:0 6px 18px rgba(0,0,0,.25);z-index:9999}
${P} #fh-at-btn.on{background:linear-gradient(180deg,rgba(122,162,255,.45),rgba(74,91,208,.35))!important;border-color:rgba(160,185,255,.6)!important}
${P} #fh-errchip.ok{color:#d9f5e3!important}
${P} #fh-errchip.ok::before{content:'';width:8px;height:8px;border-radius:50%;background:#4cc38a;box-shadow:0 0 0 3px rgba(76,195,138,.25)}
${P} #fh-errchip.bad{background:linear-gradient(180deg,#ef4b3f,#c62a1f)!important;border-color:#ff8a80!important}
${P} #notif-bell-btn{width:40px!important;min-width:40px!important;padding:0!important;justify-content:center!important;position:relative}
${P} #fh-more-btn{padding:0 12px 0 5px!important}
${P} #fh-more-btn .av{width:30px!important;height:30px!important;border-radius:10px!important;background:linear-gradient(135deg,#ffffff,#dfe5ff)!important;color:#1E2A6E!important;font-weight:800!important;box-shadow:0 2px 6px rgba(8,12,40,.25)}
${P} #fh-more-btn[aria-expanded="true"]{background:linear-gradient(180deg,rgba(255,255,255,.32),rgba(255,255,255,.14))!important}
@media (max-width:${PHONE}px){
  ${P} :is(#fh-at-btn,#fh-bot-btn){display:none!important}
  ${P} :is(#notif-bell-btn,#fh-more-btn){width:44px!important;min-width:44px!important;height:44px!important;padding:0!important;justify-content:center!important}
  ${P} #fh-errchip{padding:0 10px!important;font-size:12px!important}
}
@media (min-width:${PHONE + 1}px) and (max-width:1180px){ ${P} #fh-bot-btn .tbp-t{display:none} ${P} #fh-bot-btn{padding:0 8px!important} }
/* profile menu: name card + Appearance + Admin Tools */
#fh-more-menu .tbp-me{display:flex;gap:10px;align-items:center;padding:10px 12px 12px;margin:0 0 6px;border-bottom:1px solid #EEF1F8}
#fh-more-menu .tbp-me .av{width:38px;height:38px;border-radius:12px;background:linear-gradient(135deg,#1E2A6E,#4a5bd0);color:#fff;display:grid;place-items:center;font-weight:800;font-size:14px;flex:0 0 38px}
#fh-more-menu .tbp-me b{display:block;color:#151C3F;font-size:14.5px}#fh-more-menu .tbp-me small{color:#6b7392;font-size:12px}
#fh-more-menu button .i svg{width:18px;height:18px;vertical-align:-3px}
#fh-more-menu button.tbp-at .i{color:#4a5bd0}
html.fh-dark #fh-more-menu .tbp-me{border-color:#2b3470}html.fh-dark #fh-more-menu .tbp-me b{color:#E8ECFF}html.fh-dark #fh-more-menu .tbp-me small{color:#AAB3D6}`;
    document.head.appendChild(st);
  }

  // ---- Ask FieldHub: nicer icon (text kept in its own <span>, which assistant.js updates)
  function dressBot() {
    const b = $('#fh-bot-btn'); if (!b || b.dataset.tbp) return;
    const sp = b.querySelector('span'); if (!sp) return;
    b.dataset.tbp = '1'; sp.classList.add('tbp-t');
    [...b.childNodes].forEach((n) => { if (n.nodeType === 3) n.remove(); });
    b.insertAdjacentHTML('afterbegin', `<span class="tbp-ic" aria-hidden="true">${SVG.spark}</span>`);
  }
  // ---- Admin Tools button (Super Admin)
  function adminBtn() {
    const act = $('.top-ribbon-actions'); if (!act) return;
    let b = $('#fh-at-btn');
    if (!isSA() || !(typeof getAllowedViews === 'function' && getAllowedViews().includes('admin_tools'))) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('button'); b.id = 'fh-at-btn'; b.type = 'button'; b.className = 'ribbon-link'; b.dataset.fhS = '1';
      b.setAttribute('aria-label', 'Admin Tools');
      b.innerHTML = `<span class="tbp-ic" aria-hidden="true">${SVG.code}</span><span class="tbp-t">Admin Tools</span>`; b.dataset.tip = 'Admin Tools';
      b.onclick = () => navigateTo('admin_tools');
    }
    const bell = $('#notif-bell-btn'), err = $('#fh-errchip');
    const anchor = err && err.parentNode === act ? err.nextSibling : bell && bell.parentNode === act ? bell : null;
    if (b.parentNode !== act || (anchor && b.nextSibling !== anchor && b !== anchor)) act.insertBefore(b, anchor);
    b.classList.toggle('on', state && state.view === 'admin_tools');
  }
  // ---- profile menu: name card on top, Appearance, Admin Tools
  function dressMenu(m) {
    if (!m || m.dataset.tbp) return; m.dataset.tbp = '1';
    const p = (state && state.profile) || {}, full = p.full_name || p.email || '';
    const ini = full.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    const role = (typeof ROLE_LABEL === 'object' && ROLE_LABEL[p.role]) || String(p.role || '').replace(/_/g, ' ');
    m.insertAdjacentHTML('afterbegin', `<div class="tbp-me"><span class="av">${esc(ini)}</span><span><b>${esc(full)}</b><small>${esc(role)}${p.employee_id ? ' · ' + esc(p.employee_id) : ''}</small></span></div>`);
    const prof = m.querySelector('[data-fh-press="ribbon-profile-btn"]');
    const add = (cls, ic, label, fn) => { const x = document.createElement('button'); x.type = 'button'; x.setAttribute('role', 'menuitem'); x.className = cls; x.innerHTML = `<span class="i" aria-hidden="true">${ic}</span><span>${label}</span>`; x.onclick = (e) => { e.stopPropagation(); m.remove(); const mb = $('#fh-more-btn'); if (mb) mb.setAttribute('aria-expanded', 'false'); fn(); }; return x; };
    const ap = add('tbp-ap', SVG.pal, 'Appearance', openAppearance);
    if (prof && prof.nextSibling) m.insertBefore(ap, prof.nextSibling); else m.insertBefore(ap, m.querySelector('.danger') || null);
    if (isSA() && typeof getAllowedViews === 'function' && getAllowedViews().includes('admin_tools')) m.insertBefore(add('tbp-at', SVG.code, 'Admin Tools <small style="opacity:.6">(console)</small>', () => navigateTo('admin_tools')), ap.nextSibling);
  }
  // Appearance: press the (now hidden) original button, then place its panel under the profile button
  function openAppearance() {
    const b = $('#fh-appear-btn'); if (!b) { if (typeof window.fhLookPicker === 'function') window.fhLookPicker(); return; }
    b.click();
    requestAnimationFrame(() => {
      const m = $('#fh-appear-menu'), mb = $('#fh-more-btn'); if (!m || !mb) return;
      const r = mb.getBoundingClientRect(), w = Math.min(320, window.innerWidth - 16);
      m.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px'; m.style.top = Math.round(r.bottom + 8) + 'px';
    });
  }

  // the profile button always shows initials + first name
  function fillMe() {
    const b = $('#fh-more-btn'); if (!b || !state || !state.profile) return;
    const full = state.profile.full_name || state.profile.email || '', nm = b.querySelector('.nm'), av = b.querySelector('.av'); if (!nm || !av) return;
    const first = full.split(' ')[0], ini = full.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    if (nm.textContent !== first) nm.textContent = first; if (av.textContent !== ini) av.textContent = ini;
  }
  let t = 0;
  function tick() { t = 0; try { css(); dressBot(); adminBtn(); fillMe(); dressMenu($('#fh-more-menu')); } catch (_e) {} }
  new MutationObserver(() => { if (!t) t = setTimeout(tick, 120); }).observe(document.documentElement, { childList: true, subtree: true });
  const watchBody = () => { if (!document.body) return setTimeout(watchBody, 50); new MutationObserver(() => { const m = document.getElementById('fh-more-menu'); if (m && !m.dataset.tbp) { css(); dressMenu(m); } }).observe(document.body, { childList: true }); };
  watchBody();
  tick();
})();
