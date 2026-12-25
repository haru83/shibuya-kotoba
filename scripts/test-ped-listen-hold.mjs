// Cycle 434: road/visitor bubble ruby yomigana + village ped listen
// hold (ped stops facing the player, bubble stays until voice ends).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

// 1. Roads + outskirts: every ped/visitor line carries a reading and
// the bubble renders ruby, like village ped bubbles.
for (const [file, minLines] of [['game/js/roads-system.js', 16], ['game/js/outskirts-system.js', 8]]) {
  const src = read(file);
  assert.ok(src.includes('function buildRubyText(text, reading)'), `${file} ruby helper`);
  assert.ok(src.includes('buildRubyText(line.jp, line.pronunciation)'), `${file} bubble ruby`);
  assert.ok(!src.includes('<div class="ped-jp">${line.jp}</div>'), `${file} no plain-kanji bubble`);
  const lines = [...src.matchAll(/\{ jp: '([^']+)', pronunciation: '([^']+)', ko:/g)];
  assert.ok(lines.length >= minLines, `${file} readings ${lines.length} >= ${minLines}`);
  for (const [, jp, pron] of lines) {
    assert.ok(!/[一-鿿]/.test(pron), `${file} reading is kana: ${jp} -> ${pron}`);
  }
}

// 2. Village systems + Shibuya: listen holds bubble + ped.
const villages = ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo'];
for (const v of villages) {
  const src = read(`game/js/${v}-system.js`);
  for (const token of [
    'entry.hold = true;',
    'listenHold = true;',
    'listenHold = false;',
    'playVoice(line.audio || null, line.jp, release, 2)',
    'if (!p.listenHold) p.t +=',
    'if (p.listenHold && player) p.yaw = Math.atan2(player.x - p.x, player.z - p.z);',
    'const sw = p.listenHold ? 0 :',
    'if ((b.life <= 0 && !b.hold) || (labelsHidden && !b.hold))',
    'if (b.holdT > 20)'
  ]) assert.ok(src.includes(token), `${v} token: ${token}`);
  assert.ok(!src.includes('playVoice(line.audio || null, line.jp, null, 2)'),
    `${v} no fire-and-forget ped voice`);
}
const props = read('game/js/shibuya-props.js');
for (const token of [
  'function showSpeechBubble(targetObj, line, offsetY, isCat, owner)',
  'showSpeechBubble(p.group, line, 2.25, false, p);',
  'if (owner) owner.listenHold = true;',
  'playVoice(line.audio || null, line.jp, release, 2)',
  'if (distPlayer > 2.2 && p.reactTimer <= 0 && !p.listenHold)',
  'if ((ab.timer <= 0 && !ab.hold)',
  'if (ab.holdT > 20)',
  'activeBubbles.findIndex((b) => !b.hold)'
]) assert.ok(props.includes(token), `shibuya-props token: ${token}`);

console.log('test-ped-listen-hold: PASS');
