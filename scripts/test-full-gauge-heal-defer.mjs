#!/usr/bin/env node
// Cycle 597: full-gauge heal opportunities must not be consumed.
// Talking to an NPC at full HP burned the once-a-day dialogue heal,
// and touching the rest-floor spring at full HP/SP burned its single
// use. Both are now deferred until a gauge actually has room; the
// campfire (unlimited) stops claiming a 100% heal at full gauges.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const engine = read('game/js/study-engine.js');
const game = read('game/js/game.js');

// --- Behaviour: extracted addNpcAffinity with stubs ---
const start = engine.indexOf('function addNpcAffinity(shopId, pts, opts)');
const end = engine.indexOf('// --- SHOP GUIDE READ MODEL', start);
assert.ok(start >= 0 && end > start, 'addNpcAffinity segment found');
const fnSrc = engine.slice(start, end);
const make = new Function(`
  const profile = { npcAffinity: {} };
  const AFFINITY_THRESHOLDS = [5, 15, 30, 50];
  function affinityLevel(pts) { let lv = 0; for (const t of AFFINITY_THRESHOLDS) if (pts >= t) lv++; return lv; }
  function affinityEntry(shopId) {
    if (!profile.npcAffinity[shopId]) profile.npcAffinity[shopId] = { pts: 0, talks: 0, lastTalkDay: '', healDay: '', rewardedLevel: 0 };
    return profile.npcAffinity[shopId];
  }
  function getNpcAffinity(shopId) {
    const e = profile.npcAffinity[shopId] || { pts: 0 };
    const level = affinityLevel(e.pts || 0);
    return { ...e, level, title: 't', healPct: level >= 3 ? 0.5 : 0.3 };
  }
  function toDateStr() { return '2026-12-26'; }
  function saveProfile() {}
  function awardReward() {}
  const window = { dispatchEvent() {} };
  class CustomEvent { constructor(type, init) { this.type = type; this.detail = init.detail; } }
  ${fnSrc}
  return { addNpcAffinity, profile };
`);

// Full gauges: heal deferred, talk pts still count, healDay untouched.
{
  const { addNpcAffinity, profile } = make();
  const r = addNpcAffinity('ramen', 2, { dailyTalk: true, healWanted: false });
  assert.equal(r.healAvailable, false, 'no heal applied at full gauges');
  assert.equal(r.healDeferred, true, 'heal reported deferred');
  assert.equal(r.counted, true, 'talk pts still count');
  assert.equal(profile.npcAffinity.ramen.healDay, '', 'healDay not consumed');
  // Later the same day, hurt: the preserved heal is still available.
  const r2 = addNpcAffinity('ramen', 2, { dailyTalk: true, healWanted: true });
  assert.equal(r2.healAvailable, true, 'preserved heal available later same day');
  assert.equal(r2.healDeferred, false);
  assert.equal(profile.npcAffinity.ramen.healDay, '2026-12-26', 'heal consumed when used');
  // Third talk: gone for today.
  const r3 = addNpcAffinity('ramen', 2, { dailyTalk: true, healWanted: true });
  assert.equal(r3.healAvailable, false, 'once a day after real use');
  assert.equal(r3.healDeferred, false, 'not deferred once spent');
}
// Legacy callers without healWanted keep the old consume behaviour.
{
  const { addNpcAffinity, profile } = make();
  const r = addNpcAffinity('pharmacy', 2, { dailyTalk: true });
  assert.equal(r.healAvailable, true, 'legacy heal still granted');
  assert.equal(profile.npcAffinity.pharmacy.healDay, '2026-12-26');
}

// --- Wiring: game passes healWanted based on gauges + Lv.4 SP ---
assert.ok(game.includes('const healWanted = state.hp < state.maxHp'),
  'dialogue heal wanted computed from HP');
assert.ok(game.includes('preAff.level >= 4 && state.sp < state.maxSp'),
  'Lv.4 SP refill counts as wanted');
assert.ok(game.includes('{ dailyTalk: true, healWanted }'), 'healWanted passed through');
assert.ok(game.includes('aff.healDeferred'), 'deferred toast branch present');

// --- Spring: full-gauge guard returns before markHealUsed ---
const spring = game.slice(game.indexOf("if (it.kind === 'dungeon_heal')"),
  game.indexOf("if (it.kind === 'dungeon_stairs_up')"));
assert.ok(spring.includes('state.hp >= state.maxHp && state.sp >= state.maxSp'),
  'spring full-gauge guard present');
assert.ok(spring.indexOf('이미 가득해요') < spring.indexOf('markHealUsed'),
  'spring guard runs before consuming the spring');
assert.ok(spring.includes('휴식의 샘은 필요할 때 쓰세요'), 'spring preserved toast');

// --- Campfire: no fake 100% heal claim at full gauges ---
const camp = game.slice(game.indexOf("it.portal.id === 'outskirts_camp'"),
  game.indexOf("if (it.kind === 'dungeon_heal')"));
assert.ok(camp.includes('모닥불 휴식은 필요할 때 하세요'), 'campfire full-gauge toast');
assert.ok(camp.indexOf('이미 가득해요') < camp.indexOf('healPlayer(state.maxHp, state.maxSp)'),
  'campfire guard before heal');

console.log('test-full-gauge-heal-defer: OK');
