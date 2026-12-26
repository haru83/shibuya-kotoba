#!/usr/bin/env node
// Cycle 583: on road zones the quest pill only named the destination
// town ("교토에서 진행") with no direction, though roads run up to
// 112m with 2-5 exits. Roads now expose getQuestGate(roadId, town)
// next-hop gates mirroring the portal pads, and the pill shows
// arrow + gate label + distance like villages do.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');
const roads = read('game/js/roads-system.js');
const game = read('game/js/game.js');
const en = read('game/js/locales/en.js');

// Gate table: every road x every destination resolves a next hop
// whose coordinates match a registered portal pad in the same file.
const gates = {
  road_asakusa: { asakusa: [0, -50.5], fallback: [0, 50.5] },
  road_kaido: { kyoto: [0, -50.5], osaka: [-49.5, 0], okinawa: [-43.5, 34], sapporo: [43.5, -18], fallback: [0, 50.5] },
  road_okinawa_port: { okinawa: [0, -43.2], osaka: [-10, 47.5], fallback: [10, 47.5] },
  road_sapporo_snow: { sapporo: [0, -50.5], fallback: [0, 50.5] },
};
for (const [road, dests] of Object.entries(gates)) {
  assert.ok(roads.includes(`${road}: Object.freeze({`), `${road} gate table`);
  for (const [dest, [x, z]] of Object.entries(dests)) {
    assert.ok(roads.includes(`${dest}: Object.freeze({ x: ${x}, z: ${z},`),
      `${road} -> ${dest} gate coords`);
    // Same pad exists as a portal (registerPortal x/z lines).
    assert.ok(roads.includes(`x: ${x}, z: ${z}, r:`), `${road} portal pad ${x},${z}`);
  }
}
assert.ok(roads.includes('function getQuestGate(roadId, destTown)'), 'getQuestGate fn');
assert.ok(roads.includes('gates[destTown] || gates.fallback'), 'fallback hop');
assert.ok(roads.includes('    getQuestGate,'), 'exported');

// Routing sanity by simulating the table semantics: from any road,
// following next hops reaches every town / Shibuya (world) / Harajuku
// (via outskirts) without cycles.
const next = {
  road_asakusa: { asakusa: 'asakusa', fallback: 'outskirts' },
  road_kaido: { kyoto: 'kyoto', osaka: 'osaka', okinawa: 'road_okinawa_port', sapporo: 'road_sapporo_snow', fallback: 'outskirts' },
  road_okinawa_port: { okinawa: 'okinawa', osaka: 'osaka', fallback: 'road_kaido' },
  road_sapporo_snow: { sapporo: 'sapporo', fallback: 'road_kaido' },
};
for (const road of Object.keys(next)) {
  for (const dest of ['asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo', 'harajuku', 'world']) {
    let cur = road;
    const seen = new Set();
    while (cur.startsWith('road_')) {
      assert.ok(!seen.has(cur), `${road} -> ${dest} cycle at ${cur}`);
      seen.add(cur);
      cur = next[cur][dest] || next[cur].fallback;
    }
    // outskirts reaches Shibuya + Harajuku; a town hop must be the dest.
    assert.ok(cur === 'outskirts' || cur === dest, `${road} -> ${dest} ends at ${cur}`);
    if (dest !== 'world' && dest !== 'harajuku' && cur !== 'outskirts') {
      assert.equal(cur, dest, `${road} -> ${dest}`);
    }
  }
}

// Pill branch in game.js runs before the wrong-town text guide.
const roadBranch = game.indexOf("state.mode.startsWith('road_')");
const townBranch = game.indexOf('if (!dest && !guideText && tracked.town)');
assert.ok(roadBranch > 0 && townBranch > roadBranch, 'road branch before town guide');
assert.ok(game.includes('roads.getQuestGate(state.mode, tracked.town || \'world\')'),
  'pill resolves next-hop gate');
assert.ok(game.includes('gate.next === tracked.town'), 'direct gate label');
assert.ok(game.includes('방면'), 'intermediate gate names direction town');

for (const key of ['아사쿠사 관문', '요요기 숲길 관문', '교토 관문', '오사카 관문',
  '오키나와 항구 관문', '삿포로 설원길 관문', '오키나와행 배', '옛 가도 관문', '삿포로 관문']) {
  assert.ok(en.includes(`"${key}":`), `en key ${key}`);
}
console.log('test-quest-pill-road-guide PASS');
