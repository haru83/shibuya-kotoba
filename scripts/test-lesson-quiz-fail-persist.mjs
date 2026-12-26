#!/usr/bin/env node
// Cycle 664: keigo/anime/diary failed-attempt counts lived in
// modal locals and the codex count in a module Map, so closing
// the modal (or reloading, for codex) reset them while the lesson
// was still uncompleted -- the retry that merely recalled the
// revealed answer paid the full first-completion reward again,
// bypassing cycles 656/657. Fails now persist per kind:id in the
// profile until first completion clears them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Behaviour: extract the pure core.
const start = engine.indexOf('/*LESSON-FULL-REWARD-CORE-START*/');
const end = engine.indexOf('/*LESSON-FULL-REWARD-CORE-END*/', start);
assert.ok(start >= 0 && end > start, 'lesson fail core present');
const { lessonFullRewardDecision, lessonQuizFailKey, effectiveLessonWrongCount } =
  new Function(`${engine.slice(start, end)}\nreturn { lessonFullRewardDecision, lessonQuizFailKey, effectiveLessonWrongCount };`)();

assert.equal(lessonQuizFailKey('keigo', 'k12'), 'keigo:k12');
assert.equal(lessonQuizFailKey('quotes', 7), 'quotes:7');
assert.equal(lessonQuizFailKey('', 'k12'), '', 'missing kind rejected');
assert.equal(lessonQuizFailKey('keigo', ''), '', 'missing id rejected');
assert.equal(lessonQuizFailKey(null, null), '', 'null rejected');
assert.equal(lessonQuizFailKey(' keigo ', ' k12 '), 'keigo:k12', 'trimmed');

assert.equal(effectiveLessonWrongCount(2, 0), 2, 'persisted survives reopen');
assert.equal(effectiveLessonWrongCount(0, 3), 3, 'local elimination counts');
assert.equal(effectiveLessonWrongCount(2, 3), 3, 'max, never undercounts');
assert.equal(effectiveLessonWrongCount(undefined, NaN), 0, 'garbage is 0');
assert.equal(effectiveLessonWrongCount(-1, -2), 0, 'negatives are 0');

// The reopen bypass is closed at the decision level.
assert.equal(lessonFullRewardDecision(true,
  effectiveLessonWrongCount(1, 0)), false, 'reopen after fail: decay');
assert.equal(lessonFullRewardDecision(true,
  effectiveLessonWrongCount(0, 0)), true, 'clean first try: full');

// Persistence wiring: default, sanitize, note/count/clear, export.
for (const token of [
  'lessonQuizFails: {},',
  'lessonQuizFails: sanitizeCountMap(parsed.lessonQuizFails, 4096),',
  'function lessonQuizFailCount(kind, id) {',
  'function noteLessonQuizFail(kind, id) {',
  'clearLessonQuizFails(kind, id); // cycle 664',
  '    lessonQuizFailCount,\n',
  '    noteLessonQuizFail,\n',
  "noteLessonQuizFail(kind, id); // cycle 664: survives reload",
  'effectiveLessonWrongCount(persistedFails, wrongCount)',
]) {
  assert.ok(engine.includes(token), `study-engine wiring: ${token}`);
}

// UI wiring: all three lesson modals seed from and note to the
// persisted count; no modal-local reset remains.
for (const token of [
  "Study.lessonQuizFailCount(lesson.completionKind || 'keigo', lesson.id)",
  "Study.noteLessonQuizFail(lesson.completionKind || 'keigo', lesson.id); // cycle 664",
  "Study.lessonQuizFailCount('quotes', quote.id)",
  "Study.noteLessonQuizFail('quotes', quote.id); // cycle 664",
  "Study.lessonQuizFailCount('diaries', diary.id)",
  "Study.noteLessonQuizFail('diaries', diary.id); // cycle 664",
]) {
  assert.ok(ui.includes(token), `study-ui wiring: ${token}`);
}
for (const stale of [
  'let quizWrongCount = 0;',
  'let animeWrongCount = 0;',
  'let diaryFailedAttempts = 0;',
]) {
  assert.ok(!ui.includes(stale), `modal-local reset gone: ${stale}`);
}

console.log('test-lesson-quiz-fail-persist: PASS');
