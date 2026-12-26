#!/usr/bin/env node
// Cycle 555 (UI audit P1-1/P3-11): Shibuya quest entry is visible
// (giver NPC marker + board/display hint) and the shared RPG dialog
// title follows the surface instead of always naming the guild.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const interior = read('game/js/interior-system.js');
const ui = read('game/js/study-ui.js');
const css = read('game/css/style.css');
// Cycle 567: marker html moved to shared quest-system helper.
const qs = read('game/js/quest-system.js');
assert.ok(qs.includes('nb-quest ready'), 'report marker');
assert.ok(qs.includes('nb-quest">!'), 'new quest marker');
assert.ok(interior.includes('KotobaRpg.questMarkHtml'), 'indoor label uses shared marker');
assert.ok(interior.includes('의뢰 대화'), 'board/display quest hint');
assert.ok(css.includes('.npc-bubble .nb-quest'), 'marker css');
assert.ok(ui.includes('function setRpgDialogTitle'), 'title helper');
assert.ok(ui.includes("setRpgDialogTitle(shop.nameKo || '상점')"), 'shop title');
assert.ok(ui.includes("setRpgDialogTitle('자동판매기')"), 'vending title');
assert.ok(ui.includes("setRpgDialogTitle('시부야 모험 길드 · 퀘스트 & 장비')"), 'guild title');
console.log('test-quest-entry-title: PASS');
