#!/usr/bin/env node
// Cycle 543 (user feedback): the Kotoba note home was cluttered —
// six guide folds plus a 12-button fast-travel section. Fast travel
// is removed from the note entirely (stations/gates in the world,
// HUD quest/bag buttons and the map key keep every destination
// reachable; the combat arena gained a scramble world marker), and
// the six guides are grouped under one 안내 fold. Home is now:
// next recommendation, today plan, word of the day, daily quests,
// 안내.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game', 'js', 'study-ui.js'), 'utf8');
const game = readFileSync(join(root, 'game', 'js', 'game.js'), 'utf8');
const css = readFileSync(join(root, 'game', 'css', 'style.css'), 'utf8');
// No fast-travel list or handler in the note.
assert.ok(!ui.includes('data-travel='), 'no travel buttons in note');
assert.ok(!ui.includes("querySelectorAll('.travel-btn')"), 'no travel handler in note');
assert.ok(!ui.includes('액션 RPG 모험 · 필드'), 'no travel section label');
// Guides grouped under one fold, data kept.
assert.ok(ui.includes('class="home-info-wrap"'), 'info fold');
for (const fn of ['dailyRewardGuideHtml()', 'weatherGuideHtml()',
  'rareGuideHtml()', 'specialGuideHtml()', 'streetGuideHtml()',
  'dailyQuestGuideHtml(plan)']) {
  assert.equal(ui.split('${' + fn + '}').length - 1, 1, `${fn} called once (inside fold)`);
}
const foldAt = ui.indexOf('home-info-wrap');
assert.ok(ui.indexOf('${dailyRewardGuideHtml()}') > foldAt, 'guides inside fold');
// Essential home rows kept.
for (const token of ['btn-guided-cta', 'todayPlanHtml(plan)',
  'home-wotd-row', '오늘의 일일 퀘스트', 'btn-claim-quest']) {
  assert.ok(ui.includes(token), `home keeps: ${token}`);
}
// Cycle 547: no scramble arena marker/handler (user feedback).
assert.ok(!game.includes("id: 'scramble_arena'"), 'no arena world marker');
assert.ok(!game.includes("it.action === 'combat_arena'"), 'no arena action handler');
assert.ok(css.includes('.home-info-row'), 'info row css');

// Badge: important alerts only, never the review session/backlog.
const engine = readFileSync('game/js/study-engine.js', 'utf8');
const gameJs = readFileSync('game/js/game.js', 'utf8');
const pwa = readFileSync('game/js/pwa-install.js', 'utf8');
assert.ok(engine.includes('function getImportantAlertCount()'), 'alert counter exists');
assert.ok(engine.includes('plan.claimableCount + (profile.brokenStreak ? 1 : 0)'),
  'alerts = claimable + streak repair');
assert.ok(gameJs.includes('Study.getImportantAlertCount()'), 'note badge uses alert count');
assert.ok(!gameJs.includes('plan.sessionCount + plan.claimableCount'), 'session not badged');
assert.ok(pwa.includes('getImportantAlertCount()'), 'tab/app badge uses alert count');

console.log('test-home-note-cleanup: PASS');
