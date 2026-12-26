#!/usr/bin/env node
// Cycle 614: decayed parry reward paid yen 320 + purification 2
// on every ~15s dungeon-boss re-trigger with no daily cap, so the
// economy farmed on after the full-reward cap. Decayed parry is
// now XP-only, capped per day; beyond it pays nothing. Also the
// no-snack hint pointed at vending machines, which sell drinks
// only (drunk on the spot) -- snacks come from the pharmacy.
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
assert.ok(Study?.claimParryReward, 'claimParryReward exported');
assert.equal(Study.PARRY_DECAY_REWARD_PER_DAY, 5, 'decay cap is 5/day');

// Full tier: 5/day with yen + stamps + purification.
for (let i = 0; i < 5; i++) {
  const p = Study.claimParryReward(false);
  assert.equal(p.tier, 'full', `full ${i}`);
  assert.equal(p.reward.yen, 800, `full ${i} yen`);
  assert.equal(p.reward.purified, 5, `full ${i} purified`);
}
// Decayed tier: 5/day, XP only -- no yen, no purification, no stamps.
for (let i = 0; i < 5; i++) {
  const p = Study.claimParryReward(false);
  assert.equal(p.tier, 'decay', `decay ${i}`);
  assert.equal(p.reward.xp, 8, `decay ${i} xp`);
  assert.equal(p.reward.yen || 0, 0, `decay ${i} no yen`);
  assert.equal(p.reward.purified || 0, 0, `decay ${i} no purification`);
  assert.equal(p.reward.stamps || 0, 0, `decay ${i} no stamps`);
}
// Beyond both caps: nothing (stagger effect is game-side, unchanged).
for (let i = 0; i < 3; i++) {
  const p = Study.claimParryReward(false);
  assert.equal(p.tier, 'none', `none ${i}`);
  assert.equal(p.reward.xp, 0, `none ${i} no xp`);
}
// Repeat-day parries never claim a full slot: fresh profile state
// is shared, so verify via counters -- parry full count stays 5.
assert.equal(Study.rewardSlotCount('parry'), 13, 'full counter counts attempts past cap');
assert.equal(Study.rewardSlotCount('parryDecay'), 8, 'decay counter counts attempts past cap');
// Repeat-day parry skips the full slot entirely.
const before = Study.rewardSlotCount('parry');
assert.equal(Study.claimParryReward(true).tier, 'none', 'repeat-day past decay cap pays nothing');
assert.equal(Study.rewardSlotCount('parry'), before, 'repeat-day does not claim full slot');

// Guide mirrors the new payoff.
const guide = Study.getDailyRewardGuide();
const parryRow = guide.rows.find((r) => r.kind === 'parry');
assert.equal(parryRow.decayedReward, '+8 XP', 'guide decayed payoff is XP only');
assert.ok(parryRow.note.includes('감쇠 보상 하루 5회'), 'guide notes decay cap');

// Wiring: game uses claimParryReward; snack hint names pharmacy only.
const game = read(join('game', 'js', 'game.js'));
assert.ok(game.includes('Study.claimParryReward(parryRepeat)'), 'game claims parry plan');
assert.ok(!game.includes('xp: 8, yen: 320, purified: 2'), 'uncapped decay payoff gone');
for (const f of ['game.js', 'quest-system.js']) {
  const src = read(join('game', 'js', f));
  assert.ok(src.includes('간식이 없어요. 약국에서 간식을 사 보세요!'), `${f} snack hint pharmacy`);
  assert.ok(!src.includes('약국이나 자판기에서 간식'), `${f} no vending snack hint`);
}
console.log('test-parry-decay-cap: PASS');
