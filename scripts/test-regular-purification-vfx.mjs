// Cycle 393/485: regular-customer level-up + purification tier VFX plans + wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

function extract(name, next) {
  const m = game.match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n  \\}\\n  function ${next}`));
  assert.ok(m, `${name} present`);
  return new Function(m[0].replace(new RegExp(`\\n  function ${next}$`), '') + `\nreturn ${name};`)();
}
const regular = extract('regularVfxPlan', 'purificationVfxPlan');
const pur = extract('purificationVfxPlan', 'spawnMomentVfx');

for (const lv of [1, 2, 3]) {
  const plan = regular(lv);
  assert.equal(plan.show, true, `regular Lv.${lv}`);
  assert.equal(plan.maxed, lv === 3);
  assert.equal(plan.arrowRain, lv === 3, 'only max regular gets arrow rain');
}
assert.ok(regular(3).circleSize > regular(1).circleSize);
assert.equal(regular(3).color, '#e9b44c');
assert.equal(regular(1).bursts, 2);
assert.equal(regular(3).bursts, 4, 'max regular grand bursts');
assert.equal(regular(3).grand, true);
assert.equal(regular(0).show, false);
assert.equal(regular(4).show, false, 'regular levels cap at 3 (thresholds 3/6/10)');
assert.equal(regular('x').show, false);

for (const t of [1, 2, 3, 4]) {
  const plan = pur(t);
  assert.equal(plan.show, true, `purification tier ${t}`);
  assert.equal(plan.grand, false);
  assert.equal(plan.arrowRain, false);
  assert.equal(plan.color, '#2ec4b6');
}
assert.ok(pur(4).circleSize > pur(1).circleSize);
const grand = pur(5);
assert.equal(grand.grand, true);
assert.equal(grand.arrowRain, true);
assert.equal(grand.color, '#e9b44c');
assert.equal(pur(9).grand, true, 'tiers beyond 5 stay grand');
assert.equal(pur(1).bursts, 3);
assert.equal(grand.bursts, 4, 'grand purification bursts');
assert.equal(pur(0).show, false);
assert.equal(pur(null).show, false);

for (const token of [
  'spawnRegularVfx(regularVfxPlan(reg.level))',
  'spawnPurificationVfx(purificationVfxPlan(purTier))',
  "spawnMomentVfx(plan, 'regular-level')",
  "spawnMomentVfx(plan, 'purification-tier')",
  '_regularVfxPlan: regularVfxPlan',
  '_purificationVfxPlan: purificationVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
assert.equal(game.split('spawnRegularVfx(regularVfxPlan(reg.level))').length - 1, 2,
  'both regular paths (seat + indoor prop) celebrate');
assert.equal(game.split('cycle 485: applause in spawn').length - 1, 2,
  'both regular callsites drop the old double blip');
const a = audio.match(/\/\*LEGACY-MOMENT-CORE-START\*\/([\s\S]*?)\/\*LEGACY-MOMENT-CORE-END\*\//);
assert.ok(a, 'legacyMomentPlan core present');
const splan = new Function(a[1] + '\nreturn legacyMomentPlan;')();
assert.ok(splan('regular', true).claps > splan('regular', false).claps);
assert.ok(splan('purification', true).claps > splan('purification', false).claps);
assert.equal(splan('nope', false).known, false);
for (const token of ['function legacyMomentSound(kind, grand)',
  'legacyMoment: legacyMomentSound', '_legacyMomentPlan: legacyMomentPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
assert.ok(en.includes(': "Regular customer level up!"'), 'en regular label');
console.log('test-regular-purification-vfx: PASS');
