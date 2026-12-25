// Cycle 459: Kyoto east Higashiyama/Sannenzaka loop district.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/kyoto-system.js'), 'utf8');
assert.ok(src.includes('const PLAY_MAX_X = 56'), 'playable east edge 56');
assert.ok(src.includes('function buildHigashiyamaDistrict'), 'district builder exists');
assert.ok(src.includes('buildHigashiyamaDistrict(group, grad)'), 'district built');
for (const label of ['三年坂 · 東山', '八坂の塔', '히가시야마 산넨자카', '야사카 오층탑']) {
  assert.ok(src.includes(label), `label ${label}`);
}
assert.ok(src.includes('minZ: -32, maxZ: 2'), 'brook collider bridge gap');
assert.ok(src.includes('minZ: 6, maxZ: 38'), 'brook collider south gap');
console.log('test-kyoto-higashiyama-expansion: PASS');
