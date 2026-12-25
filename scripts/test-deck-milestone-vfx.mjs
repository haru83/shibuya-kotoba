// Cycle 476: deck collection milestone celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*DECK-MILESTONE-VFX-CORE-START\*\/([\s\S]*?)\/\*DECK-MILESTONE-VFX-CORE-END\*\//);
assert.ok(m, 'deckMilestoneVfxPlan core present');
const plan = new Function(m[1] + '\nreturn deckMilestoneVfxPlan;')();
assert.equal(plan({ deckCount: 24 }).show, false, 'below first milestone quiet');
assert.equal(plan({ deckCount: 26 }).show, false, 'non-milestone quiet');
assert.equal(plan({}).show, false, 'missing count quiet');
const m25 = plan({ deckCount: 25 });
assert.ok(m25.show && !m25.grand && m25.bursts === 3 && m25.color === '#8b5cf6', '25th violet');
const m100 = plan({ deckCount: 100 });
assert.ok(m100.grand && m100.arrowRain && m100.bursts === 4 && m100.color === '#e9b44c', '100th grand gold');
assert.ok(!plan({ deckCount: 125 }).grand, '125th not grand');
const a = audio.match(/\/\*DECK-MILESTONE-CORE-START\*\/([\s\S]*?)\/\*DECK-MILESTONE-CORE-END\*\//);
assert.ok(a, 'deckMilestonePlan core present');
const splan = new Function(a[1] + '\nreturn deckMilestonePlan;')();
assert.ok(splan(false).claps >= 12 && splan(false).shuffles >= 4 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand, 'grand applause larger');
for (const token of ['function deckMilestoneSound(grand)', 'deckMilestone: deckMilestoneSound', '_deckMilestonePlan: deckMilestonePlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['maybeCelebrateDeckMilestone(e.detail);', 'function spawnDeckMilestoneVfx(plan)', 'flushDeckMilestoneVfx();']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.ok(engine.includes('deckCount: Object.keys(profile.fsrsDeck).length'), 'engine passes deck count');
assert.ok(en.includes('"단어 수집 마일스톤!": "Word collection milestone!"'), 'en label');
console.log('test-deck-milestone-vfx: PASS');
