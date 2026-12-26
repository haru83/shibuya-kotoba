#!/usr/bin/env node
// Cycle 674: remaining sub-44px touch targets raised to 44px.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');
for (const token of [
  'body .pet-q-btn,body .btn-claim-quest,body .plan-claim-btn,body .mp-chat-chip{min-height:44px}',
  'body .dlg-close-btn{min-height:44px;padding:4px 14px;display:inline-flex;align-items:center}',
  'body .rpg-head-details summary,body .deck-head-details summary{min-height:44px;display:flex;align-items:center}',
  'body .controls-toggle,body .controls-reset,body .btn-ghost-sm{min-height:44px}',
]) assert.ok(css.includes(token), `css guard: ${token}`);
assert.ok(css.split('\n').length <= 5000, 'css line budget');
console.log('test-remaining-touch-targets: PASS');
