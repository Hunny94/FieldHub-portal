// =====================================================================================
// fh-tips.js — v202: every button shows a short line about what it does when the mouse rests on it.
//   Buttons that already have their own hint keep it. Others get one from the list below (by their words),
//   or "Click to …" made from the button's own words. Look only; nothing is saved.
//   TO REMOVE: delete fh-tips.js and its line in index.html.
// =====================================================================================
(function () {
  'use strict';
  if (window.__fhTips) return; window.__fhTips = true;
  // [words in the button, hint]  — first match wins
  const MAP = [
    [/^(\+|＋)?\s*new request$/, 'Raise a new request (tool, uniform, day off …)'],
    [/^(\+|＋)?\s*new query$/, 'Ask the Super Admin a question; you get a notification when it is answered'],
    [/^(\+|＋)?\s*(add|new)\b(.*)$/, (m) => 'Add a new' + (m[3] ? m[3] : ' item')],
    [/^save( changes)?( \(\d+\))?$/, 'Save what you changed on this screen'],
    [/^save remarks$/, 'Save the remarks'],
    [/^(cancel|close|✕|×|x)$/, 'Close without saving / cancel'],
    [/^(edit|✎|✏️?)$/, 'Change this item'],
    [/^(delete|delete permanently|remove)$/, 'Delete this item (asks you first)'],
    [/^(history|🕘)$/, 'See the history of changes'],
    [/logs?$/, 'See who changed what and when on this screen'],
    [/^(↺|undo|revert)$/, 'Undo the last mark / go back one step'],
    [/^(details|details ›|details ▾|open|view|view ›)$/, 'Open the full details'],
    [/^send( reply)?$/, 'Send your message'],
    [/^send back/, 'Return it to the person before, with a reason'],
    [/^(approve|✓ approve|approve selected)/, 'Approve and pass it to the next step'],
    [/^(reject|reject selected)/, 'Reject it (a reason is asked)'],
    [/^(★ )?final( selected)?$/, 'Final review: lock these figures as approved'],
    [/^resolve( & close)?$/, 'Mark as solved; the person is notified'],
    [/^in progress$/, 'Mark that you started working on it'],
    [/pending (from )?store/, 'Mark it as waiting for the main store'],
    [/received( from store)?$/, 'Mark it as received'],
    [/^not returned$/, 'Mark that it was not returned yet'],
    [/^not issued$/, 'Mark that it was never issued, so it is not counted'],
    [/^(yes|no)$/, (m) => 'Answer "' + m[1] + '"'],
    [/^re-?issue/, 'Issue the tool again now'],
    [/^request from store/, 'Raise the rider\'s request and mark it Pending from Store'],
    [/^(⬇\s*)?(download|excel|csv)/, 'Download this list as an Excel file'],
    [/^(⬆\s*)?upload/, 'Upload an Excel / CSV file (the file itself is not stored)'],
    [/template$/, 'Download an empty Excel file in the right format'],
    [/^(clear|clear filters)$/, 'Remove all filters and show everything'],
    [/^(refresh|reload|⟳|↻)$/, 'Load the latest data again'],
    [/^(print)$/, 'Print this page'],
    [/^select all/, 'Tick every item shown'],
    [/^(show|hide) summary/, 'Show or hide the summary'],
    [/^assign/, 'Give it to a team member'],
    [/^lock$/, 'Lock it so others cannot change it'],
    [/^unlock$/, 'Unlock it (a reason is asked)'],
    [/^push to/, 'Send the final figures to Fuel Trends'],
    [/^copy/, 'Copy to the clipboard'],
    [/^(next|›|→)$/, 'Go to the next one'], [/^(back|previous|‹|←)/, 'Go back'],
    [/^(sign out|log out)$/, 'Sign out of FieldHub'],
    [/^filter/, 'Show only what matches'],
    [/^(fleet \/ crm)/, 'Tag the selected people as managed by Fleet or CRM'],
    [/^visits × km$/, 'Approved after review = visits × per-visit KM (never more than Approved by HOD)']
  ];
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\(\d+\)|\d+$/g, '').trim().toLowerCase();
  function tipFor(el) {
    const raw = (el.textContent || '').replace(/\s+/g, ' ').trim();
    const t = clean(raw), icon = raw.length <= 3 ? raw : '';
    for (const [rx, out] of MAP) { const m = rx.exec(t) || (icon && rx.exec(icon)); if (m) return typeof out === 'function' ? out(m) : out; }
    if (!t || t.length > 60) return '';
    const w = t.replace(/[›▾▴→]/g, '').trim();
    if (/^(last )?\d+\s*(days?|weeks?|months?|years?)$/.test(w)) return 'Show the last ' + w.replace(/^last /, '');
    if (/^(today|yesterday|this week|this month|all)$/.test(w)) return 'Show ' + w;
    if (el.closest('.fa-chip, .rq-chips, .hq-tabs, .fhl-chips, [class*="chip"], [class*="tab"]')) return 'Show only: ' + w;
    return 'Click to ' + w;
  }
  function run(root) {
    (root || document).querySelectorAll('button:not([title]):not([data-fht]), .btn:not([title]):not([data-fht]), .fa-chip:not([title]):not([data-fht]), [role="button"]:not([title]):not([data-fht])').forEach((el) => {
      el.dataset.fht = '1';
      const a = el.getAttribute('aria-label'); const t = a || tipFor(el);
      if (t) el.title = t;
    });
  }
  let q = 0;
  new MutationObserver(() => { if (!q) q = setTimeout(() => { q = 0; run(); }, 120); }).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(run, 800);
})();
