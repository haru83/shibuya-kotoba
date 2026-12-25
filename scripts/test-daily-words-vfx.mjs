// Cycle 387: daily-words completion VFX plan + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const daily = readFileSync(join(root, 'game/js/daily-share.js'), 'utf8');
const m = game.match(/function dailyWordsVfxPlan\(detail, mode\) \{[\s\S]*?\n  \}\n  function spawnDailyWordsVfx/);
assert.ok(m, 'pure plan function present');
const planFn = new Function(m[0].replace(/\n  function spawnDailyWordsVfx$/, '') + '\nreturn dailyWordsVfxPlan;')();

const normal = planFn({ score: 3, total: 5 }, 'world');
assert.equal(normal.show, true); assert.equal(normal.perfect, false);
assert.equal(normal.arrowRain, false); assert.equal(normal.color, '#2ec4b6');
const perfect = planFn({ score: 5, total: 5, perfect: true }, 'world');
assert.equal(perfect.perfect, true); assert.equal(perfect.arrowRain, true);
assert.equal(perfect.color, '#e9b44c'); assert.ok(perfect.circleSize > normal.circleSize);
assert.equal(planFn({ score: 5, total: 5 }, 'title').show, false, 'title finish stays panel-only');
assert.equal(planFn(null, 'world').show, false);
assert.equal(planFn({ score: 9, total: 5 }, 'world').score, 5, 'score clamped to total');
for (const token of ["spawnMomentVfx(plan, 'daily-words')", "Sound.legacyTrio('daily', plan.grand)",
  "window.addEventListener('kotoba:daily-words-complete'",
  'pendingDailyWordsVfx = plan', '_dailyWordsVfxPlan: dailyWordsVfxPlan']) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
for (const token of ["'kotoba:daily-words-complete'", 'perfect: firstTry >= WORD_COUNT']) {
  assert.ok(daily.includes(token), `daily wiring token: ${token}`);
}
console.log('test-daily-words-vfx: PASS');
