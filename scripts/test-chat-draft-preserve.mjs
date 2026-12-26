#!/usr/bin/env node
// Cycle 721: input-draft audit follow-up (720). The chat input was
// the last memory-only compose surface: a reload/crash ate a
// half-typed line, and switching the near/all scope kept the same
// text in the box, so a line meant for nearby players could be
// sent to everyone with one tap. Each scope must keep its own
// draft, autosaved device-local with a 24h TTL (chat is
// ephemeral), restored on build, parked/restored on scope switch,
// and cleared only for the scope actually sent (quick-chat chips
// never touch the typed draft).
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const core = require(join(root, 'game/js/multiplayer.js'));
const mp = readFileSync(join(root, 'game/js/multiplayer.js'), 'utf8');

// Wiring: key, restore, autosave, scope swap, sent-clear.
for (const wiring of [
  "var CHAT_DRAFT_KEY = 'kotoba_chat_draft_v1';",
  'var chatDrafts = loadChatDrafts();',
  "chatInput.value = chatDrafts[chatScope] || ''; // cycle 721: restored draft",
  "chatInput.addEventListener('input', syncChatDraftFromInput);",
  "chatInput.addEventListener('compositionend', syncChatDraftFromInput);",
  'if (chatInput) chatDrafts[chatScope] = chatInput.value;',
  "if (chatInput) chatInput.value = chatDrafts[chatScope] || '';",
  'saveChatDrafts(); // cycle 721: scope switch keeps both drafts',
  'saveChatDrafts(); // cycle 721: sent draft is spent',
  'saveChatDrafts(); // cycle 721: autosave on every edit',
]) assert.ok(mp.includes(wiring), `wiring: ${wiring}`);
// The sent-clear is gated on the typed text matching, so a
// quick-chat chip send cannot wipe the typed draft.
assert.ok(mp.includes('if (chatInput && chatInput.value === rawText) {'),
  'sent-clear gated on typed text');
// Scope swap parks before switching and restores after.
const swap = mp.slice(mp.indexOf('function setChatScope'));
assert.ok(swap.indexOf('chatDrafts[chatScope] = chatInput.value')
  < swap.indexOf("chatScope = scope === 'all'"), 'park before switch');
assert.ok(swap.indexOf("chatScope = scope === 'all'")
  < swap.indexOf("chatInput.value = chatDrafts[chatScope]"), 'restore after switch');

// The draft key stays device-local (not in the save export).
const validate = readFileSync(join(root, 'scripts/validate-content.mjs'), 'utf8');
assert.ok(validate.includes("'kotoba_chat_draft_v1',"),
  'draft key documented device-local in cycle 627 audit');

// Functional check of the pure record/decision core.
const now = 1_800_000_000_000;
assert.equal(core.chatDraftRecord({ near: '', all: '' }, now), null,
  'empty: no draft');
assert.equal(core.chatDraftRecord({ near: '  ', all: '\n' }, now), null,
  'blank-only: no draft');
assert.equal(core.chatDraftRecord({ near: 'hi' }, NaN), null,
  'bad clock: no draft');
assert.equal(core.chatDraftRecord(null, now), null, 'null drafts: no draft');

const rec = core.chatDraftRecord(
  { near: '近くにいます', all: 'みなさん、こんにちは' }, now);
assert.deepEqual(rec,
  { near: '近くにいます', all: 'みなさん、こんにちは', at: now });
assert.equal(
  core.chatDraftRecord({ near: 'x'.repeat(5000), all: '' }, now).near.length,
  core.maxLengthUnits(core.CHAT_MAX), 'draft capped at input maxLength');
assert.equal(
  core.chatDraftRecord({ near: 7, all: 'hi' }, now).near, '',
  'non-string scope dropped, other scope kept');

assert.deepEqual(core.chatDraftDecision(null, now),
  { action: 'none', drafts: { near: '', all: '' } });
assert.equal(core.chatDraftDecision('{broken', now).action, 'discard');
assert.deepEqual(core.chatDraftDecision(JSON.stringify(rec), now),
  { action: 'restore',
    drafts: { near: '近くにいます', all: 'みなさん、こんにちは' } });
assert.equal(
  core.chatDraftDecision(JSON.stringify(rec),
    now + core.CHAT_DRAFT_TTL_MS + 1).action,
  'discard', 'stale draft discarded (24h TTL)');
assert.equal(
  core.chatDraftDecision(
    JSON.stringify({ ...rec, at: now + core.CHAT_DRAFT_TTL_MS + 1 }), now).action,
  'discard', 'future-dated draft discarded');
assert.equal(
  core.chatDraftDecision(JSON.stringify({ near: ' ', all: '', at: now }), now).action,
  'discard', 'blank stored draft discarded');
assert.equal(
  core.chatDraftDecision(JSON.stringify({ near: 7, all: null, at: now }), now).action,
  'discard', 'wrong-typed stored draft discarded');

console.log('test-chat-draft-preserve: PASS');
