const CACHE_VERSION = "natation-v3";

const SHELL_FILES = [
  "./NatationGroupes.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
  "./lib/xlsx.full.min.js"
];

self.addEventListener("install", (event) => {
  // Mise en cache fichier par fichier : un échec ponctuel (CDN GitHub Pages
  // temporairement indisponible) sur un fichier ne doit pas empêcher la mise
  // en cache des autres (contrairement à cache.addAll, qui est tout-ou-rien
  // et aurait laissé l'application sans aucun cache hors ligne).
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      Promise.all(SHELL_FILES.map((url) =>
        fetch(url, { cache: "reload" }).then((res) => {
          if (res && res.ok) return cache.put(url, res);
        }).catch(() => {})
      ))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('natation-') && k !== CACHE_VERSION).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match("./NatationGroupes.html"))
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const cached = await cache.match(req);
      const network = fetch(req)
        .then((resp) => {
          if (resp && resp.ok) cache.put(req, resp.clone());
          return resp;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
