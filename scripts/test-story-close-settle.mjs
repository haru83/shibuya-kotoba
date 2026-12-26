// Cycle 570: closing the RPG/story dialog mid-scene settles
// correctly and stops TTS. Outro/ending scenes run after
// completeQuest already paid the reward, so abandoning them used
// to lose the reward feedback toast and marker refresh; intro
// scenes must still abandon without accepting.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ui = readFileSync(join(root, 'game/js/study-ui.js'), 'utf8');
const harajuku = readFileSync(join(root, 'game/js/harajuku-system.js'), 'utf8');

const m = ui.match(/\/\*STORY-CLOSE-CORE-START\*\/([\s\S]*?)\/\*STORY-CLOSE-CORE-END\*\//);
assert.ok(m, 'storyCloseDecision core present');
const decide = new Function(m[1] + '\nreturn storyCloseDecision;')();
assert.equal(decide({ finished: false, finishOnClose: true }), 'finish',
  'outro/ending close still runs after()');
assert.equal(decide({ finished: false, finishOnClose: false }), 'abandon',
  'intro close abandons without accepting');
assert.equal(decide({ finished: true, finishOnClose: true }), 'none',
  'already finished scene never refires');
assert.equal(decide({}), 'abandon');
assert.equal(decide(null), 'abandon');

// Outro and ending opt into finish-on-close; intro callers do not.
assert.ok(ui.includes("doneLabel: '보상 확인', finishOnClose: true, onDone: after"),
  'outro finishes on close');
assert.ok(ui.includes('finishOnClose: true,\n      onDone: () => renderEndingStats(onDone)'),
  'ending scene finishes on close');
assert.ok(!/playIntro[\s\S]{0,300}finishOnClose/.test(ui),
  'intro scenes keep abandon-on-close');

// Ending stats card settles on close, and immediately when reached
// via closing the ending lines (close event already fired).
assert.ok(ui.includes('activeStorySettle = settle;'),
  'ending stats registers its settle');
assert.ok(ui.includes('if (rpgDialog && !rpgDialog.open) settle();'),
  'stats reached after close settles at once');

// RPG dialog close stops TTS and settles the active scene once.
const closeStart = ui.indexOf("rpgDialog.addEventListener('close'");
const closeBody = ui.slice(closeStart, ui.indexOf('});', closeStart));
assert.ok(closeBody.includes('Sound.stopVoice()'), 'rpg close stops TTS');
assert.ok(closeBody.includes('settleActiveStoryOnClose();'),
  'rpg close settles active story');
assert.ok(ui.includes('function settleActiveStoryOnClose()'),
  'settle helper present');

// Shrine dialog close stops TTS, bound once for both modals.
assert.ok(harajuku.includes('function bindShrineCloseVoiceStop(dialog)'),
  'shrine close voice-stop helper present');
assert.equal(
  [...harajuku.matchAll(/bindShrineCloseVoiceStop\(dialog\);/g)].length, 2,
  'ema and omikuji both bind the close voice stop');
assert.ok(harajuku.includes('window.KotobaSound.stopVoice()'),
  'shrine close stops TTS');

console.log('test-story-close-settle: PASS');
