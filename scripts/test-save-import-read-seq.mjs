#!/usr/bin/env node
// Cycle 646: save-import read ordering. File-picker, clipboard,
// drop/paste-file reads resolved with no sequence guard, so a slow
// earlier read finishing after a newer import armed overwrote
// pendingImport -- on the same button the confirm tap applied the
// stale save, and an invalid stale read disarmed the newer offer.
// Only the latest read may arm/report; sync paste, confirm, and
// rejected/oversize drops supersede in-flight reads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const game = readFileSync(join(root, 'game/js/game.js'), 'utf8');

const core = game.match(/\/\*IMPORT-READ-CORE-START\*\/([\s\S]*?)\/\*IMPORT-READ-CORE-END\*\//);
assert.ok(core, 'import-read core present');
const importReadDecision = new Function(`${core[1]}; return importReadDecision;`)();
assert.equal(importReadDecision(3, 3), 'apply');
assert.equal(importReadDecision(2, 3), 'stale', 'earlier read is stale');
assert.equal(importReadDecision(4, 3), 'stale');
assert.equal(importReadDecision(0, 0), 'stale', 'no read never applies');
assert.equal(importReadDecision(null, 1), 'stale');
assert.equal(importReadDecision('2', 2), 'apply');

// Every async read captures a sequence and revalidates on settle.
assert.equal((game.match(/const seq = nextImportRead\(\);/g) || []).length, 3,
  'picker + clipboard + drop reads capture a sequence');
assert.ok((game.match(/if \(!importReadCurrent\(seq\)\) return;/g) || []).length >= 4,
  'settled reads revalidate before arming/toasting');
assert.ok(game.includes("}).catch(() => { if (importReadCurrent(seq)) setSaveStatus('파일을 읽을 수 없어요.'); });"),
  'picker read rejection handled and guarded (was unhandled)');
assert.ok(game.includes('if (importReadCurrent(seq)) setSaveStatus(\'클립보드에서'),
  'stale clipboard failure stays silent');

// Superseding actions invalidate in-flight reads.
assert.ok(game.includes('nextImportRead(); // synchronous paste supersedes'),
  'sync paste supersedes');
assert.ok(game.includes('nextImportRead(); // a read still in flight must not re-arm'),
  'confirm supersedes');
assert.ok(game.includes("nextImportRead(); setSaveStatus('파일이 너무 커요.'); return;"),
  'oversize picker file supersedes');
assert.ok((game.match(/nextImportRead\(\);/g) || []).length >= 5,
  'rejected/oversize drops supersede too');
assert.ok(game.includes('saveImportOutcomeDecision, importReadDecision,'),
  'QA surface exports the decision');

console.log('test-save-import-read-seq: PASS');
