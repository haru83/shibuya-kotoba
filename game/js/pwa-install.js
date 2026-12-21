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

  function init() {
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
    if (window.KotobaGame && window.KotobaGame.showToast) {
      window.KotobaGame.showToast('홈 화면에 추가됐어요. 이제 한 번에 시부야로 들어올 수 있어요.', 4200);
    }
  });
  // Progress made on the title (daily words, level test) can unlock
  // the card without a reload; profile updates are the signal.
  window.addEventListener('kotoba:profile-updated', render);
  window.addEventListener('kotoba:study-ready', render);

  window.KotobaPwaInstall = {
    decideInstallUi: decideInstallUi,
    hasEngagement: hasEngagement,
    isStandalone: isStandalone,
    refresh: render
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
