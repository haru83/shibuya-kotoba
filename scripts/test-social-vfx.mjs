// Cycle 398/481: social-moment VFX + applause (board post/answer/accept, diary share/comment).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const board = readFileSync(join(root, 'game/js/board.js'), 'utf8');
const diary = readFileSync(join(root, 'game/js/diary-feed.js'), 'utf8');
const audio = readFileSync(join(root, 'game/js/audio.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');

const m = game.match(/\/\*SOCIAL-VFX-CORE-START\*\/([\s\S]*?)\/\*SOCIAL-VFX-CORE-END\*\//);
assert.ok(m, 'socialVfxPlan core present');
const plan = new Function(m[1] + '\nreturn socialVfxPlan;')();

const accept = plan({ kind: 'board-accept' });
assert.equal(accept.show, true);
assert.equal(accept.color, '#51cf66');
assert.equal(accept.arrowRain, false, 'routine social action, no arrow rain');
const share = plan({ kind: 'diary-share' });
assert.equal(share.show, true);
assert.equal(share.color, '#ff8fab');
assert.equal(share.arrowRain, false);
assert.notEqual(accept.color, share.color, 'kinds visually distinct');
const kinds = ['board-post', 'board-answer', 'board-accept', 'diary-share', 'diary-comment'];
const colors = new Set();
for (const kind of kinds) {
  const p = plan({ kind });
  assert.ok(p.show && p.bursts === 2 && !p.arrowRain && p.label, kind + ' themed bursts');
  assert.ok(p.circleSize > 0 && p.circleSize <= 4.4, 'circle size sane');
  assert.ok(p.roseSize > 0 && p.roseSize <= 1.4, 'rose size sane');
  colors.add(p.color);
}
assert.equal(colors.size, kinds.length, 'all kinds visually distinct');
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
assert.equal(board.split("new CustomEvent('kotoba:social-moment'").length - 1, 3,
  'board post/answer/accept dispatch sites');
for (const kind of ['board-post', 'board-answer', 'board-accept']) {
  assert.ok(board.includes(`kind: '${kind}'`), kind + ' dispatch');
}
assert.equal(diary.split("new CustomEvent('kotoba:social-moment'").length - 1, 2,
  'diary share/comment dispatch sites');
for (const kind of ['diary-share', 'diary-comment']) {
  assert.ok(diary.includes(`kind: '${kind}'`), kind + ' dispatch');
}
// Dispatch only on success paths: board after res.ok check, diary after res.ok.
assert.ok(board.indexOf('res.data !== true') < board.indexOf("kind: 'board-accept'"),
  'board dispatch after success check');
assert.ok(diary.indexOf('if (!res.ok) { reasonToast(res.reason); return res; }') <
  diary.indexOf("kind: 'diary-share'"), 'diary dispatch after success check');

// Cycle 481: applause sound plan + en labels.
const a = audio.match(/\/\*SOCIAL-MOMENT-CORE-START\*\/([\s\S]*?)\/\*SOCIAL-MOMENT-CORE-END\*\//);
assert.ok(a, 'socialMomentPlan core present');
const splan = new Function(a[1] + '\nreturn socialMomentPlan;')();
for (const kind of kinds) assert.ok(splan(kind).known && splan(kind).claps >= 12, kind + ' applause');
assert.equal(splan('nope').known, false, 'unknown kind no sound');
for (const token of ['function socialMomentSound(kind)',
  'socialMoment: socialMomentSound', '_socialMomentPlan: socialMomentPlan']) {
  assert.ok(audio.includes(token), `audio token: ${token}`);
}
assert.ok(game.includes('Sound.socialMoment(plan.kind)'), 'game plays applause');
for (const label of ['Posted to the board!', 'Answer posted!', 'Answer accepted!',
  'Diary shared!', 'Comment posted!']) {
  assert.ok(en.includes(`: "${label}"`), 'en label: ' + label);
}
console.log('test-social-vfx: PASS');
