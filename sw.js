/* Service Worker der Nachteule: speichert alle Dateien, damit die App offline läuft.
   Wenn du Dateien änderst, erhöhe die Versionsnummer, dann lädt das Handy die neue Version. */
const VERSION = 16; // zusammen mit APP_VERSION in app.js hochzählen
const CACHE = 'nachteule-v' + VERSION;

const DATEIEN = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'quiz.js',
  'fortschritt.js',
  'wald.js',
  'schrank.js',
  'praesentation.js',
  'quiz/bwl.json',
  'lernplan.json',
  'notizen/bwl.json',
  'notizen/finance.json',
  'quiz/finance.json',
  'manifest.json',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((fenster) => fenster.forEach((f) => f.postMessage({ version: VERSION })))
  );
});

// Seite fragt: Welche Version bist du?
self.addEventListener('message', (event) => {
  if (event.data === 'version?' && event.source) event.source.postMessage({ version: VERSION });
});

// Erst aus dem Speicher antworten (schnell + offline), im Hintergrund aktualisieren.
self.addEventListener('fetch', (event) => {
  const anfrage = event.request;
  if (anfrage.method !== 'GET' || new URL(anfrage.url).origin !== self.location.origin) return;

  // Lernplan und Notizen: zuerst aus dem Netz (immer aktuell), offline aus dem Speicher
  if (new URL(anfrage.url).pathname.endsWith('.json') && !new URL(anfrage.url).pathname.endsWith('manifest.json')) {
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        fetch(anfrage.url, { cache: 'no-cache' })
          .then((antwort) => {
            if (antwort && antwort.ok) cache.put(anfrage, antwort.clone());
            return antwort;
          })
          .catch(() => cache.match(anfrage, { ignoreSearch: true }))
      )
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const gespeichert = await cache.match(anfrage, { ignoreSearch: true });
      const ausDemNetz = fetch(anfrage.url, { cache: 'no-cache' })
        .then((antwort) => {
          if (antwort && antwort.ok) cache.put(anfrage, antwort.clone());
          return antwort;
        })
        .catch(() => null);

      if (gespeichert) {
        event.waitUntil(ausDemNetz);
        return gespeichert;
      }
      const netz = await ausDemNetz;
      if (netz) return netz;
      // Offline und nicht im Speicher: Startseite zeigen
      if (anfrage.mode === 'navigate') return cache.match('index.html');
      return new Response('Offline', { status: 503 });
    })
  );
});
