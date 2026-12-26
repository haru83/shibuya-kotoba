#!/usr/bin/env node
// Cycle 600: a failed diary quiz dead-ended (all options disabled,
// no result/retry), and the KR toggle re-render erased per-question
// verdicts/explanations. Chosen/result state is kept per question,
// the final result shows pass/fail, failure offers an in-modal
// retry, and the FSRS outcome is recorded only on the first attempt.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const ui = read('game/js/study-ui.js');
const seg = ui.slice(ui.indexOf('function openDiaryModal('), ui.indexOf('function openLevelTest('));

assert.ok(seg.includes('const chosenMap = new Map();'), 'chosen option kept per question');
assert.ok(seg.includes('const resultMap = new Map();'), 'result HTML kept per question');
assert.ok(seg.includes("${resultMap.get(qi) || ''}"), 're-render restores result HTML');
assert.ok(seg.includes("chosenMap.get(qi) === opt"), 're-render restores wrong marking');
assert.ok(seg.includes('id="diary-final-result"'), 'final result region present');
assert.ok(seg.includes('불합격 (${score}/${diary.quiz.length})'), 'failure result shown');
assert.ok(seg.includes('id="btn-diary-retry"'), 'retry button present');
assert.ok(seg.includes('answeredSet.clear();'), 'retry resets answered set');
assert.ok(seg.includes('resultMap.clear();'), 'retry resets results');
assert.ok(seg.includes('!diaryOutcomeRecorded'), 'FSRS outcome only on first attempt');
assert.ok(seg.includes('diaryOutcomeRecorded = true;'), 'outcome recorded flag set');

const en = read('game/js/locales/en.js');
assert.ok(en.includes('"불합격 (${score}/${diary.quiz.length})'), 'en failure string');
assert.ok(en.includes('"합격! ${score}/${diary.quiz.length}"'), 'en pass string');

console.log('test-diary-quiz-retry: OK');
