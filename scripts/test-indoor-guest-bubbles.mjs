#!/usr/bin/env node
// Cycle 382: G2 indoor ambient-guest speech bubbles.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
const window = { THREE: {}, KotobaToon: {} };
vm.runInNewContext(src, { window, console });
const I = window.ShibuyaInteriors;
assert.ok(I.INDOOR_GUEST_LINES, 'INDOOR_GUEST_LINES exported');
assert.equal(typeof I.guestBubbleDecision, 'function', 'guestBubbleDecision exported');

// English pack for the Korean bubble lines.
const enWindow = {};
vm.runInNewContext(readFileSync(join(root, 'game', 'js', 'locales', 'en.js'), 'utf8'),
  { window: enWindow, console });
const en = enWindow.KotobaLocales.en;
assert.ok(en, 'en pack loaded');

const guestShops = Object.keys(I.INDOOR_GUESTS);
assert.equal(guestShops.length, 11, '11 shops have ambient guests');
const seenJp = new Set();
const seenKo = new Set();
let lineTotal = 0;
for (const shop of guestShops) {
  const lines = I.INDOOR_GUEST_LINES[shop] || [];
  assert.equal(lines.length, 3, `${shop} has 3 guest lines`);
  for (const line of lines) {
    lineTotal++;
    assert.ok(/[ぁ-んァ-ヶ一-龯]/.test(line.jp), `${shop} jp line: ${line.jp}`);
    assert.ok(/[가-힣]/.test(line.ko), `${shop} ko line: ${line.ko}`);
    assert.ok(!seenJp.has(line.jp), `duplicate jp line: ${line.jp}`);
    assert.ok(!seenKo.has(line.ko), `duplicate ko line: ${line.ko}`);
    seenJp.add(line.jp);
    seenKo.add(line.ko);
    assert.ok(en[line.ko] && !/[가-힣]/.test(en[line.ko]),
      `en translation for: ${line.ko}`);
  }
}
assert.equal(lineTotal, 33, '33 guest lines total');

// Schedule: at most one guest visible at any sampled time, for
// every guest count that occurs indoors (1..3), near the player.
for (const count of [1, 2, 3]) {
  for (let t = 0; t < 120; t += 0.1) {
    let visible = 0;
    for (let idx = 0; idx < count; idx++) {
      const d = I.guestBubbleDecision({
        time: t, guestIndex: idx, guestCount: count, distance: 3, lineCount: 3
      });
      if (d.visible) visible++;
      assert.ok(d.lineIndex >= 0 && d.lineIndex < 3, 'lineIndex in range');
    }
    assert.ok(visible <= 1, `count=${count} t=${t.toFixed(1)} visible=${visible}`);
  }
  // Someone does speak during each period, starting soon after entry.
  const first = I.guestBubbleDecision({
    time: 1.1, guestIndex: 0, guestCount: count, distance: 3, lineCount: 3
  });
  assert.ok(first.visible, `count=${count} first guest speaks at t=1.1`);
}

// Distance gate: far guests stay silent.
assert.equal(I.guestBubbleDecision({
  time: 1.1, guestIndex: 0, guestCount: 1, distance: 9, lineCount: 3
}).visible, false, 'far guest silent');

// Line rotation: the same guest cycles through all three lines.
const rotated = new Set();
for (let round = 0; round < 3; round++) {
  const d = I.guestBubbleDecision({
    time: 1.1 + round * 24, guestIndex: 0, guestCount: 1, distance: 3, lineCount: 3 // cycle 435 period
  });
  assert.ok(d.visible, `round ${round} visible`);
  rotated.add(d.lineIndex);
}
assert.equal(rotated.size, 3, 'all three lines rotate in');

// Wiring: bubble element created per guest, positioned in
// updateInterior, hidden with labels, no voice/listen button.
for (const token of ['indoor-guest-bubble', 'guestBubbleDecision({',
  'g.bubbleEl.style.display', 'annotateKanjiHtml(line.jp']) {
  assert.ok(src.includes(token), `interior wiring: ${token}`);
}
assert.ok(!src.includes("bubbleEl.className = 'ped-chat-bubble has-listen'"),
  'guest bubbles have no listen button');

console.log('test-indoor-guest-bubbles: PASS (11 shops, 33 lines, one speaker at a time, en complete)');
