#!/usr/bin/env node
// Cycle 652: the keigo retry button promises a different question,
// but a plain random redraw repeated the just-failed question one
// time in three on three-quiz lessons, answer already revealed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Behaviour: extract the pure picker and sweep every current index
// and random value; the result must never be the current question.
const start = engine.indexOf('  function pickDifferentQuizIndex(count, currentIndex, randomValue) {');
const end = engine.indexOf('\n  // Shuffle a stored option list', start);
assert.ok(start >= 0 && end > start, 'picker present');
const pick = new Function(`${engine.slice(start, end)}\nreturn pickDifferentQuizIndex;`)();
for (const count of [2, 3, 4, 10]) {
  for (let cur = 0; cur < count; cur++) {
    for (const r of [0, 0.1, 0.3333, 0.5, 0.9, 0.999999, 1, -1]) {
      const next = pick(count, cur, r);
      assert.ok(next >= 0 && next < count, `in range ${count}/${cur}/${r}`);
      assert.notEqual(next, cur, `different question ${count}/${cur}/${r}`);
    }
  }
}
assert.equal(pick(1, 0, 0.5), 0, 'single quiz stays');
assert.equal(pick(0, 0, 0.5), -1, 'no quiz');
assert.ok(pick(3, -1, 0.999999) >= 0 && pick(3, -1, 0.999999) < 3,
  'invalid current still in range');
// Both other questions of a three-quiz lesson are reachable.
assert.deepEqual(new Set([pick(3, 0, 0), pick(3, 0, 0.99)]), new Set([1, 2]),
  'all alternatives reachable');

// Wiring: the modal tracks the index and redraws through the picker,
// with a layout-change guard for single-quiz lessons.
assert.ok(ui.includes('let lessonQuizIndex ='), 'index tracked');
assert.ok(ui.includes('Study.pickDifferentQuizIndex(lesson.quiz.length, lessonQuizIndex, Math.random())'),
  'redraw uses picker');
assert.ok(ui.includes('lessonQuizOpts.every((opt, i) => opt === previousOpts[i])'),
  'identical layout swapped');
assert.ok(!ui.includes('lessonQuiz = lesson.quiz[Math.floor(Math.random() * lesson.quiz.length)];'),
  'plain random redraw removed');
assert.ok(engine.includes('    pickDifferentQuizIndex,\n'), 'picker exported');
console.log('test-keigo-retry-different-question: PASS');
