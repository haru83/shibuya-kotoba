#!/usr/bin/env node
// Standalone Node unit test for Cycle 330:
// - Pet speech bubble: no replay button, attack bubble shows only ja + ko/en translation (no tip/word card)
// - Word-card suppression guard during pet attack impact / pet attack speech in combat
// - Combat toast coalescing, shortened dwell, queue cap, and important-toast preservation
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const petSrc = readFileSync(join(root, 'game', 'js', 'pet-system.js'), 'utf8');
const gameSrc = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
const styleCss = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const enSrc = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
const voicesJson = JSON.parse(readFileSync(join(root, 'game', 'data', 'pet_voices.json'), 'utf8'));

// =========================================================================
// 1. Static assertions: no replay button, compact CSS, suppression guards
// =========================================================================
{
  assert.ok(!petSrc.includes('pet-listen-btn'), 'pet-system.js must not reference pet-listen-btn');
  assert.ok(!petSrc.includes('replayBtn'), 'pet-system.js must not wire a replayBtn handler');
  assert.ok(!petSrc.includes("'playing'") && !petSrc.includes('"playing"'),
    'pet-system.js must not toggle playing class on removed replay button');
  assert.ok(!petSrc.includes('psb-top-row'), 'pet-system.js must not emit psb-top-row wrapper');
  assert.ok(!petSrc.includes('psb-read'), 'pet-system.js must not emit duplicate psb-read line');
  assert.ok(petSrc.includes('Study.buildRubyHtml(line.ja, line.reading'),
    'pet-system.js must preserve cycle 293 ruby-on-sentence annotation');
  assert.ok(petSrc.includes('isAttackBubbleActive'), 'pet-system.js must expose isAttackBubbleActive');

  assert.ok(!styleCss.includes('pet-listen-btn'), 'style.css must not contain dead .pet-listen-btn rules');
  assert.ok(!styleCss.includes('psb-top-row'), 'style.css must not contain dead .psb-top-row rules');
  assert.ok(styleCss.includes('.pet-study-bubble.pet-attack-bubble'),
    'style.css must style compact .pet-attack-bubble');
  assert.ok(/\.pet-study-bubble\s*\{[^}]*pointer-events:\s*none;/s.test(styleCss),
    'style.css .pet-study-bubble must be pointer-events: none');
  assert.ok(styleCss.includes('top: calc(104px + env(safe-area-inset-top))'),
    'style.css mobile toast-banner must anchor away from center/bottom controls');

  assert.ok(!enSrc.includes('pet-listen-btn'), 'locales/en.js must not retain dead pet-listen-btn template');
  for (const line of voicesJson.lines) {
    assert.ok(enSrc.includes(JSON.stringify(line.ko)),
      `locales/en.js must include English translation for pet voice line ${line.id}: ${line.ko}`);
  }

  assert.ok(gameSrc.includes('function shouldSuppressWordCard('),
    'game.js must define shouldSuppressWordCard guard');
  assert.ok(gameSrc.includes('petAttackImpactActive = true'),
    'game.js must guard pet attack impact against word-card popups');
  assert.ok(gameSrc.includes('isWordCardSuppressed()'),
    'game.js word-card listeners must check isWordCardSuppressed()');
  assert.ok(gameSrc.includes('function mergeCombatToast('),
    'game.js must define mergeCombatToast inside TOAST-QUEUE-CORE');
}

