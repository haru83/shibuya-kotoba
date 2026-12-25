// Cycle 478: beginner curriculum completion celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*BEGINNER-TRACK-COMPLETE-VFX-CORE-START\*\/([\s\S]*?)\/\*BEGINNER-TRACK-COMPLETE-VFX-CORE-END\*\//);
assert.ok(m, 'beginnerTrackCompleteVfxPlan core present');
const plan = new Function(m[1] + '\nreturn beginnerTrackCompleteVfxPlan;')();
assert.equal(plan({}).show, false, 'missing detail quiet');
assert.equal(plan({ completed: false, collected: 40, total: 40 }).show, false, 'non-transition quiet');
assert.equal(plan({ completed: true, collected: 39, total: 40 }).show, false, 'incomplete quiet');
assert.equal(plan({ completed: true, collected: 40, total: 0 }).show, false, 'empty curriculum quiet');
const done = plan({ completed: true, collected: 40, total: 40, stageTotal: 5 });
assert.ok(done.show && done.grand && done.arrowRain && done.bursts === 4
  && done.color === '#e9b44c' && done.stageTotal === 5, 'completion grand gold');
const a = audio.match(/\/\*BEGINNER-TRACK-COMPLETE-CORE-START\*\/([\s\S]*?)\/\*BEGINNER-TRACK-COMPLETE-CORE-END\*\//);
assert.ok(a, 'beginnerTrackCompletePlan core present');
const splan = new Function(a[1] + '\nreturn beginnerTrackCompletePlan;')();
assert.ok(splan().grand && splan().pages === 5 && splan().bells === 5
  && splan().claps >= 20 && splan().notes >= 9, 'five-stage bell applause');
for (const token of ['function beginnerTrackCompleteSound()',
  'beginnerTrackComplete: beginnerTrackCompleteSound',
  '_beginnerTrackCompletePlan: beginnerTrackCompletePlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ["window.addEventListener('kotoba:beginner-track-complete'",
  'function spawnBeginnerTrackCompleteVfx(plan)',
  'flushBeginnerTrackCompleteVfx();']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.ok(engine.includes("new CustomEvent('kotoba:beginner-track-complete'"), 'engine dispatches');
assert.ok(engine.includes('beginnerBefore.remaining === 1'), 'only final-word transition');
assert.ok(engine.includes('if (beginnerAfter.complete)'), 'verified complete after registration');
assert.equal((engine.match(/kotoba:beginner-track-complete/g) || []).length, 1,
  'single dispatch site covers every registration path');
assert.ok(en.includes('"입문 기초 완성!": "Beginner basics complete!"'), 'en label');
console.log('test-beginner-track-complete-vfx: PASS');
