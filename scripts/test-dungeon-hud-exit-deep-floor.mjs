#!/usr/bin/env node
// Cycle 732: the HUD exit button teleported any dungeon floor
// straight to the surface, bypassing the cycle 424 rule that
// deep-floor return is the elevator surface button or a return
// charm (stairs go to the floor above). The button now shows
// only on floor 1, and the click handler refuses deep floors
// even if a stale button is visible.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');
const registry = readFileSync(join(root, 'game/js/zone-registry.js'), 'utf8');

// Per-floor override reaches the HUD plan.
assert.ok(registry.includes(
  'showExitBtn: o.showExitBtn !== undefined ? !!o.showExitBtn : hDef.showExitBtn'),
  'zone registry honours showExitBtn override');
assert.ok(game.includes('showExitBtn: (info.floor || f) <= 1'),
  'dungeon entry shows HUD exit only on floor 1');

// Click handler: deep-floor guard comes before both surface
// teleports, and floor 1 keeps both return paths.
const start = game.indexOf("btnExitMode.addEventListener('click'");
assert.ok(start > 0, 'exit handler bounded');
const handler = game.slice(start, start + 2200);
const guard = handler.indexOf("(state.dungeonFloor || 1) > 1");
const villageReturn = handler.indexOf('returnFromDungeon()');
const shibuyaReturn = handler.indexOf("enterOutskirts({ from: 'dungeon' })");
assert.ok(guard > 0 && guard < villageReturn && guard < shibuyaReturn,
  'deep-floor guard precedes surface teleports');
assert.ok(handler.includes(
  "showToast('지상 귀환은 엘리베이터나 귀환의 부적을 사용하세요."),
  'deep-floor click explains elevator/charm return');

// The legitimate deep-return paths still exist.
assert.ok(game.includes("data-action=\"surface\""),
  'elevator surface button kept');
assert.ok(game.includes("it.kind === 'dungeon_exit'"),
  'floor-1 surface stair kept');

console.log('test-dungeon-hud-exit-deep-floor: PASS');
