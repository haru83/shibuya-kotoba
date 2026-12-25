#!/usr/bin/env node
// Cycle 513 (UI overhaul stage 23): today-plan rows on the phone
// home and the title panel were two-line label+detail text rows.
// One line now; detail rides in the aria-label and the weekly leg
// breakdown stays reachable in a fold. Claim buttons keep ids.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const daily = readFileSync(join(root, 'game', 'js', 'daily-share.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
for (const [name, src] of [['study-ui', ui], ['daily-share', daily]]) {
  assert.ok(src.includes('plan-row-wrap'), `${name}: weekly fold`);
  assert.ok(src.includes('plan-chevron'), `${name}: chevron`);
  assert.ok(!src.includes('<span class="plan-detail">'), `${name}: no always-open detail span`);
  assert.ok(src.includes('id="plan-claim-quests"'), `${name}: quest claim id kept`);
}
assert.ok(ui.includes('id="btn-weekly-claim"'), 'phone weekly claim id kept');
assert.ok(daily.includes('id="weekly-claim-title"'), 'title weekly claim id kept');
assert.ok(ui.includes('data-plan-kind="${item.kind}"'), 'tappable rows keep plan kind');
assert.ok(css.includes('.plan-row-wrap'), 'plan fold css');
assert.ok(css.includes('.plan-label{white-space:nowrap'), 'one-line label css');
console.log('test-today-plan-rows: PASS');
