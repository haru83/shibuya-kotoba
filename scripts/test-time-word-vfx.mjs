// Cycle 480: time/weather/season word first-registration celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*TIME-WORD-VFX-CORE-START\*\/([\s\S]*?)\/\*TIME-WORD-VFX-CORE-END\*\//);
assert.ok(m, 'timeWordVfxPlan core present');
const plan = new Function(m[1] + '\nreturn timeWordVfxPlan;')();
assert.equal(plan({}).show, false, 'missing key quiet');
assert.equal(plan({ key: 'spring' }).show, false, 'unknown key quiet');
for (const key of ['day', 'sunset', 'night', 'rain', 'snow']) {
  const p = plan({ key });
  assert.ok(p.show && !p.grand && !p.arrowRain && p.bursts === 2, key + ' themed bursts');
}
const xmas = plan({ key: 'christmas' });
assert.ok(xmas.show && xmas.grand && xmas.arrowRain && xmas.bursts === 3
  && xmas.color === '#e9b44c', 'christmas grand gold');
assert.notEqual(plan({ key: 'rain' }).color, plan({ key: 'snow' }).color, 'distinct themes');
const a = audio.match(/\/\*TIME-WORD-DISCOVERY-CORE-START\*\/([\s\S]*?)\/\*TIME-WORD-DISCOVERY-CORE-END\*\//);
assert.ok(a, 'timeWordDiscoveryPlan core present');
const splan = new Function(a[1] + '\nreturn timeWordDiscoveryPlan;')();
assert.ok(splan('christmas').grand && splan('christmas').claps >= 20, 'christmas applause');
assert.ok(splan('rain').known && !splan('rain').grand, 'rain normal');
assert.equal(splan('nope').known, false, 'unknown key no sound plan');
for (const token of ['function timeWordDiscoverySound(key)',
  'timeWordDiscovery: timeWordDiscoverySound',
  '_timeWordDiscoveryPlan: timeWordDiscoveryPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ["window.addEventListener('kotoba:time-word-discovered'",
  'function spawnTimeWordVfx(plan)',
  'flushTimeWordVfx']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((game.match(/kotoba:time-word-discovered/g) || []).length, 2,
  'single dispatch + single listener');
assert.ok(game.includes("if (registered) {\n      window.dispatchEvent(new CustomEvent('kotoba:time-word-discovered'"),
  'dispatch only on real first registration');
assert.ok(en.includes('"계절 단어 발견!": "Seasonal word discovered!"'), 'en label');
console.log('test-time-word-vfx: PASS');
