#!/usr/bin/env node
// Cycle 706: bag consumables can be quest objectives, but the bag
// showed uses for materials only, so manual use silently regressed
// a quest with no reserve warning (591 left manual use as the
// player's choice). Also the use button had no ghost guard: using
// the last item re-rendered the next item's use button under the
// finger and a double-tap consumed it too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const study = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

// Consumable quest uses + reserve computation in itemState.
assert.ok(study.includes("it.category === 'material' || it.category === 'consumable'"),
  'consumable uses shown');
assert.ok(study.includes('const dipsIntoReserve = questReserved > 0 && it.count <= questReserved;'),
  'reserve dip detection');
assert.ok(study.includes('🔒 퀘스트용 ${questReserved}개 예약 중'),
  'reserve warning line');
assert.ok(study.includes("'정말 퀘스트용 사용'"), 'armed label');

// Handler: ghost guard + two-tap arm only when dipping into reserve.
const i = study.indexOf("querySelectorAll('.btn-item-use')");
assert.ok(i >= 0, 'use handler');
const handler = study.slice(i, i + 1600);
assert.ok(handler.includes('bindQuizOptionGhostGuard(b, hubRenderedAt)'), 'ghost wiring');
assert.ok(handler.includes('if (!ghostGuard(e)) return; // cycle 706'), 'ghost check');
assert.ok(handler.includes('Rpg.getItemCount(b.dataset.iid) <= reservedNow'), 'arm condition');
assert.ok(handler.includes('bagUseArm = { id: b.dataset.iid, at: performance.now() };'), 'arm set');
assert.ok(handler.includes('confirmTapAllowed(bagUseArm.at, performance.now())'), 'dwell');
assert.ok(study.includes('const hubRenderedAt = performance.now();'), 'render timestamp');
assert.ok(study.includes("let bagUseArm = { id: '', at: 0 }; // cycle 706"), 'arm state');
assert.ok(en.includes('"정말 퀘스트용 사용": "Really Use Quest Item"'), 'en armed label');
console.log('test-bag-quest-reserve-use: PASS');
