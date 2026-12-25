// Cycle 475: silhouette word discovery celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*SILHOUETTE-DISCOVERY-VFX-CORE-START\*\/([\s\S]*?)\/\*SILHOUETTE-DISCOVERY-VFX-CORE-END\*\//);
assert.ok(m, 'silhouetteDiscoveryVfxPlan core present');
const plan = new Function(m[1] + '\nreturn silhouetteDiscoveryVfxPlan;')();
assert.equal(plan({ discovered: false, seenCount: 3 }).show, false, 'already seen stays quiet');
const first = plan({ discovered: true, seenCount: 3 });
assert.ok(first.show && !first.grand && first.bursts === 2 && first.color === '#2fb3a6', 'discovery teal');
const grand = plan({ discovered: true, seenCount: 25 });
assert.ok(grand.grand && grand.arrowRain && grand.bursts === 4 && grand.color === '#e9b44c', 'every 25th grand gold');
assert.ok(!plan({ discovered: true, seenCount: 26 }).grand, '26th not grand');
const a = audio.match(/\/\*SILHOUETTE-DISCOVERY-CORE-START\*\/([\s\S]*?)\/\*SILHOUETTE-DISCOVERY-CORE-END\*\//);
assert.ok(a, 'silhouetteDiscoveryPlan core present');
const splan = new Function(a[1] + '\nreturn silhouetteDiscoveryPlan;')();
assert.ok(splan(false).claps >= 12 && splan(false).chimes >= 4 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand, 'grand applause larger');
for (const token of ['function silhouetteDiscoverySound(grand)', 'silhouetteDiscovery: silhouetteDiscoverySound', '_silhouetteDiscoveryPlan: silhouetteDiscoveryPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ["window.addEventListener('kotoba:silhouette-discovered'", 'function spawnSilhouetteDiscoveryVfx(plan)', 'flushSilhouetteDiscoveryVfx();']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.ok(ui.includes("detail: { discovered: true, seenCount:"), 'ui dispatches actual discovery only');
assert.ok(engine.includes('function getSeenWordCount()') && engine.includes('getSeenWordCount,'), 'seen count exported');
assert.ok(en.includes('"새 단어 발견!": "New word discovered!"'), 'en label');
console.log('test-silhouette-discovery-vfx: PASS');
