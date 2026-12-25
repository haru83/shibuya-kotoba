# 00GameDevs VFX credits

Effects in this folder come from the
[00GameDevs VFX Library](https://00gamedevs.com/) (MIT license;
the full MIT notice is embedded at the top of each module and
must be preserved). Downloaded 2026-12-25 from
`https://00gamedevs.com/downloads/effects/{id}.js`, SHA-256
verified against catalog v2
(contentVersion 5dc5e60d59e025dfd316ada1a431c1689ea122d4147ebee4011d7ff5116b4917).

| File | Effect | Load | Bytes | SHA-256 |
|---|---|---|---:|---|
| flame-magic-bolt.js | Flame Magic Bolt | low | 107,727 | 4bd82d94c43745e06895501ad53d233e78f7c628e32f136578a56b2df38b2791 |
| spell-indicator-circle.js | Red Circle Spell Indicator (recolored gold in game) | low | 16,279 | 1f4d1f287ce9887e7656198541edaf4dee4680588b49ec9a34ef7b7fd4b7644a |

Compatibility: modules target three@0.187.0; the game runs a
tree-shaken three@0.178.0 bundle. Verified by symbol audit
(7 exports added to `scripts/three-entry.js`) and a node runtime
test (`scripts/test-vfx.mjs`) driving create/update/dispose
against the game bundle. Modules are vendored unmodified and
import `three` through `game/js/lib/three-shim.js` (importmap),
so only one Three.js copy loads.
