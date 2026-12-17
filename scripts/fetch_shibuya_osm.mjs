import fs from "node:fs";
import path from "node:path";

const CENTER_LAT = 35.6595;
const CENTER_LON = 139.7004;
const COS_LAT = Math.cos((CENTER_LAT * Math.PI) / 180);
const M_PER_LAT = 111320;
const M_PER_LON = 111320 * COS_LAT;

// ~350m x 350m around Shibuya Scramble Crossing
const HALF_M = 175;
const D_LAT = HALF_M / M_PER_LAT;
const D_LON = HALF_M / M_PER_LON;
const SOUTH = (CENTER_LAT - D_LAT).toFixed(6);
const NORTH = (CENTER_LAT + D_LAT).toFixed(6);
const WEST = (CENTER_LON - D_LON).toFixed(6);
const EAST = (CENTER_LON + D_LON).toFixed(6);

function project(lat, lon) {
  return [
    Number(((lon - CENTER_LON) * M_PER_LON).toFixed(1)),
    Number((-(lat - CENTER_LAT) * M_PER_LAT).toFixed(1)),
  ];
}

const QUERY = `
[out:json][timeout:30];
(
  way["building"](${SOUTH},${WEST},${NORTH},${EAST});
  way["highway"~"^(primary|secondary|tertiary|unclassified|residential|pedestrian|living_street|service|footway)$"](${SOUTH},${WEST},${NORTH},${EAST});
  node["name"](${SOUTH},${WEST},${NORTH},${EAST});
);
out body;
>;
out skel qt;
`.trim();

const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

async function fetchOverpass() {
  const localCache = "/tmp/shibuya_osm_raw.json";
  if (fs.existsSync(localCache)) {
    const json = JSON.parse(fs.readFileSync(localCache, "utf8"));
    if (json && Array.isArray(json.elements) && json.elements.length > 50) {
      console.log(`Loaded ${json.elements.length} real OSM elements from ${localCache}`);
      return json;
    }
  }
  const osmUrl = `https://api.openstreetmap.org/api/0.6/map.json?bbox=${WEST},${SOUTH},${EAST},${NORTH}`;
  console.log("Fetching real Shibuya OSM from official API:", osmUrl);
  const res = await fetch(osmUrl, { headers: { "User-Agent": "KotobaShibuya3D/1.0" } });
  if (!res.ok) throw new Error(`OSM API HTTP ${res.status}`);
  const json = await res.json();
  console.log(`  -> Received ${json.elements.length} OSM elements!`);
  return json;
}

function classifyDistrict(x, z, name = "") {
  const n = (name || "").toLowerCase();
  if (n.includes("109")) return "shibuya109";
  if (n.includes("qfront") || n.includes("tsutaya")) return "scramble";
  if (n.includes("ヒカリエ") || n.includes("hikarie") || n.includes("スクランブルスクエア")) return "hikarie";
  if (n.includes("マークシティ") || n.includes("mark city")) return "markcity";
  if (n.includes("西武") || n.includes("seibu")) return "seibu";
  if (n.includes("渋谷駅") || n.includes("station")) return "station";

  if (x > 35 && z > -20) return "hikarie"; // East / Station & Hikarie
  if (x > 10 && z > 35) return "station";  // South-East Station & Hachiko
  if (x < -45 && z > 20) return "dogenzaka"; // South-West Dogenzaka / Mark City
  if (x < -30 && z < 15 && z > -55) return "shibuya109"; // West 109 / Bunkamura
  if (x < 15 && z < -30) return "centergai"; // North-West Center-gai
  if (x >= 15 && z < -25) return "seibu"; // North-East Seibu / Koen-dori
  return "scramble";
}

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

function polyArea(pts) {
  let a = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    a += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]);
  }
  return Math.abs(a) * 0.5;
}

function simplifyRing(pts, minDist = 1.8) {
  if (pts.length <= 4) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = out[out.length - 1];
    if (Math.hypot(pts[i][0] - prev[0], pts[i][1] - prev[1]) >= minDist) {
      out.push(pts[i]);
    }
  }
  return out;
}

