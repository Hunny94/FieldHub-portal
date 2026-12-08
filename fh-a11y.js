// =====================================================================================
// FieldHub — readable and labelled (v169, audit "Pack 3"). LOOK + SCREEN-READER HELP ONLY:
// it never changes data, saving or what anyone can see or do.
//   1. Faint text: a few known spots get stronger colours (light and dark mode), and a small
//      "contrast guard" darkens / lightens any other small text that is too faint to read
//      (standard: 4.5 : 1). Brand colours of big areas are not touched.
//   2. Every drop-down and typing box gets a name that screen readers and voice typing can use.
//   3. Empty table headings get a hidden name ("Actions"); the sign-in page is marked as the main area.
//   4. On phones, text smaller than 11.5 px is raised to 11.5 px.
//   5. The welcome-tour dots show in dark mode.
// TO REMOVE IT: delete this file and its line in index.html; everything returns to how it was.
// =====================================================================================
(function () {
  'use strict';
  if (window.fhA11y) return;

  // ---------------------------------------------------------------- 1a. known faint spots
  const css = document.createElement('style'); css.id = 'fh-a11y-css';
  css.textContent = [
    '.fh-sr{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}',
    '#auth-screen a[href$="privacy.html"],#auth-screen a[href$="terms.html"]{color:#24384b!important}',
    '.ribbon-subtitle{color:#dde3f7!important;opacity:1!important}',
    '.fv-fg>label,.ft-bar .fv-fg>label,.ft-dd>label{color:#5c6480!important}',
    'html.fh-dark .fv-fg>label,html.fh-dark .ft-bar .fv-fg>label,html.fh-dark .ft-dd>label{color:#aab3d6!important}',
    'html.fh-dark .pr-k small{color:#a7b0d4!important}',
    'html.fh-dark #fh-tour span[style*="var(--ink"]{background:#8da0ff!important}',
    'html.fh-dark #fh-tour span[style*="#c9cfe8"]{background:#4a5384!important}',
  ].join('\n');
  document.head.appendChild(css);

  // ---------------------------------------------------------------- helpers
  const isDark = () => document.documentElement.classList.contains('fh-dark');
  const phone = () => window.matchMedia('(max-width:700px)').matches;
  const parse = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const mix = (c, to, t) => ({ r: Math.round(c.r + (to.r - c.r) * t), g: Math.round(c.g + (to.g - c.g) * t), b: Math.round(c.b + (to.b - c.b) * t), a: 1 });
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const css3 = (c) => `rgb(${c.r}, ${c.g}, ${c.b})`;
  const WHITE = { r: 255, g: 255, b: 255, a: 1 }, BLACK = { r: 0, g: 0, b: 0, a: 1 };
  const ownText = (el) => { for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) return true; return false; };
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const SKIP = 'svg,canvas,video,script,style,.fh-sr,#fh-load,.plotly,.js-plotly-plot';

  // the colour behind an element (null = picture or gradient behind it: leave it alone)
  function backdrop(el) {
    const layers = []; let owner = null;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null;
      const c = parse(s.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (!owner) owner = n; if (c.a >= 0.99) break; }
    }
    let bg = isDark() ? { r: 13, g: 18, b: 48, a: 1 } : WHITE;
    for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
    return { bg, owner };
  }

  // ---------------------------------------------------------------- 1b. contrast guard
  const changed = new Set();
  function fixContrast(el) {
    if (el.closest(SKIP) || !ownText(el) || !visible(el)) return;
    const s = getComputedStyle(el); const fg0 = parse(s.color); if (!fg0 || fg0.a < 0.3) return;
    const size = parseFloat(s.fontSize) || 14, bold = (parseInt(s.fontWeight, 10) || 400) >= 700;
    const need = (size >= 24 || (bold && size >= 18.66)) ? 3 : 4.5;
    const b = backdrop(el); if (!b) return;
    const fg = over(fg0, b.bg);
    if (ratio(fg, b.bg) >= need) return;
    const darkBg = lum(b.bg) < 0.4;
    for (let t = 0.1; t <= 1.001; t += 0.1) {              // move the text colour toward white (dark backdrop) or black
      const c = mix(fg, darkBg ? WHITE : BLACK, t);
      if (ratio(c, b.bg) >= need) { remember(el, 'color'); el.style.setProperty('color', css3(c), 'important'); return; }
    }
    // still too weak (e.g. white text on a light-blue chip): deepen that small element's own background
    const o = b.owner; if (!o || (o !== el && o !== el.parentElement)) return;
    const r = o.getBoundingClientRect(); if (r.width * r.height > 60000) return;   // never recolour big panels
    for (let t = 0.1; t <= 0.6; t += 0.05) {
      const nb = mix(b.bg, darkBg || lum(fg) > 0.5 ? BLACK : WHITE, t);
      if (ratio(fg, nb) >= need) { remember(o, 'background-color'); o.style.setProperty('background-color', css3(nb), 'important'); return; }
    }
  }
  function remember(el, prop) {
    const k = 'fhA11y' + (prop === 'color' ? 'C' : prop === 'font-size' ? 'F' : 'B');
    if (!(k in el.dataset)) { el.dataset[k] = el.style.getPropertyValue(prop) + '|' + el.style.getPropertyPriority(prop); changed.add(el); }
  }
  function undoAll() {
    changed.forEach((el) => {
      [['fhA11yC', 'color'], ['fhA11yB', 'background-color'], ['fhA11yF', 'font-size']].forEach(([k, p]) => {
        if (!(k in el.dataset)) return;
        const [v, pr] = el.dataset[k].split('|'); el.style.removeProperty(p); if (v) el.style.setProperty(p, v, pr || '');
        delete el.dataset[k];
      });
    });
    changed.clear();
  }

  // ---------------------------------------------------------------- 4. small text on phones
  function fixSize(el) {
    if (!phone() || el.closest(SKIP) || !ownText(el)) return;
    const f = parseFloat(getComputedStyle(el).fontSize);
    if (f >= 8 && f < 11.5) { remember(el, 'font-size'); el.style.setProperty('font-size', '11.5px', 'important'); }
  }

  // ---------------------------------------------------------------- 2. names for boxes and drop-downs
  const clean = (t) => String(t || '').replace(/\s+/g, ' ').replace(/[:*]\s*$/, '').trim().slice(0, 60);
  function hasName(el) {
    if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.title) return true;
    if (el.closest('label')) return true;
    if (el.id) { try { if (document.querySelector('label[for="' + CSS.escape(el.id) + '"]')) return true; } catch (_e) {} }
    return false;
  }
  function nameFor(el) {
    const row = el.closest('.form-row,.fv-fg,.ft-dd,.field,.form-group');
    const lab = row && row.querySelector('label,.label,small,b');
    if (lab && lab !== el && clean(lab.textContent)) return clean(lab.textContent);
    let p = el.previousElementSibling;
    if (p && /^(LABEL|SPAN|SMALL|B|STRONG)$/.test(p.tagName) && clean(p.textContent) && clean(p.textContent).length <= 40) return clean(p.textContent);
    if (el.placeholder) return clean(el.placeholder);
    if (el.tagName === 'SELECT' && el.options.length) return 'Choose: ' + clean(el.options[0].textContent);
    const k = el.dataset && (el.dataset.k || el.dataset.key);
    if (k) return clean(k.replace(/[_-]/g, ' '));
    if (el.id) return clean(el.id.replace(/^[a-z]{1,4}-/, '').replace(/[_-]/g, ' '));
    return el.type === 'date' ? 'Date' : el.tagName === 'SELECT' ? 'Choose an option' : 'Text';
  }
  function fixLabel(el) {
    if (el.type === 'hidden' || el.type === 'submit' || el.type === 'button' || hasName(el)) return;
    el.setAttribute('aria-label', nameFor(el));
  }

  // ---------------------------------------------------------------- 3. empty table headings, main area
  function fixTh(th) {
    if (clean(th.textContent) || th.getAttribute('aria-label')) return;
    const s = document.createElement('span'); s.className = 'fh-sr'; s.textContent = 'Actions'; th.appendChild(s);
  }
  function fixMain() {   // name the sign-in page as the main area, but only when the portal is not on screen (never touches the portal itself)
    const a = document.getElementById('auth-screen'); if (!a) return;
    const app = document.getElementById('app-shell');
    const st = getComputedStyle(a);
    const signIn = visible(a) && st.display !== 'none' && st.visibility !== 'hidden' && !(app && visible(app));
    if (signIn) {
      if (a.getAttribute('role') !== 'main') { a.setAttribute('role', 'main'); a.setAttribute('aria-label', 'Sign in'); }
    } else if (a.getAttribute('role') === 'main') { a.removeAttribute('role'); a.removeAttribute('aria-label'); }
  }

  // ---------------------------------------------------------------- run on the page and on anything new
  const pending = new Set(); let timer = 0;
  function queue(root) { pending.add(root); if (!timer) timer = setTimeout(flush, 250); }
  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    const all = [root, ...root.querySelectorAll('*')];
    let n = 0;
    for (const el of all) {
      if (++n > 4000) break;
      const t = el.tagName;
      if (t === 'SELECT' || t === 'TEXTAREA' || t === 'INPUT') fixLabel(el);
      else if (t === 'TH') fixTh(el);
      if (ownText(el)) { fixSize(el); fixContrast(el); }
    }
  }
  function flush() {
    timer = 0; const roots = [...pending]; pending.clear();
    const run = () => { try { fixMain(); roots.forEach(scan); } catch (_e) {} };
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 800 }); else run();
  }
  function rescanAll() { undoAll(); queue(document.body); }

  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach((x) => { if (x.nodeType === 1 && !x.closest('#fh-a11y-css')) queue(x); });
      else if (m.type === 'attributes' && m.target === document.documentElement) { rescanAll(); return; }   // light / dark switch
    }
  });
  function start() {
    mo.observe(document.body, { childList: true, subtree: true });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', () => { clearTimeout(start._r); start._r = setTimeout(rescanAll, 400); });
    queue(document.body);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  setInterval(() => { try { fixMain(); } catch (_e) {} }, 1500);
  window.fhA11y = { version: 169, rescan: rescanAll };
})();
