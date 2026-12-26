#!/usr/bin/env node
// Cycle 683: keigo/anime/diary lesson quizzes were the residual
// pointerdown-opened choice surfaces (403 dungeon, 677 dialogue/
// parry, 679 ougi, 680 death). The context button opens the
// lesson on pointerdown, so the same tap's click could land on
// the option rendered under the finger and auto-answer it —
// counting a wrong pick (persisted fail + decayed reward).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Extract the two pure helpers and exercise them with a fake btn.
const start = study.indexOf('function quizOptionClickAllowed');
const end = study.indexOf('function openDungeonQuizModal');
assert.ok(start > 0 && end > start, 'helper block found');
let now = 1000;
const performance = { now: () => now };
const bindQuizOptionGhostGuard = new Function('performance',
  `${study.slice(start, end)}; return bindQuizOptionGhostGuard;`)(performance);

function fakeBtn() {
  const handlers = {};
  return { handlers, addEventListener: (t, f) => { handlers[t] = f; } };
}

// Opening tap released over an option: no own pointerdown, blocked
// inside the window and however long the opening tap was held.
{
  const btn = fakeBtn();
  const guard = bindQuizOptionGhostGuard(btn, 1000);
  now = 1100; assert.equal(guard({ detail: 1 }), false);
  now = 9000; assert.equal(guard({ detail: 1 }), false);
  // Keyboard click passes the time guard alone.
  assert.equal(guard({ detail: 0 }), true);
}
// Pointerdown inside the opening window does not arm.
{
  const btn = fakeBtn();
  const guard = bindQuizOptionGhostGuard(btn, 1000);
  now = 1200; btn.handlers.pointerdown();
  now = 2000; assert.equal(guard({ detail: 1 }), false);
}
// Fresh tap after the window arms and counts.
{
  const btn = fakeBtn();
  const guard = bindQuizOptionGhostGuard(btn, 1000);
  now = 2000; btn.handlers.pointerdown();
  assert.equal(guard({ detail: 1 }), true);
}
// Getter form: retry redraw restarts the window.
{
  let openedAt = 1000;
  const btn = fakeBtn();
  const guard = bindQuizOptionGhostGuard(btn, () => openedAt);
  now = 2000; btn.handlers.pointerdown();
  assert.equal(guard({ detail: 1 }), true);
  openedAt = 5000; now = 5100;
  assert.equal(guard({ detail: 1 }), false);
}

// Wiring: all three lesson surfaces bind the guard and check it
// before any answer accounting; retry paths restart the window.
assert.equal(
  study.split('bindQuizOptionGhostGuard(btn, () => quizOpenedAt)').length - 1, 3,
  'keigo+anime+diary wirings');
assert.equal(study.split('if (!ghostGuard(e)) return; // cycle 683').length - 1, 3,
  'guard checked on all three surfaces');
assert.ok(study.split('quizOpenedAt = performance.now(); // cycle 683').length - 1 >= 3,
  'retry paths restart the window');
console.log('test-lesson-quiz-ghost-click: PASS');
