#!/usr/bin/env node
// Cycle 675: Shibuya cats must not hijack the snack button in other
// zones whose coordinates overlap a cat spot.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const eat = game.slice(game.indexOf('function eatSnack()'));
assert.ok(eat.includes("state.mode === 'world' && window.ShibuyaProps && window.ShibuyaProps.findNearestCat"),
  'cat lookup gated to Shibuya world mode');
assert.ok(eat.indexOf('findNearestCat') < eat.indexOf('triggerPetFeed()'),
  'cat priority before pet feed kept in Shibuya');
console.log('test-cat-zone-guard: PASS');
