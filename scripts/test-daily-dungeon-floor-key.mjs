#!/usr/bin/env node
// Cycle 605: daily DUNGEON quest counts distinct floor places
// ("서로 다른 층 N곳"), but floors were stored as bare numbers, so
// floor 1 of Shibuya and floor 1 of Fushimi collapsed into one
// credit. Entries are now "dungeonId:floor" keys; legacy numeric
// entries migrate to "*:floor" (blocks that floor number today).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const storage = new Map();
const localStorageStub = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: (k) => { storage.delete(k); }
};
globalThis.localStorage = localStorageStub;
globalThis.CustomEvent = class CustomEvent {
  constructor(type, init) { this.type = type; this.detail = init ? init.detail : null; }
};
globalThis.window = {
  localStorage: localStorageStub,
  addEventListener() {}, removeEventListener() {}, dispatchEvent() {}
};
for (const f of ['avatar-gear.js', 'study-engine.js']) {
  new Function('window', read(join('game', 'js', f)))(globalThis.window);
}
const Study = globalThis.window.KotobaStudy;
assert.ok(Study && Study.recordCombatProgress, 'study engine mounts');

// Same floor number, different dungeons: two distinct places.
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 1, dungeonId: 'shibuya' }), 1);
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 1, dungeonId: 'fushimi' }), 1,
  'fushimi floor 1 is a different place from shibuya floor 1');
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 1, dungeonId: 'meiji' }), 1);
// Re-entering the same place does not farm.
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 1, dungeonId: 'shibuya' }), 0);
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 1, dungeonId: 'fushimi' }), 0);
// Different floor, same dungeon counts.
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 2, dungeonId: 'shibuya' }), 1);
// Missing/invalid dungeonId defaults to shibuya (already counted).
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 1 }), 0);
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 3, dungeonId: 'BAD ID!' }), 1,
  'invalid id falls back to shibuya floor 3');
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 3, dungeonId: 'shibuya' }), 0);
// Out-of-range floors never count.
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 0, dungeonId: 'sumida' }), 0);
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 21, dungeonId: 'sumida' }), 0);
assert.deepEqual(Study.profile.daily.floors,
  ['shibuya:1', 'fushimi:1', 'meiji:1', 'shibuya:2', 'shibuya:3']);
assert.equal(Study.profile.daily.progress.DUNGEON, 5);

// Legacy numeric entry migrates to a same-day wildcard: that floor
// number stays blocked today, other floors still count per dungeon.
Study.profile.daily.floors = [5, 'dotonbori:5', 'junk', 'sapporo:99', 5];
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 5, dungeonId: 'okinawa' }), 0,
  'legacy numeric floor 5 blocks any dungeon floor 5 today');
assert.deepEqual(Study.profile.daily.floors, ['*:5', 'dotonbori:5'],
  'sanitize migrates legacy, drops junk/out-of-range, dedupes');
assert.equal(Study.recordCombatProgress('DUNGEON', 1, { floor: 6, dungeonId: 'okinawa' }), 1);

console.log('test-daily-dungeon-floor-key: PASS');