// =========================================================================
// 2. Pet bubble runtime behavior (Korean + English locales, attack vs study/feed)
// =========================================================================
{
  const makeClassList = (initial = '') => {
    const set = new Set(initial.split(/\s+/).filter(Boolean));
    return {
      add: (...c) => c.forEach((x) => set.add(x)),
      remove: (...c) => c.forEach((x) => set.delete(x)),
      contains: (c) => set.has(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (set.has(c)) { set.delete(c); return false; }
          set.add(c); return true;
        }
        if (force) set.add(c); else set.delete(c);
        return !!force;
      }
    };
  };
  const makeEl = () => {
    const el = {
      id: '',
      style: {},
      innerHTML: '',
      children: [],
      parentNode: null,
      _cl: makeClassList(),
      get className() { return ''; },
      set className(v) { el._cl = makeClassList(v); },
      get classList() { return el._cl; },
      appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
      removeChild(c) {
        const i = el.children.indexOf(c);
        if (i >= 0) el.children.splice(i, 1);
        c.parentNode = null;
      }
    };
    return el;
  };

  // Load English locale pack in a local window stub
  const enScope = {};
  new Function('window', enSrc)(enScope);
  const enPack = enScope.KotobaLocales.en;

  const playedVoices = [];
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const prevFetch = globalThis.fetch;

  const fxLayer = makeEl();
  const mockWin = {
    innerWidth: 390,
    innerHeight: 844,
    THREE: {
      Vector3: class { constructor(x, y, z) { this.x = x; this.y = y; this.z = z; } }
    },
    KotobaStudy: {
      profile: { activeCharacter: 'shiba', pitchAccentOn: false },
      buildRubyHtml: (ja) => `<ruby>${ja}</ruby>`,
      annotateKanjiHtml: (ja) => ja,
      getPetBond: () => ({ level: 2 })
    },
    KotobaSound: {
      playVoice: (url, ja) => { playedVoices.push({ url, ja }); }
    },
    KotobaI18n: {
      locale: 'ko',
      t: (s) => (mockWin.KotobaI18n.locale === 'en' && enPack[s]) ? enPack[s] : s
    }
  };

  globalThis.window = mockWin;
  globalThis.document = { createElement: () => makeEl() };
  globalThis.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve(voicesJson) });

  try {
    new Function(petSrc)();
    const Pet = mockWin.ShibuyaPet;
    assert.ok(Pet, 'ShibuyaPet should mount on window');
    Pet.init(fxLayer);
    // Wait a microtask tick for fetch().then() to load voicesJson
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(Pet.getVoiceCount(), voicesJson.lines.length, 'Pet voices should load');

    const bubbleEl = fxLayer.children.find((c) => c.id === 'pet-study-bubble');
    assert.ok(bubbleEl, '#pet-study-bubble should be created in fxLayer');

    // Attack bubble in Korean: ONLY .psb-jp + .psb-ko, NO tip, NO button, audio plays automatically
    const atkLine = Pet.speakLine('attack');
    assert.ok(atkLine, 'attack line should be spoken');
    assert.equal(playedVoices.length, 1, 'attack line should play audio automatically');
    assert.equal(Pet.isAttackBubbleActive(), true, 'isAttackBubbleActive should be true during attack speech');
    assert.equal(bubbleEl.classList.contains('pet-attack-bubble'), true);
    assert.ok(bubbleEl.innerHTML.includes('class="psb-jp"'), 'attack bubble must contain .psb-jp');
    assert.ok(bubbleEl.innerHTML.includes('class="psb-ko"'), 'attack bubble must contain .psb-ko');
    assert.ok(bubbleEl.innerHTML.includes(atkLine.ko), 'attack bubble must show Korean translation in ko locale');
    assert.ok(!bubbleEl.innerHTML.includes('psb-tip'), 'attack bubble must NOT include .psb-tip');
    assert.ok(!bubbleEl.innerHTML.includes('pet-listen-btn'), 'attack bubble must NOT include replay button');
    assert.ok(!bubbleEl.innerHTML.includes('<button'), 'attack bubble must NOT include any button');

    // Attack bubble in English: renders English translation from enPack, no Hangul
    mockWin.KotobaI18n.locale = 'en';
    const atkEn = Pet.speakLine('attack');
    assert.ok(atkEn, 'attack line in en locale should be spoken');
    assert.ok(enPack[atkEn.ko], 'enPack should translate attack ko line');
    assert.ok(bubbleEl.innerHTML.includes(enPack[atkEn.ko]), 'attack bubble must render English translation in en locale');
    assert.ok(!/[가-힣]/.test(bubbleEl.innerHTML), 'attack bubble in en locale must contain no Korean text');
    assert.ok(!bubbleEl.innerHTML.includes('psb-tip'), 'attack bubble in en locale must NOT include .psb-tip');

    // Study & feed talk: also no replay button, isAttackBubbleActive is false, audio still plays
    mockWin.KotobaI18n.locale = 'ko';
    const studyLine = Pet.speakLine('study');
    assert.ok(studyLine);
    assert.equal(Pet.isAttackBubbleActive(), false, 'study talk is not an attack bubble');
    assert.equal(bubbleEl.classList.contains('pet-attack-bubble'), false);
    assert.ok(!bubbleEl.innerHTML.includes('pet-listen-btn'), 'study bubble must NOT include replay button');
    assert.ok(!bubbleEl.innerHTML.includes('<button'), 'study bubble must NOT include any button');

    const feedLine = Pet.speakLine('feed');
    assert.ok(feedLine);
    assert.equal(Pet.isAttackBubbleActive(), false, 'feed talk is not an attack bubble');
    assert.ok(!bubbleEl.innerHTML.includes('<button'), 'feed bubble must NOT include any button');
    assert.equal(playedVoices.length, 4, 'all 4 speakLine calls should auto-play voice');

    // hideBubble resets attack bubble state
    Pet.speakLine('attack');
    assert.equal(Pet.isAttackBubbleActive(), true);
    Pet.hideBubble();
    assert.equal(Pet.isAttackBubbleActive(), false);
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
    globalThis.fetch = prevFetch;
  }
}

