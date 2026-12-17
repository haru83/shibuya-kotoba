# Shibuya Detailed Storefronts & Walkable 3D Shop Interiors Design

## Goal
Move the majority of voiced NPCs (43 of 55) off empty streets and **inside 15 enterable Shibuya shops/buildings**, add detailed 3D ground-floor storefronts (awnings, display windows, wooden/glass doors, projecting signs, welcome mats) onto real OSM buildings, and let the player + 3D Shiba companion open shop doors (with a cozy shop-bell chime & fade transition) to walk around inside 6 rich themed 3D shop interiors and talk to shopkeepers/customers directly.

## Architecture
1. **15 Enterable Shibuya Shops (`game/data/shibuya_shops.json` + updated `game/data/shibuya_npcs.json`)**
   - Each shop is anchored flush against a real OSM building wall facing the nearest Shibuya road (`doorX`, `doorZ`, `doorYaw`, `nameJa`, `nameKo`, `icon`, `theme`, `accentHex`, `npcIds`).
   - 43 voiced NPCs have `shopId` + interior seat/counter coordinates (`ix`, `iz`, `iyaw`, `pose`); 12 naturally outdoor NPCs remain on Shibuya streets/plazas (`shopId: null`).

2. **Detailed Storefronts on OSM Buildings (`game/js/shibuya-map.js`)**
   - Mounts 3D shopfronts (striped protruding awning, warm lit showcase windows, door frame + handles, "営業中" plaque, projecting Japanese signboard, and glowing welcome mat) at all 15 enterable shop doors, plus decorative ground-floor awnings on neighboring Shibuya buildings.

3. **Walkable 3D Cozy Shop Interiors (`game/js/interior-system.js`)**
   - 6 handcrafted open-dollhouse 3D interiors (`18m × 15m`): `ramen`, `shop`, `office`, `cafe`, `ryokan`, `lobby`, `hideout`.
   - Cutaway front wall for crisp elevated cozy interior camera, warm wooden/tatami/tile floors, themed 3D furniture (ramen counter + stools + noren, office desks + meeting room, cafe tables + espresso bar, tatami + shoji + bonsai, display shelves + cash register), interior NPCs standing behind counters or seated at tables, and a glowing `🚪 나가기` exit mat.

4. **Seamless GTA Door Loop & GPS Integration (`game/js/game.js`, `game/js/study-ui.js`, `game/js/audio.js`)**
   - Walking to a shop door triggers `🚪 입장 (<가게명>)` → plays shop-bell SFX + smooth transition fade → enters `mode = 'interior'` with player & 3D Shiba Inu inside.
   - Talking to an indoor NPC frames an indoor OTS view and launches their Fish Audio / Gemini TTS dialogue & quiz.
   - Exiting returns player cleanly right outside the exact shop door in Shibuya.
   - Full Map & GPS show shop pins + which shop each NPC is inside, guiding to the shop's street entrance or teleporting directly inside.
