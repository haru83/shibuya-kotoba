// Cycle 469: pet feeding celebration.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const m = game.match(/\/\*PET-FEED-VFX-CORE-START\*\/([\s\S]*?)\/\*PET-FEED-VFX-CORE-END\*\//);
assert.ok(m, 'petFeedVfxPlan core present');
const plan = new Function(m[1] + '\nreturn petFeedVfxPlan;')();
assert.equal(plan({}).show, false, 'no snack stays quiet');
assert.equal(plan({ fed: true, price: 0 }).show, false, 'priceless stays quiet');
const plain = plan({ fed: true, price: 500 });
assert.ok(plain.show && !plain.grand && !plain.arrowRain && plain.bursts === 2 && plain.color === '#ff8fab', 'plain snack heart pink');
const edge = plan({ fed: true, price: 799 });
assert.ok(edge.show && !edge.grand, 'below premium threshold regular');
const grand = plan({ fed: true, price: 800 });
assert.ok(grand.grand && grand.arrowRain && grand.bursts === 3 && grand.color === '#e9b44c', 'premium snack grand');
const a = audio.match(/\/\*PET-FEED-CORE-START\*\/([\s\S]*?)\/\*PET-FEED-CORE-END\*\//);
assert.ok(a, 'petFeedPlan core present');
const splan = new Function(a[1] + '\nreturn petFeedPlan;')();
assert.ok(splan(false).claps >= 12 && !splan(false).grand);
assert.ok(splan(true).claps > splan(false).claps && splan(true).grand, 'grand applause larger');
for (const token of ['function petFeedSound(grand)', 'petFeed: petFeedSound', '_petFeedPlan: petFeedPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
for (const token of ['function spawnPetFeedVfx(detail)', "spawnMomentVfx(plan, 'pet-feed')",
  'spawnPetFeedVfx({ fed: true, price: snack.item.price })',
  'plan.x = petPos.x; plan.z = petPos.z;']) {
  assert.ok(game.includes(token), `game token: ${token}`);
}
assert.equal((game.match(/spawnPetFeedVfx\(\{ fed: true/g) || []).length, 1, 'single call site');
assert.ok(en.includes('"맛있게 먹었어요!": "Yum, that was tasty!"'), 'en feed label');
console.log('test-pet-feed-vfx: PASS');
