#!/usr/bin/env node
// Cycle 658: dialogue (sign/NPC) wrong picks did not disable the
// choice, so elimination clicking paid the full sign reward
// (yen 1000 + stamp) and burned a daily full-reward slot. A pass
// after any wrong pick now claims only the decayed tier.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// Behaviour: run the real helper with counting slot stubs.
const start = engine.indexOf('function claimDialogueQuizReward(kind, wrongCount) {');
assert.ok(start >= 0, 'claimDialogueQuizReward present');
const end = engine.indexOf('\n  // Cycle 623:', start);
assert.ok(end > start, 'helper slice bounded');
function makeClaim(fullAvailable = true) {
  const calls = { full: 0, decay: 0 };
  const fn = new Function('claimRewardSlot', 'claimDecayedReward', 'consumePendingQuizFails', 'SIGN_FULL_REWARD_PER_DAY',
    `${engine.slice(start, end)}\nreturn claimDialogueQuizReward;`)(
    () => { calls.full += 1; return fullAvailable; },
    () => { calls.decay += 1; return { tier: 'decay', reward: { xp: 5 } }; },
    () => 0,
    5);
  return { fn, calls };
}
{
  const { fn, calls } = makeClaim();
  const r = fn('billboard', 0);
  assert.equal(r.tier, 'full', 'first-try sign pass: full');
  assert.equal(r.reward.yen, 1000);
  assert.deepEqual(calls, { full: 1, decay: 0 });
}
{
  const { fn, calls } = makeClaim();
  const r = fn('billboard', 2);
  assert.equal(r.tier, 'decay', 'elimination pass: decay only');
  assert.equal(r.reward.xp, 5);
  assert.equal(r.eliminated, true);
  assert.deepEqual(calls, { full: 0, decay: 1 }, 'full slot not burned');
}
{
  const { fn, calls } = makeClaim(false);
  const r = fn('billboard', 0);
  assert.equal(r.tier, 'decay', 'slot exhausted first-try: decay');
  assert.deepEqual(calls, { full: 1, decay: 1 });
}
{
  const { fn, calls } = makeClaim();
  assert.equal(fn('npc', 0).tier, 'full', 'onboarding NPC first try: slot-free full');
  assert.deepEqual(calls, { full: 0, decay: 0 });
  assert.equal(fn('npc', 1).tier, 'decay', 'onboarding NPC elimination: decay');
}

// Wiring: game counts wrong picks, disables the wrong choice, and
// routes the payoff through the helper.
for (const token of [
  'let dlgWrongCount = 0;',
  'dlgWrongCount += 1;',
  'Study.claimDialogueQuizReward(payload.kind, dlgWrongCount)',
  'const r = Study.awardReward(signPlan.reward);',
]) {
  assert.ok(game.includes(token), `game wiring: ${token}`);
}
assert.ok(!game.includes("Study.claimRewardSlot('sign', Study.SIGN_FULL_REWARD_PER_DAY || 5)"),
  'old unconditional sign slot claim gone');
assert.ok(engine.includes('    claimDialogueQuizReward,'),
  'helper exported');

console.log('test-dialogue-quiz-elimination-reward: PASS');
