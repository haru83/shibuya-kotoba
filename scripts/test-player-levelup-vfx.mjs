// Cycle 442: player level-up celebration wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*PLAYER-LEVELUP-VFX-CORE-START\*\/([\s\S]*?)\/\*PLAYER-LEVELUP-VFX-CORE-END\*\//);
assert.ok(m, 'playerLevelUpVfxPlan core present');
const plan = new Function(m[1] + '\nreturn playerLevelUpVfxPlan;')();
assert.equal(plan(1).show, false, 'starting level does not celebrate');
const two = plan(2);
assert.ok(two.show && !two.grand && !two.arrowRain && two.bursts === 2);
const five = plan(5);
assert.ok(five.show && !five.grand && five.arrowRain && five.bursts === 3);
const ten = plan(10);
assert.ok(ten.show && ten.grand && ten.decade && ten.arrowRain && ten.bursts === 4);
assert.ok(ten.circleSize > five.circleSize && five.circleSize > two.circleSize);
assert.ok(plan(20).grand && plan(15).arrowRain && !plan(15).grand);

const a = audio.match(/\/\*PLAYER-LEVELUP-CORE-START\*\/([\s\S]*?)\/\*PLAYER-LEVELUP-CORE-END\*\//);
assert.ok(a, 'playerLevelUpPlan core present');
const soundPlan = new Function(a[1] + '\nreturn playerLevelUpPlan;')();
assert.ok(soundPlan(10).claps > soundPlan(5).claps);
assert.ok(soundPlan(5).claps > soundPlan(2).claps);
assert.ok(audio.includes('playerLevelUp: playerLevelUpSound'));

assert.ok(game.includes('spawnPlayerLevelUpVfx(playerLevelUpVfxPlan(res.newLevel))'),
  'handleStudyReward fires celebration');
assert.ok(game.includes("spawnMomentVfx(plan, 'player-levelup')"));
assert.ok(en.includes('"레벨 업!": "Level Up!"'), 'en label registered');
console.log('test-player-levelup-vfx: PASS');
