// Cycle 398: social-moment VFX plan + wiring (board accept, diary share).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
const diary = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');

const m = game.match(/function socialVfxPlan\([^)]*\) \{[\s\S]*?\n  \}\n  let pendingSocialVfx/);
assert.ok(m, 'socialVfxPlan present');
const plan = new Function(m[0].replace(/\n  let pendingSocialVfx$/, '') + '\nreturn socialVfxPlan;')();

const accept = plan({ kind: 'board-accept' });
assert.equal(accept.show, true);
assert.equal(accept.color, '#51cf66');
assert.equal(accept.arrowRain, false, 'routine social action, no arrow rain');
const share = plan({ kind: 'diary-share' });
assert.equal(share.show, true);
assert.equal(share.color, '#ff8fab');
assert.equal(share.arrowRain, false);
assert.notEqual(accept.color, share.color, 'kinds visually distinct');
for (const p of [accept, share]) {
  assert.ok(p.circleSize > 0 && p.circleSize <= 4.4, 'circle size sane');
  assert.ok(p.roseSize > 0 && p.roseSize <= 1.35, 'rose size sane');
}
assert.equal(plan({ kind: 'nope' }).show, false);
assert.equal(plan({}).show, false);
assert.equal(plan(null).show, false);

for (const token of [
  "spawnMomentVfx(plan, 'social-moment')",
  "window.addEventListener('kotoba:social-moment'",
  'pendingSocialVfx = plan',
  'flushSocialVfx();',
  '_socialVfxPlan: socialVfxPlan'
]) {
  assert.ok(game.includes(token), `game wiring token: ${token}`);
}
assert.equal(board.split("new CustomEvent('kotoba:social-moment'").length - 1, 1,
  'exactly one board dispatch site');
assert.ok(board.includes("kind: 'board-accept'"), 'board-accept dispatch');
assert.equal(diary.split("new CustomEvent('kotoba:social-moment'").length - 1, 1,
  'exactly one diary dispatch site');
assert.ok(diary.includes("kind: 'diary-share'"), 'diary-share dispatch');
// Dispatch only on success paths: board after res.ok check, diary after res.ok.
assert.ok(board.indexOf('res.data !== true') < board.indexOf("kind: 'board-accept'"),
  'board dispatch after success check');
assert.ok(diary.indexOf('if (!res.ok) { reasonToast(res.reason); return res; }') <
  diary.indexOf("kind: 'diary-share'"), 'diary dispatch after success check');
console.log('test-social-vfx: PASS');
