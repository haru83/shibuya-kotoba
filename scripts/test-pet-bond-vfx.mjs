// Cycle 441: pet-bond level-up celebration wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');

const m = game.match(/\/\*PET-BOND-VFX-CORE-START\*\/([\s\S]*?)\/\*PET-BOND-VFX-CORE-END\*\//);
assert.ok(m, 'petBondVfxPlan core present');
const plan = new Function(m[1] + '\nreturn petBondVfxPlan;')();
assert.equal(plan(1).show, false, 'Lv.1 start does not celebrate');
assert.equal(plan(7).show, false);
const two = plan(2);
assert.ok(two.show && !two.grand && !two.arrowRain && two.bursts === 2);
const five = plan(5);
assert.ok(five.show && five.grand && five.arrowRain && five.bursts === 3);
const six = plan(6);
assert.ok(six.show && six.maxed && six.grand && six.arrowRain && six.bursts === 4);
assert.ok(six.circleSize > two.circleSize && six.roseSize > two.roseSize);

const a = audio.match(/\/\*PET-BOND-CORE-START\*\/([\s\S]*?)\/\*PET-BOND-CORE-END\*\//);
assert.ok(a, 'petBondPlan core present');
const soundPlan = new Function(a[1] + '\nreturn petBondPlan;')();
assert.ok(soundPlan(6).claps > soundPlan(5).claps);
assert.ok(soundPlan(5).claps > soundPlan(2).claps);
assert.ok(audio.includes('petBond: petBondSound'));

assert.ok(game.includes('spawnPetBondVfx(petBondVfxPlan(d.level))'),
  'pet-bond listener fires celebration');
assert.ok(game.includes("spawnMomentVfx(plan, 'pet-bond')"));
assert.ok(game.includes('typeof plan.x === \'number\''),
  'moment VFX can play at the pet position');
console.log('test-pet-bond-vfx: PASS');
