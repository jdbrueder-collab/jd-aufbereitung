// Offline: App-Dateien zuerst aus dem Netz (immer aktuell), sonst aus dem Zwischenspeicher
const C = "jda-v4";
const DATEIEN = ["./", "index.html", "app.css", "config.js", "katalog.js", "kern.js", "rechnen.js", "auftrag.js", "bericht.js", "reel.js", "lack.js", "seiten.js", "img/logo-quer.png", "img/icon-512.png", "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(DATEIEN)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || (u.origin !== location.origin && !u.href.includes("supabase-js"))) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
