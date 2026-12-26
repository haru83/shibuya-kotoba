#!/usr/bin/env node
// Cycle 567: outdoor shop door badges (Shibuya + 6 villages) carry
// the giver's !/? quest marker, same as the NPC label indoors.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const qs = read('game/js/quest-system.js');
assert.ok(qs.includes('function questMarkHtml(shopId)'), 'shared marker helper');
assert.ok(qs.includes('nb-quest ready'), '? = report ready');
assert.ok(qs.includes('questMarkHtml,'), 'marker helper exported');

const npc = read('game/js/npc-system.js');
assert.ok(npc.includes('questMarkHtml(sm.shop.id)'), 'Shibuya door badge marker');
assert.ok(npc.includes('span>${questMark}`'), 'marker appended to door badge');

for (const v of ['harajuku','asakusa','kyoto','osaka','okinawa','sapporo']) {
  const src = read(`game/js/${v}-system.js`);
  assert.ok(src.includes('questShopId:'), `${v} shop questShopId stored`);
  assert.ok(src.includes('labelBaseHtml'), `${v} badge base html stored`);
  assert.ok(src.includes('questMarkHtml(t.questShopId)'), `${v} badge marker refresh`);
}
// Branch counters map to the main shop id (giver lives there).
for (const v of ['asakusa','kyoto','osaka','okinawa','sapporo']) {
  assert.ok(read(`game/js/${v}-system.js`).includes('questShopId: sd.cfg.id'),
    `${v} branch maps to cfg shop id`);
}
const game = read('game/js/game.js');
assert.ok(game.includes('getCustomZoneSystem(state.mode)'), 'current village refreshed on progress HUD');
assert.ok(read('game/css/style.css').includes('.shop-door-badge .nb-quest'), 'door badge marker styled');
assert.ok(read('game/js/interior-system.js').includes('KotobaRpg.questMarkHtml'), 'indoor label uses shared marker');
console.log('test-quest-door-marker: PASS');
