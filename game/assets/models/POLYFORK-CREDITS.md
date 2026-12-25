# Polyfork asset credits

Some 3D props in Shibuya Kotoba come from [Polyfork](https://polyfork.dev)
free low-poly models (CC BY 4.0 / Polyfork license, commercial use allowed).
Only the free low-poly GLB files are used (no .mjs sources, no HD editions).
Downloaded 2026-12-25 from `https://polyfork.dev/cdn/{id}.glb`.

| In-game file | Polyfork asset | Triangles | Bytes |
|---|---|---:|---:|
| pf_cherry-tree.glb | cherry-blossom-tree-3f7ab7 | 619 | 72,332 |
| pf_stone-lantern.glb | stone-lantern-d56d0a | 528 | 61,864 |
| pf_park-bench.glb | slatted-park-bench-24b90b | 672 | 77,964 |
| pf_torii-gate.glb | torii-gate-402f30 | 440 | 51,796 |
| pf_sculpted-pine.glb | sculpted-pine-e45d4f | 510 | 97,116 |
| pf_signpost.glb | signpost-ed3d77 | 404 | 48,908 |
| pf_rowboat.glb | rowboat-c42d85 | 694 | 82,540 |
| pf_lighthouse.glb | harbour-lighthouse-b80263 | 1,363 | 158,560 |
| pf_snowman.glb | snowman-18c02d | 727 | 87,820 |
| pf_pine-tree.glb | pine-tree-3ea075 | 70 | 9,668 |
| pf_street-lamp.glb | street-lamp-b4fa26 | 422 | 49,772 |

| pf_bamboo-clump.glb | bamboo-grove-clump-7c747d | 833 | 170,116 |
| pf_yatai-stall.glb | ramen-yatai-stall-53974b | 886 | 104,104 |
| pf_spirit-lantern.glb | spirit-lantern-8d1bfc | 732 | 96,612 |
| pf_palm-tree.glb | palm-tree-a307da | 645 | 75,992 |
| pf_cafe-table.glb | cafe-table-set-1868d1 | 540 | 63,772 |
| pf_vending-machine.glb | vending-machine-471c29 | 692 | 81,448 |
| pf_seafood-platter.glb | seafood-ice-platter-625a4f | 1,268 | 147,156 |

Cycle 374 village placement: spirit lantern (Asakusa Sumida dungeon entrance; ferris-wheel
candidate rejected: 22 scene meshes would break the draw budget),
bamboo clump (Kyoto Arashiyama), yatai stall + vending machine
(Osaka Shinsekai), cafe table + vending machine (Harajuku Cat Street),
palm trees + spirit lantern (Okinawa beach/dungeon entrance),
spirit lanterns + vending machine (Sapporo ice dungeon entrance).

Asset pages: `https://polyfork.dev/asset/{id}`.
In-game credit: settings/about credits line in `game/index.html`.

Cycle 376 Sapporo Nijo district placement: snowman x2 (crab plaza / Moiwa deck), seafood ice platter x2 (market lane), spirit lantern + vending machine extra mounts.

Cycle 384 interior placement (all 15 Shibuya shops, front corners):
new downloads armchair-980c7c (pf_armchair.glb, 276 tris, 33,084 B),
alcove-bookcase-83894d (pf_bookcase.glb, 520 tris, 62,284 B),
potted-shrub-43bd21 (pf_potted-shrub.glb, 530 tris, 62,148 B),
floor-lamp-f0ba3f (pf_floor-lamp.glb, 276 tris, 33,168 B);
cafe table / vending machine / stone lantern reused indoors.

Cycle 391 Yoyogi outskirts placement (existing credited GLBs reused):
park bench x2 (camp trail / stream bank), signpost x1 (south-west
crossroads), cherry tree x2 (pond bank / pavilion approach).
Unique bytes 199,204; 5 mounts; 7 expected primitive draws.

Cycle 392 Shibuya placement (existing credited GLBs reused): cafe table x1
(Center-gai), street lamp x2 (scramble corners), cherry tree x1 (Hachiko
Square), park bench x1 (scramble corner). Unique bytes 263,840; 5 mounts;
6 expected primitive draws.
Cycle 454 adds 5 edge-band mounts of the same credited GLBs (street
lamp x2, cherry tree x1, park bench x2 in the 100m+ outer bands);
10 mounts total, 11 expected primitive draws, unique bytes unchanged.

Cycle 396 dungeon-room placement (existing credited GLBs reused):
three themed hero props in special-room corners on every one of the
97 dungeon floors (bookcase/vending/stone lantern in Shibuya, torii/
stone lantern/bench in Fushimi, yatai/vending/cafe table in
Dotonbori, palm/rowboat/bench in Okinawa, snowman/pine/bench in
Sapporo, rowboat/cherry/stone lantern in Sumida, cherry/stone
lantern/bench in Meiji). 291 planned mounts, at most 8 primitive
draws per floor; doorway mouths and room centres stay clear.

Cycle 443 Osaka Shinsekai placement (existing credited GLBs reused):
yatai stall +1 (north plaza west), vending machine +1 (south
connector), cafe table x2 (tower plaza / north plaza), park bench x2
(north plaza / south connector), street lamp x1 (north plaza).
9 mounts total in Osaka; 19 expected primitive draws.

Cycle 444 Asakusa Denpoin placement (existing credited GLBs reused):
park bench x2 (Rokku west lane edge), street lamp x1 (north connector
plaza). 5 mounts total in Asakusa; 12 expected primitive draws.

Cycle 445 Kyoto Arashiyama placement (existing credited GLBs reused):
stone lantern x2 (lane west edge / north connector east edge), park
bench x2 (lane west edge), cherry tree x1 (bridge plaza).
8 mounts total in Kyoto; 33 expected primitive draws.

Cycle 446 Harajuku Cat Street placement (existing credited GLBs reused):
park bench x1 (lane west edge), cherry tree x1 (lane east edge).
8 mounts total in Harajuku; 12 expected primitive draws.

Cycle 447 Okinawa Tsuboya placement (existing credited GLBs reused):
park bench x2 (lane west/east edges), cafe table x2 (kiln plaza /
beach promenade), vending machine x1 (south connector), street
lamp x2 (north connector / lane west edge).
14 mounts total in Okinawa; 34 expected primitive draws.

Cycle 448 Sapporo Nijo placement (existing credited GLBs reused):
park bench x2 (lane west/east edges), cafe table x2 (crab plaza /
Moiwa deck approach), vending machine x1 (south connector), street
lamp x2 (north connector / lane west edge).
Cycle 490 Sapporo Tanukikoji placement (existing credited GLBs reused):
snowman x1 (tanuki plaza), park bench x2 (arcade lane edges),
street lamp x1 (south connector).
20 mounts total in Sapporo; 48 expected primitive draws.

Cycle 449 Okinawa port road placement (existing credited GLBs reused):
rowboat x3 (harbour water west/east, beached west shore),
lighthouse x1 (harbour entrance pair).
7 mounts total on the port road; 21 expected primitive draws.

Cycle 450 old kaido placement (existing credited GLBs reused):
torii gate x1 (north-east verge), signpost x1 (west Osaka branch),
pine tree x4 (south-east / north-west / snow-branch / west-branch verges).
10 mounts total on the kaido; 26 expected primitive draws.

Cycle 451 Sumida riverbank placement (existing credited GLBs reused):
cherry tree x2 (north/south gate plaza west corners), stone lantern x2
(west verge / east embankment edge), park bench x2 (mid-east facing
the river / west verge).
11 mounts total on the riverbank; 11 expected primitive draws.

Cycle 452 Sapporo snow road placement (existing credited GLBs reused):
snowman x2 (north/south gate plaza corners), pine tree x2 (mid verges),
street lamp x2 (east verge).
13 mounts total on the snow road; 17 expected primitive draws.

Cycle 466 new-district placement (existing credited GLBs reused):
Osaka Kuromon west — ramen yatai stall x1 (lane west edge), vending
machine x1 (Hozenji plaza east edge), cafe table x1 (Sankaku plaza
east edge). 15 mounts total in Osaka; 30 expected primitive draws.
Kyoto Higashiyama east — stone lantern x2 (Yasaka / Kiyomizu plaza
east edges), park bench x1 (lane east edge), cherry tree x1 (lane
west edge). 11 mounts total in Kyoto; 24 expected primitive draws.
Okinawa Heiwa west — palm tree x2 (west edge), park bench x1
(Tomari plaza east edge), street lamp x1 (Naminoue plaza east edge).
18 mounts total in Okinawa; 40 expected primitive draws.
