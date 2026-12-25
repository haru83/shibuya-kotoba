// Cycle 419: golden gather node celebration VFX + sound wiring.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const out = readFileSync(join(root, 'game/js/outskirts-system.js'), 'utf8');

const m = game.match(/\/\*GOLDEN-GATHER-VFX-CORE-START\*\/([\s\S]*?)\/\*GOLDEN-GATHER-VFX-CORE-END\*\//);
assert.ok(m, 'goldenGatherVfxPlan core present');
const plan = new Function(m[1] + '\nreturn goldenGatherVfxPlan;')();
assert.equal(plan(false, 3).show, false, 'normal gather stays quiet');
assert.equal(plan(undefined, 1).show, false);
const decayed = plan(true, 1), triple = plan(true, 3);
assert.ok(decayed.show && decayed.arrowRain, 'decayed golden still celebrates');
assert.ok(triple.circleSize > decayed.circleSize && triple.bursts > decayed.bursts,
  'triple harvest celebrates bigger');

const a = audio.match(/\/\*GOLDEN-GATHER-CORE-START\*\/([\s\S]*?)\/\*GOLDEN-GATHER-CORE-END\*\//);
assert.ok(a, 'goldenGatherPlan core present');
const splan = new Function(a[1] + '\nreturn goldenGatherPlan;')();
assert.ok(splan(3).notes > splan(1).notes && splan(3).claps > splan(1).claps);
assert.ok(splan(1).claps >= 6, 'even decayed golden gets applause');

for (const token of [
  'function goldenGatherSound(qty)', 'goldenGather: goldenGatherSound',
  '_goldenGatherPlan: goldenGatherPlan'
]) assert.ok(audio.includes(token), `audio token: ${token}`);

for (const token of [
  'function spawnGoldenGatherVfx(golden, qty, nx, nz)',
  "spawnMomentVfx(plan, 'golden-gather')",
  'if (Sound.goldenGather) Sound.goldenGather(qty); else Sound.levelUp();',
  'onGather: (item, nx, nz, qty, golden) => {'
]) assert.ok(game.includes(token), `game token: ${token}`);
assert.equal(game.split('spawnGoldenGatherVfx(golden, qty, nx, nz);').length - 1, 2,
  'both manual and auto gather paths wired');

assert.ok(out.includes('callbacks.onGather(node.item, node.homeX, node.homeZ, gatherQty, wasGolden);'),
  'outskirts passes golden flag');
assert.ok(out.includes('if (!wasGolden) window.KotobaSound.reward();'),
  'plain blip skipped for golden');
console.log('test-golden-gather-vfx: PASS');
