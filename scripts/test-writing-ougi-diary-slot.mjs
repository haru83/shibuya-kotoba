#!/usr/bin/env node
// Cycle 606: writing ougi must not claim a diary reward slot on top
// of the chant slot unleashOugiAttack pays. saveWritingEntry with
// skipReward records the entry/count only; the normal diary path
// still claims exactly one diary slot.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const storage = new Map();
const ls = { getItem:(k)=>storage.get(k)??null, setItem:(k,v)=>storage.set(k,String(v)), removeItem:(k)=>storage.delete(k) };
globalThis.localStorage = ls;
globalThis.CustomEvent = class { constructor(t,i){this.type=t;this.detail=i?.detail;} };
globalThis.window = { localStorage: ls, addEventListener(){}, removeEventListener(){}, dispatchEvent(){} };
for (const f of ['avatar-gear.js','study-engine.js'])
  new Function('window', read(join('game','js',f)))(globalThis.window);
const Study = globalThis.window.KotobaStudy;
assert.ok(Study?.saveWritingEntry, 'study engine mounts');
const text = 'きょうは ともだちと こうえんで あそびました。とても たのしかったです。';
const before = Study.getWritingGuide();
const r1 = Study.saveWritingEntry('文章奥義 작문', text, { skipReward: true });
assert.equal(r1.review.valid, true, 'writing valid');
assert.equal(r1.reward, null, 'ougi writing pays no diary reward');
const after = Study.getWritingGuide();
assert.equal(after.total, before.total + 1, 'entry count recorded');
assert.equal(after.stored, before.stored + 1, 'entry stored');
assert.equal(after.fullUsed, before.fullUsed, 'diary slot not claimed');
assert.equal(after.fullLeft, before.fullLeft, 'diary full rewards preserved');
// Normal diary submission still claims one slot and pays.
const r2 = Study.saveWritingEntry('오늘의 일기', text);
assert.ok(r2.reward, 'diary reward paid');
assert.equal(Study.getWritingGuide().fullUsed, after.fullUsed + 1, 'diary slot claimed once');
// Game wiring: guard before recording + skipReward passed.
const game = read('game/js/game.js');
assert.match(game, /saveWritingEntry\('文章奥義 작문', text, \{ skipReward: true \}\)/);
assert.match(game, /state\.dead \|\| !isOugiCombatMode\(state\.mode\)\) \{ ougiModal\.classList\.add\('hidden'\); return; \}\n\s+const mult/);
console.log('test-writing-ougi-diary-slot: PASS');
