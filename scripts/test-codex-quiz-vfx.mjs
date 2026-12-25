// Cycle 474: codex quiz completion celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*CODEX-QUIZ-VFX-CORE-START\*\/([\s\S]*?)\/\*CODEX-QUIZ-VFX-CORE-END\*\//);
assert.ok(m, 'codexQuizVfxPlan core present');
const plan = new Function(m[1] + '\nreturn codexQuizVfxPlan;')();
assert.equal(plan({ first: false, completedCount: 3 }).show, false, 'repeat stays quiet');
const first = plan({ first: true, completedCount: 3 });
assert.ok(first.show && !first.grand && first.bursts === 3 && first.color === '#5b8def', 'first blue');
const grand = plan({ first: true, completedCount: 20 });
assert.ok(grand.grand && grand.arrowRain && grand.bursts === 4 && grand.color === '#e9b44c', 'every 10th grand gold');
assert.ok(!plan({ first: true, completedCount: 21 }).grand, '21st not grand');
const a = audio.match(/\/\*CODEX-QUIZ-CORE-START\*\/([\s\S]*?)\/\*CODEX-QUIZ-CORE-END\*\//);
assert.ok(a, 'codexQuizPlan core present');
const splan = new Function(a[1] + '\nreturn codexQuizPlan;')();
assert.ok(splan(false).claps >= 12 && splan(false).pages >= 3 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand, 'grand applause larger');
for (const token of ['function codexQuizSound(grand)', 'codexQuiz: codexQuizSound', '_codexQuizPlan: codexQuizPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ["window.addEventListener('kotoba:codex-quiz-complete'", 'function spawnCodexQuizVfx(plan)']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.ok(ui.includes("detail: { first: true, completedCount: res.completedCount }"), 'ui dispatches first completion only');
assert.ok(en.includes('"도감 퀴즈 완료!": "Codex quiz complete!"'), 'en label');
console.log('test-codex-quiz-vfx: PASS');
