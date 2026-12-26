#!/usr/bin/env node
// Cycle 668: level test paid the full reward (3 stamps, ¥1,200,
// QUIZ progress) even at 0/10, so clicking through any answers
// farmed it once a day. Below 40% only capped decayed XP pays and
// the full slot is preserved; stamps/yen scale with score above.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');

const start = engine.indexOf('function levelTestRewardPlan(score, total) {');
const end = engine.indexOf('\n  // detail:', start);
assert.ok(start >= 0 && end > start, 'levelTestRewardPlan slice bounded');
const plan = new Function(
  `${engine.slice(start, end)}\nreturn levelTestRewardPlan;`)();

assert.equal(plan(0, 10).tier, 'low', '0/10 is low');
assert.deepEqual(plan(0, 10).reward, { xp: 5 }, '0/10 pays decayed XP only');
assert.equal(plan(3, 10).tier, 'low', '3/10 still low');
assert.equal(plan(0, 0).tier, 'low', 'empty test is low');
const mid = plan(4, 10);
assert.equal(mid.tier, 'full', '4/10 reaches full tier');
assert.equal(mid.reward.stamps, 1, '4/10 stamps scale down');
assert.equal(mid.reward.yen, 480, '4/10 yen scales with score');
assert.equal(mid.reward.questType, 'QUIZ', 'full tier keeps QUIZ progress');
assert.equal(plan(7, 10).reward.stamps, 2, '7/10 stamps');
assert.equal(plan(7, 10).reward.yen, 840, '7/10 yen');
const top = plan(10, 10);
assert.equal(top.reward.stamps, 3, '10/10 keeps old stamps');
assert.equal(top.reward.yen, 1200, '10/10 keeps old yen');
assert.equal(top.reward.xp, 55, '10/10 keeps old XP');

// Grade wiring: full slot only claimed on the full tier, so a low
// score preserves it for a retake; low repeats use the decay cap.
assert.ok(engine.includes("const fullReward = plan.tier === 'full'\n      && claimRewardSlot('levelTest', LEVEL_TEST_FULL_REWARD_PER_DAY);"),
  'full slot preserved below 40%');
assert.ok(engine.includes("const decay = fullReward ? null : claimDecayedReward('levelTest');"),
  'low/repeat pays capped decay');
assert.ok(!engine.includes("awardReward({ xp: 25 + score * 3, stamps: 3, yen: 1200, questType: 'QUIZ' })"),
  'unconditional full reward gone');
assert.ok(engine.includes('    levelTestRewardPlan,'), 'helper exported');

console.log('test-level-test-score-reward: PASS');
