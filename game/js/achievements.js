// Cycle 24: achievements — 33 kinds x 3 tiers (cycle 38 purification,
// cycle 106 grammar/idiom codex quizzes) (동/은/금), title-only
// rewards (no ¥/XP, economy protection per cycle 23 benchmarking).
// Every metric is derived from records that already exist (study
// profile + RPG state), so existing players unlock retroactively.
// The first-ever evaluation is silent (no toast spam for the backlog);
// later unlocks announce once per batch. Unlocks never revoke, even
// when a metric drops (NG+ resets the main quest chain).
// Loads in the rpg lazy chain (rpg-data -> quest-system -> this), so
// boot parsing is unchanged and the guild hub always has it ready.
(function () {
  'use strict';
  var STORAGE_KEY = 'kotoba_achievements_v1';
  var TIER_LABELS = ['', '동', '은', '금'];

  // cat: 학습 / 전투·탐험 / 관계 / 생활·성장. tiers: [동, 은, 금]
  // thresholds on the metric. title: granted at 금, equippable as the
  // representative title shown in the guild header.
  var DEFS = [
    // --- 학습 (10) ---
    { id: 'words', cat: '학습', name: '단어 수집가', unit: '개', tiers: [10, 100, 400], title: '언령 수집가', desc: '도감에 단어를 수집하기' },
    { id: 'seen', cat: '학습', name: '첫 만남', unit: '개', tiers: [25, 200, 600], title: '시부야 관찰자', desc: '새 단어를 발견(도감 중간 단계)하기' },
    { id: 'reviews', cat: '학습', name: '기억의 언령', unit: '회', tiers: [10, 100, 500], title: '기억의 수호자', desc: 'FSRS 복습 누적 완료' },
    { id: 'streak', cat: '학습', name: '매일의 약속', unit: '일', tiers: [3, 7, 30], title: '꾸준함의 화신', desc: '연속 학습일 달성' },
    { id: 'keigo', cat: '학습', name: '경어의 길', unit: '개', tiers: [5, 30, 100], title: '경어 마스터', desc: '경어 레슨 완료' },
    { id: 'diaries', cat: '학습', name: '시부야 일기', unit: '편', tiers: [3, 20, 60], title: '일기장의 주인', desc: '일기 퀴즈 완료' },
    { id: 'quotes', cat: '학습', name: '명대사 수집', unit: '개', tiers: [3, 12, 24], title: '명대사 수집가', desc: '애니 명대사 퀴즈 완료' },
    { id: 'writings', cat: '학습', name: '한 줄 작문', unit: '회', tiers: [1, 10, 30], title: '한 줄 작가', desc: '일본어 작문·첨삭 완료' },
    { id: 'grammar', cat: '학습', name: '문법의 차이', unit: '개', tiers: [5, 30, 80], title: '문법 탐정', desc: '문법 도감 퀴즈 완료' },
    { id: 'idioms', cat: '학습', name: '관용구 수집', unit: '개', tiers: [5, 30, 80], title: '관용구 박사', desc: '관용구 도감 퀴즈 완료' },
    // --- 전투·탐험 (10) ---
    { id: 'kills', cat: '전투·탐험', name: '모지바케 토벌', unit: '회', tiers: [10, 100, 500], title: '언령 사냥꾼', desc: '몬스터 처치 누적' },
    { id: 'mobdex', cat: '전투·탐험', name: '생태 조사', unit: '종', tiers: [5, 12, 22], title: '시부야 생태학자', desc: '몬스터 도감 등록' },
    { id: 'floor', cat: '전투·탐험', name: '미궁 답파', unit: '층', tiers: [5, 10, 20], title: '미궁 탐험가', desc: '지하 미궁 최고 도달 층' },
    { id: 'gather', cat: '전투·탐험', name: '요요기 채집', unit: '개', tiers: [10, 100, 300], title: '요요기 채집꾼', desc: '재료 채집 누적' },
    { id: 'signs', cat: '전투·탐험', name: '간판 해독', unit: '회', tiers: [5, 30, 100], title: '간판 해독자', desc: '간판 퀴즈 정답 누적' },
    { id: 'parries', cat: '전투·탐험', name: '언령 카운터', unit: '회', tiers: [1, 10, 30], title: '카운터의 달인', desc: '보스 패링 성공 누적' },
    { id: 'stamps', cat: '전투·탐험', name: '명소 도장 랠리', unit: '곳', tiers: [3, 9, 15], title: '시부야 순례자', desc: '명소 도장 수집' },
    { id: 'main', cat: '전투·탐험', name: '메인 스토리', unit: '개', tiers: [2, 5, 8], title: '시부야 해방자', desc: '메인 퀘스트 완료' },
    { id: 'side', cat: '전투·탐험', name: '마을의 해결사', unit: '종', tiers: [2, 4, 6], title: '길드의 해결사', desc: '사이드 퀘스트 종류 완료' },
    { id: 'weapons', cat: '전투·탐험', name: '명검 수집', unit: '자루', tiers: [2, 3, 5], title: '명검 수집가', desc: '카타나 보유' },
    // --- 관계 (6) ---
    { id: 'petbond', cat: '관계', name: '왕왕이와 유대', unit: 'pt', tiers: [30, 150, 400], title: '언령 파트너', desc: '파트너 유대 포인트(최고 품종)' },
    { id: 'petfeeds', cat: '관계', name: '간식 시간', unit: '회', tiers: [3, 20, 50], title: '간식 담당', desc: '파트너에게 간식 주기 누적' },
    { id: 'affinityshops', cat: '관계', name: '동네 인기', unit: '곳', tiers: [1, 5, 15], title: '동네 인기인', desc: '호감도 Lv.2 이상 상점' },
    { id: 'affinitymax', cat: '관계', name: '깊은 인연', unit: 'pt', tiers: [15, 30, 50], title: '시부야 가족', desc: '상점 대표 최고 호감도' },
    { id: 'regularshops', cat: '관계', name: '단골 도장', unit: '곳', tiers: [1, 5, 15], title: '단골손님', desc: '단골 Lv.1 이상 상점' },
    { id: 'menus', cat: '관계', name: '메뉴 완성', unit: '곳', tiers: [1, 5, 15], title: '메뉴 정복자', desc: '상점 메뉴 완성도 달성' },
    // --- 생활·성장 (6) ---
    { id: 'level', cat: '생활·성장', name: '언령술사의 성장', unit: 'Lv', tiers: [3, 10, 20], title: '언령술사', desc: '플레이어 레벨 (프레스티지 Lv.30까지)' },
    { id: 'purification', cat: '생활·성장', name: '정화의 단계', unit: '단계', tiers: [1, 3, 5], title: '정화의 화신', desc: '시부야 정화 단계 달성 (100% 이후 누적)' },
    { id: 'vending', cat: '생활·성장', name: '자판기 사랑', unit: '회', tiers: [1, 10, 30], title: '자판기 단골', desc: '거리 자판기 음료 구매 누적' },
    { id: 'bookmarks', cat: '생활·성장', name: '북마크', unit: '개', tiers: [5, 20, 50], title: '형광펜 장인', desc: '학습 항목 북마크' },
    { id: 'wardrobe', cat: '생활·성장', name: '시부야 패션', unit: '벌', tiers: [1, 4, 8], title: '시부야 패셔니스타', desc: '코스튬 보유' },
    { id: 'elevators', cat: '생활·성장', name: '미궁 단축로', unit: '곳', tiers: [2, 3, 5], title: '미궁 단축왕', desc: '미궁 엘리베이터 해금' },
    { id: 'ngplus', cat: '생활·성장', name: '새로운 회차', unit: '회차', tiers: [1, 2, 3], title: '회귀자', desc: 'NG+ 회차 시작 누적' }
  ];
  var DEF_BY_ID = {};
  DEFS.forEach(function (d) { DEF_BY_ID[d.id] = d; });

  function isPlainObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function num(v) { return (typeof v === 'number' && Number.isFinite(v) && v > 0) ? v : 0; }
  function countKeys(o) { return isPlainObject(o) ? Object.keys(o).length : 0; }

  // Cycle 655: village-dungeon monsters (48 species outside the
  // base 22-monster dex) also land in state.mobDex via recordKill,
  // so counting every key let village kills alone unlock the
  // 생태 조사 gold tier/title while the dex tab showed 0/22. Count
  // only dex species when the roster is known; fall back to the
  // raw key count before rpg-data loads.
  /*MOBDEX-COUNT-CORE-START*/
  function mobDexFoundCount(entries, monsters) {
    var dex = (monsters && typeof monsters === 'object'
      && !Array.isArray(monsters)) ? Object.keys(monsters) : [];
    var have = (entries && typeof entries === 'object'
      && !Array.isArray(entries)) ? entries : {};
    if (!dex.length) return Object.keys(have).length;
    return dex.filter(function (id) { return !!have[id]; }).length;
  }
  /*MOBDEX-COUNT-CORE-END*/

  // --- Metrics: derived only from existing records (retroactive). ---
  function collectMetrics(profile, rpgState, rpgData) {
    var p = isPlainObject(profile) ? profile : {};
    var s = isPlainObject(rpgState) ? rpgState : {};
    var completed = isPlainObject(p.completed) ? p.completed : {};
    var deck = isPlainObject(p.fsrsDeck) ? p.fsrsDeck : {};
    var reviews = 0;
    Object.keys(deck).forEach(function (k) {
      var card = deck[k];
      if (isPlainObject(card)) reviews += num(card.reps);
    });
    var petBond = isPlainObject(p.petBond) ? p.petBond : {};
    var petBondMax = 0, petFeeds = 0;
    ['shiba', 'poodle', 'beagle', 'pomeranian'].forEach(function (id) {
      var b = isPlainObject(petBond[id]) ? petBond[id] : {};
      petBondMax = Math.max(petBondMax, num(b.pts));
      petFeeds += num(b.feeds);
    });
    var affinity = isPlainObject(p.npcAffinity) ? p.npcAffinity : {};
    var affinityShops = 0, affinityMax = 0;
    Object.keys(affinity).forEach(function (k) {
      var pts = isPlainObject(affinity[k]) ? num(affinity[k].pts) : 0;
      if (pts >= 15) affinityShops++; // Lv.2 threshold (study-engine)
      affinityMax = Math.max(affinityMax, pts);
    });
    var regular = isPlainObject(p.shopRegular) ? p.shopRegular : {};
    var regularShops = 0, menus = 0;
    Object.keys(regular).forEach(function (k) {
      var r = isPlainObject(regular[k]) ? regular[k] : {};
      if (num(r.board) + num(r.display) + num(r.seat) >= 3) regularShops++; // 단골 Lv.1
      if (r.menuRewarded === true) menus++;
    });
    var quests = (rpgData && Array.isArray(rpgData.QUESTS)) ? rpgData.QUESTS : [];
    var chainOf = {};
    quests.forEach(function (q) { if (q && q.id) chainOf[q.id] = q.chain; });
    var mainDone = 0, sideDone = 0;
    (Array.isArray(s.completedQuests) ? s.completedQuests : []).forEach(function (id) {
      if (chainOf[id] === 'main') mainDone++;
      else if (chainOf[id] === 'side') sideDone++;
    });
    var ngCycle = isPlainObject(s.ngPlus) ? num(s.ngPlus.cycle) : 0;
    // NG+ resets the main chain; a finished run still counts as 8.
    if (s.endingSeen === true || ngCycle > 0) mainDone = Math.max(mainDone, 8);
    var stats = isPlainObject(s.stats) ? s.stats : {};
    return {
      words: countKeys(deck),
      seen: countKeys(p.seenWords),
      reviews: reviews,
      streak: num(p.streakDays),
      keigo: Array.isArray(completed.keigo) ? completed.keigo.length : 0,
      diaries: Array.isArray(completed.diaries) ? completed.diaries.length : 0,
      quotes: Array.isArray(completed.quotes) ? completed.quotes.length : 0,
      grammar: Array.isArray(completed.grammar) ? completed.grammar.length : 0,
      idioms: Array.isArray(completed.idioms) ? completed.idioms.length : 0,
      writings: num(completed.writings),
      kills: num(stats.totalKills),
      mobdex: mobDexFoundCount(s.mobDex, rpgData && rpgData.MONSTERS),
      floor: Math.max(num(s.maxFloorReached), num(stats.floorsCleared)),
      gather: num(stats.totalGathered),
      signs: num(completed.signs),
      parries: num(completed.parries),
      stamps: countKeys(s.stamps),
      main: mainDone,
      side: sideDone,
      weapons: Array.isArray(s.ownedWeapons) ? s.ownedWeapons.length : 0,
      petbond: petBondMax,
      petfeeds: petFeeds,
      affinityshops: affinityShops,
      affinitymax: affinityMax,
      regularshops: regularShops,
      menus: menus,
      level: num(p.level),
      purification: (function () {
        var total = num(p.purifiedTotal) || num(p.purifiedPct);
        return total < 100 ? 0 : 1 + Math.floor((total - 100) / 100);
      })(),
      vending: isPlainObject(s.street) ? num(s.street.vendingBuys) : 0,
      bookmarks: Array.isArray(p.bookmarks) ? p.bookmarks.length : 0,
      wardrobe: (isPlainObject(p.wardrobe) && Array.isArray(p.wardrobe.owned)) ? p.wardrobe.owned.length : 0,
      elevators: Array.isArray(s.unlockedElevators) ? s.unlockedElevators.length : 0,
      ngplus: ngCycle
    };
  }

  function tierFor(def, value) {
    var t = 0;
    for (var i = 0; i < def.tiers.length; i++) if (value >= def.tiers[i]) t = i + 1;
    return t;
  }

  // --- Stored state ---
  function sanitize(raw) {
    var out = { unlocked: {}, equippedTitle: null, seeded: false };
    if (!isPlainObject(raw)) return out;
    if (isPlainObject(raw.unlocked)) {
      Object.keys(raw.unlocked).forEach(function (id) {
        if (!DEF_BY_ID[id]) return;
        var t = Math.floor(num(raw.unlocked[id]));
        if (t > 0) out.unlocked[id] = Math.min(3, t);
      });
    }
    if (typeof raw.equippedTitle === 'string' && DEF_BY_ID[raw.equippedTitle]
        && out.unlocked[raw.equippedTitle] >= 3) {
      out.equippedTitle = raw.equippedTitle;
    }
    out.seeded = raw.seeded === true;
    return out;
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return sanitize(JSON.parse(raw));
    } catch (e) { /* corrupt: start clean, metrics re-derive tiers */ }
    return sanitize(null);
  }
  var state = load();
  var saveFailureNotified = false;
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {
      // Cycle 37: surface save failure once per session.
      if (!saveFailureNotified) {
        saveFailureNotified = true;
        try {
          window.dispatchEvent(new CustomEvent('kotoba:storage-recovered', {
            detail: { message: '업적 기록 저장에 실패했어요. 브라우저 저장 공간을 확인해 주세요.' }
          }));
        } catch (e2) { /* toast is cosmetic */ }
      }
    }
  }

  // Evaluate current metrics against stored tiers. First-ever run
  // (seeded=false) unlocks retroactively in silence. Returns the list
  // of newly unlocked {def, tier} (empty on the silent first run).
  function evaluate(opts) {
    var silent = !state.seeded || (opts && opts.silent === true);
    var profile = window.KotobaStudy ? window.KotobaStudy.profile : null;
    var rpgState = window.KotobaRpg ? window.KotobaRpg.state : null;
    var metrics = collectMetrics(profile, rpgState, window.KotobaRpgData);
    var fresh = [];
    var changed = false;
    DEFS.forEach(function (def) {
      var tier = tierFor(def, metrics[def.id] || 0);
      var prev = state.unlocked[def.id] || 0;
      if (tier > prev) {
        state.unlocked[def.id] = tier;
        changed = true;
        if (!silent) fresh.push({ def: def, tier: tier });
      }
    });
    if (!state.seeded) { state.seeded = true; changed = true; }
    if (changed) save();
    if (fresh.length) announce(fresh);
    return { fresh: fresh, metrics: metrics };
  }

  function announce(fresh) {
    try {
      window.dispatchEvent(new CustomEvent('kotoba:achievement', {
        detail: {
          count: fresh.length,
          items: fresh.map(function (f) {
            return { id: f.def.id, name: f.def.name, tier: f.tier, title: f.tier >= 3 ? f.def.title : null };
          })
        }
      }));
    } catch (e) { /* event is cosmetic */ }
    var game = window.KotobaGame;
    if (!game || !game.showToast) return;
    var first = fresh[0];
    var msg = fresh.length === 1
      ? '🏆 업적 달성! 「' + first.def.name + '」 ' + TIER_LABELS[first.tier]
        + (first.tier >= 3 ? ' · 칭호 「' + first.def.title + '」 해금!' : '')
      : '🏆 업적 ' + fresh.length + '개 달성! 대표: 「' + first.def.name + '」 '
        + TIER_LABELS[first.tier] + ' — 길드 업적 탭에서 확인하세요';
    game.showToast(msg, 4600);
  }

  // Debounced re-evaluation on save events (they fire per save).
  var timer = 0;
  function scheduleEvaluate() {
    if (timer) return;
    timer = setTimeout(function () { timer = 0; evaluate(); }, 800);
  }
  window.addEventListener('kotoba:profile-updated', scheduleEvaluate);
  window.addEventListener('kotoba:rpg-updated', scheduleEvaluate);

  // Cycle 119: rank incomplete achievements by how far through the
  // current tier segment the player already is, so the tab can lead
  // with the next tiers that are actually within reach instead of
  // burying them in the 33-card category list. Segment progress (not
  // value/nextAt) keeps a fresh 동 (9/10) ahead of a long 은 grind
  // (11/100) that merely started earlier. Rows with no progress in
  // the segment are not "near" anything and stay out.
  function nearestAchievements(rows, limit) {
    var cap = typeof limit === 'number' && limit > 0 ? Math.floor(limit) : 3;
    return (Array.isArray(rows) ? rows : [])
      .map(function (r, i) { return { r: r, i: i }; })
      .filter(function (x) {
        return x.r && x.r.tier < 3 && x.r.nextAt != null
          && typeof x.r.progressToNext === 'number' && x.r.progressToNext > 0;
      })
      .sort(function (a, b) {
        if (b.r.progressToNext !== a.r.progressToNext) {
          return b.r.progressToNext - a.r.progressToNext;
        }
        var ra = typeof a.r.remaining === 'number' ? a.r.remaining : Infinity;
        var rb = typeof b.r.remaining === 'number' ? b.r.remaining : Infinity;
        if (ra !== rb) return ra - rb;
        return a.i - b.i;
      })
      .slice(0, cap)
      .map(function (x) { return x.r; });
  }

  function getSummary() {
    var profile = window.KotobaStudy ? window.KotobaStudy.profile : null;
    var rpgState = window.KotobaRpg ? window.KotobaRpg.state : null;
    var metrics = collectMetrics(profile, rpgState, window.KotobaRpgData);
    var tierSum = 0, goldCount = 0;
    var rows = DEFS.map(function (def) {
      var tier = state.unlocked[def.id] || 0;
      tierSum += tier;
      if (tier >= 3) goldCount++;
      var value = metrics[def.id] || 0;
      var nextAt = tier < 3 ? def.tiers[tier] : null;
      var prevAt = tier > 0 ? def.tiers[tier - 1] : 0;
      var span = nextAt != null ? nextAt - prevAt : 0;
      var progressToNext = nextAt != null && span > 0
        ? Math.max(0, Math.min(1, (value - prevAt) / span)) : 1;
      return {
        def: def, tier: tier, value: value, nextAt: nextAt,
        prevAt: prevAt,
        remaining: nextAt != null ? Math.max(0, nextAt - value) : 0,
        progressToNext: progressToNext
      };
    });
    return {
      rows: rows,
      nearest: nearestAchievements(rows, 3),
      tierSum: tierSum,
      tierTotal: DEFS.length * 3,
      goldCount: goldCount,
      equippedTitle: state.equippedTitle && DEF_BY_ID[state.equippedTitle]
        ? DEF_BY_ID[state.equippedTitle].title : null,
      equippedId: state.equippedTitle
    };
  }

  function equipTitle(id) {
    if (!DEF_BY_ID[id] || (state.unlocked[id] || 0) < 3) return false;
    state.equippedTitle = state.equippedTitle === id ? null : id;
    save();
    return true;
  }

  window.KotobaAchievements = {
    DEFS: DEFS,
    TIER_LABELS: TIER_LABELS,
    evaluate: evaluate,
    getSummary: getSummary,
    equipTitle: equipTitle,
    // Exposed for stub tests (pure functions).
    _collectMetrics: collectMetrics,
    _tierFor: tierFor,
    _nearest: nearestAchievements,
    _sanitize: sanitize
  };

  // Retroactive silent unlock on first load; a no-op afterwards
  // unless records moved while this module was not loaded.
  evaluate();
})();
