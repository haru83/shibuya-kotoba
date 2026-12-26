#!/usr/bin/env node
// Cycle 685: review choices / FSRS rating buttons and shop
// buy/sell/craft/forge/ramen buttons had no ghost-click guard.
// A fast double-tap after rating/answering/flipping could answer
// or grade the next card, and the context button opens the shop
// on pointerdown so the opening tap's click could spend yen.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');

// Review: both surfaces wired to the render timestamp.
assert.equal(study.split('bindQuizOptionGhostGuard(btn, reviewRenderedAt)').length - 1, 2,
  'review choice + rating wirings');
// Shop: six selector groups + ramen wired to the render timestamp.
assert.equal(study.split('bindQuizOptionGhostGuard(b, shopRenderedAt)').length - 1, 6,
  'shop selector wirings');
assert.ok(study.includes('bindQuizOptionGhostGuard(ramenBtn, shopRenderedAt)'),
  'ramen wiring');
assert.equal(study.split('if (!ghostGuard(e)) return; // cycle 685').length - 1, 9,
  'cycle 685 guard checks');
// Timestamps are captured per render, not once at module load.
assert.ok(study.includes('const reviewRenderedAt = performance.now();'));
assert.ok(study.includes('const shopRenderedAt = performance.now();'));
console.log('test-review-shop-ghost-click: PASS');
