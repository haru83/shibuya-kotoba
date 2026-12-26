#!/usr/bin/env node
// Cycle 627: the ema nickname (kotoba_ema_nick_v1) travels with the
// save export. It was the last identity key missing from the cycle
// 201/593 allowlist, so a device transfer reset the fallback ema
// nickname (used when no multiplayer nickname is set) to the
// default. Also audits every kotoba_* storage key in game/js:
// each must be allowlisted or a documented device-local exclusion,
// so a future key cannot silently fall out of the transfer again.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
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

assert.ok(api.SAVE_KEYS.includes('kotoba_ema_nick_v1'), 'allowlisted');
assert.ok(api.SAVE_EXPORT_KEYS.includes('kotoba_ema_nick_v1'), 'exported');
assert.ok(api.SAVE_IDENTITY_KEYS.includes('kotoba_ema_nick_v1'), 'identity set');

const payload = {
  app: 'shibuya-kotoba', kind: 'save', version: 1,
  exportedAt: new Date().toISOString(),
  data: {
    kotoba_shibuya_profile_v1: JSON.stringify({ xp: 10, level: 2, fsrsDeck: {} }),
    kotoba_ema_nick_v1: '하루'
  }
};
assert.ok(api.validateSavePayload(payload), 'valid ema nickname accepted');
for (const good of ['참배객', 'Haru 83', '🐻곰돌이', 'a'.repeat(96)]) {
  const p = JSON.parse(JSON.stringify(payload));
  p.data.kotoba_ema_nick_v1 = good;
  assert.ok(api.validateSavePayload(p), 'good nickname accepted: ' + good);
}
// Tampered nicknames are rejected: markup, control/bidi, empty,
// overlong. (Read-back sanitizes too; this is the import gate.)
for (const bad of ['', '<script>', 'a"b', "a'b", 'a`b', 'a\\b',
  'a\u202eb', 'a\u0007b', 'a'.repeat(97)]) {
  const p = JSON.parse(JSON.stringify(payload));
  p.data.kotoba_ema_nick_v1 = bad;
  assert.equal(api.validateSavePayload(p), null,
    'bad ema nickname rejected: ' + JSON.stringify(bad));
}

// Key audit: every kotoba_* key literal in game/js is either in
// SAVE_KEYS or a documented device-local exclusion.
const DEVICE_LOCAL = new Set([
  'kotoba_board_answer_drafts_v1', // compose drafts stay on device
  'kotoba_board_draft_v1',
  'kotoba_chat_draft_v1', // cycle 721 per-scope chat drafts stay on device
  'kotoba_custom_word_draft_v1', // cycle 720 custom-word compose draft stays on device
  'kotoba_diary_comment_drafts_v1',
  'kotoba_diary_draft_v1',
  'kotoba_ema_draft_v1', // cycle 717 wish compose draft stays on device
  'kotoba_ema_rate_v1', // import must not reset the rate limit
  'kotoba_last_export_v1', // imported save must not claim a backup
  'kotoba_mp_reports_v1', // holds other players' chat text
  'kotoba_pre_import_v1', // recovery snapshot itself
  'kotoba_session_v1', // session position
  'kotoba_write_intents_v1', // pending-write journal (delete tokens)
]);
const seen = new Set();
for (const file of readdirSync(join(root, 'game/js'))) {
  if (!file.endsWith('.js')) continue;
  const src = readFileSync(join(root, 'game/js', file), 'utf8');
  for (const m of src.matchAll(/'(kotoba_[a-z0-9_]+)'/g)) seen.add(m[1]);
}
assert.ok(seen.size > 30, 'audit found storage keys: ' + seen.size);
for (const key of seen) {
  assert.ok(api.SAVE_KEYS.includes(key) || DEVICE_LOCAL.has(key),
    'storage key neither exported nor documented device-local: ' + key);
}
for (const key of DEVICE_LOCAL) {
  assert.ok(!api.SAVE_KEYS.includes(key), 'device-local key leaked: ' + key);
}

console.log('test-save-ema-nick: PASS');
