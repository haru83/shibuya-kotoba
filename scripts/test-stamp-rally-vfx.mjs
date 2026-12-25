// Cycle 483: landmark stamp-rally celebration VFX + applause.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*STAMP-RALLY-VFX-CORE-START\*\/([\s\S]*?)\/\*STAMP-RALLY-VFX-CORE-END\*\//);
assert.ok(m, 'stampVfxPlan core present');
const plan = new Function(m[1] + '\nreturn stampVfxPlan;')();

const first = plan({ ok: true, first: true, count: 3, total: 19 });
assert.ok(first.show && first.bursts === 2 && !first.arrowRain && !first.grand, 'first stamp 2 bursts');
const mile = plan({ ok: true, first: true, count: 10, total: 19, milestone: { count: 10 } });
assert.ok(mile.show && mile.bursts === 3 && mile.arrowRain && !mile.grand, 'milestone 3 bursts');
assert.equal(mile.color, '#e9b44c');
const done = plan({ ok: true, first: true, count: 19, total: 19, milestone: { count: 19 } });
assert.ok(done.complete && done.grand && done.bursts === 4 && done.arrowRain, 'rally complete grand');
assert.ok(done.circleSize > mile.circleSize && mile.circleSize > first.circleSize, 'sizes scale');
const revisit = plan({ ok: true, repeat: true, count: 19, total: 19 });
assert.ok(revisit.show && revisit.bursts === 1 && !revisit.arrowRain && !revisit.complete,
  'daily revisit single small burst, never complete');
assert.equal(plan({ ok: true, repeat: true, alreadyToday: true, count: 5, total: 19 }).show, false);
assert.equal(plan({ ok: false, first: true, count: 1, total: 19 }).show, false);
assert.equal(plan(null).show, false);
assert.equal(plan({}).bursts, 0);

for (const token of [
  "spawnMomentVfx(atSpot, 'landmark-stamp')",
  "spawnMomentVfx(atSpot, 'landmark-stamp-' + i)",
  'Sound.stampRally(plan.complete, plan.milestone, plan.first)',
  '_stampVfxPlan: stampVfxPlan'
]) assert.ok(game.includes(token), `game wiring: ${token}`);
// Old blips at the stamp call site are gone (stampRally covers them).
const site = game.slice(game.indexOf("it.kind === 'stamp_spot'"));
const siteBlock = site.slice(0, site.indexOf("it.kind === 'shop_door'"));
assert.ok(!siteBlock.includes('Sound.levelUp()'), 'no levelUp blip at stamp site');
assert.ok(!siteBlock.includes('Sound.reward()'), 'no reward blip at stamp site');

const a = audio.match(/\/\*STAMP-RALLY-CORE-START\*\/([\s\S]*?)\/\*STAMP-RALLY-CORE-END\*\//);
assert.ok(a, 'stampRallyPlan core present');
const splan = new Function(a[1] + '\nreturn stampRallyPlan;')();
assert.ok(splan(true, true, true).claps > splan(false, true, true).claps, 'complete most applause');
assert.ok(splan(false, true, true).claps > splan(false, false, true).claps, 'milestone more applause');
assert.equal(splan(false, false, false).claps, 0, 'revisit no applause');
for (const token of ['function stampRallySound(complete, milestone, first)',
  'stampRally: stampRallySound', '_stampRallyPlan: stampRallyPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const label of ['Landmark stamp collected!', 'Landmark stamp milestone!',
  'Landmark stamp rally complete!']) {
  assert.ok(en.includes(`: "${label}"`), 'en label: ' + label);
}
console.log('test-stamp-rally-vfx: PASS');
