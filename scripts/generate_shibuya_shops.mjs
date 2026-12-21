import fs from "node:fs";
import path from "node:path";

const dataDir = path.resolve("game/data");
const osm = JSON.parse(fs.readFileSync(path.join(dataDir, "shibuya_osm.json"), "utf8"));
const npcs = JSON.parse(fs.readFileSync(path.join(dataDir, "shibuya_npcs.json"), "utf8"));

function pointInPoly(px, pz, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1];
    const xj = pts[j][0], zj = pts[j][1];
    const intersect = (zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isPointClear(x, z, margin = 1.4) {
  if (Math.abs(x) > 165 || Math.abs(z) > 165) return false;
  for (const b of osm.buildings) {
    const [minX, minZ, maxX, maxZ] = b.bbox;
    if (x < minX - margin || x > maxX + margin || z < minZ - margin || z > maxZ + margin) continue;
    if (pointInPoly(x, z, b.pts)) return false;
  }
  return true;
}

/**
 * Finds the best real OSM building wall segment near (tx, tz) that faces clear street/sidewalk,
 * returning exact wall midpoint (wx, wz), outward normal yaw, and clear doorstep point (doorX, doorZ).
 */
const usedWallPoints = [];
function findBuildingStorefront(tx, tz, minWallLen = 6.5) {
  let best = null;
  let bestScore = Infinity;

  for (const b of osm.buildings) {
    const pts = b.pts;
    if (!pts || pts.length < 3) continue;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const c = pts[(i + 1) % pts.length];
      const dx = c[0] - a[0];
      const dz = c[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < minWallLen) continue;

      const mx = (a[0] + c[0]) * 0.5;
      const mz = (a[1] + c[1]) * 0.5;
      const dTarget = Math.hypot(mx - tx, mz - tz);
      if (dTarget > 85) continue;

      // Avoid stacking two shops on the same spot
      if (usedWallPoints.some((p) => Math.hypot(mx - p[0], mz - p[1]) < 14)) continue;

      // Test both candidate normals to find the outward-facing side that opens onto clear sidewalk
      const n1x = -dz / len, n1z = dx / len;
      const n2x = dz / len, n2z = -dx / len;
      let outX = null, outZ = null;
      if (!pointInPoly(mx + n1x * 1.2, mz + n1z * 1.2, pts) && isPointClear(mx + n1x * 3.0, mz + n1z * 3.0, 1.2)) {
        outX = n1x; outZ = n1z;
      } else if (!pointInPoly(mx + n2x * 1.2, mz + n2z * 1.2, pts) && isPointClear(mx + n2x * 3.0, mz + n2z * 3.0, 1.2)) {
        outX = n2x; outZ = n2z;
      }
      if (outX === null) continue;

      // Prefer walls closer to target and nicely wide
      const score = dTarget - Math.min(len, 18) * 0.25;
      if (score < bestScore) {
        bestScore = score;
        best = {
          buildingId: b.id,
          buildingName: b.name || "",
          wx: Number((mx + outX * 0.15).toFixed(2)),
          wz: Number((mz + outZ * 0.15).toFixed(2)),
          doorX: Number((mx + outX * 2.5).toFixed(2)),
          doorZ: Number((mz + outZ * 2.5).toFixed(2)),
          yaw: Number(Math.atan2(outX, outZ).toFixed(3)),
          wallWidth: Number(Math.min(len - 1.0, 9.0).toFixed(1)),
        };
      }
    }
  }

  if (best) usedWallPoints.push([best.wx, best.wz]);
  return best;
}

