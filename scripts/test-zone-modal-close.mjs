// Cycle 571: a zone transition that closes modals must also clear
// body.phone-open (it hides #hud-layer), stop sheet/dialogue voice,
// and flush celebrations queued behind the phone. Before, both
// enterZone and applyZoneHud only hid the phone sheet, leaving the
// HUD invisible in the new zone with nothing left to close.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const m = game.match(/\/\*ZONE-MODAL-CLOSE-CORE-START\*\/([\s\S]*?)\/\*ZONE-MODAL-CLOSE-CORE-END\*\//);
assert.ok(m, 'zoneModalClosePlan core present');
const plan = new Function(m[1] + '\nreturn zoneModalClosePlan;')();

// Phone open across the transition: clear class, stop voice, flush.
assert.deepEqual(plan({ phoneOpen: true, dialogueOpen: false }),
  { clearPhoneOpen: true, stopVoice: true, flushCelebrations: true });
// Dialogue only: voice stops, nothing queued behind a phone.
assert.deepEqual(plan({ phoneOpen: false, dialogueOpen: true }),
  { clearPhoneOpen: true, stopVoice: true, flushCelebrations: false });
// Nothing open: class still cleared so a stale phone-open heals.
assert.deepEqual(plan({}), { clearPhoneOpen: true, stopVoice: false, flushCelebrations: false });
assert.deepEqual(plan(null), { clearPhoneOpen: true, stopVoice: false, flushCelebrations: false });

// One shared close path, used by both zone-transition sites.
assert.ok(game.includes('function closeZoneModals()'), 'closeZoneModals helper present');
assert.equal([...game.matchAll(/if \(hudPlan\.closeModals\) closeZoneModals\(\);/g)].length, 1,
  'applyZoneHud uses the shared close');
assert.equal([...game.matchAll(/if \(basePlan\.hud\.closeModals\) closeZoneModals\(\);/g)].length, 1,
  'enterZone uses the shared close');

// The helper hides all four modals, clears the class, stops voice,
// and flushes after the door fade.
const start = game.indexOf('function closeZoneModals()');
const body = game.slice(start, game.indexOf('\n  }', start));
for (const el of ['parryModal', 'dlgModal', 'ougiModal', 'phoneModal']) {
  assert.ok(body.includes(`${el}.classList.add('hidden')`), `${el} hidden`);
}
assert.ok(body.includes("document.body.classList.remove('phone-open')"),
  'phone-open class cleared');
assert.ok(body.includes('Sound.stopVoice()'), 'voice stopped');
assert.ok(body.includes('setTimeout(flushAllQueuedVfx, 200)'),
  'queued celebrations flush after the fade');

// No other site hides the phone sheet without clearing the class:
// the only remaining phoneModal hide is closePhone, which clears it.
const hides = [...game.matchAll(/phoneModal\.classList\.add\('hidden'\)/g)].length;
assert.equal(hides, 2, 'phone sheet hidden only in closeZoneModals and closePhone');
const clears = [...game.matchAll(/classList\.remove\('phone-open'\)/g)].length;
assert.equal(clears, 2, 'phone-open cleared in both close paths');

console.log('test-zone-modal-close: PASS');
