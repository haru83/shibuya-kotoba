#!/usr/bin/env node
// Cycle 616: sign/chant/purge decayed +5 XP was uncapped after the
// full-reward cap. Each activity now has a bounded decay tier.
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
assert.ok(Study?.claimDecayedReward, 'claimDecayedReward exported');
for (const [kind, capName] of [['sign', 'SIGN'], ['chant', 'CHANT'], ['purge', 'PURGE']]) {
  assert.equal(Study[`${capName}_DECAY_REWARD_PER_DAY`], 5, `${kind} decay cap`);
  for (let i = 0; i < 5; i++) {
    const p = Study.claimDecayedReward(kind);
    assert.equal(p.tier, 'decay', `${kind} decay ${i}`);
    assert.equal(p.reward.xp, 5, `${kind} decay xp ${i}`);
  }
  const none = Study.claimDecayedReward(kind);
  assert.equal(none.tier, 'none', `${kind} exhausted`);
  assert.equal(none.reward.xp, 0, `${kind} exhausted xp`);
  assert.equal(Study.rewardSlotCount(`${kind}Decay`), 6, `${kind} counter`);
}
assert.equal(Study.claimDecayedReward('nope').tier, 'none', 'unknown kind pays nothing');
assert.equal(Study.rewardSlotCount('nopeDecay'), 0, 'unknown kind claims no counter');

const engine = read(join('game', 'js', 'study-engine.js'));
for (const token of ['signDecay: 0', 'chantDecay: 0', 'purgeDecay: 0',
  "'signDecay'", "'chantDecay'", "'purgeDecay'"])
  assert.ok(engine.includes(token), `sanitize has ${token}`);
const game = read(join('game', 'js', 'game.js'));
assert.equal((game.match(/Study\.claimChantReward\(/g) || []).length, 2, 'ougi + chant strip claim via chant helper (cycle 661)');
assert.ok(engine.includes("const decay = claimDecayedReward('chant');"), 'chant helper claims chant decay');
assert.ok(game.includes('Study.claimDialogueQuizReward(payload.kind, dlgWrongCount)'), 'sign claims decay via dialogue helper (cycle 658)');
assert.ok(engine.includes("const decay = claimDecayedReward('sign');"), 'dialogue helper claims sign decay');
assert.equal((game.match(/claimDecayedReward\('purge'\)/g) || []).length, 1, 'purge complete claims decay; partial uses helper (cycle 671)');
assert.ok(game.includes('Study.claimPurgePartialReward(ratio)'), 'purge partial claims via slot-preserving helper (cycle 671)');
assert.ok(!game.includes(": Study.awardReward({ xp: 5 })"), 'uncapped decay +5 gone');
assert.ok(game.includes('오늘 간판 보상은 다 받았어요'), 'sign exhausted copy');
assert.ok(game.includes('오늘 영창 보상은 다 받았어요'), 'chant exhausted copy');
assert.ok(game.includes('오늘 봉인 보상은 다 받았어요'), 'purge exhausted copy');
const en = read(join('game', 'js', 'locales', 'en.js'));
assert.ok(en.includes("today's sign rewards are all claimed"), 'en sign copy');
assert.ok(en.includes("today's chant rewards are all claimed"), 'en chant copy');
assert.ok(en.includes("today's seal rewards are all claimed"), 'en purge copy');
console.log('test-sign-chant-purge-decay-cap: PASS');
