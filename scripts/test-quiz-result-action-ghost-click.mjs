#!/usr/bin/env node
// Cycle 729: quiz options were ghost-guarded (683/684), but the
// result actions that render immediately after the answer tap --
// keigo retry/continue, anime retry, diary retry, level-test
// next/play/retry, dungeon-quiz next/confirm, daily-words next --
// were not. A double-tap echo on the answer could skip the
// explanation (the learning moment, cycle 80), reshuffle a retry,
// close the lesson via continue, start the game from the level
// result, or settle a dungeon quiz unchosen. Every result action
// now binds the 450ms + own-pointerdown guard (683 parity)
// against its render moment; the daily next button guards against
// when its feedback first appeared, not every panel re-render.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
const validate = readFileSync(join(root, 'scripts/validate-content.mjs'), 'utf8');

// Each study-ui result action: selector binding site is followed
// by its guard check before the effect runs.
const guarded = [
  ['#btn-keigo-retry', 'redrawQuiz()', 2],
  ['#btn-keigo-continue', 'opts.onContinue()', 2],
  ['#btn-anime-retry', 'renderAnimeQuiz()', 1],
  ['#btn-diary-retry', 'resetDiaryQuizForRetry()', 2],
  ['#btn-lt-play', 'levelTestDialog.close()', 1],
  ['#btn-lt-retry', 'openLevelTest()', 1],
  ['#btn-lt-next', 'idx++', 1],
  ['#btn-dq-next', 'step++', 1],
];
for (const [sel, effect, sites] of guarded) {
  const parts = ui.split(sel);
  // HTML template mentions + binding sites; count guarded sites.
  const guardSites = parts.slice(1).filter((seg) =>
    seg.slice(0, 700).includes('return; // cycle 729')).length;
  assert.equal(guardSites, sites, `guarded sites for ${sel}`);
  const at = ui.lastIndexOf(sel);
  const seg = ui.slice(at, at + 1800);
  const guardAt = seg.indexOf('return; // cycle 729');
  assert.ok(guardAt >= 0, `ghost guard wired: ${sel}`);
  assert.ok(seg.indexOf(effect) > guardAt,
    `guard precedes effect ${effect} for ${sel}`);
}
// No result action keeps a bare unguarded click binding.
for (const bare of [
  "retryBtn.addEventListener('click', redrawQuiz)",
  "diaryRetryBtn.addEventListener('click', resetDiaryQuizForRetry)",
  "retryBtn.addEventListener('click', resetDiaryQuizForRetry)",
  "querySelector('#btn-lt-retry').addEventListener",
  "querySelector('#btn-lt-next').addEventListener",
  "querySelector('#btn-dq-next').addEventListener",
]) assert.ok(!ui.includes(bare), `bare binding gone: ${bare}`);

// Daily next: guarded against feedback appearance, stamped there.
assert.ok(daily.includes(
  'bindDailyChoiceGhostGuard(nextBtn, pendingFeedbackAt || 0)'),
  'daily next guard bound to feedback timestamp');
assert.ok(daily.includes('pendingFeedbackAt = performance.now(); // cycle 729'),
  'feedback timestamp stamped on answer');
const dailyAt = daily.indexOf("getElementById('daily-next')");
const dailySeg = daily.slice(dailyAt, dailyAt + 700);
assert.ok(dailySeg.indexOf('return; // cycle 729') >= 0
  && dailySeg.indexOf('pendingFeedback = null')
    > dailySeg.indexOf('return; // cycle 729'),
  'daily guard precedes feedback clear');

assert.ok(validate.includes('cycle 729'), 'validate guard present');
console.log('test-quiz-result-action-ghost-click: PASS');
