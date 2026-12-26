#!/usr/bin/env node
// Cycle 611: the buff guide told players to feed the pet from the
// wardrobe tab, but that tab (now the outfit tab) had no feed
// control -- a dead-end instruction. The outfit tab now has a
// snack button that closes the phone and feeds in-world, the guide
// names the real routes, and feeding never consumes while dead.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const ui = read('game/js/study-ui.js');
const game = read('game/js/game.js');
const en = read('game/js/locales/en.js');

assert.ok(ui.includes('id="btn-feed-pet"'), 'outfit tab feed button present');
const seg = ui.slice(ui.indexOf("phoneBody.querySelector('#btn-feed-pet')"),
  ui.indexOf("phoneBody.querySelector('#btn-buy-freeze')"));
assert.ok(seg.indexOf('closePhone()') >= 0
  && seg.indexOf('closePhone()') < seg.indexOf('triggerPetFeed()'),
  'phone closes before feeding so toast/VFX show in-world');
assert.ok(!ui.includes('옷장 탭에서 줄 수 있어요'), 'stale wardrobe guide gone');
assert.ok(ui.includes('착장 탭의 간식 급여 버튼이나 펫 메뉴에서 줄 수 있어요'),
  'guide names real feed routes');
assert.ok(en.includes('Use the Feed a Snack button in the Outfit tab or the pet menu.'),
  'en guide present');

const feedSeg = game.slice(game.indexOf('function triggerPetFeed()'),
  game.indexOf('function triggerPetStudyTalk()'));
assert.ok(feedSeg.indexOf("if (state.dead || state.mode === 'title') return;")
  < feedSeg.indexOf('consumePetSnack'),
  'dead/title guard runs before snack consumption');
console.log('test-pet-feed-entry: OK');
