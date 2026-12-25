#!/usr/bin/env node
// Cycle 494 (user feedback, UI overhaul stage 4): hub header cleanup.
// The RPG hub opened with a multi-line passive banner (trait, bond,
// costume bonus, buff, title) and the mascot tab carried always-on
// explanation notes. Header is now one chip strip; descriptions live
// behind a collapsed "자세히" details for those who tap in.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');

for (const token of ['rpg-chip-strip', 'rpg-head-chip', 'rpg-head-details',
  '<summary>자세히</summary>', 'rpg-stat-bar', 'rpg-passive-banner']) {
  assert.ok(ui.includes(token), `hub header token: ${token}`);
}
// Chip strip comes before the collapsed detail banner.
assert.ok(ui.indexOf('rpg-chip-strip') < ui.indexOf('rpg-head-details'),
  'chips render before details');
assert.ok(ui.indexOf('rpg-head-details') < ui.indexOf('rpg-passive-banner'),
  'passive banner only inside details');
// Always-on mascot explanation notes removed.
for (const gone of ['스트릭 보호권은 하루 쉬어도 연속 기록을 지켜줘요',
  '언령 공물은 정화 +10으로 교환돼요']) {
  assert.ok(!ui.includes(gone), `always-on note removed: ${gone}`);
}
// Detail content preserved behind the tap.
for (const token of ['파트너 특성:', '왕왕이 유대 Lv.', '착용 코스튬 보너스:',
  '활성 버프:']) {
  assert.ok(ui.includes(token), `detail preserved: ${token}`);
}
for (const token of ['.rpg-chip-strip', '.rpg-head-chip', '.rpg-head-details summary',
  'body.theme-night .rpg-head-chip']) {
  assert.ok(css.includes(token), `hub header CSS token: ${token}`);
}
console.log('test-hub-header-cleanup: PASS');
