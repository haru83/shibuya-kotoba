#!/usr/bin/env node
// Cycle 653: an anime-quote retry reshuffled with no guarantee, so
// the revealed answer stayed in the same slot one time in four and
// the retry could be passed by position recall. reshuffledOptions
// must always move the answer slot when another slot exists.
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
const reshuffledOptions = new Function(`
  ${extract('shuffle', '\n  // Cycle 23 quiz integrity')}
  ${extract('pickDifferentQuizIndex', '\n  // Shuffle a stored option list')}
  ${extract('shuffledOptions', '\n  // Cycle 653:')}
  ${extract('reshuffledOptions', '\n  // Cycle 30: keigo quizzes')}
  return reshuffledOptions;
`)();

// Behaviour: for every previous slot, many retries never keep the
// answer there, keep the option set intact, and track the answer.
for (const n of [2, 3, 4, 5]) {
  const options = Array.from({ length: n }, (_, i) => `opt${i}`);
  for (let prev = 0; prev < n; prev++) {
    const seen = new Set();
    for (let trial = 0; trial < 400; trial++) {
      const r = reshuffledOptions(options, 0, prev);
      assert.notEqual(r.answerIndex, prev,
        `answer moved n=${n} prev=${prev}`);
      assert.equal(r.options[r.answerIndex], 'opt0', 'answer tracked');
      assert.deepEqual([...r.options].sort(), [...options].sort(),
        'option set intact');
      seen.add(r.answerIndex);
    }
    assert.equal(seen.size, n - 1, `all other slots reachable n=${n}`);
  }
}
// Degenerate inputs stay safe.
assert.deepEqual(reshuffledOptions(['only'], 0, 0),
  { options: ['only'], answerIndex: 0 }, 'single option');
const noPrev = reshuffledOptions(['a', 'b'], 1, -1);
assert.equal(noPrev.options[noPrev.answerIndex], 'b', 'invalid prev ok');
// Source options are not mutated.
const src = ['a', 'b', 'c', 'd'];
reshuffledOptions(src, 2, 0);
assert.deepEqual(src, ['a', 'b', 'c', 'd'], 'source untouched');

// Wiring: the anime retry passes its current answer slot through
// the guaranteeing helper, and the helper is exported.
assert.ok(ui.includes('Study.reshuffledOptions(quoteQuiz.options,'),
  'anime retry uses reshuffledOptions');
assert.ok(ui.includes('quoteQuiz.correctIndex, animeQuiz.answerIndex)'),
  'previous answer slot passed');
assert.ok(engine.includes('    reshuffledOptions,\n'), 'helper exported');
console.log('test-anime-retry-answer-moves: PASS');
