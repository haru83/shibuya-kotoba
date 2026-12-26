#!/usr/bin/env node
// Cycle 672: after the cycle 659 action-label fix, other nowrap
// surfaces could still spill past their boundary on narrow phones
// (long word+reading in the word card, daily summary, quest
// reward/claim, English phone tabs, buff/pet chips, title buttons).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');
for (const token of [
  'body .word-card{box-sizing:border-box;overflow:hidden}',
  'body .word-card-main{flex-wrap:wrap;white-space:normal;min-width:0}',
  'body .daily-summary>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  'body .quest-rew,body .btn-claim-quest{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis}',
  'body .phone-tabs-6 .p-tab span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  'body .buff-chip,body .pet-bond-label,body .mp-pill{box-sizing:border-box;max-width:min(72vw,280px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
]) assert.ok(css.includes(token), `css guard: ${token}`);
assert.ok(css.split('\n').length <= 5000, 'css line budget');
console.log('test-nowrap-overflow-surfaces: PASS');
