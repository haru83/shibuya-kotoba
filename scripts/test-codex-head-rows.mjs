#!/usr/bin/env node
// Cycle 512 (UI overhaul stage 22): grammar/idiom/keigo/anime/
// diary codex heads were always-expanded text cards above the
// rows. One-line pill rows now; bar and explanation in the fold.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
const en = readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8');
assert.ok(ui.includes('const codexHeadRow ='), 'codex head row helper');
for (const label of ['문법 퀴즈 완료', '관용구 퀴즈 완료', '경어 레슨 완료', '애니 명대사 완료', '일기 완료']) {
  assert.ok(ui.includes(`codexHeadRow('${label}'`), `head row: ${label}`);
  assert.ok(en.includes(`"${label}":`), `en label: ${label}`);
}
assert.ok(!ui.includes('phone-card codex-head'), 'old codex head cards gone');
assert.ok(css.includes('.codex-head-row{') || css.includes('.codex-head-row '), 'codex head row css');
console.log('test-codex-head-rows: PASS');