const SHOP_DEFS = [
  { id: "shop_ramen", nameJa: "一蘭 渋谷ラーメン", nameKo: "시부야 라멘집", icon: "🍜", theme: "ramen", accentHex: "#e63946", tx: -28, tz: -40, keigoIds: ["restaurant-order"], animeSlots: 2 },
  { id: "shop_109", nameJa: "SHIBUYA 109", nameKo: "시부야 109 패션몰", icon: "🛍️", theme: "shop", accentHex: "#ff5c8a", tx: -68, tz: -14, keigoIds: ["dept-store"], animeSlots: 3 },
  { id: "shop_seibu", nameJa: "西武渋谷 ショップ", nameKo: "세이부 백화점 매장", icon: "🎁", theme: "shop", accentHex: "#f59e0b", tx: 16, tz: -65, keigoIds: ["item-return"], animeSlots: 2 },
  { id: "shop_bic", nameJa: "ビックカメラ 渋谷", nameKo: "빅카메라 가전점", icon: "🔌", theme: "shop", accentHex: "#0ea5e9", tx: -72, tz: 20, keigoIds: ["electronics-repair"], animeSlots: 2 },
  { id: "shop_pharmacy", nameJa: "渋谷 ドラッグ薬局", nameKo: "시부야 약국", icon: "💊", theme: "shop", accentHex: "#22c55e", tx: -24, tz: -22, keigoIds: ["pharmacy"], animeSlots: 1 },
  { id: "shop_bank", nameJa: "渋谷 みずほ銀行", nameKo: "시부야 은행", icon: "🏦", theme: "lobby", accentHex: "#2563eb", tx: 22, tz: -26, keigoIds: ["bank-transaction"], animeSlots: 1 },
  { id: "shop_cinema", nameJa: "TOHOシネマズ 渋谷", nameKo: "TOHO 시네마 극장", icon: "🎬", theme: "shop", accentHex: "#e11d48", tx: -75, tz: -46, keigoIds: ["cinema-ticket"], animeSlots: 2 },
  { id: "shop_salon", nameJa: "スペイン坂 サロン", nameKo: "스페인자카 헤어살롱", icon: "✂️", theme: "cafe", accentHex: "#ec4899", tx: -52, tz: -82, keigoIds: ["hair-salon"], animeSlots: 2 },
  { id: "shop_hotel", nameJa: "道玄坂 シティホテル", nameKo: "도겐자카 호텔", icon: "🏨", theme: "lobby", accentHex: "#7c3aed", tx: -84, tz: 36, keigoIds: ["hotel-checkin"], animeSlots: 2 },
  { id: "shop_ryokan", nameJa: "渋谷 桜旅館", nameKo: "사쿠라 전통 료칸", icon: "♨️", theme: "ryokan", accentHex: "#be185d", tx: -102, tz: 54, keigoIds: ["ryokan-etiquette"], animeSlots: 2 },
  { id: "shop_clinic", nameJa: "道玄坂 クリニック", nameKo: "도겐자카 클리닉", icon: "🏥", theme: "lobby", accentHex: "#14b8a6", tx: -62, tz: 58, keigoIds: ["clinic-visit"], animeSlots: 0 },
  // shop_hikarie is pinned to the Hikarie hero base west wall (x=86.75,
  // z 15.75..32.25): its OSM host footprint is demoted to plaza paving at
  // runtime (sanitizeBuildings), so the OSM-snapped shell floated alone in
  // the road ~25m from the nearest building (user feedback 2026-12-21).
  { id: "shop_hikarie", nameJa: "渋谷ヒカリエ オフィス", nameKo: "히카리에 오피스", icon: "🏢", theme: "office", accentHex: "#0284c7", tx: 92, tz: 14, keigoIds: ["greeting-boss", "business-card", "phone-call", "client-visit", "apology-delay", "meeting-room"], animeSlots: 0, fixed: { wx: 86.61, wz: 24, doorX: 84.27, doorZ: 24, yaw: -1.571, wallWidth: 9 } },
  { id: "shop_markcity", nameJa: "マークシティ カフェ", nameKo: "마크시티 카페 라운지", icon: "☕", theme: "cafe", accentHex: "#d97706", tx: -48, tz: 32, keigoIds: ["job-interview", "invitation-refusal"], animeSlots: 2 },
  { id: "shop_station", nameJa: "渋谷駅 駅務室", nameKo: "시부야역 역무실·분실물", icon: "🚉", theme: "lobby", accentHex: "#1d4ed8", tx: 46, tz: 44, keigoIds: ["lost-property"], animeSlots: 1 },
  { id: "shop_dojo", nameJa: "言葉マンガカフェ・道場", nameKo: "코토바 만화카페·도장", icon: "📚", theme: "hideout", accentHex: "#8b5cf6", tx: 44, tz: -34, keigoIds: [], animeSlots: 6 },
];

