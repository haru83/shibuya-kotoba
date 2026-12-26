#!/usr/bin/env node
// Cycle 596 (user feedback): pressing the HUD snack button in front
// of the dog at full HP/SP only toasted "HP와 SP가 이미 가득해요"
// and nothing happened. Pet feeding (bond + 90s ATK buff) has
// nothing to do with the player's gauges, so a full-gauge snack
// press now feeds the pet; with room in either gauge the player
// onigiri heal path is unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const game = read('game/js/game.js');
const seg = game.slice(game.indexOf('function eatSnack()'),
  game.indexOf('function getOwnedHealingList()'));
assert.ok(seg.length > 0, 'eatSnack segment found');
const fullGuard = seg.indexOf('state.hp >= state.maxHp && state.sp >= state.maxSp');
assert.ok(fullGuard >= 0, 'full-gauge branch exists');
assert.ok(seg.slice(fullGuard, fullGuard + 700).includes('triggerPetFeed();'),
  'full-gauge snack press feeds the pet');
assert.ok(!seg.includes("showToast('HP와 SP가 이미 가득해요.');"),
  'no blocking full-gauge toast on the snack button');
// Player heal path intact when a gauge has room.
assert.ok(seg.includes("Rpg.removeItem('onigiri', 1)"), 'onigiri consumption kept');
assert.ok(seg.includes('healPlayer(45, 60);'), 'onigiri heal kept');
// Pet feed itself never checks player gauges.
const feedSeg = game.slice(game.indexOf('function triggerPetFeed()'),
  game.indexOf('function triggerPetStudyTalk()'));
assert.ok(!feedSeg.includes('state.hp') && !feedSeg.includes('state.sp'),
  'triggerPetFeed independent of player HP/SP');
assert.ok(feedSeg.includes('consumePetSnack()'), 'pet snack consumption kept');
// Button title explains the dual behavior.
const html = read('game/index.html');
assert.ok(html.includes('간식 (고양이 앞에서는 고양이에게 · 가득하면 왕왕이에게 급여 · 아니면 체력/기력 회복)'), 'snack title updated');

console.log('test-snack-pet-feed: OK');
