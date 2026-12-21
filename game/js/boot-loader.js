// Cycle 10: lazy module loader + study boot + SW registration + debug overlay.
// Heavy mode systems (interior/outskirts/dungeon/study-ui, ~88KB gzip) are
// no longer parsed at boot; they load on first intent and are prefetched
// during idle time after the title is up.
// Cycle 15: rpg (rpg-data -> quest-system chain) + pet-system join the
// lazy set (~27.5KB gzip off boot). They real-load on idle right after
// the title is up (before the old prefetch queue), and every entry point
// that needs them gates through KotobaLazy.load() first.
(function () {
  'use strict';
  var VERSION = 'c167';
  var MODULES = {
    'study-ui': { src: 'js/study-ui.js', global: 'KotobaUI' },
    interior: { src: 'js/interior-system.js', global: 'ShibuyaInteriors' },
    outskirts: { src: 'js/outskirts-system.js', global: 'ShibuyaOutskirts' },
    dungeon: { src: 'js/dungeon-system.js', global: 'ShibuyaDungeon' },
    // quest-system captures window.KotobaRpgData at top level, so the
    // chain must run rpg-data first, sequentially.
    rpg: { srcs: ['js/rpg-data.js', 'js/quest-system.js', 'js/achievements.js'], global: 'KotobaRpg' },
    pet: { src: 'js/pet-system.js', global: 'ShibuyaPet' }
  };
  var pending = {};
  var loaded = {};

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src + '?v=' + VERSION;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('failed to load ' + src)); };
      document.head.appendChild(s);
    });
  }

  function load(name) {
    var mod = MODULES[name];
    if (!mod) return Promise.reject(new Error('unknown module ' + name));
    if (window[mod.global]) { loaded[name] = true; return Promise.resolve(window[mod.global]); }
    if (pending[name]) return pending[name];
    var srcs = mod.srcs || [mod.src];
    pending[name] = srcs.reduce(function (chain, src) {
      return chain.then(function () { return loadScript(src); });
    }, Promise.resolve()).then(function () {
      if (!window[mod.global]) {
        delete pending[name];
        throw new Error(name + ' loaded but ' + mod.global + ' missing');
      }
      loaded[name] = true;
      // Load-completion hooks: game.js listens for stamp-marker rebuild
      // (rpg) and ShibuyaPet.init (pet). rpg also re-fires the existing
      // kotoba:rpg-updated contract so HUD/quest pill refresh at once.
      try {
        window.dispatchEvent(new CustomEvent('kotoba:lazy-loaded', { detail: { name: name } }));
        if (name === 'rpg') {
          window.dispatchEvent(new CustomEvent('kotoba:rpg-updated', {
            detail: window.KotobaRpg ? window.KotobaRpg.state : null
          }));
        }
      } catch (e) { /* hooks are cosmetic; load itself succeeded */ }
      return window[mod.global];
    }).catch(function (err) {
      delete pending[name];
      throw err;
    });
    return pending[name];
  }

  // --- Shared idle queue (cycle 95) ---
  // Two independent idle queues used to compete: this loader's module
  // prefetch and study-engine's deferred JSON (~2.2MB raw). Both used
  // requestIdleCallback with a 4s timeout, so on a busy title/gameplay
  // main thread the timeout forced them to run anyway, in parallel,
  // and the JSON queue ignored data-saver entirely (measured: 556KB
  // gzip of deferred JSON fetched under saveData). One priority-
  // ordered queue now owns all background warming starts: gameplay
  // modules first, mode-system cache warming next, deferred study
  // data last. Starts are idle-spaced but completions are not
  // awaited — waiting for rpg/pet script execution (delayed seconds
  // by world build on a throttled CPU) starved data warming past
  // 47s in measurement, while low-priority network fetch can safely
  // overlap module parsing. On-demand entry points bypass the
  // queue as before.
  function idleConnectionBlocked(conn) {
    return !!(conn && (conn.saveData || /2g/.test(conn.effectiveType || '')));
  }
  var idleQueue = [];
  var idleSeq = 0;
  var idleRunning = false;
  var idleScheduled = false;
  function pumpIdleQueue() {
    if (idleRunning || idleScheduled || !idleQueue.length) return;
    idleScheduled = true;
    var run = function () {
      idleScheduled = false;
      if (idleRunning || !idleQueue.length) return;
      idleQueue.sort(function (a, b) { return (a.priority - b.priority) || (a.seq - b.seq); });
      var item = idleQueue.shift();
      idleRunning = true;
      var result;
      try { result = item.task(); } catch (e) { result = null; }
      if (result && result.catch) result.catch(function () {});
      idleRunning = false;
      pumpIdleQueue();
    };
    // Generous timeout: background warming must not force itself into
    // a busy first minute just because 4s elapsed.
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 10000 });
    else setTimeout(run, 1500);
  }
  // Returns false when the connection policy drops the task
  // (data-saver / 2g); callers keep their on-demand path either way.
  function scheduleIdle(task, priority) {
    if (idleConnectionBlocked(navigator.connection)) return false;
    idleQueue.push({ task: task, priority: priority || 50, seq: idleSeq++ });
    pumpIdleQueue();
    return true;
  }

  // Idle work after the title is up: real-load rpg -> pet first (they
  // back the quest pill, stamp markers and pet commands, so parsing them
  // beats merely warming cache), then prefetch the mode systems.
  function prefetchIdle() {
    // One module-warming task: on a busy main thread every extra
    // idle wait costs the full timeout (measured cycle 95: separate
    // rpg/pet/link/data tasks pushed data warming to 47s), so insert
    // the low-priority prefetch links and kick the rpg -> pet chain
    // in a single start. Deferred study data is the next task.
    scheduleIdle(function () {
      ['interior', 'study-ui', 'outskirts', 'dungeon'].forEach(function (name) {
        if (window[MODULES[name].global]) return;
        var link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'script';
        link.href = MODULES[name].src + '?v=' + VERSION;
        document.head.appendChild(link);
      });
      load('rpg').catch(function () {}).then(function () {
        return load('pet').catch(function () {});
      });
    }, 10);
  }

  window.KotobaLazy = {
    version: VERSION,
    load: load,
    scheduleIdle: scheduleIdle,
    _idleConnectionBlocked: idleConnectionBlocked,
    isLoaded: function (name) { return !!loaded[name] || !!(MODULES[name] && window[MODULES[name].global]); },
    loadedNames: function () { return Object.keys(MODULES).filter(function (n) { return window.KotobaLazy.isLoaded(n); }); }
  };

  // --- Light dismiss must not eat the opening gesture (user feedback) ---
  // Every interact entry point (talk button, NPC/shop labels, RPG hub)
  // opens its popup on pointerdown for a snappy feel. The dialogs use
  // closedby="any", so the SAME tap's pointerup lands outside the dialog
  // rect and the browser treats it as a backdrop light-dismiss: the
  // conversation window opened and closed in one short tap, and only a
  // long hold (which suppresses the dismiss on some devices) kept it up.
  // Guard: a cancel request is only honoured once a NEW pointerdown (a
  // deliberate backdrop tap) or an Escape keydown has happened since the
  // dialog opened. The opening gesture's release has neither, so its
  // cancel is prevented; backdrop taps and Esc afterwards work as before.
  function dialogCancelShouldBlock(sawPointerDownAfterOpen, sawEscape) {
    return !sawPointerDownAfterOpen && !sawEscape;
  }
  window.KotobaLazy._dialogCancelShouldBlock = dialogCancelShouldBlock;
  document.querySelectorAll('dialog[closedby="any"]').forEach(function (dialog) {
    var sawPointerDownAfterOpen = false;
    var sawEscape = false;
    // Reset per open. Observer callbacks are microtasks, so the flags
    // are cleared before the opening gesture's pointerup task runs.
    new MutationObserver(function () {
      if (dialog.open) { sawPointerDownAfterOpen = false; sawEscape = false; }
    }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
    // Capture on document: the opening pointerdown runs before the
    // button/label handler opens the dialog, so it is never counted.
    document.addEventListener('pointerdown', function () {
      if (dialog.open) sawPointerDownAfterOpen = true;
    }, true);
    document.addEventListener('keydown', function (e) {
      if (dialog.open && e.key === 'Escape') sawEscape = true;
    }, true);
    dialog.addEventListener('cancel', function (e) {
      if (dialogCancelShouldBlock(sawPointerDownAfterOpen, sawEscape)) e.preventDefault();
    });
  });

  // --- Study boot (moved from study-ui.js tail, cycle 10) ---
  // study-ui used to be the only Study.init() caller; without this the
  // title world, daily panel and profile card would never come up.
  var Study = window.KotobaStudy;
  function ico(name, cls) { return window.KotobaIcon ? window.KotobaIcon(name, cls) : ''; }
  // Cycle 43: single owner of the title card (study-ui's duplicate
  // handler removed). Cache the rendered strings so a profile
  // update that changes nothing visible (most saves) does not
  // rewrite innerHTML and reload the avatar <img>.
  var titleCardCache = { avatar: null, summary: null };
  function updateTitleProfileCard() {
    if (!Study) return;
    var p = Study.profile;
    var slot = document.getElementById('title-shiba-slot');
    var summary = document.getElementById('title-profile-summary');
    if (slot) {
      var avatarHtml = Study.renderShibaAvatarHtml(68, 'title-shiba');
      if (avatarHtml !== titleCardCache.avatar) { titleCardCache.avatar = avatarHtml; slot.innerHTML = avatarHtml; }
    }
    if (summary) {
      var due = Study.getDueReviewCount ? Study.getDueReviewCount() : Study.getDueReviews().length;
      var summaryHtml = '<span>LV.' + p.level + ' ' + Study.escapeHtml(Study.getLevelTitle(p.level)) + '</span>' +
        '<span class="meta-sep"></span><span class="meta-chip">' + ico('flame') + ' ' + p.streakDays + '일</span>' +
        '<span class="meta-chip">' + ico('paw') + ' ' + p.stamps + '</span>' +
        '<span class="meta-chip">' + (due > 0 ? '오늘 복습 ' + Math.min(10, due) : '복습 완료') + '</span>';
      if (summaryHtml !== titleCardCache.summary) { titleCardCache.summary = summaryHtml; summary.innerHTML = summaryHtml; }
    }
    document.body.classList.toggle('furigana-on', p.furiganaOn !== false);
    document.body.classList.toggle('pitch-on', p.pitchAccentOn !== false);
    var btnF = document.getElementById('btn-furigana');
    var btnP = document.getElementById('btn-pitch');
    if (btnF) btnF.classList.toggle('active', p.furiganaOn !== false);
    if (btnP) btnP.classList.toggle('active', p.pitchAccentOn !== false);
  }
  // Cycle 34: title-card boot status. Core data failure used to be
  // console-only; now the title explains it and offers a retry that
  // refetches only the failed datasets (study-engine keeps them
  // unloaded until they actually arrive).
  var bootStatusEl = document.getElementById('title-boot-status');
  var bootStatusText = document.getElementById('title-boot-status-text');
  var bootRetryBtn = document.getElementById('btn-boot-retry');
  var bootReloadBtn = document.getElementById('btn-boot-reload');
  function showBootStatus(text, opts) {
    var o = opts || {};
    if (!bootStatusEl) return;
    if (bootStatusEl.dataset.bootError && !o.error) return; // WebGL error wins
    if (bootStatusText) bootStatusText.textContent = text;
    bootStatusEl.classList.remove('hidden');
    bootStatusEl.classList.toggle('is-error', !!o.error);
    if (bootRetryBtn) bootRetryBtn.classList.toggle('hidden', !o.retry);
    if (bootReloadBtn) bootReloadBtn.classList.toggle('hidden', !o.reload);
  }
  function hideBootStatus() {
    if (bootStatusEl && !bootStatusEl.dataset.bootError) bootStatusEl.classList.add('hidden');
  }
  if (bootRetryBtn && Study && Study.retryFailedData) {
    bootRetryBtn.addEventListener('click', function () {
      bootRetryBtn.disabled = true;
      showBootStatus('자료를 다시 불러오는 중이에요…', { retry: true });
      Study.retryFailedData().then(function () {
        bootRetryBtn.disabled = false;
        var failed = Study.getFailedData ? Study.getFailedData() : [];
        if (!failed.length) hideBootStatus();
      }).catch(function () { bootRetryBtn.disabled = false; });
    });
  }
  window.addEventListener('kotoba:study-load-failed', function (e) {
    var d = (e && e.detail) || {};
    if (d.critical && d.critical.length) {
      showBootStatus('학습 자료를 불러오지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요. 그래도 시부야 탐험은 시작할 수 있어요.',
        { error: true, retry: true });
    } else {
      showBootStatus('일부 자료를 불러오지 못해 간략한 시부야로 시작해요. 다시 시도하면 원래 모습으로 돌아와요.',
        { retry: true });
    }
  });
  window.addEventListener('kotoba:study-data-failed', function () {
    // Deferred dataset failed after boot: surface it only while the
    // title is up; in-game entry points retry on demand and toast.
    var title = document.getElementById('title-screen');
    if (title && !title.classList.contains('hidden')) {
      showBootStatus('일부 학습 자료를 불러오지 못했어요. 해당 메뉴를 열면 다시 시도해요.',
        { retry: true });
    }
  });
  window.addEventListener('kotoba:study-ready', function () {
    if (!(Study && Study.getFailedData && Study.getFailedData().length)) hideBootStatus();
  });
  if (Study) {
    updateTitleProfileCard();
    window.addEventListener('kotoba:profile-updated', updateTitleProfileCard);
    window.addEventListener('kotoba:study-ready', updateTitleProfileCard);
    Study.init();
    var notice = Study.consumeStorageNotice ? Study.consumeStorageNotice() : null;
    if (notice) {
      setTimeout(function () {
        if (window.KotobaGame && window.KotobaGame.showToast) window.KotobaGame.showToast(notice, 5200);
      }, 900);
    }
  }
  window.addEventListener('kotoba:storage-recovered', function (e) {
    var msg = e && e.detail && e.detail.message;
    if (msg && window.KotobaGame && window.KotobaGame.showToast) {
      window.KotobaGame.showToast(msg, 5200);
    }
  });

  // --- Title/HUD bindings that used to live in study-ui ---
  // Each stub no-ops once study-ui is loaded, because study-ui registers
  // its own handler for the same button (avoids double-fire).
  function bindLazy(id, event, fn, extraModules) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener(event, function (e) {
      if (window.KotobaUI) return; // study-ui's own handler will run
      e.stopPropagation();
      var jobs = [load('study-ui')].concat((extraModules || []).map(function (n) {
        return load(n).catch(function () { return null; });
      }));
      Promise.all(jobs).then(function (res) { fn(res[0]); }).catch(function () {});
    });
  }
  bindLazy('btn-title-leveltest', 'click', function (ui) { ui.openLevelTest(); });
  // RPG hub needs study-ui AND rpg (cycle 15); load both in parallel.
  // If study-ui is already up, its own handler runs and openRpgHubModal
  // gates on rpg itself.
  bindLazy('hud-quest', 'click', function (ui) { ui.openRpgHubModal('quests'); }, ['rpg']);
  bindLazy('btn-item-rpg', 'pointerdown', function (ui) { ui.openRpgHubModal('quests'); }, ['rpg']);
  var shibaBtn = document.getElementById('hud-shiba-btn');
  if (shibaBtn) shibaBtn.addEventListener('click', function () {
    if (window.KotobaUI) return;
    if (window.KotobaGame) window.KotobaGame.openPhone('shiba');
  });

  // --- Service Worker ---
  // HTML is network-first and every asset URL carries ?v=VERSION, so a new
  // deploy can never strand players on a stale mix. Update is announced,
  // never forced mid-play.
  if (/[?&]nosw=1/.test(location.search) && 'serviceWorker' in navigator) {
    // Kill switch: ?nosw=1 unregisters SW and clears caches (escape hatch).
    navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); });
    if (window.caches) caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); });
  } else if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        reg.addEventListener('updatefound', function () {
          var worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', function () {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              if (window.KotobaGame && window.KotobaGame.showToast) {
                window.KotobaGame.showToast('새 버전이 준비됐어요. 다음에 새로고침하면 적용됩니다.', 4200);
              }
            }
          });
        });
      }).catch(function () { /* SW is an enhancement; game runs without it */ });
    });
  }

  // --- Debug overlay (?debug=1 only; invisible to normal players) ---
  if (/[?&]debug=1/.test(location.search)) {
    var errors = 0;
    window.addEventListener('error', function () { errors++; });
    window.addEventListener('unhandledrejection', function () { errors++; });
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;background:rgba(0,0,0,.72);color:#7CFC98;font:12px/1.5 monospace;padding:6px 9px;border-radius:8px;pointer-events:none;white-space:pre';
    document.body.appendChild(box);
    var frames = 0, last = performance.now(), fps = 0;
    (function tick(now) {
      frames++;
      if (now - last >= 1000) { fps = frames; frames = 0; last = now; }
      requestAnimationFrame(tick);
    })(performance.now());
    setInterval(function () {
      var quality = window.KotobaGame && window.KotobaGame.getQuality ? window.KotobaGame.getQuality() : null;
      box.textContent = 'fps ' + fps + '  errors ' + errors +
        (quality ? '  quality ' + quality.step + ' (pixelRatio ' + quality.pixelRatio + ')' : '') + '\n' +
        'lazy: ' + (window.KotobaLazy.loadedNames().join(',') || '-') + '\n' +
        'sw: ' + (navigator.serviceWorker && navigator.serviceWorker.controller ? 'active' : 'none') +
        '  v=' + VERSION;
    }, 500);
  }

  if (document.readyState === 'complete') prefetchIdle();
  else window.addEventListener('load', prefetchIdle);
})();
