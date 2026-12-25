#!/usr/bin/env node
// Cycle 384: Polyfork GLB props in every shop interior.
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game', 'js', 'interior-system.js'), 'utf8');
const window = { THREE: {}, KotobaToon: {} };
vm.runInNewContext(src, { window, console });
const I = window.ShibuyaInteriors;
assert.equal(typeof I.interiorPolyforkPlan, 'function', 'interiorPolyforkPlan exported');

const shops = Object.keys(I.INDOOR_LAYOUTS);
assert.equal(shops.length, 15, '15 shops');
assert.equal(I.interiorPolyforkPlan('shop_unknown').length, 0, 'unknown shop -> no props');
assert.equal(I.interiorPolyforkPlan(null).length, 0, 'null shop -> no props');

const credits = readFileSync(join(root, 'game', 'assets', 'models', 'POLYFORK-CREDITS.md'), 'utf8');
let totalMounts = 0;
for (const shop of shops) {
  const plan = I.interiorPolyforkPlan(shop);
  assert.equal(plan.length, 2, `${shop} has 2 corner props`);
  totalMounts += plan.length;
  const draws = plan.reduce((s, m) => s + m.prims, 0);
  assert.ok(draws <= 8, `${shop} GLB draws ${draws} <= 8 (interior budget)`);
  const layout = I.INDOOR_LAYOUTS[shop];
  const anchors = [layout.board, layout.display, layout.seat, [0, 5.5],
    ...(I.INDOOR_GUESTS[shop] || []).map((g) => [g.ix, g.iz])];
  for (const m of plan) {
    // Inside the 18x14 room, clear of walls.
    assert.ok(Math.abs(m.x) <= 8.3 && m.z >= -6.3 && m.z <= 6.3, `${shop} ${m.file} in room`);
    // Clear of board/display/seat/exit/guests.
    for (const [ax, az] of anchors) {
      assert.ok(Math.hypot(m.x - ax, m.z - az) >= 1.6,
        `${shop} ${m.file} clear of anchor ${ax},${az}`);
    }
    // Not inside an existing layout collider (expanded by prop radius).
    for (const [cx, cz, w, d] of layout.colliders) {
      assert.ok(Math.abs(m.x - cx) >= w / 2 + 0.5 || Math.abs(m.z - cz) >= d / 2 + 0.5,
        `${shop} ${m.file} outside collider ${cx},${cz}`);
    }
    // GLB on disk with the declared size; credit recorded.
    const glb = join(root, 'game', 'assets', 'models', `${m.file}.glb`);
    assert.ok(existsSync(glb), `${m.file}.glb exists`);
    const def = I.POLYFORK_INTERIOR_DEFS[m.key];
    assert.equal(statSync(glb).size, def.bytes, `${m.file}.glb bytes match def`);
    assert.ok(credits.includes(m.src), `credit for ${m.src}`);
    if (m.collider) {
      assert.equal(m.collider.cx, m.x, `${shop} collider centered`);
      assert.ok(m.collider.w > 0 && m.collider.d > 0, `${shop} collider sized`);
    }
  }
  // The two props sit in opposite corners.
  assert.ok(plan[0].x * plan[1].x < 0, `${shop} props in opposite corners`);
}
assert.equal(totalMounts, 30, '30 interior Polyfork mounts');

// Wiring: buildInterior mounts the plan after layout colliders.
assert.ok(src.includes('buildPolyforkInteriorProps(interiorGroup, shop.id)'),
  'buildInterior wiring');
assert.ok(src.includes('indoorColliders.push(m.collider)'), 'collider append wiring');

console.log('test-interior-polyfork: PASS (15 shops, 30 mounts, draws/shop <=8)');
