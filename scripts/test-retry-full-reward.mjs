#!/usr/bin/env node
// Cycle 656: keigo paid its full first-completion reward only on a
// first-try pass, but the anime (yen 800) and diary (yen 600)
// modals paid full after a failed attempt had revealed every
// answer and the retry merely recalled it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Behaviour: extract the pure decision.
const start = engine.indexOf('/*LESSON-FULL-REWARD-CORE-START*/');
const end = engine.indexOf('/*LESSON-FULL-REWARD-CORE-END*/', start);
assert.ok(start >= 0 && end > start, 'lessonFullRewardDecision core present');
const decide = new Function(
  `${engine.slice(start, end)}\nreturn lessonFullRewardDecision;`)();

assert.equal(decide(true, 0), true, 'first completion, first try: full');
assert.equal(decide(true, 1), false, 'first completion after 1 fail: decay');
assert.equal(decide(true, 5), false, 'first completion after many fails: decay');
assert.equal(decide(false, 0), false, 'repeat completion: decay');
assert.equal(decide(false, 2), false, 'repeat after fails: decay');
assert.equal(decide(true, undefined), true, 'missing count treated as 0');
assert.equal(decide(true, NaN), true, 'NaN count treated as 0');
assert.equal(decide(1, 0), false, 'non-boolean first flag is not full');
assert.equal(decide(undefined, 0), false, 'missing first flag is not full');

// Exported for the UI.
assert.ok(engine.includes('    lessonFullRewardDecision,\n'),
  'decision exported');

// Wiring: all three lesson surfaces share the decision.
for (const token of [
  'Study.lessonFullRewardDecision(firstCompletion, quizWrongCount)',
  'Study.lessonFullRewardDecision(firstCompletion, animeWrongCount)',
  'Study.lessonFullRewardDecision(firstCompletion, diaryFailedAttempts)',
  "Study.lessonQuizFailCount('quotes', quote.id)", // cycle 664 persisted seed
  'animeWrongCount += 1;',
  "Study.lessonQuizFailCount('diaries', diary.id)", // cycle 664 persisted seed
  'diaryFailedAttempts += 1;',
]) {
  assert.ok(ui.includes(token), `study-ui wiring: ${token}`);
}

// The old unconditional full-reward paths are gone.
assert.ok(!ui.includes('const repeatPlan = firstCompletion ? null'),
  'no surface pays full on firstCompletion alone');
assert.ok(!ui.includes('const r = firstCompletion\n'),
  'no surface awards full reward on firstCompletion alone');

// Full-reward amounts unchanged; decay plan is the shared bounded one.
assert.ok(ui.includes('yen: 800'), 'anime full reward amount kept');
assert.ok(ui.includes('yen: 600'), 'diary full reward amount kept');
assert.equal((ui.match(/claimLessonRepeatReward\(\)/g) || []).length, 3,
  'keigo/anime/diary all fall back to the decay plan');

console.log('test-retry-full-reward: PASS');
