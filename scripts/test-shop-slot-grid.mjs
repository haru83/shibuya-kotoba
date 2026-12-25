#!/usr/bin/env node
// Cycle 495 (user feedback, UI overhaul stage 5): shop counter slots.
// Item buy/sell/craft and katana forge were text-only cards with the
// description always on; now AC-style circular slots with drawn art
// and one detail panel. Shop gear cards swap emoji for gear art.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');

for (const token of ['function katanaArtHtml', 'data-shop-sel', 'shopSelId',
  'aria-label="카타나 슬롯"', 'aria-label="구매 슬롯"',
  'aria-label="판매 슬롯"', 'aria-label="제작 슬롯"',
  'btn-shop-forge-w', 'btn-shop-buy-pot',
  'btn-shop-sell', 'btn-craft-recipe']) {
  assert.ok(ui.includes(token), `shop slot token: ${token}`);
}
// Emoji gear icon gone from shop cards.
assert.ok(!ui.includes('<span class="gear-item-icon">${it.icon}</span>'),
  'shop gear emoji removed');
// Always-on intro banners for forge/craft removed.
for (const gone of ['도장 대장간에서 재료와 엔으로 카타나를 제련하고 장착할 수 있어요',
  '재료 공방에서 모은 재료를 소비 아이템으로 제작할 수 있어요']) {
  assert.ok(!ui.includes(gone), `shop banner removed: ${gone}`);
}
// Selection resets when switching sub-tabs, wired on click.
assert.ok(ui.includes('shopSelId = null;'), 'selection reset on sub-tab');
assert.ok(ui.includes("querySelectorAll('[data-shop-sel]')"), 'slot click wiring');
// Cycle 496: gear cards became slots; dead card CSS removed.
assert.ok(!css.includes('.shop-gear-art'), 'shop gear card CSS removed');
console.log('test-shop-slot-grid: PASS');
