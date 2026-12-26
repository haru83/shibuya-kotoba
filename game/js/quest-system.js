(function () {
  const STORAGE_KEY = 'kotoba_shibuya_rpg_v1';
  // Cycle 50: multi-tab save sync (save-sync.js, core-loaded).
  const Sync = (typeof window !== 'undefined' && window.KotobaSaveSync) || null;
  const D = window.KotobaRpgData;

  const DUNGEON_LIMITS = {
    shibuya: { maxFloor: 20, elevators: [1, 5, 10, 15, 20], townId: 'shibuya' },
    fushimi: { maxFloor: 15, elevators: [1, 5, 10, 15], townId: 'kyoto' },
    dotonbori: { maxFloor: 15, elevators: [1, 5, 10, 15], townId: 'osaka' },
    okinawa: { maxFloor: 12, elevators: [1, 4, 8, 12], townId: 'okinawa' },
    sapporo: { maxFloor: 15, elevators: [1, 5, 10, 15], townId: 'sapporo' },
    sumida: { maxFloor: 10, elevators: [1, 5, 10], townId: 'asakusa' },
    meiji: { maxFloor: 10, elevators: [1, 5, 10], townId: 'harajuku' }
  };
  function normalizeDungeonKey(dungeonId) {
    if (typeof dungeonId === 'string') {
      const k = dungeonId.trim();
      if (DUNGEON_LIMITS[k] || /^[a-z][a-z0-9_-]{0,39}$/.test(k)) return k;
    }
    return 'shibuya';
  }
  function defaultDungeonProgressEntry() {
    return { maxFloorReached: 0, unlockedElevators: [1], bossDefeated: false };
  }
  function defaultDungeonProgress() {
    return {
      shibuya: defaultDungeonProgressEntry(),
      fushimi: defaultDungeonProgressEntry(),
      dotonbori: defaultDungeonProgressEntry(),
      okinawa: defaultDungeonProgressEntry(),
      sapporo: defaultDungeonProgressEntry(),
      sumida: defaultDungeonProgressEntry(),
      meiji: defaultDungeonProgressEntry()
    };
  }

  function defaultState() {
    return {
      version: 2,
      _rev: 0, // cycle 50 multi-tab save revision
      inventory: {
        onigiri: 3,
        kaifuku_yaku: 1
      },
      ownedWeapons: ['bokuto'],
      equippedWeapon: 'bokuto',
      // Cycle 576: m1 is NOT auto-accepted for a new player either.
      // Like every other quest (cycles 552/563) it is accepted by
      // talking to the giver NPC (라멘집 대장, ! marker); auto-accept
      // skipped the intro scene/expression choice and counted
      // objectives before the request was ever heard.
      activeQuests: {},
      completedQuests: [],
      trackedQuestId: null,
      maxFloorReached: 0,
      unlockedElevators: [1],
      dungeonProgress: defaultDungeonProgress(),
      activeBuff: null,
      // Cycle 13: landmark stamp rally + street furniture daily state.
      // stamps: spotId -> { first: ms, lastDay: 'YYYY-MM-DD' }
      stamps: {},
      street: { postboxDay: '', vendingBuys: 0 },
      // Cycle 16 main-quest story: expression-choice tone per quest
      // ('best' | 'rude' | 'plain') + one-time ending flag.
      storyFlags: {},
      endingSeen: false,
      // Cycle 20 NG+: cycle count (0 = first run). Main chain only
      // resets; study assets, gear, elevators, affinity all persist.
      ngPlus: { cycle: 0, startedAt: 0 },
      // Cycle 23 monster codex: mobId -> { kills, firstAt, seeded? }.
      // Additive; NG+ keeps it (only the main chain resets).
      mobDex: {},
      mobDexSeeded: false,
      stats: { totalKills: 0, totalGathered: 0, floorsCleared: 0 }
    };
  }

  // --- SAVE INTEGRITY (cycle 15, same contract as study-engine) ---
  // Backup buffer *_bak on every save; load falls back main -> bak ->
  // quarantine corrupt raw under *_corrupt_<timestamp> -> fresh state.
  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }
  function parseStoredObject(raw) {
    const parsed = JSON.parse(raw);
    if (!isPlainObject(parsed)) throw new Error('stored value is not an object');
    return parsed;
  }
  // Cycle 37: keep only the newest corrupt quarantine copy for this
  // key; accumulated copies eat the quota that saves then fail on.
  function pruneCorruptBackups(keep) {
    try {
      const prefix = STORAGE_KEY + '_corrupt_';
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf(prefix) === 0) keys.push(k);
      }
      keys.sort((a, b) => (Number(b.slice(prefix.length)) || 0)
        - (Number(a.slice(prefix.length)) || 0));
      keys.slice(keep === undefined ? 1 : keep).forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} });
    } catch (e) { /* storage unavailable */ }
  }
  function notifyStorageRecovered(message) {
    console.warn('KotobaRpg save recovery:', message);
    try {
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('kotoba:storage-recovered', { detail: { message } }));
      }, 0);
    } catch (e) { /* toast is cosmetic */ }
  }
  // Cycle 66: bounded whitelist sanitize (same quota rationale as
  // study-engine sanitizeProfile). Unknown top-level fields and
  // unbounded inventory/quest/stamp collections no longer persist.
  function cleanStateText(v, max) {
    return typeof v === 'string' ? v.trim().slice(0, max) : '';
  }
  function cleanStateCount(v, max) {
    return (typeof v === 'number' && Number.isFinite(v) && v > 0)
      ? Math.min(max, Math.floor(v)) : 0;
  }
  function cleanStateIdList(raw, max) {
    if (!Array.isArray(raw)) return [];
    const out = []; const seen = new Set();
    for (const v of raw) {
      if (out.length >= max) break;
      const id = cleanStateText(v, 120);
      if (!id || seen.has(id)) continue;
      seen.add(id); out.push(id);
    }
    return out;
  }
  function cleanStateCountMap(raw, maxEntries) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    let kept = 0;
    for (const [k, v] of Object.entries(raw)) {
      if (kept >= maxEntries) break;
      const key = cleanStateText(k, 120);
      const count = cleanStateCount(v, 1000000);
      if (!key || !count) continue;
      out[key] = count; kept++;
    }
    return out;
  }
  function sanitizeState(parsed) {
    const base = defaultState();
    const num = (v, def) => (typeof v === 'number' && Number.isFinite(v) ? v : def);
    const ownedWeapons = cleanStateIdList(parsed.ownedWeapons, 100);
    if (!ownedWeapons.length) ownedWeapons.push('bokuto');
    const equippedWeapon = ownedWeapons.includes(parsed.equippedWeapon)
      ? parsed.equippedWeapon : ownedWeapons[0];
    const activeQuests = {};
    if (isPlainObject(parsed.activeQuests)) {
      let kept = 0;
      for (const [qid, q] of Object.entries(parsed.activeQuests)) {
        if (kept >= 128) break;
        const id = cleanStateText(qid, 120);
        if (!id || !isPlainObject(q)) continue;
        const visitedShops = {};
        if (isPlainObject(q.visitedShops)) {
          for (const [shopId, v] of Object.entries(q.visitedShops)) {
            const sid = cleanStateText(shopId, 120);
            if (sid && v) visitedShops[sid] = true;
            if (Object.keys(visitedShops).length >= 64) break;
          }
        }
        // Cycle 588: lessonKeys is the conversation-quest dedupe set.
        // Dropping it here let the same NPC count again after reload.
        const lessonKeys = cleanStateIdList(q.lessonKeys, 128);
        activeQuests[id] = {
          kills: cleanStateCountMap(q.kills, 128),
          lessons: Math.max(cleanStateCount(q.lessons, 100000), lessonKeys.length),
          lessonKeys,
          visitedShops,
          delivered: q.delivered === true,
          deliveryQuizFails: cleanStateCount(q.deliveryQuizFails, 100000),
          lessonQuizFails: cleanStateCount(q.lessonQuizFails, 100000),
          startedAt: cleanStateCount(q.startedAt, Date.now() + 86400000)
        };
        kept++;
      }
    }
    const stamps = {};
    if (isPlainObject(parsed.stamps)) {
      let kept = 0;
      for (const [spotId, v] of Object.entries(parsed.stamps)) {
        if (kept >= 128) break;
        const id = cleanStateText(spotId, 120);
        if (!id || !isPlainObject(v)) continue;
        stamps[id] = {
          first: cleanStateCount(v.first, Date.now() + 86400000) || Date.now(),
          lastDay: typeof v.lastDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.lastDay)
            ? v.lastDay : ''
        };
        kept++;
      }
    }
    const storyFlags = {};
    if (isPlainObject(parsed.storyFlags)) {
      let kept = 0;
      for (const [k, v] of Object.entries(parsed.storyFlags)) {
        if (kept >= 128) break;
        const id = cleanStateText(k, 120);
        if (id && (v === 'best' || v === 'rude' || v === 'plain')) {
          storyFlags[id] = v; kept++;
        }
      }
    }
    const mobDex = {};
    if (isPlainObject(parsed.mobDex)) {
      let kept = 0;
      for (const [k, v] of Object.entries(parsed.mobDex)) {
        if (kept >= 256) break;
        const id = cleanStateText(k, 120);
        if (!id || !isPlainObject(v)) continue;
        mobDex[id] = {
          kills: cleanStateCount(v.kills, 1000000),
          firstAt: typeof v.firstAt === 'number' && Number.isFinite(v.firstAt) && v.firstAt > 0
            ? Math.min(v.firstAt, Date.now() + 86400000) : null,
          ...(v.seeded === true ? { seeded: true } : {})
        };
        kept++;
      }
    }
    const sanitizeElevators = (rawList, maxFl) => {
      const list = Array.isArray(rawList)
        ? [...new Set(rawList
            .map((f) => Math.floor(Number(f)))
            .filter((f) => Number.isFinite(f) && f >= 1 && f <= maxFl))]
        : [];
      if (!list.includes(1)) list.push(1);
      return list.sort((a, b) => a - b);
    };
    const legacyMaxFloor = Math.min(20, cleanStateCount(parsed.maxFloorReached, 20));
    const legacyElevators = sanitizeElevators(parsed.unlockedElevators, 20);
    // Cycle 311: per-dungeon progress with automatic legacy migration
    // (old top-level maxFloorReached / unlockedElevators map to 'shibuya'
    // and stay mirrored back to top-level for full backward compatibility).
    const dungeonProgress = defaultDungeonProgress();
    if (isPlainObject(parsed.dungeonProgress)) {
      let keptDng = 0;
      for (const [dk, dv] of Object.entries(parsed.dungeonProgress)) {
        if (keptDng >= 16) break;
        const id = cleanStateText(dk, 40);
        if (!id || !/^[a-z][a-z0-9_-]{0,39}$/.test(id) || !isPlainObject(dv)) continue;
        const lim = DUNGEON_LIMITS[id] ? DUNGEON_LIMITS[id].maxFloor : 100;
        dungeonProgress[id] = {
          maxFloorReached: Math.min(lim, cleanStateCount(dv.maxFloorReached, lim)),
          unlockedElevators: sanitizeElevators(dv.unlockedElevators, lim),
          bossDefeated: dv.bossDefeated === true
        };
        keptDng++;
      }
    }
    // Merge legacy Shibuya fields so old saves never lose floor or elevator progress.
    const shibuyaProg = dungeonProgress.shibuya || defaultDungeonProgressEntry();
    shibuyaProg.maxFloorReached = Math.max(shibuyaProg.maxFloorReached, legacyMaxFloor);
    shibuyaProg.unlockedElevators = sanitizeElevators(
      shibuyaProg.unlockedElevators.concat(legacyElevators), 20
    );
    dungeonProgress.shibuya = shibuyaProg;
    const unlockedElevators = shibuyaProg.unlockedElevators.slice();
    return {
      ...base,
      version: 2,
      _rev: Sync ? Sync.revOf(parsed) : 0,
      ...(typeof parsed._writer === 'string'
        ? { _writer: cleanStateText(parsed._writer, 120) } : {}),
      ...(typeof parsed._savedAt === 'number' && Number.isFinite(parsed._savedAt)
        ? { _savedAt: parsed._savedAt } : {}),
      inventory: isPlainObject(parsed.inventory)
        ? cleanStateCountMap(parsed.inventory, 256) : { ...base.inventory },
      ownedWeapons,
      equippedWeapon,
      activeQuests,
      completedQuests: cleanStateIdList(parsed.completedQuests, 1000),
      trackedQuestId: cleanStateText(parsed.trackedQuestId, 120) || base.trackedQuestId,
      maxFloorReached: shibuyaProg.maxFloorReached,
      unlockedElevators: unlockedElevators.length ? unlockedElevators : [1],
      dungeonProgress,
      stamps,
      street: {
        postboxDay: typeof (parsed.street && parsed.street.postboxDay) === 'string'
          && /^\d{4}-\d{2}-\d{2}$/.test(parsed.street.postboxDay)
          ? parsed.street.postboxDay : '',
        vendingBuys: cleanStateCount(parsed.street && parsed.street.vendingBuys, 1000000)
      },
      storyFlags,
      endingSeen: parsed.endingSeen === true,
      ngPlus: {
        cycle: cleanStateCount(parsed.ngPlus && parsed.ngPlus.cycle, 1000),
        startedAt: cleanStateCount(parsed.ngPlus && parsed.ngPlus.startedAt,
          Date.now() + 86400000)
      },
      mobDex,
      // Cycle 61: buff shape is sanitized/migrated (legacy single
      // expiresAt -> per-stat expiries); corrupt values drop out.
      activeBuff: normalizeBuff(parsed.activeBuff),
      mobDexSeeded: parsed.mobDexSeeded === true,
      stats: {
        totalKills: cleanStateCount(parsed.stats && parsed.stats.totalKills, 100000000),
        totalGathered: cleanStateCount(parsed.stats && parsed.stats.totalGathered, 100000000),
        floorsCleared: Math.min(20, cleanStateCount(parsed.stats && parsed.stats.floorsCleared, 20))
      }
    };
  }

  function loadState() {
    pruneCorruptBackups();
    let raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        return sanitizeState(parseStoredObject(raw));
      } catch (e) {
        try {
          const bak = localStorage.getItem(STORAGE_KEY + '_bak');
          if (bak) {
            const recovered = sanitizeState(parseStoredObject(bak));
            notifyStorageRecovered('모험 저장 데이터가 손상돼 백업으로 복구했어요.');
            return recovered;
          }
        } catch (e2) { /* backup unusable too; quarantine below */ }
        pruneCorruptBackups(0); // cycle 66: free quota before copying
        try {
          localStorage.setItem(STORAGE_KEY + '_corrupt_' + Date.now(), raw);
        } catch (e3) { /* storage unavailable */ }
        notifyStorageRecovered('모험 저장 데이터를 읽지 못해 원본을 보관하고 새로 시작했어요.');
        return defaultState();
      }
    }
    try {
      const bak = localStorage.getItem(STORAGE_KEY + '_bak');
      if (bak) {
        const recovered = sanitizeState(parseStoredObject(bak));
        notifyStorageRecovered('모험 저장 데이터가 손상돼 백업으로 복구했어요.');
        return recovered;
      }
    } catch (e) { /* no usable backup; first run */ }
    return defaultState();
  }

  const state = loadState();
  // Cycle 50: snapshot this tab last synced with disk (see save-sync.js).
  const tabId = Sync ? Sync.newTabId() : 'tab-local';
  let baseRev = Sync ? Sync.revOf(state) : 0;
  let baseSnapshot = Sync ? Sync.clone(state) : null;
  let mergeNoticeShown = false;
  function stripSaveMeta(obj) {
    const c = Sync.clone(obj) || {};
    delete c._rev; delete c._writer; delete c._savedAt;
    return c;
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
  } catch (e) { /* best effort only */ }

  let saveFailureNotified = false;
  // Cycle 43: same debounced-write treatment as study-engine's
  // saveProfile (400ms trailing, 2s max-wait, flush on hide/unload
  // and before save export). kotoba:rpg-updated still fires
  // promptly, coalesced to one dispatch per microtask burst.
  // _bak handling and the cycle-37 failure toast run at flush.
  const SAVE_DEBOUNCE_MS = 400;
  const SAVE_MAX_WAIT_MS = 2000;
  let saveTimer = 0;
  let saveDirty = false;
  let saveDirtySince = 0;
  let rpgEventQueued = false;
  function writeStateNow() {
    state.version = 2;
    try {
      const prev = localStorage.getItem(STORAGE_KEY);
      let prevObj = null;
      if (prev) {
        try { prevObj = parseStoredObject(prev); } catch (e) { prevObj = null; }
      }
      // Cycle 50: another tab/PWA wrote since our base snapshot —
      // merge 3-way instead of last-writer-wins (see study-engine).
      if (Sync && prevObj && baseSnapshot) {
        const remote = sanitizeState(Sync.clone(prevObj));
        if (!Sync.deepEqual(stripSaveMeta(remote), stripSaveMeta(baseSnapshot))) {
          const merged = sanitizeState(Sync.merge3(baseSnapshot, state, remote));
          Sync.replaceInPlace(state, merged);
          if (!rpgEventQueued) {
            rpgEventQueued = true;
            const dispatch = () => {
              rpgEventQueued = false;
              window.dispatchEvent(new CustomEvent('kotoba:rpg-updated', { detail: state }));
            };
            if (typeof queueMicrotask === 'function') queueMicrotask(dispatch);
            else dispatch();
          }
          if (!mergeNoticeShown) {
            mergeNoticeShown = true;
            notifyStorageRecovered('다른 탭에서 저장된 모험 기록과 이 탭의 기록을 합쳤어요.');
          }
        }
      }
      state._rev = Math.max(baseRev, Sync && prevObj ? Sync.revOf(prevObj) : 0) + 1;
      state._writer = tabId;
      state._savedAt = Date.now();
      const raw = JSON.stringify(state);
      // Cycle 66: main-first quota-resilient write (see save-sync).
      const result = Sync && Sync.writeWithBackup
        ? Sync.writeWithBackup(localStorage, STORAGE_KEY, raw, prev, !!prevObj)
        : (() => {
            try { localStorage.setItem(STORAGE_KEY, raw); return { ok: true }; }
            catch (e) { return { ok: false }; }
          })();
      if (!result.ok) throw new Error('save write failed');
      saveFailureNotified = false;
      baseRev = state._rev;
      if (Sync) baseSnapshot = Sync.clone(state);
      return true;
    } catch (e) {
      // Cycle 37: surface save failure once per session instead of
      // silently dropping adventure progress.
      if (!saveFailureNotified) {
        saveFailureNotified = true;
        notifyStorageRecovered('모험 기록 저장에 실패했어요. 브라우저 저장 공간이 가득 찼을 수 있어요 — 설정에서 저장 파일을 내보내 백업해 주세요.');
      }
      return false;
    }
  }
  function flushSave() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; }
    if (!saveDirty) return false;
    // Cycle 66: keep dirty + retry on failure (see study-engine).
    if (writeStateNow()) {
      saveDirty = false;
      saveDirtySince = 0;
      return true;
    }
    saveTimer = setTimeout(() => { saveTimer = 0; flushSave(); }, 30000);
    return false;
  }
  // Save import overwrites localStorage then reloads; a pending
  // write must not clobber the imported state (see study-engine).
  function cancelPendingSave() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; }
    saveDirty = false;
    saveDirtySince = 0;
  }
  function save() {
    state.version = 2;
    const now = Date.now();
    if (!saveDirty) saveDirtySince = now;
    saveDirty = true;
    if (saveTimer) clearTimeout(saveTimer);
    const delay = Math.max(0, Math.min(SAVE_DEBOUNCE_MS, SAVE_MAX_WAIT_MS - (now - saveDirtySince)));
    saveTimer = setTimeout(() => { saveTimer = 0; flushSave(); }, delay);
    if (!rpgEventQueued) {
      rpgEventQueued = true;
      const dispatch = () => {
        rpgEventQueued = false;
        window.dispatchEvent(new CustomEvent('kotoba:rpg-updated', { detail: state }));
      };
      if (typeof queueMicrotask === 'function') queueMicrotask(dispatch);
      else dispatch();
    }
  }
  try {
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushSave();
      });
    }
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('pagehide', flushSave);
      window.addEventListener('beforeunload', flushSave);
      // Cycle 50: adopt another tab's save live when clean; merge on
      // flush when this tab has unsaved divergence.
      window.addEventListener('storage', (e) => {
        if (!Sync || !e || e.key !== STORAGE_KEY || !e.newValue) return;
        let remote;
        try { remote = sanitizeState(parseStoredObject(e.newValue)); }
        catch (err) { return; }
        if (remote._writer === tabId) return;
        if (saveDirty || !baseSnapshot
          || !Sync.deepEqual(stripSaveMeta(state), stripSaveMeta(baseSnapshot))) {
          save();
          return;
        }
        Sync.replaceInPlace(state, remote);
        baseRev = Sync.revOf(remote);
        baseSnapshot = Sync.clone(state);
        window.dispatchEvent(new CustomEvent('kotoba:rpg-updated', { detail: state }));
      });
    }
  } catch (e) { /* flush hooks are best-effort */ }

  // --- CYCLE 12 REPEAT-FARM DECAY (profile.farmLog, date-scoped) ---
  // Same floor revisited today: mob/breakable/chest yen x0.4. Chest pays
  // out once per floor per day. Repeat side quests decay the same way.
  // The log lives on the study profile so it survives with the save;
  // a missing/corrupt log is rebuilt empty (migration-safe).
  let farmFallback = { dateStr: '', floors: {}, chests: {}, sideQuests: {}, outskirts: {}, rareFloors: {}, bosses: {}, events: {}, rooms: {} };
  function farmTodayStr() {
    // Cycle 127: KST date, same rule as study-engine toDateStr and
    // daily-share todayStr. The device-local date reset farm decay
    // at a different midnight than daily quests / daily words for
    // anyone outside KST, so guides read today's log as stale.
    const shifted = new Date(Date.now() + 9 * 60 * 60 * 1000);
    const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
    const day = String(shifted.getUTCDate()).padStart(2, '0');
    return `${shifted.getUTCFullYear()}-${m}-${day}`;
  }
  function farmLog() {
    const Study = window.KotobaStudy;
    let log = Study && Study.profile ? Study.profile.farmLog : farmFallback;
    if (!log || typeof log !== 'object' || Array.isArray(log)) {
      log = { dateStr: '', floors: {}, chests: {}, sideQuests: {}, outskirts: {}, rareFloors: {}, bosses: {}, events: {}, rooms: {}, quizFails: {} };
      if (Study && Study.profile) Study.profile.farmLog = log; else farmFallback = log;
    }
    ['floors', 'chests', 'sideQuests', 'outskirts', 'rareFloors', 'bosses', 'events', 'rooms', 'quizFails'].forEach((k) => {
      if (!log[k] || typeof log[k] !== 'object' || Array.isArray(log[k])) log[k] = {};
    });
    const today = farmTodayStr();
    if (log.dateStr !== today) {
      log.dateStr = today;
      log.floors = {}; log.chests = {}; log.sideQuests = {}; log.outskirts = {}; log.rareFloors = {}; log.bosses = {}; log.events = {}; log.rooms = {}; log.quizFails = {};
      if (Study && Study.saveProfile) Study.saveProfile();
    }
    return log;
  }
  function farmFloorKey(floor, dungeonId) {
    const f = String(Math.max(1, Number(floor) || 1));
    const dId = normalizeDungeonKey(dungeonId);
    return dId === 'shibuya' ? f : `${dId}:${f}`;
  }
  // Call once per dungeon floor entry; returns today's visit count (1-based).
  function noteFloorVisit(floor, dungeonId) {
    const log = farmLog();
    const key = farmFloorKey(floor, dungeonId);
    log.floors[key] = (Number(log.floors[key]) || 0) + 1;
    if (window.KotobaStudy && window.KotobaStudy.saveProfile) window.KotobaStudy.saveProfile();
    return log.floors[key];
  }
  // Cycle 620: the decayed tier itself was uncapped -- re-entering
  // the same floor paid x0.4 yen/XP forever, and outskirts species
  // paid x0.4 (gather nodes even kept paying 1 item) on every
  // respawn loop. Like cycles 612-619: full, then a capped number
  // of decayed repeats, then nothing (kills/gathers still count
  // for quest progress and the codex).
  const DUNGEON_FLOOR_DECAY_VISITS = 4;
  function farmMultForVisits(visits) {
    const mult = (D && D.BALANCE && D.BALANCE.REPEAT_FARM_MULT) || 0.4;
    const v = Math.max(0, Number(visits) || 0);
    if (v <= 1) return 1;
    return v <= 1 + DUNGEON_FLOOR_DECAY_VISITS ? mult : 0;
  }
  // Cycle 622: chest/shrine/room-clear are once-per-floor-per-day
  // claims, but only chest yen obeyed the floor-revisit farmMult --
  // chest XP/stamps/items and shrine/room yen/XP paid in full on an
  // exhausted floor, contradicting the guide ("nothing past the
  // cap"). Scale every currency surface by the same mult; stamps
  // and bonus items are full-tier only, like boss repeats.
  function scaleFloorReward(reward, mult) {
    const m = mult == null ? 1 : Math.min(1, Math.max(0, Number(mult) || 0));
    const r = reward || {};
    return {
      yen: Math.round((Number(r.yen) || 0) * m),
      xp: Math.round((Number(r.xp) || 0) * m),
      stamps: m >= 1 ? (Number(r.stamps) || 0) : 0,
      mult: m,
      tier: m >= 1 ? 'full' : m > 0 ? 'decay' : 'none'
    };
  }
  function chestItemPlan(special, mult) {
    const m = mult == null ? 1 : Math.min(1, Math.max(0, Number(mult) || 0));
    if (m <= 0) return { mainQty: 0, bonusQty: 0 };
    if (m < 1) return { mainQty: 1, bonusQty: 0 };
    return { mainQty: special ? 3 : 1, bonusQty: special ? 1 : 0 };
  }
  // Cycle 42: outskirts mobs/nodes respawn in 22/28s at fixed spots
  // with no decay, so one loop farmed full yen/XP/drops forever.
  // Per species/item: first 5 kills/gathers today pay full, repeats
  // decay like dungeon revisits. Quest progress still counts.
  const OUTSKIRTS_FULL_PER_DAY = 5;
  const OUTSKIRTS_DECAY_PER_DAY = 5;
  function noteOutskirtsFarm(kind, id) {
    const log = farmLog();
    const key = kind + ':' + String(id || 'unknown');
    log.outskirts[key] = (Number(log.outskirts[key]) || 0) + 1;
    if (window.KotobaStudy && window.KotobaStudy.saveProfile) window.KotobaStudy.saveProfile();
    const count = log.outskirts[key];
    if (count <= OUTSKIRTS_FULL_PER_DAY) return 1;
    return count <= OUTSKIRTS_FULL_PER_DAY + OUTSKIRTS_DECAY_PER_DAY
      ? farmMultForVisits(2) : 0;
  }
  // Cycle 42: rare mob (golden/wisp) was a per-visit roll, so
  // exit/re-enter rerolled until it spawned. One spawn chance per
  // floor per day; the roll itself is date+floor seeded in dungeon.
  function claimRareFloor(floor, dungeonId) {
    const log = farmLog();
    const key = farmFloorKey(floor, dungeonId);
    if (log.rareFloors[key]) return false;
    log.rareFloors[key] = 1;
    if (window.KotobaStudy && window.KotobaStudy.saveProfile) window.KotobaStudy.saveProfile();
    return true;
  }
  function isChestClaimedToday(floor, dungeonId) {
    return !!farmLog().chests[farmFloorKey(floor, dungeonId)];
  }
  function noteChestOpened(floor, dungeonId) {
    const log = farmLog();
    log.chests[farmFloorKey(floor, dungeonId)] = 1;
    if (window.KotobaStudy && window.KotobaStudy.saveProfile) window.KotobaStudy.saveProfile();
  }
  // Cycle 608: chest quiz can be queued twice (double-tap while the
  // lazy UI loads, or a second tap while the first quiz defers
  // behind an open dialog, cycle 604). noteChestOpened alone just
  // re-set the flag, so the second queued success paid again.
  // Claim atomically before paying, like claimEventShrine.
  function claimChest(floor, dungeonId) {
    const log = farmLog();
    const key = farmFloorKey(floor, dungeonId);
    if (log.chests[key]) return false;
    log.chests[key] = 1;
    if (window.KotobaStudy && window.KotobaStudy.saveProfile) window.KotobaStudy.saveProfile();
    return true;
  }
  // Cycle 350 (G9): dungeon boss clear rewards paid in full on every
  // kill, so elevator-to-boss-floor repeat kills farmed yen/items
  // forever. First clear of the day pays full; repeats decay like
  // other repeat farming and drop stamps/items.
  // Cycle 618: the decayed tier itself was uncapped -- village final
  // bosses still paid x0.4 (up to ~¥2,200 + 92 XP) on every repeat
  // kill, the same farm the cycle-617 cap closed for the world boss.
  // Decay now pays for DUNGEON_BOSS_DECAY_PER_DAY repeats per
  // dungeon+floor, then nothing (kills still count for progress).
  const DUNGEON_BOSS_DECAY_PER_DAY = 2;
  function bossRewardDecision(killsToday) {
    const kills = Math.max(0, Number(killsToday) || 0);
    const first = kills === 0;
    const decayed = !first && kills <= DUNGEON_BOSS_DECAY_PER_DAY;
    return { firstToday: first, tier: first ? 'full' : decayed ? 'decay' : 'none',
      mult: first ? 1 : decayed ? farmMultForVisits(2) : 0,
      stamps: first, items: first };
  }
  function claimBossReward(dungeonId, floor) {
    const log = farmLog();
    const key = farmFloorKey(floor, dungeonId);
    const decision = bossRewardDecision(log.bosses[key]);
    log.bosses[key] = (Number(log.bosses[key]) || 0) + 1;
    if (window.KotobaStudy && window.KotobaStudy.saveProfile) window.KotobaStudy.saveProfile();
    return decision;
  }
  // Cycle 358 (G9): dungeon event-room shrine pays once per floor per
  // day, like the chest, so exit/re-enter cannot farm the blessing.
  function eventShrineReward(floor, mult) {
    const f = Math.max(1, Number(floor) || 1);
    // Heal is the blessing itself (once/day claim); yen/XP decay.
    return { ...scaleFloorReward({ yen: 600 + f * 120, xp: 15 }, mult), healPct: 0.3 };
  }
  function isEventShrineClaimedToday(floor, dungeonId) {
    return !!farmLog().events[farmFloorKey(floor, dungeonId)];
  }
  function claimEventShrine(floor, dungeonId) {
    const log = farmLog();
    const key = farmFloorKey(floor, dungeonId);
    if (log.events[key]) return false;
    log.events[key] = 1;
    if (window.KotobaStudy && window.KotobaStudy.saveProfile) window.KotobaStudy.saveProfile();
    return true;
  }
  // Cycle 662: chest/shrine quizzes are one question with the
  // answer revealed on a miss, and a failed attempt could be
  // retried immediately with a rerolled question until a guess
  // landed -- then paid the full once-per-day reward. Record
  // today's failed attempts per target; a success after any
  // failure pays at the decayed repeat rate (like cycles
  // 656-661), while a first-try success stays full. The claim
  // itself (once per floor per day) is unchanged.
  function dungeonQuizFailKey(kind, floor, dungeonId) {
    return String(kind || 'chest') + ':' + farmFloorKey(floor, dungeonId);
  }
  function noteDungeonQuizFail(kind, floor, dungeonId) {
    const log = farmLog();
    const key = dungeonQuizFailKey(kind, floor, dungeonId);
    log.quizFails[key] = (Number(log.quizFails[key]) || 0) + 1;
    if (window.KotobaStudy && window.KotobaStudy.saveProfile) window.KotobaStudy.saveProfile();
    return log.quizFails[key];
  }
  function dungeonQuizFailCount(kind, floor, dungeonId) {
    return Number(farmLog().quizFails[dungeonQuizFailKey(kind, floor, dungeonId)]) || 0;
  }
  function dungeonQuizRetryMult(fails) {
    return (Number(fails) || 0) > 0 ? farmMultForVisits(2) : 1;
  }
  // Cycle 360 (G9): room-clear reward pays once per room per floor
  // per day, like the chest/shrine, so exit/re-enter cannot farm it.
  function roomClearReward(floor, mobCount, mult) {
    const f = Math.max(1, Number(floor) || 1);
    const n = Math.max(1, Number(mobCount) || 1);
    return scaleFloorReward({ yen: (120 + f * 25) * n, xp: 4 * n }, mult);
  }
  function claimRoomClear(floor, dungeonId, roomId) {
    const log = farmLog();
    const key = farmFloorKey(floor, dungeonId) + ':' + String(roomId);
    if (log.rooms[key]) return false;
    log.rooms[key] = 1;
    if (window.KotobaStudy && window.KotobaStudy.saveProfile) window.KotobaStudy.saveProfile();
    return true;
  }
  // Cycle 619: same-day side-quest repeats decayed x0.4 forever, so
  // the easiest repeatable quest (visit a shop / two conversations)
  // farmed ~¥600-820 + XP + purification +2 on every loop. Like the
  // dungeon-boss cap (cycle 618): first completion of the day pays
  // full, SIDE_QUEST_DECAY_PER_DAY repeats pay decayed, then nothing
  // (completion/progress still count), per quest.
  const SIDE_QUEST_DECAY_PER_DAY = 2;
  function sideQuestRewardDecision(doneToday) {
    const done = Math.max(0, Number(doneToday) || 0);
    const first = done === 0;
    const decayed = !first && done <= SIDE_QUEST_DECAY_PER_DAY;
    return { firstToday: first, tier: first ? 'full' : decayed ? 'decay' : 'none',
      mult: first ? 1 : decayed ? farmMultForVisits(2) : 0,
      stamps: first, items: first };
  }
  // Claims the reward tier for completing this quest now and records it.
  function claimSideQuestReward(def) {
    if (!def || def.chain !== 'side') return sideQuestRewardDecision(0);
    const log = farmLog();
    const done = Number(log.sideQuests[def.id]) || 0;
    const decision = sideQuestRewardDecision(done);
    log.sideQuests[def.id] = done + 1;
    if (window.KotobaStudy && window.KotobaStudy.saveProfile) window.KotobaStudy.saveProfile();
    return decision;
  }
  // Cycle 663: delivery quizzes reveal the answer on a miss and
  // could be retried by leaving/re-entering the shop until the
  // known answer landed -- then completeQuest paid the full
  // quest reward (main delivery included). Record failed
  // attempts on the active quest itself (survives reload and
  // day change; a fresh accept starts clean) and downgrade a
  // full-tier completion after any failure to the decayed tier,
  // like cycles 656-662. Closing the quiz unanswered is not a
  // failure. Progress/completion are unchanged.
  function noteDeliveryQuizFail(qid) {
    const qState = state.activeQuests[qid];
    if (!qState) return 0;
    qState.deliveryQuizFails = (Number(qState.deliveryQuizFails) || 0) + 1;
    save();
    return qState.deliveryQuizFails;
  }
  function deliveryQuizFailCount(qid) {
    const qState = state.activeQuests[qid];
    return qState ? (Number(qState.deliveryQuizFails) || 0) : 0;
  }
  function deliveryQuizRewardDecision(baseDecision, fails) {
    if (!baseDecision || baseDecision.tier !== 'full' || !(Number(fails) > 0)) {
      return baseDecision;
    }
    return { ...baseDecision, firstToday: false, tier: 'decay',
      mult: farmMultForVisits(2), stamps: false, items: false,
      deliveryRetry: true };
  }
  // Cycle 665: conversation (decode) quests count lesson
  // completions, and a lesson completed after a revealed-answer
  // retry paid its own reward decayed (cycles 656/664) -- but the
  // quest itself still paid full (s4 ¥1,520 + 3 stamps + item,
  // repeatable Okinawa ¥1,800 + 3 stamps). Record the wrong count
  // of each counted lesson on the active quest (survives reload
  // and day change; a fresh accept starts clean) and downgrade a
  // full-tier completion the same way as delivery. Repeat
  // completions of already-finished lessons still count with no
  // penalty (cycle 553 keeps the repeatable quest possible);
  // progress/completion are unchanged.
  function lessonQuestQuizFailCount(qid) {
    const qState = state.activeQuests[qid];
    return qState ? (Number(qState.lessonQuizFails) || 0) : 0;
  }
  function lessonQuizRewardDecision(baseDecision, fails) {
    if (!baseDecision || baseDecision.tier !== 'full' || !(Number(fails) > 0)) {
      return baseDecision;
    }
    return { ...baseDecision, firstToday: false, tier: 'decay',
      mult: farmMultForVisits(2), stamps: false, items: false,
      lessonRetry: true };
  }

  // --- INVENTORY ---
  function getItemCount(itemId) {
    return Math.max(0, Number(state.inventory[itemId]) || 0);
  }

  function addItem(itemId, qty) {
    const n = Math.max(1, Number(qty) || 1);
    if (!D || !D.ITEMS[itemId]) return 0;
    state.inventory[itemId] = getItemCount(itemId) + n;
    save();
    return state.inventory[itemId];
  }

  function removeItem(itemId, qty) {
    const n = Math.max(1, Number(qty) || 1);
    const cur = getItemCount(itemId);
    if (cur < n) return false;
    state.inventory[itemId] = cur - n;
    if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
    save();
    return true;
  }

  function getInventoryList(categoryFilter) {
    if (!D) return [];
    return Object.keys(state.inventory)
      .filter((id) => state.inventory[id] > 0 && D.ITEMS[id])
      .map((id) => ({ ...D.ITEMS[id], count: state.inventory[id] }))
      .filter((it) => !categoryFilter || it.category === categoryFilter);
  }

  // Cycle 590: is a candidate buff already covered by the active
  // buff, per mergeBuff semantics? A stronger active stat discards
  // the candidate outright (its duration never extends the stronger
  // stat), an equal stat only helps when it outlasts the active one
  // (1s tolerance, as in the cycle-585 meal guard), and a stronger
  // candidate always helps. No candidate buff = nothing to gain.
  function isBuffCovered(atkPct, dropPct, durationSec) {
    const candAtk = Math.max(0, Number(atkPct) || 0);
    const candDrop = Math.max(0, Number(dropPct) || 0);
    if (!candAtk && !candDrop) return true;
    const cur = getActiveBuff();
    if (!cur) return false;
    const needMs = Math.max(0, Number(durationSec) || 0) * 1000;
    const covered = (cand, curPct, expiresAt) => !cand
      || curPct > cand
      || (curPct === cand && expiresAt - buffStatNow(expiresAt) >= needMs - 1000);
    return covered(candAtk, cur.atkPct || 0, cur.atkExpiresAt || 0)
      && covered(candDrop, cur.dropPct || 0, cur.dropExpiresAt || 0);
  }

  function canUseConsumable(itemId, hp, maxHp, opts) {
    if (!D || !D.ITEMS[itemId]) return { ok: false, reason: 'missing', msg: '아이템을 찾을 수 없습니다.' };
    const it = D.ITEMS[itemId];
    if (it.category !== 'consumable') return { ok: false, reason: 'not_consumable', msg: '소비 아이템이 아닙니다.' };
    const count = getItemCount(itemId);
    if (count <= 0) return { ok: false, reason: 'empty', msg: `${it.nameKo}이(가) 부족합니다.` };
    // Cycle 424: return charm only works inside a dungeon; never
    // consume it on the surface by misclick.
    if (it.effect === 'dungeon_return' && !(opts && opts.inDungeon)) {
      return { ok: false, reason: 'not_in_dungeon', msg: '귀환의 부적은 던전 안에서만 사용할 수 있어요.' };
    }
    const hasBuff = !!(it.buffAtkPct || it.buffDropPct);
    const hasHpBounds = typeof hp === 'number' && typeof maxHp === 'number' && maxHp > 0;
    // Cycle 584: every heal consumable also restores SP (dash/ougi
    // fuel), but the guard only looked at HP -- at full HP with SP
    // drained the bag said "HP 가득" and quick potion refused, while
    // the HUD onigiri (which checks both gauges) worked. Block only
    // when neither gauge can benefit. SP bounds unknown (legacy
    // callers) keeps the old HP-only behaviour.
    const sp = opts && typeof opts.sp === 'number' ? opts.sp : null;
    const maxSp = opts && typeof opts.maxSp === 'number' && opts.maxSp > 0 ? opts.maxSp : null;
    const spBenefit = (it.healSp || 0) > 0 && sp !== null && maxSp !== null && sp < maxSp;
    if (hasHpBounds && hp >= maxHp && (it.healHp || 0) > 0 && !hasBuff && !spBenefit) {
      return { ok: false, reason: 'hp_full',
        msg: sp !== null ? 'HP와 SP가 이미 가득해요.' : 'HP가 이미 가득해요.' };
    }
    // Cycle 590: buff items bypassed the full-gauge guard entirely,
    // so at full HP+SP with an equal/stronger buff already running
    // (mergeBuff keeps the stronger stat and discards the item's)
    // using one consumed it for zero benefit. Block only when both
    // gauges are known to gain nothing (unknown SP keeps legacy
    // behaviour) and the buff is covered; any heal/buff gain allows.
    const hpNoBenefit = !(it.healHp > 0) || (hasHpBounds && hp >= maxHp);
    const spNoBenefit = !(it.healSp > 0) || (sp !== null && maxSp !== null && sp >= maxSp);
    if (hasBuff && hpNoBenefit && spNoBenefit
      && isBuffCovered(it.buffAtkPct, it.buffDropPct, it.buffDurationSec)) {
      return { ok: false, reason: 'buff_no_benefit',
        msg: 'HP·SP 가득 · 더 강한 버프가 이미 있어요. 지금 써도 효과가 없어요.' };
    }
    return { ok: true, reason: 'ok', count, hasBuff };
  }

  // Cycle 553: items an active quest still needs are protected from
  // automatic consumption -- quick potion / pet snack silently ate
  // the strawberries a gather quest was counting. Cycle 591: the
  // reserve is the summed objective count across active quests
  // (item + deliver), and every sink that could regress a quest --
  // quick potion, selling, crafting, forging -- may only spend the
  // surplus above it. Manual bag use stays the player's choice.
  function getQuestReservedCount(itemId) {
    if (!D || !itemId) return 0;
    let reserved = 0;
    for (const qid of Object.keys(state.activeQuests)) {
      const def = getQuestDef(qid);
      if (!def) continue;
      for (const o of def.objectives) {
        if ((o.kind === 'item' || o.kind === 'deliver') && o.itemId === itemId) {
          reserved += Math.max(1, Number(o.count) || 1);
        }
      }
    }
    return reserved;
  }
  function questProtectedItemIds() {
    const ids = new Set();
    if (!D) return ids;
    for (const qid of Object.keys(state.activeQuests)) {
      const def = getQuestDef(qid);
      if (!def) continue;
      for (const o of def.objectives) {
        if ((o.kind === 'item' || o.kind === 'deliver') && o.itemId
          && getItemCount(o.itemId) <= getQuestReservedCount(o.itemId)) ids.add(o.itemId);
      }
    }
    return ids;
  }

  function getFieldHealingItems(opts) {
    const o = opts || {};
    const hp = typeof o.hp === 'number' ? o.hp : null;
    const maxHp = typeof o.maxHp === 'number' ? o.maxHp : null;
    const sp = typeof o.sp === 'number' ? o.sp : null;
    const maxSp = typeof o.maxSp === 'number' ? o.maxSp : null;
    const prot = questProtectedItemIds();
    return getInventoryList('consumable')
      .filter((it) => (it.healHp || 0) > 0 && it.count > 0)
      .map((it) => {
        const check = canUseConsumable(it.id, hp, maxHp, { sp, maxSp });
        return {
          ...it,
          hasBuff: !!(it.buffAtkPct || it.buffDropPct),
          usable: check.ok,
          questProtected: prot.has(it.id),
          questReserved: getQuestReservedCount(it.id),
          disabledReason: check.ok ? null : check.reason
        };
      })
      .sort((a, b) => {
        return ((a.usable ? 0 : 1) - (b.usable ? 0 : 1))
          || ((a.questProtected ? 1 : 0) - (b.questProtected ? 1 : 0))
          || (a.hasBuff ? 1 : 0) - (b.hasBuff ? 1 : 0)
          || (a.price || 0) - (b.price || 0);
      });
  }

  function useConsumable(itemId, opts) {
    const o = opts || {};
    const check = canUseConsumable(itemId, o.hp, o.maxHp, o);
    if (!check.ok) return { ok: false, reason: check.reason, msg: check.msg };
    const it = D.ITEMS[itemId];
    removeItem(itemId, 1);
    let buffNote = '';
    if ((it.buffAtkPct || it.buffDropPct) && it.buffDurationSec) {
      buffNote = applyBuff(it.nameKo, it.buffAtkPct || 0, it.buffDropPct || 0, it.buffDurationSec).note;
    }
    const healHp = it.healHp || 0;
    const healSp = it.healSp || 0;
    const healedHp = (typeof o.hp === 'number' && typeof o.maxHp === 'number' && o.maxHp > 0)
      ? Math.max(0, Math.min(o.maxHp, o.hp + healHp) - o.hp)
      : healHp;
    const healedSp = (typeof o.sp === 'number' && typeof o.maxSp === 'number' && o.maxSp > 0)
      ? Math.max(0, Math.min(o.maxSp, o.sp + healSp) - o.sp)
      : healSp;
    return {
      ok: true,
      item: it,
      effect: it.effect || null,
      healHp,
      healSp,
      healedHp,
      healedSp,
      remaining: getItemCount(itemId),
      // Cycle 584: report the clamped amounts actually restored
      // (HP +0 at full HP used to read "HP +45"), SP included.
      msg: `${it.nameJa}(${it.nameKo}) 사용! ${it.effect === 'dungeon_return' ? '지상 입구로 귀환합니다!' : ''}${healedHp ? `HP +${healedHp}` : ''}${healedSp ? `${healedHp ? ' · ' : ''}SP +${healedSp}` : ''}${it.buffAtkPct ? ` · 공격력 +${it.buffAtkPct}%` : ''}${it.buffDropPct ? ` · 드롭률 +${it.buffDropPct}%` : ''}${buffNote}`
    };
  }

  function requireShopCategory(category) {
    if (window.KotobaStudy && typeof window.KotobaStudy.requireShopCategory === 'function') {
      return window.KotobaStudy.requireShopCategory(category);
    }
    return { ok: false, reason: 'shop_required', category, msg: '해당 상점에 방문해야 이용할 수 있어요.' };
  }

  function sellMaterial(itemId, qty) {
    const gate = requireShopCategory('items');
    if (!gate.ok) return gate;
    if (!D || !D.ITEMS[itemId]) return { ok: false, msg: '판매할 수 없는 아이템입니다.' };
    const it = D.ITEMS[itemId];
    if (it.category !== 'material' || !it.price) return { ok: false, msg: '재료 아이템만 판매할 수 있습니다.' };
    const have = getItemCount(itemId);
    const reserved = getQuestReservedCount(itemId);
    const sellable = Math.max(0, have - reserved);
    if (sellable <= 0) {
      return { ok: false, reason: reserved > 0 ? 'quest_reserved' : 'empty',
        msg: reserved > 0
          ? `퀘스트에 필요한 ${it.nameKo} ${reserved}개는 팔 수 없어요.`
          : '보유 수량이 부족합니다.' };
    }
    const n = Math.min(sellable, Math.max(1, Math.floor(Number(qty) || 1)));
    removeItem(itemId, n);
    const sellRatio = (D.BALANCE && D.BALANCE.SELL_RATIO) || 0.35;
    const totalYen = Math.round(it.price * sellRatio) * n;
    if (window.KotobaStudy) {
      window.KotobaStudy.profile.yen += totalYen;
      window.KotobaStudy.saveProfile();
    }
    return { ok: true, yen: totalYen, sold: n, questReserved: reserved, msg: `${it.nameJa} ×${n} 판매 완료! (+¥${totalYen.toLocaleString()})${reserved > 0 ? ` · 퀘스트용 ${reserved}개는 남겨뒀어요` : ''}` };
  }

  function getSellPrice(itemId) {
    const it = D && D.ITEMS[itemId];
    if (!it || !it.price) return 0;
    const sellRatio = (D.BALANCE && D.BALANCE.SELL_RATIO) || 0.35;
    return Math.round(it.price * sellRatio);
  }

  // --- SHOP SERVICES & WEAPON FORGE ---
  function buyShopItem(itemId, qty) {
    const gate = requireShopCategory('items');
    if (!gate.ok) return gate;
    if (!D || !D.ITEMS[itemId] || !window.KotobaStudy) return { ok: false, msg: '구매 불가' };
    const it = D.ITEMS[itemId];
    // Cycle 585: quantity purchase (x5 in shop UI); clamp to a
    // sane integer so fractional/huge qty can't mint items.
    const n = Math.min(99, Math.max(1, Math.floor(Number(qty) || 1)));
    const cost = it.price * n;
    if (window.KotobaStudy.profile.yen < cost) {
      return { ok: false, msg: `¥${cost.toLocaleString()}이 필요합니다.` };
    }
    window.KotobaStudy.profile.yen -= cost;
    window.KotobaStudy.saveProfile();
    addItem(itemId, n);
    return { ok: true, msg: `${it.nameJa}(${it.nameKo}) ×${n} 구매 완료!` };
  }

  function buyRamenBuff(shopId, opts) {
    const gate = requireShopCategory('ramen');
    if (!gate.ok) return gate;
    if (!D || !window.KotobaStudy) return { ok: false, msg: '이용 불가' };
    const sessShopId = shopId || (gate.session && gate.session.shopId) || 'shop_ramen';
    const svc = (D.SHOP_SERVICES && D.SHOP_SERVICES[sessShopId]) || D.SHOP_SERVICES.shop_ramen;
    // Cycle 585: at full HP, a meal whose buff is already covered
    // (both stats >=, remaining >= duration) buys nothing -- refuse
    // before charging, like the cycle-584 vending guard. Without
    // HP info (legacy callers/tests) behavior is unchanged.
    const o = opts || {};
    // Cycle 696: the meal also refills SP (healPlayer(999, 999) in
    // the shop UI), but the no-benefit guard only looked at HP --
    // at full HP with SP drained and a covered buff it refused a
    // meal that would have restored SP, claiming no effect.
    // Unknown SP (legacy callers/tests) keeps the HP-only guard.
    const spKnown = typeof o.sp === 'number' && typeof o.maxSp === 'number' && o.maxSp > 0;
    const spNoBenefit = !spKnown || o.sp >= o.maxSp;
    if (typeof o.hp === 'number' && typeof o.maxHp === 'number' && o.maxHp > 0 && o.hp >= o.maxHp && spNoBenefit) {
      // Cycle 590: shared isBuffCovered -- a stronger active stat
      // discards the meal buff even when it expires soon, so the
      // old remaining>=duration test let that meal charge for
      // nothing at full HP.
      if (isBuffCovered(svc.atkPct, svc.dropPct, svc.durationSec || 300)) {
        return { ok: false, reason: 'meal_no_benefit', msg: spKnown
          ? 'HP·SP 가득 · 더 강한 버프가 이미 있어요. 지금 먹어도 효과가 없어요.'
          : 'HP 가득 · 더 강한 버프가 이미 있어요. 지금 먹어도 효과가 없어요.' };
      }
    }
    if (window.KotobaStudy.profile.yen < svc.price) {
      return { ok: false, msg: `${svc.title || '식사'}에 ¥${svc.price.toLocaleString()}이 필요합니다.` };
    }
    window.KotobaStudy.profile.yen -= svc.price;
    window.KotobaStudy.saveProfile();
    const buffNote = applyBuff(svc.buffName, svc.atkPct, svc.dropPct, svc.durationSec).note;
    const prefix = svc.msgPrefix || '一蘭 라멘 완식!';
    return { ok: true, fullHeal: true, meal: { shopId: sessShopId, price: svc.price, atkPct: svc.atkPct, dropPct: svc.dropPct, buffName: svc.buffName }, msg: `${prefix} HP 100% 회복 + 5분간 공격 +${svc.atkPct}% · 드롭 +${svc.dropPct}%!${buffNote}` };
  }

  function getWeapon(weaponId) {
    if (!D) return null;
    return D.WEAPONS.find((w) => w.id === (weaponId || state.equippedWeapon)) || D.WEAPONS[0];
  }

  // --- GROWTH FORMULA (cycle 44, single source) ---
  // Level bonuses are capped so weapon tiers (+64 ATK across T1..T5)
  // always outweigh level (+24 max); prestige levels pay titles and
  // stamps, not runaway combat stats. slashBase is the one base every
  // mode's slash/ougi derives from (weak x1.5, crit x1.45, finisher
  // x1.45 applied by the combat systems).
  const GROWTH = {
    levelAtkPer: 2, levelAtkCap: 24,
    levelHpPer: 5, levelHpCap: 80,
    slashBaseBonus: 6,
    ngHpPerCycle: 0.18, ngAtkPerCycle: 0.12
  };
  function levelGrowth(level) {
    const lv = Math.max(1, Math.floor(Number(level) || 1));
    return {
      level: lv,
      atkBonus: Math.min(GROWTH.levelAtkCap, (lv - 1) * GROWTH.levelAtkPer),
      hpBonus: Math.min(GROWTH.levelHpCap, (lv - 1) * GROWTH.levelHpPer)
    };
  }
  // NG+ enemy strengthening (cycle 44): linear per cycle so the curve
  // stays readable (cycle 1: HP x1.18 / ATK x1.12; cycle 3: x1.54/x1.36).
  function enemyScaleForCycle(cycle) {
    const c = Math.max(0, Math.floor(Number(cycle) || 0));
    return {
      cycle: c,
      hpMult: 1 + GROWTH.ngHpPerCycle * c,
      atkMult: 1 + GROWTH.ngAtkPerCycle * c
    };
  }
  function getEnemyScale() {
    return enemyScaleForCycle(state.ngPlus && state.ngPlus.cycle);
  }
  function weaponPrerequisite(weaponId) {
    const w = getWeapon(weaponId);
    if (!w || !w.requiresWeaponId) return null;
    const req = getWeapon(w.requiresWeaponId);
    return { weapon: req, owned: state.ownedWeapons.includes(w.requiresWeaponId) };
  }

  function canCraftWeapon(weaponId) {
    const w = getWeapon(weaponId);
    if (!w || !window.KotobaStudy) return false;
    if (state.ownedWeapons.includes(w.id)) return true;
    if (w.grantOnly) return false;
    const pre = weaponPrerequisite(w.id);
    if (pre && !pre.owned) return false;
    if (window.KotobaStudy.profile.yen < w.yenCost) return false;
    for (const [matId, req] of Object.entries(w.materials || {})) {
      if (getItemCount(matId) - getQuestReservedCount(matId) < req) return false;
    }
    return true;
  }

  function craftOrEquipWeapon(weaponId) {
    const w = getWeapon(weaponId);
    if (!w || !window.KotobaStudy) return { ok: false, msg: '무기를 찾을 수 없습니다.' };
    if (state.ownedWeapons.includes(w.id)) {
      state.equippedWeapon = w.id;
      save();
      return { ok: true, msg: `${w.nameJa}(${w.nameKo}) 장착 완료! (공격력 ${w.atk})` };
    }
    if (w.grantOnly) {
      return { ok: false, msg: '10F 수호자 격파 보상으로만 얻을 수 있습니다.' };
    }
    const gate = requireShopCategory('weapon');
    if (!gate.ok) return gate;
    const pre = weaponPrerequisite(w.id);
    if (pre && !pre.owned) {
      const req = pre.weapon;
      return { ok: false, msg: `이전 티어 ${req ? req.nameJa + '(' + req.nameKo + ')' : ''}를 먼저 보유해야 제련할 수 있습니다.` };
    }
    if (window.KotobaStudy.profile.yen < w.yenCost) {
      return { ok: false, msg: `¥${w.yenCost.toLocaleString()}이 필요합니다.` };
    }
    for (const [matId, req] of Object.entries(w.materials || {})) {
      const reserved = getQuestReservedCount(matId);
      if (getItemCount(matId) - reserved < req) {
        const it = D.ITEMS[matId];
        return { ok: false, reason: reserved > 0 ? 'quest_reserved' : 'materials',
          msg: reserved > 0
            ? `퀘스트에 필요한 ${it ? it.nameKo : matId} ${reserved}개는 제련에 쓸 수 없어요. 여분 ${req}개가 더 필요해요.`
            : `${it ? it.nameJa + '(' + it.nameKo + ')' : matId} ${req}개가 필요합니다.` };
      }
    }
    window.KotobaStudy.profile.yen -= w.yenCost;
    window.KotobaStudy.saveProfile();
    for (const [matId, req] of Object.entries(w.materials || {})) {
      removeItem(matId, req);
    }
    state.ownedWeapons.push(w.id);
    state.equippedWeapon = w.id;
    save();
    // Cycle 425: forging a new katana is a major milestone; notify
    // the world layer for celebration VFX (equip-only stays quiet).
    try {
      window.dispatchEvent(new CustomEvent('kotoba:weapon-forged', {
        detail: { weaponId: w.id, tier: w.tier || 1, atk: w.atk }
      }));
    } catch (e) { /* non-browser */ }
    return { ok: true, forged: true, tier: w.tier || 1, msg: `신규 카타나 제련 성공! ${w.nameJa}(${w.nameKo}) 장착 (ATK ${w.atk})` };
  }


  // --- FORGE READINESS (cycle 122) ---
  // Forge/shop buttons stayed enabled when the player could not pay:
  // the only feedback was a failure toast after the tap, and a
  // missing material named no source. These read models expose the
  // shortfall and where each material comes from so the UI can
  // disable honestly and offer travel to the source.
  // Gather set mirrors the outskirts node table (validate-content
  // checks the two stay in sync).
  const GATHER_MATERIALS = ['yakusou', 'kinoko', 'sakura_ha', 'take',
    'donguri', 'momiji', 'ichigo', 'kuri', 'hachimitsu'];
  function getMaterialSources(itemId) {
    if (!D) return [];
    const out = [];
    if (GATHER_MATERIALS.includes(itemId)) {
      out.push({ kind: 'gather', label: '요요기 숲길 채집', travelKind: 'outskirts' });
    }
    // Dungeon breakables (ore/pot/prop) drop these; see
    // dungeon-system breakable loot table.
    if (itemId === 'gin_no_suna' || itemId === 'kotodama_stone') {
      out.push({ kind: 'breakable', label: '미궁 광석·항아리 파괴',
        travelKind: 'dungeon', floor: 1 });
    }
    for (const m of Object.values(D.MONSTERS || {})) {
      if (m.dropId !== itemId) continue;
      const habitat = m.isBoss ? `미궁 ${m.bossFloor}F 보스`
        : [m.outskirts ? '요요기 숲길' : '',
           m.floors ? `미궁 ${m.floors[0]}~${m.floors[1]}F` : '']
          .filter(Boolean).join(' · ');
      out.push({ kind: 'drop', monsterId: m.id, nameJa: m.nameJa,
        nameKo: m.nameKo, dropChance: m.dropChance || 0, habitat,
        travelKind: m.outskirts ? 'outskirts' : 'dungeon',
        floors: m.floors || null, bossFloor: m.bossFloor || null,
        floor: m.isBoss ? m.bossFloor : (m.floors ? m.floors[0] : 1) });
    }
    return out;
  }

  function getWeaponReadiness(weaponId) {
    const w = getWeapon(weaponId);
    if (!w) return null;
    const equipped = getWeapon(state.equippedWeapon);
    const owned = state.ownedWeapons.includes(w.id);
    const yen = window.KotobaStudy ? (window.KotobaStudy.profile.yen || 0) : 0;
    const pre = weaponPrerequisite(w.id);
    const mats = Object.entries(w.materials || {}).map(([id, need]) => {
      const have = getItemCount(id);
      const reserved = getQuestReservedCount(id);
      const available = Math.max(0, have - reserved);
      return { id, item: D.ITEMS[id] || null, have, need, reserved, available,
        missing: Math.max(0, need - available),
        sources: available >= need ? [] : getMaterialSources(id) };
    });
    const yenShort = owned || w.grantOnly ? 0 : Math.max(0, w.yenCost - yen);
    const blockers = [];
    if (!owned && w.grantOnly) blockers.push('grant');
    if (!owned && pre && !pre.owned) blockers.push('prerequisite');
    if (yenShort > 0) blockers.push('yen');
    if (!owned && mats.some((m) => m.missing > 0)) blockers.push(mats.some((m) => m.reserved > 0 && m.have >= m.need) ? 'quest_reserved' : 'materials');
    return { weapon: w, owned, equipped: state.equippedWeapon === w.id,
      atkDelta: equipped ? w.atk - equipped.atk : 0,
      critDelta: equipped ? (w.critBonus || 0) - (equipped.critBonus || 0) : 0,
      yen, yenCost: w.yenCost, yenShort, mats, blockers,
      prerequisite: pre, grantOnly: !!w.grantOnly,
      canCraft: !owned && blockers.length === 0 };
  }

  // --- MATERIAL WORKSHOP (cycle 107) ---
  // Recipes give every material a crafting sink; see CRAFT_RECIPES
  // in rpg-data.js for the economy note. Crafting is atomic: all
  // inputs are checked before any is removed.
  function getCraftRecipes() {
    if (!D || !Array.isArray(D.CRAFT_RECIPES)) return [];
    return D.CRAFT_RECIPES.map((r) => {
      const out = D.ITEMS[r.output];
      const mats = Object.entries(r.materials || {}).map(([id, need]) => {
        const have = getItemCount(id);
        const reserved = getQuestReservedCount(id);
        return { id, need, have, reserved, available: Math.max(0, have - reserved),
          item: D.ITEMS[id] || null };
      });
      return { ...r, outputItem: out || null, mats,
        canCraft: !!out && mats.every((m) => m.available >= m.need) };
    });
  }

  function canCraftRecipe(recipeId) {
    const r = getCraftRecipes().find((x) => x.id === recipeId);
    return !!(r && r.canCraft);
  }

  function craftRecipe(recipeId) {
    const gate = requireShopCategory('items');
    if (!gate.ok) return gate;
    const r = getCraftRecipes().find((x) => x.id === recipeId);
    if (!r || !r.outputItem) return { ok: false, msg: '제작법을 찾을 수 없습니다.' };
    const missing = r.mats.find((m) => m.available < m.need);
    if (missing) {
      const it = missing.item;
      return { ok: false, reason: missing.reserved > 0 ? 'quest_reserved' : 'materials',
        msg: missing.reserved > 0
          ? `퀘스트에 필요한 ${it ? it.nameKo : missing.id} ${missing.reserved}개는 제작에 쓸 수 없어요. 여분 ${missing.need}개가 더 필요해요.`
          : `${it ? it.nameJa + '(' + it.nameKo + ')' : missing.id} ${missing.need}개가 필요합니다. (보유 ${missing.have})` };
    }
    for (const m of r.mats) removeItem(m.id, m.need);
    addItem(r.output, r.outputQty || 1);
    // Cycle 427: workshop crafting success was toast + levelUp blip
    // inside the shop dialog; notify world layer for celebration.
    try {
      window.dispatchEvent(new CustomEvent('kotoba:item-crafted', {
        detail: { recipeId: r.id, output: r.output, qty: r.outputQty || 1,
          materialCount: r.mats.reduce((s, m) => s + m.need, 0) }
      }));
    } catch (e) { /* non-browser */ }
    const out = r.outputItem;
    return { ok: true, recipe: r,
      msg: `${out.nameJa}(${out.nameKo}) ×${r.outputQty || 1} 제작 완료! 가방에서 사용할 수 있어요.` };
  }

  // --- ITEM USES (cycle 121) ---
  // Bag material rows showed only a description and a sell button,
  // while the actual sinks live in the forge tab (weapon tiers,
  // workshop recipes) and in active quest objectives. Selling a
  // material you still need was one tap away with no warning.
  // getItemUses is the single read model for "where is this used":
  // unowned weapon tiers, workshop recipes, and active quests.
  function getItemUses(itemId) {
    if (!D || !D.ITEMS[itemId]) return [];
    const have = getItemCount(itemId);
    const uses = [];
    for (const q of getActiveQuests()) {
      for (const obj of q.progress || []) {
        if ((obj.kind === 'item' || obj.kind === 'deliver') && obj.itemId === itemId) {
          uses.push({ kind: 'quest', id: q.id, title: q.title,
            need: obj.req || obj.count || 1, have, done: !!obj.done });
        }
      }
    }
    for (const w of D.WEAPONS || []) {
      const need = (w.materials || {})[itemId];
      if (!need) continue;
      if (state.ownedWeapons.includes(w.id)) continue;
      uses.push({ kind: 'weapon', id: w.id, nameJa: w.nameJa, nameKo: w.nameKo,
        tier: w.tier, need, have, grantOnly: !!w.grantOnly,
        ready: have >= need });
    }
    for (const r of getCraftRecipes()) {
      const m = r.mats.find((x) => x.id === itemId);
      if (!m || !r.outputItem) continue;
      uses.push({ kind: 'recipe', id: r.id,
        nameJa: r.outputItem.nameJa, nameKo: r.outputItem.nameKo,
        outputQty: r.outputQty || 1, need: m.need, have,
        canCraft: !!r.canCraft, ready: have >= m.need });
    }
    return uses;
  }

  function grantWeaponDirectly(weaponId) {
    const w = getWeapon(weaponId);
    if (!w) return false;
    const isNew = !state.ownedWeapons.includes(w.id);
    if (isNew) {
      state.ownedWeapons.push(w.id);
      if (w.atk > (getWeapon().atk || 0)) state.equippedWeapon = w.id;
      save();
    }
    return isNew;
  }

  // --- BUFFS (cycle 61: per-stat merge, never downgrade) ---
  // One slot used to be overwritten unconditionally: a weaker/shorter
  // drink silently replaced the ramen buff and ate its remaining
  // time. Now each stat keeps the higher pct (equal pct extends to
  // the later expiry; durations never add), the source name is kept
  // per stat, and a kept-stronger stat is reported to the caller so
  // the use message can say the existing buff stayed.
  function normalizeBuff(raw) {
    if (!isPlainObject(raw)) return null;
    const pct = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(100, v) : 0);
    const exp = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
    const name = typeof raw.name === 'string' && raw.name ? raw.name.slice(0, 60) : '버프';
    const atkPct = pct(raw.atkPct);
    const dropPct = pct(raw.dropPct);
    // Legacy saves carry one expiresAt for both stats.
    const atkExpiresAt = atkPct ? (exp(raw.atkExpiresAt) || exp(raw.expiresAt)) : 0;
    const dropExpiresAt = dropPct ? (exp(raw.dropExpiresAt) || exp(raw.expiresAt)) : 0;
    if ((!atkPct || !atkExpiresAt) && (!dropPct || !dropExpiresAt)) return null;
    const atkName = atkPct && atkExpiresAt
      ? (typeof raw.atkName === 'string' && raw.atkName ? raw.atkName.slice(0, 60) : name) : '';
    const dropName = dropPct && dropExpiresAt
      ? (typeof raw.dropName === 'string' && raw.dropName ? raw.dropName.slice(0, 60) : name) : '';
    const names = [...new Set([atkName, dropName].filter(Boolean))];
    return {
      name: names.join(' + ') || name,
      atkPct: atkExpiresAt ? atkPct : 0,
      dropPct: dropExpiresAt ? dropPct : 0,
      atkName, dropName, atkExpiresAt, dropExpiresAt,
      expiresAt: Math.max(atkExpiresAt, dropExpiresAt)
    };
  }
  function mergeBuff(curRaw, cand, nowMs) {
    const now = Number(nowMs) || Date.now();
    const cur = normalizeBuff(curRaw);
    // Prune stats already expired at `now` before comparing.
    const curAtk = cur && cur.atkExpiresAt > now ? cur.atkPct : 0;
    const curDrop = cur && cur.dropExpiresAt > now ? cur.dropPct : 0;
    const candExpiry = now + Math.max(0, Number(cand.durationSec) || 0) * 1000;
    const out = {
      name: '', atkPct: curAtk, dropPct: curDrop,
      atkName: curAtk ? cur.atkName : '', dropName: curDrop ? cur.dropName : '',
      atkExpiresAt: curAtk ? cur.atkExpiresAt : 0,
      dropExpiresAt: curDrop ? cur.dropExpiresAt : 0,
      expiresAt: 0
    };
    const kept = [];
    const mergeStat = (pctKey, expKey, nameKey, label) => {
      const candPct = Math.max(0, Number(cand[pctKey]) || 0);
      if (!candPct) return;
      if (candPct > out[pctKey]) {
        out[pctKey] = candPct; out[expKey] = candExpiry; out[nameKey] = cand.name;
      } else if (candPct === out[pctKey]) {
        if (candExpiry > out[expKey]) { out[expKey] = candExpiry; out[nameKey] = cand.name; }
      } else {
        kept.push(`${label} +${out[pctKey]}%`);
      }
    };
    mergeStat('atkPct', 'atkExpiresAt', 'atkName', '공격');
    mergeStat('dropPct', 'dropExpiresAt', 'dropName', '드롭');
    out.expiresAt = Math.max(out.atkExpiresAt, out.dropExpiresAt);
    out.name = [...new Set([out.atkName, out.dropName].filter(Boolean))].join(' + ') || cand.name;
    return { buff: normalizeBuff(out), kept };
  }
  function applyBuff(name, atkPct, dropPct, durationSec) {
    // Cycle 594: a buff bought/used while a menu/dialog has the
    // buff clock paused used to tick (and expire) behind the UI --
    // only expiries that existed at pause start were frozen. Anchor
    // the merge at the pause start (frozen time, so comparisons
    // against the frozen active buff stay consistent) and adopt the
    // resulting expiries into the pause snapshot, so the full
    // duration starts counting when the UI closes.
    const paused = !!buffPauseStartedAt;
    const res = mergeBuff(getActiveBuff(), { name, atkPct, dropPct, durationSec },
      paused ? buffPauseStartedAt : Date.now());
    state.activeBuff = res.buff;
    if (paused && res.buff) {
      buffPauseSnapshot = {
        atkExpiresAt: res.buff.atkExpiresAt,
        dropExpiresAt: res.buff.dropExpiresAt
      };
    }
    save();
    return {
      buff: res.buff,
      note: res.kept.length ? ` (기존 버프 유지: ${res.kept.join(' · ')})` : ''
    };
  }

  // --- COMPUTED RPG STATS (Weapon + Level + Dog Passive + Costume Bonus + Buff) ---
  // Cycle 49: menu/dialog pause freezes the game tick, so the
  // wall-clock buff must freeze too. Stat expiries in the pause
  // snapshot are shifted on resume; cycle 594 anchors buffs
  // created inside the menu at the pause start and adopts their
  // expiries into the snapshot, so they freeze too.
  let buffPauseStartedAt = 0;
  let buffPauseSnapshot = null;
  function setBuffClockPaused(paused, nowMs) {
    const now = Number(nowMs) || Date.now();
    if (paused) {
      if (buffPauseStartedAt) return false;
      buffPauseStartedAt = now;
      const b = normalizeBuff(state.activeBuff);
      buffPauseSnapshot = b ? { atkExpiresAt: b.atkExpiresAt, dropExpiresAt: b.dropExpiresAt } : null;
      return true;
    }
    if (!buffPauseStartedAt) return false;
    const durationMs = Math.max(0, now - buffPauseStartedAt);
    const snap = buffPauseSnapshot;
    buffPauseStartedAt = 0;
    buffPauseSnapshot = null;
    const b = normalizeBuff(state.activeBuff);
    if (!b || !snap || durationMs <= 0) return false;
    let shifted = false;
    for (const key of ['atkExpiresAt', 'dropExpiresAt']) {
      if (snap[key] && b[key] === snap[key]) { b[key] += durationMs; shifted = true; }
    }
    if (!shifted) return false;
    b.expiresAt = Math.max(b.atkExpiresAt, b.dropExpiresAt);
    state.activeBuff = b;
    save();
    return true;
  }
  function buffStatNow(expiresAt) {
    if (!buffPauseStartedAt || !buffPauseSnapshot) return Date.now();
    return (expiresAt === buffPauseSnapshot.atkExpiresAt
      || expiresAt === buffPauseSnapshot.dropExpiresAt)
      ? buffPauseStartedAt : Date.now();
  }
  function getActiveBuff() {
    const b = normalizeBuff(state.activeBuff);
    if (!b) {
      if (state.activeBuff) { state.activeBuff = null; save(); }
      return null;
    }
    let changed = JSON.stringify(b) !== JSON.stringify(state.activeBuff);
    if (b.atkPct && buffStatNow(b.atkExpiresAt) >= b.atkExpiresAt) {
      b.atkPct = 0; b.atkName = ''; b.atkExpiresAt = 0; changed = true;
    }
    if (b.dropPct && buffStatNow(b.dropExpiresAt) >= b.dropExpiresAt) {
      b.dropPct = 0; b.dropName = ''; b.dropExpiresAt = 0; changed = true;
    }
    const pruned = normalizeBuff(b);
    if (changed) { state.activeBuff = pruned; save(); }
    return pruned;
  }
  function getBuffHudState() {
    const b = getActiveBuff();
    if (!b) return null;
    const remain = (pct, exp) => (pct ? Math.max(0, Math.ceil((exp - buffStatNow(exp)) / 1000)) : 0);
    return {
      name: b.name,
      atkPct: b.atkPct, dropPct: b.dropPct,
      atkRemainingSec: remain(b.atkPct, b.atkExpiresAt),
      dropRemainingSec: remain(b.dropPct, b.dropExpiresAt)
    };
  }

  function getComputedStats() {
    const Study = window.KotobaStudy;
    const lv = Study ? (Study.profile.level || 1) : 1;
    const breed = Study ? (Study.profile.activeCharacter || 'shiba') : 'shiba';
    const w = Study && Study.profile && Study.profile.wardrobe ? Study.profile.wardrobe : {};
    const activeCostumeId = w.activeItemId || Object.values(w.equipped || {}).find(Boolean) || null;
    // Cycle 110: bonuses stack across equipped slots. Only owned,
    // slot-valid items count, so an imported save cannot invent stats.
    const equippedCostumeIds = (Study && Study.getEquippedCostumeIds)
      ? Study.getEquippedCostumeIds()
      : (activeCostumeId ? [activeCostumeId] : []);

    const weapon = getWeapon();
    const dogPassive = (D && D.DOG_PASSIVES[breed]) || { name: '파트너', desc: '', atkPct: 0, dropPct: 0, radar: false, healPer15s: 0 };
    let costumeBonus = null;
    if (D && equippedCostumeIds.length) {
      const sum = { atkPct: 0, dropPct: 0, yenPct: 0, critPct: 0, spRegenPct: 0, maxHp: 0 };
      for (const id of equippedCostumeIds) {
        const b = D.COSTUME_BONUSES[id];
        if (!b) continue;
        for (const k of Object.keys(sum)) sum[k] += b[k] || 0;
      }
      const parts = [];
      if (sum.atkPct) parts.push(`ATK +${sum.atkPct}%`);
      if (sum.maxHp) parts.push(`HP +${sum.maxHp}`);
      if (sum.yenPct) parts.push(`¥ 획득 +${sum.yenPct}%`);
      if (sum.dropPct) parts.push(`드롭률 +${sum.dropPct}%`);
      if (sum.critPct) parts.push(`치명타 +${sum.critPct}%`);
      if (sum.spRegenPct) parts.push(`SP회복 +${sum.spRegenPct}%`);
      if (parts.length) costumeBonus = { ...sum, label: parts.join(' · ') };
    }
    const buff = getActiveBuff();

    const atkPct = (dogPassive.atkPct || 0) + (costumeBonus && costumeBonus.atkPct ? costumeBonus.atkPct : 0) + (buff ? (buff.atkPct || 0) : 0);
    const dropPct = (dogPassive.dropPct || 0) + (costumeBonus && costumeBonus.dropPct ? costumeBonus.dropPct : 0) + (buff ? (buff.dropPct || 0) : 0);
    const yenPct = costumeBonus && costumeBonus.yenPct ? costumeBonus.yenPct : 0;
    const critPct = Math.round(((weapon.critBonus || 0) * 100) + (costumeBonus && costumeBonus.critPct ? costumeBonus.critPct : 0));
    const spRegenPct = costumeBonus && costumeBonus.spRegenPct ? costumeBonus.spRegenPct : 0;

    const growth = levelGrowth(lv);
    const baseAtk = (weapon.atk || 18) + growth.atkBonus;
    const atk = Math.round(baseAtk * (1 + atkPct / 100));
    const maxHp = 100 + growth.hpBonus + (costumeBonus && costumeBonus.maxHp ? costumeBonus.maxHp : 0);

    return {
      level: lv,
      atk,
      slashBase: atk + GROWTH.slashBaseBonus,
      levelAtkBonus: growth.atkBonus,
      levelHpBonus: growth.hpBonus,
      maxHp,
      critChance: Math.min(0.65, 0.08 + critPct / 100),
      dropMult: 1 + dropPct / 100,
      yenMult: 1 + yenPct / 100,
      spRegenMult: 1 + spRegenPct / 100,
      radar: !!dogPassive.radar,
      healPer15s: dogPassive.healPer15s || 0,
      weapon,
      dogPassive,
      costumeBonus,
      activeCostumeId,
      equippedCostumeIds,
      buff,
      buffAtkRemainingSec: buff && buff.atkPct ? Math.max(0, Math.ceil((buff.atkExpiresAt - buffStatNow(buff.atkExpiresAt)) / 1000)) : 0,
      buffDropRemainingSec: buff && buff.dropPct ? Math.max(0, Math.ceil((buff.dropExpiresAt - buffStatNow(buff.dropExpiresAt)) / 1000)) : 0,
      buffRemainingSec: buff ? Math.max(
        buff.atkPct ? Math.ceil((buff.atkExpiresAt - buffStatNow(buff.atkExpiresAt)) / 1000) : 0,
        buff.dropPct ? Math.ceil((buff.dropExpiresAt - buffStatNow(buff.dropExpiresAt)) / 1000) : 0, 0) : 0
    };
  }

  // --- QUEST SYSTEM ---
  function getQuestDef(qid) {
    return D ? D.QUESTS.find((q) => q.id === qid) : null;
  }

  // Cycle 525: village dungeon mobs live in dungeon-system, not
  // D.MONSTERS — resolve names/habitats through both tables so quest
  // text never shows a raw mob id.
  function questMobDef(mobId) {
    if (D && D.MONSTERS && D.MONSTERS[mobId]) return D.MONSTERS[mobId];
    if (window.ShibuyaDungeon && window.ShibuyaDungeon.getMonsterDef) {
      return window.ShibuyaDungeon.getMonsterDef(mobId) || null;
    }
    return null;
  }

  function getObjectiveProgress(qid, obj) {
    const qState = state.activeQuests[qid];
    if (!qState) return { cur: 0, req: obj.count || obj.floor || 1, done: false };
    if (obj.kind === 'item') {
      const cur = getItemCount(obj.itemId);
      return { cur: Math.min(cur, obj.count), req: obj.count, done: cur >= obj.count };
    }
    if (obj.kind === 'kill') {
      const cur = Number(qState.kills[obj.mobId]) || 0;
      return { cur: Math.min(cur, obj.count), req: obj.count, done: cur >= obj.count };
    }
    if (obj.kind === 'floor') {
      const cur = state.maxFloorReached || 0;
      // Cycle 587: m4 promises freeing the 5F elevator, but reaching
      // the floor alone completed it with the seal still on. An
      // elevator objective also requires the unlock itself.
      const unlocked = !obj.elevator
        || (Array.isArray(state.unlockedElevators) && state.unlockedElevators.includes(obj.floor));
      return { cur: Math.min(cur, obj.floor), req: obj.floor, done: cur >= obj.floor && unlocked };
    }
    if (obj.kind === 'lesson') {
      const cur = Number(qState.lessons) || 0;
      return { cur: Math.min(cur, obj.count), req: obj.count, done: cur >= obj.count };
    }
    if (obj.kind === 'visit_shop') {
      const cur = qState.visitedShops && qState.visitedShops[obj.targetShopId] ? 1 : 0;
      return { cur, req: 1, done: cur >= 1 };
    }
    if (obj.kind === 'deliver') {
      const cur = qState.delivered ? 1 : 0;
      return { cur, req: 1, done: cur >= 1 };
    }
    return { cur: 0, req: 1, done: false };
  }

  function isQuestReadyToComplete(qid) {
    const def = getQuestDef(qid);
    if (!def || !state.activeQuests[qid]) return false;
    return def.objectives.every((obj) => getObjectiveProgress(qid, obj).done);
  }

  // Cycle 552 (user feedback): quests are accepted/reported by
  // talking to the giver NPC (Animal Crossing style), not from the
  // Kotoba note. This read model lists what one shop's NPC offers:
  // available to accept, active ready to report, active in progress.
  function getNpcQuests(shopId) {
    if (!D || !shopId) return { available: [], ready: [], active: [] };
    const available = getAvailableQuests().filter((q) => q.giverShopId === shopId);
    const mine = getActiveQuests().filter((q) => q.giverShopId === shopId);
    return {
      available,
      ready: mine.filter((q) => q.ready),
      active: mine.filter((q) => !q.ready)
    };
  }

  // Cycle 567 (play audit): one !/? marker for every surface that
  // promises quest talk — giver NPC label indoors, shop door badge
  // outdoors (Shibuya + villages). ? = report ready, ! = new request.
  function questMarkHtml(shopId) {
    try {
      const nq = getNpcQuests(shopId);
      if (nq.ready.length) return '<span class="nb-quest ready">?</span>';
      if (nq.available.length) return '<span class="nb-quest">!</span>';
    } catch (e) { /* quest marker is decorative */ }
    return '';
  }

  function getAvailableQuests() {
    if (!D) return [];
    return D.QUESTS.filter((q) => {
      if (state.activeQuests[q.id]) return false;
      if (!q.repeatable && state.completedQuests.includes(q.id)) return false;
      if (q.reqQuest && !state.completedQuests.includes(q.reqQuest)) return false;
      // Cycle 525: village quests appear once that town has been
      // visited (walking entry counts — no fast-travel lock).
      if (q.town) {
        const prog = window.KotobaStudy && window.KotobaStudy.getTownProgress
          ? window.KotobaStudy.getTownProgress(q.town) : null;
        if (!prog || !prog.visited) return false;
      }
      return true;
    });
  }

  // Cycle 123: pre-accept preview. Available cards showed only the
  // title, giver, description and XP/yen — objectives, the Japanese
  // request line, stamps/item rewards, same-day repeat decay and
  // habitat depth were all hidden until after accepting, and item
  // objectives already satisfied by the bag looked identical to
  // empty ones. One read model mirrors completeQuest's reward
  // defaults (xp 30 / yen 800 / stamps 2) so the board never
  // promises less (or more) than completion pays.
  function getQuestPreview(qid) {
    const def = getQuestDef(qid);
    if (!def) return null;
    const objectives = def.objectives.map((obj) => {
      let cur = 0;
      const req = obj.count || obj.floor || 1;
      if (obj.kind === 'item') cur = Math.min(getItemCount(obj.itemId), req);
      else if (obj.kind === 'floor') cur = Math.min(state.maxFloorReached || 0, req);
      const floorDone = obj.kind !== 'floor' || !obj.elevator
        || (Array.isArray(state.unlockedElevators) && state.unlockedElevators.includes(obj.floor));
      const mob = obj.kind === 'kill' ? questMobDef(obj.mobId) : null;
      return { ...obj, cur, req, done: cur >= req && floorDone,
        habitatFloors: mob && Array.isArray(mob.floors) ? mob.floors.slice() : null };
    });
    const rew = def.rewards || {};
    const named = (table) => Object.entries(table || {}).map(([itemId, qty]) => {
      const it = D.ITEMS[itemId];
      return { itemId, qty, nameJa: it ? it.nameJa : itemId, nameKo: it ? it.nameKo : itemId };
    });
    // Same-day repeat decay, read without farmLog()'s date reset:
    // a stale log means nothing was completed today.
    const profile = window.KotobaStudy && window.KotobaStudy.profile;
    const log = profile && profile.farmLog;
    const doneToday = def.chain === 'side' && log && log.dateStr === farmTodayStr()
      && log.sideQuests ? (Number(log.sideQuests[def.id]) || 0) : 0;
    const nextDecision = def.chain === 'side' ? sideQuestRewardDecision(doneToday) : sideQuestRewardDecision(0);
    const nextMult = nextDecision.mult;
    const minHabitatFloor = objectives.reduce((min, o) => (o.habitatFloors
      ? Math.min(min, o.habitatFloors[0]) : min), Infinity);
    return {
      id: def.id,
      objectives,
      readyOnAccept: objectives.every((o) => o.done),
      rewards: {
        xp: rew.xp || 30, yen: rew.yen || 800, stamps: rew.stamps || 2,
        items: named(rew.items)
      },
      grantItems: named(def.grantOnAccept),
      consumeItems: !!def.consumeItems,
      repeatable: !!def.repeatable,
      doneToday,
      decayedNext: nextDecision.tier === 'decay',
      exhaustedNext: nextDecision.tier === 'none',
      nextTier: nextDecision.tier,
      nextMult,
      minHabitatFloor: Number.isFinite(minHabitatFloor) ? minHabitatFloor : null,
      maxFloorReached: state.maxFloorReached || 0
    };
  }

  // Cycle 124: dungeon tab floor guide. The tab showed five elevator
  // buttons and one static biome paragraph — floor type
  // (combat/treasure/rest/boss), which mobs actually spawn on a floor,
  // whether its chest exists or was already opened today, same-day
  // repeat decay, and how far the next elevator unlock is were all
  // invisible until the player descended. One read model mirrors
  // dungeon-system's floorTypeFor, chest spawn rule and biome mob
  // pool filter so the guide never promises a chest or mob the floor
  // cannot produce. farmLog is read without its date reset: a stale
  // log means nothing happened today.
  // Cycle 346: guide covers every dungeon, not just Shibuya. The
  // village dungeons (Fushimi/Dotonbori/coral/ice, cycles 311-319)
  // had per-dungeon progress + farmLog keys but no hub guide, so
  // their floors/elevators/chests were invisible. Read model now
  // takes a dungeonId and mirrors dungeon-system's def table
  // (floorCount, elevatorFloors, bossFloors, mobPool, biomes) via
  // window.ShibuyaDungeon when loaded, with DUNGEON_LIMITS fallback
  // for progress before the lazy dungeon module arrives. Chest
  // rule mirrors cycle 297: every non-boss floor, rich on
  // treasure/5F/15F (the old odd-floor rule under-promised).
  const DUNGEON_GUIDE_NAMES = {
    shibuya: '시부야 지하 미궁', fushimi: '후시미 지하 회랑',
    dotonbori: '도톤보리 지하 상가', okinawa: '산호 동굴',
    sapporo: '빙설 지하 회랑', sumida: '스미다강 지하 수로', meiji: '메이지 숲 지하전'
  };
  function getDungeonFloorGuide(dungeonId) {
    if (!D) return null;
    const dId = DUNGEON_LIMITS[dungeonId] ? dungeonId : 'shibuya';
    const limits = DUNGEON_LIMITS[dId];
    const SD = (typeof window !== 'undefined' && window.ShibuyaDungeon) || null;
    const def = SD && SD.getDungeonDef ? SD.getDungeonDef(dId) : null;
    const floorCount = def ? def.floorCount : limits.maxFloor;
    const elevatorFloors = def ? def.elevatorFloors : limits.elevators;
    const prog = (state.dungeonProgress && state.dungeonProgress[dId])
      || defaultDungeonProgressEntry();
    const maxFloor = Math.max(0, Math.min(floorCount,
      dId === 'shibuya'
        ? Math.max(prog.maxFloorReached || 0, state.maxFloorReached || 0)
        : (prog.maxFloorReached || 0)));
    const unlockedSrc = dId === 'shibuya'
      ? [].concat(prog.unlockedElevators || [], state.unlockedElevators || [])
      : (prog.unlockedElevators || [1]);
    const unlocked = [...new Set(unlockedSrc
      .map((f) => Math.floor(Number(f)) || 0)
      .filter((f) => elevatorFloors.includes(f)))]
      .sort((a, b) => a - b);
    if (!unlocked.includes(1)) unlocked.unshift(1);
    const profile = window.KotobaStudy && window.KotobaStudy.profile;
    const log = profile && profile.farmLog;
    const fresh = log && log.dateStr === farmTodayStr() ? log : null;
    const todayCount = (table, f) => (fresh && fresh[table]
      ? (Number(fresh[table][farmFloorKey(f, dId)]) || 0) : 0);
    const typeFor = (f) => (SD && SD.floorTypeFor
      ? SD.floorTypeFor(f, dId)
      : (def && def.bossFloors && def.bossFloors[f]) ? 'boss'
      : dId === 'okinawa'
        ? (f === 3 || f === 7 || f === 11) ? 'rest'
          : (f === 2 || f === 6 || f === 10) ? 'treasure' : 'combat'
        : f % 5 === 4 ? 'rest' : f % 5 === 3 ? 'treasure' : 'combat');
    const mobDef = (id) => (SD && SD.getMonsterDef
      ? SD.getMonsterDef(id, dId) : (D.MONSTERS && D.MONSTERS[id])) || null;
    const floors = [];
    for (let f = 1; f <= floorCount; f++) {
      const type = typeFor(f);
      const biome = SD && SD.getBiomeForFloor
        ? SD.getBiomeForFloor(f, dId)
        : (dId === 'shibuya' && D.getBiomeForFloor ? D.getBiomeForFloor(f) : null);
      const bossId = def && def.bossFloors ? def.bossFloors[f] : null;
      const boss = type === 'boss'
        ? (bossId ? mobDef(bossId)
          : Object.values(D.MONSTERS).find((m) => m.isBoss && m.bossFloor === f))
        : null;
      const pool = def && def.mobPool ? def.mobPool
        : (biome && biome.mobs ? biome.mobs : []);
      const mobs = type === 'rest' ? []
        : boss ? [boss]
        : pool.map(mobDef)
          .filter((m) => m && (!m.floors || (f >= m.floors[0] && f <= m.floors[1])));
      const visitsToday = todayCount('floors', f);
      floors.push({
        floor: f, type,
        biomeKo: biome ? biome.nameKo : '', biomeJa: biome ? biome.nameJa : '',
        jlptHint: biome ? (biome.jlptHint || '') : '',
        mobs: mobs.map((m) => ({ id: m.id, nameJa: m.nameJa, nameKo: m.nameKo })),
        boss: boss ? { id: boss.id, nameJa: boss.nameJa, nameKo: boss.nameKo } : null,
        // dungeon-system chest rule (cycle 297): every non-boss floor.
        hasChest: type !== 'boss',
        // cycle 351: mirror dungeon-system isSpecialChestFloor.
        richChest: SD && SD.isSpecialChestFloor
          ? SD.isSpecialChestFloor(f, dId)
          : type !== 'boss' && (type === 'treasure'
            || !!(def && def.bossFloors && def.bossFloors[f + 1])),
        elevator: elevatorFloors.includes(f),
        elevatorUnlocked: unlocked.includes(f),
        reached: f <= maxFloor,
        isMaxFloor: f === maxFloor && maxFloor > 0,
        visitsToday,
        decayedNext: farmMultForVisits(visitsToday + 1) > 0
          && farmMultForVisits(visitsToday + 1) < 1,
        exhaustedNext: farmMultForVisits(visitsToday + 1) === 0,
        chestOpenedToday: todayCount('chests', f) > 0,
        rareClaimedToday: todayCount('rareFloors', f) > 0
      });
    }
    const nextElevator = elevatorFloors.find((f) => !unlocked.includes(f)) || null;
    return {
      dungeonId: dId,
      nameKo: def && def.name ? def.name.ko : DUNGEON_GUIDE_NAMES[dId],
      floorCount, elevatorFloors,
      floors, maxFloor, unlockedElevators: unlocked,
      bossDefeated: !!prog.bossDefeated,
      nextElevator,
      floorsToNextElevator: nextElevator ? Math.max(0, nextElevator - maxFloor) : 0,
      decayedFloorsToday: floors.filter((x) => x.decayedNext).length,
      exhaustedFloorsToday: floors.filter((x) => x.exhaustedNext).length,
      chestsLeftToday: floors.filter((x) => x.hasChest && x.reached
        && !x.chestOpenedToday).length
    };
  }
  function listDungeonGuides() {
    return Object.keys(DUNGEON_LIMITS).map((id) => getDungeonFloorGuide(id))
      .filter(Boolean);
  }
  // Cycle 126: outskirts forest guide. The dungeon tab's forest card
  // was static text claiming 4 gather items and 3 mob species; the
  // field actually has 9 gather items on 28 nodes and 8 mob species,
  // and the daily full-reward quota (first 5 kills/gathers per
  // species/item, then x0.4 — noteOutskirtsFarm) was invisible, so
  // the player could not tell which species/items still pay full
  // today. Counts mirror outskirts-system's node/mob tables
  // (validate-content checks the two stay in sync); farmLog is read
  // without its date reset, like the cycle 123/124 guides.
  const OUTSKIRTS_NODE_COUNTS = { yakusou: 5, kinoko: 5, sakura_ha: 4,
    take: 4, donguri: 2, momiji: 2, ichigo: 2, kuri: 2, hachimitsu: 2 };
  const OUTSKIRTS_MOB_COUNTS = { slime: 3, tanuki: 3, bat: 3,
    mushroom: 2, kappa: 2, karasu: 2, kodama: 2, bake_neko: 2 };
  function getOutskirtsGuide() {
    if (!D) return null;
    const profile = window.KotobaStudy && window.KotobaStudy.profile;
    const log = profile && profile.farmLog;
    const fresh = log && log.dateStr === farmTodayStr() ? log : null;
    const todayOf = (key) => (fresh && fresh.outskirts
      ? Math.max(0, Number(fresh.outskirts[key]) || 0) : 0);
    const quota = (today) => ({
      today,
      fullLeft: Math.max(0, OUTSKIRTS_FULL_PER_DAY - today),
      decayLeft: Math.max(0,
        OUTSKIRTS_FULL_PER_DAY + OUTSKIRTS_DECAY_PER_DAY - today),
      decayed: today >= OUTSKIRTS_FULL_PER_DAY
        && today < OUTSKIRTS_FULL_PER_DAY + OUTSKIRTS_DECAY_PER_DAY,
      exhausted: today >= OUTSKIRTS_FULL_PER_DAY + OUTSKIRTS_DECAY_PER_DAY
    });
    const gather = GATHER_MATERIALS.map((itemId) => {
      const it = D.ITEMS[itemId] || {};
      return {
        itemId, nameJa: it.nameJa || itemId, nameKo: it.nameKo || itemId,
        reading: it.reading || '', nodes: OUTSKIRTS_NODE_COUNTS[itemId] || 0,
        have: getItemCount(itemId),
        ...quota(todayOf('node:' + itemId))
      };
    });
    const mobs = Object.keys(OUTSKIRTS_MOB_COUNTS).map((mobId) => {
      const m = D.MONSTERS[mobId] || {};
      const drop = m.dropId ? D.ITEMS[m.dropId] : null;
      return {
        mobId, nameJa: m.nameJa || mobId, nameKo: m.nameKo || mobId,
        count: OUTSKIRTS_MOB_COUNTS[mobId],
        dropNameJa: drop ? drop.nameJa : '', dropNameKo: drop ? drop.nameKo : '',
        dropChance: m.dropChance || 0,
        ...quota(todayOf('mob:' + mobId))
      };
    });
    const all = gather.concat(mobs);
    return {
      gather, mobs,
      fullPerDay: OUTSKIRTS_FULL_PER_DAY,
      decayPerDay: OUTSKIRTS_DECAY_PER_DAY,
      totalNodes: gather.reduce((s, x) => s + x.nodes, 0),
      totalMobs: mobs.reduce((s, x) => s + x.count, 0),
      fullLeftTotal: all.reduce((s, x) => s + x.fullLeft, 0),
      decayedCount: all.filter((x) => x.decayed).length,
      exhaustedCount: all.filter((x) => x.exhausted).length,
      actionableToday: all.some((x) => !x.exhausted)
    };
  }

  // Cycle 136: combat guide read model. Combat mechanics lived only
  // in game.js constants and button title attributes (invisible on
  // touch): weakness/crit/finisher multipliers, boss stagger, dash
  // SP cost and i-frames, ougi gauge, and the assist-scaled parry /
  // chant windows. Mirror those constants here (validate-content
  // drift-guards them against game.js) and read the assist level
  // from the same controls storage game.js writes, without touching
  // profile or state.
  const COMBAT_GUIDE = {
    weakMult: 1.5, critMult: 1.45, finisherMult: 1.45,
    staggerMult: 1.8, staggerBreakGain: 16, staggerHitGain: 6,
    staggerMax: 100, staggerSec: 4.5,
    dashSpCost: 20, dashIframesSec: 0.25, dashCooldownSec: 0.9,
    maxSp: 100, spRegenPerSec: 14, spRegenSeatedPerSec: 8,
    ougiMax: 100, ougiBreakGain: 10, ougiHitGain: 5,
    parryPerfectStaggerSec: 6.0, parryGoodStaggerSec: 3.5,
    assistProfiles: [
      { label: '표준', damageMult: 1.0, invuln: 0.55, parryTime: 10.0, perfectWindow: 4.0, chantTime: 12.0, chantPenalty: 1.0 },
      { label: '어시스트', damageMult: 0.7, invuln: 0.8, parryTime: 14.0, perfectWindow: 5.6, chantTime: 16.0, chantPenalty: 0.7 },
      { label: '강한 어시스트', damageMult: 0.45, invuln: 1.1, parryTime: 18.0, perfectWindow: 7.2, chantTime: 20.0, chantPenalty: 0.4 }
    ]
  };
  function getCombatGuide() {
    const st = getComputedStats();
    let assistLevel = 0;
    try {
      const raw = JSON.parse(localStorage.getItem('kotoba_controls_v1') || 'null');
      if (raw && [0, 1, 2].includes(raw.combatAssist)) assistLevel = raw.combatAssist;
    } catch (e) { /* storage unavailable: standard profile */ }
    const assist = COMBAT_GUIDE.assistProfiles[assistLevel];
    return {
      atk: st.atk,
      slashBase: st.slashBase,
      critChance: st.critChance,
      critPct: Math.round(st.critChance * 100),
      weakMult: COMBAT_GUIDE.weakMult,
      critMult: COMBAT_GUIDE.critMult,
      finisherMult: COMBAT_GUIDE.finisherMult,
      staggerMult: COMBAT_GUIDE.staggerMult,
      staggerBreakGain: COMBAT_GUIDE.staggerBreakGain,
      staggerHitGain: COMBAT_GUIDE.staggerHitGain,
      staggerMax: COMBAT_GUIDE.staggerMax,
      staggerSec: COMBAT_GUIDE.staggerSec,
      dashSpCost: COMBAT_GUIDE.dashSpCost,
      dashIframesSec: COMBAT_GUIDE.dashIframesSec,
      dashCooldownSec: COMBAT_GUIDE.dashCooldownSec,
      maxSp: COMBAT_GUIDE.maxSp,
      spRegenPerSec: COMBAT_GUIDE.spRegenPerSec,
      spRegenSeatedPerSec: COMBAT_GUIDE.spRegenSeatedPerSec,
      spRegenMult: st.spRegenMult,
      ougiMax: COMBAT_GUIDE.ougiMax,
      ougiBreakGain: COMBAT_GUIDE.ougiBreakGain,
      ougiHitGain: COMBAT_GUIDE.ougiHitGain,
      parryPerfectStaggerSec: COMBAT_GUIDE.parryPerfectStaggerSec,
      parryGoodStaggerSec: COMBAT_GUIDE.parryGoodStaggerSec,
      assistLevel,
      assistLabel: assist.label,
      assistDamageMult: assist.damageMult,
      assistInvuln: assist.invuln,
      parryTime: assist.parryTime,
      parryPerfectWindow: assist.perfectWindow,
      chantTime: assist.chantTime,
      chantPenalty: assist.chantPenalty
    };
  }

  // Cycle 156: element weakness guide. The four elements, their
  // kanji/kana, which of the 22 species are weak to each, and the
  // world-boss weakness rotation lived only in data.js / rpg-data /
  // game.js, so the combat tab could say "attack the weakness"
  // without ever listing what the weaknesses are. Read model only:
  // species derive from rpg-data, registration from state.mobDex
  // read directly (no seeding, no mutation).
  const ELEMENT_GUIDE = [
    { id: 'fire', kanji: '火', kana: 'ひ', label: '불' },
    { id: 'ice', kanji: '氷', kana: 'こおり', label: '얼음' },
    { id: 'thunder', kanji: '雷', kana: 'かみなり', label: '번개' },
    { id: 'wind', kanji: '風', kana: 'かぜ', label: '바람' }
  ];
  function getElementGuide() {
    const monsters = D && D.MONSTERS ? Object.values(D.MONSTERS) : [];
    const entries = isPlainObject(state.mobDex) ? state.mobDex : {};
    const elements = ELEMENT_GUIDE.map((el) => {
      const species = monsters.filter((m) => m.weak === el.id);
      return {
        id: el.id, kanji: el.kanji, kana: el.kana, label: el.label,
        total: species.length,
        registered: species.filter((m) => !!entries[m.id]).length,
        species: species.map((m) => ({
          id: m.id, nameJa: m.nameJa, nameKo: m.nameKo,
          isBoss: !!m.isBoss, bossFloor: m.bossFloor || null,
          registered: !!entries[m.id]
        }))
      };
    });
    return {
      elements,
      totalSpecies: monsters.length,
      registeredSpecies: monsters.filter((m) => !!entries[m.id]).length,
      weakMult: COMBAT_GUIDE.weakMult,
      // World boss starts at weakIdx 2 (thunder) and advances one
      // element each time a stagger ends (game.js updateBossMode).
      bossStartWeak: 'thunder',
      bossRotation: ELEMENT_GUIDE.map((el) => el.kanji)
    };
  }

  // Cycle 157: main-story guide. The 8-quest main chain's rules —
  // sequential unlock (next main is accepted by talking to its giver, cycle 563), the intro
  // expression choice (best pays +10% yen and +3 giver affinity at
  // completion, rude/plain never block progress, first choice
  // sticks), remaining reward totals, and ending/NG+ terms — lived
  // only in quest-system/rpg-data, so the quest tab showed cards
  // without the arc they belong to. Read model only: derives from
  // rpg-data + state, never mutates.
  function getMainStoryGuide() {
    const mains = D && D.QUESTS
      ? D.QUESTS.filter((q) => q.chain === 'main')
        .slice().sort((a, b) => (a.order || 0) - (b.order || 0))
      : [];
    const completed = Array.isArray(state.completedQuests) ? state.completedQuests : [];
    const active = isPlainObject(state.activeQuests) ? state.activeQuests : {};
    const flags = isPlainObject(state.storyFlags) ? state.storyFlags : {};
    const rows = mains.map((q) => ({
      id: q.id, order: q.order || 0, title: q.title, giverName: q.giverName || '',
      done: completed.includes(q.id),
      active: !!active[q.id],
      tone: ['best', 'rude', 'plain'].includes(flags[q.id]) ? flags[q.id] : null,
      hasStory: !!q.story,
      ending: !!(q.story && q.story.ending),
      xp: (q.rewards && q.rewards.xp) || 0,
      yen: (q.rewards && q.rewards.yen) || 0,
      stamps: (q.rewards && q.rewards.stamps) || 0
    }));
    const doneRows = rows.filter((r) => r.done);
    const remaining = rows.filter((r) => !r.done);
    const current = rows.find((r) => r.active) || remaining[0] || null;
    const ng = getNgPlus();
    return {
      total: rows.length,
      done: doneRows.length,
      rows,
      current: current ? { order: current.order, title: current.title, active: current.active } : null,
      bestCount: rows.filter((r) => r.tone === 'best').length,
      rudeCount: rows.filter((r) => r.tone === 'rude').length,
      plainCount: rows.filter((r) => r.tone === 'plain').length,
      remainingXp: remaining.reduce((s, r) => s + r.xp, 0),
      remainingYen: remaining.reduce((s, r) => s + r.yen, 0),
      remainingStamps: remaining.reduce((s, r) => s + r.stamps, 0),
      totalXp: rows.reduce((s, r) => s + r.xp, 0),
      totalYen: rows.reduce((s, r) => s + r.yen, 0),
      totalStamps: rows.reduce((s, r) => s + r.stamps, 0),
      // completeQuest mirrors (validate drift guard): best +10% yen,
      // giver affinity main 10 (+3 best), pet bond main 10.
      bestYenBonusPct: 10,
      bestAffinityBonus: 3,
      mainAffinityPts: 10,
      mainPetBondPts: 10,
      endingDone: rows.some((r) => r.ending && r.done),
      ngCycle: ng.cycle,
      runLabel: ng.runLabel,
      canStartNgPlus: ng.canStart,
      ngMainRewardPctPerCycle: 25,
      ngEnemyHpPctPerCycle: Math.round(GROWTH.ngHpPerCycle * 100),
      ngEnemyAtkPctPerCycle: Math.round(GROWTH.ngAtkPerCycle * 100)
    };
  }

  // Cycle 138: buff sources and merge rules lived only in item
  // descriptions and mergeBuff, so players could not tell where a
  // buff comes from, whether a weaker drink wastes the ramen buff,
  // or that menu pause freezes the buff clock. Read model only:
  // sources derive from rpg-data, active state from the HUD state.
  function getBuffGuide() {
    const items = D ? Object.values(D.ITEMS)
      .filter((it) => (it.buffAtkPct || it.buffDropPct) && it.buffDurationSec)
      .map((it) => {
        const vend = (D.VENDING || []).find((v) => v.itemId === it.id);
        return {
          id: it.id, nameJa: it.nameJa, nameKo: it.nameKo,
          atkPct: it.buffAtkPct || 0, dropPct: it.buffDropPct || 0,
          durationSec: it.buffDurationSec, price: it.price || 0,
          owned: getItemCount(it.id),
          vendingPrice: vend ? vend.price : null,
          healHp: it.healHp || 0, healSp: it.healSp || 0
        };
      }) : [];
    const svc = D && D.SHOP_SERVICES ? D.SHOP_SERVICES.shop_ramen : null;
    const b = getActiveBuff();
    const hud = getBuffHudState();
    return {
      active: hud ? {
        name: hud.name,
        atkPct: hud.atkPct, dropPct: hud.dropPct,
        atkName: b ? b.atkName : '', dropName: b ? b.dropName : '',
        atkRemainingSec: hud.atkRemainingSec,
        dropRemainingSec: hud.dropRemainingSec
      } : null,
      items,
      ramen: svc ? {
        title: svc.title, price: svc.price, buffName: svc.buffName,
        atkPct: svc.atkPct, dropPct: svc.dropPct, durationSec: svc.durationSec
      } : null,
      // pet-system feed buff: +30% pet attack for 90s (validate guard).
      petFeed: { atkPct: 30, durationSec: 90 }
    };
  }

  // Cycle 143: recovery sources and their caps/cooldowns lived only
  // in game/dungeon code and toasts — bench first aid (3 HP/s, at
  // most 25% of max HP per sit, never past 50%), planter scent
  // (HP +5, 60s cooldown), talk heal (30% once per shop per day,
  // 50% at affinity Lv.3+, SP refill at Lv.4), campfire full heal,
  // first-visit landmark heals, rest-floor spring (50% + SP, once
  // per entry), quick-potion pick order, and the death treatment
  // fee. Read model only: mirrors those constants (validate drift
  // guard), derives owned heal stock from rpg-data, never mutates.
  function getRecoveryGuide() {
    const st = getComputedStats();
    const Study = window.KotobaStudy;
    const breed = Study ? (Study.profile.activeCharacter || 'shiba') : 'shiba';
    const yen = Study && Study.profile ? Math.max(0, Study.profile.yen || 0) : 0;
    // game.js deathFeeFor mirror (validate guard).
    const deathFee = Math.min(yen, Math.min(3000, 300 + Math.round(yen * 0.05)));
    const owned = D ? Object.values(D.ITEMS)
      .filter((it) => it.category === 'consumable' && (it.healHp || 0) > 0)
      .map((it) => ({
        id: it.id, nameJa: it.nameJa, nameKo: it.nameKo,
        healHp: it.healHp || 0, healSp: it.healSp || 0,
        price: it.price || 0, owned: getItemCount(it.id),
        buff: !!(it.buffAtkPct || it.buffDropPct)
      }))
      .filter((it) => it.owned > 0)
      // game.js pickQuickPotion order: non-buff first, cheapest first.
      .sort((a, b) => (a.buff ? 1 : 0) - (b.buff ? 1 : 0) || a.price - b.price)
      : [];
    const svc = D && D.SHOP_SERVICES ? D.SHOP_SERVICES.shop_ramen : null;
    return {
      maxHp: st.maxHp,
      breed,
      healPer15s: st.healPer15s || 0,
      pomeranianHealPer15s: D && D.DOG_PASSIVES.pomeranian
        ? (D.DOG_PASSIVES.pomeranian.healPer15s || 0) : 0,
      spRegenPerSec: COMBAT_GUIDE.spRegenPerSec,
      spRegenSeatedPerSec: COMBAT_GUIDE.spRegenSeatedPerSec,
      spRegenMult: st.spRegenMult,
      owned,
      ownedCount: owned.reduce((s, it) => s + it.owned, 0),
      ownedHealHp: owned.reduce((s, it) => s + it.healHp * it.owned, 0),
      ownedHealSp: owned.reduce((s, it) => s + it.healSp * it.owned, 0),
      nextQuickPotion: owned[0] || null,
      bench: { hpPerSec: 3, budgetPct: 25, capPct: 50 },
      planter: { hp: 5, cooldownSec: 60 },
      talk: { basePct: 30, affinityPct: 50, affinityLevel: 3, spLevel: 4 },
      campfire: { hpPct: 100, spPct: 100 },
      landmark: { healPct: 40, spots: ['ご神木', '東屋'], spSpots: ['手水舎', '鯉の池'] },
      spring: { hpPct: 50, spPct: 100, floors: [4, 9, 14, 19] },
      ramen: svc ? { title: svc.title, price: svc.price } : null,
      death: { yen, fee: deathFee, feeQuizCorrect: Math.floor(deathFee / 2) }
    };
  }

  function getActiveQuests() {
    if (!D) return [];
    return Object.keys(state.activeQuests)
      .map((qid) => {
        const def = getQuestDef(qid);
        if (!def) return null;
        const progress = def.objectives.map((o) => ({ ...o, ...getObjectiveProgress(qid, o) }));
        const ready = progress.every((p) => p.done);
        return { ...def, progress, ready };
      })
      .filter(Boolean);
  }

  function getTrackedQuest() {
    const active = getActiveQuests();
    if (!active.length) return null;
    const found = active.find((q) => q.id === state.trackedQuestId);
    return found || active[0];
  }

  function setTrackedQuest(qid) {
    if (state.activeQuests[qid]) {
      state.trackedQuestId = qid;
      save();
    }
  }

  // --- CYCLE 16 STORY FLAGS ---
  function getStoryFlag(qid) {
    const v = state.storyFlags && state.storyFlags[qid];
    return (v === 'best' || v === 'rude' || v === 'plain') ? v : null;
  }
  function setStoryFlag(qid, tone) {
    if (!qid || (tone !== 'best' && tone !== 'rude' && tone !== 'plain')) return false;
    if (!isPlainObject(state.storyFlags)) state.storyFlags = {};
    // First choice sticks: replaying the intro scene cannot rewrite
    // the tone (or re-claim the best-expression bonus).
    if (state.storyFlags[qid]) return false;
    state.storyFlags[qid] = tone;
    save();
    return true;
  }

  // Cycle 16 pet feeding consumes one snack item (cheapest first, so
  // a stocked onigiri for healing is spent last among cheap snacks).
  function consumePetSnack() {
    if (!D) return { ok: false, msg: '간식이 없어요.' };
    const snacks = Object.values(D.ITEMS)
      .filter((it) => it.category === 'consumable' && it.icon === 'snack')
      .sort((a, b) => (a.price || 0) - (b.price || 0));
    const prot = questProtectedItemIds();
    for (const it of snacks) {
      if (prot.has(it.id)) continue;
      if (getItemCount(it.id) > 0) {
        removeItem(it.id, 1);
        return { ok: true, item: it, remaining: getItemCount(it.id) };
      }
    }
    return { ok: false, msg: '간식이 없어요. 약국에서 간식을 사 보세요!' };
  }

  function acceptQuest(qid) {
    const def = getQuestDef(qid);
    if (!def) return { ok: false, msg: '퀘스트를 찾을 수 없습니다.' };
    if (state.activeQuests[qid]) return { ok: false, msg: '이미 진행 중인 퀘스트입니다.' };
    if (!def.repeatable && state.completedQuests.includes(qid)) return { ok: false, msg: '이미 완료한 퀘스트입니다.' };
    if (def.reqQuest && !state.completedQuests.includes(def.reqQuest)) return { ok: false, msg: '선행 퀘스트를 먼저 완료하세요.' };

    state.activeQuests[qid] = { kills: {}, lessons: 0, lessonKeys: [], visitedShops: {}, lessonQuizFails: 0, delivered: false, deliveryQuizFails: 0, startedAt: Date.now() };
    state.trackedQuestId = qid;
    if (def.grantOnAccept) {
      for (const [itemId, qty] of Object.entries(def.grantOnAccept)) {
        state.inventory[itemId] = getItemCount(itemId) + qty;
      }
    }
    save();
    // Cycle 482: quest-accept celebration (game.js listens; main
    // grand, side amber, repeatable re-accept muted).
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent('kotoba:quest-accept', {
        detail: {
          chain: def.chain,
          repeat: !!(def.repeatable && state.completedQuests.includes(qid))
        }
      }));
    }
    return { ok: true, quest: def, msg: `퀘스트 수주: ${def.title}` };
  }

  function completeQuest(qid) {
    const def = getQuestDef(qid);
    if (!def || !state.activeQuests[qid]) return { ok: false, msg: '진행 중인 퀘스트가 아닙니다.' };
    if (!isQuestReadyToComplete(qid)) return { ok: false, msg: '퀘스트 목표를 아직 달성하지 못했습니다.' };

    if (def.consumeItems) {
      for (const obj of def.objectives) {
        if (obj.kind === 'item') removeItem(obj.itemId, obj.count);
      }
    }
    for (const obj of def.objectives) {
      if (obj.kind === 'deliver' && obj.itemId) removeItem(obj.itemId, obj.count || 1);
    }

    const deliveryFails = deliveryQuizFailCount(qid); // cycle 663
    const lessonFails = lessonQuestQuizFailCount(qid); // cycle 665
    delete state.activeQuests[qid];
    if (!state.completedQuests.includes(qid)) state.completedQuests.push(qid);

    const rew = def.rewards || {};
    const questReward = lessonQuizRewardDecision(deliveryQuizRewardDecision(claimSideQuestReward(def), deliveryFails), lessonFails); // cycle 665
    const questYenMult = questReward.mult;
    // Cycle 31: repeat decay covers the whole reward, not just yen.
    // A decayed same-day repeat pays no stamps, no items, and XP at
    // the same x0.4 rate (floor 5), and does not advance the daily
    // LESSON counter. First completion of the day is unchanged.
    // Cycle 619: after the decay cap the tier is 'none' (x0, no XP
    // floor, no purification) instead of decaying forever.
    const questDecayed = questReward.tier !== 'full';
    const questRewardExhausted = questReward.tier === 'none';
    if (rew.items && !questDecayed) {
      for (const [itemId, qty] of Object.entries(rew.items)) {
        state.inventory[itemId] = getItemCount(itemId) + qty;
      }
    }
    // Cycle 16: a 'best' expression choice pays a small +10% yen bonus
    // at completion. 'rude'/'plain' pay the base reward — the branch
    // changes the giver's reaction, never blocks progress.
    const storyTone = (state.storyFlags && state.storyFlags[qid]) || 'plain';
    const storyBonusYen = storyTone === 'best' ? Math.round((rew.yen || 800) * questYenMult * 0.1) : 0;
    // Cycle 20: representative affinity pays a small quest yen bonus
    // (Lv.2+ 5%, Lv.4 10%); NG+ main quests pay +25% per cycle.
    const affinityBefore = (def.giverShopId && window.KotobaStudy && window.KotobaStudy.getNpcAffinity)
      ? window.KotobaStudy.getNpcAffinity(def.giverShopId) : null;
    const affinityBonusYen = affinityBefore && affinityBefore.questYenPct
      ? Math.round((rew.yen || 800) * questYenMult * affinityBefore.questYenPct / 100) : 0;
    const ngCycle = (state.ngPlus && state.ngPlus.cycle) || 0;
    const ngMult = def.chain === 'main' ? 1 + 0.25 * ngCycle : 1;
    const questYen = Math.round(((rew.yen || 800) * questYenMult + storyBonusYen + affinityBonusYen) * ngMult);
    const paidXp = questRewardExhausted ? 0
      : questDecayed
        ? Math.max(5, Math.round((rew.xp || 30) * questYenMult))
        : Math.round((rew.xp || 30) * ngMult);
    const paidStamps = questDecayed ? 0 : (rew.stamps || 2);
    let studyReward = null;
    if (window.KotobaStudy) {
      studyReward = window.KotobaStudy.awardReward({
        xp: paidXp,
        stamps: paidStamps,
        yen: questYen,
        purified: questRewardExhausted ? 0 : questDecayed ? 2 : 5,
        questType: questDecayed ? null : 'LESSON'
      });
    }
    // Cycle 16 pet bond: main +10 / side +5, once per completion.
    // Same-day repeat side quests (yen-decayed) grant no bond, so the
    // repeatable board cannot farm it.
    let petBond = null;
    if (window.KotobaStudy && window.KotobaStudy.addPetBond && questYenMult >= 1) {
      petBond = window.KotobaStudy.addPetBond(def.chain === 'main' ? 10 : 5, { kind: 'quest' });
    }
    // Cycle 20 affinity: giver representative gains pts (same decay
    // guard as pet bond); a 'best' expression adds +3.
    let affinity = null;
    if (def.giverShopId && window.KotobaStudy && window.KotobaStudy.addNpcAffinity && questYenMult >= 1) {
      affinity = window.KotobaStudy.addNpcAffinity(
        def.giverShopId, (def.chain === 'main' ? 10 : 5) + (storyTone === 'best' ? 3 : 0));
    }
    if (def.story && def.story.ending) state.endingSeen = true;
    // Cycle 525: village quest completions feed town progress.
    if (def.town && window.KotobaStudy && window.KotobaStudy.getTownProgress
      && window.KotobaStudy.updateTownProgress) {
      const prog = window.KotobaStudy.getTownProgress(def.town);
      window.KotobaStudy.updateTownProgress(def.town,
        { questsDone: (prog ? prog.questsDone || 0 : 0) + 1 });
    }

    // Cycle 563: do NOT auto-accept the next main. Quests are
    // accepted by talking to the giver NPC (cycle 552); auto-accept
    // let objectives count (and grant items) before the intro scene
    // and expression choice were ever seen. nextMain is a hint only:
    // it shows as available (!) at its giver via getNpcQuests.
    let nextMain = null;
    if (def.chain === 'main') {
      nextMain = D.QUESTS.find((q) => q.reqQuest === def.id && !state.activeQuests[q.id] && !state.completedQuests.includes(q.id)) || null;
    }
    if (!state.activeQuests[state.trackedQuestId]) {
      const rem = Object.keys(state.activeQuests);
      state.trackedQuestId = rem[0] || null;
    }
    save();
    // Cycle 416: quest completion VFX (game.js listens; main grand,
    // side amber, decayed repeat muted). Dispatched only on the
    // success path, after rewards are paid and state is saved.
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent('kotoba:quest-complete', {
        detail: {
          chain: def.chain,
          decayed: questDecayed,
          ending: !!(def.story && def.story.ending),
          ngCycle
        }
      }));
    }
    return {
      ok: true,
      quest: def,
      nextMain,
      studyReward,
      storyTone,
      storyBonusYen,
      affinityBonusYen,
      affinity,
      ngCycle,
      petBond,
      decayed: questDecayed,
      rewardTier: questReward.tier,
      paidXp,
      paidYen: questYen,
      paidStamps,
      msg: `퀘스트 완료! 「${def.title}」 (+${paidXp} XP, +¥${questYen.toLocaleString()}${storyBonusYen ? ` · 표현 보너스 +¥${storyBonusYen.toLocaleString()}` : ''}${affinityBonusYen ? ` · 호감도 보너스 +¥${affinityBonusYen.toLocaleString()}` : ''}${ngCycle && def.chain === 'main' ? ` · ${ngCycle + 1}회차 배율` : ''}${affinity && affinity.leveledUp ? ` · 호감도 Lv.${affinity.level} 달성!` : ''}${questRewardExhausted ? ' · 오늘 퀘스트 보상은 다 받았어요' : questDecayed ? (questReward.deliveryRetry ? ' · 배달 퀴즈 재도전 감쇠(스탬프·아이템 없음)' : questReward.lessonRetry ? ' · 회화 퀴즈 재도전 감쇠(스탬프·아이템 없음)' : ' · 반복 감쇠(스탬프·아이템 없음)') : ''}, 스탬프 +${paidStamps})`
    };
  }

  // --- MONSTER CODEX (cycle 23) ---
  // Existing players: a deck card with source '시부야 RPG 토벌' proves
  // at least one past kill. Seed those species as "이전 기록" (kills
  // count from now). Runs lazily until the study profile is readable;
  // the flag makes it one-time and idempotent.
  function seedMobDexFromDeck() {
    if (state.mobDexSeeded) return false;
    const study = window.KotobaStudy;
    if (!study || !study.profile || !isPlainObject(study.profile.fsrsDeck) || !D || !D.MONSTERS) return false;
    if (!isPlainObject(state.mobDex)) state.mobDex = {};
    let changed = false;
    for (const mob of Object.values(D.MONSTERS)) {
      const card = study.anyCardForWord
        ? study.anyCardForWord(mob.nameJa) : study.profile.fsrsDeck[mob.nameJa];
      if (card && card.source === '시부야 RPG 토벌' && !state.mobDex[mob.id]) {
        state.mobDex[mob.id] = { kills: 0, firstAt: null, seeded: true };
        changed = true;
      }
    }
    state.mobDexSeeded = true;
    save();
    return changed;
  }

  function getMobDex() {
    seedMobDexFromDeck();
    const total = D && D.MONSTERS ? Object.keys(D.MONSTERS).length : 0;
    const entries = isPlainObject(state.mobDex) ? state.mobDex : {};
    const found = D && D.MONSTERS
      ? Object.keys(D.MONSTERS).filter((id) => !!entries[id]).length
      : Object.keys(entries).length;
    return { entries, found, total };
  }

  // --- PROGRESS RECORDERS ---
  // Cycle 650: arena/world mojibake (e1-e4) are not dex monsters and
  // their HUNT progress already comes from awardReward questType, so
  // recordKill would double-count HUNT and pollute mobDex. But the
  // kills never reached stats.totalKills, so the 모지바케 토벌
  // achievement ignored every arena bout. Stats-only recorder.
  function recordWorldKill() {
    state.stats.totalKills = (state.stats.totalKills || 0) + 1;
    save();
    return state.stats.totalKills;
  }

  function recordKill(mobId, mobDefOverride) {
    state.stats.totalKills = (state.stats.totalKills || 0) + 1;
    // Cycle 33: kills feed the daily HUNT quest + weekly combat leg.
    if (window.KotobaStudy && window.KotobaStudy.recordCombatProgress) {
      window.KotobaStudy.recordCombatProgress('HUNT', 1);
    }
    // Cycle 23: single choke point for the monster codex (all five
    // call sites — dungeon normal/ougi/pet, outskirts normal/pet —
    // funnel through here).
    seedMobDexFromDeck();
    if (!isPlainObject(state.mobDex)) state.mobDex = {};
    const dexEntry = state.mobDex[mobId];
    const isFirstDex = !dexEntry;
    if (isFirstDex) {
      state.mobDex[mobId] = { kills: 1, firstAt: Date.now() };
    } else {
      dexEntry.kills = (Number(dexEntry.kills) || 0) + 1;
      if (!dexEntry.firstAt) dexEntry.firstAt = Date.now();
    }
    let updated = false;
    for (const [qid, qState] of Object.entries(state.activeQuests)) {
      const def = getQuestDef(qid);
      if (!def) continue;
      if (def.objectives.some((o) => o.kind === 'kill' && o.mobId === mobId)) {
        qState.kills[mobId] = (Number(qState.kills[mobId]) || 0) + 1;
        updated = true;
      }
    }
    // Register the defeated monster's name word into the FSRS deck (like recordGather).
    const mob = D && D.MONSTERS[mobId];
    const wordMob = mob || mobDefOverride || (window.ShibuyaDungeon && window.ShibuyaDungeon.getMonsterDef
      ? window.ShibuyaDungeon.getMonsterDef(mobId) : null);
    if (wordMob && wordMob.nameJa && window.KotobaStudy && window.KotobaStudy.registerWord) {
      window.KotobaStudy.registerWord({
        word: wordMob.nameJa,
        reading: wordMob.reading || '',
        meaning: wordMob.nameKo || '',
        exampleJa: `${wordMob.nameJa}を倒しました。`,
        exampleKo: `${wordMob.nameKo || wordMob.nameJa}을(를) 처치했습니다.`,
        source: wordMob.dungeonId === 'fushimi'
          ? '후시미 지하 회랑 토벌'
          : (wordMob.dungeonId === 'dotonbori'
            ? '도톤보리 지하 상가 토벌'
            : (wordMob.dungeonId === 'okinawa'
              ? '산호 동굴 토벌'
              : (wordMob.dungeonId === 'sapporo' ? '빙설 지하 회랑 토벌' : (wordMob.dungeonId === 'sumida' ? '스미다강 지하 수로 토벌' : (wordMob.dungeonId === 'meiji' ? '메이지 숲 지하전 토벌' : '시부야 RPG 토벌')))))
      });
    }
    if (isFirstDex && mob) {
      // game.js queues a "몬스터 도감 등록 n/22" card. No ¥/XP reward —
      // completion is a title only (economy protection).
      try {
        const dex = getMobDex();
        window.dispatchEvent(new CustomEvent('kotoba:mob-dex', {
          detail: { mobId, nameJa: mob.nameJa, nameKo: mob.nameKo, found: dex.found, total: dex.total }
        }));
      } catch (e) { /* card is cosmetic */ }
    }
    save();
    return updated;
  }

  function recordGather(itemId, qty) {
    state.stats.totalGathered = (state.stats.totalGathered || 0) + (qty || 1);
    // Cycle 33: one credit per gather event (golden x3 qty must not
    // triple-count the daily GATHER quest).
    if (window.KotobaStudy && window.KotobaStudy.recordCombatProgress) {
      window.KotobaStudy.recordCombatProgress('GATHER', 1);
    }
    addItem(itemId, qty || 1);
    // Also register the gathered item word into FSRS review deck for natural learning!
    const it = D && D.ITEMS[itemId];
    if (it && window.KotobaStudy && window.KotobaStudy.registerWord) {
      window.KotobaStudy.registerWord({
        word: it.nameJa,
        reading: it.reading,
        meaning: it.nameKo,
        exampleJa: `${it.nameJa}を手に入れました。`,
        exampleKo: `${it.nameKo}을(를) 손에 넣었습니다.`,
        source: '시부야 RPG 채집/드롭'
      });
    }
  }

  function ensureDungeonProgressEntry(dungeonId) {
    const id = normalizeDungeonKey(dungeonId);
    if (!isPlainObject(state.dungeonProgress)) state.dungeonProgress = defaultDungeonProgress();
    if (!isPlainObject(state.dungeonProgress[id])) state.dungeonProgress[id] = defaultDungeonProgressEntry();
    const entry = state.dungeonProgress[id];
    if (!Array.isArray(entry.unlockedElevators) || !entry.unlockedElevators.includes(1)) {
      entry.unlockedElevators = [1].concat(Array.isArray(entry.unlockedElevators) ? entry.unlockedElevators : []);
      entry.unlockedElevators = [...new Set(entry.unlockedElevators)].sort((a, b) => a - b);
    }
    return entry;
  }

  function getDungeonProgress(dungeonId) {
    const id = normalizeDungeonKey(dungeonId);
    const entry = ensureDungeonProgressEntry(id);
    if (id === 'shibuya') {
      if (state.maxFloorReached > entry.maxFloorReached) entry.maxFloorReached = state.maxFloorReached;
      const merged = [...new Set(entry.unlockedElevators.concat(state.unlockedElevators || [1]))].sort((a, b) => a - b);
      entry.unlockedElevators = merged;
    }
    return {
      dungeonId: id,
      maxFloorReached: entry.maxFloorReached || 0,
      unlockedElevators: entry.unlockedElevators.slice(),
      bossDefeated: !!entry.bossDefeated
    };
  }

  function recordFloorReached(floor, dungeonId) {
    const id = normalizeDungeonKey(dungeonId);
    const lim = DUNGEON_LIMITS[id] ? DUNGEON_LIMITS[id].maxFloor : 100;
    const f = Math.max(1, Math.min(lim, Number(floor) || 1));
    // Cycle 33: distinct floors per day feed the DUNGEON quest.
    if (window.KotobaStudy && window.KotobaStudy.recordCombatProgress) {
      window.KotobaStudy.recordCombatProgress('DUNGEON', 1, { floor: f, dungeonId: id });
    }
    const entry = ensureDungeonProgressEntry(id);
    if (f > entry.maxFloorReached) entry.maxFloorReached = f;
    if (id === 'shibuya') {
      if (f > state.maxFloorReached) state.maxFloorReached = f;
      state.stats.floorsCleared = Math.max(state.stats.floorsCleared || 0, f);
    }
    const townId = DUNGEON_LIMITS[id] ? DUNGEON_LIMITS[id].townId : null;
    if (townId && window.KotobaStudy && window.KotobaStudy.updateTownProgress) {
      window.KotobaStudy.updateTownProgress(townId, { maxDungeonFloor: f });
    }
    save();
  }

  function unlockElevator(floor, dungeonId) {
    const id = normalizeDungeonKey(dungeonId);
    const lim = DUNGEON_LIMITS[id] ? DUNGEON_LIMITS[id].maxFloor : 100;
    const f = Math.floor(Number(floor));
    if (!Number.isFinite(f) || f < 1 || f > lim) return false;
    const entry = ensureDungeonProgressEntry(id);
    let changed = false;
    if (!entry.unlockedElevators.includes(f)) {
      entry.unlockedElevators.push(f);
      entry.unlockedElevators.sort((a, b) => a - b);
      changed = true;
    }
    if (id === 'shibuya' && !state.unlockedElevators.includes(f)) {
      state.unlockedElevators.push(f);
      state.unlockedElevators.sort((a, b) => a - b);
      changed = true;
    }
    if (changed) save();
    return changed;
  }

  function recordDungeonBossDefeated(dungeonId) {
    const id = normalizeDungeonKey(dungeonId);
    const entry = ensureDungeonProgressEntry(id);
    const isFirst = !entry.bossDefeated;
    entry.bossDefeated = true;
    const townId = DUNGEON_LIMITS[id] ? DUNGEON_LIMITS[id].townId : null;
    if (townId && window.KotobaStudy && window.KotobaStudy.updateTownProgress) {
      window.KotobaStudy.updateTownProgress(townId, { bossDefeated: true });
    }
    save();
    return isFirst;
  }

  // Cycle 553: count every completed conversation, not only first
  // completions -- the repeatable Okinawa quest became impossible
  // once first-completion lessons ran out. Dedupe by lesson key so
  // replaying the same NPC twice does not fill a 2-NPC quest.
  // Cycle 565: a conversation quest names its town ("Shibuya NPCs",
  // "Okinawa NPCs"), so only an NPC conversation in that town counts.
  // Lessons reopened from the note/codex and diary reading pass no
  // town and never fill the objective.
  function recordLessonCompleted(lessonKey, town, opts) {
    if (!town) return;
    let changed = false;
    for (const [qid, qState] of Object.entries(state.activeQuests)) {
      const def = getQuestDef(qid);
      if (def && def.objectives.some((o) => o.kind === 'lesson' && o.town === town)) {
        if (lessonKey) {
          if (!Array.isArray(qState.lessonKeys)) qState.lessonKeys = [];
          if (qState.lessonKeys.includes(lessonKey)) continue;
          qState.lessonKeys.push(lessonKey);
        }
        qState.lessons = (Number(qState.lessons) || 0) + 1;
        // Cycle 665: a counted lesson finished after wrong answers
        // (answer revealed, then retried) taints the quest reward.
        const wrong = Math.max(0, Number(opts && opts.wrongCount) || 0);
        if (wrong > 0) {
          qState.lessonQuizFails = (Number(qState.lessonQuizFails) || 0) + wrong;
        }
        changed = true;
      }
    }
    if (changed) save();
  }

  function recordShopVisit(shopId) {
    let matchedQuest = null;
    for (const [qid, qState] of Object.entries(state.activeQuests)) {
      const def = getQuestDef(qid);
      if (!def) continue;
      if (def.objectives.some((o) => o.kind === 'visit_shop' && o.targetShopId === shopId)) {
        if (!qState.visitedShops) qState.visitedShops = {};
        if (!qState.visitedShops[shopId]) {
          qState.visitedShops[shopId] = true;
          matchedQuest = def;
        }
      }
    }
    if (matchedQuest) save();
    return matchedQuest;
  }

  function getPendingDeliveryForShop(shopId) {
    for (const [qid, qState] of Object.entries(state.activeQuests)) {
      if (qState.delivered) continue;
      const def = getQuestDef(qid);
      if (def && def.type === 'deliver' && def.targetShopId === shopId) {
        return def;
      }
    }
    return null;
  }

  function markDelivered(qid) {
    const qState = state.activeQuests[qid];
    if (!qState) return false;
    qState.delivered = true;
    save();
    return true;
  }

  function formatObjectiveText(obj) {
    if (!D) return '';
    if (obj.kind === 'item') {
      const it = D.ITEMS[obj.itemId];
      return `${it ? `${it.nameJa}(${it.nameKo})` : obj.itemId} ${obj.cur}/${obj.req}`;
    }
    if (obj.kind === 'kill') {
      const m = questMobDef(obj.mobId);
      return `${m ? `${m.nameJa}(${m.nameKo})` : obj.mobId} 처치 ${obj.cur}/${obj.req}`;
    }
    if (obj.kind === 'floor') {
      if (obj.elevator && !obj.done && obj.cur >= obj.req) {
        return `지하 미궁 ${obj.req}층 엘리베이터 봉인 해제하기`;
      }
      return `지하 미궁 ${obj.req}층 도달 (최고 ${obj.cur}층)`;
    }
    if (obj.kind === 'lesson') {
      return `실전 회화 완료 ${obj.cur}/${obj.req}`;
    }
    if (obj.kind === 'visit_shop') {
      return obj.done ? '단서 장소 방문 완료' : '단서 장소 찾아 방문하기 (0/1)';
    }
    if (obj.kind === 'deliver') {
      const it = D.ITEMS[obj.itemId];
      return obj.done ? `${it ? it.nameKo : '물건'} 배달 완료` : `${it ? it.nameKo : '물건'} 배달하기 (0/1)`;
    }
    return '';
  }

  // Cycle 568: objective names carried Japanese with no reading
  // (item/kill pills and the HUD sub-line), so kanji names were
  // unreadable at the exact moment the player hunts for them.
  // Render the authored reading as ruby on the name; the caller
  // supplies its ruby builder (sentenceRubyHtml / buildRubyHtml)
  // and every other part is escaped here.
  function objectiveEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }
  function formatObjectiveHtml(obj, rubyHtml) {
    if (!D || !obj) return '';
    const name = (def, fallback) => {
      if (!def) return objectiveEsc(fallback);
      const ja = rubyHtml ? rubyHtml(def.nameJa, def.reading) : objectiveEsc(def.nameJa);
      return `${ja} · ${objectiveEsc(def.nameKo)}`;
    };
    if (obj.kind === 'item') {
      return `${name(D.ITEMS[obj.itemId], obj.itemId)} ${obj.cur}/${obj.req}`;
    }
    if (obj.kind === 'kill') {
      return `${name(questMobDef(obj.mobId), obj.mobId)} 처치 ${obj.cur}/${obj.req}`;
    }
    if (obj.kind === 'deliver') {
      const it = D.ITEMS[obj.itemId];
      const label = it ? name(it, obj.itemId) : '물건';
      return obj.done ? `${label} 배달 완료` : `${label} 배달하기 (0/1)`;
    }
    return objectiveEsc(formatObjectiveText(obj));
  }

  // --- CYCLE 13: LANDMARK STAMP RALLY + STREET FURNITURE ---
  function stampSpots() {
    return (D && D.STAMP_SPOTS) || [];
  }
  function getStampCount() {
    if (!state.stamps || typeof state.stamps !== 'object') state.stamps = {};
    return stampSpots().filter((s) => state.stamps[s.id]).length;
  }
  function isStamped(spotId) {
    return !!(state.stamps && state.stamps[spotId]);
  }
  function nextUnstampedSpot(zone, player) {
    const candidates = stampSpots()
      .filter((s) => (!zone || s.zone === zone) && !isStamped(s.id));
    if (!candidates.length) return null;
    // Cycle 116: the bus-stop guide used data order, so it could send
    // the player across the map past a nearer missing stamp. When a
    // player position is available, guide to the nearest candidate in
    // that zone (city/outskirts coordinates are not comparable).
    if (player && Number.isFinite(player.x) && Number.isFinite(player.z)) {
      return candidates.slice().sort((a, b) =>
        Math.hypot(a.x - player.x, a.z - player.z)
        - Math.hypot(b.x - player.x, b.z - player.z))[0];
    }
    return candidates[0];
  }
  // Cycle 116: one read model for the map's stamp-rally guide. The
  // rally previously had no list surface at all: 19 spots were only
  // discoverable from nearby world labels, the bus stop named one
  // city spot, and the ending showed a bare count. Status separates
  // first collection, today's repeat-photo reward, and already
  // visited today so revisit guidance is honest.
  function getStampRally(player) {
    const today = farmTodayStr();
    const hasPlayer = !!(player && Number.isFinite(player.x) && Number.isFinite(player.z));
    const spots = stampSpots().map((spot) => {
      const rec = state.stamps && state.stamps[spot.id];
      const collected = !!rec;
      const lastDay = collected && typeof rec.lastDay === 'string' ? rec.lastDay : '';
      const status = !collected ? 'missing' : (lastDay === today ? 'today' : 'revisit');
      return {
        ...spot,
        collected,
        status,
        first: collected ? (Number(rec.first) || null) : null,
        lastDay,
        revisitAvailable: status === 'revisit',
        dist: spot.zone === 'city' && hasPlayer
          ? Math.round(Math.hypot(spot.x - player.x, spot.z - player.z))
          : null
      };
    });
    const zoneStats = (zone) => {
      const rows = spots.filter((s) => s.zone === zone);
      return {
        total: rows.length,
        collected: rows.filter((s) => s.collected).length,
        missing: rows.filter((s) => s.status === 'missing').length,
        revisitAvailable: rows.filter((s) => s.revisitAvailable).length
      };
    };
    const collected = spots.filter((s) => s.collected).length;
    const milestone = ((D && D.STAMP_MILESTONES) || [])
      .find((m) => m.count > collected) || null;
    const nearestCity = (status) => spots
      .filter((s) => s.zone === 'city' && s.status === status)
      .sort((a, b) => (a.dist === null ? Infinity : a.dist)
        - (b.dist === null ? Infinity : b.dist))[0] || null;
    return {
      spots,
      total: spots.length,
      collected,
      missing: spots.filter((s) => s.status === 'missing').length,
      revisitAvailable: spots.filter((s) => s.revisitAvailable).length,
      visitedToday: spots.filter((s) => s.status === 'today').length,
      city: zoneStats('city'),
      outskirts: zoneStats('outskirts'),
      nextMilestone: milestone
        ? { ...milestone, remaining: milestone.count - collected }
        : null,
      nearestUncollected: nearestCity('missing'),
      nearestRevisit: nearestCity('revisit')
    };
  }
  // First visit: XP/yen + spot word into the FSRS deck + milestone check.
  // Repeat visit: small yen once per day per spot (anti-farm cap).
  function collectStamp(spot) {
    if (!spot || !spot.id) return { ok: false, msg: '명소를 찾을 수 없습니다.' };
    if (!state.stamps || typeof state.stamps !== 'object') state.stamps = {};
    const today = farmTodayStr();
    const prev = state.stamps[spot.id];
    const Study = window.KotobaStudy;
    if (prev) {
      if (prev.lastDay === today) {
        return { ok: true, repeat: true, alreadyToday: true, count: getStampCount(), total: stampSpots().length,
          msg: `${spot.nameJa} (${spot.nameKo}) — 오늘 사진은 이미 찍었어요. 도장 ${getStampCount()}/${stampSpots().length}` };
      }
      prev.lastDay = today;
      save();
      if (Study && Study.awardReward) Study.awardReward({ xp: 3, yen: 30 });
      return { ok: true, repeat: true, count: getStampCount(), total: stampSpots().length,
        msg: `${spot.nameJa} 재방문 사진! +¥30 · 도장 ${getStampCount()}/${stampSpots().length}` };
    }
    state.stamps[spot.id] = { first: Date.now(), lastDay: today };
    save();
    const count = getStampCount();
    const total = stampSpots().length;
    let milestone = null;
    const ms = ((D && D.STAMP_MILESTONES) || []).find((m) => m.count === count);
    if (Study && Study.registerWord && spot.word) {
      Study.registerWord({
        word: spot.word, reading: spot.wordReading || '', meaning: spot.wordMeaning || '',
        exampleJa: spot.exampleJa || '', exampleKo: spot.exampleKo || '',
        source: '명소 도장 랠리'
      });
    }
    if (Study && Study.awardReward) {
      Study.awardReward({ xp: 15, stamps: 1, yen: 200 });
      if (ms) {
        milestone = ms;
        Study.awardReward({ xp: ms.xp, stamps: 2, yen: ms.yen });
      }
    }
    // Cycle 16: first stamp collection only (repeat visits grant none).
    const petBond = Study && Study.addPetBond ? Study.addPetBond(2, { kind: 'stamp' }) : null;
    return { ok: true, first: true, count, total, milestone, petBond,
      msg: `명소 도장 수집! ${spot.nameJa} (${spot.nameKo}) ${count}/${total} · +¥200${milestone ? ` · ${milestone.label} +¥${milestone.yen.toLocaleString()}` : ''}` };
  }

  // Vending drink: paid from yen, consumed on the spot (buff applied
  // here, heal amounts returned for the caller to apply to HP/SP).
  function buyVendingDrink(itemId, opts) {
    const gate = requireShopCategory('vending');
    if (!gate.ok) return gate;
    const menu = (D && D.VENDING) || [];
    const entry = menu.find((v) => v.itemId === itemId);
    const it = D && D.ITEMS[itemId];
    const Study = window.KotobaStudy;
    if (!entry || !it || !Study) return { ok: false, msg: '구매 불가' };
    // Cycle 584: drinks are consumed on the spot, so at full HP+SP a
    // pure-heal drink (ocha/ramune) burned yen for zero benefit --
    // the bag/quick-potion guards never covered the vending path.
    // Buff drinks stay buyable for the buff.
    const o = opts || {};
    const hasBuff = !!(it.buffAtkPct || it.buffDropPct);
    const hpFull = typeof o.hp === 'number' && typeof o.maxHp === 'number'
      && o.maxHp > 0 && o.hp >= o.maxHp;
    const spFull = typeof o.sp === 'number' && typeof o.maxSp === 'number'
      && o.maxSp > 0 && o.sp >= o.maxSp;
    if (!hasBuff && hpFull && spFull) {
      return { ok: false, reason: 'hp_full', msg: 'HP와 SP가 이미 가득해요.' };
    }
    // Cycle 590: same zero-benefit trap for buff drinks -- at full
    // gauges with the buff already covered, buying burns yen for
    // nothing (the drink is consumed on the spot).
    if (hasBuff && hpFull && spFull
      && isBuffCovered(it.buffAtkPct, it.buffDropPct, it.buffDurationSec)) {
      return { ok: false, reason: 'buff_no_benefit',
        msg: 'HP·SP 가득 · 더 강한 버프가 이미 있어요. 지금 써도 효과가 없어요.' };
    }
    if (Study.profile.yen < entry.price) {
      return { ok: false, msg: `¥${entry.price.toLocaleString()}이 필요합니다. (보유 ¥${Study.profile.yen.toLocaleString()})` };
    }
    Study.profile.yen -= entry.price;
    Study.saveProfile();
    let buffNote = '';
    if ((it.buffAtkPct || it.buffDropPct) && it.buffDurationSec) {
      buffNote = applyBuff(it.nameKo, it.buffAtkPct || 0, it.buffDropPct || 0, it.buffDurationSec).note;
    }
    if (!state.street || typeof state.street !== 'object') state.street = { postboxDay: '', vendingBuys: 0 };
    state.street.vendingBuys = (Number(state.street.vendingBuys) || 0) + 1;
    save();
    // Word discovery: the machine itself + the drink.
    if (Study.registerWord) {
      Study.registerWord({
        word: '自動販売機', reading: 'じどうはんばいき', meaning: '자동판매기',
        exampleJa: '自動販売機でお茶を買いました。', exampleKo: '자판기에서 차를 샀습니다.',
        source: '시부야 거리 자판기'
      });
      Study.registerWord({
        word: it.nameJa, reading: it.reading, meaning: it.nameKo,
        exampleJa: `${it.nameJa}を飲みました。`, exampleKo: `${it.nameKo}을(를) 마셨습니다.`,
        source: '시부야 거리 자판기'
      });
    }
    return { ok: true, item: it, price: entry.price, healHp: it.healHp || 0, healSp: it.healSp || 0,
      msg: `자동판매기에서 ${it.nameJa}(${it.nameKo}) 한 잔! -¥${entry.price.toLocaleString()} · HP +${it.healHp || 0} · SP +${it.healSp || 0}${it.buffAtkPct ? ` · 공격력 +${it.buffAtkPct}% 버프` : ''}${buffNote}` };
  }

  // Cycle 182 (user feedback): street furniture taught one word per
  // kind. Each kind now has a topic pool; every touch registers the
  // next uncollected word, so revisiting a spot keeps teaching.
  // [word, reading, meaningKo, exampleJa, exampleKo]
  const STREET_WORD_POOLS = {
    bike: [
      ['自転車', 'じてんしゃ', '자전거', '自転車のベルを鳴らしました。', '자전거 벨을 울렸습니다.'],
      ['ベル', 'べる', '벨', 'ベルを鳴らして知らせます。', '벨을 울려 알립니다.'],
      ['駐輪場', 'ちゅうりんじょう', '자전거 주차장', '駐輪場に自転車を止めます。', '자전거 주차장에 자전거를 세웁니다.'],
      ['鍵', 'かぎ', '열쇠', '鍵をかけてください。', '열쇠를 잠가 주세요.'],
      ['タイヤ', 'たいや', '타이어', 'タイヤの空気を入れます。', '타이어에 공기를 넣습니다.'],
      ['ヘルメット', 'へるめっと', '헬멧', 'ヘルメットをかぶります。', '헬멧을 씁니다.']
    ],
    bus: [
      ['バス停', 'バスてい', '버스 정류장', '一番近いバス停はどこですか？', '가장 가까운 버스 정류장은 어디인가요?'],
      ['時刻表', 'じこくひょう', '시간표', '時刻表で次のバスを確認します。', '시간표로 다음 버스를 확인합니다.'],
      ['運賃', 'うんちん', '운임(요금)', '運賃はいくらですか？', '요금은 얼마인가요?'],
      ['乗り場', 'のりば', '타는 곳', '乗り場はあちらです。', '타는 곳은 저쪽입니다.'],
      ['終点', 'しゅうてん', '종점', 'このバスは渋谷が終点です。', '이 버스는 시부야가 종점입니다.'],
      ['降りる', 'おりる', '내리다', '次の停留所で降ります。', '다음 정류장에서 내립니다.'],
      ['渋滞', 'じゅうたい', '교통 체증', '渋滞でバスが遅れています。', '교통 체증으로 버스가 늦고 있어요.'],
      ['回数券', 'かいすうけん', '회수권', '回数券を使うとお得です。', '회수권을 쓰면 이득이에요.']
    ],
    planter: [
      ['花', 'はな', '꽃', '花の香りがします。', '꽃 향기가 납니다.'],
      ['香り', 'かおり', '향기', 'いい香りがします。', '좋은 향기가 납니다.'],
      ['葉っぱ', 'はっぱ', '잎', '葉っぱが風に揺れています。', '잎이 바람에 흔들리고 있어요.'],
      ['水やり', 'みずやり', '물 주기', '毎朝、水やりをします。', '매일 아침 물을 줍니다.'],
      ['咲く', 'さく', '피다', '花が咲きました。', '꽃이 피었습니다.'],
      ['種', 'たね', '씨앗', '種をまきます。', '씨앗을 뿌립니다.']
    ],
    postbox: [
      ['郵便ポスト', 'ゆうびんポスト', '우체통', '郵便ポストに手紙を入れました。', '우체통에 편지를 넣었습니다.'],
      ['手紙', 'てがみ', '편지', '手紙を書きました。', '편지를 썼습니다.'],
      ['切手', 'きって', '우표', '切手を貼ってください。', '우표를 붙여 주세요.'],
      ['封筒', 'ふうとう', '봉투', '封筒に入れます。', '봉투에 넣습니다.'],
      ['宛先', 'あてさき', '수신인(받는 사람)', '宛先を書きます。', '받는 사람을 씁니다.'],
      ['配達', 'はいたつ', '배달', '配達は明日です。', '배달은 내일입니다.']
    ]
  };
  const STREET_POOL_LABELS = { bike: '자전거', bus: '버스', planter: '꽃·화단', postbox: '우편' };
  function streetWordProgress(kind) {
    const pool = STREET_WORD_POOLS[kind] || [];
    const Study = window.KotobaStudy;
    const collected = Study && Study.codexState
      ? pool.filter(([word, reading, meaning]) => Study.codexState({ word, reading, meaning }) === 'collected').length
      : 0;
    return { collected, total: pool.length };
  }
  // Registers the next uncollected pool word. Returns
  // { added, word, reading, meaning, collected, total, label }.
  function touchStreetProp(kind) {
    const pool = STREET_WORD_POOLS[kind];
    const Study = window.KotobaStudy;
    if (!pool || !Study || !Study.registerWord) return false;
    const next = pool.find(([word, reading, meaning]) => !Study.codexState
      || Study.codexState({ word, reading, meaning }) !== 'collected') || pool[pool.length - 1];
    const [word, reading, meaning, exampleJa, exampleKo] = next;
    const added = Study.registerWord({
      word, reading, meaning, exampleJa, exampleKo,
      source: `시부야 거리 가구 · ${STREET_POOL_LABELS[kind] || kind}`
    });
    const progress = streetWordProgress(kind);
    return { added, word, reading, meaning, label: STREET_POOL_LABELS[kind] || kind, ...progress };
  }

  // Postbox: one letter per day — an uncollected word becomes "seen"
  // (codex middle stage) plus a small yen enclosure.
  function openPostboxLetter() {
    if (!state.street || typeof state.street !== 'object') state.street = { postboxDay: '', vendingBuys: 0 };
    const today = farmTodayStr();
    if (state.street.postboxDay === today) {
      return { ok: true, alreadyToday: true, msg: '오늘 편지는 이미 확인했어요. 내일 또 와보세요! (郵便ポスト)' };
    }
    state.street.postboxDay = today;
    save();
    const Study = window.KotobaStudy;
    let word = null;
    if (Study && Study.pickUncollectedWord) word = Study.pickUncollectedWord();
    if (word && Study.markSeenWords) Study.markSeenWords(word);
    // Cycle 182: daily letter also teaches the next postal-pool word.
    const postal = touchStreetProp('postbox');
    if (Study && Study.awardReward) Study.awardReward({ xp: 5, yen: 50 });
    const postalNote = postal && postal.added
      ? ` 우편 단어 ${postal.word}(${postal.reading}) = ${postal.meaning} 등록 (${postal.collected}/${postal.total})`
      : '';
    return { ok: true, word,
      letter: { opened: true, wordFound: !!word,
        postalAdded: !!(postal && postal.added),
        postalCollected: postal ? postal.collected : 0,
        postalTotal: postal ? postal.total : 0 },
      msg: (word
        ? `편지 도착! 새 단어 발견: ${word.word}(${word.reading}) — 도감에서 확인하세요. +¥50`
        : '편지 도착! 응원의 메시지 +¥50') + postalNote };
  }

  // --- NG+ (cycle 20) ---
  function getNgPlus() {
    const cycle = (state.ngPlus && state.ngPlus.cycle) || 0;
    return {
      cycle,
      runLabel: cycle > 0 ? `${cycle + 1}회차` : '1회차',
      title: cycle > 0 ? `${cycle + 1}회차 言霊使い` : '言霊使い',
      mainRewardMult: 1 + 0.25 * cycle,
      enemyHpMult: enemyScaleForCycle(cycle).hpMult,
      enemyAtkMult: enemyScaleForCycle(cycle).atkMult,
      canStart: !!(state.endingSeen
        || (D && D.QUESTS.some((q) => q.story && q.story.ending && state.completedQuests.includes(q.id))))
    };
  }
  // Resets ONLY the main chain (completed/active/storyFlags/ending).
  // Inventory, weapons, elevators, stamps and every study asset
  // (deck, affinity, regular stamps, pet bond) persist untouched.
  function startNgPlus() {
    if (!getNgPlus().canStart || !D) return { ok: false, msg: '엔딩을 본 뒤에 회차를 시작할 수 있어요.' };
    const mainIds = D.QUESTS.filter((q) => q.chain === 'main').map((q) => q.id);
    state.completedQuests = state.completedQuests.filter((id) => !mainIds.includes(id));
    for (const id of mainIds) {
      delete state.activeQuests[id];
      if (state.storyFlags) delete state.storyFlags[id];
    }
    state.endingSeen = false;
    if (!isPlainObject(state.ngPlus)) state.ngPlus = { cycle: 0, startedAt: 0 };
    state.ngPlus.cycle = (state.ngPlus.cycle || 0) + 1;
    state.ngPlus.startedAt = Date.now();
    // Cycle 576: NG+ also starts with no active main — m1 shows as
    // available (!) at 라멘집 대장 and is re-accepted by dialogue.
    state.trackedQuestId = Object.keys(state.activeQuests)[0] || null;
    save();
    // Cycle 399: NG+ start is the rarest milestone in the game;
    // announce it so game.js can celebrate (queued until the RPG
    // dialog closes). Only on the success path, after save().
    try {
      window.dispatchEvent(new CustomEvent('kotoba:ngplus-start', {
        detail: { cycle: state.ngPlus.cycle }
      }));
    } catch (e) { /* non-browser harness */ }
    const scale = getEnemyScale();
    return { ok: true, cycle: state.ngPlus.cycle, msg: `${state.ngPlus.cycle + 1}회차 시작! 메인 퀘스트 보상 +${state.ngPlus.cycle * 25}% · 적 HP +${Math.round((scale.hpMult - 1) * 100)}% / 공격 +${Math.round((scale.atkMult - 1) * 100)}% · 도감·장비·호감도는 그대로예요. 라멘집 대장에게 말을 걸어 첫 부탁을 받아보세요.` };
  }

  window.KotobaRpg = {
    state,
    save,
    flushSave,
    cancelPendingSave,
    getSaveSyncState: () => ({ baseRev, tabId }),
    getStampCount,
    isStamped,
    nextUnstampedSpot,
    getStampRally,
    collectStamp,
    buyVendingDrink,
    openPostboxLetter,
    touchStreetProp,
    streetWordProgress,
    getItemCount,
    addItem,
    removeItem,
    getInventoryList,
    canUseConsumable,
    isBuffCovered,
    getFieldHealingItems,
    getQuestReservedCount,
    useConsumable,
    sellMaterial,
    getSellPrice,
    noteFloorVisit,
    farmMultForVisits,
    scaleFloorReward,
    chestItemPlan,
    noteOutskirtsFarm,
    claimRareFloor,
    OUTSKIRTS_FULL_PER_DAY,
    OUTSKIRTS_DECAY_PER_DAY,
    DUNGEON_FLOOR_DECAY_VISITS,
    isChestClaimedToday,
    noteChestOpened,
    claimChest,
    buyShopItem,
    buyRamenBuff,
    getWeapon,
    weaponPrerequisite,
    levelGrowth,
    enemyScaleForCycle,
    getEnemyScale,
    GROWTH,
    canCraftWeapon,
    getMaterialSources,
    getWeaponReadiness,
    craftOrEquipWeapon,
    getCraftRecipes,
    canCraftRecipe,
    craftRecipe,
    getItemUses,
    grantWeaponDirectly,
    getActiveBuff,
    getBuffHudState,
    mergeBuff,
    normalizeBuff,
    setBuffClockPaused,
    getComputedStats,
    getQuestDef,
    getAvailableQuests,
    getNpcQuests,
    questMarkHtml,
    getQuestPreview,
    getDungeonFloorGuide,
    listDungeonGuides,
    getOutskirtsGuide,
    getCombatGuide,
    getElementGuide,
    getMainStoryGuide,
    getBuffGuide,
    getRecoveryGuide,
    getActiveQuests,
    isQuestReadyToComplete,
    getTrackedQuest,
    setTrackedQuest,
    getStoryFlag,
    setStoryFlag,
    consumePetSnack,
    acceptQuest,
    completeQuest,
    recordKill,
    recordWorldKill,
    getMobDex,
    seedMobDexFromDeck,
    recordGather,
    DUNGEON_LIMITS,
    getDungeonProgress,
    recordFloorReached,
    unlockElevator,
    recordDungeonBossDefeated,
    bossRewardDecision,
    claimBossReward,
    DUNGEON_BOSS_DECAY_PER_DAY,
    sideQuestRewardDecision,
    claimSideQuestReward,
    SIDE_QUEST_DECAY_PER_DAY,
    eventShrineReward,
    isEventShrineClaimedToday,
    claimEventShrine,
    noteDungeonQuizFail,
    dungeonQuizFailCount,
    dungeonQuizRetryMult,
    roomClearReward,
    claimRoomClear,
    recordLessonCompleted,
    recordShopVisit,
    getPendingDeliveryForShop,
    markDelivered,
    noteDeliveryQuizFail,
    deliveryQuizFailCount,
    deliveryQuizRewardDecision,
    lessonQuestQuizFailCount,
    lessonQuizRewardDecision,
    formatObjectiveText,
    formatObjectiveHtml,
    getNgPlus,
    startNgPlus
  };
})();
