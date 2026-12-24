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

var VERSION = 'c340';
var CORE_CACHE = 'kotoba-core-' + VERSION;
// Cycle 94: runtime cache name is stable across deploys. It holds only
// unversioned, self-refreshing entries (data JSON via SWR, models, images),
// so a version bump must not throw away up to 220 entries and force a full
// re-download after every deploy. Old versioned runtime caches are migrated
// into it on activate.
var RUNTIME_CACHE = 'kotoba-runtime';
var RUNTIME_MAX_ENTRIES = 220;
// Cycle 231: navigation deadline before the cached page wins.
var NAV_TIMEOUT_MS = 3500;

var CORE_ASSETS = [
  'index.html',
  'css/style.css?v=' + VERSION,
  'js/lib/three.min.js?v=' + VERSION,
  'js/locales/en.js?v=' + VERSION,
  'js/i18n.js?v=' + VERSION,
  'js/data.js?v=' + VERSION,
  'js/zone-registry.js?v=' + VERSION,
  'js/voice-manifest.js?v=' + VERSION,
  'js/audio.js?v=' + VERSION,
  'js/save-sync.js?v=' + VERSION,
  'js/avatar-gear.js?v=' + VERSION,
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
  'js/multiplayer-config.js?v=' + VERSION,
  'js/multiplayer.js?v=' + VERSION,
  'js/diary-feed.js?v=' + VERSION,
  'js/board.js?v=' + VERSION,
  'js/boot-loader.js?v=' + VERSION,
  'js/pwa-install.js?v=' + VERSION,
  'js/daily-share.js?v=' + VERSION,
  // Lazy modules: precached so first entry is instant even offline,
  // but not parsed until first intent (boot-loader).
  'js/study-ui.js?v=' + VERSION,
  'js/interior-system.js?v=' + VERSION,
  'js/outskirts-system.js?v=' + VERSION,
  'js/dungeon-system.js?v=' + VERSION
];

// Unversioned assets are served by the runtime branches of the fetch
// handler (data JSON: SWR, everything else: runtime cache-first), so they
// must be precached into RUNTIME_CACHE. They used to sit in CORE_CACHE,
// where those branches never look: the precache was dead weight that was
// re-downloaded on every deploy and never served (cycle 94).
var RUNTIME_PRECACHE = [
  'manifest.json',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  // Core study data (title world + daily words depend on these).
  'data/vocab.json',
  'data/shibuya_osm.json',
  'data/shibuya_npcs.json',
  'data/shibuya_shops.json',
  'data/wardrobe.json'
];

self.addEventListener('install', function (event) {
  // Cycle 94: no cache:'reload' except for index.html. Versioned asset URLs
  // are immutable per deploy, and the page that triggered this install has
  // usually just downloaded them, so the HTTP cache already holds fresh
  // copies; 'reload' bypassed it and downloaded the whole precache
  // (~3.2MB raw, 22 duplicate paths measured) a second time on every
  // deploy. index.html stays 'reload' so the offline fallback never points
  // at a previous deploy's ?v= URLs. Unversioned runtime precache entries
  // may be up to the HTTP max-age old; data JSON self-refreshes via SWR.
  function addAll(cacheName, urls) {
    return caches.open(cacheName).then(function (cache) {
      // Individual adds: one missing file must not fail the whole install.
      return Promise.all(urls.map(function (url) {
        var req = url === 'index.html'
          ? new Request(url, { cache: 'reload' })
          : new Request(url);
        return cache.add(req).catch(function () { /* filled at runtime */ });
      }));
    });
  }
  event.waitUntil(
    Promise.all([addAll(CORE_CACHE, CORE_ASSETS), addAll(RUNTIME_CACHE, RUNTIME_PRECACHE)])
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      var stale = keys.filter(function (key) {
        return key !== CORE_CACHE && key !== RUNTIME_CACHE;
      });
      // Migrate pre-cycle-94 versioned runtime caches into the stable one
      // (existing entries win), then delete every stale cache. Old core
      // caches hold previous-deploy ?v= assets and are dropped outright.
      return caches.open(RUNTIME_CACHE).then(function (runtime) {
        return Promise.all(stale.map(function (key) {
          if (key.indexOf('kotoba-runtime-') !== 0) return caches.delete(key);
          return caches.open(key).then(function (old) {
            return old.keys().then(function (reqs) {
              return Promise.all(reqs.map(function (req) {
                return runtime.match(req).then(function (hit) {
                  if (hit) return null;
                  return old.match(req).then(function (res) {
                    return res ? runtime.put(req, res) : null;
                  });
                });
              }));
            });
          }).then(function () { return caches.delete(key); });
        })).then(function () { return trimRuntime(runtime); });
      });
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
  // Cycle 231: network-first had no deadline, so a stalled connection
  // (captive portal, dead tunnel) hung the launch on a blank page even
  // though a cached index.html existed; and a non-ok response (404/500)
  // was cached as index.html, poisoning the offline fallback. Now the
  // cached page wins after NAV_TIMEOUT_MS, non-ok responses fall back
  // to cache and are never stored, and the network fetch keeps running
  // in the background (waitUntil) so a late fresh page still updates
  // the cache for the next launch.
  if (req.mode === 'navigate') {
    var cachedPage = caches.match('index.html');
    var networkPage = fetch(req).then(function (res) {
      if (!res.ok) return cachedPage.then(function (hit) { return hit || res; });
      var copy = res.clone();
      caches.open(CORE_CACHE).then(function (cache) { cache.put('index.html', copy); });
      return res;
    });
    event.waitUntil(networkPage.catch(function () { /* cache already served */ }));
    event.respondWith(cachedPage.then(function (hit) {
      if (!hit) return networkPage;
      var deadline = new Promise(function (resolve) {
        setTimeout(function () { resolve(hit); }, NAV_TIMEOUT_MS);
      });
      return Promise.race([networkPage, deadline]).catch(function () { return hit; });
    }));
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