// Interior placement coordinates per theme (0 = main counter/host, 1..5 = guests/staff inside 18x15 room!)
const INTERIOR_SPOTS = {
  ramen: [
    { ix: 0, iz: -4.2, iyaw: 0, pose: "stand" },      // Ramen master behind counter!
    { ix: -3.2, iz: -1.4, iyaw: Math.PI, pose: "sit" }, // Customer on counter stool
    { ix: 3.0, iz: -1.4, iyaw: Math.PI, pose: "sit" },  // Customer on counter stool
    { ix: -5.4, iz: 2.2, iyaw: 0.6, pose: "sit" },
  ],
  shop: [
    { ix: 0, iz: -4.2, iyaw: 0, pose: "stand" },       // Shopkeeper behind register!
    { ix: -4.6, iz: -0.6, iyaw: 0.7, pose: "stand" },  // Shopper browsing left shelf
    { ix: 4.6, iz: -0.8, iyaw: -0.7, pose: "stand" },  // Shopper browsing right shelf
    { ix: -3.2, iz: 2.6, iyaw: 0.3, pose: "stand" },
  ],
  office: [
    { ix: 0, iz: -4.4, iyaw: 0, pose: "sit" },         // Boss at back executive desk!
    { ix: -5.2, iz: -2.4, iyaw: 0.6, pose: "sit" },    // Desk left-back
    { ix: 5.2, iz: -2.4, iyaw: -0.6, pose: "sit" },    // Desk right-back
    { ix: -4.8, iz: 1.6, iyaw: 0.5, pose: "sit" },     // Desk left-front
    { ix: 4.8, iz: 1.6, iyaw: -0.5, pose: "sit" },     // Desk right-front
    { ix: 0, iz: 0.4, iyaw: 0, pose: "stand" },        // Meeting table presenter
  ],
  cafe: [
    { ix: 0, iz: -4.3, iyaw: 0, pose: "stand" },       // Barista / stylist behind counter
    { ix: -4.6, iz: -0.8, iyaw: 0.5, pose: "sit" },    // Cafe table left
    { ix: 4.6, iz: -0.8, iyaw: -0.5, pose: "sit" },    // Cafe table right
    { ix: -4.2, iz: 2.6, iyaw: 0.4, pose: "sit" },     // Front left table
    { ix: 4.2, iz: 2.6, iyaw: -0.4, pose: "sit" },
  ],
  ryokan: [
    { ix: 0, iz: -3.8, iyaw: 0, pose: "stand" },       // Okami welcoming on tatami
    { ix: -4.2, iz: 0.4, iyaw: 0.6, pose: "sit" },     // Tea guest left
    { ix: 4.2, iz: 0.4, iyaw: -0.6, pose: "sit" },     // Tea guest right
  ],
  lobby: [
    { ix: 0, iz: -4.2, iyaw: 0, pose: "stand" },       // Receptionist behind front desk
    { ix: -4.8, iz: 1.2, iyaw: 0.7, pose: "sit" },     // Waiting sofa left
    { ix: 4.8, iz: 1.2, iyaw: -0.7, pose: "sit" },     // Waiting sofa right
  ],
  hideout: [
    { ix: 0, iz: -4.0, iyaw: 0, pose: "stand" },       // Master in center dojo/library
    { ix: -5.2, iz: -2.2, iyaw: 0.6, pose: "sit" },    // Manga reader left
    { ix: 5.2, iz: -2.2, iyaw: -0.6, pose: "sit" },    // Manga reader right
    { ix: -4.6, iz: 1.8, iyaw: 0.5, pose: "stand" },
    { ix: 4.6, iz: 1.8, iyaw: -0.5, pose: "stand" },
    { ix: 0, iz: 0.8, iyaw: 0, pose: "sit" },
  ],
};

