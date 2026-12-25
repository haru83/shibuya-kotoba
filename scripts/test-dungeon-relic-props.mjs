#!/usr/bin/env node
// Cycle 406 (user feedback): dungeon props were single primitives —
// bare cones and dodecahedron "rocks" scattered along the walls.
// Every prop kind is now a multi-part relic assembly (lathe urns,
// reliquary chests, stone lanterns, crystal clusters...), and the
// breakable pots/ore are sealed urns / crystal clusters instanced
// the same way. No kind may fall back to a lone primitive.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dungeonSrc = readFileSync(join(root, 'game', 'js', 'dungeon-system.js'), 'utf8');
const rpgSrc = readFileSync(join(root, 'game', 'js', 'rpg-data.js'), 'utf8');
const window = { THREE: {}, KotobaToon: { getToonGradient: () => null }, ShibuyaAssets: null };
vm.runInNewContext(rpgSrc, { window, console });
vm.runInNewContext(dungeonSrc, { window, console });
const D = window.ShibuyaDungeon;
assert.ok(D && D.propRelicPlan, 'propRelicPlan exported');
const plan = D.propRelicPlan();

assert.deepEqual([...plan.missing], [], 'every PROP_SETS geo has a relic assembly');
assert.ok(plan.totalKinds >= 20, `${plan.totalKinds} prop kinds remodelled`);
assert.ok(plan.minParts >= 4, `thinnest relic still has ${plan.minParts} parts`);
for (const [kind, n] of Object.entries(plan.kinds)) {
  assert.ok(n >= 4, `${kind} has ${n} parts`);
}
assert.ok(plan.potParts >= 5, `sealed urn pot has ${plan.potParts} parts`);
assert.ok(plan.oreParts >= 5, `crystal cluster ore has ${plan.oreParts} parts`);
assert.ok(plan.floorDrawEstimate <= 45,
  `room-prop draw estimate ${plan.floorDrawEstimate} stays bounded`);

// Wiring: instanced assemblies, whole-relic hide, no old GLB rock/pot,
// no single-primitive prop geometry left.
for (const token of ['const PROP_PARTS = {', 'const RELIC_BREAKABLE_PARTS = {',
  'function buildRelicInstances', 'instParts: refs[idx]',
  'for (const part of b.instParts)', "['urn',", "['brazier',", "['stand',"]) {
  assert.ok(dungeonSrc.includes(token), `dungeon-system.js carries ${token}`);
}
for (const gone of ['function propGeometry', 'const PROP_Y', "Assets.mount(isPot ? 'dng_pot'"]) {
  assert.ok(!dungeonSrc.includes(gone), `old primitive path gone: ${gone}`);
}
console.log(`test-dungeon-relic-props PASS (${plan.totalKinds} kinds, ${plan.minParts}-${plan.maxParts} parts each, pot ${plan.potParts}, ore ${plan.oreParts}, draw estimate ${plan.floorDrawEstimate})`);
