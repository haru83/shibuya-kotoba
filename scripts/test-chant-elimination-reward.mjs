#!/usr/bin/env node
// Cycle 661: ougi chip modal (no timer) and chant strip (small
// time penalty only) never disabled wrong chips, so elimination
// tapping always completed and paid the full chant reward
// (stamps/yen) while burning a daily full slot. A completion
// after any wrong pick now claims only the decayed tier.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

// Behaviour: run the real helper with stubbed slot claims.
const start = engine.indexOf('function claimChantReward(fullReward, wrongCount) {');
assert.ok(start >= 0, 'claimChantReward present');
const end = engine.indexOf('\n  // Cycle 623:', start);
assert.ok(end > start, 'helper slice bounded');
const helperSrc = engine.slice(start, end);

function makeClaim(fullLeft, decayLeft) {
  const calls = { full: 0, decay: 0 };
  const fn = new Function('claimRewardSlot', 'claimDecayedReward', 'consumePendingQuizFails', 'CHANT_FULL_REWARD_PER_DAY',
    `${helperSrc}\nreturn claimChantReward;`)(
    () => { calls.full++; return fullLeft > 0; },
    () => { calls.decay++; return decayLeft > 0
      ? { tier: 'decay', reward: { xp: 5 } }
      : { tier: 'none', reward: { xp: 0 } }; },
    () => 0,
    5);
  return { fn, calls };
}

const full = { xp: 15, stamps: 1, yen: 600, purified: 4 };
{
  const { fn, calls } = makeClaim(5, 5);
  assert.deepEqual(fn(full, 0), { tier: 'full', reward: full }, 'flawless: full');
  assert.equal(calls.full, 1, 'flawless claims full slot');
  assert.equal(calls.decay, 0, 'flawless skips decay');
}
{
  const { fn, calls } = makeClaim(5, 5);
  const res = fn(full, 3);
  assert.equal(res.tier, 'decay', 'elimination: decayed');
  assert.deepEqual(res.reward, { xp: 5 }, 'elimination: XP only, no stamp/yen');
  assert.equal(res.eliminated, true, 'elimination flagged');
  assert.equal(calls.full, 0, 'elimination keeps the full slot');
}
{
  const { fn } = makeClaim(0, 5);
  const res = fn(full, 0);
  assert.equal(res.tier, 'decay', 'full cap used: decayed');
  assert.equal(res.eliminated, false, 'cap decay is not elimination');
}
{
  const { fn } = makeClaim(5, 0);
  assert.equal(fn(full, 1).tier, 'none', 'decay cap used: nothing');
}

// Wiring: both surfaces count wrong picks and route through the
// helper; no direct full-slot claim remains in game.js.
for (const token of [
  'let ougiWrongCount = 0;',
  'ougiWrongCount = 0;',
  'ougiWrongCount++; // cycle 661',
  '{ wrongCount: ougiWrongCount }',
  'chant.wrongCount = 0;',
  'chant.wrongCount++; // cycle 661',
  'Study.claimChantReward({ xp: 10, stamps: 1, yen: 320, purified: 2 }, chant.wrongCount)',
  '오답 뒤 완성이라 감쇠 보상 XP 5예요. 전액 보상은 무오답 완성만 받아요.',
]) {
  assert.ok(game.includes(token), `game wiring: ${token}`);
}
assert.ok(!game.includes("claimRewardSlot('chant'"),
  'direct chant full-slot claim gone');
assert.ok(engine.includes('claimChantReward,'), 'helper exported');
assert.ok(en.includes('Full rewards need a flawless chant.'),
  'en elimination copy present');

console.log('test-chant-elimination-reward: PASS');
