#!/usr/bin/env node
// Cycle 669: writing only needed 3 Japanese characters to be
// valid, so あああ — or one kana repeated to any length — paid
// the full diary reward (stamps/yen/DIARY progress) 3x a day.
// Full tier now needs a substantive sentence (8+ Japanese chars,
// 5+ distinct, variety ratio); short/repetitive entries pay the
// capped decayed XP only and preserve the full slot.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const storage = new Map();
const ls = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: (k) => storage.delete(k) };
globalThis.localStorage = ls;
globalThis.CustomEvent = class { constructor(t, i) { this.type = t; this.detail = i?.detail; } };
globalThis.window = { localStorage: ls, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
for (const f of ['avatar-gear.js', 'study-engine.js'])
  new Function('window', read(join('game', 'js', f)))(globalThis.window);
const Study = globalThis.window.KotobaStudy;
assert.ok(Study?.writingRewardPlan, 'plan exported');

// Plan tiers from real reviews.
const planOf = (t) => Study.writingRewardPlan(Study.reviewJapaneseText('오늘의 일기', t));
assert.equal(planOf('あああ').tier, 'short', '3-char entry is short');
assert.equal(planOf('あ'.repeat(40)).tier, 'short', 'repeated kana padding is short');
assert.equal(planOf('あいうえお'.repeat(7)).tier, 'short', 'low-variety padding is short');
assert.equal(planOf('すしをたべた').tier, 'short', '6-char entry is short');
const genuine = planOf('すしをたべました。');
assert.equal(genuine.tier, 'full', '8-char sentence is full');
assert.equal(genuine.reward.stamps, 2, 'full stamps kept');
assert.equal(genuine.reward.yen, 720, 'full yen kept');
assert.equal(genuine.reward.questType, 'DIARY', 'full DIARY progress kept');
assert.deepEqual(planOf('あああ').reward, { xp: 5 }, 'short pays decayed XP only, no questType');

// End to end: short entries do not burn full slots.
for (const t of ['あああ', 'いいい', 'うううううううう']) {
  const r = Study.saveWritingEntry('오늘의 일기', t);
  assert.equal(r.review.valid, true, 'short entry still reviewed');
  assert.equal(r.reward.xp, 5, 'short entry decayed XP');
  assert.equal(r.reward.yen || 0, 0, 'short entry no yen');
  assert.match(r.rewardNote, /짧은 작문이라 감쇠 보상만/, 'short note explains');
}
assert.equal(Study.getWritingGuide().fullLeft, 3, 'full slots preserved after shorts');
const full = Study.saveWritingEntry('오늘의 일기', 'きょうは こうえんで さんぽしました。');
assert.ok(full.reward.yen > 0 && full.reward.stamps > 0, 'genuine sentence still full');
assert.equal(Study.getWritingGuide().fullLeft, 2, 'genuine sentence claims one full slot');

const engine = read('game/js/study-engine.js');
assert.ok(engine.includes("const fullReward = plan.tier === 'full'"), 'full slot gated on plan');
assert.ok(!engine.includes("awardReward({ xp: 15 + bonus, stamps: 2, yen: 720, purified: 4, questType: 'DIARY' })"),
  'unconditional full writing reward gone');
console.log('test-writing-short-reward: PASS');
