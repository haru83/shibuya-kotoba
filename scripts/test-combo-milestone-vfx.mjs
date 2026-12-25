// Cycle 440: combo milestone celebration wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');

const m = game.match(/\/\*COMBO-MILESTONE-VFX-CORE-START\*\/([\s\S]*?)\/\*COMBO-MILESTONE-VFX-CORE-END\*\//);
assert.ok(m, 'comboMilestoneVfxPlan core present');
const plan = new Function(m[1] + '\nreturn comboMilestoneVfxPlan;')();
assert.equal(plan(9, 0).show, false);
const ten = plan(10, 0);
assert.ok(ten.show && ten.milestone === 10 && !ten.grand && !ten.arrowRain && ten.bursts === 2);
assert.equal(plan(15, 10).show, false, 'no repeat below next milestone');
assert.equal(plan(20, 20).show, false, 'already celebrated milestone does not refire');
const thirty = plan(34, 20);
assert.ok(thirty.show && thirty.milestone === 30 && thirty.grand && thirty.arrowRain && thirty.bursts === 3);
assert.ok(thirty.circleSize > ten.circleSize);
assert.equal(plan(149, 100).milestone, 100);
assert.equal(plan(150, 100).milestone, 150, 'every 50 past 100');
assert.equal(plan(0, 0).show, false);

const a = audio.match(/\/\*COMBO-MILESTONE-CORE-START\*\/([\s\S]*?)\/\*COMBO-MILESTONE-CORE-END\*\//);
assert.ok(a, 'comboMilestonePlan core present');
const soundPlan = new Function(a[1] + '\nreturn comboMilestonePlan;')();
assert.ok(soundPlan(50).claps > soundPlan(30).claps);
assert.ok(soundPlan(30).claps > soundPlan(10).claps);
assert.ok(audio.includes('comboMilestone: comboMilestoneSound'));

assert.ok(game.includes('comboMilestoneVfxPlan(state.combo, lastComboCelebrated)'),
  'updateHudBars funnel checks milestones');
assert.ok(game.includes('lastComboCelebrated = comboPlan.milestone'));
assert.ok(game.includes('lastComboCelebrated = 0;'), 'reset when combo drops');
assert.ok(game.includes("plan.milestone + ' COMBO!'"));
console.log('test-combo-milestone-vfx: PASS');
