#!/usr/bin/env node
// Cycle 514 (UI overhaul stage 24): the fallback phone renderer
// in game.js (study-ui not yet loaded) still used two-line travel
// cards and always-open word/grammar text cards with
// parenthetical readings. One-line pill rows now; example and
// speak button live in the fold, readings render as ruby.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
assert.ok(game.includes("b.className = 'travel-btn travel-line'"), 'fallback travel one-line rows');
assert.ok(!game.includes('<strong>${sp.title}</strong><span>${sp.sub}</span>'), 'no two-line travel card');
assert.ok(game.includes('fallback-row-wrap'), 'fallback word/grammar fold rows');
assert.ok(game.includes('annotateKanjiHtml(w.jp)'), 'readings as ruby');
assert.ok(game.includes('fallback-speak'), 'speak button kept in fold');
assert.ok(!game.includes("d.className = 'phone-card';\n        d.innerHTML = `<div class=\"phone-card-head\">"), 'no always-open fallback text card');
assert.ok(css.includes('.fallback-row'), 'fallback row css');
console.log('test-fallback-phone-rows: PASS');