const shops = [];
const assignedNpcIds = new Set();
const animePool = npcs.filter((n) => n.type === "anime");
let animeCursor = 0;

for (const def of SHOP_DEFS) {
  const sf = def.fixed || findBuildingStorefront(def.tx, def.tz, 6.0) || findBuildingStorefront(def.tx, def.tz, 3.5);
  if (!sf) {
    console.warn("Could not find building storefront for:", def.id);
    continue;
  }

  const spots = INTERIOR_SPOTS[def.theme] || INTERIOR_SPOTS.shop;
  const shopNpcIds = [];

  // 1) Assign shop's Keigo NPCs first (putting shopkeeper/boss in spot 0!)
  for (const kid of def.keigoIds) {
    const npc = npcs.find((n) => n.type === "keigo" && n.refId === kid);
    if (!npc) continue;
    const sp = spots[shopNpcIds.length % spots.length];
    npc.shopId = def.id;
    npc.shopName = `${def.icon} ${def.nameKo}`;
    npc.zone = `${def.nameKo} 내부`;
    npc.x = sf.doorX;
    npc.z = sf.doorZ;
    npc.ix = sp.ix;
    npc.iz = sp.iz;
    npc.iyaw = sp.iyaw;
    npc.pose = sp.pose;
    shopNpcIds.push(npc.id);
    assignedNpcIds.add(npc.id);
  }

  // 2) Assign anime patrons/regulars into cozy indoor spots
  for (let s = 0; s < (def.animeSlots || 0) && animeCursor < animePool.length; s++) {
    const npc = animePool[animeCursor++];
    const sp = spots[shopNpcIds.length % spots.length];
    npc.shopId = def.id;
    npc.shopName = `${def.icon} ${def.nameKo}`;
    npc.zone = `${def.nameKo} 내부`;
    npc.x = sf.doorX;
    npc.z = sf.doorZ;
    npc.ix = sp.ix;
    npc.iz = sp.iz;
    npc.iyaw = sp.iyaw;
    npc.pose = sp.pose;
    shopNpcIds.push(npc.id);
    assignedNpcIds.add(npc.id);
  }

  shops.push({
    id: def.id,
    nameJa: def.nameJa,
    nameKo: def.nameKo,
    icon: def.icon,
    theme: def.theme,
    accentHex: def.accentHex,
    wx: sf.wx,
    wz: sf.wz,
    doorX: sf.doorX,
    doorZ: sf.doorZ,
    yaw: sf.yaw,
    wallWidth: sf.wallWidth,
    npcIds: shopNpcIds,
  });
}

// Clear shopId on remaining naturally outdoor NPCs (12 outdoor NPCs)
for (const n of npcs) {
  if (!assignedNpcIds.has(n.id)) {
    n.shopId = null;
    n.shopName = null;
  }
}

const indoorCount = npcs.filter((n) => !!n.shopId).length;
const outdoorCount = npcs.filter((n) => !n.shopId).length;
console.log(`Generated ${shops.length} enterable Shibuya shops! Indoor NPCs: ${indoorCount}, Outdoor NPCs: ${outdoorCount}`);
shops.forEach((s) => console.log(`  ${s.icon} ${s.nameKo} (${s.theme}) @ door(${s.doorX},${s.doorZ}) -> ${s.npcIds.length} NPCs`));

fs.writeFileSync(path.join(dataDir, "shibuya_shops.json"), JSON.stringify(shops));
fs.writeFileSync(path.join(dataDir, "shibuya_npcs.json"), JSON.stringify(npcs));
