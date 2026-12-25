#!/usr/bin/env node
// Cycle 524 (UI overhaul stage 34): deck manager header and
// review complete/empty cards become one-line pill rows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
assert.ok(ui.includes('quest-row deck-manage-row'), 'deck manage row');
assert.ok(ui.includes('id="btn-deck-manage"'), 'deck toggle kept');
assert.ok(!ui.includes('phone-card deck-manage'), 'no deck phone-card');
assert.ok(ui.includes('quest-row done review-done-row'), 'review done row');
assert.ok(!ui.includes('phone-card empty-state'), 'no review empty card');
assert.ok(ui.includes('id="btn-review-done"'), 'done button kept');
assert.ok(ui.includes('id="btn-seed-more"'), 'seed button kept');
console.log('test-deck-review-done-rows: PASS');
