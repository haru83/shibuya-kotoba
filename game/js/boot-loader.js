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
  var VERSION = 'c748';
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

  // Cycle 625: the idle prefetch list named only the four mode
  // systems, so every village/roads module (56-97KB gzip each) was
  // downloaded on first entry -- and because each deploy bumps ?v=,
  // that wait repeated on the first village entry after every
  // deploy, and offline entry failed outright. Derive the warm list
  // from the zone registry loaders so new villages are included
  // automatically; scheduleIdle already drops the whole task under
  // saveData/2g, and prefetch links are low-priority, so this only
  // fills HTTP/SW cache without parsing.
  function idlePrefetchNames(baseNames, zoneDefs, modules) {
    var names = [];
    var seen = {};
    function push(name) {
      if (name && modules && modules[name] && !seen[name]) {
        seen[name] = true;
        names.push(name);
      }
    }
    (Array.isArray(baseNames) ? baseNames : []).forEach(push);
    (Array.isArray(zoneDefs) ? zoneDefs : []).forEach(function (def) {
      if (def && def.loader) push(def.loader.module);
    });
    return names;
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
      var zoneDefs = (window.KotobaZones && window.KotobaZones.list)
        ? window.KotobaZones.list() : [];
      idlePrefetchNames(
        ['interior', 'study-ui', 'outskirts', 'dungeon'], zoneDefs, MODULES
      ).forEach(function (name) {
        var mod = MODULES[name];
        if (window[mod.global]) return;
        (mod.srcs || [mod.src]).forEach(function (src) {
          var link = document.createElement('link');
          link.rel = 'prefetch';
          link.as = 'script';
          link.href = src + '?v=' + VERSION;
          document.head.appendChild(link);
        });
      });
      load('rpg').catch(function () {}).then(function () {
        return load('pet').catch(function () {});
      });
    }, 10);
  }

  function registerModule(name, spec) {
    if (!name || !spec || !spec.global || (!spec.src && !(Array.isArray(spec.srcs) && spec.srcs.length))) {
      return false;
    }
    if (!MODULES[name]) {
      MODULES[name] = spec.srcs
        ? { srcs: spec.srcs.slice(), global: spec.global }
        : { src: spec.src, global: spec.global };
    }
    return true;
  }

  // Phase 0: register any lazy zone modules declared in KotobaZones.
  if (window.KotobaZones && window.KotobaZones.list) {
    window.KotobaZones.list().forEach(function (def) {
      if (def && def.loader && def.loader.module && def.loader.global && (def.loader.src || def.loader.srcs)) {
        registerModule(def.loader.module, def.loader);
      }
    });
  }

  window.KotobaLazy = {
    version: VERSION,
    load: load,
    registerModule: registerModule,
    hasModule: function (name) { return !!MODULES[name]; },
    scheduleIdle: scheduleIdle,
    _idleConnectionBlocked: idleConnectionBlocked,
    _idlePrefetchNames: idlePrefetchNames,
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
  // Cycle 204: Android's back button also arrives as a cancel, with no
  // pointerdown and no Escape keydown, so the guard above trapped the
  // player in the dialog until they tapped something. The opening
  // tap's light-dismiss lands within a few hundred ms of opening; a
  // cancel later than that is a deliberate close request (back button)
  // and is honoured.
  function dialogCancelShouldBlock(sawPointerDownAfterOpen, sawEscape, msSinceOpen) {
    if (sawPointerDownAfterOpen || sawEscape) return false;
    return !(typeof msSinceOpen === 'number' && msSinceOpen >= 350);
  }
  window.KotobaLazy._dialogCancelShouldBlock = dialogCancelShouldBlock;
  document.querySelectorAll('dialog[closedby="any"]').forEach(function (dialog) {
    var sawPointerDownAfterOpen = false;
    var sawEscape = false;
    var openedAt = 0;
    // Reset per open. Observer callbacks are microtasks, so the flags
    // are cleared before the opening gesture's pointerup task runs.
    new MutationObserver(function () {
      if (dialog.open) {
        sawPointerDownAfterOpen = false; sawEscape = false;
        openedAt = Date.now();
      }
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
      if (dialogCancelShouldBlock(sawPointerDownAfterOpen, sawEscape,
          Date.now() - openedAt)) e.preventDefault();
    });
  });

  // --- Back button / edge-swipe closes the top layer (cycle 204) ---
  // The game never touched the History API, so Android back (and the
  // iOS edge swipe, and desktop browser back) left the page entirely
  // instead of closing the phone sheet / dialogue / chat panel the
  // player was looking at; in the installed PWA it exited the app.
  // One sentinel history entry is armed while any closable layer is
  // open: a back press pops the sentinel, we close the top layer and
  // re-arm if layers remain. Closing the last layer from the UI
  // consumes the sentinel (suppressed popstate) so the next back
  // really leaves; a layer opened in the same tick reuses the
  // sentinel instead of stacking a stale entry under it (the phone
  // travel tab hides the sheet and opens a dialogue synchronously).
  // Layers are discovered by observing the known overlay elements, so
  // every existing open/close path (direct classList hides included)
  // is covered without touching game.js / multiplayer.js. Death and
  // the timed parry/chant strips are deliberately not layers: back
  // must not dismiss a forced choice or a QTE.
  /*BACK-CORE-START*/
  function backLayerStep(state, event) {
    var stack = state.stack.slice();
    var armed = state.armed, suppress = state.suppress;
    var pendingConsume = state.pendingConsume;
    var effects = [];
    if (event.type === 'open') {
      if (stack.indexOf(event.id) < 0) {
        stack.push(event.id);
        if (pendingConsume) {
          pendingConsume = false;
          effects.push('cancel-consume');
        } else if (!armed) {
          armed = true;
          effects.push('push-sentinel');
        }
      }
    } else if (event.type === 'ui-close') {
      var idx = stack.indexOf(event.id);
      if (idx >= 0) {
        stack.splice(idx, 1);
        if (!stack.length && armed && !pendingConsume) {
          pendingConsume = true;
          effects.push('schedule-consume');
        }
      }
    } else if (event.type === 'consume-timer') {
      if (pendingConsume && !stack.length && armed) {
        armed = false;
        suppress += 1;
        effects.push('back-suppressed');
      }
      pendingConsume = false;
    } else if (event.type === 'pop') {
      if (suppress > 0) {
        suppress -= 1;
      } else if (stack.length) {
        var top = stack.pop();
        armed = false;
        pendingConsume = false;
        effects.push('close-top:' + top);
        if (stack.length) {
          armed = true;
          effects.push('push-sentinel');
        }
      } else if (event.onSentinel) {
        // Forward landed back on the sentinel with nothing open:
        // step back off it (suppressed) so forward is a no-op
        // instead of leaving a dead entry under the next layer.
        armed = false;
        if (pendingConsume) effects.push('cancel-consume');
        pendingConsume = false;
        suppress += 1;
        effects.push('back-suppressed');
      } else {
        // Back popped the sentinel with nothing open (UI-close
        // consume window or a reload on the sentinel entry): keep
        // travelling so the one back press still leaves.
        armed = false;
        if (pendingConsume) effects.push('cancel-consume');
        pendingConsume = false;
        effects.push('back-continue');
      }
    }
    return {
      state: { stack: stack, armed: armed, suppress: suppress,
        pendingConsume: pendingConsume },
      effects: effects
    };
  }
  /*BACK-CORE-END*/
  var backState = { stack: [], armed: false, suppress: 0, pendingConsume: false };
  var backClosers = {};
  var backElements = {};
  var backOpeners = {};
  var backConsumeTimer = null;
  function backDispatch(event) {
    var result = backLayerStep(backState, event);
    backState = result.state;
    result.effects.forEach(function (effect) {
      if (effect === 'push-sentinel') {
        try { window.history.pushState({ kotobaBack: 1 }, ''); }
        catch (e) { backState.armed = false; }
      } else if (effect === 'schedule-consume') {
        backConsumeTimer = setTimeout(function () {
          backConsumeTimer = null;
          backDispatch({ type: 'consume-timer' });
        }, 0);
      } else if (effect === 'cancel-consume') {
        if (backConsumeTimer !== null) {
          clearTimeout(backConsumeTimer);
          backConsumeTimer = null;
        }
      } else if (effect === 'back-suppressed' || effect === 'back-continue') {
        try { window.history.back(); } catch (e) { /* nowhere to go */ }
      } else if (effect.indexOf('close-top:') === 0) {
        var close = backClosers[effect.slice('close-top:'.length)];
        if (close) close();
      }
    });
  }
  window.addEventListener('popstate', function (e) {
    backDispatch({ type: 'pop',
      onSentinel: !!(e.state && e.state.kotobaBack) });
  });
  function watchBackLayer(id, element, isOpen, close) {
    if (!element) return;
    backClosers[id] = close;
    backElements[id] = element;
    var lastOpen = !!isOpen();
    if (lastOpen) backDispatch({ type: 'open', id: id });
    new MutationObserver(function () {
      var open = !!isOpen();
      if (open === lastOpen) return;
      lastOpen = open;
      if (open) {
        // Cycle 218: remember who opened this layer so focus can
        // return there on close. Native dialogs restore focus
        // themselves and already moved it inside by the time this
        // observer runs, so they are skipped.
        var active = document.activeElement;
        backOpeners[id] = (id.indexOf('dialog:') !== 0 && active
          && active !== document.body && !element.contains(active))
          ? active : null;
      }
      backDispatch({ type: open ? 'open' : 'ui-close', id: id });
      // Cycle 259: background inert must lift before focus restore
      // can land on the opener again.
      syncLayerInert();
      if (!open) restoreLayerFocus(id, element);
    }).observe(element, { attributes: true, attributeFilter: ['class', 'open'] });
  }
  function clickCloser(buttonId, element) {
    return function () {
      var btn = document.getElementById(buttonId);
      if (btn) btn.click();
      else if (element) element.classList.add('hidden');
    };
  }
  function hideCloser(element) {
    return function () { element.classList.add('hidden'); };
  }
  [
    ['phone', 'phone-modal', 'btn-phone-close'],
    ['dialogue', 'dialogue-modal', 'btn-dlg-close'],
    ['ougi', 'ougi-modal', 'btn-ougi-cancel']
  ].forEach(function (spec) {
    var element = document.getElementById(spec[1]);
    watchBackLayer(spec[0], element, function () {
      return !element.classList.contains('hidden');
    }, clickCloser(spec[2], element));
  });
  ['controls-panel', 'pet-quick-menu'].forEach(function (elementId) {
    var element = document.getElementById(elementId);
    watchBackLayer(elementId, element, function () {
      return !element.classList.contains('hidden');
    }, hideCloser(element));
  });
  document.querySelectorAll('dialog[closedby="any"]').forEach(function (dialog) {
    watchBackLayer('dialog:' + dialog.id, dialog, function () {
      return dialog.open;
    }, function () { if (dialog.open) dialog.close(); });
  });
  // The chat panel is built lazily by multiplayer.js; register it
  // when it appears.
  function watchChatPanel() {
    var panel = document.getElementById('mp-chat-panel');
    if (!panel) return false;
    watchBackLayer('chat', panel, function () {
      return !panel.classList.contains('hidden');
    }, function () {
      var btn = panel.querySelector('.mp-chat-close');
      if (btn) btn.click(); else panel.classList.add('hidden');
    });
    return true;
  }
  if (!watchChatPanel()) {
    var chatObserver = new MutationObserver(function () {
      if (watchChatPanel()) chatObserver.disconnect();
    });
    chatObserver.observe(document.body, { childList: true, subtree: true });
  }
  // --- IME-safe Enter-to-submit (cycle 254) ---
  // Safari/WebKit delivers compositionend BEFORE the confirming
  // Enter keydown (WebKit bug 165004), so that keydown arrives
  // with isComposing already false and only keyCode 229 marks it
  // as IME-processed. Chat, diary comments, board answers, the
  // ougi writing box and typed review answers checked isComposing
  // alone, so the Enter that merely confirmed a Korean/Japanese
  // syllable sent the half-written message. Holding Enter also
  // auto-repeated submits. One shared decision for every
  // Enter-to-submit input; handlers run after this file loads.
  /*IME-ENTER-CORE-START*/
  function imeEnterSubmitDecision(e) {
    if (!e || e.key !== 'Enter') return 'ignore';
    if (e.isComposing || e.keyCode === 229) return 'composing';
    if (e.repeat) return 'repeat';
    return 'submit';
  }
  /*IME-ENTER-CORE-END*/
  window.KotobaImeEnterDecision = imeEnterSubmitDecision;
  // --- Escape closes the top layer, same as back (cycle 216) ---
  // The controls guide promises "Esc 열린 창 닫기", but Escape was
  // hand-wired in game.js for phone/dialogue/ougi/controls only:
  // the chat panel and pet quick menu ignored it, and any focused
  // text input (chat box, phone search) swallowed it entirely, so
  // a stacked phone sheet would not close either. Escape now
  // closes exactly the top of the same stack the back button
  // uses. Native dialogs keep their own Escape/cancel path, an
  // IME composition keeps its cancel key, and the forced death /
  // parry / chant overlays (deliberately not layers) block closing
  // whatever sits underneath them.
  /*ESC-CORE-START*/
  function escapeLayerDecision(input) {
    if (!input || input.composing || input.dialogOpen
        || input.forcedOpen || !input.stackTop) return 'none';
    if (input.stackTop.indexOf('dialog:') === 0) return 'none';
    return 'close-top';
  }
  /*ESC-CORE-END*/
  function forcedOverlayOpen() {
    return ['death-modal', 'parry-modal', 'chant-strip'].some(
      function (id) {
        var el = document.getElementById(id);
        return !!el && !el.classList.contains('hidden');
      });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.repeat) return;
    var top = backState.stack[backState.stack.length - 1] || null;
    var decision = escapeLayerDecision({
      stackTop: top,
      dialogOpen: !!document.querySelector('dialog[open]'),
      forcedOpen: forcedOverlayOpen(),
      composing: !!(e.isComposing || e.keyCode === 229)
    });
    if (decision !== 'close-top') return;
    e.preventDefault();
    e.stopPropagation();
    var close = backClosers[top];
    if (close) close();
  }, true);
  // --- Tab stays inside the top layer (cycle 217) ---
  // Native <dialog> layers trap Tab by themselves, but the phone
  // sheet, chat panel, pet menu and controls panel are plain
  // overlays: measured 17/25 Tabs landing on HUD buttons behind
  // the pet menu (potion, dash, jump...), where Space could fire
  // them unseen. Tab now wraps inside the same top layer the
  // back button and Escape use; focus starting outside the layer
  // (the HUD button that opened it) is pulled to the first (or
  // last, with Shift) focusable inside. Forced death/parry/chant
  // overlays keep their own focus behaviour.
  /*TAB-CORE-START*/
  function tabTrapDecision(input) {
    if (!input || input.dialogOpen || input.forcedOpen
        || !input.stackTop || !input.focusCount) return -1;
    if (input.stackTop.indexOf('dialog:') === 0) return -1;
    var count = input.focusCount;
    var index = input.focusIndex;
    if (index < 0 || index >= count) return input.shift ? count - 1 : 0;
    if (input.shift && index === 0) return count - 1;
    if (!input.shift && index === count - 1) return 0;
    return -1;
  }
  /*TAB-CORE-END*/
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var top = backState.stack[backState.stack.length - 1] || null;
    var layer = top ? backElements[top] : null;
    if (!layer) return;
    var focusables = Array.prototype.filter.call(
      layer.querySelectorAll('button:not([disabled]), a[href], ' +
        'input:not([disabled]), select:not([disabled]), ' +
        'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (el) {
        return el.getClientRects().length > 0
          && getComputedStyle(el).visibility !== 'hidden';
      });
    var target = tabTrapDecision({
      stackTop: top,
      dialogOpen: !!document.querySelector('dialog[open]'),
      forcedOpen: forcedOverlayOpen(),
      focusCount: focusables.length,
      focusIndex: focusables.indexOf(document.activeElement),
      shift: !!e.shiftKey
    });
    if (target < 0) return;
    e.preventDefault();
    e.stopPropagation();
    focusables[target].focus();
  }, true);
  // --- Focus returns to the opener when a layer closes (cycle 218) ---
  // Back (204), Escape (216) and Tab (217) all treat the overlays
  // as a layer stack, but closing one left focus on a now-hidden
  // button inside it (measured: phone -> Tab -> Escape left focus
  // on the hidden GPS-clear button), so Space/Enter could fire an
  // unseen control and screen-reader context was lost. On close,
  // focus goes back to the element that opened the layer, or into
  // the next layer still open, or nowhere (blur) — never stays
  // inside the hidden layer. Focus the user already moved outside
  // the closing layer is left alone.
  /*FOCUS-CORE-START*/
  function focusRestoreDecision(input) {
    // Cycle 259: inerting the background blurs the opener, so on
    // close focus may sit on <body> instead of inside the layer;
    // that lost focus still returns to the opener.
    if (!input || (!input.focusInside && !input.focusLost)) return 'none';
    if (input.openerUsable) return 'opener';
    if (input.nextLayerFocusable) return 'next-layer';
    return 'blur';
  }
  /*FOCUS-CORE-END*/
  function focusableIn(layer) {
    if (!layer) return null;
    var list = layer.querySelectorAll('button:not([disabled]), a[href], ' +
      'input:not([disabled]), select:not([disabled]), ' +
      'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    for (var i = 0; i < list.length; i++) {
      if (list[i].getClientRects().length > 0
          && getComputedStyle(list[i]).visibility !== 'hidden') return list[i];
    }
    return null;
  }
  function restoreLayerFocus(id, element) {
    if (id.indexOf('dialog:') === 0) return;
    var active = document.activeElement;
    var opener = backOpeners[id] || null;
    backOpeners[id] = null;
    var top = backState.stack[backState.stack.length - 1] || null;
    var nextFocusable = top && top !== id
      ? focusableIn(backElements[top]) : null;
    var decision = focusRestoreDecision({
      focusInside: !!(active && element.contains(active)),
      focusLost: !active || active === document.body,
      openerUsable: !!(opener && opener.isConnected
        && opener.getClientRects().length > 0
        && getComputedStyle(opener).visibility !== 'hidden'),
      nextLayerFocusable: !!nextFocusable
    });
    if (decision === 'opener') opener.focus({ preventScroll: true });
    else if (decision === 'next-layer') nextFocusable.focus({ preventScroll: true });
    else if (decision === 'blur' && active && active.blur) active.blur();
  }
  // --- Focus return residual surfaces (cycle 725) ---
  // Cycle 218 covered the layer stack, but three surfaces still
  // left focus on a hidden control, where Enter (205: a keyboard-
  // focused button claims it) could fire it unseen:
  //  * forced overlays (death / parry / chant) are not layers, so
  //    clicking or Tab+Enter on retry / a parry choice / a chant
  //    chip kept focus inside the hidden overlay after resolving;
  //  * native dialogs were skipped trusting the browser restore,
  //    but that restore silently fails when the opener was removed
  //    by a re-render or sits in a layer that closed meanwhile,
  //    dropping focus to <body> (or a hidden element) even with
  //    the phone still open underneath.
  // Forced overlays are never user-opened, so there is no opener
  // to return to (and refocusing a HUD button would re-arm it):
  // focus goes into the next layer still open, else blurs to the
  // world. Focus deliberately moved outside is left alone, and
  // nothing is focused on open -- autofocusing retry/a choice
  // would let Space/Enter mash resolve death/parry unseen.
  /*FOCUS-RETURN-CORE-START*/
  function forcedOverlayFocusDecision(input) {
    if (!input || (!input.focusInside && !input.focusLost)) return 'none';
    if (input.nextLayerFocusable) return 'next-layer';
    return input.focusInside ? 'blur' : 'none';
  }
  function dialogCloseFocusDecision(input) {
    if (!input || input.stackChanged) return 'none';
    if (!input.focusLost && !input.focusHidden) return 'none';
    if (input.nextLayerFocusable) return 'next-layer';
    return input.focusHidden ? 'blur' : 'none';
  }
  /*FOCUS-RETURN-CORE-END*/
  function topLayerFocusable() {
    var top = backState.stack[backState.stack.length - 1] || null;
    return top ? focusableIn(backElements[top]) : null;
  }
  ['death-modal', 'parry-modal', 'chant-strip'].forEach(function (id) {
    var element = document.getElementById(id);
    if (!element) return;
    var wasOpen = !element.classList.contains('hidden');
    new MutationObserver(function () {
      var open = !element.classList.contains('hidden');
      if (open === wasOpen) return;
      wasOpen = open;
      if (open) return;
      syncLayerInert(); // cycle 725: death inert must lift before focus lands
      var active = document.activeElement;
      var nextFocusable = topLayerFocusable();
      var decision = forcedOverlayFocusDecision({
        focusInside: !!(active && element.contains(active)),
        focusLost: !active || active === document.body,
        nextLayerFocusable: !!nextFocusable
      });
      if (decision === 'next-layer') nextFocusable.focus({ preventScroll: true });
      else if (decision === 'blur' && active && active.blur) active.blur();
    }).observe(element, { attributes: true, attributeFilter: ['class'] });
  });
  document.querySelectorAll('dialog[closedby="any"]').forEach(function (dialog) {
    dialog.addEventListener('close', function () {
      var stackAtClose = backState.stack.join('|');
      // Native restore runs with close(); check a tick later so a
      // surface opened by the close handler itself (next lesson,
      // shop dialogue) owns focus instead of this fallback.
      setTimeout(function () {
        var active = document.activeElement;
        var nextFocusable = topLayerFocusable();
        var decision = dialogCloseFocusDecision({
          stackChanged: backState.stack.join('|') !== stackAtClose,
          focusLost: !active || active === document.body,
          focusHidden: !!(active && active !== document.body
            && (active.getClientRects().length === 0
              || getComputedStyle(active).visibility === 'hidden')),
          nextLayerFocusable: !!nextFocusable
        });
        if (decision === 'next-layer') nextFocusable.focus({ preventScroll: true });
        else if (decision === 'blur' && active && active.blur) active.blur();
      }, 0);
    });
  });
  // --- Background is inert behind the top layer (cycle 259) ---
  // Tab (217) traps keyboard focus and Escape/back (204/216) close
  // the top layer, but the overlays are plain divs: a screen
  // reader's browse cursor could still wander the HUD behind the
  // phone/dialogue/chat (aria-modal="true" promised otherwise),
  // and pointer taps could hit HUD buttons peeking around the
  // smaller panels (controls, pet menu, chat). While a non-dialog
  // layer (or the forced death modal) is top, every sibling along
  // its ancestor chain up to #game-root is inert -- except live
  // regions (toast, word card, level-up, crash/WebGL banners), so
  // announcements still arrive. Native <dialog> already inerts
  // the rest of the page itself. Inert lifts before cycle 218
  // focus restore, so the opener is focusable again on close.
  /*INERT-CORE-START*/
  function inertSiblingDecision(input) {
    if (!input || !input.topKind || input.topKind === 'none'
        || input.topKind === 'dialog') return false;
    if (input.isChainNode || input.isLiveRegion) return false;
    return true;
  }
  /*INERT-CORE-END*/
  var INERT_LIVE_IDS = {
    'toast-banner': 1, 'word-card': 1, 'levelup-banner': 1,
    'crash-banner': 1, 'webgl-lost-banner': 1
  };
  var inertedElements = [];
  function clearLayerInert() {
    inertedElements.forEach(function (el) {
      if ('inert' in el) el.inert = false;
      else el.removeAttribute('aria-hidden');
    });
    inertedElements = [];
  }
  function syncLayerInert() {
    clearLayerInert();
    var death = document.getElementById('death-modal');
    var top = null, topKind = 'none';
    if (death && !death.classList.contains('hidden')) {
      top = death; topKind = 'death';
    } else {
      var topId = backState.stack[backState.stack.length - 1] || null;
      if (topId && topId.indexOf('dialog:') === 0) topKind = 'dialog';
      else if (topId && backElements[topId]) {
        top = backElements[topId]; topKind = 'layer';
      }
    }
    if (!top) return;
    var liveSelector = Object.keys(INERT_LIVE_IDS)
      .map(function (id) { return '#' + id; }).join(',');
    function inertChildren(parent, chainNode) {
      var children = parent.children;
      for (var i = 0; i < children.length; i++) {
        var child = children[i];
        if (!inertSiblingDecision({
          topKind: topKind,
          isChainNode: child === chainNode,
          isLiveRegion: !!INERT_LIVE_IDS[child.id]
        })) continue;
        // A sibling holding a live region (toast inside hud-layer)
        // is opened up instead of inerted whole, so announcements
        // still reach assistive tech behind the layer.
        if (child.querySelector && child.querySelector(liveSelector)) {
          inertChildren(child, null);
          continue;
        }
        if ('inert' in child) child.inert = true;
        else child.setAttribute('aria-hidden', 'true');
        inertedElements.push(child);
      }
    }
    var node = top;
    while (node && node.id !== 'game-root' && node.parentElement) {
      inertChildren(node.parentElement, node);
      node = node.parentElement;
    }
  }
  (function watchDeathInert() {
    var death = document.getElementById('death-modal');
    if (!death) return;
    new MutationObserver(syncLayerInert).observe(death,
      { attributes: true, attributeFilter: ['class'] });
  })();
  window.KotobaBackLayers = {
    _step: backLayerStep,
    _inertDecision: inertSiblingDecision,
    _escapeDecision: escapeLayerDecision,
    _tabDecision: tabTrapDecision,
    _focusDecision: focusRestoreDecision,
    _forcedFocusDecision: forcedOverlayFocusDecision, // cycle 725
    _dialogFocusDecision: dialogCloseFocusDecision, // cycle 725
    state: function () {
      return { stack: backState.stack.slice(), armed: backState.armed,
        suppress: backState.suppress,
        pendingConsume: backState.pendingConsume };
    }
  };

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
  bindLazy('btn-item-bag', 'pointerdown', function (ui) { ui.openRpgHubModal('bag', { resetBagFilter: true }); }, ['rpg']);
  bindLazy('btn-item-rpg', 'pointerdown', function (ui) { ui.openRpgHubModal('quests'); }, ['rpg']);
  var shibaBtn = document.getElementById('hud-shiba-btn');
  if (shibaBtn) shibaBtn.addEventListener('click', function () {
    if (window.KotobaUI) return;
    if (window.KotobaGame) window.KotobaGame.openPhone('shiba');
  });

  // --- Runtime crash banner (cycle 219) ---
  // Boot, data and WebGL failures all explain themselves (cycle
  // 34), but an uncaught error during play was silent: tick()
  // reschedules before updating, so a throwing update path
  // repeats every frame and the game sits frozen with no
  // message and no way out but a manual reload the player may
  // not think of (measured: 16 uncaught errors, no banner).
  // Repeated script errors are that frozen-loop signature, so
  // three inside ten seconds raise a banner offering a
  // save-flushing reload. Single errors (a click handler that
  // failed once) and resource load errors (voice/image
  // fallbacks own those) never raise it; dismissing suppresses
  // it for a minute, after which continuing errors re-raise.
  /*CRASH-CORE-START*/
  function crashBannerStep(state, event) {
    var times = state.times.slice();
    var shown = state.shown;
    var dismissedAt = state.dismissedAt;
    var show = false;
    if (event.type === 'dismiss') {
      shown = false;
      dismissedAt = event.now;
      times = [];
    } else if (event.type === 'error' && event.kind === 'script') {
      times = times.filter(function (t) { return event.now - t < 10000; });
      times.push(event.now);
      if (!shown && times.length >= 3
          && event.now - dismissedAt >= 60000) {
        shown = true;
        show = true;
      }
    }
    return {
      state: { times: times, shown: shown, dismissedAt: dismissedAt },
      show: show
    };
  }
  /*CRASH-CORE-END*/
  var crashState = { times: [], shown: false, dismissedAt: -60000 };
  var crashBanner = document.getElementById('crash-banner');
  function crashDispatch(event) {
    var result = crashBannerStep(crashState, event);
    crashState = result.state;
    if (result.show && crashBanner) crashBanner.classList.remove('hidden');
  }
  window.addEventListener('error', function (e) {
    // Resource errors (img/script/link) target the element and
    // carry no message; script errors target window.
    var kind = (e.target && e.target !== window) ? 'resource' : 'script';
    crashDispatch({ type: 'error', kind: kind, now: Date.now() });
  }, true);
  var crashReloadBtn = document.getElementById('btn-crash-reload');
  if (crashReloadBtn) crashReloadBtn.addEventListener('click', function () {
    try {
      if (window.KotobaStudy && window.KotobaStudy.flushSaveProfile) {
        window.KotobaStudy.flushSaveProfile();
      }
      if (window.KotobaRpg && window.KotobaRpg.flushSave) {
        window.KotobaRpg.flushSave();
      }
    } catch (e) { /* reload is the recovery; never block it */ }
    window.location.reload();
  });
  var crashDismissBtn = document.getElementById('btn-crash-dismiss');
  if (crashDismissBtn) crashDismissBtn.addEventListener('click', function () {
    if (crashBanner) crashBanner.classList.add('hidden');
    crashDispatch({ type: 'dismiss', now: Date.now() });
  });
  window.KotobaCrash = {
    _step: crashBannerStep,
    state: function () {
      return { times: crashState.times.slice(), shown: crashState.shown,
        dismissedAt: crashState.dismissedAt };
    }
  };

  // --- Long-press / right-click menu guard (cycle 221) ---
  // Nothing stopped the browser context menu anywhere in the
  // game (probe 390x844: canvas/button/body all unprevented,
  // images draggable, no touch-callout). On a phone a long
  // press is a game input — the ougi button opens its modal
  // at 550ms, joystick and camera drags hold far longer — so
  // Android's long-press menu and the iOS callout landed on
  // top of play and stole the gesture; on desktop a right
  // click did the same, and dragging an image ghosted it.
  // Block both everywhere except where the menu is the point:
  // text fields, contenteditable, and the selectable study
  // surfaces (.phone-body/.dialog-body, user-select:text in
  // CSS) keep copy/paste. Drag-start is blocked except in
  // editable fields, where dragging selected text is editing.
  /*MENU-CORE-START*/
  function contextMenuDecision(tagName, isContentEditable, inSelectable) {
    var tag = String(tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
        || isContentEditable || inSelectable) return 'allow';
    return 'block';
  }
  function dragStartDecision(tagName, isContentEditable) {
    var tag = String(tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || isContentEditable) {
      return 'allow';
    }
    return 'block';
  }
  /*MENU-CORE-END*/
  function menuTargetInfo(e) {
    var t = e.target;
    if (!t || t === window || t === document) return null;
    return {
      tag: t.tagName,
      editable: !!t.isContentEditable,
      selectable: !!(t.closest && t.closest('.phone-body, .dialog-body'))
    };
  }
  document.addEventListener('contextmenu', function (e) {
    var info = menuTargetInfo(e);
    if (!info) return;
    if (contextMenuDecision(info.tag, info.editable, info.selectable)
        === 'block') e.preventDefault();
  });
  document.addEventListener('dragstart', function (e) {
    var info = menuTargetInfo(e);
    if (!info) return;
    if (dragStartDecision(info.tag, info.editable) === 'block') {
      e.preventDefault();
    }
  });
  window.KotobaMenuGuard = {
    _contextMenu: contextMenuDecision,
    _dragStart: dragStartDecision
  };

  // --- Browser zoom / pull-to-refresh guard (cycle 222) ---
  // Probe 390x844: html/body overscroll-behavior auto,
  // ctrl+wheel and gesturestart unprevented everywhere. So a
  // downward drag on the title/HUD could pull-to-refresh the
  // game away, a trackpad pinch (ctrl+wheel) zoomed the page
  // and the camera at once, and iOS Safari pinch zoomed the
  // page instead of the camera. CSS overscroll-behavior:none
  // on html/body kills pull-to-refresh and scroll chaining;
  // here we block the browser-zoom gestures on game surfaces
  // only — selectable study surfaces (.phone-body/.dialog-
  // body) keep pinch/ctrl zoom for readability. preventDefault
  // on wheel stops page zoom only; the canvas camera-zoom
  // handler still receives the event.
  /*ZOOM-CORE-START*/
  function browserZoomDecision(ctrlKey, inSelectable) {
    if (!ctrlKey || inSelectable) return 'allow';
    return 'block';
  }
  function gestureZoomDecision(inSelectable) {
    return inSelectable ? 'allow' : 'block';
  }
  /*ZOOM-CORE-END*/
  document.addEventListener('wheel', function (e) {
    var info = menuTargetInfo(e);
    if (!info) return;
    if (browserZoomDecision(!!e.ctrlKey, info.selectable) === 'block') {
      e.preventDefault();
    }
  }, { passive: false });
  document.addEventListener('gesturestart', function (e) {
    var info = menuTargetInfo(e);
    if (!info) return;
    if (gestureZoomDecision(info.selectable) === 'block') {
      e.preventDefault();
    }
  });
  window.KotobaZoomGuard = {
    _browserZoom: browserZoomDecision,
    _gestureZoom: gestureZoomDecision
  };

  // --- File-drop guard (cycle 268) ---
  // No dragover/drop handler existed anywhere, so dropping any
  // file on the game window — including the save .json the
  // player meant to import — made the browser navigate away
  // to the file and lose the session. Block that navigation
  // everywhere; a dropped save file is routed into the same
  // import flow as the file picker (game.js listens for
  // kotoba:save-file-drop, and a drop before game.js loads is
  // stashed for it). Text drops into editable fields stay
  // native editing.
  /*DROP-CORE-START*/
  function fileDropDecision(types, tagName, isContentEditable) {
    var list = types ? Array.prototype.slice.call(types) : [];
    if (list.indexOf('Files') !== -1) return 'import';
    var tag = String(tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || isContentEditable) {
      return 'allow';
    }
    return 'block';
  }
  function pickSaveDropFile(files) {
    var list = files ? Array.prototype.slice.call(files) : [];
    for (var i = 0; i < list.length; i++) {
      var f = list[i] || {};
      var name = String(f.name || '').toLowerCase();
      var type = String(f.type || '').toLowerCase();
      if (/\.json$/.test(name) || type === 'application/json') return f;
    }
    return null;
  }
  /*DROP-CORE-END*/
  function dropHasFiles(e) {
    var types = e.dataTransfer && e.dataTransfer.types;
    return !!types && Array.prototype.indexOf.call(types, 'Files') !== -1;
  }
  document.addEventListener('dragover', function (e) {
    if (!dropHasFiles(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  document.addEventListener('drop', function (e) {
    var info = menuTargetInfo(e);
    var decision = fileDropDecision(
      e.dataTransfer && e.dataTransfer.types,
      info && info.tag, info && info.editable);
    if (decision === 'allow') return;
    e.preventDefault();
    if (decision !== 'import') return;
    var file = pickSaveDropFile(e.dataTransfer && e.dataTransfer.files);
    var detail = file ? { file: file } : { rejected: true };
    window.KotobaPendingSaveDrop = detail;
    window.dispatchEvent(new CustomEvent('kotoba:save-file-drop',
      { detail: detail }));
  });
  window.KotobaDropGuard = {
    _fileDrop: fileDropDecision,
    _pickSaveDropFile: pickSaveDropFile
  };

  // --- Service Worker ---
  // HTML is network-first and every asset URL carries ?v=VERSION, so a new
  // deploy can never strand players on a stale mix. Update is announced,
  // never forced mid-play.
  // Cycle 230: registration (and its update check) only ran on page
  // load. An installed PWA backgrounded for days resumes without a
  // reload, so it never learned about new deploys and kept running
  // the old version indefinitely. Re-check on resume (visibility
  // return / pageshow / back online), throttled to once an hour;
  // the existing toast announces a found update, still no forced
  // reload mid-play.
  /*SW-UPDATE-CORE-START*/
  var SW_UPDATE_MIN_INTERVAL_MS = 60 * 60 * 1000;
  function swUpdateDecision(lastCheckMs, nowMs, visible, online) {
    if (!visible || online === false) return 'skip';
    if (!Number.isFinite(lastCheckMs) || !Number.isFinite(nowMs)) return 'check';
    return nowMs - lastCheckMs >= SW_UPDATE_MIN_INTERVAL_MS ? 'check' : 'skip';
  }
  /*SW-UPDATE-CORE-END*/
  window.KotobaSwUpdate = { _decision: swUpdateDecision };
  if (/[?&]nosw=1/.test(location.search) && 'serviceWorker' in navigator) {
    // Kill switch: ?nosw=1 unregisters SW and clears caches (escape hatch).
    navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); });
    if (window.caches) caches.keys().then(function (ks) { ks.forEach(function (k) { caches.delete(k); }); });
  } else if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        var lastUpdateCheckMs = Date.now();
        function maybeCheckSwUpdate() {
          var now = Date.now();
          if (swUpdateDecision(lastUpdateCheckMs, now,
              document.visibilityState === 'visible', navigator.onLine) !== 'check') return;
          lastUpdateCheckMs = now;
          try {
            var p = reg.update();
            if (p && p.catch) p.catch(function () { /* offline etc: next resume retries */ });
          } catch (e) { /* update check is best-effort */ }
        }
        document.addEventListener('visibilitychange', maybeCheckSwUpdate);
        window.addEventListener('pageshow', maybeCheckSwUpdate);
        window.addEventListener('online', maybeCheckSwUpdate);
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