// =========================================================================
// 3. Word-card suppression decision extracted from game.js
// =========================================================================
{
  const m = gameSrc.match(/function shouldSuppressWordCard\(ctx\)\s*\{[\s\S]*?\n  \}/);
  assert.ok(m, 'shouldSuppressWordCard function must be extractable from game.js');
  const shouldSuppressWordCard = new Function(`return (${m[0]});`)();

  // Suppressed during pet attack impact in combat
  assert.equal(shouldSuppressWordCard({ mode: 'outskirts', petImpact: true, petAttackBubble: false }), true);
  assert.equal(shouldSuppressWordCard({ mode: 'dungeon', petImpact: true, petAttackBubble: false }), true);
  assert.equal(shouldSuppressWordCard({ mode: 'world', hasEnemies: true, petImpact: true, petAttackBubble: false }), true);

  // Suppressed in combat while pet attack speech bubble is active
  assert.equal(shouldSuppressWordCard({ mode: 'outskirts', petImpact: false, petAttackBubble: true }), true);
  assert.equal(shouldSuppressWordCard({ mode: 'dungeon', petImpact: false, petAttackBubble: true }), true);
  assert.equal(shouldSuppressWordCard({ mode: 'boss', petImpact: false, petAttackBubble: true }), true);
  assert.equal(shouldSuppressWordCard({ mode: 'world', hasEnemies: true, petImpact: false, petAttackBubble: true }), true);

  // NOT suppressed in dialogue, shops (interior), or peaceful exploration / study
  assert.equal(shouldSuppressWordCard({ mode: 'dialogue', petImpact: false, petAttackBubble: true }), false);
  assert.equal(shouldSuppressWordCard({ mode: 'interior', petImpact: false, petAttackBubble: true }), false);
  assert.equal(shouldSuppressWordCard({ mode: 'world', hasEnemies: false, petImpact: false, petAttackBubble: true }), false);
  assert.equal(shouldSuppressWordCard({ mode: 'outskirts', petImpact: false, petAttackBubble: false }), false);
  assert.equal(shouldSuppressWordCard({ mode: 'dungeon', petImpact: false, petAttackBubble: false }), false);

  // Title screen remains suppressed
  assert.equal(shouldSuppressWordCard({ mode: 'title', petImpact: false, petAttackBubble: false }), true);
}

