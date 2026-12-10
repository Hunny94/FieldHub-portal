// =====================================================================================
// rq-plus.js (v181) — Requests page: more requests per row + a clearer details panel
//  1. The request list is always a grid: 3 cards in a row on a normal computer screen
//     (4 on very wide screens, 2 on small laptops / tablets, 1 on phones). It no longer
//     jumps from 1 to 2 columns when "Details" is opened. Cards in a row line up and their
//     buttons sit at the bottom.
//  2. The "Details" side panel (made by acks.js) is laid out as a proper summary:
//     Request ID (tap to copy) and status, a grid of facts (rider, handler, region, raised on,
//     open for, last update, store status…), the rider's message, the main buttons,
//     a timeline of the status history and remarks, the remark box, and the admin
//     buttons (Change handler / Edit / Delete) grouped at the end.
// Looks only — nothing is saved differently. To undo: delete this file and its line in index.html.
// =====================================================================================
(function () {
  'use strict';
  const h = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const css = `
  /* ---- 1. grid of request cards ---- */
  body #main-content #req-list{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:12px;align-items:stretch}
  body #main-content #req-list>.card.rq{margin:0!important;display:flex;flex-direction:column;min-width:0}
  body #main-content #req-list>.card.rq .rq-btns{margin-top:auto;padding-top:10px}
  body #main-content #req-list>.card.rq .rq-desc{flex:0 0 auto}
  body #main-content #req-list>.card.rq .rq-top{align-items:flex-start}
  body #main-content #req-list>.card.rq .rq-sub{line-height:1.45}
  body #main-content #req-list>.card.rq .rq-btns .btn.small{padding:6px 10px;font-size:12.5px}
  @media (min-width:2100px){body #main-content #req-list{grid-template-columns:repeat(4,minmax(0,1fr))}}
  @media (max-width:1180px){body #main-content #req-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media (max-width:760px){body #main-content #req-list{grid-template-columns:minmax(0,1fr)}}
  body #main-content #req-none{grid-column:1/-1}

  /* ---- 2. details panel ---- */
  #rq-drawer{width:min(620px,100vw)!important}
  #rq-drawer .dh{padding:18px 20px 14px!important;background:linear-gradient(180deg,#f6f8fe,#fff)}
  #rq-drawer .dh h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:19px!important;line-height:1.25;padding-right:40px}
  #rq-drawer .dh h3 .rq-no{margin-left:0}
  #rq-drawer .dh .sub{display:none}
  #rq-drawer .dh .acts{margin-top:12px!important}
  #rq-drawer .dh .acts .btn.small{padding:7px 12px}
  .rqp-copy{cursor:pointer}
  .rqp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 14px}
  .rqp-f{padding:9px 11px;border-radius:12px;background:#f5f7fc;border:1px solid #e6e9f3;min-width:0}
  .rqp-f.w{grid-column:1/-1}
  .rqp-f small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#7a82a3;margin-bottom:3px}
  .rqp-f b{display:block;font-size:13.5px;color:#1c2b6e;font-weight:650;overflow-wrap:anywhere}
  .rqp-f span{display:block;font-size:12px;color:#5b6483;margin-top:1px}
  .rqp-f.store{background:#fff7e8;border-color:#f3dfb2}.rqp-f.store b{color:#8a5a00}
  .rqp-f.recv{background:#eaf7ef;border-color:#c9e9d4}.rqp-f.recv b{color:#21704a}
  .rqp-h{display:flex;align-items:center;gap:8px;margin:16px 0 8px;font-size:11.5px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#7a82a3}
  .rqp-h:after{content:"";flex:1;height:1px;background:#e6e9f3}
  .rqp-msg{padding:12px 14px;border-radius:12px;background:#fff;border:1px solid #e6e9f3;font-size:14px;line-height:1.5;white-space:pre-wrap;color:#22284a}
  #rq-drawer .db .rq-more>p,#rq-drawer .db .rq-more>.rq-sub{display:none!important}
  #rq-drawer .db .thread-details>div:first-child{display:none}
  /* timeline */
  #rq-drawer .thread{border:0!important;margin:0!important;padding:0 0 0 18px!important;position:relative}
  #rq-drawer .thread:before{content:"";position:absolute;left:6px;top:6px;bottom:6px;width:2px;border-radius:2px;background:#e1e5f2}
  #rq-drawer .thread-msg{position:relative;background:#f7f8fc!important;border:1px solid #e9ecf5;border-radius:12px!important;padding:9px 12px!important;margin:0 0 8px!important;font-size:13.5px}
  #rq-drawer .thread-msg:before{content:"";position:absolute;left:-17px;top:13px;width:10px;height:10px;border-radius:50%;background:#fff;border:2px solid #1E2A6E}
  #rq-drawer .thread-msg .meta{display:flex;gap:6px;font-size:11.5px!important}
  /* admin buttons + remark box */
  #rq-drawer .db .rq-more>div[style*="margin-top:10px"]{padding:10px 12px;border-radius:12px;background:#f7f8fc;border:1px dashed #d8dcea}
  #rq-drawer .db .rq-more>div[style*="margin-top:10px"]:not(:empty):before{content:"More actions";display:block;width:100%;font-size:10.5px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#7a82a3;margin-bottom:2px}
  #rq-drawer .db .rq-more>div[style*="margin-top:10px"]:empty{display:none}
  #rq-drawer .reply-form{position:sticky;bottom:-20px;background:var(--card,#fff);padding:10px 0 6px;margin-top:12px!important;border-top:1px solid #eef0f6}
  @media (max-width:520px){.rqp-grid{grid-template-columns:minmax(0,1fr)}}
  html.fh-dark #rq-drawer .dh{background:linear-gradient(180deg,#18204a,#121838)}
  html.fh-dark .rqp-f{background:#182050;border-color:#2a3366}html.fh-dark .rqp-f b{color:#e6e9ff}html.fh-dark .rqp-f span{color:#aab3d6}html.fh-dark .rqp-f small{color:#8f99c8}
  html.fh-dark .rqp-f.store{background:#3a2c0c;border-color:#5e4614}html.fh-dark .rqp-f.store b{color:#ffd58a}
  html.fh-dark .rqp-f.recv{background:#123426;border-color:#1f5a3f}html.fh-dark .rqp-f.recv b{color:#8ee0b4}
  html.fh-dark .rqp-msg{background:#141a40;border-color:#2a3366;color:#e6e9ff}html.fh-dark .rqp-h{color:#8f99c8}html.fh-dark .rqp-h:after{background:#2a3366}
  html.fh-dark #rq-drawer .thread:before{background:#2a3366}html.fh-dark #rq-drawer .thread-msg{background:#171e48!important;border-color:#2a3366}html.fh-dark #rq-drawer .thread-msg:before{background:#121838;border-color:#8fa0ff}
  html.fh-dark #rq-drawer .db .rq-more>div[style*="margin-top:10px"]{background:#161c44;border-color:#2a3366}
  html.fh-dark #rq-drawer .reply-form{background:#121838;border-color:#262f62}`;
  const st = document.createElement('style'); st.id = 'rq-plus-css'; st.textContent = css; document.head.appendChild(st);

  const ago = (iso) => {
    if (!iso) return ''; const d = Math.floor((Date.now() - new Date(iso)) / 864e5);
    if (d <= 0) { const hr = Math.floor((Date.now() - new Date(iso)) / 36e5); return hr <= 0 ? 'just now' : hr + ' hour' + (hr === 1 ? '' : 's') + ' ago'; }
    return d + ' day' + (d === 1 ? '' : 's') + ' ago';
  };
  const dt = (iso) => iso ? (typeof formatDateTime === 'function' ? formatDateTime(iso) : new Date(iso).toLocaleString()) : '—';
  const STATUS = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved — waiting for the rider', closed: 'Closed', cancelled: 'Cancelled' };
  function regionName(id) { try { return ((typeof fhRegAll === 'function' ? fhRegAll() : []).find(x => x.id === id) || {}).name || ''; } catch (_) { return ''; } }

  function enhance(d) {
    if (!d || d.dataset.rqp) return; d.dataset.rqp = '1';
    const more = d.querySelector('.rq-more'); if (!more) return;
    let r = null;
    try {
      const form = more.querySelector('.reply-form'), thread = more.querySelector('[id^="thread-"]');
      const id = (form && form.dataset.requestId) || (thread && thread.id.replace('thread-', ''));
      r = (typeof currentRequestsList !== 'undefined' ? currentRequestsList : []).find(x => x.id === id) || null;
    } catch (_) {}
    if (!r) return;
    // header: ID chip (tap to copy)
    const no = typeof fhReqNo === 'function' ? fhReqNo(r) : '';
    const h3 = d.querySelector('.dh h3');
    if (h3) {
      const badge = h3.querySelector('.badge');
      h3.textContent = r.category || 'Request';
      if (no) {
        const chip = document.createElement('span'); chip.className = 'rq-no rqp-copy'; chip.title = 'Request ID — tap to copy'; chip.textContent = no;
        chip.onclick = () => { try { navigator.clipboard.writeText(no); if (typeof toast === 'function') toast(no + ' copied'); } catch (_) {} };
        h3.appendChild(chip);
      }
      if (badge) h3.appendChild(badge);
    }
    // facts
    const rider = (r.rider?.full_name || '—'), rEmp = r.rider?.employee_id || '';
    const hand = (r.poc?.full_name || 'Not assigned yet'), hEmp = r.poc?.employee_id || '';
    const end = r.status === 'closed' ? r.closed_at : r.status === 'resolved' ? r.resolved_at : r.status === 'cancelled' ? (r.cancelled_at || r.updated_at) : null;
    const openFor = (() => { const a = new Date(r.created_at), b = end ? new Date(end) : new Date(); const days = Math.max(0, Math.floor((b - a) / 864e5)); return days ? days + ' day' + (days === 1 ? '' : 's') : 'less than a day'; })();
    const f = (k, v, s, cls) => `<div class="rqp-f${cls ? ' ' + cls : ''}"><small>${k}</small><b>${v}</b>${s ? `<span>${s}</span>` : ''}</div>`;
    let g = '';
    g += f('Status', h(STATUS[r.status] || r.status), r.status === 'in_progress' && r.in_progress_at ? 'since ' + h(dt(r.in_progress_at)) : '');
    g += f('Request ID', h(no || '—'), 'Search with this ID');
    g += f('Rider', h(rider), rEmp ? 'Employee ID ' + h(rEmp) : '');
    g += f('Handler', h(hand), hEmp ? 'Employee ID ' + h(hEmp) : '');
    g += f('Raised on', h(dt(r.created_at)), h(ago(r.created_at)));
    g += f(end ? 'Took' : 'Open for', h(openFor), end ? (r.status === 'cancelled' ? 'until cancelled' : 'until ' + (r.status === 'closed' ? 'closed' : 'resolved')) : '');
    const reg = regionName(r.region_id); if (reg) g += f('Region', h(reg), '');
    if (r.updated_at) g += f('Last update', h(dt(r.updated_at)), h(ago(r.updated_at)));
    if (r.resolved_at) g += f('Resolved on', h(dt(r.resolved_at)), '');
    if (r.closed_at) g += f('Closed on', h(dt(r.closed_at)), 'accepted by the rider');
    if (r.store_pending) g += f('Store', '⏸ Pending from Store', (r.store_pending_at ? 'since ' + h(dt(r.store_pending_at)) + ' · ' + h(ago(r.store_pending_at)) : '') + (r.store_note ? '<br>Needed: ' + h(r.store_note) : ''), 'store w');
    else if (r.store_pending_at) g += f('Store', '📦 Received from Store', r.store_note ? 'Was needed: ' + h(r.store_note) : '', 'recv w');
    const box = document.createElement('div');
    box.innerHTML = `<div class="rqp-grid">${g}</div><div class="rqp-h">Rider's message</div><div class="rqp-msg">${h(r.description || '—')}</div><div class="rqp-h">History &amp; remarks</div>`;
    more.insertBefore(box, more.firstChild);
  }
  new MutationObserver(() => { const d = document.getElementById('rq-drawer'); if (d && !d.dataset.rqp) enhance(d); }).observe(document.body, { childList: true });

  // the "Select all shown" bar stays just under the page header while scrolling (not on top of it)
  function placeBar() {
    const bar = document.getElementById('rq-bulk'); if (!bar) return;
    const tb = document.querySelector('#app-shell .topbar'), sc = bar.closest('.main-area') || document.querySelector('.main-area');
    let top = 0;
    try { if (tb && sc && /sticky|fixed/.test(getComputedStyle(tb).position)) top = Math.max(0, Math.round(tb.getBoundingClientRect().bottom - sc.getBoundingClientRect().top)); } catch (_) {}
    bar.style.top = (top + 6) + 'px';
  }
  setInterval(placeBar, 1500); window.addEventListener('resize', placeBar);
})();
