// Cycle 484: streak-freeze purchase + purification offering celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*META-PURCHASE-VFX-CORE-START\*\/([\s\S]*?)\/\*META-PURCHASE-VFX-CORE-END\*\//);
assert.ok(m, 'metaPurchaseVfxPlan core present');
const plan = new Function(m[1] + '\nreturn metaPurchaseVfxPlan;')();

const freeze = plan({ kind: 'freeze', count: 1 });
assert.ok(freeze.show && !freeze.grand && !freeze.arrowRain && freeze.bursts === 2,
  'plain freeze purchase');
assert.equal(freeze.color, '#74c0fc');
const freezeMilestone = plan({ kind: 'freeze', count: 3 });
assert.ok(freezeMilestone.grand && freezeMilestone.arrowRain
  && freezeMilestone.bursts === 3, 'freeze stock milestone grand');
const offering = plan({ kind: 'offering', tierUp: 0 });
assert.ok(offering.show && !offering.grand && offering.bursts === 2,
  'plain offering');
assert.equal(offering.color, '#2ec4b6');
const tierUp = plan({ kind: 'offering', tierUp: 2 });
assert.ok(tierUp.grand && tierUp.arrowRain && tierUp.bursts === 4,
  'offering tier-up grand');
assert.ok(tierUp.priority > freezeMilestone.priority
  && freezeMilestone.priority > offering.priority
  && offering.priority > freeze.priority, 'merge priority order');
assert.equal(plan({ kind: 'nope' }).show, false);
assert.equal(plan({}).show, false);
assert.equal(plan(null).show, false);

for (const token of [
  "spawnMomentVfx(plan, 'meta-purchase')",
  "window.addEventListener('kotoba:meta-purchase'",
  'pendingMetaPurchaseVfx = plan',
  'flushMetaPurchaseVfx();',
  '_metaPurchaseVfxPlan: metaPurchaseVfxPlan',
  'Sound.metaPurchase(plan.kind, plan.grand)'
]) assert.ok(game.includes(token), `game wiring: ${token}`);

// Exactly two dispatch sites, both in the purchase functions after
// their saves; failures return before dispatching.
assert.equal(engine.split("new CustomEvent('kotoba:meta-purchase'").length - 1, 2,
  'two meta-purchase dispatch sites');
const freezeFn = engine.slice(engine.indexOf('function buyStreakFreeze()'),
  engine.indexOf('function buyPurificationOffering'));
assert.ok(freezeFn.indexOf('saveProfile();')
  < freezeFn.indexOf("new CustomEvent('kotoba:meta-purchase'"),
  'freeze dispatch after save');
const offeringFn = engine.slice(engine.indexOf('function buyPurificationOffering'),
  engine.indexOf('function setActiveCharacter'));
assert.ok(offeringFn.indexOf('awardReward({ purified: OFFERING.purified })')
  < offeringFn.indexOf("new CustomEvent('kotoba:meta-purchase'"),
  'offering dispatch after award');
assert.ok(ui.includes('cycle 484: success celebrates on phone close'),
  'study-ui double-blip removed');

const a = audio.match(/\/\*META-PURCHASE-CORE-START\*\/([\s\S]*?)\/\*META-PURCHASE-CORE-END\*\//);
assert.ok(a, 'metaPurchasePlan core present');
const splan = new Function(a[1] + '\nreturn metaPurchasePlan;')();
assert.ok(splan('offering', true).claps > splan('offering', false).claps,
  'grand more applause');
assert.equal(splan('freeze', false).known, true);
assert.equal(splan('nope', false).known, false);
for (const token of ['function metaPurchaseSound(kind, grand)',
  'metaPurchase: metaPurchaseSound', '_metaPurchasePlan: metaPurchasePlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const label of ['Streak freeze purchased!',
  'Kotodama offering dedicated!', 'Purification tier reached!']) {
  assert.ok(en.includes(`: "${label}"`), 'en label: ' + label);
}
console.log('test-meta-purchase-vfx: PASS');
