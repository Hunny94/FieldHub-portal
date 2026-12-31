// FieldHub service worker v2 — lets the portal OPEN with no internet.
// It saves the app files (and the CDN libraries the portal needs) on the device.
// Data (requests, circulars, expiry ...) is saved separately by offline.js, never here.
// Network first: online you always get the newest files; offline you get the saved ones.
const CACHE_NAME = 'fieldhub-shell-v174';
const SHELL_FILES = ['./', './index.html', './style.css', './app.js', './reissue.js', './assistant.js', './fh-fields.js', './pos.js', './printers.js', './region-close.js', './roster-ai.js', './top-performers.js', './tp-kpi.js', './kpi-scores.js', './offline.js', './biometric.js', './ui.js', './fuel-sec.js', './fuel-reimb.js', './acks.js', './rq-plus.js', './roster-req.js', './ebike.js', './fh-pills.js', './dash-plus.js', './access-plus.js', './settings-plus.js', './nav-row.js', './fh-idle.js', './fh-polish.js', './fh-keys.js', './ui3d.js', './ios-look.js', './fh-look.js', './loader.js', './login-fx.js', './login-scene.js', './login-handoff.js', './login-city.jpg?v=4', './login-city-dark.jpg?v=4', './insights.js', './fv-drill.js', './fv-exec.js', './fuel-exec.js', './fh-a11y.js', './fh-tidy.js', './fh-multi.js', './datacheck.js', './device.js', './needs-pop.js', './rq-tat.js', './region-upload.js', './config.js', './manifest.json', './404.html', './privacy.html', './terms.html', './logo.png', './logo.jpg', './favicon-192.png', './favicon-32.png', './sidebar-bg.webp', './banner-riders.jpg', './banner-blooddraw.jpg'];
const CDN_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.plot.ly'];

// v191: an update no longer downloads every file again.
//  - install saves only the page itself (the files with a ?v= tag are saved the first time the page asks for them)
//  - activate keeps the saved files that have a ?v= tag (they never change) and the CDN libraries from the old copy,
//    so after an update only the files that really changed are fetched; then the old copy is deleted
//  - when a newer ?v= of a file is saved, the older one is removed (the saved copy does not keep growing)
//  SHELL_FILES is still used, but only on a device that has no saved copy at all (first visit), in the background.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => Promise.all(['./', './index.html', './config.js', './manifest.json'].map((f) => cache.add(f).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = (await caches.keys()).filter((n) => n !== CACHE_NAME);
    const fresh = await caches.open(CACHE_NAME);
    for (const n of names) {
      try {
        const old = await caches.open(n);
        for (const req of await old.keys()) {
          const u = new URL(req.url);
          const keep = (u.origin === self.location.origin && /[?&]v=/.test(u.search)) || CDN_HOSTS.includes(u.hostname);
          if (!keep || await fresh.match(req)) continue;
          const res = await old.match(req); if (res) await fresh.put(req, res);
        }
      } catch (_e) { /* a copy that cannot be read is simply dropped */ }
      await caches.delete(n);
    }
    if (!names.length) { try { await Promise.all(SHELL_FILES.map((f) => fresh.match(f, { ignoreSearch: true }).then((h) => h || fresh.add(f)).catch(() => {}))); } catch (_e) {} }
  })());
  self.clients.claim();
});
// remove older ?v= copies of the same file once a newer one is saved
function dropOlder(cache, request) {
  try {
    const u = new URL(request.url); if (!/[?&]v=/.test(u.search)) return;
    cache.keys().then((ks) => ks.forEach((k) => { const ku = new URL(k.url); if (ku.origin === u.origin && ku.pathname === u.pathname && ku.search !== u.search) cache.delete(k); })).catch(() => {});
  } catch (_e) {}
}

function networkFirst(request, ms) {
  return new Promise((resolve) => {
    let settled = false;
    const fallback = () => caches.match(request, { ignoreSearch: true }).then((c) => c || caches.match('./index.html', { ignoreSearch: true }));
    const timer = ms ? setTimeout(() => { fallback().then((c) => { if (c && !settled) { settled = true; resolve(c); } }); }, ms) : null;
    fetch(request).then((res) => {
      if (timer) clearTimeout(timer);
      if (res && res.ok && !settled) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {}); }
      if (!settled) { settled = true; resolve(res); }
    }).catch(() => { if (timer) clearTimeout(timer); fallback().then((c) => { if (!settled) { settled = true; resolve(c || Response.error()); } }); });
  });
}

function cacheFirst(request) {
  return caches.match(request).then((hit) => hit || fetch(request).then((res) => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(request, copy).then(() => dropOlder(c, request))).catch(() => {}); } return res; }))
    .catch(() => caches.match(request, { ignoreSearch: true }).then((c) => c || Response.error()));
}

function staleWhileRevalidate(request) {
  return caches.match(request).then((hit) => {
    const net = fetch(request).then((res) => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {}); } return res; }).catch(() => hit || Response.error());
    return hit || net;
  });
}

function cdnCacheFirst(request) {
  return caches.match(request).then((hit) => {
    const net = fetch(request).then((res) => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {}); } return res; });
    return hit || net;
  }).catch(() => fetch(request));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('.supabase.co') || url.hostname.endsWith('.supabase.in')) return;   // database / login: never touched here
  if (url.origin === self.location.origin) {
    // v147: files with a version tag (?v=…) never change, so they come straight from the phone/computer's copy;
    // pictures show the saved copy at once and refresh quietly; the page itself and untagged code still ask the
    // network first, but only wait 3 s before using the saved copy (was 6 s), so a slow connection no longer stalls the start
    if (/\.(mp4|webm)$/i.test(url.pathname)) return;   // videos stream straight from the server (the browser keeps its own copy)
    if (/[?&]v=/.test(url.search)) event.respondWith(cacheFirst(req));
    else if (/\.(jpg|jpeg|png|webp|svg|gif|ico)$/i.test(url.pathname)) event.respondWith(staleWhileRevalidate(req));
    else event.respondWith(networkFirst(req, req.mode === 'navigate' || /\.(js|css)$/.test(url.pathname) ? 3000 : 0));
  } else if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(cdnCacheFirst(req));
  }
});
