// Service worker mínimo: app shell offline. Navegação: rede primeiro, cache como fallback.
// Estáticos do Next (hash no nome): cache primeiro.
const V = "modula-v1";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(["/", "/conceitos", "/icon-192.png"])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  const keep = (res) => {
    if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(r, copy)); }
    return res;
  };
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then(keep).catch(() => caches.match(r).then((m) => m || caches.match("/"))));
  } else if (u.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.match(r).then((m) => m || fetch(r).then(keep)));
  } else {
    e.respondWith(fetch(r).then(keep).catch(() => caches.match(r)));
  }
});
