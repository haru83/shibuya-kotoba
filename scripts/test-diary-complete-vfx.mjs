// Cycle 477: first diary completion celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*DIARY-COMPLETE-VFX-CORE-START\*\/([\s\S]*?)\/\*DIARY-COMPLETE-VFX-CORE-END\*\//);
assert.ok(m, 'diaryCompleteVfxPlan core present');
const plan = new Function(m[1] + '\nreturn diaryCompleteVfxPlan;')();
assert.equal(plan({ firstCompletion: false, completedCount: 25 }).show, false, 'repeat review quiet');
assert.equal(plan({}).show, false, 'missing detail quiet');
const first = plan({ firstCompletion: true, completedCount: 1, totalDiaries: 300 });
assert.ok(first.show && !first.grand && !first.arrowRain && first.bursts === 3 && first.color === '#e0657f', 'first rose');
const perfect = plan({ firstCompletion: true, perfect: true, completedCount: 2, totalDiaries: 300 });
assert.ok(perfect.arrowRain && !perfect.grand && perfect.bursts === 3, 'perfect arrow rain');
const m25 = plan({ firstCompletion: true, completedCount: 25, totalDiaries: 300 });
assert.ok(m25.grand && m25.arrowRain && m25.bursts === 4 && m25.color === '#e9b44c', '25th grand gold');
const full = plan({ firstCompletion: true, completedCount: 300, totalDiaries: 300 });
assert.ok(full.grand && full.bursts === 4, 'full completion grand');
assert.ok(!plan({ firstCompletion: true, completedCount: 26, totalDiaries: 300 }).grand, '26th not grand');
const a = audio.match(/\/\*DIARY-COMPLETE-CORE-START\*\/([\s\S]*?)\/\*DIARY-COMPLETE-CORE-END\*\//);
assert.ok(a, 'diaryCompletePlan core present');
const splan = new Function(a[1] + '\nreturn diaryCompletePlan;')();
assert.ok(splan(false, false).claps >= 12 && splan(false, false).scratches >= 4 && !splan(false, false).grand);
assert.ok(splan(false, true).claps > splan(false, false).claps, 'perfect applause larger');
assert.ok(splan(true, true).claps > splan(false, true).claps && splan(true, true).grand, 'grand applause largest');
for (const token of ['function diaryCompleteSound(grand, perfect)', 'diaryComplete: diaryCompleteSound', '_diaryCompletePlan: diaryCompletePlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ["window.addEventListener('kotoba:diary-complete'", 'function spawnDiaryCompleteVfx(plan)', 'flushDiaryCompleteVfx();']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.ok(ui.includes("new CustomEvent('kotoba:diary-complete'"), 'ui dispatches');
assert.ok(ui.includes('if (firstCompletion) {\n                window.dispatchEvent'), 'first completion only');
assert.ok(en.includes('"일기 완료!": "Diary complete!"'), 'en label');
console.log('test-diary-complete-vfx: PASS');
