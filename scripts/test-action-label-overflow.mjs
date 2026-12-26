#!/usr/bin/env node
// Cycle 659 (user feedback): long action labels in shops (board
// "読む · …" + "… 읽기 · 단어 등록 · 의뢰 대화") spilled past the
// context button boundary. Audit: 216 jpLabel/subLabel surfaces;
// the context button capped at min(300px, 72vw) with nowrap flex
// children that never shrink. All action/marker surfaces now clip
// with ellipsis inside their own boundary.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');

for (const token of [
  'body .ctx-btn { box-sizing: border-box; min-width: 0; overflow: hidden; }',
  'body .ctx-btn .act-jp { flex: 0 1 auto; }',
  'body .ctx-btn .act-sub { flex: 1 1 auto; }',
  'body .act-btn { box-sizing: border-box; overflow: hidden; }',
  'body .world-marker { box-sizing: border-box; }',
  'body .npc-bubble, body .shop-door-badge { min-width: 0; overflow: hidden; }',
]) {
  assert.ok(css.includes(token), `css overflow guard: ${token}`);
}
// Both ctx label spans and both marker name/title spans ellipsize.
for (const sel of ['body .ctx-btn .act-jp, body .ctx-btn .act-sub {',
  'body .act-btn .act-jp, body .act-btn .act-sub {',
  'body .npc-bubble .nb-name, body .shop-door-badge .nb-name {',
  'body .npc-bubble .nb-title, body .shop-door-badge .nb-title {']) {
  const i = css.indexOf(sel);
  assert.ok(i >= 0, `selector present: ${sel}`);
  const block = css.slice(i, css.indexOf('}', i));
  assert.ok(block.includes('min-width: 0;'), `${sel} min-width`);
  assert.ok(block.includes('overflow: hidden;'), `${sel} overflow`);
  assert.ok(block.includes('text-overflow: ellipsis;'), `${sel} ellipsis`);
  assert.ok(block.includes('white-space: nowrap;'), `${sel} nowrap`);
}

// Audit breadth: label surfaces exist across many zone modules, so
// the fix must stay in shared CSS, not per-label shortening.
let labelCount = 0;
for (const f of readdirSync(join(root, 'game/js'))) {
  if (!f.endsWith('.js')) continue;
  const s = readFileSync(join(root, 'game/js', f), 'utf8');
  labelCount += (s.match(/(jpLabel|subLabel):/g) || []).length;
}
assert.ok(labelCount >= 200, `audited label surfaces: ${labelCount}`);

console.log('test-action-label-overflow: PASS');
