import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const game = read('game/js/game.js');
const ui = read('game/js/study-ui.js');
const en = read('game/js/locales/en.js');

// Cycle 562: quest/GPS guidance must never move the player. The
// setGps* family used to call returnToWorld() from any zone, so
// tapping "guide me" in a village or deep dungeon teleported the
// player back to Shibuya.
if (!game.includes('gpsGuidanceBlocked: (name) => {')) throw new Error('missing gpsGuidanceBlocked');
for (const fn of ['setGpsTarget', 'setGpsShop', 'setGpsGate', 'setGpsStamp']) {
  const start = game.indexOf(`    ${fn}: (`);
  if (start < 0) throw new Error(`missing ${fn}`);
  const body = game.slice(start, start + 2600);
  if (!body.includes('gpsGuidanceBlocked')) throw new Error(`${fn} does not gate on gpsGuidanceBlocked`);
  if (body.includes('returnToWorld()')) throw new Error(`${fn} still teleports via returnToWorld`);
}
// Town quest guidance names where the giver is relative to the
// player instead of a bare toast.
if (!ui.includes('const here = mode === q.town;')) throw new Error('town guidance lacks here/away context');
if (!ui.includes('이 마을의 ${q.giverName')) throw new Error('town guidance lacks same-town wording');
if (!en.includes('Return to the Shibuya streets to start GPS guidance')) throw new Error('missing en guidance string');
console.log('test-quest-guidance-no-teleport: PASS');
