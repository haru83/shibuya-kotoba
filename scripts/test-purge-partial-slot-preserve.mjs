#!/usr/bin/env node
// Cycle 671: a timed-out purge below the clear line burned the
// once-a-day full slot for a proportional payoff. Partial runs
// must claim only bounded decay XP and preserve the full slot.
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

assert.equal(typeof Study.claimPurgePartialReward, 'function', 'helper exported');
const first = Study.claimPurgePartialReward(0.5);
assert.equal(first.tier, 'decay', 'partial is decay tier');
assert.deepEqual(first.reward, { xp: 3 }, 'partial pays scaled decay XP only');
assert.equal(first.fullPreserved, true, 'full slot preserved');
assert.equal(Study.rewardSlotCount('purge'), 0, 'full slot not claimed');
assert.equal(Study.rewardSlotCount('purgeDecay'), 1, 'decay slot claimed once');

const tiny = Study.claimPurgePartialReward(0.01);
assert.deepEqual(tiny.reward, { xp: 1 }, 'tiny partial still floors at 1 XP');
assert.equal(Study.rewardSlotCount('purge'), 0, 'full slot still preserved');

assert.equal(Study.claimRewardSlot('purge', Study.PURGE_FULL_REWARD_PER_DAY), true,
  'actual clear can still claim full after partials');
const afterFull = Study.claimPurgePartialReward(0.7);
assert.equal(afterFull.fullPreserved, false, 'no preservation claim after full used');
assert.deepEqual(afterFull.reward, { xp: 4 }, 'post-full partial is decay XP');

for (let i = 0; i < 5; i++) Study.claimPurgePartialReward(0.7);
const exhausted = Study.claimPurgePartialReward(0.7);
assert.equal(exhausted.tier, 'none', 'decay cap exhausted');
assert.deepEqual(exhausted.reward, { xp: 0 }, 'no payoff past decay cap');

const guide = Study.getDailyRewardGuide().rows.find((r) => r.kind === 'purge');
assert.match(guide.note, /부분 파괴는 감쇠 XP만·전액 슬롯 보존/, 'guide mirrors partial rule');

const game = read('game/js/game.js');
assert.ok(game.includes('Study.claimPurgePartialReward(ratio)'), 'timer path uses helper');
assert.ok(!game.includes('yen: Math.round(2000 * ratio)'), 'proportional yen partial gone');
console.log('test-purge-partial-slot-preserve: PASS');
