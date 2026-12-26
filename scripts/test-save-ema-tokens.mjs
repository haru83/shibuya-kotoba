#!/usr/bin/env node
// Cycle 593: shared ema (wish plaque) delete tokens travel with the
// save export. They were added in cycle 306, after the cycle 201
// save allowlist, so a device transfer silently lost the ability
// to delete your own ema. Rate-limit state stays device-local.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const block = game.slice(game.indexOf('const SAVE_KEYS = ['),
  game.indexOf('function collectSaveData'));
const validateFn = game.slice(game.indexOf('function validateSavePayload'),
  game.indexOf('function summarizeSavePayload'));
assert.ok(block && validateFn, 'save block markers');

const api = new Function(
  'const SAVE_MAX_BYTES = 2 * 1024 * 1024;\n' + block + validateFn
  + '\nreturn { SAVE_KEYS, SAVE_EXPORT_KEYS, SAVE_IDENTITY_KEYS, validateSavePayload };'
)();

assert.ok(api.SAVE_KEYS.includes('kotoba_ema_tokens_v1'), 'allowlisted');
assert.ok(api.SAVE_EXPORT_KEYS.includes('kotoba_ema_tokens_v1'), 'exported');
assert.ok(api.SAVE_IDENTITY_KEYS.includes('kotoba_ema_tokens_v1'), 'identity set');
assert.ok(!api.SAVE_KEYS.includes('kotoba_ema_rate_v1'), 'rate state stays local');

const uuid = '123e4567-e89b-42d3-a456-426614174000';
const token = 'a'.repeat(48);
const payload = {
  app: 'shibuya-kotoba', kind: 'save', version: 1,
  exportedAt: new Date().toISOString(),
  data: {
    kotoba_shibuya_profile_v1: JSON.stringify({ xp: 10, level: 2, fsrsDeck: {} }),
    kotoba_ema_tokens_v1: JSON.stringify({ [uuid]: token })
  }
};
assert.ok(api.validateSavePayload(payload), 'valid ema token map accepted');

// Tampered token maps are rejected like the other delete credentials.
for (const bad of [
  { 'not-a-uuid': token },
  { [uuid]: 'short' },
  { [uuid]: 'z'.repeat(48) },
  { [uuid]: 123 }
]) {
  const p = JSON.parse(JSON.stringify(payload));
  p.data.kotoba_ema_tokens_v1 = JSON.stringify(bad);
  assert.equal(api.validateSavePayload(p), null, 'bad ema token map rejected');
}

console.log('test-save-ema-tokens: PASS');
