// Cycle 420: dungeon room-clear celebration VFX + sound wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*ROOM-CLEAR-VFX-CORE-START\*\/([\s\S]*?)\/\*ROOM-CLEAR-VFX-CORE-END\*\//);
assert.ok(m, 'roomClearVfxPlan core present');
const plan = new Function(m[1] + '\nreturn roomClearVfxPlan;')();
assert.equal(plan(0, 5).show, false, 'empty room stays quiet');
assert.equal(plan(1, 15).show, false, 'single mob is not a pack clear');
assert.equal(plan(undefined, undefined).show, false);
const pair = plan(2, 3), pack = plan(3, 3), deep = plan(2, 12);
assert.ok(pair.show && !pair.arrowRain && pair.bursts === 2, 'pair clear celebrates modestly');
assert.ok(pack.grand && pack.arrowRain && pack.bursts === 3, '3+ pack is grand');
assert.ok(deep.grand && deep.arrowRain, 'deep floor pair is grand');
assert.ok(pack.circleSize > pair.circleSize && pack.roseSize > pair.roseSize);

const a = audio.match(/\/\*ROOM-CLEAR-CORE-START\*\/([\s\S]*?)\/\*ROOM-CLEAR-CORE-END\*\//);
assert.ok(a, 'roomClearPlan core present');
const splan = new Function(a[1] + '\nreturn roomClearPlan;')();
assert.ok(splan(3, 3).claps > splan(2, 3).claps && splan(2, 12).grand);
assert.ok(splan(2, 3).claps >= 8, 'even a pair clear gets applause');

for (const token of [
  'function roomClearSound(mobCount, floor)', 'roomClear: roomClearSound',
  '_roomClearPlan: roomClearPlan'
]) assert.ok(audio.includes(token), `audio token: ${token}`);

for (const token of [
  'function spawnRoomClearVfx(mobCount, floor)',
  "spawnMomentVfx(plan, 'room-clear')",
  'if (Sound.roomClear) Sound.roomClear(mobCount, floor); else Sound.reward();',
  'spawnRoomClearVfx(mobCount, floor);'
]) assert.ok(game.includes(token), `game token: ${token}`);
assert.ok(!game.includes('Sound.reward();\n    showToast(`방 정리 완료!'),
  'generic blip replaced on room clear');
assert.ok(en.includes('"방 정리 완료!": "Room cleared!"'), 'en floating label');
console.log('test-room-clear-vfx: PASS');
