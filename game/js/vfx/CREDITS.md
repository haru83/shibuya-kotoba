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

| ice-pillar-skill.js | Ice Pillar Skill | low | 50,602 | 29ed6e82bcce0f5da95cc974675916b13b9bd51475de49ee9757b7af76465522 |
| watercolor-rose.js | Watercolour Rose | low | 41,383 | 4105966c8e35cd80b3ea7137af1b86a1f74114548deb02fe6e41db2f3f705ce9 |
| celestial-arrow-rain.js | Celestial Arrow Rain | low | 85,415 | 6a455fe32828e6b91a478af6822ec13be824b2db5368f280448504bff1876278 |
| spell-indicator-sector.js | Sector Spell Indicator | low | 16,295 | aa0f1fe63d5c62986837583f5909b7bc153b7797accccc4352a0b772cd91a7fa |

Cycle 374 wider application: watercolor-rose on heal/quest,
celestial-arrow-rain + rose on level-up and dungeon boss/golden
defeat, ice-pillar-skill alongside the ougi flame bolt,
spell-indicator-sector available for boss telegraphs.

Compatibility: modules target three@0.187.0; the game runs a
tree-shaken three@0.178.0 bundle. Verified by symbol audit
(7 exports added to `scripts/three-entry.js`) and a node runtime
test (`scripts/test-vfx.mjs`) driving create/update/dispose
against the game bundle. Modules are vendored unmodified and
import `three` through `game/js/lib/three-shim.js` (importmap),
so only one Three.js copy loads.

Cycle 383: spell-indicator-circle/sector + watercolor-rose also
mark dungeon entry, stair descent, elevator arrival and boss-floor
transitions (previous transition effect is replaced, not stacked).
