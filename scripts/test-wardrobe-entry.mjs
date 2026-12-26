#!/usr/bin/env node
// Cycle 573 (user feedback): "플레이어의 착장을 변경하는 메뉴는 어디에
// 있는거야" — the outfit menu hid behind the dog avatar and a note
// tab. Now a labelled 착장 button sits in the HUD utility row and a
// 주인공 착장 바꾸기 row tops the note home; both land directly on
// the wardrobe tab (hero wardrobe first, cycle 557).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const html = read('game/index.html');
const game = read('game/js/game.js');
const ui = read('game/js/study-ui.js');
const css = read('game/css/style.css');
const en = read('game/js/locales/en.js');

// HUD: visible text label, not icon-only, wired straight to wardrobe.
assert.ok(html.includes('id="btn-wardrobe" class="util-btn wardrobe-btn"'), 'HUD wardrobe button');
assert.ok(html.includes('aria-label="주인공 착장 바꾸기">👕 착장</button>'), 'labelled 착장');
assert.ok(game.includes("document.getElementById('btn-wardrobe').addEventListener('click', () => openPhone('shiba'));"),
  'HUD button opens wardrobe tab');
assert.ok(css.includes('body .util-btn.wardrobe-btn'), 'wardrobe button styled');
// Fallback renderer shows a wardrobe placeholder, not grammar cards.
assert.ok(game.includes("tab === 'shiba' ? '옷장 불러오는 중…'"), 'shiba fallback placeholder');

// Note home: entry row above the guided CTA, handler switches tab.
const rowAt = ui.indexOf('id="btn-home-wardrobe"');
const ctaAt = ui.indexOf('id="btn-guided-cta"');
assert.ok(rowAt > 0 && ctaAt > rowAt, 'home wardrobe row above guided CTA');
assert.ok(ui.includes('🧍 주인공 착장 바꾸기'), 'home row label');
assert.ok(ui.includes("phoneBody.querySelector('#btn-home-wardrobe').addEventListener('click'"),
  'home row handler');
assert.ok(ui.includes("renderPhoneTab('shiba');"), 'home row opens wardrobe tab');

// Tab and pet quick menu use the player's word (착장).
assert.ok(html.includes('data-tab="shiba"'), 'shiba tab present');
assert.ok(/data-tab="shiba"[^>]*>.*?<span>착장<\/span>/.test(html), 'tab labelled 착장');
assert.ok(html.includes('<span class="pq-lbl">착장</span>'), 'pet menu labelled 착장');

// en pack carries the new strings.
for (const key of ['"착장": "Outfit"', '"주인공 착장 바꾸기"', '"옷장 불러오는 중…"']) {
  assert.ok(en.includes(key), `en key ${key}`);
}
console.log('test-wardrobe-entry: PASS');
