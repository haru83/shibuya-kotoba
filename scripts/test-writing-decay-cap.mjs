#!/usr/bin/env node
// Cycle 612: decayed writing reward paid yen + purification on
// every resubmit with no daily cap, and the textarea kept its
// text, so tapping submit farmed the economy. Decayed reward is
// now XP-only, capped per day, and an exact consecutive resubmit
// pays and stores nothing.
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
assert.ok(Study?.saveWritingEntry, 'study engine mounts');

const sentences = [
  'きょうは こうえんで さんぽしました。',
  'あしたは ともだちと えいがを みます。',
  'きのう ラーメンを たべました。おいしかったです。',
  'まいにち にほんごを べんきょうしています。',
  'しぶやで かいものを しました。',
  'あさ コーヒーを のみました。',
  'よる ほんを よみました。',
  'しゅうまつ うみに いきたいです。',
  'でんしゃで かいしゃへ いきます。',
  'ねこが へやで ねています。',
];

// Full rewards: 3/day with yen + stamps.
for (let i = 0; i < 3; i++) {
  const r = Study.saveWritingEntry('오늘의 일기', sentences[i]);
  assert.equal(r.review.valid, true, `full ${i} valid`);
  assert.ok(r.reward.yen > 0 && r.reward.stamps > 0, `full ${i} pays yen+stamps`);
}
// Exact consecutive resubmit: no pay, no store, no count.
const totalBeforeDup = Study.getWritingGuide().total;
const dup = Study.saveWritingEntry('오늘의 일기', sentences[2]);
assert.equal(dup.duplicate, true, 'consecutive duplicate flagged');
assert.equal(dup.reward.xp, 0, 'duplicate pays no XP');
assert.equal(dup.reward.yen, 0, 'duplicate pays no yen');
assert.equal(Study.getWritingGuide().total, totalBeforeDup, 'duplicate not counted');
assert.equal(Study.getWritingGuide().decayLeft, 5, 'duplicate does not burn a decay slot');

// Decayed rewards: 5/day, XP only (no yen, no purification economy).
for (let i = 3; i < 8; i++) {
  const r = Study.saveWritingEntry('오늘의 일기', sentences[i]);
  assert.equal(r.reward.xp, 5, `decay ${i} pays 5 XP`);
  assert.equal(r.reward.yen || 0, 0, `decay ${i} pays no yen`);
  assert.equal((r.reward.stamps || 0) - (r.reward.levelUpStamps || 0), 0, `decay ${i} pays no stamps beyond level-up`);
}
assert.equal(Study.getWritingGuide().decayLeft, 0, 'decay cap exhausted');
// Beyond the decay cap: feedback only, zero reward.
const over = Study.saveWritingEntry('오늘의 일기', sentences[8]);
assert.equal(over.review.valid, true, 'over-cap still reviewed');
assert.equal(over.reward.xp, 0, 'over-cap pays no XP');
assert.equal(over.reward.yen, 0, 'over-cap pays no yen');
assert.match(over.rewardNote, /오늘 작문 보상은 모두 받았어요/, 'over-cap note explains');

// Guide text matches the real decayed payoff.
const engine = read('game/js/study-engine.js');
assert.ok(!engine.includes("decayedReward: '+5 XP · ¥180 · 정화 +1'"), 'stale decay guide gone');
assert.ok(engine.includes("claimRewardSlot('diaryDecay', DIARY_DECAY_REWARD_PER_DAY)"), 'decay slot claimed');
const ui = read('game/js/study-ui.js');
assert.ok(ui.includes('(오늘 보상 완료 · 첨삭만)'), 'button label shows exhausted state');
assert.ok(ui.includes('if (duplicate)'), 'UI handles duplicate resubmit');
console.log('test-writing-decay-cap: PASS');
