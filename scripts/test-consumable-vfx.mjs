// Cycle 473: consumable use celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*CONSUMABLE-VFX-CORE-START\*\/([\s\S]*?)\/\*CONSUMABLE-VFX-CORE-END\*\//);
assert.ok(m, 'consumableVfxPlan core present');
const plan = new Function(m[1] + '\nreturn consumableVfxPlan;')();
assert.equal(plan({ healedPct: 0, healSp: 0, buff: false }).show, false, 'no-effect use stays quiet');
const small = plan({ healedPct: 0.1, healSp: 0, buff: false });
assert.ok(small.show && !small.grand && small.bursts === 2 && small.color === '#57c785', 'small heal green');
const buff = plan({ healedPct: 0.1, healSp: 0, buff: true });
assert.ok(buff.bursts === 3 && buff.color === '#9b7ede' && !buff.arrowRain, 'buff violet stronger');
const grand = plan({ healedPct: 0.6, healSp: 0, buff: false });
assert.ok(grand.grand && grand.arrowRain && grand.bursts === 4 && grand.color === '#e9b44c', 'big heal grand gold');
const buffGrand = plan({ healedPct: 0.3, healSp: 0, buff: true });
assert.ok(buffGrand.grand && buffGrand.bursts === 4, 'buff plus solid heal grand');
const a = audio.match(/\/\*CONSUMABLE-USE-CORE-START\*\/([\s\S]*?)\/\*CONSUMABLE-USE-CORE-END\*\//);
assert.ok(a, 'consumableUsePlan core present');
const splan = new Function(a[1] + '\nreturn consumableUsePlan;')();
assert.ok(splan(false).claps >= 12 && splan(false).gulps >= 3 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand, 'grand applause larger');
for (const token of ['function consumableUseSound(grand, buff)', 'consumableUse: consumableUseSound', '_consumableUsePlan: consumableUsePlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ["window.addEventListener('kotoba:consumable-used'", 'function spawnConsumableVfx(plan)', 'snackHealedPct']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((game.match(/kotoba:consumable-used/g) || []).length, 3, 'listener + snack + quick potion dispatch');
assert.ok(ui.includes("res.effect !== 'dungeon_return'"), 'bag use dispatches, return charm excluded');
assert.ok(en.includes('"회복 완료!": "Recovered!"'), 'en recovered label');
console.log('test-consumable-vfx: PASS');
