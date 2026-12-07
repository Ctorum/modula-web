// Service worker mínimo: app shell offline. Navegação: rede primeiro, cache como fallback.
// Estáticos do Next (hash no nome): cache primeiro.
const V = "modula-v6";
const offline = () =>
  new Response(
    '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>Sem conexão | Modula</title><body style="font-family:system-ui,sans-serif;max-width:34rem;margin:0 auto;padding:2rem"><h1>Sem conexão</h1><p>Esta página não está disponível offline. Reconecte e recarregue.</p><p><a href="/">Explorar acordes</a></p>',
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(["/", "/aprender", "/progressoes", "/favoritos", "/ajustes", "/icon-192.png"])).then(() => self.skipWaiting()));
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
    e.respondWith(fetch(r).then(keep).catch(() => caches.match(r).then((m) => m || caches.match(u.pathname)).then((m) => m || offline())));
  } else if (u.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.match(r).then((m) => m || fetch(r).then(keep)));
  } else {
    e.respondWith(fetch(r).then(keep).catch(() => caches.match(r)));
  }
});
