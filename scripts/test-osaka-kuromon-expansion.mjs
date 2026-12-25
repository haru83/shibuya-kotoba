// Cycle 458: Osaka west Kuromon/Hozenji/Sankaku loop district.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/osaka-system.js'), 'utf8');
assert.ok(src.includes('const PLAY_MIN_X = -56'), 'playable west edge -56');
assert.ok(src.includes('function buildKuromonDistrict'), 'district builder exists');
assert.ok(src.includes('buildKuromonDistrict(group, grad)'), 'district built');
for (const label of ['くろもん市場', '法善寺横丁', '三角公園']) {
  assert.ok(src.includes(label), `sign ${label}`);
}
for (const label of ['구로몬 시장 골목', '호젠지 요코초', '아메리카무라 삼각공원']) {
  assert.ok(src.includes(label), `minimap landmark ${label}`);
}
assert.ok(src.includes('minX: -70, maxX: -46.0'), 'canal collider west bridge gap');
assert.ok(src.includes('minX: -36.0, maxX: -5.3'), 'canal collider east of west bridge');
const pedRoutes = (src.match(/ax: -\d+\.\d, az:/g) || []).length;
assert.ok(pedRoutes >= 4, `west ped routes >= 4 (got ${pedRoutes})`);
console.log('test-osaka-kuromon-expansion: PASS');
