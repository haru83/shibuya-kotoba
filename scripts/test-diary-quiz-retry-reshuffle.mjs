#!/usr/bin/env node
// Cycle 651: diary quiz retry must rebuild/shuffle options. The
// failed attempt reveals each answer, so reusing the exact layout
// made retry a position-recall exercise.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Behaviour: extract the builder and force Math.random to produce
// the previous order; the guard must still change the layout.
const start = ui.indexOf('    function buildDiaryQuizOpts(previousOpts) {');
const end = ui.indexOf('    let diaryQuizOpts = buildDiaryQuizOpts(null);', start);
assert.ok(start >= 0 && end > start, 'builder present');
const builderSrc = ui.slice(start, end);
const diary = { quiz: [{ answer: 'A', options: ['A', 'B', 'C', 'D'] }] };
const Study = { db: { diaries: [] } };
const build = new Function('diary', 'Study', 'Math',
  `${builderSrc}\nreturn buildDiaryQuizOpts;`)(diary, Study,
  { floor: Math.floor, random: () => 0.999999 });
const previous = [['A', 'B', 'C', 'D']];
const next = build(previous);
assert.deepEqual([...next[0]].sort(), ['A', 'B', 'C', 'D'], 'same option set');
assert.notDeepEqual(next[0], previous[0], 'retry layout changes');
assert.equal(next[0].filter((x) => x === 'A').length, 1, 'answer once');

// Wiring: both retry buttons share the reset that rebuilds options.
assert.equal((ui.match(/resetDiaryQuizForRetry/g) || []).length, 3,
  'definition + two retry bindings');
assert.ok(ui.includes('diaryQuizOpts = buildDiaryQuizOpts(diaryQuizOpts);'),
  'retry rebuilds from previous layout');
assert.ok(!ui.includes('const diaryQuizOpts = (diary.quiz || []).map'),
  'immutable one-time options removed');
console.log('test-diary-quiz-retry-reshuffle: PASS');
