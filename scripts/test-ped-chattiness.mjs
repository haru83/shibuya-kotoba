// Cycle 435: pedestrians speak intermittently, not on every pass.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

for (const v of ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo']) {
  const src = read(`game/js/${v}-system.js`);
  assert.ok(src.includes('activeBubbles.length >= 1'), `${v} one bubble at a time`);
  assert.ok(src.includes('Math.random() < 0.45'), `${v} speak probability`);
  assert.ok(src.includes('p.bubbleCd = 18 + Math.random() * 12.0;'), `${v} long cooldown`);
  assert.ok(!src.includes('p.bubbleCd = 7.5'), `${v} old short cooldown gone`);
}
const props = read('game/js/shibuya-props.js');
assert.ok(props.includes('while (activeBubbles.length >= 2)'), 'shibuya cap 2');
assert.ok(props.includes('Math.random() < 0.4'), 'shibuya speak probability');
assert.ok(props.includes('p.chatCd = 28.0;'), 'shibuya long cooldown');
assert.ok(!props.includes('p.chatCd = 13.0;'), 'shibuya old cooldown gone');

for (const f of ['game/js/roads-system.js', 'game/js/outskirts-system.js']) {
  const src = read(f);
  assert.ok(src.includes('talkT: 0'), `${f} talk window state`);
  assert.ok(src.includes('talkT = 4.5;'), `${f} talk window length`);
  assert.ok(src.includes('bubbleCd = 18 + ('), `${f} long silence between windows`);
  assert.ok(src.includes('slice(0, 2)'), `${f} at most two bubbles`);
}
const interior = read('game/js/interior-system.js');
assert.ok(interior.includes('const period = 24 + (count - 1) * 12;'), 'guest period doubled');
console.log('test-ped-chattiness: PASS');
