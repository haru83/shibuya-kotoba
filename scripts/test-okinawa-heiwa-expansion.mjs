// Cycle 460: Okinawa west Heiwa-dori/Tomari/Naminoue loop district.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/okinawa-system.js'), 'utf8');
assert.ok(src.includes('const PLAY_MIN_X = -56'), 'playable west edge -56');
assert.ok(src.includes('function buildHeiwaDistrict'), 'district builder exists');
assert.ok(src.includes('buildHeiwaDistrict(group, grad)'), 'district built');
for (const label of ['平和通り', '波の上宮', '泊いゆまち', '헤이와도리 시장 골목', '나미노우에 신사', '토마리 어시장']) {
  assert.ok(src.includes(label), `label ${label}`);
}
console.log('test-okinawa-heiwa-expansion: PASS');
