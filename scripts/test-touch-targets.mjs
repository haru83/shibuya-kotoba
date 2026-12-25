#!/usr/bin/env node
// Cycle 356 (G7 mobile UI): touch-target audit. The passerby replay
// button (every zone speech bubble) was a 26px target, shrine modal
// buttons 30-36px, PWA dismiss 30x38 — all under the 44px guideline
// while gps-clear already had the ::after expansion (cycle 103).
// Visual discs stay compact; hit areas reach 44px.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');

function ruleBody(selectorRe) {
  const m = css.match(selectorRe);
  assert.ok(m, `rule missing: ${selectorRe}`);
  return m[1];
}
function px(body, prop) {
  const m = body.match(new RegExp(`(?:^|;)\\s*${prop}:\\s*(-?\\d+(?:\\.\\d+)?)px`));
  return m ? Number(m[1]) : null;
}

// ped-listen: 26px disc + ::after inset -9px => 44px hit area, positioned.
const ped = ruleBody(/\.ped-listen-btn \{([^}]*)\}/);
assert.equal(px(ped, 'width'), 26, 'ped disc stays compact');
assert.match(ped, /position:\s*relative/, 'ped button anchors ::after');
const pedAfter = ruleBody(/\.ped-listen-btn::after \{([^}]*)\}/);
const inset = px(pedAfter, 'inset');
assert.ok(inset !== null && 26 - 2 * inset >= 44, `ped hit area ${26 - 2 * inset}px >= 44`);

// gps-clear precedent still intact (18 + 26 = 44).
const gpsAfter = ruleBody(/body \.gps-clear-btn::after \{([^}]*)\}/);
assert.ok(18 - 2 * px(gpsAfter, 'inset') >= 44, 'gps hit area >= 44');

// Shrine modal buttons and PWA dismiss reach 44px directly.
for (const cls of ['shrine-ema-refresh-btn', 'shrine-ema-del-btn', 'shrine-waka-book-btn']) {
  const body = ruleBody(new RegExp(`body \\.${cls} \\{([^}]*)\\}`));
  assert.ok(px(body, 'min-height') >= 44, `${cls} min-height >= 44`);
}
const dismiss = ruleBody(/\.btn-pwa-install-dismiss \{([^}]*)\}/);
assert.ok(px(dismiss, 'width') >= 44 && px(dismiss, 'height') >= 44, 'pwa dismiss >= 44x44');

// Primary controls already pass; guard against regression.
const ctx = ruleBody(/body \.ctx-btn \{([^}]*)\}/);
assert.ok(px(ctx, 'min-height') >= 44, 'ctx-btn min-height >= 44');
for (const [cls, min] of [['attack-btn', 72], ['dash-btn', 52], ['jump-btn', 58],
  ['pet-atk-btn', 54], ['ougi-btn', 54]]) {
  const body = ruleBody(new RegExp(`\\.${cls} \\{([^}]*)\\}`));
  assert.ok(px(body, 'width') >= min && px(body, 'height') >= min, `${cls} size`);
}

console.log('test-touch-targets PASS');
