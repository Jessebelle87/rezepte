// Offline-Speicher der App. Bei jeder Änderung an Code, Stil oder Daten VERSION erhöhen,
// damit die Geräte die neue Fassung holen.

const VERSION = "v1";
const CACHE = `rezepte-${VERSION}`;

const GRUNDLAGE = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/stil.css",
  "js/app.js",
  "js/hilfen.js",
  "js/portionen.js",
  "js/speicher.js",
  "js/ansichten/rezept.js",
  "js/ansichten/rezeptbuch.js",
  "js/ansichten/mealplan.js",
  "js/ansichten/beutel.js",
  "js/ansichten/einkauf.js",
  "js/ansichten/budget.js",
  "assets/icons/icon-maskable-512.png",
  "daten/rezepte.json",
  "daten/mealplan.json",
  "daten/verknuepfungen.json",
  "assets/fonts/parisienne-latin-400-normal.woff2",
  "assets/fonts/caveat-latin-400-normal.woff2",
  "assets/fonts/caveat-latin-700-normal.woff2",
  "assets/fonts/kalam-latin-400-normal.woff2",
  "assets/fonts/kalam-latin-700-normal.woff2",
  "assets/icons/icon-180.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  ...["apero", "fleisch", "gefluegel", "fisch", "pasta", "vegi", "saucen", "desserts", "backwaren"].map(
    (k) => `assets/deko/kap_${k}.jpg`
  ),
  "assets/deko/ecke_herzhaft.jpg",
  "assets/deko/ecke_suess.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Ohne diese Dateien läuft die App nicht – muss klappen
      await cache.addAll(GRUNDLAGE);
      // Rezeptbilder und Vorschaubilder aus den Rezeptdaten ableiten; einzelne Fehler sind nicht schlimm
      const antwort = await cache.match("daten/rezepte.json");
      const { rezepte } = await antwort.json();
      const bilder = rezepte
        .filter((r) => r.bild)
        .flatMap((r) => [r.bild.replace("assets/bilder/", "assets/vorschau/"), r.bild]);
      await Promise.allSettled(bilder.map((b) => cache.add(b)));
    })()
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("rezepte-") && name !== CACHE) await caches.delete(name);
      }
      await self.clients.claim();
    })()
  );
});

// Zuerst aus dem Speicher (schnell, auch im Laden ohne Netz); Unbekanntes aus dem Netz holen und merken.
self.addEventListener("fetch", (event) => {
  const anfrage = event.request;
  if (anfrage.method !== "GET" || new URL(anfrage.url).origin !== location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const treffer = await cache.match(anfrage, { ignoreSearch: true });
      if (treffer) return treffer;
      try {
        const antwort = await fetch(anfrage);
        if (antwort.ok) cache.put(anfrage, antwort.clone());
        return antwort;
      } catch (fehler) {
        if (anfrage.mode === "navigate") return cache.match("index.html");
        throw fehler;
      }
    })()
  );
});
