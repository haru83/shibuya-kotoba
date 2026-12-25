// Cycle 471: ema wish-hanging celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*EMA-HUNG-VFX-CORE-START\*\/([\s\S]*?)\/\*EMA-HUNG-VFX-CORE-END\*\//);
assert.ok(m, 'emaHungVfxPlan core present');
const plan = new Function(m[1] + '\nreturn emaHungVfxPlan;')();
assert.equal(plan({}).show, false, 'no hang stays quiet');
assert.equal(plan({ hung: false, totalHung: 3 }).show, false, 'failed hang stays quiet');
const normal = plan({ hung: true, totalHung: 3 });
assert.ok(normal.show && !normal.grand && !normal.arrowRain && normal.bursts === 2 && normal.color === '#f0a868', 'normal ema warm amber');
const first = plan({ hung: true, totalHung: 1 });
assert.ok(first.show && first.first && !first.grand && first.bursts === 3 && first.color === '#ff8fab', 'first ema sakura');
const milestone = plan({ hung: true, totalHung: 10 });
assert.ok(milestone.grand && milestone.milestone && milestone.arrowRain && milestone.bursts === 4 && milestone.color === '#e9b44c', 'every-10 milestone grand');
const twenty = plan({ hung: true, totalHung: 20 });
assert.ok(twenty.grand && twenty.arrowRain && twenty.bursts === 4, '20-ema milestone grand');
const full = plan({ hung: true, totalHung: 24 });
assert.ok(full.show && !full.grand && full.bursts === 2, 'full rack repeats stay normal (no grand spam)');
const a = audio.match(/\/\*EMA-HUNG-CORE-START\*\/([\s\S]*?)\/\*EMA-HUNG-CORE-END\*\//);
assert.ok(a, 'emaHungPlan core present');
const splan = new Function(a[1] + '\nreturn emaHungPlan;')();
assert.ok(splan(false).claps >= 12 && splan(false).knocks >= 4 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).knocks > splan(false).knocks && splan(true).grand, 'grand applause larger');
for (const token of ['function emaHungSound(grand)', 'emaHung: emaHungSound', '_emaHungPlan: emaHungPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnEmaHungVfx(plan)', "spawnMomentVfx(plan, 'ema-hung')",
  "window.addEventListener('kotoba:ema-hung'", 'flushEmaHungVfx']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((harajuku.match(/kotoba:ema-hung/g) || []).length, 1, 'single dispatch site');
assert.ok(harajuku.includes('totalHung: res.totalHung'), 'dispatch carries rack total');
assert.ok(en.includes('"소원 성취!": "Wish granted!"'), 'en ema label');
console.log('test-ema-hung-vfx: PASS');
