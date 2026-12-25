// Cycle 428: scramble arena clear celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*ARENA-CLEAR-VFX-CORE-START\*\/([\s\S]*?)\/\*ARENA-CLEAR-VFX-CORE-END\*\//);
assert.ok(m, 'arenaClearVfxPlan core present');
const plan = new Function(m[1] + '\nreturn arenaClearVfxPlan;')();
assert.equal(plan({ complete: false, total: 10 }).show, false, 'incomplete stays quiet');
assert.equal(plan({ complete: true, total: 0 }).show, false, 'empty arena stays quiet');
const small = plan({ complete: true, total: 5 });
assert.ok(small.show && !small.grand && small.arrowRain && small.bursts === 3 && small.color === '#ff8fab');
const big = plan({ complete: true, total: 8 });
assert.ok(big.grand && big.arrowRain && big.bursts === 4 && big.color === '#e9b44c', '8+ mobs grand');
const a = audio.match(/\/\*ARENA-CLEAR-CORE-START\*\/([\s\S]*?)\/\*ARENA-CLEAR-CORE-END\*\//);
assert.ok(a, 'arenaClearPlan core present');
const splan = new Function(a[1] + '\nreturn arenaClearPlan;')();
assert.ok(splan(false).claps >= 18 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand, 'grand applause larger');
for (const token of ['function arenaClearSound(grand)', 'arenaClear: arenaClearSound', '_arenaClearPlan: arenaClearPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnArenaClearVfx(plan)', "spawnMomentVfx(plan, 'arena-clear')", 'spawnArenaClearVfx(arenaClearVfxPlan(progress))']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((game.match(/spawnArenaClearVfx\(arenaClearVfxPlan/g) || []).length, 1, 'single call site');
assert.ok(en.includes('"아레나 제패!": "Arena cleared!"'), 'en arena label');
console.log('test-arena-clear-vfx: PASS');
