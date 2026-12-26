#!/usr/bin/env node
// Cycle 607: keigo quiz outcome lived only in the DOM, so the
// Korean toggle re-render wiped explanation/retry/continue while
// options stayed disabled. Result + chosen index are preserved.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const seg = ui.slice(ui.indexOf('function openKeigoModal('), ui.indexOf('function openAnimeModal('));
assert.ok(seg.includes('let quizResult = null;'), 'result state declared');
const redraw = seg.slice(seg.indexOf('function redrawQuiz()'));
assert.ok(redraw.includes('quizResult = null;'), 'retry redraw clears result');
assert.ok(seg.includes("${quizResult ? quizResult.html : ''}"), 're-render restores result HTML');
assert.ok(seg.includes('quizResult.chosenIdx === idx && !quizResult.ok'), 'wrong marking restored');
assert.ok(seg.includes("quizResult && opt === q.answer ? ' correct'"), 'correct marking restored');
assert.ok(seg.includes('quizResult = { ok: true,'), 'correct outcome preserved');
assert.ok(seg.includes('quizResult = { ok: false,'), 'wrong outcome preserved');
assert.ok(seg.includes("encounterBody.querySelector('#btn-keigo-retry')"), 'retry rebound after re-render');
assert.ok(seg.includes("encounterBody.querySelector('#btn-keigo-continue')"), 'continue rebound after re-render');
console.log('test-keigo-quiz-result-preserve: OK');
