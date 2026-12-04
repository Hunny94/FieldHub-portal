// FieldHub — sign-in page animation (v144). LOOK ONLY: it never touches what is typed, signing in, or any data.
//   - computer: the navy panel gets a diagonal edge; switching "Sign in" <-> "Create account" sweeps a navy curtain
//     diagonally across the page, the panel and the form swap sides, and the form fields come in one by one
//   - phone / app: the same diagonal curtain sweeps over the screen and the form fields come in one by one
//   - when the sign-in page opens, the curtain also plays once: it covers the page and pulls back into the navy side
//   - a soft gold light glides slowly along the slanted edge, and two little riders (seen from above) ride slowly
//     down the line itself, one after the other (v144)
// The sign-in page stays light. TO REMOVE IT: delete this file (login-fx.js) on GitHub; the page works exactly as before.
(function () {
  'use strict';
  if (window.__fhLoginFx) return; window.__fhLoginFx = true;

  const css = document.createElement('style'); css.id = 'fh-loginfx-css';
  css.textContent = `
    #fx-curtain{position:fixed;inset:0;z-index:60;pointer-events:none;background:linear-gradient(rgba(20,28,80,.9),rgba(20,28,80,.9)),url('banner-riders.jpg') center/cover no-repeat;display:flex;align-items:center;justify-content:center}
    #fx-curtain::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,rgba(224,178,59,0) 40%,rgba(224,178,59,.18) 50%,rgba(224,178,59,0) 60%)}
    @media (min-width:861px){
      #auth-screen.auth-split{background:#fff}
      #auth-screen .auth-left{clip-path:polygon(0 0,100% 0,82% 100%,0 100%)}
      #auth-screen .auth-left-inner{transform:translateX(-7%)}
      #auth-screen.fx-swap{flex-direction:row-reverse}
      #auth-screen.fx-swap .auth-left{clip-path:polygon(18% 0,100% 0,100% 100%,0 100%)}
      #auth-screen.fx-swap .auth-left-inner{transform:translateX(7%)}
      #auth-screen .fx-edge{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}
      #auth-screen .fx-edge line{stroke-width:3;vector-effect:non-scaling-stroke}
      #auth-screen .fx-edge .base{stroke:rgba(224,178,59,.55)}
      #auth-screen .fx-edge .run{stroke:#f5c84a;stroke-dasharray:14 100;stroke-dashoffset:114;animation:fxRun 16s cubic-bezier(.45,0,.55,1) infinite;opacity:.75;filter:drop-shadow(0 0 3px rgba(245,200,74,.6))}
      #auth-screen .fx-riders{position:absolute;left:0;top:0;width:0;height:0;z-index:5;pointer-events:none}
      #auth-screen .fx-riders span{position:absolute;left:0;top:0;width:18px;height:31px;will-change:transform;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
      #auth-screen .fx-edge .r{display:none} #auth-screen.fx-swap .fx-edge .l{display:none} #auth-screen.fx-swap .fx-edge .r{display:inline}
    }
    @media (max-width:860px){#auth-screen .fx-edge{display:none}}
    @keyframes fxRun{0%{stroke-dashoffset:114}70%,100%{stroke-dashoffset:0}}
  `;
  document.head.appendChild(css);

  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_e) { return false; } };
  const wide = () => window.innerWidth > 860;
  const P = (pts) => 'polygon(' + pts.map((p) => p[0] + '% ' + p[1] + '%').join(',') + ')';
  const EASE = 'cubic-bezier(.7,0,.3,1)';

  // the form's lines come in one after another: from a soft blur, sliding up a little
  function fieldsIn(form) {
    if (!form || !form.animate) return;
    [...form.children].filter((c) => c.offsetParent !== null).forEach((c, i) => {
      try { c.animate([{ opacity: 0, transform: 'translateY(14px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
        { duration: 420, delay: 60 + i * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); } catch (_e) {}
    });
  }
  function fieldsOut(form) {
    if (!form || !form.animate || form.style.display === 'none') return;
    try { form.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(5px)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }); } catch (_e) {}
  }

  let busy = false;
  function run(orig, showSignup) {
    const scr = document.getElementById('auth-screen');
    if (busy || !scr || scr.offsetParent === null || !document.body.animate || !scr.animate) return orig(showSignup);
    const from = document.getElementById(showSignup ? 'login-form' : 'signup-form');
    const to = document.getElementById(showSignup ? 'signup-form' : 'login-form');
    busy = true;
    const speed = reduce() ? 0.6 : 1;   // phones/computers set to "reduce motion" get a quicker version
    const cur = document.createElement('div'); cur.id = 'fx-curtain'; cur.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cur);
    let a, b;
    if (wide()) {
      // computer: the navy side grows diagonally over the whole page, then shrinks into the other side
      const navyLeft = [[0, 0], [50, 0], [41, 100], [0, 100]], navyRight = [[59, 0], [100, 0], [100, 100], [50, 100]];
      const fullL = [[0, 0], [135, 0], [115, 100], [0, 100]], fullR = [[-35, 0], [100, 0], [100, 100], [-15, 100]];
      a = showSignup ? [P(navyLeft), P(fullL)] : [P(navyRight), P(fullR)];
      b = showSignup ? [P(fullR), P(navyRight)] : [P(fullL), P(navyLeft)];
    } else {
      // phone: a diagonal curtain comes down over the screen, then lifts away diagonally
      a = [P([[0, 0], [100, 0], [100, 0], [0, -20]]), P([[0, 0], [100, 0], [100, 120], [0, 140]])];
      b = [P([[0, -40], [100, -20], [100, 100], [0, 100]]), P([[0, 100], [100, 120], [100, 100], [0, 100]])];
    }
    fieldsOut(from);
    const done = () => { try { cur.remove(); } catch (_e) {} if (from) { try { from.getAnimations().forEach((x) => x.cancel()); } catch (_e) {} } busy = false; };
    let anim;
    try { anim = cur.animate([{ clipPath: a[0] }, { clipPath: a[1] }], { duration: 520 * speed, easing: EASE, fill: 'forwards' }); }
    catch (_e) { done(); return orig(showSignup); }
    const failSafe = setTimeout(() => { if (busy) { orig(showSignup); done(); } }, 2500);
    anim.onfinish = () => {
      // fully covered: swap the forms (and, on a computer, the sides) where nobody can see it
      try { orig(showSignup); } catch (_e) {}
      if (from) { try { from.getAnimations().forEach((x) => x.cancel()); } catch (_e) {} }
      scr.classList.toggle('fx-swap', !!showSignup && wide());
      fieldsIn(to);
      let anim2;
      try { anim2 = cur.animate([{ clipPath: b[0] }, { clipPath: b[1] }], { duration: 600 * speed, easing: EASE, fill: 'forwards' }); } catch (_e) { clearTimeout(failSafe); done(); return; }
      anim2.onfinish = () => { clearTimeout(failSafe); try { cur.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }).onfinish = done; } catch (_e) { done(); } };
    };
  }

  // the gold edge along the slant (computer only)
  function edge() {
    const left = document.querySelector('#auth-screen .auth-left');
    if (!left || left.querySelector('.fx-edge')) return;
    left.insertAdjacentHTML('beforeend', '<svg class="fx-edge" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<line class="base l" x1="99.7" y1="0" x2="81.7" y2="100"/><line class="run l" x1="99.7" y1="0" x2="81.7" y2="100" pathLength="100"/>' +
      '<line class="base r" x1="18.3" y1="0" x2="0.3" y2="100"/><line class="run r" x1="18.3" y1="0" x2="0.3" y2="100" pathLength="100"/></svg>');
  }
  // when the sign-in page appears, the curtain plays once: it covers the page and pulls back into the navy side
  let introDone = false;
  function intro() {
    const scr = document.getElementById('auth-screen');
    if (introDone || !scr || scr.offsetParent === null || !document.body.animate || busy) return;
    if (getComputedStyle(scr).display === 'none') return;
    // wait until the start-up and welcome screens have gone, so the curtain is seen
    const sp = document.getElementById('fh-splash'), bl = document.getElementById('boot-loading');
    if ((sp && sp.offsetParent !== null && getComputedStyle(sp).opacity !== '0') || (bl && bl.offsetParent !== null)) return;
    introDone = true; edge();
    const cur = document.createElement('div'); cur.id = 'fx-curtain'; cur.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cur);
    const swap = scr.classList.contains('fx-swap');
    const end = wide() ? (swap ? P([[59, 0], [100, 0], [100, 100], [50, 100]]) : P([[0, 0], [50, 0], [41, 100], [0, 100]])) : P([[0, 0], [100, 0], [100, 0], [0, 0]]);
    const start = wide() ? (swap ? P([[-35, 0], [100, 0], [100, 100], [-15, 100]]) : P([[0, 0], [135, 0], [115, 100], [0, 100]])) : P([[0, 0], [100, 0], [100, 120], [0, 140]]);
    const form = document.querySelector('#auth-screen .auth-form:not([style*="display: none"]):not([style*="display:none"])');
    try {
      const a = cur.animate([{ clipPath: start }, { clipPath: start, offset: 0.25 }, { clipPath: end }], { duration: 1100 * (reduce() ? 0.6 : 1), easing: EASE, fill: 'forwards' });
      fieldsIn(form);
      a.onfinish = () => { try { cur.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }).onfinish = () => cur.remove(); } catch (_e) { cur.remove(); } };
      setTimeout(() => { try { cur.remove(); } catch (_e) {} }, 3000);
    } catch (_e) { cur.remove(); }
  }
  const introTimer = setInterval(() => { try { intro(); if (introDone) clearInterval(introTimer); } catch (_e) { clearInterval(introTimer); } }, 150);
  setTimeout(() => clearInterval(introTimer), 20000);

  function hook() {
    if (typeof window.toggleAuthForms !== 'function' || window.toggleAuthForms.__fx) return;
    const orig = window.toggleAuthForms;
    const w = function (showSignup) { try { edge(); return run(orig, showSignup); } catch (_e) { busy = false; return orig(showSignup); } };
    w.__fx = true; window.toggleAuthForms = w;
  }
  hook(); window.addEventListener('load', hook); setTimeout(hook, 0);
  // two little riders seen from above, riding slowly along the gold edge (computer only)
  const RIDER = '<svg viewBox="0 0 20 34" width="18" height="31" aria-hidden="true"><rect x="8.6" y="0" width="2.8" height="7" rx="1.4" fill="#1d1f28"/><rect x="8.6" y="27" width="2.8" height="7" rx="1.4" fill="#1d1f28"/><rect x="7" y="5" width="6" height="22" rx="3" fill="#c8302a"/><rect x="2" y="4" width="16" height="2" rx="1" fill="#aab0bd"/><circle cx="10" cy="12" r="4.2" fill="#f1f3f8" stroke="#3b62cc" stroke-width="1.6"/><rect x="4.5" y="18.5" width="11" height="10" rx="2" fill="#2f52d2"/><rect x="7.5" y="21" width="5" height="5" rx="1" fill="#fff"/></svg>';
  let box = null;
  function ridersFrame(now) {
    requestAnimationFrame(ridersFrame);
    const scr = document.getElementById('auth-screen'), left = scr && scr.querySelector('.auth-left');
    if (!left || !wide() || scr.offsetParent === null || getComputedStyle(scr).display === 'none') { if (box) box.style.display = 'none'; return; }
    // drawn on top of the page (not inside the clipped navy panel), so the riders sit right on the gold line
    if (!box || box.parentNode !== scr) { box = document.createElement('div'); box.className = 'fx-riders'; box.innerHTML = '<span>' + RIDER + '</span><span>' + RIDER + '</span>'; scr.appendChild(box); }
    box.style.display = '';
    const sr = scr.getBoundingClientRect(), lr = left.getBoundingClientRect(), W = lr.width, H = lr.height, ox = lr.left - sr.left + scr.scrollLeft, oy = lr.top - sr.top + scr.scrollTop;
    const swap = scr.classList.contains('fx-swap');
    const x0 = swap ? 0.183 * W : 0.997 * W, x1 = swap ? 0.003 * W : 0.817 * W, dx = x1 - x0, dy = H, len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len, ang = Math.atan2(ux, -uy) * 180 / Math.PI;
    const t = reduce() ? 0 : now / 1000;
    [0, 0.5].forEach((ph, i) => {
      const f = ((t / 26) + ph) % 1, x = ox + x0 + dx * f, y = oy + dy * f;
      const el = box.children[i]; el.style.opacity = String(Math.min(1, f * 10, (1 - f) * 10));
      el.style.transform = 'translate(' + (x - 9).toFixed(1) + 'px,' + (y - 15.5).toFixed(1) + 'px) rotate(' + ang.toFixed(1) + 'deg)';
    });
  }
  requestAnimationFrame(ridersFrame);
  // if the window is resized across the phone/computer line, keep the sides right
  window.addEventListener('resize', () => {
    const scr = document.getElementById('auth-screen'), su = document.getElementById('signup-form');
    if (scr) scr.classList.toggle('fx-swap', wide() && !!su && su.style.display !== 'none');
  });
})();
