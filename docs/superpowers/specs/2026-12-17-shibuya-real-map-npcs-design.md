# Shibuya Real OSM 3D Map & 55 Voiced NPCs Design

## Goal
Transform `KOTOBA: SHIBUYA 3D` into a GTA-style open-world Japanese learning experience set on a real OpenStreetMap-derived 3D map of central Shibuya (~350m × 350m around Scramble Crossing), populated with **55 individual voiced 3D NPCs** (24 Fish Audio Keigo scenarios + 31 Gemini TTS Anime Quote personas) placed in authentic Shibuya districts.

## Core Architecture
1. **Offline-Baked Real OSM Data (`game/data/shibuya_osm.json`)**
   - Origin `(0, 0)` at Shibuya Scramble Crossing (`35.6595, 139.7004`), 1 unit = 1m (`+X` East, `-Z` North).
   - Contains extruded building footprints (`pts`, `h`, `name`, `district`, `landmark`), road polylines (`pts`, `width`, `type`, `name`), and landmark labels (SHIBUYA 109, QFRONT, Hachiko Square, Shibuya Station, Center-gai, Dogenzaka, Hikarie, Mark City, Seibu).
   - Zero runtime Overpass API calls — instant loading on GitHub Pages.

2. **55 Individual Voiced NPCs (`game/data/shibuya_npcs.json`)**
   - Every single voiced scenario (24 Keigo + 31 Anime) is an independent 3D character standing on a collision-free real OSM sidewalk/plaza coordinate matched to its real-world district (Station/Hachiko, Center-gai, 109/Seibu Shopping, Dogenzaka Hotel/Clinic, Hikarie/Mark City Office).
   - Each NPC has distinct visual styling (outfit color, hair/hat/prop), gentle idle animation, turns toward the player when nearby, and displays a distance-culled LOD floating badge (`🎙️`, title, `✓` completion status).
   - Talking to an NPC smoothly frames an OTS camera and opens the voiced interactive dialogue & quiz modal (`openKeigoModal` or `openAnimeModal`), auto-registering learned vocabulary to FSRS-4.5 and updating the `0 / 55` Shibuya conversation tracker.

3. **GTA-Style Peaceful Exploration + Opt-In Combat**
   - Shibuya streets are peaceful by default (no roaming projectile enemies interrupting conversations) with higher walk speed + `閃 SPRINT/DASH`.
   - Combat modes (`METRO OVERLORD` Boss Arena, `渋谷駅 [閉]` 1P Voxel Purge, and Mojibake Combat Arena) remain accessible via dedicated Shibuya gates or `KOTOBA OS`.
   - **Real-Map Radar & Full GPS Map**: Minimap renders real OSM roads, building silhouettes, and 55 color-coded NPC blips. Tapping the minimap or opening the Map tab shows an interactive full-map / 55-NPC directory where users can set a **3D neon GPS waypoint arrow** (with live distance meter) or fast-travel directly.

4. **Mobile 60fps Performance**
   - Static OSM buildings merged into batched district geometries + outline meshes (< 20 draw calls).
   - 2D spatial hash grid for O(1) polygon/AABB building collision checks.
   - Distance-based DOM label culling (≤ 38m, capped to nearest 10 visible labels).
