// Cycle 426: first-time avatar gear / pet costume purchase celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*GEAR-ACQUIRED-VFX-CORE-START\*\/([\s\S]*?)\/\*GEAR-ACQUIRED-VFX-CORE-END\*\//);
assert.ok(m, 'gearAcquiredVfxPlan core present');
const plan = new Function(m[1] + '\nreturn gearAcquiredVfxPlan;')();
assert.equal(plan({ kind: 'consumable', rarity: 'epic' }).show, false, 'routine buys stay quiet');
assert.equal(plan({ kind: 'avatar', rarity: 'unknown' }).show, false, 'unknown rarity stays quiet');
const common = plan({ kind: 'costume', rarity: 'common' });
assert.ok(common.show && common.tier === 1 && !common.grand && !common.arrowRain && common.bursts === 2);
const rare = plan({ kind: 'avatar', rarity: 'rare' });
assert.ok(rare.tier === 2 && rare.color === '#4dabf7' && !rare.grand);
const epic = plan({ kind: 'avatar', rarity: 'epic' });
assert.ok(epic.tier === 3 && epic.grand && epic.arrowRain && epic.bursts === 3, 'epic is grand');
const legendary = plan({ kind: 'avatar', rarity: 'legendary' });
assert.ok(legendary.tier === 4 && legendary.color === '#e9b44c' && legendary.arrowRain);

const a = audio.match(/\/\*GEAR-ACQUIRED-CORE-START\*\/([\s\S]*?)\/\*GEAR-ACQUIRED-CORE-END\*\//);
assert.ok(a, 'gearAcquiredPlan core present');
const splan = new Function(a[1] + '\nreturn gearAcquiredPlan;')();
assert.ok(splan(1).claps >= 10 && !splan(1).grand);
assert.ok(splan(3).claps >= 18 && splan(3).grand, 'epic applause is grand');
assert.ok(splan(4).claps > splan(3).claps, 'legendary applause is largest');
for (const token of ['function gearAcquiredSound(tier)', 'gearAcquired: gearAcquiredSound', '_gearAcquiredPlan: gearAcquiredPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnGearAcquiredVfx(plan)', "spawnMomentVfx(plan, 'gear-acquired')", 'function flushGearAcquiredVfx()', 'flushGearAcquiredVfx();', "window.addEventListener('kotoba:gear-acquired'", 'pendingGearAcquiredVfx.count']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((engine.match(/kotoba:gear-acquired/g) || []).length, 1, 'single dispatch helper');
assert.equal((engine.match(/dispatchGearAcquired\(/g) || []).length, 3, 'helper + costume + avatar success paths');
const costume = engine.slice(engine.indexOf('function buyWardrobeItem'), engine.indexOf('function toggleEquipItem'));
assert.ok(costume.indexOf('saveProfile();') < costume.indexOf('dispatchGearAcquired({'), 'costume dispatch after save');
assert.ok(costume.includes("rarity: item.isRare ? 'epic' : 'common'"), 'rare costume maps to epic celebration');
const avatar = engine.slice(engine.indexOf('function buyAvatarGear'), engine.indexOf('function toggleAvatarGear'));
assert.ok(avatar.indexOf("it.acquire.type === 'premium'") < avatar.indexOf('dispatchGearAcquired({'), 'premium stays unbuyable before dispatch');
assert.ok(avatar.indexOf('notifyAvatarGear();') < avatar.indexOf('dispatchGearAcquired({'), 'avatar dispatch after equip notify');
assert.equal((study.match(/cycle 426: success celebration queues for dialog close/g) || []).length, 2, 'both shop handlers skip double blip');
assert.ok(en.includes('"새 장비 획득!": "New gear acquired!"'), 'en gear label');
assert.ok(en.includes('"새 코스튬 획득!": "New costume acquired!"'), 'en costume label');
console.log('test-gear-acquired-vfx: PASS');
