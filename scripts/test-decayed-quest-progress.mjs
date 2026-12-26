#!/usr/bin/env node
// Cycle 667: decayed payoffs are XP-only with no questType on every
// surface (sign 658, level test, lesson repeat, chant 661, quest
// decay), so they never farm daily-quest progress or the learning
// streak. Two residuals broke the rule: codex elimination passes
// (657) still paid questType QUIZ across 200 entries, and an
// all-assisted daily-words completion (660) still paid LESSON.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');

// Codex: full tier keeps QUIZ progress; decayed tier drops it.
const codexStart = engine.indexOf('function answerCodexQuiz(kind, id, correct, wrongCount) {');
assert.ok(codexStart >= 0, 'answerCodexQuiz present');
const codexBody = engine.slice(codexStart, engine.indexOf('\n  function markCompleted', codexStart));
assert.ok(codexBody.includes("awardReward({ xp: 10, stamps: 1, yen: 300, purified: 1, questType: 'QUIZ' })"),
  'codex full tier keeps QUIZ progress');
assert.ok(codexBody.includes('awardReward({ xp: 5 });'),
  'codex decayed tier is XP-only');
assert.ok(!codexBody.includes("xp: 5, questType"),
  'codex decayed tier carries no questType');

// Daily words: behaviour of the real helper.
const start = daily.indexOf('function dailyCompletionReward(results, total) {');
const end = daily.indexOf('\n  function markQuizWrong', start);
assert.ok(start >= 0 && end > start, 'dailyCompletionReward slice bounded');
const reward = new Function(
  `${daily.slice(start, end)}\nreturn dailyCompletionReward;`)();
assert.equal(reward([1, 1, 1, 1, 1], 5).questType, null,
  'all assisted: no LESSON progress');
assert.equal(reward([2, 1, 1, 1, 1], 5).questType, 'LESSON',
  'one clean word: LESSON progress kept');
assert.equal(reward([2, 2, 2, 2, 2], 5).questType, 'LESSON',
  'all clean: LESSON progress kept');
assert.equal(reward([], 5).questType, null, 'empty: no progress');
assert.ok(daily.includes('questType: dailyReward.questType'),
  'caller routes helper questType');
assert.ok(!daily.includes("stamps: dailyReward.stamps, questType: 'LESSON'"),
  'unconditional LESSON progress gone');

console.log('test-decayed-quest-progress: PASS');
