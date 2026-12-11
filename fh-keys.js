/* FieldHub — v188: keyboard shortcuts you can change (saved on this device, for this login).
   • Fixed: Esc (close), Ctrl+K (search on page), Alt+N (main "+ Add"), / (search the menu), ? (this list).
   • Yours to change: open any page of your menu, night mode, notifications, Ask FieldHub.
   • Allowed: Alt + key, Ctrl + Alt + key, Alt + Shift + key. Keys the browser or the portal already use are refused,
     and the same keys can never be given to two things ("Already used by …").
   Settings → Keyboard Shortcuts (Super Admin) and the ? key (everyone) open the list with "Change". Nothing is stored online. */
(function () {
  'use strict';
  if (window.__fhKeys) return; window.__fhKeys = true;
  const esc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const FIXED = [['Esc', 'Close the open window (or the newest notification)'], ['Ctrl + K', 'Jump to the search box on the page'], ['Alt + N', 'The main “+ Add / New” button of the page'], ['/', 'Search the menu'], ['?', 'Show this list of shortcuts']];
  // keys the browser, Windows/Mac or the portal already use
  const RESERVED = new Set(['Alt + N', 'Ctrl + K', 'Alt + D', 'Alt + E', 'Alt + F', 'Alt + F4', 'Alt + Tab', 'Alt + Space', 'Alt + Left', 'Alt + Right', 'Alt + Home', 'Ctrl + Alt + Delete', 'Ctrl + Alt + Del', 'Ctrl + Alt + T', 'Ctrl + Alt + L', 'Alt + Shift + Tab', 'Ctrl + Alt + Tab']);
  const uid = () => { try { return state.user.id; } catch (_e) { return 'x'; } };
  const KEY = () => 'fh_keys_' + uid();
  const DEFAULTS = { 'go:dashboard': 'Alt + 1', 'go:requests': 'Alt + 2', 'go:tasks': 'Alt + 3', 'go:roster': 'Alt + 4', 'go:team': 'Alt + 5', 'go:circulars': 'Alt + 6', night: 'Alt + Shift + D', bell: 'Alt + Shift + B', ask: 'Alt + Shift + A' };
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY()) || 'null'); return v && typeof v === 'object' ? v : Object.assign({}, DEFAULTS); } catch (_e) { return Object.assign({}, DEFAULTS); } };
  const save = (m) => { try { localStorage.setItem(KEY(), JSON.stringify(m)); } catch (_e) { /* */ } };
  // things a shortcut can do
  function actions() {
    const out = [];
    let views = []; try { views = getAllowedViews(); } catch (_e) { /* */ }
    [...new Set(['dashboard', ...views])].forEach((v) => { if (NAV_LABEL[v]) out.push(['go:' + v, 'Open ' + NAV_LABEL[v], () => navigateTo(v)]); });
    out.push(['night', 'Night mode on / off', () => { const b = document.querySelector('#fhl-sb-foot .dn, [data-fh-night], #fh-night-toggle, .fh-night-toggle'); if (b) b.click(); else { try { const cur = localStorage.getItem('fh_theme'); localStorage.setItem('fh_theme', cur === 'dark' ? 'light' : 'dark'); fhApplyTheme(); } catch (_e) { /* */ } } }]);
    out.push(['bell', 'Open notifications', () => { const b = document.querySelector('#notif-bell, #bell-btn, .bell-btn, [aria-label*="otification"]'); if (b) b.click(); }]);
    out.push(['ask', 'Open Ask FieldHub', () => { const b = document.querySelector('#fh-ask-btn, #assistant-btn, [aria-label*="Ask FieldHub"]') || [...document.querySelectorAll('button')].find((x) => /Ask FieldHub/i.test(x.textContent)); if (b) b.click(); }]);
    return out;
  }
  // the keys of a key press, e.g. "Ctrl + Alt + 3"
  function combo(e) {
    if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph'].includes(e.key)) return '';
    let k = e.code && /^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : e.code && /^Digit\d$/.test(e.code) ? e.code.slice(5) : e.code && /^F\d{1,2}$/.test(e.code) ? e.code
      : ({ ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down', ' ': 'Space', Escape: 'Esc' })[e.key] || (e.key.length === 1 ? e.key.toUpperCase() : e.key);
    return [(e.ctrlKey || e.metaKey) && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', k].filter(Boolean).join(' + ');
  }
  function problem(c, id, map) {
    if (!c) return 'Press a key together with Alt.';
    if (c.split(' + ').indexOf('Alt') < 0) return 'Use Alt with the key (Alt + key, Ctrl + Alt + key or Alt + Shift + key), so it never clashes with typing or the browser.';
    if (RESERVED.has(c)) return `“${c}” is already used by the browser or the portal.`;
    if (/^(Ctrl \+ )?Alt( \+ Shift)? \+ (Tab|Esc|Enter|Backspace|Delete|F4)$/.test(c)) return `“${c}” is a system key.`;
    const other = Object.keys(map).find((k) => k !== id && map[k] === c);
    if (other) { const a = actions().find((x) => x[0] === other); return `Already used by “${a ? a[1] : other}”.`; }
    return '';
  }
  // the list (used in the ? window and in Settings → Keyboard Shortcuts)
  function listHtml(map) {
    const acts = actions();
    return `<h3 style="margin:0 0 6px">Always</h3><table style="margin-bottom:14px"><tbody>${FIXED.map(([k, d]) => `<tr><td style="width:150px"><kbd class="fhk">${esc(k)}</kbd></td><td>${esc(d)}</td></tr>`).join('')}</tbody></table>
      <h3 style="margin:0 0 6px">Yours — change them as you like</h3>
      <div style="max-height:46vh;overflow:auto"><table><tbody>${acts.map(([id, label]) => `<tr data-k="${esc(id)}"><td style="width:170px">${map[id] ? `<kbd class="fhk">${esc(map[id])}</kbd>` : '<span class="hint" style="margin:0">— none —</span>'}</td><td>${esc(label)}</td>
        <td style="text-align:right;white-space:nowrap"><button class="btn small outline" type="button" data-chg="${esc(id)}">${map[id] ? 'Change' : 'Set'}</button>${map[id] ? ` <button class="btn small outline" type="button" data-rm="${esc(id)}" title="Remove">✕</button>` : ''}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint" style="margin-top:10px">Saved on this device for your login. Use Alt (or Ctrl + Alt, or Alt + Shift) with a letter or number. <button class="btn small outline" type="button" id="fhk-reset">Back to the defaults</button></p>`;
  }
  function wire(host, redraw) {
    const map = load();
    host.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => { delete map[b.dataset.rm]; save(map); redraw(); }; });
    const r = host.querySelector('#fhk-reset'); if (r) r.onclick = () => { if (!confirm('Put all your shortcuts back to the defaults?')) return; save(Object.assign({}, DEFAULTS)); redraw(); };
    host.querySelectorAll('[data-chg]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.chg, td = b.closest('tr').firstElementChild;
        td.innerHTML = '<kbd class="fhk" style="background:#fff3d6">Press the keys…</kbd>';
        const cap = (e) => {
          e.preventDefault(); e.stopPropagation();
          if (e.key === 'Escape') { done(); redraw(); return; }
          const c = combo(e); if (!c) return;
          const m2 = load(); const why = problem(c, id, m2);
          if (why) { td.innerHTML = `<kbd class="fhk" style="background:#fde7e1">${esc(c)}</kbd><div style="font-size:11.5px;color:#b0391b;max-width:220px">${esc(why)}</div>`; return; }
          m2[id] = c; save(m2); done(); toast('Shortcut saved: ' + c); redraw();
        };
        const done = () => { window.removeEventListener('keydown', cap, true); window.__fhkCapturing = false; };
        window.__fhkCapturing = true; window.addEventListener('keydown', cap, true);
      };
    });
  }
  const STY = '<style>.fhk{display:inline-block;background:var(--line,#eef0f6);border:1px solid rgba(30,42,110,.15);border-bottom-width:2px;padding:2px 8px;border-radius:6px;font:600 12.5px ui-monospace,Menlo,Consolas,monospace;color:#1E2A6E}html.fh-dark .fhk{background:#1d2558;color:#e8ecff;border-color:#36408a}</style>';
  function showHelp() {
    const draw = () => { const m = document.querySelector('#fhk-win'); if (!m) return; m.innerHTML = listHtml(load()); wire(m, draw); };
    openModal(`${STY}<h2 style="margin-top:0">⌨ Keyboard shortcuts</h2><div id="fhk-win"></div>`); draw();
  }
  window.fhKeysHelp = showHelp;
  // Settings → Keyboard Shortcuts
  window.renderShortcutsSettings = async function (body) {
    const draw = () => { body.innerHTML = STY + `<p class="hint" style="margin:0 0 12px">Press <kbd class="fhk">?</kbd> anywhere to see this list. Everyone can change their own shortcuts there.</p>` + listHtml(load()); wire(body, draw); };
    draw();
  };
  // run the shortcuts
  window.addEventListener('keydown', (e) => {
    if (window.__fhkCapturing || e.defaultPrevented) return;
    try { if (!state || !state.user) return; } catch (_e) { return; }
    const a = document.activeElement, typing = a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
    if (e.key === '?' && !typing && !e.ctrlKey && !e.altKey && !document.getElementById('active-modal')) { e.preventDefault(); showHelp(); return; }
    if (!e.altKey) return;
    const c = combo(e); if (!c) return;
    const map = load(); const id = Object.keys(map).find((k) => map[k] === c); if (!id) return;
    const act = actions().find((x) => x[0] === id); if (!act) return;
    e.preventDefault(); try { act[2](); } catch (_e) { /* */ }
  });
})();
