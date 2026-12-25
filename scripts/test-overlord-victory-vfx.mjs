// Cycle 437: METRO OVERLORD (final boss) victory celebration wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*BOSS-DEFEAT-VFX-CORE-START\*\/([\s\S]*?)\/\*BOSS-DEFEAT-VFX-CORE-END\*\//);
assert.ok(m, 'bossDefeatVfxPlan core present');
const plan = new Function(m[1] + '\nreturn bossDefeatVfxPlan;')();
const first = plan({ defeated: true, dungeonId: 'shibuya', floor: 20, firstToday: true, overlord: true });
assert.ok(first.show && first.final && first.overlord && first.grand, 'first overlord kill is grand');
assert.ok(first.arrowRain && first.bursts === 4, 'grand overlord gets arrow rain x4');
const repeat = plan({ defeated: true, dungeonId: 'shibuya', floor: 20, firstToday: false, overlord: true });
assert.ok(repeat.show && repeat.repeat && !repeat.grand && !repeat.arrowRain && repeat.bursts === 2,
  'same-day repeat stays smaller');
assert.ok(first.circleSize > repeat.circleSize && first.roseSize > repeat.roseSize);
const plain = plan({ defeated: true, dungeonId: 'shibuya', floor: 5, firstToday: true });
assert.ok(plain.show && !plain.overlord && !plain.final, 'ordinary boss unchanged');

const victory = game.slice(game.indexOf('function handleBossVictory()'),
  game.indexOf('function checkBossStagger()'));
assert.ok(victory.includes('spawnBossDefeatVfx(bossDefeatVfxPlan({'), 'victory spawns celebration');
assert.ok(victory.includes('firstToday: bossFull, overlord: true'), 'repeat state drives intensity');
assert.ok(!victory.includes('Sound.parryOk()'), 'parry blip replaced by boss fanfare');
assert.equal((victory.match(/claimRewardSlot\('boss'/g) || []).length, 1,
  'reward slot claimed exactly once');
assert.ok(game.includes("plan.overlord ? '시부야 해방!'"), 'liberation floating label');
assert.ok(en.includes('"시부야 해방!": "Shibuya liberated!"'), 'en floating label');
console.log('test-overlord-victory-vfx: PASS');
