// Cycle 431: level-test completion celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const studyUi = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*LEVEL-TEST-COMPLETE-VFX-CORE-START\*\/([\s\S]*?)\/\*LEVEL-TEST-COMPLETE-VFX-CORE-END\*\//);
assert.ok(m, 'levelTestCompleteVfxPlan core present');
const plan = new Function(m[1] + '\nreturn levelTestCompleteVfxPlan;')();
assert.equal(plan().show, false);
assert.equal(plan({}).show, false);
assert.equal(plan({ pct: 'x' }).show, false);
const n2 = plan({ pct: 90, jlpt: 'N2', fullReward: true });
assert.ok(n2.show && n2.grand && n2.arrowRain && n2.bursts === 3 && !n2.repeat);
const n3 = plan({ pct: 70, jlpt: 'N3', fullReward: true });
assert.ok(n3.show && !n3.grand && !n3.arrowRain && n3.bursts === 2);
const n5 = plan({ pct: 10, jlpt: 'N5', fullReward: true });
assert.ok(n5.show && n5.color !== n3.color && n5.color !== n2.color);
const retake = plan({ pct: 95, jlpt: 'N2', fullReward: false });
assert.ok(retake.show && retake.repeat && !retake.grand && !retake.arrowRain && retake.bursts === 2);
assert.equal(plan({ pct: 140 }).pct, 100);
assert.equal(plan({ pct: -5 }).pct, 0);
const a = audio.match(/\/\*LEVEL-TEST-COMPLETE-CORE-START\*\/([\s\S]*?)\/\*LEVEL-TEST-COMPLETE-CORE-END\*\//);
assert.ok(a, 'levelTestCompletePlan core present');
const splan = new Function(a[1] + '\nreturn levelTestCompletePlan;')();
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand);
assert.ok(splan(false).durationMs < splan(true).durationMs);
for (const token of ['function levelTestCompleteSound(grand)', 'levelTestComplete: levelTestCompleteSound', '_levelTestCompletePlan: levelTestCompletePlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnLevelTestCompleteVfx(plan)', "spawnMomentVfx(plan, 'level-test-complete')",
  "window.addEventListener('kotoba:level-test-complete'",
  'pendingLevelTestVfx = plan']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((studyUi.match(/kotoba:level-test-complete/g) || []).length, 1, 'single dispatch site');
assert.ok(studyUi.includes('pct: res.weightedPct'));
assert.ok(en.includes('"레벨 테스트 완료!": "Level test complete!"'));
console.log('test-level-test-complete-vfx: PASS');
