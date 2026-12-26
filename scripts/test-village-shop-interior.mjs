// Cycle 456: village shops enter a real interior (owner + guests)
// instead of only opening a street modal, and exit returns to the
// village counter position.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const interior = readFileSync(join(root, 'game/js/interior-system.js'), 'utf8');

assert.ok(game.includes('function enterVillageShop(shopCfg, returnZone)'), 'enterVillageShop');
assert.ok(game.includes('state.shopReturn = {'), 'return captured');
assert.ok(game.includes("ret.zone !== 'world'"), 'village exit branch');
assert.ok(game.includes("it.kind === 'village_shop_owner'"), 'owner interact');
assert.ok(game.includes('enterVillageShop,'), 'exported on KotobaGame');

assert.ok(interior.includes('function villageLayoutFor(shop)'), 'generic layout');
assert.ok(interior.includes('INDOOR_LAYOUTS[shop.id] || villageLayoutFor(shop)'), 'layout fallback used');
assert.ok(interior.includes("kind: 'village_shop_owner'"), 'owner NPC synthesized');
assert.ok(interior.includes('INDOOR_GUESTS[shop.id] || villageGuestsFor(shop)'), 'guest fallback');
assert.ok(interior.includes('VILLAGE_GUEST_LINES'), 'guest lines fallback');
assert.ok(interior.includes('VILLAGE_SHOP_MENUS'), 'category menus');

for (const [file, zone] of [['harajuku', 'harajuku'], ['asakusa', 'asakusa'],
  ['kyoto', 'kyoto'], ['osaka', 'osaka'], ['okinawa', 'okinawa'], ['sapporo', 'sapporo']]) {
  const src = readFileSync(join(root, `game/js/${file}-system.js`), 'utf8');
  assert.ok(src.includes(`enterVillageShopWhenReady(shopCfg, '${zone}')`), `${zone} shop enters interior`);
}
console.log('test-village-shop-interior: PASS');
