// sw.js - service worker di Meteo Falesie

// Nome della "scatola" dove il browser tiene le copie dei file.
var CACHE = "meteo-falesie-v1";

// File da salvare subito, alla prima apertura.
var FILE = [
  "./",
  "index.html",
  "modello.js",
  "meteo.js",
  "manifest.json",
  "falesie.json",
  "icon-192.png",
  "icon-512.png"
];

// Installazione: salva i file elencati sopra.
self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(FILE); })
  );
  self.skipWaiting();
});

// Attivazione: cancella le vecchie scatole, se ne esistono.
self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (nomi) {
      return Promise.all(
        nomi.filter(function (n) { return n !== CACHE; })
            .map(function (n) { return caches.delete(n); })
      );
    })
  );
  self.clients.claim();
});

// Ogni richiesta: prima provo la rete (così vedi sempre l'ultima versione
// dei file), e se non c'è connessione uso la copia salvata.
self.addEventListener("fetch", function (e) {
  var richiesta = e.request;
  if (richiesta.method !== "GET") return;

  var host = new URL(richiesta.url).hostname;
  // Meteo e tessere della mappa: non le tocco, devono essere sempre aggiornate.
  if (host.indexOf("open-meteo.com") !== -1 ||
      host.indexOf("tile.openstreetmap.org") !== -1) return;

  e.respondWith(
    fetch(richiesta).then(function (risposta) {
      if (risposta.ok || risposta.type === "opaque") {
        var copia = risposta.clone();
        caches.open(CACHE).then(function (c) { c.put(richiesta, copia); });
      }
      return risposta;
    }).catch(function () {
      return caches.match(richiesta);
    })
  );
});
