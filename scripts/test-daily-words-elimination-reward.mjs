#!/usr/bin/env node
// Cycle 660: daily-words wrong picks disable the choice and show a
// hint, yet completion paid the full XP +50 / stamp +1 even when
// every word was solved by elimination (all assisted). Same rule
// as cycles 656-658: clean words pay full, assisted words decay,
// and the stamp needs an all-clean run.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

// Behaviour: run the real helper extracted from the quiz-state block.
const start = daily.indexOf('function dailyCompletionReward(results, total) {');
assert.ok(start >= 0, 'dailyCompletionReward present');
const end = daily.indexOf('\n  function markQuizWrong', start);
assert.ok(end > start, 'helper slice bounded');
const reward = new Function(
  `${daily.slice(start, end)}\nreturn dailyCompletionReward;`)();

assert.deepEqual(reward([2, 2, 2, 2, 2], 5),
  { xp: 50, stamps: 1, clean: 5, assisted: 0, questType: 'LESSON' }, 'all clean: full, unchanged');
assert.deepEqual(reward([1, 1, 1, 1, 1], 5),
  { xp: 10, stamps: 0, clean: 0, assisted: 5, questType: null }, 'all elimination: decayed, no stamp');
assert.deepEqual(reward([2, 2, 2, 2, 1], 5),
  { xp: 42, stamps: 0, clean: 4, assisted: 1, questType: 'LESSON' }, 'one assisted: per-word decay, no stamp');
assert.deepEqual(reward([2, 1, 2, 1, 2], 5),
  { xp: 34, stamps: 0, clean: 3, assisted: 2, questType: 'LESSON' }, 'mixed run');
assert.deepEqual(reward([], 5),
  { xp: 0, stamps: 0, clean: 0, assisted: 0, questType: null }, 'empty: nothing');
assert.deepEqual(reward(null, 5),
  { xp: 0, stamps: 0, clean: 0, assisted: 0, questType: null }, 'null results tolerated');
assert.equal(reward([2, 2, 2, 2, 2], 0).stamps, 0, 'no total: no stamp');

// Wiring: the completion payoff routes through the helper and the
// old unconditional full reward is gone.
for (const token of [
  'var dailyReward = dailyCompletionReward(st.results, WORD_COUNT);',
  "window.KotobaStudy.awardReward({ xp: dailyReward.xp, stamps: dailyReward.stamps, questType: dailyReward.questType });",
  '스탬프 +1은 전부 ✓일 때만 받아요.',
]) {
  assert.ok(daily.includes(token), `daily wiring: ${token}`);
}
assert.ok(!daily.includes("awardReward({ xp: 50, stamps: 1"),
  'old unconditional full reward gone');
assert.ok(en.includes('The +1 stamp needs an all-✓ run.'),
  'en guide fragment present');

console.log('test-daily-words-elimination-reward: PASS');
