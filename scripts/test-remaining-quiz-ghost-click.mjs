#!/usr/bin/env node
// Cycle 684: level-test (time guard only), codex quiz (no guard)
// and daily-word choices (no guard) were the residual quiz
// surfaces after 403/677/679/680/683. A held opening/next tap
// released over a freshly rendered option auto-answered it —
// codex/daily wrong picks persist a fail / assisted result.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');

// Exercise the daily helper with a fake btn/clock.
const start = daily.indexOf('function bindDailyChoiceGhostGuard');
const end = daily.indexOf('function todayStr');
assert.ok(start > 0 && end > start, 'daily helper found');
let now = 1000;
const performance = { now: () => now };
const bindDailyChoiceGhostGuard = new Function('performance',
  `${daily.slice(start, end)}; return bindDailyChoiceGhostGuard;`)(performance);
function fakeBtn() {
  const handlers = {};
  return { handlers, addEventListener: (t, f) => { handlers[t] = f; } };
}
{
  const btn = fakeBtn();
  const guard = bindDailyChoiceGhostGuard(btn, 1000);
  now = 1100; assert.equal(guard({ detail: 1 }), false, 'inside window');
  now = 9000; assert.equal(guard({ detail: 1 }), false, 'held tap never arms');
  assert.equal(guard({ detail: 0 }), true, 'keyboard passes time guard');
}
{
  const btn = fakeBtn();
  const guard = bindDailyChoiceGhostGuard(btn, 1000);
  now = 1200; btn.handlers.pointerdown();
  now = 2000; assert.equal(guard({ detail: 1 }), false, 'early pointerdown');
  btn.handlers.pointerdown();
  assert.equal(guard({ detail: 1 }), true, 'fresh tap counts');
}

// Wiring: all three surfaces check the guard before accounting.
assert.ok(study.includes('const ghostGuard = bindQuizOptionGhostGuard(btn, stepOpenedAt);'),
  'level-test wiring');
assert.ok(study.includes('const ghostGuard = bindQuizOptionGhostGuard(optBtn, codexOpenedAt);'),
  'codex wiring');
assert.equal(study.split('if (!ghostGuard(e)) return; // cycle 684').length - 1, 2,
  'study-ui guard checks');
assert.ok(daily.includes('var ghostGuard = bindDailyChoiceGhostGuard(btn, dailyOpenedAt);'),
  'daily wiring');
assert.ok(daily.includes('if (!ghostGuard(e)) return; // cycle 684'),
  'daily guard check');
// The old time-only level-test check must be gone (the dungeon
// modal keeps its own armed+time pair, so exactly one remains).
assert.equal(study.split(
  'if (!quizOptionClickAllowed(stepOpenedAt, performance.now())) return;').length - 1, 1,
  'level-test time-only guard replaced');
console.log('test-remaining-quiz-ghost-click: PASS');
