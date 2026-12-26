#!/usr/bin/env node
// Cycle 730: save import/restore must not inherit the previous
// profile's device-local session snapshot. The snapshot is not in
// the export, so an imported low-level profile used to wake up on
// the old session's dungeon floor / village shop with old vitals,
// bypassing elevator and town gates. Applied and partial imports
// invalidate it and latch the writer off so the reload's pagehide
// cannot resurrect it; rolled-back/snapshot aborts keep it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

// Writer latch, functionally: extract the session writer block.
const wStart = game.indexOf('let pendingSessionRestore = null;');
const wEnd = game.indexOf('function loadSessionSnapshot()', wStart);
assert.ok(wStart > 0 && wEnd > wStart, 'session writer block bounded');
const writerBlock = game.slice(wStart, wEnd);
{
  const map = new Map([['kotoba_session_v1', '{"zone":"dungeon","floor":20}']]);
  const storage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k)
  };
  const factory = new Function('localStorage', 'SESSION_KEY', 'deathCtx',
    'buildSessionSnapshot', 'state',
    writerBlock + '\nreturn { saveSessionSnapshot, invalidateSessionSnapshot,'
    + ' pending: () => pendingSessionRestore,'
    + ' setPending: (v) => { pendingSessionRestore = v; } };');
  const api = factory(storage, 'kotoba_session_v1', null,
    () => ({ zone: 'dungeon', floor: 20, savedAt: 1 }), {});
  api.setPending({ zone: 'dungeon', floor: 20 });
  api.invalidateSessionSnapshot();
  assert.equal(map.has('kotoba_session_v1'), false, 'snapshot removed');
  assert.equal(api.pending(), null, 'pending restore dropped');
  // The reload's pagehide/interval writer must not resurrect it.
  api.saveSessionSnapshot();
  api.saveSessionSnapshot();
  assert.equal(map.has('kotoba_session_v1'), false,
    'writer latched off after invalidation');
}

// Apply outcomes: applied + partial invalidate, rolled-back and
// snapshot-abort do not.
const aStart = game.indexOf('function saveImportOutcomeDecision(');
const aEnd = game.indexOf('const saveStatus =', aStart);
assert.ok(aStart > 0 && aEnd > aStart, 'apply block bounded');
const applyBlock = game.slice(aStart, aEnd);
const SAVE_KEYS = ['profile', 'rpg', 'kotoba-locale'];
function makeApply(storage, invalidations) {
  const factory = new Function('localStorage', 'collectSaveData',
    'SAVE_KEYS', 'SAVE_IDENTITY_KEYS', 'Study', 'window',
    'invalidateSessionSnapshot',
    applyBlock + '\nreturn { applySavePayload };');
  return factory(storage,
    () => ({ data: { profile: storage.map.get('profile') } }),
    SAVE_KEYS, [],
    { cancelPendingSave: () => {} },
    { KotobaRpg: { cancelPendingSave: () => {} } },
    () => invalidations.push(1));
}
function fakeStorage(initial, hook) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      if (hook && hook('set', k, v) === 'throw') throw new Error('quota');
      map.set(k, v);
    },
    removeItem: (k) => map.delete(k)
  };
}
const original = { profile: '{"xp":1}', rpg: '{"gold":5}' };
{
  const inv = [];
  const { applySavePayload } = makeApply(fakeStorage({ ...original }), inv);
  assert.equal(applySavePayload({ data: { profile: '{"xp":9}' } }).ok, true);
  assert.equal(inv.length, 1, 'applied import invalidates session');
}
{
  const inv = [];
  const st = fakeStorage({ ...original }, (op, k, v) =>
    op === 'set' && k === 'rpg' && v === '{"gold":999}' ? 'throw' : null);
  const { applySavePayload } = makeApply(st, inv);
  const r = applySavePayload({ data: { profile: '{"xp":9}', rpg: '{"gold":999}' } });
  assert.equal(r.reason, 'rolled-back');
  assert.equal(inv.length, 0, 'rolled-back import keeps current session');
}
{
  const inv = [];
  const st = fakeStorage({ ...original }, (op, k) =>
    op === 'set' && k === 'kotoba_pre_import_v1' ? 'throw' : null);
  const { applySavePayload } = makeApply(st, inv);
  assert.equal(applySavePayload({ data: { profile: '{"xp":9}' } }).reason, 'snapshot');
  assert.equal(inv.length, 0, 'snapshot abort keeps current session');
}
{
  const inv = [];
  let sets = 0;
  const st = fakeStorage({ ...original }, (op, k) => {
    if (op !== 'set' || k === 'kotoba_pre_import_v1') return null;
    sets++;
    return sets >= 2 ? 'throw' : null;
  });
  const { applySavePayload } = makeApply(st, inv);
  const r = applySavePayload({ data: { profile: '{"xp":9}', rpg: '{"gold":999}' } });
  assert.equal(r.reason, 'partial');
  assert.equal(inv.length, 1, 'partial import invalidates session');
}

// Wiring: pagehide/interval still route through the latched writer,
// and both reload callers go through applySavePayload.
for (const token of [
  "window.addEventListener('pagehide', saveSessionSnapshot)",
  'setInterval(saveSessionSnapshot, 5000)',
  'if (sessionSnapshotInvalidated || deathCtx) return;'
]) assert.ok(game.includes(token), 'wired: ' + token);
assert.equal((game.match(/invalidateSessionSnapshot\(\);/g) || []).length, 2,
  'exactly applied + partial invalidate');

console.log('test-save-import-session-invalidate: PASS');
