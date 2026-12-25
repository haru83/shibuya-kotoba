#!/usr/bin/env node
// Cycle 523 (UI overhaul stage 33): last phone-cards (write
// compose, level test) become one-line pill rows.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
assert.ok(ui.includes('quest-row write-topic-row'), 'write topic row');
assert.ok(ui.includes('class="write-prompt-txt"'), 'topic text kept for shuffle');
assert.ok(ui.includes('id="btn-write-prompt-shuffle"'), 'shuffle kept');
assert.ok(ui.includes('id="diary-write-form"'), 'write form kept');
assert.ok(ui.includes('setting-row-wrap leveltest-row-wrap'), 'level test row wrap');
assert.ok(ui.includes('quest-row setting-row leveltest-row'), 'level test row');
assert.ok(ui.includes('id="btn-phone-leveltest"'), 'start button kept');
assert.ok(!ui.includes('<div class="phone-card">'), 'no bare phone-card left');
console.log('test-write-leveltest-rows: PASS');
