// Cycle 488 (user feedback): small subway entrances at the Shibuya
// scramble crossing blocked movement; only the big station building
// stays. Tiny OSM structures near the crossing are excluded in
// sanitizeBuildings, dropping visual + building collider + kiosk collider.
import assert from 'node:assert';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../game/js/shibuya-map.js', import.meta.url), 'utf8');
assert.ok(src.includes('excludedKiosk'), 'sanitize tracks excluded kiosks');
assert.ok(/Math\.min\(bw, bd\) < 5\.5 && Math\.max\(bw, bd\) < 10\.5 && Math\.hypot\(b\.cx, b\.cz\) < 34/.test(src),
  'tiny near-crossing predicate in sanitize');
assert.ok(!src.includes("label: 'subway kiosk'"), 'no kiosk collider');
assert.ok(!src.includes('isSubwayKiosk'), 'no kiosk render branch');
assert.ok(!src.includes('drawSubwayExitInRect'), 'no metro exit sign painter');
assert.ok(!src.includes('METRO EXIT'), 'no metro exit sign text');
console.log('test-shibuya-kiosk-removal: PASS');
