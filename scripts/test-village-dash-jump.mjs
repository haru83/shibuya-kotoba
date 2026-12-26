// Cycle 455: dash/jump must work in every village and walking road,
// not only world/boss/interior/outskirts/dungeon. The perform gates
// used a hard-coded mode allowlist that excluded custom zone modes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const registry = readFileSync(join(root, 'game/js/zone-registry.js'), 'utf8');

// Helper exists and accepts any playable zone definition.
assert.ok(game.includes('function isMoveActionMode(mode)'), 'isMoveActionMode helper');
assert.ok(game.includes('return !!(def && def.playable);'), 'playable-zone acceptance');
for (const m of ['world', 'boss', 'interior', 'outskirts', 'dungeon']) {
  assert.ok(game.includes(`m === '${m}'`), `legacy mode kept: ${m}`);
}
// Both perform functions use the helper; no hard-coded gate remains.
assert.equal((game.match(/if \(!isMoveActionMode\(\)\) return;/g) || []).length, 3,
  'performJump + performDash + performSlash gates (578)');
assert.ok(!game.includes("state.mode !== 'interior' && state.mode !== 'outskirts' && state.mode !== 'dungeon') return;"),
  'old dash/jump allowlist gate removed');
// Every village/road zone is registered playable, so the helper
// accepts it; overlays are not playable zones.
for (const id of ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo',
  'road_asakusa', 'road_kaido', 'road_okinawa_port', 'road_sapporo_snow']) {
  const at = registry.lastIndexOf(`id: '${id}'`);
  assert.ok(at >= 0, `zone registered: ${id}`);
  assert.ok(/playable:\s*true/.test(registry.slice(at, at + 400)), `zone playable: ${id}`);
}
console.log('test-village-dash-jump: PASS');
