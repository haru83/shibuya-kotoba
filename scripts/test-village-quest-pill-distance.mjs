#!/usr/bin/env node
// Cycle 581: village quest pill showed no distance/direction --
// resolveQuestWaypoint returns null for town quests and the pill
// only resolved destinations in Shibuya (world). Now the giver/
// target shop door in the quest's own town resolves via each
// village system's getShopDoor, with a camera-relative arrow.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

for (const f of ['harajuku','asakusa','kyoto','osaka','okinawa','sapporo']) {
  const src = readFileSync(join(root, `game/js/${f}-system.js`), 'utf8');
  assert.ok(src.includes('function getShopDoor(shopId)'), `${f} getShopDoor`);
  assert.ok(src.includes('    getShopDoor,'), `${f} exports getShopDoor`);
  assert.ok(src.includes('(s.questShopId || s.id) === shopId'), `${f} branch mapping`);
}
assert.ok(game.includes('state.mode === tracked.town'), 'same-town resolve');
assert.ok(game.includes('sys.getShopDoor(tracked.giverShopId)'), 'giver door lookup');
assert.ok(game.includes('sys.getShopDoor(tracked.targetShopId)'), 'target door lookup');
assert.ok(game.includes('if (tracked.ready) {'), 'ready branch'); // cycle 582 split ready/target/dungeon
assert.ok(game.includes('Math.atan2(right, fwd)'), 'camera-relative bearing');
assert.ok(game.includes("'↑', '↗', '→', '↘', '↓', '↙', '←', '↖'"), '8-dir arrows');
assert.ok(en.includes('"목표 가게":'), 'en key');
// Bearing math sanity: yaw 0, dest ahead is -z, right is +x.
const arrow = (dx, dz, yaw) => {
  const fwd = dx * -Math.sin(yaw) + dz * -Math.cos(yaw);
  const right = dx * Math.cos(yaw) + dz * -Math.sin(yaw);
  const arrows = ['↑','↗','→','↘','↓','↙','←','↖'];
  return arrows[((Math.round(Math.atan2(right, fwd) / (Math.PI / 4)) % 8) + 8) % 8];
};
assert.equal(arrow(0, -10, 0), '↑');
assert.equal(arrow(10, 0, 0), '→');
assert.equal(arrow(0, 10, 0), '↓');
assert.equal(arrow(-10, 0, 0), '←');
assert.equal(arrow(10, -10, 0), '↗');
console.log('test-village-quest-pill-distance PASS');
