/* Deixa o jogo funcionar sem internet: tenta a rede primeiro e, se falhar, usa a cópia guardada.
   A busca na rede ignora a cópia que o navegador guarda por alguns minutos (cache: 'no-cache'),
   para o celular pegar a versão nova assim que ela é publicada. */
var CACHE = 'jogos-do-arthur-v10';
var FILES = [
  './', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'planetas/', 'planetas/index.html', 'planetas/css/style.css',
  'planetas/js/engine.js', 'planetas/js/tuning.js', 'planetas/js/levels.js', 'planetas/js/game.js',
  'dino/', 'dino/index.html', 'dino/js/art.js', 'dino/js/levels.js', 'dino/js/cards.js', 'dino/js/game.js',
  'penalti/', 'penalti/index.html', 'penalti/js/art.js', 'penalti/js/quiz.js', 'penalti/js/game.js',
  'blocos/', 'blocos/index.html',
  'frutas/', 'frutas/index.html'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var sameOrigin = e.request.url.indexOf(self.location.origin + '/') === 0;
  e.respondWith(
    (sameOrigin ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request)).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('index.html'); });
    })
  );
});