function roadWidth(hw) {
  if (hw === "primary" || hw === "trunk") return 14;
  if (hw === "secondary") return 11;
  if (hw === "tertiary") return 8.5;
  if (hw === "pedestrian" || hw === "living_street") return 6.5;
  if (hw === "residential" || hw === "unclassified") return 6.0;
  if (hw === "service") return 4.2;
  return 2.6;
}

async function main() {
  const osm = await fetchOverpass();
  const nodes = new Map();
  for (const el of osm.elements) {
    if (el.type === "node") {
      nodes.set(el.id, { lat: el.lat, lon: el.lon, tags: el.tags || null });
    }
  }

  const buildings = [];
  const roads = [];
  const rawPois = [];

  for (const el of osm.elements) {
    if (el.type === "node" && el.tags && el.tags.name) {
      const [x, z] = project(el.lat, el.lon);
      if (Math.abs(x) <= HALF_M && Math.abs(z) <= HALF_M) {
        rawPois.push({
          name: el.tags["name:ja"] || el.tags.name,
          en: el.tags["name:en"] || "",
          kind: el.tags.amenity || el.tags.shop || el.tags.tourism || el.tags.railway || "place",
          x,
          z,
        });
      }
      continue;
    }

    if (el.type !== "way" || !el.nodes || el.nodes.length < 2) continue;
    const tags = el.tags || {};

    if (tags.building) {
      const pts = [];
      for (const nid of el.nodes) {
        const n = nodes.get(nid);
        if (!n) continue;
        pts.push(project(n.lat, n.lon));
      }
      if (pts.length < 3) continue;
      // Remove duplicate closing point if present
      if (pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) {
        pts.pop();
      }
      const simp = simplifyRing(pts, 1.5);
      if (simp.length < 3) continue;
      const area = polyArea(simp);
      if (area < 18) continue; // skip tiny kiosks/sheds

      let cx = 0, cz = 0;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [px, pz] of simp) {
        cx += px; cz += pz;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }
      cx = Number((cx / simp.length).toFixed(1));
      cz = Number((cz / simp.length).toFixed(1));
      if (Math.abs(cx) > HALF_M + 25 || Math.abs(cz) > HALF_M + 25) continue;

      let h = 0;
      if (tags.height) h = parseFloat(String(tags.height).replace(/[^\d.]/g, "")) || 0;
      if (!h && tags["building:levels"]) h = (parseFloat(tags["building:levels"]) || 4) * 3.8;
      if (!h) {
        // Plausible Shibuya height by footprint area
        h = area > 1200 ? 34 : area > 500 ? 24 : area > 200 ? 17 : 12;
      }
      h = Number(Math.max(7, Math.min(62, h)).toFixed(1));

      const name = tags["name:ja"] || tags.name || tags["name:en"] || "";
      const district = classifyDistrict(cx, cz, name);
      const isLandmark = /109|qfront|tsutaya|ヒカリエ|hikarie|スクランブル|西武|seibu|マークシティ|mark city|渋谷駅|magnet|modi|parco/i.test(name);

      buildings.push({
        id: el.id,
        name: name || undefined,
        district,
        landmark: isLandmark || undefined,
        h,
        cx,
        cz,
        bbox: [Number(minX.toFixed(1)), Number(minZ.toFixed(1)), Number(maxX.toFixed(1)), Number(maxZ.toFixed(1))],
        pts: simp,
      });
    } else if (tags.highway) {
      // Skip underground subway passages, stairs, indoor corridors, and private driveways
      const layer = parseInt(tags.layer || "0", 10);
      if (layer < 0 || tags.tunnel === "yes" || tags.indoor === "yes") continue;
      if (["steps", "elevator", "escalator", "corridor", "service", "path", "cycleway", "bridleway", "construction"].includes(tags.highway)) continue;
      const pts = [];
      for (const nid of el.nodes) {
        const n = nodes.get(nid);
        if (!n) continue;
        pts.push(project(n.lat, n.lon));
      }
      if (pts.length < 2) continue;
      roads.push({
        t: tags.highway,
        w: roadWidth(tags.highway),
        name: tags["name:ja"] || tags.name || undefined,
        pts,
      });
    }
  }

  // Keep iconic landmarks list for 3D signs & map labels
  const landmarks = [
    { id: "lm_scramble", name: "渋谷スクランブル交差点", sub: "SCRAMBLE CROSSING", x: 0, z: 0, color: "#00f0ff" },
    { id: "lm_hachiko", name: "ハチ公前広場", sub: "HACHIKO SQUARE", x: 18, z: 46, color: "#ffd53d" },
    { id: "lm_109", name: "SHIBUYA 109", sub: "FASHION TOWER", x: -78, z: -2, color: "#ff2a7a" },
    { id: "lm_qfront", name: "QFRONT / TSUTAYA", sub: "SHIBUYA VISION", x: -6, z: -42, color: "#00f0ff" },
    { id: "lm_centergai", name: "渋谷センター街", sub: "CENTER-GAI", x: -46, z: -68, color: "#47ff9c" },
    { id: "lm_dogenzaka", name: "道玄坂", sub: "DOGENZAKA", x: -95, z: 48, color: "#c084fc" },
    { id: "lm_station", name: "渋谷駅", sub: "SHIBUYA STATION", x: 54, z: 54, color: "#ff2a7a" },
    { id: "lm_hikarie", name: "渋谷ヒカリエ", sub: "HIKARIE OFFICE", x: 118, z: 18, color: "#38e8ff" },
    { id: "lm_seibu", name: "西武渋谷", sub: "SEIBU SHOPPING", x: 32, z: -78, color: "#ff9f43" },
  ];

  // Build walkable candidate spots from road vertices that are NOT inside any building (with 2.2m buffer)
  function isClear(x, z, margin = 2.0) {
    if (Math.abs(x) > HALF_M - 12 || Math.abs(z) > HALF_M - 12) return false;
    for (const b of buildings) {
      const [minX, minZ, maxX, maxZ] = b.bbox;
      if (x >= minX - margin && x <= maxX + margin && z >= minZ - margin && z <= maxZ + margin) {
        if (pointInPoly(x, z, b.pts)) return false;
        // Also avoid being too tight against polygon vertices
        for (const [vx, vz] of b.pts) {
          if (Math.hypot(x - vx, z - vz) < margin) return false;
        }
      }
    }
    return true;
  }

  const roadAnchors = [];
  for (const r of roads) {
    if (r.t === "footway" || r.t === "pedestrian" || r.t === "secondary" || r.t === "tertiary" || r.t === "primary" || r.t === "residential" || r.t === "unclassified" || r.t === "living_street") {
      for (let i = 0; i < r.pts.length; i++) {
        const [x, z] = r.pts[i];
        if (isClear(x, z, 1.8)) {
          roadAnchors.push({ x, z, t: r.t, district: classifyDistrict(x, z) });
        }
      }
    }
  }

  console.log(`Processed: ${buildings.length} real OSM buildings, ${roads.length} roads, ${roadAnchors.length} walkable anchors, ${rawPois.length} POIs`);

  // Stitch connected major avenue ways into long continuous drivable routes (>= 110m) so cars NEVER ping-pong!
  function polyLength(pts) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return total;
  }

  const majorWays = roads
    .filter((r) => ["primary", "secondary", "tertiary"].includes(r.t) && r.pts.length >= 2)
    .map((r) => ({ name: r.name || "", pts: r.pts.map((p) => [p[0], p[1]]), used: false }));

  const stitchedRoutes = [];
  for (const seed of majorWays) {
    if (seed.used) continue;
    seed.used = true;
    let chain = seed.pts.slice();

    let extended = true;
    while (extended) {
      extended = false;
      const tail = chain[chain.length - 1];
      const prev = chain[chain.length - 2];
      const tdx = tail[0] - prev[0], tdz = tail[1] - prev[1];
      const tLen = Math.hypot(tdx, tdz) || 1;

      let bestIdx = -1, bestRev = false, bestScore = -1;
      for (let i = 0; i < majorWays.length; i++) {
        const cand = majorWays[i];
        if (cand.used) continue;
        if (seed.name && cand.name && seed.name !== cand.name) continue;
        const first = cand.pts[0];
        const last = cand.pts[cand.pts.length - 1];
        const dStart = Math.hypot(first[0] - tail[0], first[1] - tail[1]);
        const dEnd = Math.hypot(last[0] - tail[0], last[1] - tail[1]);
        if (dStart < 4.5) {
          const ndx = cand.pts[1][0] - first[0], ndz = cand.pts[1][1] - first[1];
          const dot = (tdx * ndx + tdz * ndz) / (tLen * (Math.hypot(ndx, ndz) || 1));
          if (dot > 0.35 && dot > bestScore) { bestScore = dot; bestIdx = i; bestRev = false; }
        } else if (dEnd < 4.5) {
          const prevC = cand.pts[cand.pts.length - 2];
          const ndx = prevC[0] - last[0], ndz = prevC[1] - last[1];
          const dot = (tdx * ndx + tdz * ndz) / (tLen * (Math.hypot(ndx, ndz) || 1));
          if (dot > 0.35 && dot > bestScore) { bestScore = dot; bestIdx = i; bestRev = true; }
        }
      }
      if (bestIdx >= 0) {
        const next = majorWays[bestIdx];
        next.used = true;
        const addPts = bestRev ? next.pts.slice().reverse() : next.pts;
        chain = chain.concat(addPts.slice(1));
        extended = true;
      }
    }

    const len = polyLength(chain);
    if (len >= 110) {
      stitchedRoutes.push({ name: seed.name || "渋谷大通り", len: Math.round(len), pts: chain });
    }
  }
  stitchedRoutes.sort((a, b) => b.len - a.len);
  console.log("Stitched long drivable avenues:", stitchedRoutes.map((r) => `${r.name}(${r.len}m)`).join(" | "));

  // Save compact shibuya_osm.json
  const outOsm = {
    meta: {
      centerLat: CENTER_LAT,
      centerLon: CENTER_LON,
      halfSizeM: HALF_M,
      source: "OpenStreetMap contributors (ODbL)",
      buildingCount: buildings.length,
      roadCount: roads.length,
    },
    landmarks,
    buildings,
    roads,
    vehicleRoutes: stitchedRoutes.slice(0, 8),
  };

  const dataDir = path.resolve("game/data");
  fs.writeFileSync(path.join(dataDir, "shibuya_osm.json"), JSON.stringify(outOsm));

  // --- GENERATE 55 INDIVIDUAL VOICED NPCS ON REAL SHIBUYA STREETS ---
  const keigoAll = JSON.parse(fs.readFileSync(path.join(dataDir, "keigo.json"), "utf8"));
  const animeAll = JSON.parse(fs.readFileSync(path.join(dataDir, "anime_quotes.json"), "utf8")).items;

  const voicedKeigo = keigoAll.filter((l) => l.audioFiles && l.audioFiles.some(Boolean));
  const voicedAnime = animeAll.filter((q) => !!q.audio);
  console.log(`Placing ${voicedKeigo.length} voiced Keigo NPCs + ${voicedAnime.length} voiced Anime NPCs = ${voicedKeigo.length + voicedAnime.length} total NPCs`);

  // Curated target coordinates on real Shibuya map for each Keigo scenario!
  const KEIGO_TARGETS = {
    // Station & Hachiko Square
    "lost-property": { x: 46, z: 42, zone: "渋谷駅", role: "역무원", outfit: 0x1d4ed8, hat: "cap" },
    "direction-polite": { x: 16, z: 34, zone: "ハチ公前", role: "시부야 행인", outfit: 0x0ea5e9, hat: "none" },
    "taxi-direction": { x: 30, z: 66, zone: "택시 승강장", role: "택시 기사", outfit: 0x334155, hat: "cap" },
    "excuse-me-pass": { x: 4, z: 12, zone: "스크램블 교차로", role: "통근객", outfit: 0x475569, hat: "none" },
    "tour-guide": { x: 24, z: 50, zone: "ハチ公 동상 앞", role: "관광 가이드", outfit: 0x10b981, hat: "beret" },
    // Center-gai & Food / Culture
    "restaurant-order": { x: -34, z: -48, zone: "센터가이 식당가", role: "레스토랑 점원", outfit: 0xf59e0b, hat: "chef" },
    "hair-salon": { x: -58, z: -86, zone: "스페인자카", role: "헤어 디자이너", outfit: 0xec4899, hat: "none" },
    "cinema-ticket": { x: -82, z: -46, zone: "TOHO 시네마 앞", role: "극장 스태프", outfit: 0xe11d48, hat: "cap" },
    // SHIBUYA 109 & Seibu Shopping
    "dept-store": { x: -66, z: -12, zone: "SHIBUYA 109 앞", role: "백화점 안내원", outfit: 0xdb2777, hat: "beret" },
    "item-return": { x: 24, z: -64, zone: "세이부 백화점", role: "매장 직원", outfit: 0xf97316, hat: "none" },
    "electronics-repair": { x: 46, z: -42, zone: "가전 거리", role: "수리 엔지니어", outfit: 0x0284c7, hat: "cap" },
    "pharmacy": { x: -24, z: -26, zone: "QFRONT 약국", role: "약사", outfit: 0x22c55e, hat: "none" },
    "bank-transaction": { x: 18, z: -26, zone: "교차로 은행 앞", role: "은행 직원", outfit: 0x1e3a8a, hat: "none" },
    // Dogenzaka Hotel & Clinic
    "hotel-checkin": { x: -86, z: 34, zone: "도겐자카 호텔", role: "호텔 프런트", outfit: 0x7c3aed, hat: "cap" },
    "ryokan-etiquette": { x: -108, z: 52, zone: "도겐자카 안쪽", role: "료칸 여주인", outfit: 0xbe185d, hat: "none" },
    "clinic-visit": { x: -64, z: 58, zone: "도겐자카 클리닉", role: "간호사", outfit: 0x14b8a6, hat: "none" },
    // Hikarie & Mark City Business Office District
    "greeting-boss": { x: 88, z: 16, zone: "히카리에 앞", role: "곰 부장님", outfit: 0x1e293b, hat: "none" },
    "business-card": { x: 102, z: 28, zone: "히카리에 로비", role: "거래처 팀장", outfit: 0x334155, hat: "none" },
    "phone-call": { x: 76, z: -6, zone: "미야마스자카", role: "오피스 선배", outfit: 0x0f766e, hat: "none" },
    "client-visit": { x: 96, z: -18, zone: "오피스 빌딩 앞", role: "접수 담당자", outfit: 0x6366f1, hat: "none" },
    "apology-delay": { x: 64, z: 18, zone: "시부야역 동구", role: "프로젝트 매니저", outfit: 0x4338ca, hat: "none" },
    "meeting-room": { x: 112, z: 4, zone: "히카리에 타워", role: "총무 직원", outfit: 0x3b82f6, hat: "none" },
    "job-interview": { x: -56, z: 24, zone: "마크시티 입구", role: "면접관", outfit: 0x1f2937, hat: "none" },
    "invitation-refusal": { x: -24, z: 36, zone: "마크시티 광장", role: "대학 선배", outfit: 0x8b5cf6, hat: "none" },
  };

  // Anime persona district anchors
  const ANIME_ZONE_CENTERS = {
    hero: { x: -12, z: -12, zone: "스크램블 북측", color: 0xf59e0b },
    rival: { x: -58, z: -24, zone: "109 골목", color: 0x38bdf8 },
    master: { x: 26, z: 44, zone: "하치코 광장", color: 0xf97316 },
    tsundere: { x: -42, z: -72, zone: "센터가이", color: 0xf43f5e },
    villain: { x: -92, z: 24, zone: "도겐자카 밤거리", color: 0xa855f7 },
    mystic: { x: 42, z: -78, zone: "세이부 뒷골목", color: 0x10b981 },
    sports: { x: 68, z: -48, zone: "미야시타 방면", color: 0xfb7185 },
    pilot: { x: 52, z: 72, zone: "시부야역 남측", color: 0x6366f1 },
  };

  const placedCoords = [];

  function findBestClearAnchor(tx, tz, minSpacing = 12) {
    // Prefer closest clear OSM road anchor not too close to already placed NPCs
    let best = null;
    let bestScore = Infinity;
    for (const a of roadAnchors) {
      const dTarget = Math.hypot(a.x - tx, a.z - tz);
      let tooClose = false;
      for (const p of placedCoords) {
        if (Math.hypot(a.x - p[0], a.z - p[1]) < minSpacing) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      if (dTarget < bestScore) {
        bestScore = dTarget;
        best = a;
      }
    }
    if (!best) {
      // Spiral fallback around target
      for (let r = 2; r <= 60; r += 3) {
        for (let ang = 0; ang < Math.PI * 2; ang += Math.PI / 6) {
          const cx = Number((tx + Math.cos(ang) * r).toFixed(1));
          const cz = Number((tz + Math.sin(ang) * r).toFixed(1));
          if (!isClear(cx, cz, 1.5)) continue;
          if (placedCoords.some((p) => Math.hypot(cx - p[0], cz - p[1]) < 8)) continue;
          best = { x: cx, z: cz };
          break;
        }
        if (best) break;
      }
    }
    const finalPt = best ? [best.x, best.z] : [tx, tz];
    placedCoords.push(finalPt);
    return finalPt;
  }

  const npcs = [];

  // 1) Place all 24 voiced Keigo NPCs
  for (const lesson of voicedKeigo) {
    const cfg = KEIGO_TARGETS[lesson.id] || { x: 0, z: 20, zone: "시부야", role: "시부야 주민", outfit: 0x0ea5e9, hat: "none" };
    const [x, z] = findBestClearAnchor(cfg.x, cfg.z, 13);
    const firstLine = lesson.dialogue && lesson.dialogue[0];
    npcs.push({
      id: `npc_keigo_${lesson.id}`,
      type: "keigo",
      refId: lesson.id,
      name: cfg.role,
      title: lesson.title,
      zone: cfg.zone,
      category: lesson.category,
      icon: lesson.thumbnail || "💬",
      greeting: firstLine ? firstLine.text.slice(0, 22) : lesson.title,
      x,
      z,
      outfit: cfg.outfit,
      hat: cfg.hat,
    });
  }

  // 2) Place all 31 voiced Anime Quote NPCs
  const personaIdx = {};
  for (const q of voicedAnime) {
    const pId = q.animeId || "hero";
    const idx = personaIdx[pId] || 0;
    personaIdx[pId] = idx + 1;
    const base = ANIME_ZONE_CENTERS[pId] || ANIME_ZONE_CENTERS.hero;
    const angle = idx * 1.6 + 0.4;
    const spread = 18 + idx * 14;
    const tx = base.x + Math.cos(angle) * spread;
    const tz = base.z + Math.sin(angle) * spread;
    const [x, z] = findBestClearAnchor(tx, tz, 13);
    npcs.push({
      id: `npc_anime_${q.id}`,
      type: "anime",
      refId: q.id,
      name: q.characterKo,
      title: `[${q.animeTitleKo}] ${q.tag}`,
      zone: base.zone,
      category: pId,
      icon: "🎬",
      greeting: q.quoteJa.slice(0, 22),
      x,
      z,
      outfit: base.color,
      hat: pId === "master" ? "glasses" : pId === "villain" ? "cape" : "none",
    });
  }

  fs.writeFileSync(path.join(dataDir, "shibuya_npcs.json"), JSON.stringify(npcs));
  console.log(`Saved game/data/shibuya_osm.json and game/data/shibuya_npcs.json (${npcs.length} voiced NPCs)!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
