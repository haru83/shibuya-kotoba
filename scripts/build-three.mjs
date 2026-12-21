// Cycle 48: rebuild the tree-shaken three.js bundle.
//
// game/js/lib/three.min.js is a custom esbuild bundle of
// scripts/three-entry.js (only the THREE.* symbols game code uses +
// GLTFLoader), replacing the full three.min.js + GLTFLoader.js pair
// (811KB raw / ~202KB gzip -> ~611KB raw / ~157KB gzip).
//
// Usage (needs network once for the pinned packages):
//   mkdir -p /tmp/three-build && cd /tmp/three-build
//   npm init -y && npm i three@0.178.0 esbuild
//   node /path/to/repo/scripts/build-three.mjs /tmp/three-build
//
// The build dir must contain node_modules with three + esbuild.
// Output overwrites game/js/lib/three.min.js in this repo.
import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const buildDir = resolve(process.argv[2] || '/tmp/three-build');
const esbuild = join(buildDir, 'node_modules', '.bin', 'esbuild');
if (!existsSync(esbuild)) {
  console.error(`esbuild not found under ${buildDir} — see header for setup`);
  process.exit(1);
}
const out = join(repo, 'game', 'js', 'lib', 'three.min.js');
execFileSync(esbuild, [
  join(repo, 'scripts', 'three-entry.js'),
  '--bundle', '--minify', '--format=iife', '--target=es2020',
  `--outfile=${out}`,
], {
  cwd: buildDir,
  stdio: 'inherit',
  // Entry lives in the repo; resolve 'three' from the build dir.
  env: { ...process.env, NODE_PATH: join(buildDir, 'node_modules') },
});
console.log(`three.min.js: ${statSync(out).size} bytes`);
