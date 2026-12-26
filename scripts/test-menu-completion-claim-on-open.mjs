import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const engine = readFileSync(join(root, 'game/js/study-engine.js'), 'utf8');

// Cycle 707: a menu already complete on open (collected elsewhere,
// shared category finished at another shop, pre-reward save) must
// claim like the vending set does, not wait for a tap on a
// collected row. Engine claim stays idempotent (menuRewardClaimed).
assert.ok(study.includes('function maybeClaimMenuCompletion() {'), 'claim helper');
assert.ok(study.includes('if (doneNow !== items.length) return false;'),
  'partial menu never claims');
assert.ok(study.includes('Study.claimMenuCompletion(shop.id, sharedMenuCategoryFor(shop.id))'),
  'shared-category claim key preserved');
const calls = study.split('maybeClaimMenuCompletion()').length - 1;
assert.equal(calls, 3, 'helper definition + item tap + board open');
assert.ok(study.includes('if (maybeClaimMenuCompletion()) render(); // cycle 707'),
  'claim checked on board open');
assert.ok(study.includes('if (!maybeClaimMenuCompletion() && added) {'),
  'item tap still claims, new-word toast only when no claim');
assert.ok(engine.includes('if (menuRewardClaimed(shopId, sharedCategory)) return false;'),
  'engine claim idempotent');
console.log('test-menu-completion-claim-on-open: PASS');
