#!/usr/bin/env node
// Cycle 601: a wrong anime-quote answer dead-ended the modal (all
// options disabled, no retry). Retry reshuffles in place and the
// FSRS outcome signal fires only on the first attempt.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const ui = read('game/js/study-ui.js');
const seg = ui.slice(ui.indexOf('function openAnimeModal('), ui.indexOf('function openDiaryModal('));

assert.ok(seg.includes('id="anime-quiz-opts"'), 'options container present');
assert.ok(seg.includes('function renderAnimeQuiz()'), 'options re-renderable');
assert.ok(seg.includes('renderAnimeQuiz();'), 'initial render called');
assert.ok(seg.includes('id="btn-anime-retry"'), 'retry button on wrong answer');
assert.ok(seg.includes('answered = false;'), 'retry resets answered');
assert.ok(seg.includes('let animeQuiz ='), 'quiz reshufflable');
assert.ok(seg.includes('!animeOutcomeRecorded'), 'FSRS outcome only on first attempt');
assert.ok(seg.includes('animeOutcomeRecorded = true;'), 'outcome flag set');
assert.ok(seg.includes('다시 도전'), 'retry label');

const en = read('game/js/locales/en.js');
assert.ok(en.includes('"다시 도전": "Try again"'), 'en retry string exists');

console.log('test-anime-quiz-retry: OK');
