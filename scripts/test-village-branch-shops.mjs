// Cycle 465: branch shop counters in the new village districts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const checks = [
  ['osaka-system.js', 'os_market_shop_kuromon', "cfg: { id: 'os_market_shop'"],
  ['kyoto-system.js', 'ky_wagashi_higashiyama', "cfg: { id: 'ky_wagashi'"],
  ['okinawa-system.js', 'ok_market_shop_heiwa', "cfg: { id: 'ok_market_shop'"],
];
for (const [file, branchId, cfgNeedle] of checks) {
  const src = readFileSync(join(root, 'game/js', file), 'utf8');
  assert.ok(src.includes(`id: '${branchId}'`), `${file} branch ${branchId}`);
  assert.ok(src.includes(cfgNeedle), `${file} branch reuses shop cfg`);
}
console.log('test-village-branch-shops: PASS');
