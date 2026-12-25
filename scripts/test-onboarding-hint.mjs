// Cycle 354 (G1 first 30s): movement is taught at 6s idle if the player
// has never moved; the per-step hint still fires at 20s.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../game/js/game.js', import.meta.url), 'utf8');
const core = src.match(/\/\*ONBOARDING-CORE-START\*\/([\s\S]*?)\/\*ONBOARDING-CORE-END\*\//)[1];
const { onboardingIdleHint } = new Function(core + '\nreturn { onboardingIdleHint };')();

let n = 0; const ok = (c, msg) => { n++; if (!c) { console.error('FAIL', msg); process.exit(1); } };

ok(onboardingIdleHint(5000, false, false, false) === null, 'no hint before 6s');
ok(onboardingIdleHint(6001, false, false, false) === 'move', 'move hint at 6s never moved');
ok(onboardingIdleHint(6001, true, false, false) === null, 'no move hint after moving');
ok(onboardingIdleHint(6001, false, true, false) === null, 'move hint only once');
ok(onboardingIdleHint(20001, false, true, false) === 'step', 'step hint at 20s');
ok(onboardingIdleHint(20001, true, false, false) === 'step', 'step hint even if moved before');
ok(onboardingIdleHint(20001, false, false, false) === 'move', 'move hint wins when both due');
ok(onboardingIdleHint(30000, false, true, true) === null, 'no repeat hints');
// Wiring.
ok(src.includes('onboarding.hasMoved = true;'), 'movement tracked');
ok(src.includes('왼쪽 아래 스틱을 밀어 이동하고'), 'touch move hint');
ok(src.includes('WASD나 방향키로 이동하고'), 'keyboard move hint');
console.log(`test-onboarding-hint PASS (${n} assertions)`);
