#!/usr/bin/env node
// Cycle 654: diary (651) and single-quiz keigo (652) retries only
// guaranteed the option layout differed, so each revealed answer
// stayed in its slot one time in four and the retry could still be
// passed by position recall (anime got the slot guarantee in 653).
// Both surfaces must now move the answer slot on every retry.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

function extract(name, nextMarker) {
  const start = engine.indexOf(`  function ${name}(`);
  const end = engine.indexOf(nextMarker, start);
  assert.ok(start >= 0 && end > start, `${name} present`);
  return engine.slice(start, end);
}
const helpers = new Function(`
  ${extract('shuffle', '\n  // Cycle 23 quiz integrity')}
  ${extract('pickDifferentQuizIndex', '\n  // Shuffle a stored option list')}
  ${extract('shuffledOptions', '\n  // Cycle 653:')}
  ${extract('reshuffledOptions', '\n  // Cycle 30: keigo quizzes')}
  return { pickDifferentQuizIndex, shuffledOptions, reshuffledOptions };
`)();

// Diary: extract the builder and chain 500 retries of a 3-question
// diary; every answer slot must move every time, sets intact.
{
  const start = ui.indexOf('    function buildDiaryQuizOpts(previousOpts) {');
  const end = ui.indexOf('    let diaryQuizOpts = buildDiaryQuizOpts(null);', start);
  assert.ok(start >= 0 && end > start, 'diary builder present');
  const diary = { quiz: [0, 1, 2].map((i) => ({
    answer: `A${i}`,
    options: [`A${i}`, `B${i}`, `C${i}`, `D${i}`]
  })) };
  const Study = { db: { diaries: [] },
    reshuffledOptions: helpers.reshuffledOptions };
  const build = new Function('diary', 'Study',
    `${ui.slice(start, end)}\nreturn buildDiaryQuizOpts;`)(diary, Study);
  let previous = build(null);
  for (let trial = 0; trial < 500; trial++) {
    const next = build(previous);
    next.forEach((opts, qi) => {
      const answer = diary.quiz[qi].answer;
      assert.notEqual(opts.indexOf(answer), previous[qi].indexOf(answer),
        `diary answer moved q${qi} trial ${trial}`);
      assert.deepEqual([...opts].sort(),
        [...diary.quiz[qi].options].sort(), 'diary option set intact');
    });
    previous = next;
  }
}

// Keigo: extract redrawQuiz and drive it with stub state. A
// single-quiz lesson must move the answer slot every retry; a
// multi-quiz lesson must change the question.
{
  const start = ui.indexOf('    function redrawQuiz() {');
  const end = ui.indexOf('\n    function render() {', start);
  assert.ok(start >= 0 && end > start, 'redrawQuiz present');
  const redrawSrc = ui.slice(start, end);
  function makeRedraw(lesson, initialOpts) {
    return new Function('lesson', 'Study', 'initialOpts', `
      let quizAnswered = true;
      let quizResult = { ok: false };
      let lessonQuizIndex = 0;
      let lessonQuiz = lesson.quiz[0];
      let lessonQuizOpts = initialOpts;
      let renders = 0;
      function render() { renders++; }
      ${redrawSrc}
      return { redrawQuiz, state: () => ({
        lessonQuizIndex, lessonQuizOpts, quizAnswered, quizResult, renders
      }) };
    `)(lesson, helpers, initialOpts);
  }
  const single = { quiz: [{ answer: 'A', options: ['A', 'B', 'C', 'D'] }] };
  const r1 = makeRedraw(single, ['B', 'A', 'C', 'D']);
  let prevSlot = 1;
  for (let trial = 0; trial < 500; trial++) {
    r1.redrawQuiz();
    const s = r1.state();
    const slot = s.lessonQuizOpts.indexOf('A');
    assert.notEqual(slot, prevSlot, `keigo answer moved trial ${trial}`);
    assert.deepEqual([...s.lessonQuizOpts].sort(), ['A', 'B', 'C', 'D'],
      'keigo option set intact');
    assert.equal(s.quizAnswered, false, 'answered reset');
    assert.equal(s.quizResult, null, 'result reset');
    prevSlot = slot;
  }
  assert.equal(r1.state().renders, 500, 'render per redraw');

  const multi = { quiz: [0, 1, 2].map((i) => ({
    answer: `A${i}`, options: [`A${i}`, `B${i}`, `C${i}`, `D${i}`]
  })) };
  const r2 = makeRedraw(multi, ['A0', 'B0', 'C0', 'D0']);
  let prevIndex = 0;
  for (let trial = 0; trial < 200; trial++) {
    r2.redrawQuiz();
    const idx = r2.state().lessonQuizIndex;
    assert.notEqual(idx, prevIndex, `keigo question changed trial ${trial}`);
    prevIndex = idx;
  }
}

// Wiring: both retry paths pass the previous answer slot through
// the guaranteeing helper.
assert.ok(ui.includes('previous.indexOf(q.answer)).options;'),
  'diary retry passes previous answer slot');
assert.ok(ui.includes('lessonQuizIndex === previousQuizIndex'),
  'keigo same-question redraw detected');
assert.ok(ui.includes('previousAnswerIndex).options.slice()'),
  'keigo retry passes previous answer slot');
console.log('test-retry-answer-slot-moves: PASS');
