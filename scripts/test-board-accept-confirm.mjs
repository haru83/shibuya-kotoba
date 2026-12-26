#!/usr/bin/env node
// Cycle 697: board answer accept sat beside the helpful button and
// fired on one tap; a mis-tap marked the post solved with no
// un-accept. It now arms first (정말 채택, 600ms dwell, 6s expiry)
// via the shared cycle-687 confirm helper.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const handler = board.split("acceptBtn.addEventListener('click'")[1];
assert.ok(handler, 'accept handler exists');
assert.ok(handler.indexOf("deleteConfirmArmed(acceptBtn, '정말 채택')") <
  handler.indexOf('client.acceptAnswer'), 'arm before accept RPC');
assert.ok(handler.indexOf("deleteConfirmArmed(acceptBtn, '정말 채택')") <
  handler.indexOf('acceptBtn.disabled = true'), 'arm before disabling');

// The shared helper keeps the 600ms dwell and 6s expiry.
const helper = board.split('function deleteConfirmArmed')[1];
assert.ok(helper.includes('now - armedAt > 6000'), 'arm expires in 6s');
assert.ok(helper.includes('now - armedAt < 600'), '600ms dwell');

// Failure restores the original label so the button can re-arm.
assert.equal((handler.match(/acceptBtn\.textContent = '채택하기';/g) || []).length, 2,
  'label restored on failure and catch');

assert.ok(en.includes('"정말 채택": "Really Accept"'), 'en label');
console.log('test-board-accept-confirm: PASS');
