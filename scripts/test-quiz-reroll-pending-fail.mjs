#!/usr/bin/env node
// Cycle 666: sign dialogue and the ougi chip modal reroll a fresh
// question/sentence on reopen, and their wrong counts were modal
// locals -- wrong pick, close, reopen, flawless pass paid the full
// reward as if no elimination had happened (reload reset it too).
// Wrong picks now record a persisted pending fail; the next pass
// consumes it and claims only the decayed tier, once. Also the
// chant strip's fire-first hit claimed the full chant reward
// before the quiz (even on timeout) and completion claimed a
// second slot; fire-first now pays no reward.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// Behaviour: run the real claim helpers with a pending-fail store.
const start = engine.indexOf('function claimDialogueQuizReward(kind, wrongCount) {');
const end = engine.indexOf('\n  // Cycle 623:', start);
assert.ok(start >= 0 && end > start, 'claim helpers present');
function makeClaims(pending) {
  const store = { ...pending };
  const calls = { full: 0, decay: 0 };
  const fns = new Function(
    'claimRewardSlot', 'claimDecayedReward', 'consumePendingQuizFails',
    'SIGN_FULL_REWARD_PER_DAY', 'CHANT_FULL_REWARD_PER_DAY',
    `${engine.slice(start, end)}\nreturn { claimDialogueQuizReward, claimChantReward };`)(
    () => { calls.full++; return true; },
    () => { calls.decay++; return { tier: 'decay', reward: { xp: 5 } }; },
    (kind) => { const n = store[kind] || 0; delete store[kind]; return n; },
    5, 5);
  return { fns, calls, store };
}
{
  // Wrong on a sign, closed, reopened flawless: decayed once,
  // full slot kept, pending consumed so the next pass is full.
  const { fns, calls, store } = makeClaims({ sign: 1 });
  const r = fns.claimDialogueQuizReward('billboard', 0);
  assert.equal(r.tier, 'decay', 'pending sign fail: decayed');
  assert.equal(r.eliminated, true, 'pending flagged eliminated');
  assert.deepEqual(calls, { full: 0, decay: 1 }, 'full slot kept');
  assert.deepEqual(store, {}, 'pending consumed once');
  assert.equal(fns.claimDialogueQuizReward('billboard', 0).tier, 'full',
    'next flawless sign pass: full again');
}
{
  const { fns } = makeClaims({ dialogue: 2 });
  assert.equal(fns.claimDialogueQuizReward('npc', 0).tier, 'decay',
    'pending NPC dialogue fail: decayed');
  assert.equal(fns.claimDialogueQuizReward('npc', 0).tier, 'full',
    'NPC pending consumed once');
}
{
  // Ougi modal wrong, cancelled, completed via strip/writing:
  // same chant slot, so the pending fail still decays it once.
  const { fns, calls } = makeClaims({ chant: 1 });
  const full = { xp: 10, stamps: 1, yen: 320, purified: 2 };
  const r = fns.claimChantReward(full, 0);
  assert.equal(r.tier, 'decay', 'pending chant fail: decayed');
  assert.equal(r.eliminated, true);
  assert.deepEqual(calls, { full: 0, decay: 1 }, 'chant full slot kept');
  assert.equal(fns.claimChantReward(full, 0).tier, 'full',
    'next flawless chant: full again');
}
{
  const { fns } = makeClaims({});
  assert.equal(fns.claimDialogueQuizReward('billboard', 0).tier, 'full',
    'no pending, flawless: full');
  assert.equal(fns.claimChantReward({ xp: 15 }, 0).tier, 'full',
    'no pending chant: full');
}

// Wiring: wrong picks persist pending fails; exports exist.
for (const token of [
  'function pendingQuizFailCount(kind) {',
  'function notePendingQuizFail(kind) {',
  'function consumePendingQuizFails(kind) {',
  "consumePendingQuizFails(kind === 'billboard' ? 'sign' : 'dialogue')",
  "consumePendingQuizFails('chant')",
  '    notePendingQuizFail,',
  '    pendingQuizFailCount,',
]) {
  assert.ok(engine.includes(token), `engine wiring: ${token}`);
}
for (const token of [
  "Study.notePendingQuizFail('chant'); // cycle 666",
  "Study.notePendingQuizFail(payload.kind === 'billboard' ? 'sign' : 'dialogue'); // cycle 666",
  "unleashOugiAttack(0.65, '文章奥義 발동! 영창을 완성하면 추가타!', null, null, { reward: false });",
]) {
  assert.ok(game.includes(token), `game wiring: ${token}`);
}
assert.ok(!game.includes("unleashOugiAttack(0.65, '文章奥義 발동! 영창을 완성하면 추가타!', null, null);"),
  'fire-first reward claim gone');

console.log('test-quiz-reroll-pending-fail: PASS');
