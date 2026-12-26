#!/usr/bin/env node
// Cycle 643: save import partial-failure rollback. A quota error
// mid-apply used to reload into a mixed save (some keys imported,
// some original, some deleted). Now every allowlisted key returns
// to its exact pre-import value, the snapshot must read back
// byte-exact before anything is touched, and only a failed
// rollback falls through to the old reload-into-mixed path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const start = game.indexOf('function saveImportOutcomeDecision(');
const end = game.indexOf('const saveStatus =', start);
assert.ok(start > 0 && end > start, 'apply block bounded');
const block = game.slice(start, end);

const SAVE_KEYS = ['profile', 'profile_bak', 'rpg', 'kotoba-locale',
  'kotoba_mp_v1', 'kotoba_mp_id', 'extra'];
const SAVE_IDENTITY_KEYS = ['kotoba_mp_v1', 'kotoba_mp_id'];

function makeApply(storage, cancels) {
  const factory = new Function('localStorage', 'collectSaveData',
    'SAVE_KEYS', 'SAVE_IDENTITY_KEYS', 'Study', 'window',
    'invalidateSessionSnapshot',
    block + '\nreturn { applySavePayload, saveImportOutcomeDecision };');
  return factory(storage,
    () => ({ app: 'shibuya-kotoba', kind: 'save', version: 1,
      data: { profile: storage.map.get('profile') } }),
    SAVE_KEYS, SAVE_IDENTITY_KEYS,
    { cancelPendingSave: () => cancels.push('study') },
    { KotobaRpg: { cancelPendingSave: () => cancels.push('rpg') } },
    () => cancels.push('session'));
}

function fakeStorage(initial, hook) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      if (hook && hook('set', k, v) === 'throw') throw new Error('quota');
      map.set(k, hook && hook('set', k, v) === 'corrupt' ? v + 'x' : v);
    },
    removeItem: (k) => {
      if (hook && hook('remove', k) === 'throw') throw new Error('quota');
      map.delete(k);
    }
  };
}

const original = {
  profile: '{"xp":1}', profile_bak: '{"xp":0}', rpg: '{"gold":5}',
  'kotoba-locale': 'ko', kotoba_mp_v1: '{"nick":"a"}',
  kotoba_mp_id: 'g-abcd', extra: 'keep-me'
};

// Decision mapping.
{
  const { saveImportOutcomeDecision } = makeApply(fakeStorage({}), []);
  assert.equal(saveImportOutcomeDecision(0, 0), 'applied');
  assert.equal(saveImportOutcomeDecision(2, 0), 'rolled-back');
  assert.equal(saveImportOutcomeDecision(2, 1), 'partial');
}

// Clean success: clean replace, locale/identity preserved when the
// payload carries neither, pending saves cancelled.
{
  const cancels = [];
  const st = fakeStorage({ ...original });
  const { applySavePayload } = makeApply(st, cancels);
  const r = applySavePayload({ data: { profile: '{"xp":9}' } });
  assert.deepEqual(r, { ok: true, failed: 0 });
  assert.equal(st.map.get('profile'), '{"xp":9}');
  assert.equal(st.map.has('profile_bak'), false, 'stale mirror dropped');
  assert.equal(st.map.has('rpg'), false, 'absent key dropped');
  assert.equal(st.map.has('extra'), false);
  assert.equal(st.map.get('kotoba-locale'), 'ko', 'locale preserved');
  assert.equal(st.map.get('kotoba_mp_v1'), '{"nick":"a"}', 'identity preserved');
  assert.deepEqual(cancels, ['session', 'study', 'rpg']);
  assert.ok(JSON.parse(st.map.get('kotoba_pre_import_v1')).data.profile === '{"xp":1}',
    'snapshot holds pre-import profile');
}

// Partial write failure: rpg import throws (quota), rollback value
// fits. Every key returns byte-exact, no reload/cancel needed.
{
  const cancels = [];
  const st = fakeStorage({ ...original }, (op, k, v) =>
    op === 'set' && k === 'rpg' && v === '{"gold":999}' ? 'throw' : null);
  const { applySavePayload } = makeApply(st, cancels);
  const r = applySavePayload({ data: {
    profile: '{"xp":9}', rpg: '{"gold":999}', extra: 'imported',
    kotoba_mp_v1: '{"nick":"b"}'
  } });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'rolled-back');
  assert.equal(r.failed, 1);
  for (const [k, v] of Object.entries(original)) {
    assert.equal(st.map.get(k), v, k + ' restored byte-exact');
  }
  assert.deepEqual(cancels, [], 'pending writes stay valid after rollback');
}

// Silent corruption on write is caught by read-back verify and
// rolled back the same way.
{
  const st = fakeStorage({ ...original }, (op, k, v) =>
    op === 'set' && k === 'profile' && v === '{"xp":9}' ? 'corrupt' : null);
  const { applySavePayload } = makeApply(st, []);
  const r = applySavePayload({ data: { profile: '{"xp":9}' } });
  assert.equal(r.reason, 'rolled-back');
  assert.equal(st.map.get('profile'), '{"xp":1}');
  assert.equal(st.map.get('rpg'), '{"gold":5}', 'deleted key restored');
}

// Rollback itself fails: partial outcome, pending saves cancelled
// so the reload cannot overwrite with stale in-memory state.
{
  const cancels = [];
  let sets = 0;
  const st = fakeStorage({ ...original }, (op, k) => {
    if (op !== 'set' || k === 'kotoba_pre_import_v1') return null;
    sets++;
    // Import profile lands, rpg throws; rollback profile throws too.
    return sets >= 2 ? 'throw' : null;
  });
  const { applySavePayload } = makeApply(st, cancels);
  const r = applySavePayload({ data: {
    profile: '{"xp":9}', rpg: '{"gold":999}'
  } });
  assert.equal(r.reason, 'partial');
  assert.ok(r.rollbackFailed >= 1);
  assert.deepEqual(cancels, ['session', 'study', 'rpg']);
}

// Snapshot write failure aborts before touching any save key.
{
  const st = fakeStorage({ ...original }, (op, k) =>
    op === 'set' && k === 'kotoba_pre_import_v1' ? 'throw' : null);
  const { applySavePayload } = makeApply(st, []);
  const r = applySavePayload({ data: { profile: '{"xp":9}' } });
  assert.equal(r.reason, 'snapshot');
  assert.equal(st.map.get('profile'), '{"xp":1}', 'untouched');
  assert.equal(st.map.get('rpg'), '{"gold":5}', 'untouched');
}

// Snapshot that does not read back byte-exact also aborts.
{
  const st = fakeStorage({ ...original }, (op, k) =>
    op === 'set' && k === 'kotoba_pre_import_v1' ? 'corrupt' : null);
  const { applySavePayload } = makeApply(st, []);
  const r = applySavePayload({ data: { profile: '{"xp":9}' } });
  assert.equal(r.reason, 'snapshot');
  assert.equal(st.map.get('profile'), '{"xp":1}', 'untouched');
}

// Callers handle rolled-back without reloading.
for (const token of [
  "applied.reason === 'rolled-back'",
  '일부 항목을 저장하지 못해 원래 기록으로 되돌렸어요',
  'saveImportOutcomeDecision,'
]) assert.ok(game.includes(token), 'wired: ' + token);
assert.equal((game.match(/applied\.reason === 'rolled-back'/g) || []).length, 2,
  'import and restore both handle rollback');

console.log('test-save-import-rollback: PASS');
