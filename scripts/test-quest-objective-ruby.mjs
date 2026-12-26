#!/usr/bin/env node
// Cycle 568: quest objective item/mob names carry authored-reading
// ruby in pills, NPC dialogue, reward/grant lines and the HUD.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const qs = read('game/js/quest-system.js');
assert.ok(qs.includes('function formatObjectiveHtml(obj, rubyHtml)'), 'html objective formatter');
assert.ok(qs.includes('rubyHtml(def.nameJa, def.reading)'), 'authored reading passed to ruby builder');
assert.ok(qs.includes('formatObjectiveHtml,'), 'formatter exported');
assert.ok(qs.includes("obj.kind === 'deliver'"), 'deliver objective covered');

const ui = read('game/js/study-ui.js');
assert.ok(ui.includes('function objectiveHtml(Rpg, o)'), 'study-ui objective helper');
assert.equal((ui.match(/objectiveHtml\(Rpg, o\)/g) || []).length, 4,
  'helper + board/preview/NPC pill sites');
assert.ok(!ui.includes('escapeHtml(Rpg.formatObjectiveText(o))</span>'),
  'no plain objective pill left');
assert.ok(ui.includes('const rewardHtml = (q)'), 'reward ruby line');
assert.ok(ui.includes('sentenceRubyHtml(i.nameJa, i.reading)'), 'reward/grant item ruby');

const game = read('game/js/game.js');
assert.ok(game.includes('Rpg.formatObjectiveHtml(p, ruby)'), 'HUD objective ruby');
assert.ok(game.includes('hudQuestSub.innerHTML = parts.join'), 'HUD sub-line html');
assert.ok(game.includes('esc(tracked.giverName'), 'giver name escaped');
assert.ok(game.includes('esc(dest.name)'), 'destination escaped');

const css = read('game/css/style.css');
assert.ok(css.includes('.rpg-obj-pill ruby rt'), 'pill ruby sized');
assert.ok(css.includes('.q-sub ruby rt'), 'HUD ruby sized');
console.log('test-quest-objective-ruby: PASS');
