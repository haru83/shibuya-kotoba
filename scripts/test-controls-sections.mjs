#!/usr/bin/env node
// Cycle 516 (UI overhaul stage 26): controls panel stacked
// settings + full guide + save data + credits always open.
// Guide/save/info are one-line pill folds now; import flows
// open the save fold so confirm/status stay visible.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'game', 'index.html'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
for (const id of ['controls-guide-section', 'controls-save-section', 'controls-info-section']) {
  assert.ok(html.includes(`<details class="controls-section" id="${id}">`), id + ' fold');
}
assert.equal((html.match(/controls-section-summary/g) || []).length, 3, 'three pill summaries');
assert.ok(!html.includes('<div class="controls-title">조작 안내</div>'), 'no always-open guide title');
assert.ok(!html.includes('<div class="controls-title">저장 데이터</div>'), 'no always-open save title');
assert.ok(!html.includes('<div class="controls-title">정보</div>'), 'no always-open info title');
// Screen/sound toggles and reset stay visible outside folds.
assert.ok(html.indexOf('id="btn-time"') < html.indexOf('controls-guide-section'), 'toggles visible first');
assert.ok(html.indexOf('id="btn-controls-reset"') > html.indexOf('</details>'), 'reset outside save fold');
for (const id of ['btn-save-export', 'btn-save-import', 'save-transfer-status', 'app-version-line']) {
  assert.ok(html.includes(`id="${id}"`), id + ' kept');
}
assert.ok(game.includes("getElementById('controls-save-section')"), 'import opens save fold');
assert.ok(css.includes('.controls-section-summary'), 'section summary css');
console.log('test-controls-sections: PASS');
