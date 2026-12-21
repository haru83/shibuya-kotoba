// KOTOBA:SHIBUYA Service Worker (cycle 10).
// Anti-stale design:
//  - VERSION must match js/boot-loader.js and the ?v= in index.html.
//    Bump all three together every deploy that changes JS/CSS.
//  - Navigations (HTML) are network-first, so a new deploy's HTML (with new
//    ?v= asset URLs) is picked up on the next visit; cache is offline fallback.
//  - Versioned assets (?v=) are cache-first: their URL changes per deploy,
//    so a cached copy can never be a stale mix.
//  - Unversioned data JSON is stale-while-revalidate.
//  - Audio/models are runtime cache-first with a size cap; range requests
//    (audio seeking) bypass the SW entirely.
//  - skipWaiting + clients.claim: the new SW takes over immediately, but the
//    running page keeps its already-loaded scripts; lazy modules it fetches
//    later come from network or the new cache, both current. No forced reload.
'use strict';

var VERSION = 'c57';
var CORE_CACHE = 'kotoba-core-' + VERSION;
var RUNTIME_CACHE = 'kotoba-runtime-' + VERSION;
var RUNTIME_MAX_ENTRIES = 220;

var CORE_ASSETS = [
  './',
  'index.html',
  'manifest.json',
  'css/style.css?v=' + VERSION,
  'js/lib/three.min.js?v=' + VERSION,
  'js/lib/GLTFLoader.js?v=' + VERSION,
  'js/data.js?v=' + VERSION,
  'js/voice-manifest.js?v=' + VERSION,
  'js/audio.js?v=' + VERSION,
  'js/study-engine.js?v=' + VERSION,
  // Lazy since cycle 15 but still precached for offline first entry.
  'js/rpg-data.js?v=' + VERSION,
  'js/quest-system.js?v=' + VERSION,
  'js/achievements.js?v=' + VERSION,
  'js/toon.js?v=' + VERSION,
  'js/asset-loader.js?v=' + VERSION,
  'js/shibuya-map.js?v=' + VERSION,
  'js/shibuya-props.js?v=' + VERSION,
  'js/npc-system.js?v=' + VERSION,
  'js/pet-system.js?v=' + VERSION,
  'js/game.js?v=' + VERSION,
  'js/boot-loader.js?v=' + VERSION,
  'js/pwa-install.js?v=' + VERSION,
  'js/daily-share.js?v=' + VERSION,
  'icon-192.png',
  'icon-512.png',
  // Lazy modules: precached so first entry is instant even offline,
  // but not parsed until first intent (boot-loader).
  'js/study-ui.js?v=' + VERSION,
  'js/interior-system.js?v=' + VERSION,
  'js/outskirts-system.js?v=' + VERSION,
  'js/dungeon-system.js?v=' + VERSION,
  // Core study data (title world + daily words depend on these).
  'data/vocab.json',
  'data/shibuya_osm.json',
  'data/shibuya_npcs.json',
  'data/shibuya_shops.json',
  'data/wardrobe.json'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CORE_CACHE).then(function (cache) {
      // Individual adds: one missing file must not fail the whole install.
      return Promise.all(CORE_ASSETS.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () { /* filled at runtime */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CORE_CACHE && key !== RUNTIME_CACHE) return caches.delete(key);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function trimRuntime(cache) {
  return cache.keys().then(function (keys) {
    if (keys.length <= RUNTIME_MAX_ENTRIES) return null;
    return Promise.all(keys.slice(0, keys.length - RUNTIME_MAX_ENTRIES).map(function (k) {
      return cache.delete(k);
    }));
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return; // audio/video seeking: straight to network
  if (url.pathname.indexOf('/assets/audio/') !== -1) return; // 115MiB audio: HTTP cache + TTS fallback, never SW cache

  // Navigations: network-first (fresh HTML wins), cache fallback offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CORE_CACHE).then(function (cache) { cache.put('index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('index.html').then(function (hit) {
          return hit || caches.match('./');
        });
      })
    );
    return;
  }

  var isVersioned = url.search.indexOf('v=') !== -1;
  var isData = url.pathname.indexOf('/data/') !== -1 && url.pathname.endsWith('.json');

  if (isVersioned) {
    // Immutable per deploy: cache-first.
    event.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res.ok) {
            var copy = res.clone();
            caches.open(CORE_CACHE).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        });
      })
    );
    return;
  }

  if (isData) {
    // Stale-while-revalidate: instant from cache, refreshed in background.
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(function (cache) {
        return cache.match(req).then(function (hit) {
          var network = fetch(req).then(function (res) {
            if (res.ok) cache.put(req, res.clone());
            return res;
          }).catch(function () { return hit; });
          return hit || network;
        });
      })
    );
    return;
  }

  // Everything else same-origin (audio, models, images): runtime cache-first.
  event.respondWith(
    caches.open(RUNTIME_CACHE).then(function (cache) {
      return cache.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res.ok) {
            cache.put(req, res.clone()).then(function () { trimRuntime(cache); });
          }
          return res;
        });
      });
    })
  );
});
