// Cycle 472: campfire / spring rest celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*REST-VFX-CORE-START\*\/([\s\S]*?)\/\*REST-VFX-CORE-END\*\//);
assert.ok(m, 'restVfxPlan core present');
const plan = new Function(m[1] + '\nreturn restVfxPlan;')();
assert.equal(plan({ kind: 'campfire', missingPct: 0, missingSp: 0 }).show, false, 'already full stays quiet');
const camp = plan({ kind: 'campfire', missingPct: 0.3, missingSp: 10 });
assert.ok(camp.show && camp.campfire && !camp.grand && camp.bursts === 3 && camp.color === '#ff8c42', 'campfire fire-orange');
const grand = plan({ kind: 'campfire', missingPct: 0.8, missingSp: 10 });
assert.ok(grand.grand && grand.arrowRain && grand.bursts === 4, 'big campfire rest grand');
const spring = plan({ kind: 'spring', missingPct: 0.2, missingSp: 5 });
assert.ok(spring.show && !spring.campfire && !spring.grand && spring.bursts === 2 && spring.color === '#4fc3a1', 'spring teal');
const springBig = plan({ kind: 'spring', missingPct: 0.9, missingSp: 5 });
assert.ok(springBig.bursts === 3 && !springBig.arrowRain, 'deep spring rest stronger, no arrow spam');
const a = audio.match(/\/\*REST-CELEBRATION-CORE-START\*\/([\s\S]*?)\/\*REST-CELEBRATION-CORE-END\*\//);
assert.ok(a, 'restCelebrationPlan core present');
const splan = new Function(a[1] + '\nreturn restCelebrationPlan;')();
assert.ok(splan(false).claps >= 12 && splan(false).crackles >= 9 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand, 'grand applause larger');
for (const token of ['function restCelebrationSound(grand, campfire)', 'restCelebration: restCelebrationSound', '_restCelebrationPlan: restCelebrationPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnRestVfx(kind, missingHp, missingSp)', "spawnRestVfx('campfire'", "spawnRestVfx('spring'"]) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.ok(en.includes('"푹 쉬었다!": "Fully rested!"'), 'en rest label');
console.log('test-rest-vfx: PASS');
