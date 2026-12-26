// Cycle 625: idle prefetch named only interior/study-ui/outskirts/
// dungeon, so village/roads modules (56-97KB gzip each) downloaded
// on first entry -- repeated after every deploy (?v= bump), and
// offline village entry failed. The warm list is now derived from
// the zone registry loaders (saveData/2g still drops the task).
import assert from 'node:assert';
import fs from 'node:fs';

const boot = fs.readFileSync(new URL('../game/js/boot-loader.js', import.meta.url), 'utf8');
const zones = fs.readFileSync(new URL('../game/js/zone-registry.js', import.meta.url), 'utf8');
let n = 0;
const ok = (c, m) => { n++; assert.ok(c, m); };

// Extract the pure helper and exercise it.
const m = boot.match(/function idlePrefetchNames\(baseNames, zoneDefs, modules\) \{[\s\S]*?\n  \}/);
ok(m, 'idlePrefetchNames found');
const idlePrefetchNames = eval(`(${m[0]})`);

const modules = {
  interior: {}, 'study-ui': {}, outskirts: {}, dungeon: {},
  harajuku: {}, asakusa: {}, kyoto: {}, osaka: {}, okinawa: {},
  sapporo: {}, roads: {}, rpg: {}, pet: {}
};
const zoneDefs = [
  { loader: { module: 'outskirts' } },
  { loader: { module: 'dungeon' } },
  { loader: { module: 'interior' } },
  { loader: { module: 'harajuku' } },
  { loader: { module: 'asakusa' } },
  { loader: { module: 'kyoto' } },
  { loader: { module: 'osaka' } },
  { loader: { module: 'okinawa' } },
  { loader: { module: 'roads' } },
  { loader: { module: 'roads' } },
  { loader: { module: 'sapporo' } },
  { loader: null },
  {},
  null
];
const names = idlePrefetchNames(
  ['interior', 'study-ui', 'outskirts', 'dungeon'], zoneDefs, modules);
assert.deepEqual(names, [
  'interior', 'study-ui', 'outskirts', 'dungeon',
  'harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'roads', 'sapporo'
]);
n++;
// Unknown modules and junk inputs never leak into the warm list.
assert.deepEqual(idlePrefetchNames(['nope'], [{ loader: { module: 'ghost' } }], modules), []);
n++;
assert.deepEqual(idlePrefetchNames(null, null, modules), []);
n++;
assert.deepEqual(idlePrefetchNames(['dungeon'], null, null), []);
n++;

// Wiring: prefetchIdle derives from the registry, keeps the
// saveData/2g gate (scheduleIdle), and handles srcs modules.
ok(boot.includes("idlePrefetchNames(\n        ['interior', 'study-ui', 'outskirts', 'dungeon'], zoneDefs, MODULES"),
  'prefetchIdle derives warm list from zone defs');
ok(boot.includes('window.KotobaZones.list()'), 'zone defs read from registry');
ok(boot.includes('(mod.srcs || [mod.src])'), 'srcs modules prefetched per file');
ok(boot.includes('_idlePrefetchNames: idlePrefetchNames'), 'helper exposed for tests');
ok(!boot.includes("['interior', 'study-ui', 'outskirts', 'dungeon'].forEach"),
  'old fixed four-module list gone');

// Every village/roads loader in the registry resolves to a real
// file, so the derived prefetch links can never 404.
for (const mod of ['harajuku', 'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo', 'roads']) {
  ok(zones.includes(`module: '${mod}'`), `registry declares ${mod} loader`);
  ok(fs.existsSync(new URL(`../game/js/${mod}-system.js`, import.meta.url)),
    `${mod}-system.js exists`);
}

console.log(`test-village-idle-prefetch: ${n} assertions PASS`);
