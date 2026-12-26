#!/usr/bin/env node
// Cycle 703: village shops share one category menu board
// (clothing/items/ramen), but claimMenuCompletion paid ¥500 +
// XP10 + affinity per shop, so the same ramen menu paid at up to
// 10 shops with no new learning and filled the menu achievement
// from duplicates. Shared menus now claim once per category;
// legacy per-shop village claims count as the category claim.
// Board-word duplicates of the first menu row are deduped too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const interior = readFileSync(join(root, 'game/js/interior-system.js'), 'utf8');

// Engine own-menu list must mirror interior SHOP_MENUS keys, or a
// legacy own-menu claim would block a village category (or a
// village shop would slip past the legacy check).
const ownBlock = engine.slice(engine.indexOf('const OWN_MENU_SHOP_IDS'),
  engine.indexOf('function menuRewardClaimed'));
const ownIds = [...ownBlock.matchAll(/'(shop_[a-z0-9_]+)'/g)].map((m) => m[1]);
const menuBlock = interior.slice(interior.indexOf('const SHOP_MENUS'),
  interior.indexOf('const VILLAGE_SHOP_MENUS'));
const menuIds = [...menuBlock.matchAll(/^ {4}(shop_[a-z0-9_]+):/gm)].map((m) => m[1]);
assert.deepEqual([...ownIds].sort(), [...menuIds].sort(),
  'OWN_MENU_SHOP_IDS mirrors SHOP_MENUS keys');
assert.equal(ownIds.length, 15, '15 own-menu Shibuya shops');

// Claim path: shared category claims under a synthetic entry and
// legacy village claims block a second category payout.
assert.ok(engine.includes('function menuRewardClaimed(shopId, sharedCategory)'),
  'claimed check exists');
assert.ok(engine.includes("profile.shopRegular['shared-menu:' + sharedCategory]"),
  'synthetic shared claim entry read');
assert.ok(engine.includes('!OWN_MENU_SHOP_IDS.includes(id)'),
  'legacy check excludes own-menu shops');
assert.ok(engine.includes("(SHOP_CATEGORY_MAP[id] || []).includes(sharedCategory)"),
  'legacy check matches the shared category');
assert.ok(engine.includes('function claimMenuCompletion(shopId, sharedCategory)'),
  'claim takes shared category');
assert.ok(engine.includes('if (menuRewardClaimed(shopId, sharedCategory)) return false;'),
  'claim blocked when category already paid');
assert.ok(engine.includes(
  "const claimId = sharedCategory ? 'shared-menu:' + sharedCategory : shopId;"),
  'shared claim stored once per category');

// Guide read model uses the same claimed check and counts
// claimable rewards per category, not per shop row.
assert.ok(engine.includes('const rewardClaimed = menuRewardClaimed(id, sharedMenuCategory);'),
  'guide uses shared claimed check');
assert.ok(engine.includes('menuRewardsClaimable: new Set('),
  'guide claimable count dedupes shared categories');

// UI passes the shared category from both surfaces and dedupes
// the board word against the menu rows.
assert.ok(ui.includes('function sharedMenuCategoryFor(shopId)'),
  'shared category helper exists');
assert.ok(ui.includes('interiors.SHOP_MENUS[shopId]) return null;'),
  'own-menu shops are not shared');
assert.ok(ui.includes(
  'Study.claimMenuCompletion(shop.id, sharedMenuCategoryFor(shop.id))'),
  'board claim passes shared category');
assert.ok(ui.includes('sharedMenuCategory: sharedMenuCategoryFor(s.id)'),
  'guide entry passes shared category');
assert.equal(ui.split('seenWords.has(key)').length - 1, 1,
  'guide menu words deduped');
assert.equal(ui.split('seenItemWords.has(key)').length - 1, 1,
  'board menu items deduped');
console.log('test-shared-menu-completion: PASS');
