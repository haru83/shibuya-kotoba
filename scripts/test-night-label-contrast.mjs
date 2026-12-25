// Cycle 400: night label contrast (done landmark/shop badges were
// white text on a light paper background at night).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');

function lum([r, g, b]) {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const blend = (fg, alpha, bg) => fg.map((v, i) => Math.round(v * alpha + bg[i] * (1 - alpha)));

// The night done-badge rules must exist and come after the paper
// done background they override (equal specificity, later wins).
const paperDone = css.indexOf('body .shop-door-badge.done {');
const nightDone = css.indexOf('body.theme-night .shop-door-badge.done {');
assert.ok(paperDone >= 0, 'paper done rule present');
assert.ok(nightDone > paperDone, 'night done rule after paper done rule');
for (const token of [
  'body.theme-night .shop-door-badge.done .nb-name { color: #ffffff; }',
  'color: #c9ecd2;'
]) {
  assert.ok(css.includes(token), `night done token: ${token}`);
}

// Contrast audit of world-label text/background pairs (WCAG AA 4.5).
const pairs = [
  ['night done badge name', hex('#ffffff'), [18, 40, 30]],
  ['night done badge title', hex('#c9ecd2'), blend([95, 158, 110], 0.28, [18, 40, 30])],
  ['night badge name', hex('#ffffff'), [14, 19, 42]],
  ['npc bubble name (paper)', hex('#2f2a25'), hex('#fffdf7')],
  ['npc bubble done title', hex('#3f7a52'), hex('#eef5f1')],
  ['ped bubble night jp', hex('#f8fafc'), [22, 27, 51]],
  ['ped bubble night ko', hex('#94a3b8'), [22, 27, 51]],
  ['shop badge title (paper)', hex('#7c5510'), hex('#fbf0d3')]
];
for (const [name, fg, bg] of pairs) {
  const ratio = contrast(fg, bg);
  assert.ok(ratio >= 4.5, `${name} contrast ${ratio.toFixed(2)} >= 4.5`);
}
// The bug itself: white on the paper done background must be the
// failing pair this cycle removes from the night cascade.
assert.ok(contrast(hex('#ffffff'), hex('#eef5f1')) < 1.2,
  'white on paper done bg is indeed unreadable (regression anchor)');
console.log('test-night-label-contrast: PASS');
