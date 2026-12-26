#!/usr/bin/env node
// Cycle 657: a wrong grammar/idiom codex pick only disabled that
// option, so elimination clicking still paid the full
// first-completion reward (stamp + yen 300) and burned a daily
// full-reward slot. Full reward now needs a first-try pass; the
// wrong count survives close/reopen and re-renders.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Behaviour: shared decision gates the codex full reward.
const start = engine.indexOf('/*LESSON-FULL-REWARD-CORE-START*/');
const end = engine.indexOf('/*LESSON-FULL-REWARD-CORE-END*/', start);
assert.ok(start >= 0 && end > start, 'lessonFullRewardDecision core present');
const decide = new Function(
  `${engine.slice(start, end)}\nreturn lessonFullRewardDecision;`)();
assert.equal(decide(true, 0), true, 'first completion, first try: full');
assert.equal(decide(true, 1), false, 'one eliminated option: no full');
assert.equal(decide(true, 3), false, 'full elimination: no full');
assert.equal(decide(false, 0), false, 'repeat completion: no full');

// Engine wiring: slot is claimed only after the decision passes
// (short-circuit), so an elimination pass keeps the slot for an
// honest first-try item; completion + small XP still record.
for (const token of [
  'function answerCodexQuiz(kind, id, correct, wrongCount) {',
  // Cycle 664: decision also counts persisted fails (reload-proof).
  'effectiveLessonWrongCount(persistedFails, wrongCount))\n        && claimRewardSlot(\'codexQuiz\', CODEX_QUIZ_FULL_REWARD_PER_DAY)',
  'awardReward({ xp: 10, stamps: 1, yen: 300, purified: 1, questType: \'QUIZ\' })',
  'awardReward({ xp: 5 });', // cycle 667: decayed = no QUIZ progress
]) {
  assert.ok(engine.includes(token), `engine wiring: ${token}`);
}
assert.ok(!engine.includes('function answerCodexQuiz(kind, id, correct) {'),
  'old unconditional signature gone');

// UI wiring: per-item wrong count in a module-level map (survives
// close/reopen + re-render), passed on every answer, cleared only
// on a correct pick.
for (const token of [
  'const codexWrongCounts = new Map();',
  'const wrongKey = `${quiz.kind}:${quiz.id}`;',
  'const wrongCount = codexWrongCounts.get(wrongKey) || 0;',
  'Study.answerCodexQuiz(quiz.kind, quiz.id, correct, wrongCount)',
  'codexWrongCounts.set(wrongKey, wrongCount + 1);',
  'codexWrongCounts.delete(wrongKey);',
]) {
  assert.ok(ui.includes(token), `study-ui wiring: ${token}`);
}
// The map must live outside the per-render bind handler.
assert.ok(ui.indexOf('const codexWrongCounts = new Map();')
  < ui.indexOf("learnQueryAll(scope, '.btn-codex-quiz')"),
  'wrong-count map is module-level, not per-render');

console.log('test-codex-quiz-elimination-reward: PASS');
