/* Service worker: guarda la app para usarla sin internet cuando se sirve desde una dirección web (http/https)
   e instalarla como app. Abriendo index.html con doble clic no se usa (los navegadores no lo permiten en file://).
   Estrategia: la app básica se guarda al instalar; el modelo 3D detallado y los videos se guardan la primera vez que se piden. */
'use strict';
var VERSION = 'r1-v34';
var CORE = [
  './', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'css/app.css', 'css/ui2.css', 'css/shell.css', 'css/nx.css',
  'vendor/three.min.js', 'vendor/OrbitControls.js', 'vendor/RoomEnvironment.js', 'vendor/RoundedBoxGeometry.js', 'vendor/GLTFLoader.js', 'vendor/meshopt_decoder.js', 'vendor/post.js',
  'data/sources.js', 'data/parts.js', 'data/maintenance.js', 'data/engine_data.js', 'data/quiz.js', 'data/tour.js', 'data/glossary.js', 'data/videos.js', 'data/guides.js', 'data/averias.js', 'data/diagnostico.js', 'data/desgaste.js',
  'js/core/core.js', 'js/core/ficha.js', 'js/core/viewkit.js', 'js/core/despiecekit.js', 'js/core/flowkit.js',
  'js/views/ciclo.js', 'js/views/crossplane.js', 'js/views/distribucion.js', 'js/views/valvulas.js', 'js/views/bloque.js', 'js/views/aceite.js',
  'js/views/refrigeracion.js', 'js/views/embrague.js', 'js/views/caja.js', 'js/views/aire.js', 'js/views/arranque.js', 'js/views/despiece.js', 'js/views/despiece_valvula.js', 'js/views/despiece_embrague.js', 'js/views/despiece_bomba.js', 'js/views/caja3d.js', 'js/views/aceite3d.js', 'js/views/refrig3d.js', 'js/views/admision3d.js', 'js/views/escape3d.js',
  'js/map3d.js', 'js/throttle.js', 'js/extras.js', 'js/search.js', 'js/planner.js', 'js/tools_mant.js', 'js/averias.js', 'js/glossary.js', 'js/app.js', 'js/cine.js', 'js/fullview.js', 'js/videos.js', 'js/ui.js', 'js/shell.js', 'js/nx.js',
  'videos/posters/ciclo.jpg', 'videos/posters/crossplane.jpg', 'videos/posters/fluidos.jpg', 'videos/posters/puno.jpg'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.headers.get('range')) return;   // los videos piden trozos: los sirve la red (o la caché del navegador)
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(req, { cache: 'no-cache' }).then(function (res) {
      if (res && res.ok && res.type === 'basic') { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return hit || new Response('Sin conexión', { status: 503, statusText: 'Sin conexión' }); });
    return hit || net;
  }));
});
