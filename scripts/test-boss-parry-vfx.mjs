// Cycle 439: boss parry celebration wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*BOSS-PARRY-VFX-CORE-START\*\/([\s\S]*?)\/\*BOSS-PARRY-VFX-CORE-END\*\//);
assert.ok(m, 'bossParryVfxPlan core present');
const plan = new Function(m[1] + '\nreturn bossParryVfxPlan;')();
assert.equal(plan({ success: false, perfect: true }).show, false);
assert.equal(plan({ success: true, perfect: true, defeated: true }).show, false,
  'killing parry yields to boss-defeat celebration');
const good = plan({ success: true, perfect: false, decayed: false });
assert.ok(good.show && !good.grand && !good.arrowRain && good.bursts === 2);
const perfect = plan({ success: true, perfect: true, decayed: false });
assert.ok(perfect.grand && perfect.arrowRain && perfect.bursts === 3);
assert.ok(perfect.circleSize > good.circleSize);
const decayed = plan({ success: true, perfect: true, decayed: true });
assert.ok(decayed.show && !decayed.grand && !decayed.arrowRain && decayed.bursts === 1);

const a = audio.match(/\/\*BOSS-PARRY-CORE-START\*\/([\s\S]*?)\/\*BOSS-PARRY-CORE-END\*\//);
assert.ok(a, 'bossParryPlan core present');
const soundPlan = new Function(a[1] + '\nreturn bossParryPlan;')();
assert.ok(soundPlan(true, false).claps > soundPlan(false, false).claps);
assert.ok(soundPlan(true, true).claps < soundPlan(false, false).claps);
assert.ok(audio.includes('bossParry: bossParrySound'));

const resolve = game.slice(game.indexOf('function resolveParry(success)'),
  game.indexOf('let doorTransitioning = false;'));
assert.ok(!resolve.includes('Sound.parryOk()'), 'parry blip replaced');
assert.equal((resolve.match(/spawnBossParryVfx\(bossParryVfxPlan\(/g) || []).length, 2,
  'study and no-study success paths both celebrate');
assert.ok(resolve.includes('decayed: parryDecayed'));
assert.ok(resolve.includes("defeated: state.mode === 'boss' && state.boss.hp <= 0"));
assert.ok(game.includes("'완벽한 패링!'"));
assert.ok(game.includes("'패링 성공!'"));
assert.ok(en.includes('"완벽한 패링!": "Perfect parry!"'));
assert.ok(en.includes('"패링 성공!": "Parry successful!"'));
console.log('test-boss-parry-vfx: PASS');