// =========================================================================
// 4. Toast queue coalescing + cycle 49/238 priority & pause preservation
// =========================================================================
{
  const start = gameSrc.indexOf('/*TOAST-QUEUE-CORE-START*/');
  const end = gameSrc.indexOf('/*TOAST-QUEUE-CORE-END*/');
  assert.ok(start >= 0 && end > start, 'TOAST-QUEUE-CORE markers must exist in game.js');
  const coreSrc = gameSrc.slice(start, end);
  const { toastPriority, createToastQueue } = new Function(
    `${coreSrc}\nreturn { toastPriority, createToastQueue };`
  )();

  // Important toast priority preserved (cycle 49)
  assert.equal(toastPriority('레벨업! LV.2 달성'), 1);
  assert.equal(toastPriority('15층 보스 격파!'), 1);
  assert.equal(toastPriority('퀘스트 완료!'), 1);
  assert.equal(toastPriority('일반 알림', 3500), 1);
  assert.equal(toastPriority('파트너가 슬라임 격파!', undefined, { priority: 'normal', combat: true }), 0);
  assert.equal(toastPriority('전리품 획득! 薬草(약초) +¥20', 1500, { priority: 'normal', combat: true }), 0);

  // Fake clock & timer harness
  let clock = 0;
  let nextId = 1;
  const timers = new Map();
  const shown = [];
  let hiddenCount = 0;
  const q = createToastQueue({
    show: (msg) => shown.push({ t: clock, msg }),
    hide: () => { hiddenCount += 1; },
    now: () => clock,
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.set(id, { fn, fireAt: clock + ms });
      return id;
    },
    clearTimer: (id) => { timers.delete(id); }
  });
  const advanceClock = (ms) => {
    const target = clock + ms;
    while (true) {
      let earliest = null;
      for (const [id, entry] of timers.entries()) {
        if (entry.fireAt <= target && (!earliest || entry.fireAt < earliest.entry.fireAt)) {
          earliest = { id, entry };
        }
      }
      if (!earliest) break;
      timers.delete(earliest.id);
      clock = earliest.entry.fireAt;
      earliest.entry.fn();
    }
    clock = target;
  };

  // A. Rapid identical loot pickups coalesce in-place with 0 queue backlog
  q.enqueue('전리품 획득! 薬草(약초) +¥20', 1500, 0, {
    combat: true, kind: 'loot', prefix: '전리품 획득!', label: '薬草(약초)', yen: 20
  });
  advanceClock(200);
  q.enqueue('전리품 획득! 薬草(약초) +¥35', 1500, 0, {
    combat: true, kind: 'loot', prefix: '전리품 획득!', label: '薬草(약초)', yen: 35
  });
  let snap = q.snapshot();
  assert.equal(snap.queue.length, 0, 'Coalesced loot burst must not build a queue');
  assert.equal(snap.current.msg, '전리품 획득! 薬草(약초) ×2 +¥55');
  assert.ok(snap.current.dur <= 1600, 'Combat loot dwell must stay short');

  // B. Different item picked up in same burst merges into "외 N건"
  advanceClock(150);
  q.enqueue('전리품 획득! インク玉(먹물 구슬) +¥15', 1500, 0, {
    combat: true, kind: 'loot', prefix: '전리품 획득!', label: 'インク玉(먹물 구슬)', yen: 15
  });
  snap = q.snapshot();
  assert.equal(snap.queue.length, 0);
  assert.equal(snap.current.msg, '전리품 획득! インク玉(먹물 구슬) 외 2건 +¥70');

  // Clears promptly after short dwell
  advanceClock(1600);
  assert.equal(q.snapshot().current, null, 'Coalesced loot toast must auto-hide after short dwell');
  assert.equal(hiddenCount, 1);

  // C. Pet skill toast is replaced immediately by kill toast, and rapid kills coalesce
  q.enqueue('왕왕이 [언령 돌진] 발동! (42 DMG)', 1300, 0, { combat: true, kind: 'pet' });
  advanceClock(120);
  q.enqueue('파트너가 墨スライム(먹물 슬라임) 처치! (+12 XP, ¥30 드롭)', undefined, 0, {
    combat: true, kind: 'kill', label: '墨スライム(먹물 슬라임)', xp: 12, yen: 30
  });
  snap = q.snapshot();
  assert.equal(snap.queue.length, 0, 'Kill toast must replace pet skill toast immediately');
  assert.ok(snap.current.msg.includes('墨スライム(먹물 슬라임)'), 'Kill toast should be active immediately');
  assert.ok(snap.current.dur <= 1500, 'Ordinary combat kill dwell must be <= 1500ms');

  advanceClock(250);
  q.enqueue('파트너가 墨スライム(먹물 슬라임) 처치! (+12 XP, ¥25 드롭)', undefined, 0, {
    combat: true, kind: 'kill', label: '墨スライム(먹물 슬라임)', xp: 12, yen: 25
  });
  snap = q.snapshot();
  assert.equal(snap.queue.length, 0, 'Rapid kills must coalesce without queueing');
  assert.equal(snap.current.msg, '墨スライム(먹물 슬라임) ×2 처치! (+24 XP, ¥55)');

  // D. Mixed combat toast (kill -> loot) switches quickly on 450ms beat and caps queue at 1
  advanceClock(100);
  q.enqueue('전리품 획득! 薬草(약초) +¥10', 1500, 0, {
    combat: true, kind: 'loot', prefix: '전리품 획득!', label: '薬草(약초)', yen: 10
  });
  q.enqueue('전리품 획득! 薬草(약초) +¥15', 1500, 0, {
    combat: true, kind: 'loot', prefix: '전리품 획득!', label: '薬草(약초)', yen: 15
  });
  snap = q.snapshot();
  assert.equal(snap.queue.length, 1, 'Pending mixed combat toasts must coalesce into 1 slot');
  assert.equal(snap.queue[0].msg, '전리품 획득! 薬草(약초) ×2 +¥25');
  advanceClock(400);
  assert.equal(q.snapshot().current.msg, '전리품 획득! 薬草(약초) ×2 +¥25');
  advanceClock(1600);
  assert.equal(q.snapshot().current, null);

  // E. Important toast (cycle 49/238) is NEVER interrupted by combat toasts and pauses/resumes
  q.enqueue('퀘스트 완료! 보상 수령', 3200, 1);
  advanceClock(500);
  q.enqueue('전리품 획득! 薬草(약초) +¥10', 1500, 0, {
    combat: true, kind: 'loot', prefix: '전리품 획득!', label: '薬草(약초)', yen: 10
  });
  q.enqueue('전리품 획득! 薬草(약초) +¥20', 1500, 0, {
    combat: true, kind: 'loot', prefix: '전리품 획득!', label: '薬草(약초)', yen: 20
  });
  snap = q.snapshot();
  assert.equal(snap.current.msg, '퀘스트 완료! 보상 수령', 'Important toast must stay on screen');
  assert.equal(snap.current.priority, 1);
  assert.equal(snap.queue.length, 1, 'Combat burst behind important toast must coalesce into 1 trailing slot');
  assert.equal(snap.queue[0].msg, '전리품 획득! 薬草(약초) ×2 +¥30');

  // Cycle 238 pause/resume freezes dwell while hidden
  q.pause();
  advanceClock(10000);
  assert.equal(q.snapshot().current.msg, '퀘스트 완료! 보상 수령', 'Paused important toast must survive hidden period');
  q.resume();
  advanceClock(2600);
  assert.equal(q.snapshot().current.msg, '퀘스트 완료! 보상 수령', 'Remaining ~2700ms dwell still active at 2600ms');
  advanceClock(200);
  assert.equal(q.snapshot().current.msg, '전리품 획득! 薬草(약초) ×2 +¥30', 'Trailing coalesced combat toast plays after important toast');
}

console.log('test-pet-ui: PASS (pet bubble, word-card suppression, combat toast coalescing & priority)');
