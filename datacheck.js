// datacheck.js — v248 (29 Dec 2026) — "🩺 Data check" for the Super Admin (whole portal)
//  * A button in the top bar (next to Admin Tools) with a red number: how many lines of old data break today's rules.
//  * The pop-up groups the lines by area (Fuel, People, Roster, Requests, Tasks, Inventory, E-Bike), says what is wrong
//    and what to do, and has buttons: 📅 Month / ✎ Open reading (fuel), Open page, ✓ It's correct (hide this line).
//  * Read-only: the check never changes data. Needs migration_122 (fh_data_check, fh_dc_mark, fh_dc_ok).
//  * The count is refreshed at most every 15 minutes (and after the pop-up is closed), so it adds almost no load.
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isSA = () => { try { return typeof isSuperAdmin === 'function' && state && state.profile && isSuperAdmin(); } catch (_e) { return false; } };
  const say = (t) => { try { toast(t); } catch (_e) { alert(t); } };
  const AREA_IC = { Fuel: '⛽', People: '👥', Roster: '🗓', Requests: '📨', Tasks: '✅', Inventory: '📦', 'E-Bike': '🛵' };
  const DC = { rows: null, at: 0, n: null, busy: false, area: '', q: '', open: {} };

  async function load(force) {
    if (DC.busy) return DC.rows;
    if (!force && DC.rows && Date.now() - DC.at < 15 * 60e3) return DC.rows;
    DC.busy = true;
    try {
      const { data, error } = await sb.rpc('fh_data_check');
      if (error) { DC.err = error.message || String(error); DC.rows = null; DC.n = null; }
      else { DC.err = null; DC.rows = data || []; DC.at = Date.now(); DC.n = DC.rows.filter((r) => r.item_key !== '__error__').length; }
    } catch (e) { DC.err = e.message || String(e); }
    DC.busy = false; paintBtn();
    return DC.rows;
  }

  // ---------------------------------------------------------------- top-bar button
  function css() {
    if ($('#dc-css')) return;
    const st = document.createElement('style'); st.id = 'dc-css';
    st.textContent = `#fh-dc-btn{position:relative}#fh-dc-btn .dc-n{position:absolute;top:-6px;right:-7px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#d93025;color:#fff;font:700 11px/18px system-ui;text-align:center;box-shadow:0 0 0 2px #fff}
#fh-dc-btn .dc-n.ok{background:#1e8e3e}
.dc-ov{position:fixed;inset:0;z-index:99990;background:rgba(15,20,50,.45);display:flex;align-items:center;justify-content:center;padding:14px}
.dc-pop{background:#fff;color:#1b1f3b;border-radius:18px;width:min(1100px,100%);max-height:90vh;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,0,0,.3);overflow:hidden}
.dc-hd{padding:16px 20px 10px;border-bottom:1px solid #e8ebf5}.dc-hd h2{margin:0;font-size:19px;color:#1E2A6E}.dc-hd p{margin:4px 0 0;font-size:12.5px;color:#5b6290}
.dc-x{float:right;border:0;background:transparent;font-size:22px;cursor:pointer;color:#1E2A6E;line-height:1}
.dc-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.dc-tab{border:1px solid #d6dbec;background:#fff;color:#1E2A6E;border-radius:999px;padding:5px 11px;font:600 12.5px system-ui;cursor:pointer}
.dc-tab.on{background:#1E2A6E;color:#fff;border-color:#1E2A6E}.dc-tab b{margin-left:4px}
.dc-q{margin-top:10px;width:100%;border:1px solid #d6dbec;border-radius:999px;padding:7px 14px;font:inherit;font-size:13px}
.dc-body{overflow:auto;padding:12px 20px 18px}
.dc-g{border:1px solid #e3e7f2;border-radius:12px;margin:0 0 10px;overflow:hidden}
.dc-gh{display:flex;gap:10px;align-items:center;padding:10px 12px;background:#f6f8fd;cursor:pointer}
.dc-gh .t{font-weight:700;flex:1}.dc-gh .c{background:#d93025;color:#fff;border-radius:999px;padding:1px 9px;font:700 12px system-ui}.dc-gh .a{font-size:11.5px;color:#5b6290;white-space:nowrap}
.dc-fix{padding:8px 12px;font-size:12.5px;background:#fffaf0;border-top:1px solid #f3e3c0;color:#6b4a00}
.dc-r{display:flex;gap:10px;align-items:center;padding:8px 12px;border-top:1px solid #eef0f7;font-size:13px}
.dc-r .w{flex:1;min-width:0}.dc-r .w b{display:block}.dc-r .w span{color:#4a5180;font-size:12.5px}
.dc-r .bt{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.dc-r .bt button{border:1px solid #d6dbec;background:#fff;color:#1E2A6E;border-radius:999px;padding:4px 10px;font:600 12px system-ui;cursor:pointer;white-space:nowrap}
.dc-r .bt button.ok{color:#1e7e34;border-color:#b9e0c2}
.dc-err{padding:8px 12px;font-size:12px;color:#777;border-top:1px solid #eef0f7}
.dc-empty{padding:30px;text-align:center;color:#1e7e34;font-weight:600}
.dc-more{padding:6px 12px;font-size:12px;color:#5b6290;border-top:1px solid #eef0f7}
html.fh-dark .dc-pop{background:#141a3f;color:#e8ebff}html.fh-dark .dc-hd{border-color:#2c3672}html.fh-dark .dc-gh{background:#1b2350}html.fh-dark .dc-g,html.fh-dark .dc-r{border-color:#2c3672}
html.fh-dark .dc-fix{background:#2d2614;color:#f3d9a8;border-color:#5a4a20}html.fh-dark .dc-tab,html.fh-dark .dc-r .bt button,html.fh-dark .dc-q{background:#1b2350;color:#e8ebff;border-color:#2c3672}
html.fh-dark .dc-tab.on{background:#c9d2ff;color:#141a3f}html.fh-dark .dc-r .w span,html.fh-dark .dc-hd p{color:#aab3e6}
@media (max-width:640px){#fh-dc-btn .tbp-t{display:none}.dc-r{flex-wrap:wrap}.dc-r .bt{width:100%;justify-content:flex-start}}`;
    document.head.appendChild(st);
  }
  function paintBtn() {
    const b = $('#fh-dc-btn'); if (!b) return;
    let n = b.querySelector('.dc-n');
    if (DC.n == null) { if (n) n.remove(); return; }
    if (!n) { n = document.createElement('span'); n.className = 'dc-n'; b.appendChild(n); }
    n.textContent = DC.n > 999 ? '999+' : String(DC.n); n.classList.toggle('ok', DC.n === 0);
    b.dataset.tip = DC.n ? `Data check — ${DC.n} to look at` : 'Data check — nothing to fix';
  }
  function placeBtn() {
    const act = $('.top-ribbon-actions'); if (!act) return;
    let b = $('#fh-dc-btn');
    if (!isSA()) { if (b) b.remove(); return; }
    css();
    if (!b) {
      b = document.createElement('button'); b.id = 'fh-dc-btn'; b.type = 'button'; b.className = 'ribbon-link'; b.dataset.fhS = '1';
      b.setAttribute('aria-label', 'Data check');
      b.innerHTML = '<span class="tbp-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2.5-6 4 12 2.5-6H21"/></svg></span><span class="tbp-t">Data check</span>';
      b.dataset.tip = 'Data check';
      b.onclick = openPop;
      paintBtn();
      if (!DC.started) { DC.started = true; setTimeout(() => load(false), 4000); setInterval(() => { if (!document.hidden && isSA()) load(false); }, 15 * 60e3); }
    }
    // v252: sit right AFTER Admin Tools. (Before it, topbar-plus.js moved Admin Tools back next to the errors chip and
    // this file moved itself again — the two buttons kept swapping places.)
    const at = $('#fh-at-btn'), bell = $('#notif-bell-btn');
    if (at && at.parentNode === act) { if (at.nextSibling !== b) act.insertBefore(b, at.nextSibling); }
    else if (bell && bell.parentNode === act) { if (b.nextSibling !== bell) act.insertBefore(b, bell); }
    else if (b.parentNode !== act) act.appendChild(b);
  }

  // ---------------------------------------------------------------- pop-up
  async function openPop() {
    css();
    document.querySelectorAll('.dc-ov').forEach((x) => x.remove());
    const ov = document.createElement('div'); ov.className = 'dc-ov';
    ov.innerHTML = `<div class="dc-pop" role="dialog" aria-label="Data check"><div class="dc-hd"><button type="button" class="dc-x" aria-label="Close">✕</button>
      <h2>🩺 Data check</h2><p>Older data that does not fit today's rules. Nothing here is changed by itself — open each line, fix it, or press <b>✓ It's correct</b> to hide it. Fuel looks at this and last fuel month.</p>
      <div class="dc-tabs"></div><input type="search" class="dc-q" placeholder="🔍 Search name, Employee ID, number…"></div><div class="dc-body"><p style="color:#5b6290">Checking…</p></div></div>`;
    document.body.appendChild(ov);
    const close = () => { ov.remove(); document.removeEventListener('keydown', onKey, true); load(true); };
    const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.frm-ov') && !document.querySelector('.modal-overlay')) { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey, true);
    ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('.dc-x')) close(); });
    window.__dcClose = close;
    ov.querySelector('.dc-q').value = DC.q;
    ov.querySelector('.dc-q').oninput = (e) => { DC.q = e.target.value; paint(ov); };
    await load(true);
    paint(ov);
  }

  function paint(ov) {
    const body = ov.querySelector('.dc-body'), tabs = ov.querySelector('.dc-tabs');
    if (DC.err) {
      body.innerHTML = /fh_data_check|does not exist|not find/i.test(DC.err)
        ? '<div class="dc-empty" style="color:#b3261e">The data check is not switched on yet — please run <b>migration_122.sql</b> in Supabase.</div>'
        : `<div class="dc-empty" style="color:#b3261e">Could not run the check: ${esc(DC.err)}</div>`;
      tabs.innerHTML = ''; return;
    }
    const all = DC.rows || [];
    const real = all.filter((r) => r.item_key !== '__error__');
    const areas = [...new Set(all.map((r) => r.area))];
    const cnt = (a) => real.filter((r) => !a || r.area === a).length;
    tabs.innerHTML = [''].concat(areas).map((a) => `<button type="button" class="dc-tab${DC.area === a ? ' on' : ''}" data-a="${esc(a)}">${a ? (AREA_IC[a] || '•') + ' ' + esc(a) : 'All'}<b>${cnt(a)}</b></button>`).join('');
    tabs.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { DC.area = b.dataset.a; paint(ov); }));
    const q = DC.q.trim().toLowerCase();
    const show = all.filter((r) => (!DC.area || r.area === DC.area) && (!q || r.item_key === '__error__' || (r.label + ' ' + r.detail).toLowerCase().includes(q)));
    if (!real.length && !all.length) { body.innerHTML = '<div class="dc-empty">✓ Nothing to fix — all checked data fits today\'s rules.</div>'; return; }
    const groups = []; const byK = {};
    show.forEach((r) => { if (!byK[r.check_key]) { byK[r.check_key] = { k: r.check_key, area: r.area, title: r.title, fix: r.fix, rows: [], errs: [] }; groups.push(byK[r.check_key]); } (r.item_key === '__error__' ? byK[r.check_key].errs : byK[r.check_key].rows).push(r); });
    const vis = groups.filter((g) => g.rows.length || g.errs.length);
    if (!vis.filter((g) => g.rows.length).length && !vis.length) { body.innerHTML = `<div class="dc-empty">✓ Nothing to fix${DC.area ? ' in ' + esc(DC.area) : ''}${q ? ' for this search' : ''}.</div>`; return; }
    vis.sort((a, b) => b.rows.length - a.rows.length);
    body.innerHTML = vis.map((g) => {
      const open = DC.open[g.k] !== undefined ? DC.open[g.k] : (vis.length <= 3 || g.rows.length <= 5);
      return `<div class="dc-g" data-g="${esc(g.k)}"><div class="dc-gh" data-tg="${esc(g.k)}"><span class="t">${open ? '▾' : '▸'} ${esc(g.title)}</span>${g.rows.length ? `<span class="c">${g.rows.length}${g.rows.length >= 300 ? '+' : ''}</span>` : ''}<span class="a">${AREA_IC[g.area] || ''} ${esc(g.area)}</span></div>
        ${open ? `${g.rows.length ? `<div class="dc-fix">💡 <b>What to do:</b> ${esc(g.fix)}</div>` : ''}
        ${g.rows.slice(0, 150).map((r) => row(r)).join('')}${g.rows.length > 150 ? `<div class="dc-more">…and ${g.rows.length - 150} more. Use the search to find a line.</div>` : ''}
        ${g.errs.map((r) => `<div class="dc-err">⚙ This check could not run here (${esc(r.detail)}). The other checks are fine.</div>`).join('')}` : ''}</div>`;
    }).join('') + '<p style="margin:10px 0 0;font-size:12px"><a href="#" class="dc-hidden">Show lines marked ✓ correct</a></p><div class="dc-hlist"></div>';
    body.querySelectorAll('[data-tg]').forEach((h) => (h.onclick = () => { const k = h.dataset.tg; const g = vis.find((x) => x.k === k); const cur = DC.open[k] !== undefined ? DC.open[k] : (vis.length <= 3 || g.rows.length <= 5); DC.open[k] = !cur; paint(ov); }));
    body.querySelectorAll('[data-go]').forEach((b) => (b.onclick = (e) => act(e, b.dataset.go, ov)));
    body.querySelectorAll('[data-ok]').forEach((b) => (b.onclick = () => markOk(b.dataset.ok, ov)));
    const hl = body.querySelector('.dc-hidden'); if (hl) hl.onclick = (e) => { e.preventDefault(); showHidden(body.querySelector('.dc-hlist'), ov); };
  }
  function row(r) {
    const t = r.target || '', btns = [];
    if (t.startsWith('mon:')) { btns.push(`<button type="button" data-mon="${esc(t.slice(4))}">📅 Month</button>`); btns.push(`<button type="button" data-go="${esc('fix:' + t.slice(4))}">✎ Open reading</button>`); }
    else if (t.startsWith('fix:')) { btns.push(`<button type="button" data-go="${esc(t)}">✎ Open reading</button>`); if (r.person_id) btns.push(`<button type="button" data-mon="${esc(t.slice(4))}">📅 Month</button>`); }
    else if (t.startsWith('nav:')) btns.push(`<button type="button" data-go="${esc(t)}">Open ${esc((typeof NAV_LABEL === 'object' && NAV_LABEL[t.slice(4)]) || 'page')} →</button>`);
    btns.push(`<button type="button" class="ok" data-ok="${esc(r.check_key + '\u0001' + r.item_key)}" title="Hide this line — it is correct as it is">✓ It's correct</button>`);
    return `<div class="dc-r"><div class="w"><b>${esc(r.label)}</b><span>${esc(r.detail)}</span></div><div class="bt">${btns.join('')}</div></div>`;
  }
  async function act(e, go, ov) {
    e.preventDefault();
    if (go.startsWith('nav:')) {
      const v = go.slice(4);
      if (typeof getAllowedViews === 'function' && !getAllowedViews().includes(v)) { say('That page is not in your menu.'); return; }
      ov.remove(); if (typeof navigateTo === 'function') navigateTo(v); return;
    }
    if (go.startsWith('fix:')) {
      const [pid, day] = go.slice(4).split('|');
      if (typeof window.frReadingModal !== 'function') { say('Open Daily Readings once, then try again.'); return; }
      try {
        const [{ data: r }, { data: p }] = await Promise.all([sb.from('fr_readings').select('*').eq('person_id', pid).eq('day', day).maybeSingle(), sb.from('fr_people').select('full_name, employee_id').eq('id', pid).maybeSingle()]);
        ov.style.display = 'none';   // the reading window opens under ours otherwise — show the check again when it closes
        await window.frReadingModal(pid, day, r || {}, () => load(true).then(() => paint(ov)), p ? p.full_name + ' · ' + (p.employee_id || '') : '');
        const back = setInterval(() => { if (!document.body.contains(ov)) { clearInterval(back); return; } if (!document.querySelector('.modal-overlay')) { clearInterval(back); ov.style.display = ''; } }, 400);
      } catch (err) { say('Could not open: ' + (err.message || err)); }
    }
  }
  async function markOk(k, ov) {
    const [ck, item] = k.split('\u0001');
    const note = prompt('Mark this line as correct? It will be hidden from the data check.\nNote (optional — why it is correct):', '');
    if (note === null) return;
    const { error } = await sb.rpc('fh_dc_mark', { p_check: ck, p_item: item, p_note: note || null, p_ok: true });
    if (error) { say('Could not save: ' + error.message); return; }
    DC.rows = (DC.rows || []).filter((r) => !(r.check_key === ck && r.item_key === item)); DC.n = DC.rows.filter((r) => r.item_key !== '__error__').length; paintBtn(); paint(ov);
  }
  async function showHidden(host, ov) {
    host.innerHTML = '<p style="font-size:12px;color:#5b6290">Loading…</p>';
    const { data, error } = await sb.from('fh_dc_ok').select('*').order('ok_at', { ascending: false }).limit(200);
    if (error) { host.innerHTML = '<p style="font-size:12px;color:#b3261e">' + esc(error.message) + '</p>'; return; }
    if (!(data || []).length) { host.innerHTML = '<p style="font-size:12px;color:#5b6290">No lines are marked correct.</p>'; return; }
    host.innerHTML = `<div class="dc-g">${data.map((x) => `<div class="dc-r"><div class="w"><b>${esc(x.check_key)} · ${esc(x.item_key)}</b><span>${x.note ? esc(x.note) + ' · ' : ''}${esc(new Date(x.ok_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</span></div><div class="bt"><button type="button" data-un="${esc(x.check_key + '\u0001' + x.item_key)}">↩ Show again</button></div></div>`).join('')}</div>`;
    host.querySelectorAll('[data-un]').forEach((b) => (b.onclick = async () => {
      const [ck, item] = b.dataset.un.split('\u0001');
      const { error: e2 } = await sb.rpc('fh_dc_mark', { p_check: ck, p_item: item, p_note: null, p_ok: false });
      if (e2) { say('Could not save: ' + e2.message); return; }
      await load(true); paint(ov);
    }));
  }

  window.fhDataCheck = openPop;
  let t = 0;
  const tick = () => { t = 0; try { placeBtn(); } catch (_e) {} };
  new MutationObserver(() => { if (!t) t = setTimeout(tick, 200); }).observe(document.documentElement, { childList: true, subtree: true });
  tick();
})();
