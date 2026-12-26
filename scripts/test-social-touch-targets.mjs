#!/usr/bin/env node
// Cycle 673: remaining sub-44px touch targets (multiplayer chat
// scope/close/jump/report-action, guide row summary) raised to 44px.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');
for (const token of [
  'body .mp-chat-scope,body .mp-chat-jump{min-height:44px}',
  'body .mp-chat-close{width:44px;height:44px;flex:none}',
  'body .mp-chat-act{min-height:44px;padding:2px 8px;display:inline-flex;align-items:center}',
  'body .guide-row-summary{min-height:44px}',
]) assert.ok(css.includes(token), `css guard: ${token}`);
assert.ok(css.split('\n').length <= 5000, 'css line budget');
console.log('test-social-touch-targets: PASS');
