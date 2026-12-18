# KOTOBA: SHIBUYA — Action RPG Expansion Design Spec

**Date:** 2026-12-18
**Status:** Approved by user

## 1. Vision & Core Pillars
Expand the existing Shibuya 3D Japanese-learning open world (`world`, 15 enterable shops, 55 voiced NPCs, 4 sculpted 3D dog breeds + 20 live-equippable accessories, FSRS-4.5 review deck) into a cohesive **Action RPG + Japanese Learning** loop inspired by **Stardew Valley Mines**, **Zelda**, and **Persona 5**:

1. **Action-First + High-Reward Learning Moments:** Real-time katana combat (`斬` 3-hit combo, `閃` invincible dash, `集中` slow-mo, `火/氷/雷/風` Kanji Break) stays fluid and uninterrupted. Japanese quizzes trigger at high-reward moments: locked treasure chests (1 Q), 5F elevator seal unlocks (3 Qs), Sentence Ougi finishers, Boss Conversation Parries, and Town NPC Quests.
2. **Real Tokyo Geography + Fantasy Fusion:**
   - **Starter Town (`world`):** Existing Shibuya OSM world with Quest Board at Hachiko, RPG shop functions (Ramen heal+buff, Pharmacy potions, Dojo Katana forge, Wardrobe stat bonuses), and a North Exit Gate (`原宿・代々木公園方面`).
   - **Outskirts Field (`outskirts`):** `64m × 64m` Yoyogi Park Forest Trail & Meiji Shrine Outskirts with Japanese-labeled gathering nodes (`薬草`, `きのこ`, `桜の葉`, `竹`), outdoor NPCs, beginner field monsters (Slime, Kana Bat, Tanuki), and the Dungeon Entrance (`言霊ダンジョン`).
   - **Stardew-Style 20F Dungeon (`dungeon`):** Compact `26m × 26m` rooms across 4 themed depth tiers (1–5F Abandoned Subway Tunnel, 6–10F Mossy Yoyogi Cavern, 11–15F Crimson Torii Grotto, 16–20F Neon Calligraphy Archive), destructible ore/pots revealing materials and the exit ladder, elevator checkpoints every 5 floors, 10F Mid-Boss (`大天狗`), and 20F Final Boss (`言霊大魔王`).
3. **5 Japanese-Learning Town Quest Types:** Gather (`収集`), Deliver (`配達`), Find NPC (`人探し`), Decode/Quiz (`解読`), and Hunt (`討伐`) across an 8-step main quest chain plus repeatable side quests.
4. **Companion Dog RPG Integration:** All 4 sculpted dog breeds gain distinct passive traits (Shiba ATK +10%, Poodle Drop +15%, Beagle Ladder/Chest Radar Ping, Pomeranian Periodic Heal) plus automatic loot pickup and costume stat bonuses.

## 2. Module Architecture
Keep `game/js/game.js` maintainable by isolating RPG logic into 4 cohesive modules loaded before `game.js`:

- `game/js/rpg-data.js` (`window.KotobaRpgData`): Items (materials, consumables, quest items), 5-tier Katana weapons, 8 monster definitions + 2 bosses, 4 dungeon biome configs, 15+ quests (8 main + repeatable side quests), dog breed passives & costume stat bonuses.
- `game/js/quest-system.js` (`window.KotobaRpg`): Persistent RPG state in `localStorage` (`kotoba_shibuya_rpg_v1`), inventory add/remove/use, weapon crafting/equipping, ramen buff state, quest accept/progress/complete with GPS integration, elevator unlock state, dog passive/stat aggregator.
- `game/js/outskirts-system.js` (`window.ShibuyaOutskirts`): Builds and updates the `outskirtsGroup` 3D scene (Yoyogi cherry blossom trail, torii gates, pond, gathering nodes with respawn, outdoor NPCs, 3 beginner field monster types, north dungeon portal & south return gate to Shibuya).
- `game/js/dungeon-system.js` (`window.ShibuyaDungeon`): Builds and runs the `dungeonGroup` 20-floor procedural room generator (4 biome palettes, destructible glitch ores/pots/crates, ladder discovery, locked quiz chests, 8 distinct monster AI behaviors with ground telegraphs, loot orbs & dog auto-looting, 5F elevator UI, 10F/20F boss battles).
- `scripts/build_rpg_assets.py`: Blender 5.2 headless script generating 8 distinct monster GLBs (`mob_*.glb`), 1 mid-boss GLB (`mob_tengu.glb`), and dungeon prop GLBs (`dng_ore.glb`, `dng_chest.glb`, `dng_pot.glb`, `dng_ladder.glb`, `dng_herb.glb`, `dng_mushroom.glb`, `dng_torii.glb`).

## 3. Data Persistence & Failure Safety
- Separate RPG save key (`kotoba_shibuya_rpg_v1`) merged safely on load; never breaks existing `kotoba_shibuya_profile_v1` FSRS deck or wardrobe ownership.
- Defeat in outskirts or dungeon returns the player safely to Shibuya Dogenzaka Clinic keeping all XP and gathered items (small ¥500 clinic fee, floor capped at 0).
- Every Blender GLB asset has an instant procedural fallback mesh if loading is slow or blocked on `file://`.

## 4. Phased Delivery
1. **Phase 1:** `rpg-data.js` + `quest-system.js` + Quest Board & Bag/Equip/Quest UI in Smartphone OS + Shop RPG hooks (Ramen/Pharmacy/Dojo) + Dog passives & costume bonuses.
2. **Phase 2:** `outskirts-system.js` + North Shibuya Gate + Gathering nodes + Field combat + Dungeon Entrance.
3. **Phase 3:** `scripts/build_rpg_assets.py` → 8 unique 3D monsters + Tengu mid-boss + dungeon/field props exported to `game/assets/models/` and visually inspected.
4. **Phase 4:** `dungeon-system.js` → 20F Stardew-style dungeon, mining, ladder, 5F elevator quizzes, locked chests, 8 monster AIs, auto-loot, 10F/20F bosses.
5. **Phase 5:** End-to-end integration into `game.js`/`study-ui.js`/`index.html`/`style.css`, Headless Chrome WebGL QA across all modes, commit & GitHub Pages deploy.
