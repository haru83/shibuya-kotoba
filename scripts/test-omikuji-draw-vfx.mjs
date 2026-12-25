// Cycle 470: omikuji daily waka draw celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*OMIKUJI-DRAW-VFX-CORE-START\*\/([\s\S]*?)\/\*OMIKUJI-DRAW-VFX-CORE-END\*\//);
assert.ok(m, 'omikujiDrawVfxPlan core present');
const plan = new Function(m[1] + '\nreturn omikujiDrawVfxPlan;')();
assert.equal(plan({}).show, false, 'no draw stays quiet');
assert.equal(plan({ drawn: true, alreadyToday: true, isNew: true, collectionCount: 5, totalCount: 30 }).show, false, 'already-today stays quiet');
const repeat = plan({ drawn: true, isNew: false, collectionCount: 30, totalCount: 30 });
assert.ok(repeat.show && !repeat.grand && !repeat.arrowRain && repeat.bursts === 2 && repeat.color === '#c8b6e2', 'repeat waka soft lavender');
const fresh = plan({ drawn: true, isNew: true, collectionCount: 7, totalCount: 30 });
assert.ok(fresh.show && !fresh.grand && fresh.bursts === 3 && fresh.color === '#ff8fab', 'new waka sakura');
const milestone = plan({ drawn: true, isNew: true, collectionCount: 10, totalCount: 30 });
assert.ok(milestone.grand && milestone.milestone && milestone.arrowRain && milestone.bursts === 4 && milestone.color === '#e9b44c', 'every-10 milestone grand');
const complete = plan({ drawn: true, isNew: true, collectionCount: 30, totalCount: 30 });
assert.ok(complete.grand && complete.complete && complete.arrowRain && complete.bursts === 4, '30/30 completion grand');
const a = audio.match(/\/\*OMIKUJI-DRAW-CORE-START\*\/([\s\S]*?)\/\*OMIKUJI-DRAW-CORE-END\*\//);
assert.ok(a, 'omikujiDrawPlan core present');
const splan = new Function(a[1] + '\nreturn omikujiDrawPlan;')();
assert.ok(splan(false).claps >= 12 && splan(false).bells >= 4 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).bells > splan(false).bells && splan(true).grand, 'grand applause larger');
for (const token of ['function omikujiDrawSound(grand)', 'omikujiDraw: omikujiDrawSound', '_omikujiDrawPlan: omikujiDrawPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnOmikujiDrawVfx(plan)', "spawnMomentVfx(plan, 'omikuji-draw')",
  "window.addEventListener('kotoba:omikuji-draw'", 'flushOmikujiDrawVfx']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((harajuku.match(/kotoba:omikuji-draw/g) || []).length, 1, 'single dispatch site');
assert.ok(harajuku.includes('alreadyToday: !!res.alreadyToday'), 'dispatch carries already-today');
assert.ok(en.includes('"오늘의 와카!": "Today\'s waka!"'), 'en omikuji label');
console.log('test-omikuji-draw-vfx: PASS');
