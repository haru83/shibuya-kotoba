#!/usr/bin/env node
// Cycle 674 (user feedback): snack button feeds a nearby street cat
// first; pet feeding only when no cat is near.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const props = readFileSync(join(root, 'game/js/shibuya-props.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
for (const token of ['CAT_HAPPY_LINES', 'function findNearestCat', 'function feedNearestCat',
  'c.happyTimer = 2.4', 'c.fedCd = 30', 'findNearestCat,', 'feedNearestCat,'])
  assert.ok(props.includes(token), `props guard: ${token}`);
// Cat check must come before the full-gauge pet-feed branch in eatSnack.
const eat = game.slice(game.indexOf('function eatSnack()'));
assert.ok(eat.indexOf('findNearestCat') >= 0
  && eat.indexOf('findNearestCat') < eat.indexOf('triggerPetFeed()'),
  'cat priority before pet feed');
assert.ok(eat.includes('nearCat.cat.fedCd > 0'), 'full cat does not consume');
assert.ok(eat.includes('고양이가 좋아해요'), 'happy toast');
console.log('test-cat-snack-priority: PASS');
