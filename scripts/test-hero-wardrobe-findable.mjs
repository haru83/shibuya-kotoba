#!/usr/bin/env node
// Cycle 557 (user feedback): "주인공 캐릭터 옷장은 어디야? 펫 옷장만 보여"
// The hero gear section sat at the top of the wardrobe tab but was
// labelled only "주인공 장비", the HUD button said "왕왕이 옷장", and tab
// switches kept the old scroll offset — so the tab could open mid-page
// on the pet costumes with the hero section scrolled off. Fix: label
// both wardrobes plainly, jump chips at the top, scroll reset on tab
// switch, and a labelled placeholder instead of a silently missing
// hero section.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');

// Both wardrobes labelled and anchored.
for (const token of ['id="hero-wardrobe"', '🧍 주인공 옷장 · 장비',
  'id="pet-wardrobe"', '펫 옷장 ·',
  'data-wardrobe-jump="hero-wardrobe"', 'data-wardrobe-jump="pet-wardrobe"',
  '주인공 옷장을 불러오는 중…']) {
  assert.ok(ui.includes(token), `wardrobe findability token: ${token}`);
}
// Hero section renders before the pet stage/costumes.
assert.ok(ui.indexOf('${gearHtml}') < ui.indexOf('class="shiba-stage"'),
  'hero wardrobe above pet stage');
// Jump chips scroll to their section.
assert.ok(ui.includes("querySelectorAll('[data-wardrobe-jump]')")
  && ui.includes('scrollIntoView'), 'wardrobe jump handler');
// Tab switch resets scroll so the tab opens at the top.
const renderTab = ui.slice(ui.indexOf('function renderPhoneTab'),
  ui.indexOf('function guideToQuest'));
assert.ok(renderTab.includes('phoneBody.scrollTop = 0'), 'scroll reset on tab switch');
// HUD entry no longer pet-only.
assert.ok(html.includes('title="옷장 열기 (주인공·펫)"'), 'HUD wardrobe title');
assert.ok(!html.includes('왕왕이 옷장 열기'), 'old pet-only HUD title gone');
// English labels registered.
for (const token of ['"주인공 옷장": "Hero Wardrobe"', '"펫 옷장": "Pet Wardrobe"']) {
  assert.ok(en.includes(token), `en label: ${token}`);
}
console.log('test-hero-wardrobe-findable: PASS');
