// Cycle 432: streak repair/freeze protection celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*STREAK-PROTECTION-VFX-CORE-START\*\/([\s\S]*?)\/\*STREAK-PROTECTION-VFX-CORE-END\*\//);
assert.ok(m, 'streakProtectionVfxPlan core present');
const plan = new Function(m[1] + '\nreturn streakProtectionVfxPlan;')();
assert.equal(plan().show, false);
assert.equal(plan({ kind: 'milestone', days: 30 }).show, false);
const repair = plan({ kind: 'repair', days: 42 });
assert.ok(repair.show && repair.repair && repair.grand && repair.arrowRain && repair.bursts === 3);
assert.equal(repair.days, 42);
const freeze = plan({ kind: 'freeze', days: 7 });
assert.ok(freeze.show && !freeze.repair && !freeze.grand && !freeze.arrowRain && freeze.bursts === 2);
assert.notEqual(repair.color, freeze.color);
assert.equal(plan({ kind: 'repair', days: -3 }).days, 0);
const a = audio.match(/\/\*STREAK-PROTECTION-CORE-START\*\/([\s\S]*?)\/\*STREAK-PROTECTION-CORE-END\*\//);
assert.ok(a, 'streakProtectionPlan core present');
const splan = new Function(a[1] + '\nreturn streakProtectionPlan;')();
assert.ok(splan(true).claps > splan(false).claps && splan(true).repair);
assert.ok(splan(false).durationMs < splan(true).durationMs);
for (const token of ['function streakProtectionSound(repair)', 'streakProtection: streakProtectionSound', '_streakProtectionPlan: streakProtectionPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnStreakProtectionVfx(plan)', "spawnMomentVfx(plan, 'streak-protection')",
  'function queueStreakProtectionVfx(plan)', 'pendingStreakProtectionVfx = plan',
  'flushStreakProtectionVfx();', 'if (res.leveledUp) setTimeout(announceProtection, 2300)']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.ok(!game.includes('} else if (res.streakRepaired)'), 'level-up no longer swallows streak repair');
assert.ok(en.includes('"스트릭 복구 완료!": "Streak repaired!"'));
assert.ok(en.includes('"스트릭 보호권 사용!": "Streak freeze used!"'));
console.log('test-streak-protection-vfx: PASS');
