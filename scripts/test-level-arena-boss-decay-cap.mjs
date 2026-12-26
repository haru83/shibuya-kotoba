#!/usr/bin/env node
// Cycle 617: level-test retake, arena repeat-kill and boss re-kill
// decayed rewards were uncapped after their full-reward caps.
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
assert.equal(Study.LEVEL_TEST_DECAY_REWARD_PER_DAY, 5);
assert.equal(Study.ARENA_DECAY_REWARD_PER_DAY, 8);
assert.equal(Study.BOSS_DECAY_REWARD_PER_DAY, 2);
for (let i = 0; i < 5; i++) assert.equal(Study.claimDecayedReward('levelTest').reward.xp, 5);
assert.equal(Study.claimDecayedReward('levelTest').tier, 'none');
for (let i = 0; i < 8; i++) assert.equal(Study.claimDecayedReward('arena').reward.xp, 3);
assert.equal(Study.claimDecayedReward('arena').tier, 'none');
for (let i = 0; i < 2; i++) {
  const p = Study.claimDecayedReward('boss');
  assert.deepEqual(p.reward, { xp: 24, yen: 2400, purified: 8 });
}
assert.equal(Study.claimDecayedReward('boss').tier, 'none');
assert.equal(Study.claimDecayedReward('boss').reward.xp, 0);
const engine = read(join('game', 'js', 'study-engine.js'));
for (const token of ['levelTestDecay: 0', 'arenaDecay: 0', 'bossDecay: 0',
  "'levelTestDecay'", "'arenaDecay'", "'bossDecay'",
  "claimDecayedReward('levelTest')"])
  assert.ok(engine.includes(token), `engine has ${token}`);
const game = read(join('game', 'js', 'game.js'));
assert.equal((game.match(/claimDecayedReward\('arena'\)/g) || []).length, 1, 'arena claims decay');
assert.equal((game.match(/claimDecayedReward\('boss'\)/g) || []).length, 1, 'boss claims decay');
assert.ok(game.includes('오늘 아레나 보상은 다 받았어요'), 'arena exhausted copy');
assert.ok(game.includes('오늘 보스 보상은 다 받았어요'), 'boss exhausted copy');
const en = read(join('game', 'js', 'locales', 'en.js'));
assert.ok(en.includes("today's arena rewards are all claimed"), 'en arena copy');
assert.ok(en.includes("today's boss rewards are all claimed"), 'en boss copy');
console.log('test-level-arena-boss-decay-cap: PASS');
