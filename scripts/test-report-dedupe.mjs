#!/usr/bin/env node
// Cycle 636: chat report dedupe. Reporting the same line twice
// pushed duplicates into the 50-entry local report list, evicting
// real reports. mpAddReport dedupes by mid (legacy fallback
// sender+text+ts) and the report button disables after one tap.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const core = require(join(root, 'game/js/multiplayer.js'));
assert.equal(typeof core.addReport, 'function');

const msg = { id: 'peer1', nick: '하루', text: 'こんにちは', scope: 'near', mid: 'm-1', ts: 123 };
let r = core.addReport([], msg, '2026-12-26T00:00:00Z');
assert.equal(r.added, true); assert.equal(r.reports.length, 1);
assert.equal(r.reports[0].mid, 'm-1');
r = core.addReport(r.reports, msg, '2026-12-26T00:01:00Z');
assert.equal(r.added, false, 'same mid not re-added');
assert.equal(r.reports.length, 1);
// Different message from same sender still reports.
r = core.addReport(r.reports, { ...msg, mid: 'm-2', text: 'ありがとう' }, 't');
assert.equal(r.added, true); assert.equal(r.reports.length, 2);
// Legacy line without mid: sender+text+ts dedupe.
const legacy = { id: 'peer2', nick: 'x', text: 'hi', scope: 'all', ts: 9 };
r = core.addReport(r.reports, legacy, 't'); assert.equal(r.added, true);
r = core.addReport(r.reports, legacy, 't'); assert.equal(r.added, false);
r = core.addReport(r.reports, { ...legacy, ts: 10 }, 't');
assert.equal(r.added, true, 'same text at a new time is a new report');
// Cap stays 50.
let list = [];
for (let i = 0; i < 55; i++) list = core.addReport(list, { id: 'p', text: 't' + i, mid: 'm' + i }, 't').reports;
assert.equal(list.length, 50);
assert.equal(list[0].mid, 'm5');
// Garbage input is a no-op.
assert.equal(core.addReport(null, null, 't').added, false);
assert.equal(core.addReport('x', msg, 't').reports.length, 1);

const src = readFileSync(join(root, 'game/js/multiplayer.js'), 'utf8');
assert.ok(src.includes('reportPeer(msg, reportBtn)'), 'button passed');
assert.ok(src.includes('if (btn && btn.disabled) return;'), 'in-flight guard');
assert.ok(src.includes('이미 신고한 메시지예요.'), 'duplicate toast');
console.log('test-report-dedupe: PASS');
