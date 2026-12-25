#!/usr/bin/env node
// Cycle 520 (UI overhaul stage 30): guide rows inside the home
// and review-schedule folds become one-line pill rows; detail
// lives in the row fold. Text and data sources unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
assert.ok(ui.includes('function guideRowHtml('), 'guide row helper');
for (const cls of ['weather-row', 'rare-row', 'special-row', 'street-row',
  'daily-quest-row', 'review-schedule-row']) {
  assert.ok(ui.includes(`guideRowHtml('${cls}'`), cls + ' uses helper');
}
assert.ok(!ui.includes('<div class="daily-reward-row'), 'no two-line guide rows');
assert.ok(ui.includes('전액 소진'), 'exhausted tag kept');
assert.ok(ui.includes('Study.getWeatherGuide'), 'weather data kept');
assert.ok(ui.includes('Study.getReviewScheduleGuide'), 'schedule data kept');
assert.ok(css.includes('.guide-row{'), 'guide row css');
assert.ok(css.includes('.guide-row-wrap[open] .guide-row'), 'open state css');
console.log('test-guide-rows: PASS');
