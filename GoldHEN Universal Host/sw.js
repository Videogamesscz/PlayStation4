/*
 * Service Worker de caché offline para GoldHEN Universal Host.
 *
 * Estrategia:
 *  - Al instalar, precarga el "esqueleto" de la página (HTML/CSS/JS/JSON).
 *  - Para cualquier petición del mismo origen (incluidos exploits/*.js y
 *    payloads/*.bin), responde primero desde caché si existe; si no,
 *    va a la red y guarda la respuesta en caché para la próxima vez.
 *
 * Resultado práctico: la primera vez que se abre esta página con la
 * PS4 (con internet), todo lo que se llegue a pedir queda cacheado.
 * Las siguientes veces funciona igual aunque no haya red.
 */

const CACHE_NAME = 'goldhen-host-v4';
const PRECACHE = ['./', 'index.html', 'style.css', 'app.js', 'versions.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).catch(() => {
      // Si alguna de estas rutas no existe todavía (repo recién creado),
      // no bloquees la instalación del Service Worker por eso.
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached);
    })
  );
});
