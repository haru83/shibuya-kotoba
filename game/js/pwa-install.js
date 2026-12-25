/* KOTOBA:SHIBUYA — PWA install guidance (cycle 40).
   The manifest, icons and service worker already made the game
   installable, but nothing captured Chromium's install signal and
   iOS had no instructions at all. This module adds one quiet title
   card, shown only after the player has real progress: a one-tap
   native prompt on Chromium, share-sheet instructions on iOS.
   Dismissal is snoozed, installed launches never see it, and no
   analytics leave the device (F1 stays deferred by user decision). */
(function () {
  'use strict';

  var STATE_KEY = 'kotoba_pwa_install_v1';
  var DAY_MS = 24 * 60 * 60 * 1000;
  var CARD_SNOOZE_MS = 14 * DAY_MS;
  var PROMPT_SNOOZE_MS = 30 * DAY_MS;

  /*PWA-INSTALL-CORE-START*/
  function sanitizeInstallState(raw) {
    var src = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
    function stamp(v) {
      var n = Number(v);
      return Number.isFinite(n) && n > 0 ? n : 0;
    }
    return {
      dismissedUntil: stamp(src.dismissedUntil),
      installedAt: stamp(src.installedAt),
      promptDismissedAt: stamp(src.promptDismissedAt)
    };
  }

  // Single decision point for the card. Order matters: an installed
  // launch wins over everything, then snooze, then the value gate
  // (no ask before the player has progress), then platform route.
  function decideInstallUi(input) {
    var o = input || {};
    var now = Number(o.now) || 0;
    if (o.standalone || o.installedAt) return 'installed';
    if (o.dismissedUntil && o.dismissedUntil > now) return 'snoozed';
    if (!o.engaged) return 'waiting';
    if (o.hasPrompt) return 'prompt';
    if (o.ios) return 'ios';
    return 'unavailable';
  }

  function isIosDevice(ua, platform, maxTouchPoints) {
    if (/iPad|iPhone|iPod/.test(String(ua || ''))) return true;
    // iPadOS Safari reports a desktop Mac platform; touch gives it away.
    return platform === 'MacIntel' && Number(maxTouchPoints) > 1;
  }

  // Progress that proves the player got value: XP, a grown deck,
  // review/daily answers, onboarding steps, or a multi-day streak.
  // A fresh profile (Lv.1, 8 seeded greetings, 6 stamps) is not engaged.
  function hasEngagement(profile, daily, onboarding) {
    var p = (profile && typeof profile === 'object') ? profile : {};
    if (Number(p.xp) > 0 || Number(p.level) > 1) return true;
    if (Number(p.streakDays) > 1) return true;
    if (p.fsrsDeck && typeof p.fsrsDeck === 'object'
      && Object.keys(p.fsrsDeck).length > 8) return true;
    if (Array.isArray(p.reviewLog) && p.reviewLog.length > 0) return true;
    var done = p.completed || {};
    if ((done.keigo && done.keigo.length) || (done.diaries && done.diaries.length)
      || (done.quotes && done.quotes.length)
      || Number(done.signs) > 0 || Number(done.parries) > 0
      || Number(done.writings) > 0) return true;
    if (p.levelTestResult) return true;
    if (daily && Array.isArray(daily.results) && daily.results.length > 0) return true;
    if (onboarding && (onboarding.done || Number(onboarding.step) > 0)) return true;
    return false;
  }

  // Cycle 270: due-review badge. The count was visible only inside
  // the game (title card / phone), so a background tab or the
  // installed app's icon gave no hint that reviews were waiting.
  // Normalize once: null/NaN means "unknown" (study data not ready)
  // and must never clear a badge set by an earlier sync.
  function normalizeDueBadge(due) {
    if (due === null || due === undefined) return null;
    var n = Number(due);
    if (!Number.isFinite(n)) return null;
    return Math.max(0, Math.floor(n));
  }

  // Tab title carries "(N) " while reviews wait; strip any prefix
  // a previous sync (or a locale title swap) left behind first.
  function dueBadgeTitle(baseTitle, due) {
    var n = normalizeDueBadge(due);
    if (n === null) return String(baseTitle || ''); // unknown: leave as-is
    var base = String(baseTitle || '').replace(/^\(\d+\+?\)\s+/, '');
    if (n === 0) return base;
    return '(' + (n > 99 ? '99+' : n) + ') ' + base;
  }

  // Installed-app icon badge (Badging API): set the waiting count
  // (capped at 99, most launchers show two digits), clear at zero,
  // and skip repeat calls with the same value.
  function appBadgeDecision(due, lastApplied) {
    var n = normalizeDueBadge(due);
    if (n === null) return { action: 'none', count: null };
    var capped = Math.min(99, n);
    if (capped === lastApplied) return { action: 'none', count: capped };
    if (capped === 0) return { action: 'clear', count: 0 };
    return { action: 'set', count: capped };
  }
  // Cycle 271: installed-app shortcuts (manifest "shortcuts") land
  // on ./?go=daily or ./?go=review. Only the allowlisted targets
  // route anywhere; anything else is a plain launch. The first go
  // parameter wins, matching URLSearchParams.get.
  function shortcutTargetDecision(search) {
    var pairs = String(search || '').replace(/^\?/, '').split('&');
    for (var i = 0; i < pairs.length; i++) {
      var eq = pairs[i].indexOf('=');
      var key = eq < 0 ? pairs[i] : pairs[i].slice(0, eq);
      if (key !== 'go') continue;
      var value = eq < 0 ? '' : pairs[i].slice(eq + 1);
      try { value = decodeURIComponent(value.replace(/\+/g, ' ')); } catch (e) { /* keep raw */ }
      value = value.trim().toLowerCase();
      return (value === 'daily' || value === 'review') ? value : null;
    }
    return null;
  }

  // Drop every go pair after routing so a refresh or a copied URL
  // does not re-trigger the shortcut; other params (debug, nosw)
  // survive verbatim.
  function stripShortcutParam(search) {
    var raw = String(search || '').replace(/^\?/, '');
    if (!raw) return '';
    var kept = raw.split('&').filter(function (pair) {
      var eq = pair.indexOf('=');
      return (eq < 0 ? pair : pair.slice(0, eq)) !== 'go';
    });
    return kept.length ? '?' + kept.join('&') : '';
  }

  // Cycle 272: fullscreen toggle. Browser chrome eats a strip of
  // the play field on phones and desktop windows alike, and there
  // was no way in. An installed app is already chromeless, and
  // iPhone Safari has no element fullscreen at all, so both hide
  // the button instead of offering a dead control.
  function fullscreenDecision(input) {
    var o = input || {};
    if (o.standalone) return 'standalone';
    if (!o.supported) return 'unsupported';
    return o.active ? 'exit' : 'enter';
  }
  // Cycle 288: Web Share Target. Custom words (cycles 280-282)
  // could only start inside the game, so a word met in a browser,
  // dictionary or chat app had to be retyped. An installed app now
  // appears in the OS share sheet; the shared text lands here as
  // share_title/share_text/share_url. A short Japanese token
  // prefills the word field, a sentence prefills the example field
  // (never guess which word inside it the player meant), and
  // nothing is added until the player writes the meaning and taps
  // add -- a share must not silently grow the deck.
  function launchParam(search, key) {
    var pairs = String(search || '').replace(/^\?/, '').split('&');
    for (var i = 0; i < pairs.length; i++) {
      var eq = pairs[i].indexOf('=');
      if ((eq < 0 ? pairs[i] : pairs[i].slice(0, eq)) !== key) continue;
      var value = eq < 0 ? '' : pairs[i].slice(eq + 1);
      try { value = decodeURIComponent(value.replace(/\+/g, ' ')); } catch (e) { /* keep raw */ }
      return value;
    }
    return '';
  }
  function cleanSharedText(value) {
    return String(value || '')
      .replace(/https?:\/\/\S+/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^[\s「『“”"'()\[\]]+|[\s」』“”"'()\[\]]+$/g, '');
  }
  function sharedWordDecision(search) {
    var text = cleanSharedText(launchParam(search, 'share_text'));
    if (!/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/.test(text)) {
      text = cleanSharedText(launchParam(search, 'share_title'));
    }
    if (!/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/.test(text)) return null;
    var chars = Array.from(text);
    var sentence = /\s/.test(text) || /[。！？!?、]/.test(text) || chars.length > 30;
    if (!sentence) return { kind: 'word', word: text, exampleJa: '' };
    return { kind: 'sentence', word: '', exampleJa: chars.slice(0, 300).join('') };
  }
  // Drop the share params (and any go) after routing so a refresh
  // or copied URL does not re-prefill the form; other params
  // (debug, nosw) survive verbatim.
  function stripShareParams(search) {
    var raw = String(search || '').replace(/^\?/, '');
    if (!raw) return '';
    var drop = { share_title: 1, share_text: 1, share_url: 1, go: 1 };
    var kept = raw.split('&').filter(function (pair) {
      var eq = pair.indexOf('=');
      return !drop[eq < 0 ? pair : pair.slice(0, eq)];
    });
    return kept.length ? '?' + kept.join('&') : '';
  }
  /*PWA-INSTALL-CORE-END*/

  function loadState() {
    try { return sanitizeInstallState(JSON.parse(localStorage.getItem(STATE_KEY) || 'null')); }
    catch (e) { return sanitizeInstallState(null); }
  }
  function saveState(state) {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) { /* card is cosmetic */ }
  }
  function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function isStandalone() {
    try {
      if (window.navigator && window.navigator.standalone === true) return true;
      if (!window.matchMedia) return false;
      return ['fullscreen', 'standalone', 'minimal-ui', 'window-controls-overlay']
        .some(function (mode) {
          return window.matchMedia('(display-mode: ' + mode + ')').matches;
        });
    } catch (e) { return false; }
  }
  function engagedNow() {
    var profile = null;
    try {
      profile = (window.KotobaStudy && window.KotobaStudy.profile)
        || readJson('kotoba_shibuya_profile_v1');
    } catch (e) { profile = readJson('kotoba_shibuya_profile_v1'); }
    return hasEngagement(
      profile,
      readJson('kotoba_daily_words_v1'),
      readJson('kotoba_onboarding_v1')
    );
  }

  var state = loadState();
  var deferredPrompt = null;
  var card = null;
  var actionBtn = null;
  var dismissBtn = null;
  var textEl = null;

  function emit(kind) {
    // Local hook only; analytics (F1) remain deferred, nothing is sent.
    try {
      window.dispatchEvent(new CustomEvent('kotoba:pwa-install', { detail: { kind: kind } }));
    } catch (e) { /* cosmetic */ }
  }

  function render() {
    if (!card) return;
    var mode = decideInstallUi({
      standalone: isStandalone(),
      installedAt: state.installedAt,
      dismissedUntil: state.dismissedUntil,
      engaged: engagedNow(),
      hasPrompt: !!deferredPrompt,
      ios: isIosDevice(
        window.navigator && window.navigator.userAgent,
        window.navigator && window.navigator.platform,
        window.navigator && window.navigator.maxTouchPoints
      ),
      now: Date.now()
    });
    card.dataset.mode = mode;
    if (mode !== 'prompt' && mode !== 'ios') {
      card.classList.add('hidden');
      return;
    }
    if (mode === 'prompt') {
      textEl.textContent = '홈 화면에 추가하면 한 번에 들어와 오늘의 단어와 복습을 이어갈 수 있어요.';
      actionBtn.textContent = '홈 화면에 추가';
      actionBtn.classList.remove('hidden');
    } else {
      textEl.textContent = 'Safari 공유 버튼을 누른 뒤 「홈 화면에 추가」를 선택하면 한 번에 들어올 수 있어요.';
      actionBtn.classList.add('hidden');
    }
    card.classList.remove('hidden');
  }

  function snooze(ms, kind) {
    state.dismissedUntil = Date.now() + ms;
    if (kind === 'prompt-dismissed') state.promptDismissedAt = Date.now();
    saveState(state);
    emit(kind);
    render();
  }

  function onAction() {
    if (!deferredPrompt) return;
    var promptEvent = deferredPrompt;
    deferredPrompt = null; // single-use: never prompt twice from one event
    actionBtn.disabled = true;
    var choice = null;
    try {
      promptEvent.prompt();
      choice = promptEvent.userChoice;
    } catch (e) {
      actionBtn.disabled = false;
      render();
      return;
    }
    Promise.resolve(choice).then(function (result) {
      actionBtn.disabled = false;
      if (result && result.outcome === 'accepted') {
        emit('prompt-accepted');
        render(); // appinstalled (or standalone next launch) hides it for good
      } else {
        snooze(PROMPT_SNOOZE_MS, 'prompt-dismissed');
      }
    }).catch(function () {
      actionBtn.disabled = false;
      render();
    });
  }

  // Cycle 272 wiring: one button in the controls panel. Standard
  // API plus the webkit prefix iPad Safari still needs; the label
  // follows fullscreenchange so Esc / swipe exits stay in sync.
  function initFullscreen() {
    var btn = document.getElementById('btn-fullscreen');
    if (!btn) return;
    var label = btn.querySelector('span') || btn;
    function activeElement() {
      return document.fullscreenElement || document.webkitFullscreenElement || null;
    }
    function supported() {
      var el = document.documentElement;
      return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen)
        && (document.fullscreenEnabled || document.webkitFullscreenEnabled));
    }
    function renderFullscreen() {
      var decision = fullscreenDecision({
        standalone: isStandalone(),
        supported: supported(),
        active: !!activeElement()
      });
      if (decision === 'standalone' || decision === 'unsupported') {
        btn.classList.add('hidden');
        return decision;
      }
      btn.classList.remove('hidden');
      label.textContent = decision === 'exit' ? '전체화면 끄기' : '전체화면 켜기';
      btn.classList.toggle('active', decision === 'exit');
      btn.setAttribute('aria-pressed', String(decision === 'exit'));
      return decision;
    }
    btn.addEventListener('click', function () {
      var decision = renderFullscreen();
      try {
        var result = null;
        if (decision === 'enter') {
          var el = document.documentElement;
          result = el.requestFullscreen
            ? el.requestFullscreen() : el.webkitRequestFullscreen();
        } else if (decision === 'exit') {
          result = document.exitFullscreen
            ? document.exitFullscreen() : document.webkitExitFullscreen();
        }
        if (result && typeof result.catch === 'function') {
          result.catch(function () {
            if (window.KotobaGame && window.KotobaGame.showToast) {
              window.KotobaGame.showToast('전체화면을 시작할 수 없어요.', 3200);
            }
            renderFullscreen();
          });
        }
      } catch (e) { renderFullscreen(); }
    });
    document.addEventListener('fullscreenchange', renderFullscreen);
    document.addEventListener('webkitfullscreenchange', renderFullscreen);
    renderFullscreen();
  }

  function init() {
    initFullscreen();
    card = document.getElementById('pwa-install-card');
    if (!card) return;
    actionBtn = document.getElementById('btn-pwa-install');
    dismissBtn = document.getElementById('btn-pwa-install-dismiss');
    textEl = document.getElementById('pwa-install-text');
    if (actionBtn) actionBtn.addEventListener('click', onAction);
    if (dismissBtn) {
      dismissBtn.addEventListener('click', function () { snooze(CARD_SNOOZE_MS, 'card-dismissed'); });
    }
    render();
    syncDueBadge();
    if (sharedWord) runSharedWord(); else runShortcut();
  }

  // Capture early: the browser may fire this before the title settles.
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault(); // our card, our timing — no browser mini-infobar
    deferredPrompt = event;
    emit('prompt-available');
    render();
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    state.installedAt = Date.now();
    state.dismissedUntil = 0;
    saveState(state);
    emit('installed');
    render();
    syncDueBadge();
    if (window.KotobaGame && window.KotobaGame.showToast) {
      window.KotobaGame.showToast('홈 화면에 추가됐어요. 이제 한 번에 시부야로 들어올 수 있어요.', 4200);
    }
  });
  // Progress made on the title (daily words, level test) can unlock
  // the card without a reload; profile updates are the signal.
  window.addEventListener('kotoba:profile-updated', render);
  window.addEventListener('kotoba:study-ready', render);

  // Cycle 270/543: keep the tab title and the installed icon badge
  // in step with important alerts only (not the review backlog). The title works in any tab; the
  // Badging API only applies to the installed app, so it is gated
  // on standalone display (a browser tab call just rejects).
  var lastBadgeApplied = null;
  function syncDueBadge(dueOverride) {
    var due = dueOverride;
    if (due === undefined) {
      try {
        due = (window.KotobaStudy && window.KotobaStudy.getImportantAlertCount)
          ? window.KotobaStudy.getImportantAlertCount() : null;
      } catch (e) { due = null; }
    }
    var nextTitle = dueBadgeTitle(document.title, due);
    if (nextTitle && nextTitle !== document.title) document.title = nextTitle;
    var decision = appBadgeDecision(due, lastBadgeApplied);
    if (decision.action === 'none') return decision;
    var nav = window.navigator || {};
    if (!isStandalone()
      || typeof nav.setAppBadge !== 'function'
      || typeof nav.clearAppBadge !== 'function') return decision;
    lastBadgeApplied = decision.count;
    try {
      var p = decision.action === 'set'
        ? nav.setAppBadge(decision.count) : nav.clearAppBadge();
      if (p && typeof p.catch === 'function') {
        p.catch(function () { lastBadgeApplied = null; });
      }
    } catch (e) { lastBadgeApplied = null; }
    return decision;
  }
  window.addEventListener('kotoba:profile-updated', function () { syncDueBadge(); });
  window.addEventListener('kotoba:study-ready', function () { syncDueBadge(); });
  window.addEventListener('kotoba:day-rollover', function () { syncDueBadge(); });
  window.addEventListener('pageshow', function () { syncDueBadge(); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) syncDueBadge();
  });

  // Cycle 271: route an app-shortcut launch. Daily words live on
  // the title card, so expand that panel in place. Review lives in
  // the phone, which needs the world started first: press START
  // for the player (the shortcut tap was the intent) and open the
  // review tab once the title clears. A pending death settlement
  // outranks the shortcut. Both paths poll briefly because the
  // daily panel and game modules load lazily, and give up quietly
  // after ~20s rather than fighting the player.
  var shortcutTarget = shortcutTargetDecision(
    window.location && window.location.search);
  function runShortcut() {
    if (!shortcutTarget) return;
    try {
      var clean = window.location.pathname
        + stripShortcutParam(window.location.search)
        + window.location.hash;
      window.history.replaceState(null, '', clean);
    } catch (e) { /* routing still proceeds */ }
    var attempts = 0;
    var startPressed = false;
    var timer = window.setInterval(function () {
      attempts++;
      if (attempts > 80) { window.clearInterval(timer); return; }
      if (shortcutTarget === 'daily') {
        var details = document.querySelector('#daily-panel .daily-details');
        if (!details) return;
        window.clearInterval(timer);
        details.open = true;
        details.scrollIntoView({ block: 'start' });
        var summary = details.querySelector('.daily-summary');
        if (summary && summary.focus) {
          try { summary.focus({ preventScroll: true }); } catch (e) { summary.focus(); }
        }
        return;
      }
      var death = document.getElementById('death-modal');
      if (death && !death.classList.contains('hidden')) {
        window.clearInterval(timer);
        return;
      }
      var title = document.getElementById('title-screen');
      var titleUp = title && !title.classList.contains('hidden');
      if (titleUp) {
        var startBtn = document.getElementById('btn-start-game');
        if (startBtn && !startPressed && !startBtn.disabled) {
          startPressed = true;
          startBtn.click();
        }
        return;
      }
      if (window.KotobaGame && window.KotobaGame.openPhone) {
        window.clearInterval(timer);
        window.KotobaGame.openPhone('review');
      }
    }, 250);
  }

  // Cycle 288: route a share-target launch into the deck form.
  // The draft is handed to study-ui as soon as it loads (so it
  // survives even if a death settlement outranks routing); the
  // phone opens on the review tab with deck management expanded.
  var sharedWord = sharedWordDecision(
    window.location && window.location.search);
  function runSharedWord() {
    if (!sharedWord) return;
    try {
      var clean = window.location.pathname
        + stripShareParams(window.location.search)
        + window.location.hash;
      window.history.replaceState(null, '', clean);
    } catch (e) { /* routing still proceeds */ }
    var attempts = 0;
    var startPressed = false;
    var dispatched = false;
    var loadAsked = false;
    var timer = window.setInterval(function () {
      attempts++;
      if (attempts > 80) { window.clearInterval(timer); return; }
      // study-ui is lazy (prefetch only), so ask for it outright:
      // waiting for KotobaUI alone would never dispatch.
      if (!loadAsked && window.KotobaLazy && window.KotobaLazy.load) {
        loadAsked = true;
        window.KotobaLazy.load('study-ui').catch(function () {});
      }
      if (!dispatched && window.KotobaUI) {
        dispatched = true;
        try {
          window.dispatchEvent(new CustomEvent('kotoba:shared-word',
            { detail: sharedWord }));
        } catch (e) { /* form prefill is best-effort */ }
      }
      var death = document.getElementById('death-modal');
      if (death && !death.classList.contains('hidden')) {
        if (dispatched) window.clearInterval(timer);
        return;
      }
      var title = document.getElementById('title-screen');
      var titleUp = title && !title.classList.contains('hidden');
      if (titleUp) {
        var startBtn = document.getElementById('btn-start-game');
        if (startBtn && !startPressed && !startBtn.disabled) {
          startPressed = true;
          startBtn.click();
        }
        return;
      }
      if (dispatched && window.KotobaGame && window.KotobaGame.openPhone) {
        window.clearInterval(timer);
        window.KotobaGame.openPhone('review');
        window.setTimeout(function () {
          var field = document.getElementById(
            sharedWord.word ? 'custom-meaning-input' : 'custom-word-input');
          if (field) {
            field.scrollIntoView({ block: 'center' });
            try { field.focus({ preventScroll: true }); } catch (e) { field.focus(); }
          }
        }, 80);
      }
    }, 250);
  }

  window.KotobaPwaInstall = {
    decideInstallUi: decideInstallUi,
    hasEngagement: hasEngagement,
    isStandalone: isStandalone,
    refresh: render,
    syncDueBadge: syncDueBadge,
    _dueBadgeTitle: dueBadgeTitle,
    _appBadgeDecision: appBadgeDecision,
    _badgeState: function () { return lastBadgeApplied; },
    _shortcutTargetDecision: shortcutTargetDecision,
    _stripShortcutParam: stripShortcutParam,
    _shortcutTarget: function () { return shortcutTarget; },
    _fullscreenDecision: fullscreenDecision,
    _sharedWordDecision: sharedWordDecision,
    _stripShareParams: stripShareParams,
    _sharedWord: function () { return sharedWord; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
