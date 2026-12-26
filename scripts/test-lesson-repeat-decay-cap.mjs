#!/usr/bin/env node
// Cycle 615: repeat lesson completions (keigo/anime/diary reopen)
// paid +5 XP with no daily cap, so reopening one finished lesson
// and tapping the known answer farmed XP forever. Repeat tier is
// capped at 5/day like diary/parry decay; beyond it pays nothing.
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
assert.ok(Study?.claimLessonRepeatReward, 'claimLessonRepeatReward exported');
assert.equal(Study.LESSON_DECAY_REWARD_PER_DAY, 5, 'decay cap is 5/day');

for (let i = 0; i < 5; i++) {
  const p = Study.claimLessonRepeatReward();
  assert.equal(p.tier, 'decay', `decay ${i}`);
  assert.equal(p.reward.xp, 5, `decay ${i} xp`);
  assert.equal(p.reward.yen || 0, 0, `decay ${i} no yen`);
  assert.equal(p.reward.stamps || 0, 0, `decay ${i} no stamps`);
}
for (let i = 0; i < 3; i++) {
  const p = Study.claimLessonRepeatReward();
  assert.equal(p.tier, 'none', `none ${i}`);
  assert.equal(p.reward.xp, 0, `none ${i} no xp`);
}
assert.equal(Study.rewardSlotCount('lessonDecay'), 8, 'counter counts attempts past cap');

// Counter survives profile sanitize (whitelist) round-trip shape.
const engine = read(join('game', 'js', 'study-engine.js'));
assert.ok(engine.includes('lessonDecay: 0'), 'sanitize default has lessonDecay');
assert.ok(engine.includes("'lessonDecay'"), 'sanitize whitelist has lessonDecay');

// Wiring: all three repeat surfaces claim the plan; no uncapped +5 left.
const ui = read(join('game', 'js', 'study-ui.js'));
assert.equal((ui.match(/claimLessonRepeatReward\(\)/g) || []).length, 3, 'keigo/anime/diary claim repeat plan');
assert.ok(!ui.includes(': Study.awardReward({ xp: 5 });'), 'uncapped repeat +5 gone');
assert.ok(ui.includes('오늘 반복 보상은 다 받았어요'), 'exhausted copy shown');
const en = read(join('game', 'js', 'locales', 'en.js'));
assert.ok(en.includes("Today's repeat rewards are done"), 'en copy present');
console.log('test-lesson-repeat-decay-cap: PASS');
