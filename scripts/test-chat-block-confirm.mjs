#!/usr/bin/env node
// Cycle 699: the block button sits on every chat line and one tap
// hid the avatar and purged that peer's lines for good (unblock
// restores the player, not the purged history), so a scroll mis-tap
// cost the conversation. It now arms first (정말 차단, 600ms dwell,
// 6s expiry, peer-keyed), like cycles 686-698.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mp = readFileSync(join(root, 'game/js/multiplayer.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

assert.ok(mp.includes("var blockArm = { id: '', at: 0, btn: null };"),
  'arm state declared');

const handler = mp.split("blockBtn.addEventListener('click'")[1];
assert.ok(handler, 'block handler exists');
const blockAt = handler.indexOf('blockPeer(msg.id, msg.nick)');
assert.ok(blockAt > 0, 'block call exists');
assert.ok(handler.indexOf("blockBtn.textContent = '정말 차단';") < blockAt,
  'arm label before block');
assert.ok(handler.indexOf('blockArm.id !== msg.id') < blockAt,
  'arm keyed by peer');
assert.ok(handler.indexOf('now - blockArm.at > 6000') < blockAt,
  'arm expires in 6s');
assert.ok(handler.indexOf('now - blockArm.at < 600') < blockAt,
  '600ms dwell before block');
// Confirming clears the arm; expiry restores the plain label.
assert.ok(handler.indexOf("blockArm = { id: '', at: 0, btn: null };") < blockAt,
  'arm cleared before block');
assert.ok(handler.includes("blockBtn.textContent = '차단';"),
  'label restored on expiry');
// Arming a different peer restores the previous button's label.
assert.ok(handler.includes("if (blockArm.btn) blockArm.btn.textContent = '차단';"),
  'previous arm label restored');

assert.ok(en.includes('"정말 차단": "Really Block"'), 'en label');
console.log('test-chat-block-confirm: PASS');
