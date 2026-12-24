(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;
  // Cycle 191: canvas textures bypass the i18n DOM observer, so
  // Korean canvas labels must go through KotobaI18n.t() at draw time
  // (locale switch reloads the page, so creation-time is exact).
  const tKo = (s) => (window.KotobaI18n ? window.KotobaI18n.t(String(s == null ? '' : s)) : String(s == null ? '' : s));

  // Cycle 70 saturation budget: walls stay paper-like, windows stay sky-like,
  // and each district spends colour on one recognisable accent only.
  const DISTRICT_PALETTE = {
    scramble:   { wall: '#f6efe4', roof: 0xe6ccb2, accent: 0x6fa8bd, accentHex: '#5b9db8', win: '#9fcddd' },
    shibuya109: { wall: '#f8e8e9', roof: 0xe8b7bf, accent: 0xd96c75, accentHex: '#d96c75', win: '#b8d4de' },
    centergai:  { wall: '#fff3d6', roof: 0xe3c078, accent: 0x5f9e6e, accentHex: '#4f8a5f', win: '#a9cfd6' },
    dogenzaka:  { wall: '#f8e5d8', roof: 0xd9a184, accent: 0xa97884, accentHex: '#9a6a78', win: '#c4c4cf' },
    station:    { wall: '#f0e2d0', roof: 0xd4a373, accent: 0xc96f5a, accentHex: '#c96f5a', win: '#a9c6d4' },
    hikarie:    { wall: '#e8f0f0', roof: 0xa9c6c4, accent: 0x5d8296, accentHex: '#4f768c', win: '#93b8c6' },
    markcity:   { wall: '#f7ead9', roof: 0xddb892, accent: 0xd98d5f, accentHex: '#c97a4e', win: '#9fcddd' },
    seibu:      { wall: '#faedcd', roof: 0xd4a373, accent: 0xc97a4e, accentHex: '#b7791f', win: '#b5d0cb' }
  };

  const CELL_SIZE = 24;
  let osmData = null;
  let grid = new Map();
  let halfSize = 175;
  let minimapBaseCanvas = null;
  let fullMapBaseCanvas = null;
  let buildingMatPairs = {}; // { district: { dayMat, nightMat, meshes: [] } }
  let allBuildingMeshes = [];
  let groundMesh = null;
  let groundTexDay = null;
  let groundTexNight = null;
  let cleanRoadsCache = null; // { vehRoads, walkRoads, plazaPolys, intersections }
  let activeBuildings = []; // sanitized runtime building list (dedupe / infra / hero hosts removed)
  let buildingSanitizeStats = null;
  // Static collider registry (cycle 29): every solid visual that is not an
  // OSM building — hero landmarks, shopfront shells, gates, street props —
  // registers here so collision and visuals share one source of truth.
  // Entries are { pts, bbox } polygons or { circle:{x,z,r}, bbox }, tagged
  // with group ('world'|'shop'|'props') for rebuild clearing and scope
  // ('building' blocks vehicles/pedestrian routes too, 'prop' only the
  // player, so guardrails never cut a vehicle route).
  let staticColliders = [];
  let plazaFootprints = []; // dropped host/deck outlines kept as ground paving
  let roadClipStats = null;

  function isWalkRoadType(t) {
    return t === 'pedestrian' || t === 'footway' || t === 'living_street';
  }

  function distToSegment(px, pz, ax, az, bx, bz) {
    const cp = closestPointOnSegment(px, pz, ax, az, bx, bz);
    return { dist: Math.hypot(px - cp[0], pz - cp[1]), pt: cp };
  }

  function polyLength(pts) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    return total;
  }

  function cleanAndAnalyzeRoads(osm) {
    const raw = (osm.roads || []).filter((r) => r.pts && r.pts.length >= 2);
    const vehRoads = [];
    const walkRaw = [];
    const plazaPolys = [];

    for (const r of raw) {
      // Drop elevated overpass decks that look like floating disconnected ribbons on ground level
      if (r.name && /デッキ/.test(r.name)) continue;
      const pts = r.pts.map((p) => [p[0], p[1]]);
      if (isWalkRoadType(r.t)) {
        const p0 = pts[0], pLast = pts[pts.length - 1];
        if (pts.length >= 4 && Math.hypot(p0[0] - pLast[0], p0[1] - pLast[1]) < 1.2) {
          plazaPolys.push({ t: r.t, w: r.w, name: r.name, pts });
        } else {
          walkRaw.push({ t: r.t, w: r.w, name: r.name, pts });
        }
      } else {
        // Center-gai entrance segment (unclassified) seamlessly joins pedestrian Center-gai
        if (r.name === '渋谷センター街') {
          walkRaw.push({ t: 'pedestrian', w: 6.8, name: r.name, pts });
        } else {
          vehRoads.push({ t: r.t, w: r.w, name: r.name, pts });
        }
      }
    }

    // Helper: nearest point on road list excluding index skipIdx
    function nearestOnRoads(px, pz, list, skipIdx) {
      let bestD = Infinity, bestPt = null;
      for (let i = 0; i < list.length; i++) {
        if (i === skipIdx) continue;
        const pts = list[i].pts;
        for (let j = 0; j < pts.length - 1; j++) {
          const res = distToSegment(px, pz, pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1]);
          if (res.dist < bestD) { bestD = res.dist; bestPt = res.pt; }
        }
      }
      return { dist: bestD, pt: bestPt };
    }

    // 1) Stitch broken vehicular gaps (e.g. NW residential gap ~8.7m) cleanly without crossing buildings
    for (let i = 0; i < vehRoads.length; i++) {
      const r = vehRoads[i];
      for (const isStart of [true, false]) {
        const ep = isStart ? r.pts[0] : r.pts[r.pts.length - 1];
        if (Math.abs(ep[0]) > halfSize - 8 || Math.abs(ep[1]) > halfSize - 8) continue;
        const near = nearestOnRoads(ep[0], ep[1], vehRoads, i);
        if (near.pt && near.dist > 1.0 && near.dist <= 15.0) {
          if (segmentClear(ep[0], ep[1], near.pt[0], near.pt[1], 0.35)) {
            if (isStart) r.pts.unshift([near.pt[0], near.pt[1]]);
            else r.pts.push([near.pt[0], near.pt[1]]);
          }
        }
      }
    }

    // 2) Heal near-miss footway gaps & drop isolated short floating stubs
    const allForSnap = vehRoads.concat(walkRaw);
    const walkRoads = [];
    for (let i = 0; i < walkRaw.length; i++) {
      const r = walkRaw[i];
      const len = polyLength(r.pts);
      let connectedEnds = 0;
      const globalIdx = vehRoads.length + i;

      for (const isStart of [true, false]) {
        const ep = isStart ? r.pts[0] : r.pts[r.pts.length - 1];
        if (Math.abs(ep[0]) > halfSize - 6 || Math.abs(ep[1]) > halfSize - 6) {
          connectedEnds++;
          continue;
        }
        const near = nearestOnRoads(ep[0], ep[1], allForSnap, globalIdx);
        if (near.dist <= 1.8) {
          connectedEnds++;
        } else if (near.pt && near.dist <= 10.5) {
          if (segmentClear(ep[0], ep[1], near.pt[0], near.pt[1], 0.3)) {
            if (isStart) r.pts.unshift([near.pt[0], near.pt[1]]);
            else r.pts.push([near.pt[0], near.pt[1]]);
            connectedEnds++;
          }
        }
      }
      // Drop tiny floating stubs that don't connect cleanly at both ends
      if (len < 13 && connectedEnds < 2) continue;
      if (len < 22 && connectedEnds === 0) continue;
      walkRoads.push(r);
    }

    // 3) Clip every road to building-clear runs (cycle 29). OSM footways
    // include indoor/station concourse passages and vehicular centrelines
    // pass under station blocks; painting those verbatim made roads end
    // at walls the player could not pass. The clipped lists are shared by
    // ground painting, prop placement and pedestrian routes, so a painted
    // road is always a walkable road. (No-op before the spatial index
    // exists, e.g. a bare renderMapCanvas call.)
    const clippedVeh = clipRoadsToBuildings(vehRoads, 0.25, 8);
    const clippedWalk = clipRoadsToBuildings(walkRoads, 0.35, 5);
    vehRoads.length = 0; vehRoads.push(...clippedVeh.roads);
    walkRoads.length = 0; walkRoads.push(...clippedWalk.roads);
    roadClipStats = {
      vehCutM: Math.round(clippedVeh.cutM), walkCutM: Math.round(clippedWalk.cutM),
      vehKeptM: Math.round(clippedVeh.keptM), walkKeptM: Math.round(clippedWalk.keptM)
    };

    // 4) Detect major vehicular intersections (for crisp crosswalks, stop bars, and 3D traffic signals!)
    const intersections = [];
    for (let i = 0; i < vehRoads.length; i++) {
      for (let j = i + 1; j < vehRoads.length; j++) {
        const r1 = vehRoads[i], r2 = vehRoads[j];
        for (let a = 0; a < r1.pts.length; a++) {
          const p1 = r1.pts[a];
          if (Math.abs(p1[0]) > halfSize - 12 || Math.abs(p1[1]) > halfSize - 12) continue;
          if (Math.hypot(p1[0], p1[1]) < 13.5) continue; // Scramble Crossing handled separately
          for (let b = 0; b < r2.pts.length; b++) {
            const p2 = r2.pts[b];
            if (Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) < 1.5) {
              // Compute segment angles to confirm a true crossing/T-junction (not colinear stitch)
              const p1Other = a > 0 ? r1.pts[a - 1] : r1.pts[a + 1];
              const p2Other = b > 0 ? r2.pts[b - 1] : r2.pts[b + 1];
              const v1x = p1Other[0] - p1[0], v1z = p1Other[1] - p1[1];
              const v2x = p2Other[0] - p2[0], v2z = p2Other[1] - p2[1];
              const l1 = Math.hypot(v1x, v1z) || 1, l2 = Math.hypot(v2x, v2z) || 1;
              const cosA = Math.abs((v1x * v2x + v1z * v2z) / (l1 * l2));
              if (cosA < 0.72) {
                if (!intersections.some((q) => Math.hypot(q.x - p1[0], q.z - p1[1]) < 14)) {
                  const ang1 = Math.atan2(v1z, v1x);
                  const ang2 = Math.atan2(v2z, v2x);
                  const maxW = Math.max(r1.w, r2.w, 7.2);
                  intersections.push({ x: p1[0], z: p1[1], ang1, ang2, w: maxW });
                }
              }
            }
          }
        }
      }
    }

    cleanRoadsCache = { vehRoads, walkRoads, plazaPolys, intersections };
    return cleanRoadsCache;
  }

  // Pedestrian-only ground painted OVER the asphalt (cycle 295): the
  // scramble disc is the start village (spawn, NPCs, zebra paint) and
  // the Hachiko mosaic circle is a plaza, yet the raw 神宮通り vehicle
  // routes run straight through both (28m across the scramble, past
  // the spawn point, and 21m across the plaza). Vehicle routes are
  // cut at these zones in shibuya-props clearRuns. Plaza footprints /
  // plaza polys are painted UNDER the roads, so they are not zones.
  const PEDESTRIAN_ZONES = [
    { x: 0, z: 0, r: 17 },        // scramble crossing / start village
    { x: 18, z: 46, r: 12.5 }     // Hachiko Square mosaic plaza
  ];

  function isPedestrianZone(x, z, margin) {
    const m = margin || 0;
    for (const zone of PEDESTRIAN_ZONES) {
      if (Math.hypot(x - zone.x, z - zone.z) < zone.r + m) return true;
    }
    return false;
  }

  function isOnVehicularRoad(x, z, extraPad) {
    const pad = extraPad !== undefined ? extraPad : 0.9;
    // Scramble Crossing plaza asphalt core
    if (Math.hypot(x, z) < 15.2 + pad) return true;
    if (!cleanRoadsCache) return false;
    for (const r of cleanRoadsCache.vehRoads) {
      const hw = Math.max(r.w, 6.4) * 0.5 + pad;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const res = distToSegment(x, z, r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1]);
        if (res.dist < hw) return true;
      }
    }
    return false;
  }

  function findSidewalkPos(x, z, searchMaxR) {
    const maxR = searchMaxR || 16;
    if (!isOnVehicularRoad(x, z, 1.0) && isPointClear(x, z, 1.5)) return { x, z };
    for (let rad = 2.5; rad <= maxR; rad += 2.0) {
      for (let step = 0; step < 16; step++) {
        const a = (step / 16) * Math.PI * 2;
        const cx = x + Math.cos(a) * rad;
        const cz = z + Math.sin(a) * rad;
        if (Math.abs(cx) > halfSize - 10 || Math.abs(cz) > halfSize - 10) continue;
        if (!isOnVehicularRoad(cx, cz, 1.1) && isPointClear(cx, cz, 1.6)) {
          return { x: cx, z: cz };
        }
      }
    }
    return resolveCollision(x, z, 1.6);
  }

  function cellKey(cx, cz) { return `${cx},${cz}`; }

  function pointInPoly(px, pz, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], zi = pts[i][1];
      const xj = pts[j][0], zj = pts[j][1];
      const intersect = ((zi > pz) !== (zj > pz)) &&
        (px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function closestPointOnSegment(px, pz, ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz;
    if (len2 < 1e-6) return [ax, az];
    let t = ((px - ax) * dx + (pz - az) * dz) / len2;
    t = Math.max(0, Math.min(1, t));
    return [ax + t * dx, az + t * dz];
  }

  function polyArea(pts) {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(a * 0.5);
  }

  function distToPolyEdge(px, pz, pts) {
    let best = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], c = pts[(i + 1) % pts.length];
      const cp = closestPointOnSegment(px, pz, a[0], a[1], c[0], c[1]);
      const d = Math.hypot(px - cp[0], pz - cp[1]);
      if (d < best) best = d;
    }
    return best;
  }

  // --- Static collider registry -------------------------------------------
  function colliderBbox(pts) {
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const [x, z] of pts) {
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    return [minX, minZ, maxX, maxZ];
  }

  function indexEntry(entry) {
    const [minX, minZ, maxX, maxZ] = entry.bbox;
    const x0 = Math.floor((minX - 6) / CELL_SIZE);
    const x1 = Math.floor((maxX + 6) / CELL_SIZE);
    const z0 = Math.floor((minZ - 6) / CELL_SIZE);
    const z1 = Math.floor((maxZ + 6) / CELL_SIZE);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gz = z0; gz <= z1; gz++) {
        const k = cellKey(gx, gz);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(entry);
      }
    }
  }

  // spec: { type:'circle', x, z, r } | { type:'box', x, z, w, d, yaw }
  //     | { type:'poly', pts }   (box yaw follows THREE rotation.y)
  function addStaticCollider(spec) {
    if (!spec) return null;
    const entry = {
      _collider: true,
      group: spec.group || 'world',
      scope: spec.scope || 'building',
      label: spec.label || ''
    };
    if (spec.type === 'circle') {
      entry.circle = { x: spec.x, z: spec.z, r: spec.r };
      entry.bbox = [spec.x - spec.r, spec.z - spec.r, spec.x + spec.r, spec.z + spec.r];
    } else if (spec.type === 'box') {
      const yaw = spec.yaw || 0;
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const hw = spec.w / 2, hd = spec.d / 2;
      entry.pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => [
        spec.x + lx * cos + lz * sin,
        spec.z - lx * sin + lz * cos
      ]);
      entry.bbox = colliderBbox(entry.pts);
    } else if (spec.type === 'poly' && spec.pts && spec.pts.length >= 3) {
      entry.pts = spec.pts;
      entry.bbox = colliderBbox(spec.pts);
    } else {
      return null;
    }
    staticColliders.push(entry);
    indexEntry(entry);
    return entry;
  }

  function clearStaticColliders(group) {
    if (!group) {
      staticColliders = [];
      return;
    }
    staticColliders = staticColliders.filter((e) => e.group !== group);
    // Rebuild the grid from buildings + remaining colliders.
    buildSpatialIndex(activeBuildings);
  }

  // Collider specs for the hero landmarks (kept pure so the audit script
  // measures exactly what the game registers).
  function heroColliderSpecs() {
    return [
      { type: 'circle', x: -79.5, z: -24.5, r: 5.55, label: '109 turret' },
      { type: 'box', x: 96, z: 24, w: 18.7, d: 16.7, yaw: 0, label: 'Hikarie base' }
    ];
  }

  // Distant skyline backdrop plan (kept pure for the map audit). The ring
  // is placed by radial distance, but the playable map is a square: at
  // diagonal angles a 208m ring centre can still sit well inside the
  // ±169m hedge square (the NW tower landed at (-150,-145), a plain grey
  // walk-through block across the Okushibuya road — user feedback
  // 2026-12-21). Backdrop towers have no collider by design, so any tower
  // whose rotated footprint intersects the hedge square is excluded from
  // rendering entirely instead of being left as a pass-through building.
  function skylineTowerPlan(halfSizeValue) {
    const bound = (halfSizeValue || halfSize) - 6 + 0.65;
    const square = [[-bound, -bound], [bound, -bound], [bound, bound], [-bound, bound]];
    const project = (pts, ax, az) => {
      let lo = Infinity, hi = -Infinity;
      for (const [x, z] of pts) {
        const v = x * ax + z * az;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      return [lo, hi];
    };
    const intersectsSquare = (pts) => {
      const axes = [[1, 0], [0, 1]];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const len = Math.hypot(dx, dz) || 1;
        axes.push([-dz / len, dx / len]);
      }
      return axes.every(([ax, az]) => {
        const [lo, hi] = project(pts, ax, az);
        const [sqLo, sqHi] = project(square, ax, az);
        return hi >= sqLo && sqHi >= lo;
      });
    };
    const towers = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.14;
      const dist = 208 + (i % 3) * 16;
      const w = 18 + (i % 4) * 7;
      const h = 16 + (i % 5) * 6;
      const d = 14 + (i % 3) * 6;
      const x = Math.cos(a) * dist;
      const z = Math.sin(a) * dist;
      const yaw = -a;
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]
        .map(([lx, lz]) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos]);
      towers.push({
        index: i, x, z, w, h, d, yaw, pts,
        intersectsPlayable: intersectsSquare(pts)
      });
    }
    return towers;
  }

  // Shopfront shell + ground-contact protrusions for one shop. The door
  // apron (local z > 1.1, |x| < 1.2) stays open for interaction.
  function shopColliderSpecs(s, w) {
    const yaw = s.yaw || 0;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const at = (lx, lz) => [s.wx + lx * cos + lz * sin, s.wz - lx * sin + lz * cos];
    const specs = [];
    const [sx, sz] = at(0, 0.14);
    specs.push({ type: 'box', x: sx, z: sz, w: w + 0.12, d: 0.72, yaw, group: 'shop', label: s.id + ' surround' });
    // Display racks / ATM / banners / stands sit at |x| ~ 0.33-0.44w, z 1.2-1.9.
    for (const side of [-1, 1]) {
      const [px, pz] = at(side * w * 0.37, 1.5);
      specs.push({ type: 'box', x: px, z: pz, w: 1.15, d: 0.85, yaw, group: 'shop', label: s.id + ' front prop' });
    }
    if (s.id === 'shop_hotel' || s.id === 'shop_seibu') {
      for (const side of [-1, 1]) {
        const [px, pz] = at(side * w * 0.46, 2.52);
        specs.push({ type: 'circle', x: px, z: pz, r: 0.22, group: 'shop', label: s.id + ' portico column' });
      }
    }
    return specs;
  }

  // Split a polyline into runs whose 1m samples keep `margin` from every
  // building-scope collider and stay inside the map box. Shared by road
  // clipping, vehicle routes and pedestrian routes.
  function clearRuns(pts, margin, scope) {
    const runs = [];
    let cur = [];
    const flush = () => { if (cur.length >= 2) runs.push(cur); cur = []; };
    for (let k = 0; k < pts.length - 1; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(1, Math.ceil(len / 0.5));
      for (let sIdx = k === 0 ? 0 : 1; sIdx <= steps; sIdx++) {
        const t = sIdx / steps;
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        const clear = Math.abs(x) <= halfSize && Math.abs(z) <= halfSize &&
          isPointClear(x, z, margin, scope);
        if (clear) cur.push([x, z]);
        else flush();
      }
    }
    flush();
    return runs;
  }

  // Decimate a sampled run, but only accept a chord when the chord
  // itself stays building-clear — plain angle decimation cut corners
  // through concave building edges.
  function simplifyRun(pts) {
    if (pts.length <= 2) return pts;
    const chordClear = (a, b) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(1, Math.ceil(len / 0.5));
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (!isPointClear(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.05, 'building')) return false;
      }
      return true;
    };
    const out = [pts[0]];
    let anchor = 0;
    for (let i = 2; i < pts.length; i++) {
      const a = pts[anchor], prev = pts[i - 1], cur = pts[i];
      const tooLong = Math.hypot(cur[0] - a[0], cur[1] - a[1]) > 12;
      // Deviation cap: chords must hug the original path, not shortcut
      // across open ground away from the painted route.
      let deviates = false;
      for (let j = anchor + 1; j < i && !deviates; j++) {
        if (distToSegment(pts[j][0], pts[j][1], a[0], a[1], cur[0], cur[1]).dist > 1.2) deviates = true;
      }
      if (tooLong || deviates || !chordClear(a, cur)) {
        out.push(prev);
        anchor = i - 1;
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  function clipRoadsToBuildings(roads, margin, minLen) {
    if (!grid.size) {
      return { roads, cutM: 0, keptM: roads.reduce((s, r) => s + polyLength(r.pts), 0) };
    }
    const out = [];
    let cutM = 0, keptM = 0;
    for (const r of roads) {
      const total = polyLength(r.pts);
      let kept = 0;
      for (const run of clearRuns(r.pts, margin, 'building')) {
        const len = polyLength(run);
        if (len < minLen) continue;
        kept += len;
        out.push({ t: r.t, w: r.w, name: r.name, pts: simplifyRun(run) });
      }
      keptM += kept;
      cutM += Math.max(0, total - kept);
    }
    return { roads: out, cutM, keptM };
  }

  function distBand(x, z) {
    const d = Math.hypot(x, z - 6);
    return d < 50 ? 0 : d < 100 ? 1 : d < 150 ? 2 : 3;
  }

  // Stratified pedestrian route plan (cycle 29): footway routes plus
  // sidewalk routes offset from vehicular roads, quota'd per distance
  // band so the map edge has people too. Every route is a building-clear
  // run, so pedestrians never walk through walls.
  function planPedestrianRoutes(walkRoads, vehRoads) {
    const quotas = [5, 7, 8, 8];
    const candidates = [[], [], [], []];
    const consider = (pts, source) => {
      for (const run of clearRuns(pts, 0.45, 'building')) {
        const len = polyLength(run);
        if (len < 14) continue;
        const mid = run[Math.floor(run.length / 2)];
        if (Math.abs(mid[0]) > 166 || Math.abs(mid[1]) > 166) continue;
        candidates[distBand(mid[0], mid[1])].push({
          pts: simplifyRun(run), len, source, mx: mid[0], mz: mid[1]
        });
      }
    };
    for (const r of walkRoads || []) consider(r.pts, 'footway');
    for (const r of vehRoads || []) {
      // Sidewalk line just outside the painted curb, both sides.
      const off = Math.max(r.w, 6.6) * 0.5 + 1.5;
      for (const side of [1, -1]) {
        const pts = r.pts.map((p, i) => {
          const a = r.pts[Math.max(0, i - 1)], b = r.pts[Math.min(r.pts.length - 1, i + 1)];
          const dx = b[0] - a[0], dz = b[1] - a[1];
          const len = Math.hypot(dx, dz) || 1;
          return [p[0] + (-dz / len) * off * side, p[1] + (dx / len) * off * side];
        });
        consider(pts, 'sidewalk');
      }
    }
    const plan = [];
    for (let band = 0; band < 4; band++) {
      // Prefer a footway/sidewalk mix, longer routes, spread by quadrant.
      const pool = candidates[band].sort((p, q) => q.len - p.len);
      const picked = [];
      const quadrants = new Set();
      for (const pass of [0, 1]) {
        for (const c of pool) {
          if (picked.length >= quotas[band]) break;
          if (picked.includes(c)) continue;
          const quad = (c.mx >= 0 ? 1 : 0) + (c.mz >= 6 ? 2 : 0);
          if (pass === 0 && quadrants.has(quad) && picked.length >= 2) continue;
          if (picked.some((p) => Math.hypot(p.mx - c.mx, p.mz - c.mz) < 16)) continue;
          picked.push(c);
          quadrants.add(quad);
        }
      }
      for (const c of picked) plan.push({ pts: c.pts, len: c.len, source: c.source, band });
    }
    return plan;
  }

  // Facade decoration plan (awnings + vertical signs), quota'd per
  // distance band with no 135m cap, so edge streets get lit storefronts.
  function facadeDecorPlan(buildings, shops) {
    const spawnX = 0, spawnZ = 6;
    const candidates = [];
    for (const b of buildings || []) {
      if (!b.pts || b.pts.length < 3 || b._podiumH) continue;
      const bw = b.bbox[2] - b.bbox[0], bd = b.bbox[3] - b.bbox[1];
      if (Math.max(bw, bd) < 6) continue;
      // Subway kiosks (same test as buildWorldFromOsm) are 2.45m glass
      // entrances — facade decor put awnings floating at y=3.2 above
      // their roofs, making them read as tiny fake buildings.
      if (Math.min(bw, bd) < 5.5 && Math.max(bw, bd) < 10.5 && Math.hypot(b.cx, b.cz) < 34) continue;
      for (let i = 0; i < b.pts.length; i++) {
        const a = b.pts[i], c = b.pts[(i + 1) % b.pts.length];
        const dx = c[0] - a[0], dz = c[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 5.5) continue;
        const mx = (a[0] + c[0]) * 0.5, mz = (a[1] + c[1]) * 0.5;
        if (Math.abs(mx) > 168 || Math.abs(mz) > 168) continue;
        const distSpawn = Math.hypot(mx - spawnX, mz - spawnZ);
        let nx = -dz / len, nz = dx / len;
        if (pointInPoly(mx + nx * 1.0, mz + nz * 1.0, b.pts)) { nx = -nx; nz = -nz; }
        const facing = (nx * (spawnX - mx) + nz * (spawnZ - mz)) / Math.max(distSpawn, 1);
        if (facing < -0.2) continue;
        const score = distSpawn - (mx > 0 ? 14 : 0) - (mz > spawnZ ? 6 : 0) - facing * 10;
        candidates.push({ b, mx, mz, nx, nz, len, distSpawn, score, band: distBand(mx, mz) });
      }
    }
    candidates.sort((p, q) => p.score - q.score);
    const shopDist = (x, z) => Math.min(...(shops || []).map((s) => Math.hypot(s.wx - x, s.wz - z)), 999);
    const select = (quotas, minShopDist, spacing, clearOff, clearMargin, avoid) => {
      const counts = [0, 0, 0, 0];
      const placed = [];
      for (const cd of candidates) {
        if (counts[cd.band] >= quotas[cd.band]) continue;
        if (shopDist(cd.mx, cd.mz) < minShopDist) continue;
        if (placed.some((p) => Math.hypot(p.mx - cd.mx, p.mz - cd.mz) < spacing)) continue;
        // A vertical sign on the same wall spot as an awning spears
        // straight through the awning (user feedback 2026-12-21).
        if (avoid && avoid.some((p) => Math.hypot(p.mx - cd.mx, p.mz - cd.mz) < 7)) continue;
        if (!isPointClear(cd.mx + cd.nx * clearOff, cd.mz + cd.nz * clearOff, clearMargin, 'building')) continue;
        placed.push(cd);
        counts[cd.band]++;
      }
      return placed;
    };
    const awnings = select([8, 10, 14, 10], 9, 8, 2.0, 0.55);
    return {
      awnings,
      signs: select([6, 8, 12, 10], 12.5, 9, 1.6, 0.45, awnings)
    };
  }

  // True when every sample along the segment keeps `margin` from all walls
  // (stitching used to test only the midpoint and could cut through corners).
  function segmentClear(ax, az, bx, bz, margin) {
    const len = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(1, Math.ceil(len / 1.5));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (!isPointClear(ax + (bx - ax) * t, az + (bz - az) * t, margin, 'building')) return false;
    }
    return true;
  }

  function overlapRatioOfSmaller(a, b) {
    const ix0 = Math.max(a.bbox[0], b.bbox[0]), iz0 = Math.max(a.bbox[1], b.bbox[1]);
    const ix1 = Math.min(a.bbox[2], b.bbox[2]), iz1 = Math.min(a.bbox[3], b.bbox[3]);
    if (ix1 <= ix0 || iz1 <= iz0) return 0;
    const minArea = Math.min(a._area, b._area);
    if (minArea <= 0) return 0;
    const step = Math.max(0.7, Math.sqrt(((ix1 - ix0) * (iz1 - iz0)) / 2500));
    let hit = 0;
    for (let x = ix0 + step * 0.5; x < ix1; x += step) {
      for (let z = iz0 + step * 0.5; z < iz1; z += step) {
        if (pointInPoly(x, z, a.pts) && pointInPoly(x, z, b.pts)) hit++;
      }
    }
    return (hit * step * step) / minArea;
  }

  // Sutherland–Hodgman clip against one axis-aligned half-plane.
  function clipPolyHalfPlane(pts, axis, value, keepLess) {
    const out = [];
    const inside = (p) => (keepLess ? p[axis] <= value : p[axis] >= value);
    for (let i = 0; i < pts.length; i++) {
      const cur = pts[i], prev = pts[(i + pts.length - 1) % pts.length];
      const curIn = inside(cur), prevIn = inside(prev);
      if (curIn !== prevIn) {
        const t = (value - prev[axis]) / ((cur[axis] - prev[axis]) || 1e-9);
        out.push([prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t]);
      }
      if (curIn) out.push(cur);
    }
    return out;
  }

  // Runtime cleanup of raw OSM footprints (data file is left untouched):
  // - the 109 host becomes a low podium the turret rises from (dropping it
  //   left a 562m² void with the turret and shopfront floating);
  // - the giant station outline (渋谷 95x187m) and the deck become plaza
  //   ground paving instead of vanishing, so Hikarie stands on a station
  //   plaza rather than an unmarked empty lot;
  // - the unnamed block south of the scramble (355250634) gets a 神宮通り
  //   arcade corridor cut through it, so the avenue painted on the ground
  //   is actually passable by player and vehicles alike;
  // - concourse / unnamed mega-complex outlines become low podiums;
  // - near-identical duplicate footprints keep only the best one
  //   (landmark > named > taller), ending triple-stacked extrusions.
  function sanitizeBuildings(buildings) {
    const stats = { input: (buildings || []).length, kept: 0, excludedHero: [], excludedInfra: [], podium: [], duplicates: [], corridor: [] };
    plazaFootprints = [];
    const kept = [];
    for (const raw of buildings || []) {
      if (!raw.pts || raw.pts.length < 3 || !raw.bbox) continue;
      const b = Object.assign({}, raw);
      b._area = polyArea(b.pts);
      const bw = b.bbox[2] - b.bbox[0], bd = b.bbox[3] - b.bbox[1];
      const name = b.name || '';
      if (pointInPoly(-79.5, -24.5, b.pts)) {
        // 109 host: podium base for the turret + shop_109 facade.
        b._podiumH = 2.6;
        b._heroPodium = true;
        stats.podium.push(b.id);
        kept.push(b);
        continue;
      }
      if (pointInPoly(96, 24, b.pts) || /デッキ|deck/i.test(name) || (b._area > 6000 && !b.landmark)) {
        stats.excludedInfra.push(b.id);
        plazaFootprints.push(b);
        continue;
      }
      if (/Central Paid Area/i.test(name)) b._podiumH = 2.2;
      else if (!b.landmark && b._area > 2000 && Math.max(bw, bd) > 100) b._podiumH = 3.2;
      if (b._podiumH) stats.podium.push(b.id);
      if (b.id === 355250634) {
        // 神宮通り corridor: avenue centreline runs x≈0..3 through this
        // block (z 66..97); cut an 11m arcade gap x∈[-4.5, 6.5].
        const parts = [
          clipPolyHalfPlane(b.pts, 0, -4.5, true),
          clipPolyHalfPlane(b.pts, 0, 6.5, false)
        ];
        let made = 0;
        for (const pts of parts) {
          if (pts.length < 3 || polyArea(pts) < 40) continue;
          const part = Object.assign({}, b, { pts });
          part.bbox = colliderBbox(pts);
          part._area = polyArea(pts);
          part.cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
          part.cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
          part._corridorPart = true;
          kept.push(part);
          made++;
        }
        if (made) { stats.corridor.push(b.id); continue; }
      }
      kept.push(b);
    }
    const preference = (b) => (b.landmark ? 100 : 0) + (b.name ? 10 : 0) +
      Math.min(b.h || 0, 50) * 0.1 + Math.min(b._area, 2000) / 2000;
    const dropped = new Set();
    for (let i = 0; i < kept.length; i++) {
      if (dropped.has(i)) continue;
      for (let j = i + 1; j < kept.length; j++) {
        if (dropped.has(j)) continue;
        const a = kept[i], c = kept[j];
        const ix = Math.min(a.bbox[2], c.bbox[2]) - Math.max(a.bbox[0], c.bbox[0]);
        const iz = Math.min(a.bbox[3], c.bbox[3]) - Math.max(a.bbox[1], c.bbox[1]);
        if (ix <= 0 || iz <= 0 || ix * iz < 0.55 * Math.min(a._area, c._area)) continue;
        if (overlapRatioOfSmaller(a, c) <= 0.72) continue;
        const dropIdx = preference(a) >= preference(c) ? j : i;
        dropped.add(dropIdx);
        stats.duplicates.push(kept[dropIdx].id);
        if (dropIdx === i) break;
      }
    }
    const result = kept.filter((_, idx) => !dropped.has(idx));
    stats.kept = result.length;
    buildingSanitizeStats = stats;
    return result;
  }

  // Interior point farthest from every wall (approx. pole of inaccessibility)
  // so rooftop boxes sit on the roof even for concave footprints whose
  // centroid falls outside the polygon.
  function roofAnchor(b) {
    if (b._roofAnchor) return b._roofAnchor;
    const [minX, minZ, maxX, maxZ] = b.bbox;
    let best = null, bestScore = -1;
    const consider = (x, z) => {
      if (!pointInPoly(x, z, b.pts)) return;
      const s = distToPolyEdge(x, z, b.pts);
      if (s > bestScore) { bestScore = s; best = [x, z, s]; }
    };
    consider(b.cx, b.cz);
    const nx = 16, nz = 16;
    for (let i = 0; i <= nx; i++) {
      for (let j = 0; j <= nz; j++) {
        consider(minX + ((maxX - minX) * i) / nx, minZ + ((maxZ - minZ) * j) / nz);
      }
    }
    if (!best) best = [b.cx, b.cz, 0];
    b._roofAnchor = best;
    return best;
  }

  function roofBoxFits(b, cx, cz, w, d, rotY) {
    const cos = Math.cos(rotY || 0), sin = Math.sin(rotY || 0);
    const local = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2],
      [0, -d / 2], [0, d / 2], [-w / 2, 0], [w / 2, 0]];
    for (const [lx, lz] of local) {
      const x = cx + lx * cos + lz * sin;
      const z = cz - lx * sin + lz * cos;
      if (!pointInPoly(x, z, b.pts) || distToPolyEdge(x, z, b.pts) < 0.18) return false;
    }
    return true;
  }

  function fitRoofBox(b, cx, cz, w, d, rotY) {
    for (const s of [1, 0.82, 0.66, 0.52, 0.4]) {
      if (roofBoxFits(b, cx, cz, w * s, d * s, rotY)) return [w * s, d * s];
    }
    return null;
  }

  function buildSpatialIndex(buildings) {
    grid = new Map();
    // Pad covers the largest clearance margin callers use, so a point's
    // own cell always lists every entry within margin distance.
    for (const b of buildings) indexEntry(b);
    for (const e of staticColliders) indexEntry(e);
  }

  function candidatesAround(x, z) {
    const gx = Math.floor(x / CELL_SIZE);
    const gz = Math.floor(z / CELL_SIZE);
    const seen = new Set();
    const out = [];
    for (let cx = gx - 1; cx <= gx + 1; cx++) {
      for (let cz = gz - 1; cz <= gz + 1; cz++) {
        const cell = grid.get(cellKey(cx, cz));
        if (!cell) continue;
        for (const e of cell) {
          if (seen.has(e)) continue;
          seen.add(e);
          out.push(e);
        }
      }
    }
    return out;
  }

  // Penetration depth of a disc (x,z,r) into one entry; <=0 when clear.
  // Also returns the push-out target point when penetrating.
  function entryPenetration(e, x, z, r) {
    const [minX, minZ, maxX, maxZ] = e.bbox;
    if (x < minX - r || x > maxX + r || z < minZ - r || z > maxZ + r) return null;
    if (e.circle) {
      const dx = x - e.circle.x, dz = z - e.circle.z;
      const dist = Math.hypot(dx, dz);
      const depth = e.circle.r + r - dist;
      if (depth <= 0) return null;
      const len = dist || 1;
      const ux = dist > 0.001 ? dx / len : 1, uz = dist > 0.001 ? dz / len : 0;
      return { depth, tx: e.circle.x + ux * (e.circle.r + r), tz: e.circle.z + uz * (e.circle.r + r) };
    }
    const pts = e.pts;
    const inside = pointInPoly(x, z, pts);
    let bestDist = Infinity;
    let bestPt = null;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const c = pts[(i + 1) % pts.length];
      const cp = closestPointOnSegment(x, z, a[0], a[1], c[0], c[1]);
      const d = Math.hypot(x - cp[0], z - cp[1]);
      if (d < bestDist) { bestDist = d; bestPt = cp; }
    }
    if (!bestPt) return null;
    if (inside) {
      const dx = bestPt[0] - x, dz = bestPt[1] - z;
      const len = Math.hypot(dx, dz) || 1;
      return { depth: r + bestDist, tx: bestPt[0] + (dx / len) * r, tz: bestPt[1] + (dz / len) * r };
    }
    if (bestDist < r) {
      const dx = x - bestPt[0], dz = z - bestPt[1];
      const len = Math.hypot(dx, dz) || 1;
      return { depth: r - bestDist, tx: bestPt[0] + (dx / len) * r, tz: bestPt[1] + (dz / len) * r };
    }
    return null;
  }

  function maxPenetration(x, z, r) {
    let worst = 0;
    for (const e of candidatesAround(x, z)) {
      const pen = entryPenetration(e, x, z, r);
      if (pen && pen.depth > worst) worst = pen.depth;
    }
    return worst;
  }

  // Multi-pass push-out with candidate re-collection each pass (the old
  // 2-pass, start-cell-only version left the player inside walls in
  // narrow alleys ~23% of the time). When the target is in a gap narrower
  // than the disc and `prev` is given, fall back to the previous / axis-
  // separated position instead of ending inside a building.
  function resolveCollision(nx, nz, radius, prev) {
    const r = radius || 1.1;
    const bound = halfSize - 6;
    let x = Math.max(-bound, Math.min(bound, nx));
    let z = Math.max(-bound, Math.min(bound, nz));

    for (let pass = 0; pass < 6; pass++) {
      let moved = 0;
      for (const e of candidatesAround(x, z)) {
        const pen = entryPenetration(e, x, z, r);
        if (!pen) continue;
        moved = Math.max(moved, Math.hypot(pen.tx - x, pen.tz - z));
        x = Math.max(-bound, Math.min(bound, pen.tx));
        z = Math.max(-bound, Math.min(bound, pen.tz));
      }
      if (moved < 0.001) break;
    }

    if (maxPenetration(x, z, r) > 0.02) {
      // Narrow-gap oscillation: search nearby for a genuinely clear spot
      // (prev-based candidates first when moving, so the player slides
      // or stays instead of ending inside a wall; ring search otherwise
      // for placement/teleport callers).
      const candidates = [];
      if (prev) {
        candidates.push([x, prev.z], [prev.x, z],
          [(x + prev.x) / 2, (z + prev.z) / 2], [prev.x, prev.z]);
      }
      for (const ring of [0.4, 0.8, 1.2, 1.8, 2.6, 3.6]) {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          candidates.push([x + Math.cos(a) * ring, z + Math.sin(a) * ring]);
        }
      }
      let best = null, bestScore = Infinity;
      for (const [fx, fz] of candidates) {
        if (Math.abs(fx) > bound || Math.abs(fz) > bound) continue;
        if (prev && Math.hypot(fx - prev.x, fz - prev.z) > 1.6) continue;
        const pen = maxPenetration(fx, fz, r);
        const score = pen * 1000 + Math.hypot(fx - nx, fz - nz);
        if (score < bestScore) { bestScore = score; best = [fx, fz]; }
        if (pen <= 0.02 && bestScore < 2) break;
      }
      if (best && maxPenetration(best[0], best[1], r) < maxPenetration(x, z, r)) {
        x = best[0]; z = best[1];
      }
    }
    return { x, z };
  }

  // scope 'building' ignores prop-scope colliders (vehicles, routes,
  // placement); default checks everything solid.
  function isPointClear(x, z, margin, scope) {
    const m = margin !== undefined ? margin : 1.2;
    const gx = Math.floor(x / CELL_SIZE);
    const gz = Math.floor(z / CELL_SIZE);
    const candidates = grid.get(cellKey(gx, gz));
    if (!candidates) return true;
    for (const e of candidates) {
      if (scope === 'building' && e.scope === 'prop') continue;
      const [minX, minZ, maxX, maxZ] = e.bbox;
      if (x < minX - m || x > maxX + m || z < minZ - m || z > maxZ + m) continue;
      if (e.circle) {
        if (Math.hypot(x - e.circle.x, z - e.circle.z) < e.circle.r + m) return false;
        continue;
      }
      if (pointInPoly(x, z, e.pts)) return false;
      // Margin is a real distance to the nearest wall, not just a bbox
      // filter — props used to end up half-buried in facades.
      if (m > 0 && distToPolyEdge(x, z, e.pts) < m) return false;
    }
    return true;
  }

  function renderMapCanvas(osm, sizePx, mode) {
    const c = document.createElement('canvas');
    c.width = sizePx;
    c.height = sizePx;
    const g = c.getContext('2d');
    const span = halfSize * 2;
    const toPx = (v) => ((v + halfSize) / span) * sizePx;
    const scale = sizePx / span;

    const isNight = mode === 'ground_night';
    const isGround = mode === 'ground_day' || isNight;

    // 1) Lush warm grass / sunlit stone plaza base (A Day Out cozy feel!)
    const roadData = cleanRoadsCache || cleanAndAnalyzeRoads(osm);
    if (isGround) {
      g.fillStyle = isNight ? '#263a40' : '#dfd7c5'; // warm sandstone-cream Shibuya sidewalk base
      g.fillRect(0, 0, sizePx, sizePx);

      // Cozy sunlit green grass & park patches around Hachiko Square, Miyashita Park, & perimeter plazas
      const parkPatches = [
        [18, 46, 26], [-32, -55, 22], [72, -68, 38], [108, -92, 42], [-82, 46, 22], [115, 36, 30], [0, -82, 24], [-115, -24, 22],
        // Edge/corner green so the outer blocks are not bare cream paving
        [-140, -140, 34], [142, -142, 36], [-142, 96, 32], [140, 96, 34],
        [-150, -30, 26], [152, -40, 26], [-40, 152, 28], [60, -152, 28]
      ];
      for (const [px, pz, pr] of parkPatches) {
        const grad = g.createRadialGradient(toPx(px), toPx(pz), 2, toPx(px), toPx(pz), pr * scale);
        grad.addColorStop(0, isNight ? 'rgba(63, 122, 82, 0.5)' : 'rgba(143, 199, 155, 0.78)');
        grad.addColorStop(0.68, isNight ? 'rgba(63, 122, 82, 0.24)' : 'rgba(168, 213, 181, 0.42)');
        grad.addColorStop(1, 'rgba(132, 204, 118, 0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(toPx(px), toPx(pz), pr * scale, 0, Math.PI * 2);
        g.fill();
      }

      // Warm sandstone sidewalk tile texture lines (crisp urban paving grid)
      g.strokeStyle = isNight ? 'rgba(255,255,255,0.04)' : 'rgba(148, 128, 102, 0.20)';
      g.lineWidth = 1;
      for (let i = 0; i <= sizePx; i += 24) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, sizePx); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(sizePx, i); g.stroke();
      }
    } else {
      // Cozy storybook pastel map base (like A Day Out's circular top-right map!)
      g.fillStyle = '#c9e6a8';
      g.fillRect(0, 0, sizePx, sizePx);
    }

    // 1.5) Plaza footprints: station/deck outlines that are not solid
    // buildings are painted as station-plaza paving (roads draw over
    // them), so heroes/shopfronts there stand on a marked plaza.
    if (isGround) {
      for (const b of plazaFootprints) {
        if (!b.pts || b.pts.length < 3) continue;
        g.beginPath();
        g.moveTo(toPx(b.pts[0][0]), toPx(b.pts[0][1]));
        for (let i = 1; i < b.pts.length; i++) g.lineTo(toPx(b.pts[i][0]), toPx(b.pts[i][1]));
        g.closePath();
        g.fillStyle = isNight ? '#2f454d' : '#e9dcc0';
        g.fill();
        g.strokeStyle = isNight ? 'rgba(159,205,221,0.3)' : 'rgba(160,120,70,0.55)';
        g.lineWidth = Math.max(1.5, 0.55 * scale);
        g.stroke();
      }
      // Hedge line at the player boundary (±169) matching the 3D hedge
      // ring, so the map edge reads as a planted border, not a void.
      const bound = halfSize - 6;
      g.strokeStyle = isNight ? 'rgba(63,122,82,0.82)' : 'rgba(95,158,110,0.78)';
      g.lineWidth = Math.max(2, 1.1 * scale);
      g.strokeRect(toPx(-bound), toPx(-bound), bound * 2 * scale, bound * 2 * scale);
    }

    // 2) MULTI-PASS Cleaned OSM Road Rendering (zero disconnected stubs, zero ugly overlaps!)
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const { vehRoads, walkRoads, plazaPolys, intersections } = roadData;
    const allCleanRoads = walkRoads.concat(vehRoads);
    const traceRoad = (r) => {
      g.beginPath();
      g.moveTo(toPx(r.pts[0][0]), toPx(r.pts[0][1]));
      for (let i = 1; i < r.pts.length; i++) g.lineTo(toPx(r.pts[i][0]), toPx(r.pts[i][1]));
    };

    if (isGround) {
      // Pass 0: Filled Pedestrian Plazas (closed OSM pedestrian rings rendered as stone plazas!)
      for (const pl of plazaPolys) {
        g.beginPath();
        g.moveTo(toPx(pl.pts[0][0]), toPx(pl.pts[0][1]));
        for (let i = 1; i < pl.pts.length; i++) g.lineTo(toPx(pl.pts[i][0]), toPx(pl.pts[i][1]));
        g.closePath();
        g.fillStyle = isNight ? '#354b52' : '#efe3ce';
        g.fill();
        g.strokeStyle = isNight ? '#4a626b' : '#d2c2a8';
        g.lineWidth = Math.max(2, 0.7 * scale);
        g.stroke();
      }

      // Pass 1: Sidewalk curb border outer rim (gives crisp raised curb definition!)
      // Widths kept tight (+2.2 / +1.2): the old +4.4 / +3.4 exaggeration
      // painted asphalt under 86 building footprints.
      g.strokeStyle = isNight ? '#425a63' : '#c7baa3';
      for (const r of vehRoads) {
        traceRoad(r);
        g.lineWidth = Math.max(4.5, (Math.max(r.w, 6.4) + 2.2) * scale);
        g.stroke();
      }
      // Warm cream sidewalk shoulder
      g.strokeStyle = isNight ? '#31474f' : '#f4ecdc';
      for (const r of allCleanRoads) {
        traceRoad(r);
        g.lineWidth = Math.max(3.5, (r.w + 1.2) * scale);
        g.stroke();
      }
      // Pass 2: Pedestrian / footway cobblestone walkways (Center-gai gets intimate brick-interlock youth shopping paving!)
      for (const r of walkRoads) {
        const isCenterGai = r.name === '渋谷センター街';
        traceRoad(r);
        g.strokeStyle = isCenterGai
          ? (isNight ? '#3c313b' : '#cfa885')
          : (isNight ? '#394f55' : '#e8dac2');
        g.lineWidth = Math.max(2.4, Math.max(r.w, isCenterGai ? 6.6 : 3.6) * scale);
        g.stroke();
        if (isCenterGai) {
          // Inner terracotta brick lane + contrasting stone border + transverse paver dashes
          traceRoad(r);
          g.strokeStyle = isNight ? '#4f3f4a' : '#e4c2a1';
          g.lineWidth = Math.max(2.0, 5.4 * scale);
          g.stroke();
          g.save();
          g.setLineDash([2.5, 4.5]);
          g.strokeStyle = isNight ? 'rgba(245, 200, 120, 0.30)' : 'rgba(148, 92, 54, 0.36)';
          g.lineWidth = Math.max(1.8, 4.6 * scale);
          g.stroke();
          g.setLineDash([1.6, 5.4]);
          g.strokeStyle = isNight ? 'rgba(255, 240, 210, 0.22)' : 'rgba(255, 250, 240, 0.55)';
          g.lineWidth = Math.max(1.0, 0.55 * scale);
          g.stroke();
          g.restore();
        }
      }
      // Pass 3: ALL main vehicular asphalt surfaces ON TOP (seamless T-junctions & intersections!)
      g.strokeStyle = isNight ? '#24363d' : '#5d6a68';
      for (const r of vehRoads) {
        traceRoad(r);
        g.lineWidth = Math.max(3.2, Math.max(r.w, 6.6) * scale);
        g.stroke();
      }
      // Subtle crisp white road-edge lane borders along major avenues
      g.strokeStyle = isNight ? 'rgba(226, 232, 240, 0.25)' : 'rgba(255, 253, 247, 0.55)';
      for (const r of vehRoads) {
        if (r.t !== 'primary' && r.t !== 'secondary' && r.t !== 'tertiary') continue;
        traceRoad(r);
        g.lineWidth = Math.max(2.6, (Math.max(r.w, 6.6) - 0.8) * scale);
        g.stroke();
      }
      // Re-fill inner asphalt so only the outer white curb lines remain!
      g.strokeStyle = isNight ? '#24363d' : '#5d6a68';
      for (const r of vehRoads) {
        if (r.t !== 'primary' && r.t !== 'secondary' && r.t !== 'tertiary') continue;
        traceRoad(r);
        g.lineWidth = Math.max(2.0, (Math.max(r.w, 6.6) - 1.35) * scale);
        g.stroke();
      }
      // Pass 4: Dashed yellow centerlines on major avenues
      g.save();
      g.setLineDash([12, 10]);
      g.strokeStyle = isNight ? 'rgba(224, 170, 62, 0.65)' : 'rgba(255, 224, 122, 0.92)';
      for (const r of vehRoads) {
        if (r.t !== 'primary' && r.t !== 'secondary' && r.t !== 'tertiary') continue;
        traceRoad(r);
        g.lineWidth = Math.max(1.5, 0.34 * scale);
        g.stroke();
      }
      g.restore();

      // Pass 4.5: Clean Intersection Boxes + Crisp Zebra Crosswalks & White Stop Bars!
      for (const ix of intersections) {
        const px = toPx(ix.x), pz = toPx(ix.z);
        const rad = Math.max(4.8, ix.w * 0.62) * scale;
        g.save();
        g.translate(px, pz);
        // Clean asphalt junction clearing overlapping dashed yellow "+" lines
        g.fillStyle = isNight ? '#24363d' : '#5d6a68';
        g.beginPath();
        g.arc(0, 0, rad, 0, Math.PI * 2);
        g.fill();
        // Paint crisp zebra crosswalk strips along both intersecting approaches!
        g.fillStyle = isNight ? 'rgba(241, 245, 249, 0.66)' : 'rgba(255, 253, 247, 0.86)';
        for (const ang of [ix.ang1, ix.ang2]) {
          g.save();
          g.rotate(ang);
          const cwOff = rad * 0.96;
          const cwLen = 2.6 * scale;
          const stripeW = 0.55 * scale;
          const halfSpan = Math.min(3.4, ix.w * 0.36) * scale;
          for (const side of [-1, 1]) {
            for (let s = -halfSpan; s <= halfSpan; s += 1.15 * scale) {
              g.fillRect(side * cwOff - cwLen * 0.5, s - stripeW * 0.5, cwLen, stripeW);
            }
            // Crisp white stop bar just outside crosswalk
            g.fillRect(side * (cwOff + cwLen * 0.72), -halfSpan, 0.38 * scale, halfSpan * 2);
          }
          g.restore();
        }
        g.restore();
      }
    } else {
      // Storybook radar & fullmap multi-pass paths (clean plazas + connected roads!)
      for (const pl of plazaPolys) {
        g.beginPath();
        g.moveTo(toPx(pl.pts[0][0]), toPx(pl.pts[0][1]));
        for (let i = 1; i < pl.pts.length; i++) g.lineTo(toPx(pl.pts[i][0]), toPx(pl.pts[i][1]));
        g.closePath();
        g.fillStyle = '#fff5df';
        g.fill();
      }
      for (const r of walkRoads) {
        traceRoad(r);
        g.strokeStyle = r.name === '渋谷センター街' ? '#ffe5c4' : '#fff7e6';
        g.lineWidth = Math.max(2, r.w * scale);
        g.stroke();
      }
      for (const r of vehRoads) {
        traceRoad(r);
        g.strokeStyle = '#f2e8cf';
        g.lineWidth = Math.max(2.6, r.w * scale);
        g.stroke();
      }
    }

    // 3) Authentic Iconic Shibuya Scramble Crossing right at (0, 0)
    const cx = toPx(0);
    const cz = toPx(0);
    if (isGround) {
      g.save();
      g.translate(cx, cz);
      // Seamless blended intersection asphalt apron (matches vehicular road color!)
      g.fillStyle = isNight ? '#24363d' : '#5d6a68';
      g.beginPath();
      g.arc(0, 0, 14.8 * scale, 0, Math.PI * 2);
      g.fill();

      // Subtle darker center diamond accent
      g.fillStyle = isNight ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)';
      g.beginPath();
      g.arc(0, 0, 8.2 * scale, 0, Math.PI * 2);
      g.fill();

      const paintZebra = (x1, y1, x2, y2, widthM) => {
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);
        g.save();
        g.translate(x1 * scale, y1 * scale);
        g.rotate(ang);
        // Cycle 74: capture showed the scramble stripes as the
        // loudest shape on screen. Narrower, sparser, slightly
        // translucent paint keeps the crossing readable without
        // shouting over the characters.
        g.fillStyle = isNight ? 'rgba(248, 250, 252, 0.72)' : 'rgba(255, 253, 247, 0.88)';
        const stripeW = 0.5 * scale;
        const stripeL = widthM * scale;
        const step = 1.55 * scale;
        for (let s = 0.6 * scale; s <= len * scale - 0.6 * scale; s += step) {
          g.fillRect(s, -stripeL * 0.5, stripeW, stripeL);
        }
        g.restore();
      };

      // 5 Authentic Shibuya Scramble Crosswalks: 4 Perimeter + ONE Famous Diagonal Crosswalk (Hachiko Square SE <-> Media-Facade/Center-Gai NW)!
      paintZebra(-9.8, -10.6, 9.8, -10.6, 3.2);  // North (Media-Facade / Center-Gai corner)
      paintZebra(-9.8, 10.6, 9.8, 10.6, 3.2);    // South (Station / Hachiko Square)
      paintZebra(-11.0, -9.0, -11.0, 9.0, 3.0);  // West (Dogenzaka / Fashion Tower)
      paintZebra(11.0, -9.0, 11.0, 9.0, 3.0);    // East (Station Viaduct / Jingudori)
      paintZebra(-10.8, -10.8, 10.8, 10.8, 3.1); // Iconic ONE Diagonal Crosswalk (NW <-> SE, ~31m)

      // Crisp white vehicle stop lines (停止線) & crosswalk-ahead diamond markings (◇) on 5 approach arms
      g.fillStyle = isNight ? 'rgba(241, 245, 249, 0.70)' : 'rgba(255, 253, 247, 0.90)';
      g.fillRect(-5.6 * scale, -13.9 * scale, 5.4 * scale, 0.45 * scale); // North approach stop line
      g.fillRect(0.2 * scale, 13.45 * scale, 5.4 * scale, 0.45 * scale);  // South approach stop line
      g.fillRect(-14.2 * scale, 0.2 * scale, 0.45 * scale, 5.2 * scale);  // West approach stop line
      g.fillRect(13.75 * scale, -5.4 * scale, 0.45 * scale, 5.2 * scale); // East approach stop line
      // 5th arm (NW Center-Gai / Inokashira approach stop bar)
      g.save();
      g.translate(-12.6 * scale, -12.6 * scale);
      g.rotate(Math.PI * 0.25);
      g.fillRect(-2.4 * scale, -0.22 * scale, 4.8 * scale, 0.42 * scale);
      g.restore();

      // Japanese crosswalk-ahead diamond road markings (◇) on the 4 main avenues
      g.strokeStyle = isNight ? 'rgba(241, 245, 249, 0.52)' : 'rgba(255, 253, 247, 0.78)';
      g.lineWidth = Math.max(1.2, 0.22 * scale);
      for (const [dx, dz, ang] of [[0, -16.8, 0], [0, 16.8, 0], [-16.8, 0, Math.PI / 2], [16.8, 0, Math.PI / 2]]) {
        g.save();
        g.translate(dx * scale, dz * scale);
        g.rotate(ang);
        g.beginPath();
        g.moveTo(0, -1.35 * scale);
        g.lineTo(0.65 * scale, 0);
        g.lineTo(0, 1.35 * scale);
        g.lineTo(-0.65 * scale, 0);
        g.closePath();
        g.stroke();
        g.restore();
      }

      // Crisp yellow Japanese tactile paving blocks (点字ブロック) at the 4 pedestrian corners!
      g.fillStyle = isNight ? 'rgba(233, 180, 76, 0.56)' : '#e9b44c';
      for (const [bx, bz] of [[-13.4, -13.2], [13.4, -13.2], [-13.4, 13.2], [13.4, 13.2]]) {
        g.fillRect((bx - 1.6) * scale, (bz - 0.55) * scale, 3.2 * scale, 1.1 * scale);
      }
      g.restore();

      // Detailed Granite & Sandstone Interlocking Paving Plaza at Hachiko Square!
      const hx = toPx(PEDESTRIAN_ZONES[1].x), hz = toPx(PEDESTRIAN_ZONES[1].z);
      const hr = PEDESTRIAN_ZONES[1].r * scale;
      g.save();
      g.translate(hx, hz);
      g.fillStyle = isNight ? '#354b52' : '#f1e4ce';
      g.beginPath(); g.arc(0, 0, hr, 0, Math.PI * 2); g.fill();
      // Concentric interlocking granite paver bands
      g.fillStyle = isNight ? '#3d555d' : '#e5d4b8';
      g.beginPath(); g.arc(0, 0, 9.4 * scale, 0, Math.PI * 2); g.fill();
      g.fillStyle = isNight ? '#344950' : '#f3e8d5';
      g.beginPath(); g.arc(0, 0, 6.2 * scale, 0, Math.PI * 2); g.fill();
      g.fillStyle = isNight ? '#445c64' : '#ddd0ba';
      g.beginPath(); g.arc(0, 0, 3.0 * scale, 0, Math.PI * 2); g.fill();
      // Radial paving spokes around Hachiko statue
      g.strokeStyle = isNight ? 'rgba(224, 170, 62, 0.24)' : 'rgba(164, 136, 102, 0.38)';
      g.lineWidth = Math.max(1.2, 0.16 * scale);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.beginPath();
        g.moveTo(Math.cos(a) * 3.0 * scale, Math.sin(a) * 3.0 * scale);
        g.lineTo(Math.cos(a) * hr, Math.sin(a) * hr);
        g.stroke();
      }
      // Crisp outer granite curb ring + inner medallion rings
      g.strokeStyle = isNight ? '#e0aa3e' : '#bfa07a';
      g.lineWidth = Math.max(2.5, 0.45 * scale);
      g.beginPath(); g.arc(0, 0, hr, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = isNight ? 'rgba(224,170,62,0.42)' : 'rgba(182,146,102,0.55)';
      g.lineWidth = Math.max(1.5, 0.22 * scale);
      g.beginPath(); g.arc(0, 0, 9.4 * scale, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(0, 0, 6.2 * scale, 0, Math.PI * 2); g.stroke();
      // Yellow tactile guide strip leading from Hachiko Square toward Shibuya Station Hachiko Exit (east)
      g.fillStyle = isNight ? 'rgba(233, 180, 76, 0.48)' : 'rgba(233, 180, 76, 0.85)';
      g.fillRect(3.4 * scale, -0.45 * scale, 8.8 * scale, 0.9 * scale);
      g.restore();
    }

    // 4) Building footprints (opaque fill on ground so road paint never
    // shows through under a building / pastel roofs on radar)
    for (const b of (activeBuildings.length ? activeBuildings : osm.buildings)) {
      if (!b.pts || b.pts.length < 3) continue;
      g.beginPath();
      g.moveTo(toPx(b.pts[0][0]), toPx(b.pts[0][1]));
      for (let i = 1; i < b.pts.length; i++) g.lineTo(toPx(b.pts[i][0]), toPx(b.pts[i][1]));
      g.closePath();
      if (isGround) {
        g.fillStyle = isNight ? '#2f454d' : '#e7dbc2';
        g.fill();
        g.strokeStyle = isNight ? 'rgba(6, 10, 22, 0.55)' : 'rgba(120, 100, 76, 0.35)';
        g.lineWidth = Math.max(1, 0.35 * scale);
        g.stroke();
      } else {
        const pal = DISTRICT_PALETTE[b.district] || DISTRICT_PALETTE.scramble;
        g.fillStyle = b.landmark ? '#e8a7b8' : '#f5d0a9';
        g.fill();
        g.strokeStyle = b.landmark ? pal.accentHex : '#a47e5c';
        g.lineWidth = b.landmark ? 1.8 : 0.9;
        g.stroke();
      }
    }

    // Scatter cute pink & yellow flower dots on storybook radar!
    if (!isGround) {
      const fCols = ['#e8a7b8', '#ffd166', '#ffffff', '#cdb4db'];
      for (let i = 0; i < 95; i++) {
        const fx = ((i * 73 + 17) % sizePx);
        const fy = ((i * 41 + 29) % sizePx);
        g.fillStyle = fCols[i % fCols.length];
        g.beginPath(); g.arc(fx, fy, 1.8, 0, Math.PI * 2); g.fill();
      }
    }

    if (mode === 'fullmap') {
      g.font = '900 11px sans-serif';
      g.textAlign = 'center';
      for (const lm of osm.landmarks || []) {
        const lx = toPx(lm.x);
        const lz = toPx(lm.z);
        g.fillStyle = 'rgba(255, 253, 245, 0.92)';
        g.strokeStyle = '#4a3b32';
        g.lineWidth = 1.5;
        g.fillRect(lx - 44, lz - 10, 88, 17);
        g.strokeRect(lx - 44, lz - 10, 88, 17);
        g.fillStyle = '#3d2c2e';
        g.fillText(lm.name.slice(0, 10), lx, lz + 2);
      }
    }

    return c;
  }

  let stationTrainGroup = null;
  let stationTrainWinMat = null;
  let centerGaiLanternMat = null;
  let scrambleScreenMats = [];
  let stationTrainTime = 0;

  // Shared procedural BufferGeometry builder (merges static landmark & street
  // details by material so rich architecture adds minimal draw calls).
  const _tmpCol = new THREE.Color();
  function hexToRgb(hex) {
    let h = typeof hex === 'number' ? hex : 0xffffff;
    if (typeof hex === 'string') {
      const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
      if (m) h = parseInt(m[1], 16);
    } else if (hex && typeof hex.getHex === 'function') {
      h = hex.getHex();
    } else if (hex && typeof hex.hex === 'number') {
      h = hex.hex;
    }
    if (typeof _tmpCol.setHex === 'function' && typeof _tmpCol.r === 'number') {
      _tmpCol.setHex(h);
      return [_tmpCol.r, _tmpCol.g, _tmpCol.b];
    }
    return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
  }

  function createGeoBuilder(withColors) {
    const pos = [];
    const norm = [];
    const uv = [];
    const col = withColors ? [] : null;
    let curR = 1, curG = 1, curB = 1;

    function setColor(hex) {
      if (!withColors) return;
      const rgb = hexToRgb(hex);
      curR = rgb[0]; curG = rgb[1]; curB = rgb[2];
    }

    function pushVert(x, y, z, nx, ny, nz, u, v) {
      pos.push(x, y, z);
      norm.push(nx, ny, nz);
      uv.push(u, v);
      if (col) col.push(curR, curG, curB);
    }

    function tri(ax, ay, az, bx, by, bz, cx, cy, cz, ua, va, ub, vb, uc, vc) {
      const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
      const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      pushVert(ax, ay, az, nx, ny, nz, ua || 0, va || 0);
      pushVert(bx, by, bz, nx, ny, nz, ub || 0, vb || 0);
      pushVert(cx, cy, cz, nx, ny, nz, uc || 0, vc || 0);
    }

    function quad(p0, p1, p2, p3, u0, v0, u1, v1) {
      const a0 = u0 || 0, b0 = v0 || 0, a1 = u1 !== undefined ? u1 : 1, b1 = v1 !== undefined ? v1 : 1;
      tri(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], a0, b0, a1, b0, a1, b1);
      tri(p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], a0, b0, a1, b1, a0, b1);
    }

    function makeXform(cx, cy, cz, rx, ry, rz) {
      const cX = Math.cos(rx || 0), sX = Math.sin(rx || 0);
      const cY = Math.cos(ry || 0), sY = Math.sin(ry || 0);
      const cZ = Math.cos(rz || 0), sZ = Math.sin(rz || 0);
      return {
        pt(x, y, z) {
          const y1 = y * cX - z * sX, z1 = y * sX + z * cX;
          const x2 = x * cY + z1 * sY, z2 = -x * sY + z1 * cY;
          const x3 = x2 * cZ - y1 * sZ, y3 = x2 * sZ + y1 * cZ;
          return [cx + x3, cy + y3, cz + z2];
        }
      };
    }

    function box(cx, cy, cz, w, h, d, rx, ry, rz, uvScale) {
      const xf = makeXform(cx, cy, cz, rx, ry, rz);
      const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
      const us = uvScale || 0.25;
      const v = [
        xf.pt(-hx, -hy, hz), xf.pt(hx, -hy, hz), xf.pt(hx, hy, hz), xf.pt(-hx, hy, hz),
        xf.pt(hx, -hy, -hz), xf.pt(-hx, -hy, -hz), xf.pt(-hx, hy, -hz), xf.pt(hx, hy, -hz)
      ];
      quad(v[0], v[1], v[2], v[3], 0, 0, w * us, h * us);
      quad(v[4], v[5], v[6], v[7], 0, 0, w * us, h * us);
      quad(v[1], v[4], v[7], v[2], 0, 0, d * us, h * us);
      quad(v[5], v[0], v[3], v[6], 0, 0, d * us, h * us);
      quad(v[3], v[2], v[7], v[6], 0, 0, w * us, d * us);
      quad(v[5], v[4], v[1], v[0], 0, 0, w * us, d * us);
    }

    function uvBox(cx, cy, cz, w, h, d, rx, ry, rz, u0, v0, u1, v1) {
      const xf = makeXform(cx, cy, cz, rx, ry, rz);
      const hx = w * 0.5, hy = h * 0.5, hz = d * 0.5;
      const v = [
        xf.pt(-hx, -hy, hz), xf.pt(hx, -hy, hz), xf.pt(hx, hy, hz), xf.pt(-hx, hy, hz),
        xf.pt(hx, -hy, -hz), xf.pt(-hx, -hy, -hz), xf.pt(-hx, hy, -hz), xf.pt(hx, hy, -hz)
      ];
      quad(v[0], v[1], v[2], v[3], u0, v0, u1, v1);
      quad(v[4], v[5], v[6], v[7], u0, v0, u1, v1);
      quad(v[1], v[4], v[7], v[2], u0, v0, u1, v1);
      quad(v[5], v[0], v[3], v[6], u0, v0, u1, v1);
      quad(v[3], v[2], v[7], v[6], u0, v0, u1, v1);
      quad(v[5], v[4], v[1], v[0], u0, v0, u1, v1);
    }

    function uvPanel(cx, cy, cz, w, h, rx, ry, rz, u0, v0, u1, v1, doubleSided) {
      const xf = makeXform(cx, cy, cz, rx, ry, rz);
      const hx = w * 0.5, hy = h * 0.5;
      const p0 = xf.pt(-hx, -hy, 0), p1 = xf.pt(hx, -hy, 0);
      const p2 = xf.pt(hx, hy, 0), p3 = xf.pt(-hx, hy, 0);
      quad(p0, p1, p2, p3, u0, v0, u1, v1);
      if (doubleSided) quad(p1, p0, p3, p2, u0, v0, u1, v1);
    }

    function cyl(cx, cy, cz, rt, rb, h, segs, rx, ry, rz) {
      const s = segs || 8;
      const xf = makeXform(cx, cy, cz, rx, ry, rz);
      const hy = h * 0.5;
      const topC = xf.pt(0, hy, 0), botC = xf.pt(0, -hy, 0);
      for (let i = 0; i < s; i++) {
        const a0 = (i / s) * Math.PI * 2;
        const a1 = ((i + 1) / s) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        const b0 = xf.pt(c0 * rb, -hy, s0 * rb);
        const b1 = xf.pt(c1 * rb, -hy, s1 * rb);
        const t0 = xf.pt(c0 * rt, hy, s0 * rt);
        const t1 = xf.pt(c1 * rt, hy, s1 * rt);
        quad(b0, b1, t1, t0, i / s, 0, (i + 1) / s, 1);
        if (rt > 0.001) tri(topC[0], topC[1], topC[2], t0[0], t0[1], t0[2], t1[0], t1[1], t1[2], 0.5, 0.5, 0, 0, 1, 0);
        if (rb > 0.001) tri(botC[0], botC[1], botC[2], b1[0], b1[1], b1[2], b0[0], b0[1], b0[2], 0.5, 0.5, 0, 0, 1, 0);
      }
    }

    function sphere(cx, cy, cz, rxR, ryR, rzR, segsW, segsH) {
      const sw = segsW || 8, sh = segsH || 6;
      const rx = rxR, ry = ryR !== undefined ? ryR : rxR, rz = rzR !== undefined ? rzR : rxR;
      for (let j = 0; j < sh; j++) {
        const t0 = (j / sh) * Math.PI;
        const t1 = ((j + 1) / sh) * Math.PI;
        const y0 = Math.cos(t0), r0 = Math.sin(t0);
        const y1 = Math.cos(t1), r1 = Math.sin(t1);
        for (let i = 0; i < sw; i++) {
          const p0 = (i / sw) * Math.PI * 2;
          const p1 = ((i + 1) / sw) * Math.PI * 2;
          const a = [cx + Math.cos(p0) * r0 * rx, cy + y0 * ry, cz + Math.sin(p0) * r0 * rz];
          const b = [cx + Math.cos(p1) * r0 * rx, cy + y0 * ry, cz + Math.sin(p1) * r0 * rz];
          const c = [cx + Math.cos(p1) * r1 * rx, cy + y1 * ry, cz + Math.sin(p1) * r1 * rz];
          const d = [cx + Math.cos(p0) * r1 * rx, cy + y1 * ry, cz + Math.sin(p0) * r1 * rz];
          if (j > 0) tri(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2], 0, 0, 1, 1, 1, 0);
          if (j < sh - 1) tri(a[0], a[1], a[2], d[0], d[1], d[2], c[0], c[1], c[2], 0, 0, 0, 1, 1, 1);
        }
      }
    }

    function disc(cx, cy, cz, innerR, outerR, segs, doubleSided) {
      const s = segs || 20;
      for (let i = 0; i < s; i++) {
        const a0 = (i / s) * Math.PI * 2;
        const a1 = ((i + 1) / s) * Math.PI * 2;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        if (innerR <= 0.0001) {
          tri(cx, cy, cz, cx + c1 * outerR, cy, cz + s1 * outerR, cx + c0 * outerR, cy, cz + s0 * outerR, 0.5, 0.5, 1, 0, 0, 0);
          if (doubleSided) tri(cx, cy, cz, cx + c0 * outerR, cy, cz + s0 * outerR, cx + c1 * outerR, cy, cz + s1 * outerR, 0.5, 0.5, 0, 0, 1, 0);
        } else {
          const p0 = [cx + c0 * innerR, cy, cz + s0 * innerR];
          const p1 = [cx + c0 * outerR, cy, cz + s0 * outerR];
          const p2 = [cx + c1 * outerR, cy, cz + s1 * outerR];
          const p3 = [cx + c1 * innerR, cy, cz + s1 * innerR];
          quad(p0, p3, p2, p1, 0, 0, 1, 1);
          if (doubleSided) quad(p0, p1, p2, p3, 0, 0, 1, 1);
        }
      }
    }

    function appendGeometry(geo, xform, colorHex, groupIndex) {
      if (!geo || !geo.attributes || !geo.attributes.position || !geo.attributes.position.array) return;
      if (colorHex !== undefined) setColor(colorHex);
      const pArr = geo.attributes.position.array;
      const nArr = geo.attributes.normal ? geo.attributes.normal.array : null;
      const uArr = geo.attributes.uv ? geo.attributes.uv.array : null;
      const idxAttr = geo.index;
      const sx = (xform && xform.sx !== undefined) ? xform.sx : 1;
      const sy = (xform && xform.sy !== undefined) ? xform.sy : 1;
      const sz = (xform && xform.sz !== undefined) ? xform.sz : 1;
      const tx = (xform && xform.tx) || 0;
      const ty = (xform && xform.ty) || 0;
      const tz = (xform && xform.tz) || 0;
      const ranges = [];
      if (groupIndex !== undefined && geo.groups && geo.groups.length) {
        for (const grp of geo.groups) {
          if (grp.materialIndex === groupIndex) ranges.push([grp.start, grp.start + grp.count]);
        }
      } else {
        const total = idxAttr ? idxAttr.count : pArr.length / 3;
        ranges.push([0, total]);
      }
      for (const [start, end] of ranges) {
        for (let i = start; i < end; i++) {
          const vi = idxAttr ? idxAttr.array[i] : i;
          const p3 = vi * 3;
          const u2 = vi * 2;
          const x = pArr[p3] * sx + tx;
          const y = pArr[p3 + 1] * sy + ty;
          const z = pArr[p3 + 2] * sz + tz;
          let nx = nArr ? nArr[p3] : 0;
          let ny = nArr ? nArr[p3 + 1] : 1;
          let nz = nArr ? nArr[p3 + 2] : 0;
          if (nArr && (sx !== 1 || sy !== 1 || sz !== 1)) {
            nx /= (sx || 1); ny /= (sy || 1); nz /= (sz || 1);
            const nl = Math.hypot(nx, ny, nz) || 1;
            nx /= nl; ny /= nl; nz /= nl;
          }
          pushVert(x, y, z, nx, ny, nz, uArr ? uArr[u2] : 0, uArr ? uArr[u2 + 1] : 0);
        }
      }
    }

    function toGeometry() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(norm), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
      if (col) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      if (geo.computeBoundingSphere) geo.computeBoundingSphere();
      return geo;
    }

    return {
      setColor, box, uvBox, uvPanel, cyl, sphere, disc, quad, tri, appendGeometry, toGeometry,
      get empty() { return pos.length === 0; }
    };
  }

  function createLineBuilder() {
    const pos = [];
    function appendEdges(edgesGeo) {
      if (!edgesGeo || !edgesGeo.attributes || !edgesGeo.attributes.position || !edgesGeo.attributes.position.array) return;
      const arr = edgesGeo.attributes.position.array;
      for (let i = 0; i < arr.length; i++) pos.push(arr[i]);
    }
    function toGeometry() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      if (geo.computeBoundingSphere) geo.computeBoundingSphere();
      return geo;
    }
    return { appendEdges, toGeometry, get empty() { return pos.length === 0; } };
  }

  // Packed canvas texture atlas builder (keeps all generated atlases <= 512x512).
  function createGridAtlas(width, height, cols, rows) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const g = c.getContext('2d');
    const cellW = width / cols;
    const cellH = height / rows;
    const padU = 1 / width;
    const padV = 1 / height;
    let nextSlot = 0;
    const slotCache = new Map();
    function alloc(key, drawFn) {
      if (key && slotCache.has(key)) return slotCache.get(key);
      const idx = Math.min(nextSlot++, cols * rows - 1);
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x0 = col * cellW;
      const y0 = row * cellH;
      g.save();
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + cellW, y0);
      g.lineTo(x0 + cellW, y0 + cellH);
      g.lineTo(x0, y0 + cellH);
      g.closePath();
      g.clip();
      g.translate(x0, y0);
      drawFn(g, cellW, cellH);
      g.restore();
      const uv = [
        col / cols + padU,
        1 - (row + 1) / rows + padV,
        (col + 1) / cols - padU,
        1 - row / rows - padV
      ];
      if (key) slotCache.set(key, uv);
      return uv;
    }
    function toTexture() {
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }
    return { alloc, toTexture, get count() { return nextSlot; } };
  }

  function drawCozySignInRect(g, w, h, title, sub, accentHex) {
    g.fillStyle = '#fffdf7';
    g.fillRect(0, 0, w, h);
    const barH = Math.max(4, Math.round(h * 0.13));
    g.fillStyle = accentHex || '#ff6b8b';
    g.fillRect(0, 0, w, barH);
    g.fillRect(0, h - barH, w, barH);
    g.strokeStyle = '#3b2f2f';
    g.lineWidth = Math.max(3, Math.round(h * 0.045));
    g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#2d2424';
    g.font = `900 ${Math.round(h * 0.30)}px "Hiragino Sans", "Noto Sans JP", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(title, w * 0.5, h * 0.46, w * 0.88);
    g.fillStyle = accentHex || '#ff6b8b';
    g.font = `900 ${Math.round(h * 0.14)}px sans-serif`;
    g.fillText(sub || 'SHIBUYA TOWN', w * 0.5, h * 0.75, w * 0.88);
  }

  function drawVerticalSignInRect(g, w, h, chars, bgHex, fgHex) {
    g.fillStyle = bgHex || '#fffdf7';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3b2f2f';
    g.lineWidth = Math.max(2, Math.round(w * 0.06));
    g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = fgHex || '#2d2424';
    const arr = Array.from(chars || '渋谷').slice(0, 5);
    const fontSize = Math.max(12, Math.round(Math.min(w * 0.58, (h * 0.84) / Math.max(1, arr.length))));
    g.font = `900 ${fontSize}px "Hiragino Sans", "Noto Sans JP", sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const step = (h * 0.86) / Math.max(1, arr.length);
    arr.forEach((ch, idx) => {
      g.fillText(ch, w * 0.5, h * 0.07 + step * (idx + 0.5));
    });
  }

  function drawSubwayExitInRect(g, w, h) {
    g.fillStyle = '#16a34a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.fillRect(4, 4, w - 8, Math.round(h * 0.30));
    g.fillStyle = '#15803d';
    g.font = `900 ${Math.round(h * 0.20)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('METRO EXIT A8', w * 0.5, Math.round(h * 0.19), w - 12);
    g.fillStyle = '#ffffff';
    g.font = `900 ${Math.round(h * 0.34)}px "Hiragino Sans", "Noto Sans JP", sans-serif`;
    g.fillText('渋谷駅 地下出口', w * 0.5, Math.round(h * 0.68), w - 12);
  }

  function makeCozySignTexture(title, sub, accentHex) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 220;
    const g = c.getContext('2d');
    drawCozySignInRect(g, 512, 220, title, sub, accentHex);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 6 Distinct Tokyo Architectural Archetypes (Procedural Canvas Textures for Day & Night)
  const ARCHETYPES = ['glass_tower', 'tokyo_pencil', 'brick_boutique', 'modern_terrace', 'traditional_machiya', 'department_grand'];

  function createArchetypeFacadeTexture(archetype, wallHex, accentHex, winHex, isNight) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const g = c.getContext('2d');

    if (archetype === 'glass_tower') {
      // Sleek modern Shibuya curtain-wall glass skyscraper
      g.fillStyle = isNight ? '#20343a' : '#cfe7ec';
      g.fillRect(0, 0, 256, 512);
      // Diagonal sky reflection sheen
      if (!isNight) {
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.beginPath(); g.moveTo(0, 80); g.lineTo(256, 0); g.lineTo(256, 130); g.lineTo(0, 210); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(0, 340); g.lineTo(256, 260); g.lineTo(256, 330); g.lineTo(0, 410); g.closePath(); g.fill();
      }
      // Horizontal floor spandrel bands & vertical aluminum mullions
      for (let y = 0; y < 512; y += 64) {
        g.fillStyle = isNight ? '#2b444a' : '#7ba6c4';
        g.fillRect(0, y, 256, 14);
        for (let x = 0; x < 256; x += 32) {
          g.fillStyle = isNight ? '#354f57' : '#94b8d1';
          g.fillRect(x, y, 4, 64);
          if (isNight && ((x * 7 + y * 3) % 5 < 3)) {
            g.fillStyle = (x + y) % 128 === 0 ? '#ffe599' : '#7dd3fc';
            g.fillRect(x + 5, y + 16, 25, 44);
          }
        }
      }
      g.fillStyle = accentHex;
      g.fillRect(0, 448, 256, 10);
    } else if (archetype === 'brick_boutique') {
      // Warm Shibuya Spain-zaka / Dogenzaka terracotta brick facade with arched windows!
      g.fillStyle = isNight ? '#2b1e2b' : '#e09f7d';
      g.fillRect(0, 0, 256, 512);
      // Brick courses
      g.fillStyle = isNight ? 'rgba(255,255,255,0.06)' : 'rgba(130,62,38,0.22)';
      for (let y = 0; y < 512; y += 16) {
        g.fillRect(0, y, 256, 2);
        const off = (y / 16) % 2 === 0 ? 0 : 16;
        for (let x = off; x < 256; x += 32) g.fillRect(x, y, 2, 16);
      }
      // Arched boutique windows with cream trim & flower sills
      for (let row = 0; row < 6; row++) {
        const wy = 24 + row * 80;
        for (let col = 0; col < 3; col++) {
          const wx = 18 + col * 80;
          g.fillStyle = isNight ? '#ffe082' : '#fff8eb';
          g.beginPath(); g.arc(wx + 28, wy + 22, 24, Math.PI, 0); g.lineTo(wx + 52, wy + 54); g.lineTo(wx + 4, wy + 54); g.closePath(); g.fill();
          g.fillStyle = isNight ? (((row + col) % 2 === 0) ? '#ffd166' : '#33262a') : '#8ecae6';
          g.beginPath(); g.arc(wx + 28, wy + 22, 19, Math.PI, 0); g.lineTo(wx + 47, wy + 50); g.lineTo(wx + 9, wy + 50); g.closePath(); g.fill();
          // Window planter box
          g.fillStyle = '#52b788';
          g.fillRect(wx + 4, wy + 50, 48, 7);
        }
      }
    } else if (archetype === 'modern_terrace') {
      // Minimalist white architectural concrete + warm cedar vertical wood louvers + wide ribbon glass
      g.fillStyle = isNight ? '#263a40' : '#faf7f0';
      g.fillRect(0, 0, 256, 512);
      for (let row = 0; row < 6; row++) {
        const wy = 16 + row * 82;
        // Concrete slab band
        g.fillStyle = isNight ? '#354b52' : '#e6e0d4';
        g.fillRect(0, wy + 54, 256, 12);
        // Wide ribbon window
        g.fillStyle = isNight ? (row % 2 === 0 ? '#ffd580' : '#20343a') : '#9fcddd';
        g.fillRect(10, wy + 8, 168, 44);
        g.strokeStyle = isNight ? '#334155' : '#4a3b32';
        g.lineWidth = 3;
        g.strokeRect(10, wy + 8, 168, 44);
        // Warm timber vertical slat louvers on right third!
        for (let lx = 188; lx < 246; lx += 8) {
          g.fillStyle = isNight ? '#6b4c35' : '#c68b59';
          g.fillRect(lx, wy + 6, 5, 48);
        }
      }
    } else if (archetype === 'traditional_machiya') {
      // Traditional Japanese cedar timber slats + white shikkui plaster upper + warm amber shoji glow
      g.fillStyle = isNight ? '#261b18' : '#7f5539';
      g.fillRect(0, 0, 256, 512);
      // Upper white plaster section
      g.fillStyle = isNight ? '#2c2938' : '#f8f4e8';
      g.fillRect(0, 0, 256, 250);
      // Dark cedar structural timber beams
      g.fillStyle = '#4a3222';
      for (let y = 0; y < 512; y += 84) g.fillRect(0, y, 256, 10);
      for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 8, 512);
      // Warm shoji windows + vertical koushi lattice slats
      for (let row = 0; row < 5; row++) {
        const wy = 20 + row * 88;
        for (let col = 0; col < 2; col++) {
          const wx = 18 + col * 124;
          g.fillStyle = isNight ? '#ffb703' : '#fff3c4';
          g.fillRect(wx, wy, 96, 54);
          g.fillStyle = '#5c3a21';
          for (let sx = wx; sx <= wx + 96; sx += 12) g.fillRect(sx, wy, 3, 54);
          g.fillRect(wx, wy + 26, 96, 3);
        }
      }
    } else if (archetype === 'department_grand') {
      // Monumental pale limestone ashlar department store with tall vertical mullions & gold trim
      g.fillStyle = isNight ? '#2b3d42' : '#f3ead8';
      g.fillRect(0, 0, 256, 512);
      // Horizontal limestone bands
      g.fillStyle = isNight ? 'rgba(255,255,255,0.06)' : 'rgba(120,95,65,0.14)';
      for (let y = 0; y < 512; y += 32) g.fillRect(0, y, 256, 2);
      // Gold cornice stripes
      g.fillStyle = '#e9c46a';
      g.fillRect(0, 12, 256, 8);
      g.fillRect(0, 252, 256, 8);
      g.fillRect(0, 444, 256, 8);
      // Tall grand classical windows
      for (let row = 0; row < 5; row++) {
        const wy = 32 + row * 88;
        for (let col = 0; col < 4; col++) {
          const wx = 14 + col * 60;
          g.fillStyle = isNight ? (((row + col) % 3 !== 0) ? '#ffe8a3' : '#20343a') : '#98c1d9';
          g.fillRect(wx, wy, 42, 62);
          g.strokeStyle = '#b08968';
          g.lineWidth = 3;
          g.strokeRect(wx, wy, 42, 62);
          g.fillStyle = '#f3ead8';
          g.fillRect(wx + 20, wy, 3, 62);
          g.fillRect(wx, wy + 30, 42, 3);
        }
      }
    } else {
      // tokyo_pencil: Authentic lively Tokyo commercial building with balconies & colorful floor accent bars
      g.fillStyle = isNight ? '#263a40' : wallHex;
      g.fillRect(0, 0, 256, 512);
      for (let row = 0; row < 6; row++) {
        const wy = 18 + row * 82;
        g.fillStyle = isNight ? '#354f57' : '#d6ccc2';
        g.fillRect(0, wy + 52, 256, 18); // balcony slab
        // Balcony iron railing
        g.fillStyle = isNight ? '#475569' : '#64748b';
        g.fillRect(8, wy + 44, 240, 4);
        for (let rx = 14; rx < 246; rx += 14) g.fillRect(rx, wy + 44, 2, 12);
        // Sliding commercial windows
        for (let col = 0; col < 3; col++) {
          const wx = 14 + col * 80;
          g.fillStyle = isNight ? (((row * 3 + col) % 2 === 0) ? '#ffd166' : '#20343a') : winHex;
          g.fillRect(wx, wy, 64, 42);
          g.strokeStyle = '#4a3b32';
          g.lineWidth = 3;
          g.strokeRect(wx, wy, 64, 42);
        }
      }
      g.fillStyle = accentHex;
      g.fillRect(0, 0, 256, 12);
      g.fillRect(0, 456, 256, 12);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.055, 0.055);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeVerticalSignTexture(chars, bgHex, fgHex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 384;
    const g = c.getContext('2d');
    g.fillStyle = bgHex || '#fffdf7';
    g.fillRect(0, 0, 128, 384);
    g.strokeStyle = '#3b2f2f';
    g.lineWidth = 8;
    g.strokeRect(4, 4, 120, 376);
    g.fillStyle = fgHex || '#2d2424';
    g.font = '900 54px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const arr = Array.from(chars || '渋谷').slice(0, 5);
    const step = 330 / Math.max(1, arr.length);
    arr.forEach((ch, idx) => {
      g.fillText(ch, 64, 34 + step * (idx + 0.5));
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeQfrontScreenTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 512, 320);
    grad.addColorStop(0, '#5b9db8');
    grad.addColorStop(0.5, '#d98d5f');
    grad.addColorStop(1, '#d96c75');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 320);
    // Stylish Shibuya broadcast graphics (animated-look rings & scanlines)
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.beginPath(); g.arc(410, 90, 110, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(90, 260, 85, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(15, 23, 42, 0.08)';
    for (let y = 50; y < 270; y += 8) g.fillRect(0, y, 512, 2);
    // Header bar (fictional Shibuya Vision — no real brands)
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 48);
    g.fillStyle = '#ffd166';
    g.font = '900 21px sans-serif';
    g.textAlign = 'center';
    g.fillText('LIVE ● 渋谷クロスビジョン · SHIBUYA VISION', 256, 31, 440);
    // Big vibrant Japanese broadcast title
    g.fillStyle = '#ffffff';
    g.font = '900 54px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.fillText('渋谷スクランブル', 256, 148, 420);
    g.fillStyle = '#fef08a';
    g.font = '900 25px "Hiragino Sans", sans-serif';
    g.fillText('カフェ · 音楽 · ファッション · 2F ラウンジ', 256, 214, 420);
    // Bottom news ticker
    g.fillStyle = '#1e293b';
    g.fillRect(0, 272, 512, 48);
    g.fillStyle = '#38bdf8';
    g.font = '900 18px "Hiragino Sans", sans-serif';
    g.fillText('☀ 渋谷快晴 · 歩車分離 全方位スクランブル信号', 256, 302, 430);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeScrambleBillboardTexture(variant) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    const specs = [
      { bg1: '#1e3a5f', bg2: '#5b9db8', bar: '#ffd166', top: 'SHIBUYA TREND · SEASON COLLECTION', title: 'ファッション', sub: '新作スタイル · 渋谷通り', chip: '#d96c75' },
      { bg1: '#4a1d3a', bg2: '#b85068', bar: '#fef08a', top: 'LIVE SOUND · 24H STUDIO', title: 'カラオケ · 音楽', sub: '最新ヒット · ライブ会場', chip: '#f59e0b' },
      { bg1: '#1c3b2e', bg2: '#4f8a5f', bar: '#fde047', top: 'SHIBUYA ARCADE · PLAY NOW', title: 'ゲーム · 音楽', sub: '駅前エンタメ · センター街', chip: '#38bdf8' },
      { bg1: '#5c2618', bg2: '#c96f5a', bar: '#ffe8a3', top: 'SHIBUYA GOURMET · OPEN DAILY', title: 'ラーメン · グルメ', sub: '名物一杯 · 喫茶 · 居酒屋', chip: '#f59e0b' },
      { bg1: '#1e293b', bg2: '#3b5b6e', bar: '#84cc16', top: 'STATION INFO · 渋谷駅案内', title: 'カフェ · 書店', sub: '駅前ラウンジ · ハチ公口', chip: '#65a30d' }
    ];
    const sp = specs[variant % specs.length];
    const grad = g.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, sp.bg1);
    grad.addColorStop(1, sp.bg2);
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.beginPath(); g.arc(430, 72, 92, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(76, 206, 70, 0, Math.PI * 2); g.fill();
    // Subtle LED scanlines
    g.fillStyle = 'rgba(0,0,0,0.10)';
    for (let y = 40; y < 220; y += 6) g.fillRect(0, y, 512, 2);
    // Header & ticker bands
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 38);
    g.fillStyle = sp.chip;
    g.fillRect(14, 9, 14, 20);
    g.fillStyle = sp.bar;
    g.font = '900 18px sans-serif';
    g.textAlign = 'left';
    g.fillText(sp.top, 38, 25, 456);
    // Main bold Japanese billboard copy
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.font = '900 54px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.fillText(sp.title, 256, 134, 444);
    g.fillStyle = sp.bar;
    g.font = '900 24px "Hiragino Sans", sans-serif';
    g.fillText(sp.sub, 256, 192, 440);
    // Bottom LED frame edge
    g.fillStyle = '#0f172a';
    g.fillRect(0, 224, 512, 32);
    g.fillStyle = '#e2e8f0';
    g.font = '800 15px sans-serif';
    g.fillText('SHIBUYA CROSSING · SCRAMBLE MEDIA WALL', 256, 245, 440);
    g.strokeStyle = '#334155';
    g.lineWidth = 8;
    g.strokeRect(4, 4, 504, 248);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function make109DrumTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#fff5f7';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#d96c75';
    g.fillRect(0, 0, 256, 26);
    g.fillRect(0, 230, 256, 26);
    g.fillStyle = '#d96c75';
    g.font = '900 66px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('渋谷', 128, 108, 224);
    g.fillStyle = '#4a3b32';
    g.font = '900 32px sans-serif';
    g.fillText('FASHION', 128, 174, 224);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeJrStationBandTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#78b833'; // Commuter loop line fresh leaf green band
    g.fillRect(0, 82, 512, 46);
    // Station code badge (generic S20 — no real railway brand logo)
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#65a30d';
    g.lineWidth = 8;
    g.fillRect(18, 14, 78, 60);
    g.strokeRect(18, 14, 78, 60);
    g.fillStyle = '#1e293b';
    g.font = '900 26px sans-serif';
    g.textAlign = 'center';
    g.fillText('S20', 57, 54);
    // Generic Shibuya Station Exit signage
    g.textAlign = 'left';
    g.font = '900 42px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.fillText('渋谷駅 ハチ公口', 112, 58, 384);
    g.fillStyle = '#ffffff';
    g.font = '900 24px sans-serif';
    g.fillText('SHIBUYA STATION · HACHIKO EXIT', 24, 113, 468);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeHachikoPlaqueTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#3e3328';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#c89b52';
    g.lineWidth = 8;
    g.strokeRect(6, 6, 244, 116);
    g.fillStyle = '#cfa358';
    for (const [rx, ry] of [[18, 18], [238, 18], [18, 110], [238, 110]]) {
      g.beginPath(); g.arc(rx, ry, 4, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#f5dfb0';
    g.font = '900 38px "Hiragino Sans", "Noto Sans JP", serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('忠犬ハチ公', 128, 52, 220);
    g.fillStyle = '#d6b472';
    g.font = '800 16px sans-serif';
    g.fillText('HACHIKO · SHIBUYA 1948', 128, 94, 220);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeCenterGaiShopAtlasTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    const cells = [
      { title: 'カフェ', bg: '#fff3d6', frame: '#8d5524', accent: '#c97a4e', kind: 'cafe' },
      { title: '音楽レコード', bg: '#e0f2fe', frame: '#1e3a5f', accent: '#38bdf8', kind: 'music' },
      { title: 'ラーメン', bg: '#fef2f2', frame: '#7f1d1d', accent: '#c94f42', kind: 'ramen' },
      { title: 'ファッション', bg: '#fdf2f8', frame: '#9d174d', accent: '#d96c75', kind: 'fashion' },
      { title: 'ゲーム', bg: '#1e293b', frame: '#334155', accent: '#f59e0b', kind: 'arcade' },
      { title: '書店 · 漫画', bg: '#fefce8', frame: '#713f12', accent: '#d97706', kind: 'books' },
      { title: 'カラオケ', bg: '#1e1b3a', frame: '#4c1d95', accent: '#38bdf8', kind: 'karaoke' },
      { title: 'クレープ', bg: '#fff7ed', frame: '#9a3412', accent: '#e07a5f', kind: 'crepe' }
    ];
    cells.forEach((cell, idx) => {
      const col = idx % 4, row = Math.floor(idx / 4);
      const x0 = col * 128, y0 = row * 128;
      g.fillStyle = cell.bg;
      g.fillRect(x0, y0, 128, 128);
      // Warm interior window showcase silhouettes
      g.fillStyle = cell.kind === 'arcade' || cell.kind === 'karaoke' ? '#2c3e58' : '#ffe8b8';
      g.fillRect(x0 + 10, y0 + 36, 108, 78);
      // Display goods shelves / racks inside showcase window
      g.fillStyle = cell.accent;
      for (let i = 0; i < 4; i++) {
        g.fillRect(x0 + 18 + i * 24, y0 + 52 + (i % 2) * 12, 16, 48 - (i % 2) * 12);
      }
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.beginPath(); g.moveTo(x0 + 10, y0 + 36); g.lineTo(x0 + 58, y0 + 36); g.lineTo(x0 + 10, y0 + 90); g.closePath(); g.fill();
      // Header sign fascia
      g.fillStyle = cell.frame;
      g.fillRect(x0 + 4, y0 + 4, 120, 28);
      g.fillStyle = '#fffdf7';
      g.font = '900 18px "Hiragino Sans", "Noto Sans JP", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(cell.title, x0 + 64, y0 + 18, 110);
      g.strokeStyle = cell.frame;
      g.lineWidth = 4;
      g.strokeRect(x0 + 2, y0 + 2, 124, 124);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeCenterGaiBladeAtlasTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    const items = [
      ['カフェ', '#fffdf7', '#8d5524'], ['カラオケ', '#1e293b', '#ffd166'],
      ['音楽', '#0284c7', '#ffffff'], ['ラーメン', '#b91c1c', '#fffdf7'],
      ['ファッション', '#fce7f3', '#be185d'], ['ゲーム', '#1e3a5f', '#38bdf8'],
      ['書店', '#fef3c7', '#78350f'], ['珈琲', '#4a2c17', '#fef3c7'],
      ['居酒屋', '#7f1d1d', '#fde047'], ['雑貨', '#dcfce7', '#166534'],
      ['クレープ', '#ffedd5', '#c2410c'], ['レコード', '#0f172a', '#f59e0b'],
      ['写真', '#e0f2fe', '#0369a1'], ['古着', '#fef9c3', '#854d0e'],
      ['喫茶', '#f5ebe0', '#5c3a21'], ['餃子', '#c94f42', '#ffffff']
    ];
    items.forEach(([word, bg, fg], idx) => {
      const col = idx % 8, row = Math.floor(idx / 8);
      const x0 = col * 64, y0 = row * 256;
      g.fillStyle = bg;
      g.fillRect(x0, y0, 64, 256);
      g.strokeStyle = '#2d2424';
      g.lineWidth = 4;
      g.strokeRect(x0 + 2, y0 + 2, 60, 252);
      g.fillStyle = fg;
      g.font = '900 32px "Hiragino Sans", "Noto Sans JP", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const arr = Array.from(word);
      const step = 220 / Math.max(1, arr.length);
      arr.forEach((ch, ci) => {
        g.fillText(ch, x0 + 32, y0 + 18 + step * (ci + 0.5));
      });
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeCenterGaiAwningAtlasTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    const bands = [
      { c1: '#c94f42', c2: '#fffdf7', label: 'ラーメン · 食堂' },
      { c1: '#5b9db8', c2: '#fffdf7', label: 'カフェ · 音楽' },
      { c1: '#d96c75', c2: '#fffdf7', label: 'ファッション' },
      { c1: '#5f9e6e', c2: '#fffdf7', label: '喫茶 · 雑貨' }
    ];
    bands.forEach((b, row) => {
      const y0 = row * 64;
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 2 === 0 ? b.c1 : b.c2;
        g.fillRect(i * 32, y0, 32, 46);
      }
      g.fillStyle = b.c1;
      g.fillRect(0, y0 + 44, 512, 20);
      g.fillStyle = '#fffdf7';
      g.font = '900 14px "Hiragino Sans", sans-serif';
      g.textAlign = 'center';
      g.fillText(b.label, 256, y0 + 59);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSubwayExitSignTex() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 256, 96);
    g.fillStyle = '#22c55e';
    g.fillRect(0, 0, 256, 14);
    g.fillStyle = '#38bdf8';
    g.beginPath(); g.arc(42, 56, 24, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.font = '900 26px sans-serif';
    g.textAlign = 'center';
    g.fillText('M', 42, 65);
    g.textAlign = 'left';
    g.font = '900 26px "Hiragino Sans", sans-serif';
    g.fillText('渋谷駅 出口', 78, 52);
    g.fillStyle = '#94a3b8';
    g.font = '800 16px sans-serif';
    g.fillText('SUBWAY EXIT · A6', 78, 78);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function buildHeroLandmarks(worldGroup) {
    // Solid heroes register colliders (109 turret, Hikarie base) — they
    // used to be walk-through because their host buildings were dropped.
    for (const spec of heroColliderSpecs()) addStaticCollider(spec);
    scrambleScreenMats = [];
    stationTrainGroup = null;
    stationTrainWinMat = null;

    // 1) SCRAMBLE CROSSING VERTICAL AMPHITHEATRE — 6 Large Glowing Fictional Video Screens + Steel Frames
    // Screen 1: Iconic Curved Mega LED Screen Hugging North Media-Facade Wall (z=-29, zero real brands)
    const qfrontGroup = new THREE.Group();
    qfrontGroup.position.set(-2.5, 0, -44.2);
    const qScreenTex = makeQfrontScreenTexture();
    const qScreenMat = new THREE.MeshBasicMaterial({ map: qScreenTex, side: THREE.FrontSide });
    scrambleScreenMats.push(qScreenMat);
    const qBackShell = new THREE.Mesh(
      new THREE.CylinderGeometry(15.85, 15.85, 14.4, 28, 1, true, -0.39, 0.78),
      Toon.toonMat(0x1e293b, { side: THREE.FrontSide })
    );
    qBackShell.position.set(0, 12.2, 0);
    const qScreen = new THREE.Mesh(
      new THREE.CylinderGeometry(16.10, 16.10, 13.0, 28, 1, true, -0.35, 0.70),
      qScreenMat
    );
    qScreen.position.set(0, 12.2, 0);
    const qBezelTop = new THREE.Mesh(
      new THREE.CylinderGeometry(16.18, 16.18, 0.62, 28, 1, true, -0.39, 0.78),
      Toon.toonMat(0x0f172a, { side: THREE.FrontSide })
    );
    qBezelTop.position.set(0, 19.0, 0);
    const qBezelBot = qBezelTop.clone();
    qBezelBot.position.y = 5.42;
    // Glowing 2F panoramic cafe window ribbon cleanly nested under the bottom bezel
    const qCafeWin = new THREE.Mesh(
      new THREE.CylinderGeometry(16.02, 16.02, 2.45, 28, 1, true, -0.37, 0.74),
      new THREE.MeshBasicMaterial({ color: 0xffe8a3, side: THREE.FrontSide })
    );
    qCafeWin.position.set(0, 4.0, 0);
    qfrontGroup.add(qBackShell, qScreen, qBezelTop, qBezelBot, qCafeWin);
    worldGroup.add(qfrontGroup);

    // Screens 2..6: Surrounding 360° Scramble Crossing Video Billboards (all mounted >=6m flush on existing building walls)
    const frameGeo = createGeoBuilder();
    const mullionGeo = createGeoBuilder();
    // Vertical glass mullions on 2F panoramic window + rooftop broadcast truss above Screen 1
    for (let i = -3; i <= 3; i++) {
      const ang = i * 0.11;
      const mx = -2.5 + Math.sin(ang) * 16.08;
      const mz = -44.2 + Math.cos(ang) * 16.08;
      mullionGeo.box(mx, 4.0, mz, 0.14, 2.5, 0.18, 0, ang, 0);
      frameGeo.box(mx, 20.1, mz, 0.22, 1.8, 0.22, 0, ang, 0);
    }
    frameGeo.box(-2.5, 21.0, -28.2, 11.4, 0.28, 0.35, 0, 0, 0);

    const surroundingScreens = [
      // Screen 2: North-east corner tall vertical companion screen on building 136691386
      { x: 10.6, y: 12.2, z: -29.1, w: 6.4, h: 7.4, yaw: 0.34, variant: 4 },
      // Screen 3: East-northeast lower mega billboard on building 116806281 facing SW into crossing
      { x: 34.4, y: 11.4, z: -21.5, w: 11.4, h: 5.8, yaw: -Math.PI * 0.44, variant: 0 },
      // Screen 4: East-northeast upper mega billboard stacked above Screen 3
      { x: 34.4, y: 18.0, z: -21.5, w: 10.6, h: 5.2, yaw: -Math.PI * 0.44, variant: 1 },
      // Screen 5: Northwest corner billboard on building 136690966 facing SE into crossing
      { x: -23.1, y: 12.2, z: -20.4, w: 10.4, h: 5.6, yaw: Math.PI * 0.25, variant: 2 },
      // Screen 6: Southwest corner billboard on building 60739635 facing NE into crossing
      { x: -26.8, y: 13.0, z: 14.5, w: 11.0, h: 5.8, yaw: Math.PI * 0.62, variant: 3 }
    ];
    for (const sc of surroundingScreens) {
      const tex = makeScrambleBillboardTexture(sc.variant);
      const sMat = new THREE.MeshBasicMaterial({ map: tex });
      scrambleScreenMats.push(sMat);
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(sc.w, sc.h), sMat);
      const nx = Math.sin(sc.yaw), nz = Math.cos(sc.yaw);
      panel.position.set(sc.x + nx * 0.36, sc.y, sc.z + nz * 0.36);
      panel.rotation.y = sc.yaw;
      worldGroup.add(panel);
      // Dark steel backing box + top/bottom truss framing (batched into 1 mesh!)
      frameGeo.box(sc.x, sc.y, sc.z, sc.w + 0.72, sc.h + 0.72, 0.58, 0, sc.yaw, 0);
      frameGeo.box(sc.x + nx * 0.22, sc.y + sc.h * 0.5 + 0.48, sc.z + nz * 0.22, sc.w + 0.9, 0.26, 0.42, 0, sc.yaw, 0);
      frameGeo.box(sc.x + nx * 0.22, sc.y - sc.h * 0.5 - 0.48, sc.z + nz * 0.22, sc.w + 0.9, 0.26, 0.42, 0, sc.yaw, 0);
    }
    worldGroup.add(new THREE.Mesh(frameGeo.toGeometry(), Toon.toonMat(0x1e293b)));
    worldGroup.add(new THREE.Mesh(mullionGeo.toGeometry(), Toon.toonMat(0x334155)));

    // 2) West Cylindrical Fashion Tower — Positioned Cleanly at West Corner (-79.5, -24.5), Batched Ribs/Rings
    const drumTex = make109DrumTexture();
    const buildFashionTurret = (x, z, r, h) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const cyl = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(r, r * 1.02, h, 28), 0xfff5f8, {}, 1.02);
      cyl.position.y = h / 2;
      g.add(cyl);
      const ribGeo = createGeoBuilder();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ribGeo.box(Math.sin(a) * (r + 0.06), h * 0.48, Math.cos(a) * (r + 0.06), 0.62, h - 3.2, 0.35, 0, a, 0);
      }
      g.add(new THREE.Mesh(ribGeo.toGeometry(), new THREE.MeshBasicMaterial({ color: 0x9fcddd })));
      const ringGeo = createGeoBuilder();
      for (const ry of [h * 0.35, h * 0.68]) {
        ringGeo.cyl(0, ry, 0, r + 0.16, r + 0.16, 0.36, 20, 0, 0, 0);
      }
      g.add(new THREE.Mesh(ringGeo.toGeometry(), Toon.toonMat(0xd98a94)));
      const crown = new THREE.Mesh(
        new THREE.CylinderGeometry(r + 0.38, r + 0.38, 3.8, 32, 1, true),
        new THREE.MeshBasicMaterial({ map: drumTex, side: THREE.FrontSide })
      );
      crown.position.y = h + 1.8;
      const cap = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(r + 0.48, r + 0.48, 0.5, 28), 0xd96c75, {}, 1.03);
      cap.position.y = h + 3.8;
      g.add(crown, cap);
      worldGroup.add(g);
    };
    buildFashionTurret(-79.5, -24.5, 5.4, 23.0);

    // 3) East Stacked Offset Glass-Curtain Tower (exact existing footprint/collider at 96, 24)
    // Reuses shared archetype facade materials & merges strata geometry to save textures/draws!
    const hikarie = new THREE.Group();
    hikarie.position.set(96, 0, 24);
    const hikMatCool = (buildingMatPairs.glass_tower && buildingMatPairs.glass_tower.dayMat)
      || new THREE.MeshToonMaterial({ map: createArchetypeFacadeTexture('glass_tower', '#dbeafe', '#0284c7', '#7dd3fc', false), gradientMap: Toon.getToonGradient() });
    const hikMatWarm = (buildingMatPairs.modern_terrace && buildingMatPairs.modern_terrace.dayMat)
      || new THREE.MeshToonMaterial({ map: createArchetypeFacadeTexture('modern_terrace', '#fef3c7', '#f59e0b', '#93c5fd', false), gradientMap: Toon.getToonGradient() });
    const strata = [
      { w: 18.5, h: 8.5, d: 16.5, ox: 0, oz: 0, warm: false },
      { w: 15.5, h: 7.5, d: 14.5, ox: -2.2, oz: -1.4, warm: false },
      { w: 13.5, h: 7.0, d: 13.5, ox: 1.8, oz: 1.6, warm: true },
      { w: 10.5, h: 6.0, d: 10.5, ox: -0.6, oz: 0.4, warm: false }
    ];
    let cy = 0;
    const hikCoolGeo = createGeoBuilder(true);
    const hikWarmGeo = createGeoBuilder(true);
    const hikAccentGeo = createGeoBuilder(true);
    hikCoolGeo.setColor(0xffffff);
    hikWarmGeo.setColor(0xffffff);
    for (const st of strata) {
      const targetGeo = st.warm ? hikWarmGeo : hikCoolGeo;
      targetGeo.box(st.ox, cy + st.h / 2, st.oz, st.w, st.h, st.d, 0, 0, 0, 1.0);
      hikAccentGeo.setColor(0x38bdf8);
      hikAccentGeo.box(st.ox, cy + st.h - 0.32, st.oz, st.w + 0.25, 0.5, st.d + 0.25);
      hikAccentGeo.setColor(0xfff3c4);
      hikAccentGeo.box(st.ox, cy + 0.25, st.oz, st.w + 0.16, 0.28, st.d + 0.16);
      cy += st.h;
    }
    hikarie.add(
      new THREE.Mesh(hikCoolGeo.toGeometry(), hikMatCool),
      new THREE.Mesh(hikWarmGeo.toGeometry(), hikMatWarm),
      new THREE.Mesh(hikAccentGeo.toGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }))
    );
    const hikSignTex = makeCozySignTexture('渋谷東タワー', 'SHIBUYA EAST TOWER', '#0284c7');
    const hikSign = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.5, 0.45), new THREE.MeshBasicMaterial({ map: hikSignTex }));
    hikSign.position.set(-0.6, cy + 1.5, 5.2);
    hikSign.rotation.y = -0.35;
    hikarie.add(hikSign);
    worldGroup.add(hikarie);

    // 4) SHIBUYA STATION SILHOUETTE + ELEVATED VIADUCT + COMMUTER TRAIN + GENERIC STATION TOWER BEHIND
    buildStationComplex(worldGroup);

    // 5) Distant Low-Poly Tokyo Skyline Horizon Ring (batched into 1 InstancedMesh; preserves playable-square guard!)
    const skyColors = [0xb9c9dd, 0xc3cfdd, 0xb4c4d6, 0xcdbfae, 0xaec6d8];
    const validTowers = [];
    for (const tower of skylineTowerPlan(halfSize)) {
      // Never render a backdrop tower inside the playable square: it has
      // no collider, so it reads as a plain grey building blocking the
      // road that the player walks straight through.
      if (tower.intersectsPlayable) continue;
      validTowers.push(tower);
    }
    if (validTowers.length) {
      const skyInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        Toon.toonMat(0xffffff),
        validTowers.length
      );
      const dummy = new THREE.Object3D();
      const tmpCol = new THREE.Color();
      validTowers.forEach((tower, idx) => {
        dummy.position.set(tower.x, tower.h / 2 - 0.15, tower.z);
        dummy.rotation.set(0, tower.yaw, 0);
        dummy.scale.set(tower.w, tower.h, tower.d);
        dummy.updateMatrix();
        skyInst.setMatrixAt(idx, dummy.matrix);
        tmpCol.setHex(skyColors[tower.index % skyColors.length]);
        skyInst.setColorAt(idx, tmpCol);
      });
      skyInst.instanceMatrix.needsUpdate = true;
      if (skyInst.instanceColor) skyInst.instanceColor.needsUpdate = true;
      skyInst.userData.isSkylineBackdrop = true;
      worldGroup.add(skyInst);
    }
  }

  // Shibuya Station complex: layered station hall atop 155538676, elevated
  // railway viaduct (x=63..73, y=8.4m) with V-shaped platform canopy, catenary
  // gantries & overhead wires, animated 4-car generic commuter train, skywalk
  // deck, and tall generic skyscraper silhouette inside existing solid 904652318.
  function buildStationComplex(worldGroup) {
    const steelDark = createGeoBuilder();
    const steelLight = createGeoBuilder();
    const concrete = createGeoBuilder();
    const accentGreen = createGeoBuilder();
    const warmLight = createGeoBuilder();
    const glassPanels = createGeoBuilder();

    // A) Station Building Upper Concourse & Layered Decks atop 155538676 (x∈[36..52], z∈[38..54], roof y=6.2)
    concrete.box(44.2, 8.8, 45.6, 14.4, 5.2, 13.8);
    // Layered concourse terrace cornice & projecting Hachiko Exit canopy
    steelLight.box(44.2, 6.65, 45.6, 15.6, 0.45, 15.0);
    steelLight.box(44.2, 11.45, 45.6, 15.4, 0.48, 14.6);
    // Clerestory station skylight ridge + rooftop mechanical vents
    steelDark.box(44.2, 12.4, 45.6, 9.6, 1.35, 7.6);
    glassPanels.box(44.2, 12.35, 45.6, 9.8, 0.85, 7.8);
    // Station hall wrap-around horizontal ribbon glazing
    glassPanels.box(44.2, 8.95, 45.6, 14.62, 2.35, 14.02);
    // Vertical steel window mullions on station upper facade
    for (let ox = -6.0; ox <= 6.0; ox += 2.4) {
      steelDark.box(44.2 + ox, 8.95, 38.55, 0.16, 2.5, 0.22);
      steelDark.box(44.2 + ox, 8.95, 52.65, 0.16, 2.5, 0.22);
    }
    for (let oz = -5.4; oz <= 5.4; oz += 2.7) {
      steelDark.box(36.9, 8.95, 45.6 + oz, 0.22, 2.5, 0.16);
      steelDark.box(51.5, 8.95, 45.6 + oz, 0.22, 2.5, 0.16);
    }
    // Commuter green station fascia stripe
    accentGreen.box(44.2, 6.95, 45.6, 15.72, 0.42, 15.12);

    // Hachiko Exit signboard facing NW toward Hachiko Square & Scramble Crossing
    const stBandTex = makeJrStationBandTexture();
    const stSign = new THREE.Mesh(
      new THREE.BoxGeometry(14.8, 3.2, 0.42),
      new THREE.MeshBasicMaterial({ map: stBandTex })
    );
    Toon.addOutline(stSign, 1.03, 0x3b2f2f);
    stSign.position.set(42.0, 9.5, 40.6);
    stSign.rotation.y = -Math.PI * 0.24;
    worldGroup.add(stSign);

    // Elevated Enclosed Pedestrian Skywalk Deck spanning from Station Building (x=51) east to Viaduct/East Deck (x=76) at y=7.6m (completely overhead!)
    concrete.box(63.2, 7.25, 46.0, 24.4, 0.55, 5.2);
    steelLight.box(63.2, 10.05, 46.0, 24.6, 0.35, 5.5);
    glassPanels.box(63.2, 8.65, 46.0, 24.0, 2.15, 4.9);
    for (let sx = 53; sx <= 73; sx += 4.0) {
      steelDark.box(sx, 8.65, 43.45, 0.18, 2.6, 0.22);
      steelDark.box(sx, 8.65, 48.55, 0.18, 2.6, 0.22);
    }

    // B) Elevated Railway Viaduct Deck (x=63..73, y=8.4m, spanning N-S z=-48..122 over street!)
    const vx = 68.0;
    const vy = 8.4;
    const zMin = -48, zMax = 122, vLen = zMax - zMin, vMid = (zMin + zMax) * 0.5;
    // Main steel box-girder bridge deck + noise barrier side walls + ballast slab
    steelDark.box(vx, vy - 0.55, vMid, 10.6, 1.1, vLen);
    concrete.box(vx, vy + 0.12, vMid, 10.2, 0.28, vLen);
    // Raised concrete/steel sound-barrier parapets along both sides of viaduct
    steelLight.box(vx - 5.15, vy + 0.62, vMid, 0.32, 0.95, vLen);
    steelLight.box(vx + 5.15, vy + 0.62, vMid, 0.32, 0.95, vLen);
    // Commuter green bridge stripe along viaduct outer fascia (iconic elevated crossing look over street!)
    accentGreen.box(vx - 5.34, vy - 0.52, vMid, 0.14, 0.42, vLen);
    accentGreen.box(vx + 5.34, vy - 0.52, vMid, 0.14, 0.42, vLen);
    // Steel vertical stiffener ribs along viaduct girder sides
    for (let rz = zMin + 4; rz <= zMax - 4; rz += 6) {
      steelDark.box(vx - 5.32, vy - 0.55, rz, 0.22, 1.05, 0.24);
      steelDark.box(vx + 5.32, vy - 0.55, rz, 0.22, 1.05, 0.24);
    }
    // Twin elevated tracks (westbound track x=65.2, eastbound track x=70.8) — continuous steel rails + crossties
    for (const tx of [65.2, 70.8]) {
      steelDark.box(tx - 0.55, vy + 0.32, vMid, 0.10, 0.12, vLen);
      steelDark.box(tx + 0.55, vy + 0.32, vMid, 0.10, 0.12, vLen);
    }
    for (let tz = zMin + 2; tz <= zMax - 2; tz += 2.2) {
      concrete.box(65.2, vy + 0.24, tz, 1.8, 0.08, 0.26);
      concrete.box(70.8, vy + 0.24, tz, 1.8, 0.08, 0.26);
    }

    // Viaduct cantilevered steel support brackets anchored strictly into EXISTING solid footprints (ZERO street piers!)
    // 1) Anchored into 155538676 east roof edge (x=51.5, z=40..52)
    for (const pz of [40.5, 51.5]) {
      steelDark.box(57.5, 6.9, pz, 13.0, 0.55, 0.85, 0, 0, 0.14);
      steelDark.box(51.4, 7.0, pz, 0.9, 1.8, 0.95);
    }
    // 2) Anchored into existing solid podium 904652318 (x∈[75..136], z∈[82..124], h=2.2)
    for (const pz of [86, 102, 118]) {
      concrete.box(76.2, 5.2, pz, 1.6, 6.2, 1.6);
      steelDark.box(72.0, 7.8, pz, 9.6, 0.65, 1.1);
    }
    // 3) Anchored into existing solid building 116806281 east edge (x=60, z=-44..-16)
    for (const pz of [-42, -28, -14]) {
      steelDark.box(64.0, 7.7, pz, 8.8, 0.65, 1.0);
    }

    // C) Elevated Station Island Platform & V-Shaped Canopy Roof (z=22..78, y=8.5..13.2m)
    const platZ0 = 22, platZ1 = 78, platLen = platZ1 - platZ0, platMid = (platZ0 + platZ1) * 0.5;
    // Center island platform slab between the two tracks (x=68.0, width 3.4m)
    concrete.box(vx, vy + 0.65, platMid, 3.4, 0.95, platLen);
    // Yellow platform safety tactile edge strips
    warmLight.box(vx - 1.56, vy + 1.15, platMid, 0.24, 0.06, platLen);
    warmLight.box(vx + 1.56, vy + 1.15, platMid, 0.24, 0.06, platLen);
    // V-shaped cantilevered platform canopy roof (two angled wings) + centerline support columns + warm fluorescent lights
    steelLight.box(vx - 2.6, vy + 4.35, platMid, 5.4, 0.22, platLen + 2.0, 0, 0, -0.14);
    steelLight.box(vx + 2.6, vy + 4.35, platMid, 5.4, 0.22, platLen + 2.0, 0, 0, 0.14);
    steelDark.box(vx, vy + 4.02, platMid, 0.65, 0.42, platLen + 2.0);
    warmLight.box(vx - 1.5, vy + 3.98, platMid, 0.34, 0.10, platLen - 4.0);
    warmLight.box(vx + 1.5, vy + 3.98, platMid, 0.34, 0.10, platLen - 4.0);
    for (let cz = platZ0 + 4; cz <= platZ1 - 4; cz += 9) {
      steelDark.box(vx, vy + 2.55, cz, 0.38, 3.1, 0.38);
    }
    // Generic platform station nameplate hanging under canopy
    const platSignTex = makeCozySignTexture('渋谷 SHIBUYA', '1・2番線 環状ホーム', '#65a30d');
    const platSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.95, 3.4),
      new THREE.MeshBasicMaterial({ map: platSignTex })
    );
    platSign.position.set(vx - 1.75, vy + 3.15, 44.0);
    worldGroup.add(platSign);

    // D) Overhead Catenary Steel H-Frame Gantries & Contact/Messenger Wires (10 portals along full viaduct)
    for (let gz = zMin + 5; gz <= zMax - 5; gz += 17) {
      steelDark.box(vx - 5.05, vy + 3.25, gz, 0.26, 6.0, 0.26);
      steelDark.box(vx + 5.05, vy + 3.25, gz, 0.26, 6.0, 0.26);
      steelDark.box(vx, vy + 6.1, gz, 10.5, 0.28, 0.24);
      steelLight.box(vx, vy + 5.55, gz, 10.2, 0.12, 0.12);
      // Insulator drop arms above both tracks
      steelLight.box(65.2, vy + 5.45, gz, 0.14, 0.72, 0.14);
      steelLight.box(70.8, vy + 5.45, gz, 0.14, 0.72, 0.14);
    }
    // Continuous overhead contact & messenger wires over both tracks
    for (const tx of [65.2, 70.8]) {
      steelDark.box(tx, vy + 5.08, vMid, 0.05, 0.05, vLen);
      steelDark.box(tx, vy + 5.72, vMid, 0.04, 0.04, vLen);
    }

    // E) Tall Generic Station Skyscraper Silhouette Behind (strictly inside existing solid 904652318 [75..136, 82..124])
    const tx = 104, tz = 103;
    const tw = 24, td = 19, th = 54;
    // Stepped lower & upper curtain-wall shaft (y=2.2..56.2m)
    glassPanels.box(tx, 2.2 + th * 0.5, tz, tw, th, td);
    // Horizontal floor spandrel bands + crisp vertical structural aluminum fins
    for (let fy = 6; fy <= 54; fy += 4.5) {
      steelLight.box(tx, fy, tz, tw + 0.35, 0.42, td + 0.35);
    }
    for (let fx = -tw * 0.45; fx <= tw * 0.45; fx += 4.0) {
      steelDark.box(tx + fx, 2.2 + th * 0.5, tz - td * 0.5 - 0.14, 0.32, th, 0.28);
      steelDark.box(tx + fx, 2.2 + th * 0.5, tz + td * 0.5 + 0.14, 0.32, th, 0.28);
    }
    for (let fz = -td * 0.42; fz <= td * 0.42; fz += 4.0) {
      steelDark.box(tx - tw * 0.5 - 0.14, 2.2 + th * 0.5, tz + fz, 0.28, th, 0.32);
      steelDark.box(tx + tw * 0.5 + 0.14, 2.2 + th * 0.5, tz + fz, 0.28, th, 0.32);
    }
    // Stepped observation roof deck & crown parapet (no real name!)
    steelLight.box(tx, 57.6, tz, tw * 0.72, 2.8, td * 0.72);
    steelDark.box(tx, 59.3, tz, tw * 0.76, 0.55, td * 0.76);
    warmLight.box(tx, 56.3, tz, tw + 0.48, 0.36, td + 0.48);

    // Flush batched static Station + Viaduct + Tower geometry (only 6 draw calls!)
    worldGroup.add(
      new THREE.Mesh(steelDark.toGeometry(), Toon.toonMat(0x334155)),
      new THREE.Mesh(steelLight.toGeometry(), Toon.toonMat(0x94a3b8)),
      new THREE.Mesh(concrete.toGeometry(), Toon.toonMat(0xd6d1c7)),
      new THREE.Mesh(accentGreen.toGeometry(), new THREE.MeshBasicMaterial({ color: 0x78b833 })),
      new THREE.Mesh(warmLight.toGeometry(), new THREE.MeshBasicMaterial({ color: 0xffe8a3 })),
      new THREE.Mesh(glassPanels.toGeometry(), Toon.toonMat(0x8bb8cc))
    );

    // F) Animated 4-Car Generic Commuter Train gliding on elevated track (x=65.2, y=8.95)
    const trainGroup = new THREE.Group();
    trainGroup.position.set(65.2, vy + 0.55, 48.0);
    const bodyGeo = createGeoBuilder();
    const stripeGeo = createGeoBuilder();
    const winGeo = createGeoBuilder();
    const darkGeo = createGeoBuilder();
    const lampGeo = createGeoBuilder();

    const carCount = 4;
    const carLen = 10.6;
    const carGap = 0.45;
    const totalLen = carCount * carLen + (carCount - 1) * carGap;
    for (let ci = 0; ci < carCount; ci++) {
      const cz = -totalLen * 0.5 + carLen * 0.5 + ci * (carLen + carGap);
      // Silver-aluminum commuter car shell
      bodyGeo.box(0, 1.72, cz, 2.55, 2.55, carLen);
      // Roof crown + AC units
      bodyGeo.box(0, 3.12, cz, 2.25, 0.24, carLen - 0.4);
      darkGeo.box(0, 3.36, cz - 1.6, 1.35, 0.32, 2.4);
      darkGeo.box(0, 3.36, cz + 1.6, 1.35, 0.32, 2.4);
      // Fresh leaf-green commuter horizontal livery stripes (generic, zero real brand logo)
      stripeGeo.box(0, 1.15, cz, 2.61, 0.34, carLen + 0.02);
      stripeGeo.box(0, 2.72, cz, 2.61, 0.16, carLen + 0.02);
      // Side passenger windows + sliding doors
      for (let wz = -carLen * 0.36; wz <= carLen * 0.36; wz += 2.35) {
        winGeo.box(0, 1.98, cz + wz, 2.62, 0.92, 1.45);
      }
      // Underframe skirt + bogies
      darkGeo.box(0, 0.32, cz, 2.22, 0.52, carLen - 0.6);
      darkGeo.box(0, 0.18, cz - 3.2, 2.35, 0.44, 1.8);
      darkGeo.box(0, 0.18, cz + 3.2, 2.35, 0.44, 1.8);
      // Inter-car rubber gangway bellows
      if (ci < carCount - 1) {
        darkGeo.box(0, 1.62, cz + carLen * 0.5 + carGap * 0.5, 1.95, 2.1, carGap + 0.08);
      }
      // Diamond roof pantograph on cars 1 & 2 touching the overhead contact wire
      if (ci === 1 || ci === 2) {
        darkGeo.box(0, 3.72, cz - 0.35, 0.12, 0.85, 0.12, 0.42, 0, 0);
        darkGeo.box(0, 3.72, cz + 0.35, 0.12, 0.85, 0.12, -0.42, 0, 0);
        darkGeo.box(0, 4.18, cz, 1.35, 0.08, 0.22);
      }
      // Front & rear cab windshields + warm headlights
      if (ci === 0 || ci === carCount - 1) {
        const endSign = ci === 0 ? -1 : 1;
        const endZ = cz + endSign * (carLen * 0.5 + 0.03);
        winGeo.box(0, 2.02, endZ, 2.12, 1.05, 0.12);
        stripeGeo.box(0, 1.15, endZ, 2.48, 0.36, 0.12);
        lampGeo.box(-0.78, 0.82, endZ + endSign * 0.03, 0.34, 0.22, 0.08);
        lampGeo.box(0.78, 0.82, endZ + endSign * 0.03, 0.34, 0.22, 0.08);
      }
    }

    stationTrainWinMat = new THREE.MeshBasicMaterial({ color: 0x334e68 });
    trainGroup.add(
      new THREE.Mesh(bodyGeo.toGeometry(), Toon.toonMat(0xe2e8f0)),
      new THREE.Mesh(stripeGeo.toGeometry(), new THREE.MeshBasicMaterial({ color: 0x78b833 })),
      new THREE.Mesh(winGeo.toGeometry(), stationTrainWinMat),
      new THREE.Mesh(darkGeo.toGeometry(), Toon.toonMat(0x2d3748)),
      new THREE.Mesh(lampGeo.toGeometry(), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }))
    );
    trainGroup.userData.isStationTrain = true;
    worldGroup.add(trainGroup);
    stationTrainGroup = trainGroup;
  }

  // Detailed 1948 Bronze Akita Hachiko Monument strictly inside existing r=2.0m collider
  function buildHachikoMonument(pos) {
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);
    g.add(Toon.makeContactShadow(2.4, 0.65));

    const graniteDark = createGeoBuilder();
    const graniteLight = createGeoBuilder();
    const bronzeBody = createGeoBuilder();
    const bronzeShiny = createGeoBuilder(); // polished shiny paws & muzzle from touching!

    // Low touchable stone pedestal (~1.16m tall, max radius 1.88m <= 2.0m collider)
    graniteDark.cyl(0, 0.12, 0, 1.82, 1.88, 0.24, 8);
    graniteLight.cyl(0, 0.32, 0, 1.48, 1.56, 0.20, 8);
    // Chamfered main granite plinth block (touchable waist height)
    graniteLight.box(0, 0.72, 0, 1.52, 0.66, 1.72, 0, Math.PI * 0.48, 0);
    graniteDark.box(0, 1.09, 0, 1.66, 0.14, 1.86, 0, Math.PI * 0.48, 0);

    // Detailed sitting bronze Akita statue (faces Shibuya Station: yaw = Math.PI * 0.48)
    const fy = Math.PI * 0.48;
    const sinY = Math.sin(fy), cosY = Math.cos(fy);
    const dogPt = (lx, ly, lz) => [lx * cosY + lz * sinY, 1.16 + ly, -lx * sinY + lz * cosY];
    const addBronzePart = (builder, lx, ly, lz, w, h, d, rx, ry, rz) => {
      const [wx, wy, wz] = dogPt(lx, ly, lz);
      builder.box(wx, wy, wz, w, h, d, rx || 0, fy + (ry || 0), rz || 0);
    };
    const addBronzeCyl = (builder, lx, ly, lz, rt, rb, h, segs, rx, ry, rz) => {
      const [wx, wy, wz] = dogPt(lx, ly, lz);
      builder.cyl(wx, wy, wz, rt, rb, h, segs || 8, rx || 0, fy + (ry || 0), rz || 0);
    };

    // Sitting Akita torso (upright proud chest + sloping back toward sitting haunches)
    addBronzeCyl(bronzeBody, 0, 0.56, -0.02, 0.27, 0.34, 0.72, 10, 0.30, 0, 0);
    // Broad Akita chest
    addBronzePart(bronzeBody, 0, 0.66, 0.20, 0.46, 0.46, 0.34, 0.16, 0, 0);
    // Folded sitting hindquarters / haunches
    addBronzePart(bronzeBody, 0, 0.24, -0.22, 0.54, 0.42, 0.52, -0.1, 0, 0);
    addBronzeCyl(bronzeBody, -0.24, 0.24, -0.12, 0.14, 0.16, 0.42, 8, 0.65, 0, 0);
    addBronzeCyl(bronzeBody, 0.24, 0.24, -0.12, 0.14, 0.16, 0.42, 8, 0.65, 0, 0);
    // Rear paws tucked cleanly on pedestal
    addBronzePart(bronzeBody, -0.24, 0.08, 0.08, 0.14, 0.11, 0.24);
    addBronzePart(bronzeBody, 0.24, 0.08, 0.08, 0.14, 0.11, 0.24);
    // Sturdy straight Akita front legs planted proudly forward
    addBronzeCyl(bronzeBody, -0.17, 0.36, 0.30, 0.085, 0.095, 0.58, 8, -0.06, 0, 0);
    addBronzeCyl(bronzeBody, 0.17, 0.36, 0.30, 0.085, 0.095, 0.58, 8, -0.06, 0, 0);
    // POLISHED SHINY FRONT PAWS (worn gleaming golden-bronze from generations of visitors touching!)
    addBronzePart(bronzeShiny, -0.17, 0.08, 0.38, 0.16, 0.12, 0.24);
    addBronzePart(bronzeShiny, 0.17, 0.08, 0.38, 0.16, 0.12, 0.24);
    addBronzePart(bronzeShiny, -0.17, 0.16, 0.33, 0.13, 0.12, 0.14);
    addBronzePart(bronzeShiny, 0.17, 0.16, 0.33, 0.13, 0.12, 0.14);
    // Neck ruff & classic leather-style bronze collar
    addBronzeCyl(bronzeBody, 0, 0.94, 0.20, 0.20, 0.25, 0.26, 10, 0.18, 0, 0);
    addBronzeCyl(bronzeShiny, 0, 0.89, 0.21, 0.24, 0.24, 0.07, 10, 0.18, 0, 0);
    // Broad Akita head (slightly tilted up watching Shibuya Station!)
    addBronzePart(bronzeBody, 0, 1.15, 0.28, 0.38, 0.34, 0.38, -0.12, 0, 0);
    addBronzePart(bronzeBody, 0, 1.24, 0.26, 0.34, 0.16, 0.34, -0.10, 0, 0);
    // POLISHED SHINY MUZZLE & SNOUT (gleaming warm golden-bronze contrast!)
    addBronzePart(bronzeShiny, 0, 1.10, 0.53, 0.21, 0.18, 0.24, -0.08, 0, 0);
    addBronzePart(bronzeShiny, 0, 1.15, 0.62, 0.11, 0.09, 0.08);
    // Iconic Akita pointed ears: right ear alert & forward, left ear slightly bent/drooped (Hachiko's famous signature!)
    addBronzeCyl(bronzeBody, 0.14, 1.38, 0.25, 0.02, 0.085, 0.24, 6, 0.24, 0, -0.18);
    addBronzeCyl(bronzeBody, -0.15, 1.35, 0.27, 0.02, 0.085, 0.22, 6, 0.45, 0, 0.42);
    // Thick curled Akita tail resting over the back haunches (3-segment curl)
    addBronzeCyl(bronzeBody, 0, 0.40, -0.48, 0.08, 0.10, 0.34, 8, -0.75, 0, 0);
    addBronzeCyl(bronzeBody, 0, 0.62, -0.49, 0.09, 0.085, 0.32, 8, 0.35, 0, 0);
    addBronzeCyl(bronzeBody, 0.04, 0.68, -0.34, 0.065, 0.085, 0.24, 8, 1.25, 0, 0);

    // Recessed bronze inscription plaque (忠犬ハチ公) on pedestal front face
    const plaqueTex = makeHachikoPlaqueTexture();
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.98, 0.46),
      new THREE.MeshBasicMaterial({ map: plaqueTex })
    );
    const [px, py, pz] = dogPt(0, -0.44, 0.875);
    plaque.position.set(px, py, pz);
    plaque.rotation.y = fy;

    g.add(
      new THREE.Mesh(graniteDark.toGeometry(), Toon.toonMat(0x6b6760)),
      new THREE.Mesh(graniteLight.toGeometry(), Toon.toonMat(0xc9c0b1)),
      new THREE.Mesh(bronzeBody.toGeometry(), Toon.toonMat(0x5c4a38)),
      new THREE.Mesh(bronzeShiny.toGeometry(), Toon.toonMat(0xd4a652, { emissive: 0x3a280a, emissiveIntensity: 0.24 })),
      plaque
    );
    g.userData.isHachikoMonument = true;
    return g;
  }

  // Center Gai (渋谷センター街): continuous small youth-culture shop row on BOTH sides
  // of the narrow pedestrian lane, dense projecting sode-kanban blade signs, striped
  // awnings & noren curtains, illuminated display windows, and overhead lantern strings.
  // Every element sits flush on existing OSM building walls or overhead (y>=5.4m): ZERO new colliders!
  function buildCenterGaiDetail(worldGroup) {
    const shopGeo = createGeoBuilder();
    const awningGeo = createGeoBuilder();
    const bladeGeo = createGeoBuilder();
    const trimGeo = createGeoBuilder();
    const wireGeo = createGeoBuilder();
    const lanternPositions = [];

    // 4 real OSM building wall segments flanking the Center Gai pedestrian street
    const wallRuns = [
      { ax: -23.2, az: -29.3, bx: -49.8, bz: -55.9, skipPt: [-36.39, -42.71], skipR: 5.8 }, // SW wall (skips shop_ramen cleanly)
      { ax: -7.6,  az: -29.7, bx: -21.1, bz: -43.1 }, // NE wall 1 (behind media facade)
      { ax: -22.2, az: -44.2, bx: -28.9, bz: -49.6 }, // NE wall 2
      { ax: -31.9, az: -52.0, bx: -48.5, bz: -69.0 }  // NE wall 3
    ];

    let shopIdx = 0;
    let bladeIdx = 0;
    for (const run of wallRuns) {
      const dx = run.bx - run.ax, dz = run.bz - run.az;
      const len = Math.hypot(dx, dz);
      // Outward normal facing the Center Gai street centerline around (-26, -40)
      let nx = -dz / len, nz = dx / len;
      const midX = (run.ax + run.bx) * 0.5, midZ = (run.az + run.bz) * 0.5;
      if (nx * (-26 - midX) + nz * (-40 - midZ) < 0) { nx = -nx; nz = -nz; }
      const yaw = Math.atan2(nx, nz);

      const bayW = 4.15;
      const count = Math.max(1, Math.floor((len - 1.2) / bayW));
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const cx = run.ax + dx * t;
        const cz = run.az + dz * t;
        if (run.skipPt && Math.hypot(cx - run.skipPt[0], cz - run.skipPt[1]) < run.skipR) continue;

        // 1) Illuminated ground-floor small youth-culture shop display window & fascia (flush 0.14m proud)
        const col = shopIdx % 4, row = Math.floor((shopIdx % 8) / 4);
        const u0 = col * 0.25, u1 = (col + 1) * 0.25;
        const v0 = 1 - (row + 1) * 0.5, v1 = 1 - row * 0.5;
        shopGeo.uvPanel(cx + nx * 0.18, 1.85, cz + nz * 0.18, bayW - 0.34, 3.1, 0, yaw, 0, u0, v0, u1, v1, false);
        // Dark storefront frame pilasters & sill
        trimGeo.box(cx + nx * 0.10, 1.85, cz + nz * 0.10, bayW - 0.16, 3.3, 0.14, 0, yaw, 0);

        // 2) Striped awning or hanging noren curtain (alternating for dense Shibuya lane character!)
        const awBand = shopIdx % 4;
        const av0 = 1 - (awBand + 1) * 0.25, av1 = 1 - awBand * 0.25;
        if (shopIdx % 3 === 0) {
          // Hanging noren cloth panels under timber eave
          trimGeo.box(cx + nx * 0.42, 3.32, cz + nz * 0.42, bayW - 0.35, 0.12, 0.65, 0, yaw, 0);
          awningGeo.uvPanel(cx + nx * 0.62, 2.86, cz + nz * 0.62, bayW - 0.62, 0.78, 0, yaw, 0, 0, av0, 1, av1, true);
        } else {
          // Angled striped canvas shop awning
          awningGeo.uvBox(cx + nx * 0.52, 3.38, cz + nz * 0.52, bayW - 0.32, 0.12, 1.02, 0.32, yaw, 0, 0, av0, 1, av1);
        }

        // 3) Dense projecting vertical sode-kanban blade signs (2 per storefront at 2F & 3F!)
        for (let tier = 0; tier < 2; tier++) {
          const bCol = bladeIdx % 8, bRow = Math.floor((bladeIdx % 16) / 8);
          const bu0 = bCol * 0.125, bu1 = (bCol + 1) * 0.125;
          const bv0 = 1 - (bRow + 1) * 0.5, bv1 = 1 - bRow * 0.5;
          const bY = tier === 0 ? 4.85 : 7.55;
          const bH = tier === 0 ? 2.15 : 2.35;
          const bOff = tier === 0 ? 0.88 : 1.02;
          const signYaw = yaw + Math.PI * 0.5;
          // Steel mounting bracket bar
          trimGeo.box(cx + nx * (bOff * 0.5), bY + bH * 0.36, cz + nz * (bOff * 0.5), 0.08, 0.08, bOff, 0, yaw, 0);
          trimGeo.box(cx + nx * (bOff * 0.5), bY - bH * 0.36, cz + nz * (bOff * 0.5), 0.08, 0.08, bOff, 0, yaw, 0);
          // Double-sided glowing vertical blade signboard
          bladeGeo.uvBox(cx + nx * bOff, bY, cz + nz * bOff, 0.92, bH, 0.16, 0, signYaw, 0, bu0, bv0, bu1, bv1);
          bladeIdx++;
        }
        shopIdx++;
      }
    }

    // 4) Overhead Center Gai Lantern / String-Light Spans (6 festoon spans high across the lane at y=5.5..6.0m)
    const spanCenters = [
      [-16.2, -29.8], [-21.5, -35.0], [-27.0, -40.4], [-32.5, -45.8], [-38.5, -51.6], [-44.5, -57.2]
    ];
    const perpX = 0.707, perpZ = -0.707; // perpendicular to NW-SE Center Gai axis
    const halfSpan = 5.1;
    for (const [sx, sz] of spanCenters) {
      const lx = sx - perpX * halfSpan, lz = sz - perpZ * halfSpan;
      const rx = sx + perpX * halfSpan, rz = sz + perpZ * halfSpan;
      const spanYaw = Math.atan2(rx - lx, rz - lz);
      wireGeo.box(sx, 5.82, sz, 0.05, 0.05, halfSpan * 2, 0, spanYaw, 0);
      for (let k = 0; k < 7; k++) {
        const u = (k + 0.5) / 7;
        const px = lx + (rx - lx) * u;
        const pz = lz + (rz - lz) * u;
        const sag = Math.sin(u * Math.PI) * 0.55;
        lanternPositions.push([px, 5.65 - sag, pz, k]);
      }
    }

    const shopAtlas = makeCenterGaiShopAtlasTexture();
    const awningAtlas = makeCenterGaiAwningAtlasTexture();
    const bladeAtlas = makeCenterGaiBladeAtlasTexture();
    worldGroup.add(
      new THREE.Mesh(shopGeo.toGeometry(), new THREE.MeshBasicMaterial({ map: shopAtlas })),
      new THREE.Mesh(awningGeo.toGeometry(), new THREE.MeshToonMaterial({ map: awningAtlas, gradientMap: Toon.getToonGradient(), side: THREE.DoubleSide })),
      new THREE.Mesh(bladeGeo.toGeometry(), new THREE.MeshBasicMaterial({ map: bladeAtlas })),
      new THREE.Mesh(trimGeo.toGeometry(), Toon.toonMat(0x2d2424)),
      new THREE.Mesh(wireGeo.toGeometry(), Toon.toonMat(0x1e293b))
    );

    if (lanternPositions.length) {
      centerGaiLanternMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const lInst = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.22, 8, 6),
        centerGaiLanternMat,
        lanternPositions.length
      );
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      const lCols = [0xffd166, 0xffe8a3, 0xe07a5f, 0xffd166, 0xf4a261, 0xffe8a3, 0xd96c75];
      lanternPositions.forEach(([px, py, pz, k], idx) => {
        dummy.position.set(px, py, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.85, 1.32, 0.85);
        dummy.updateMatrix();
        lInst.setMatrixAt(idx, dummy.matrix);
        col.setHex(lCols[k % lCols.length]);
        lInst.setColorAt(idx, col);
      });
      lInst.instanceMatrix.needsUpdate = true;
      if (lInst.instanceColor) lInst.instanceColor.needsUpdate = true;
      lInst.userData.isCenterGaiLanterns = true;
      worldGroup.add(lInst);
    }
  }

  function pickArchetype(b) {
    const nm = (b.name || '').toLowerCase();
    if (/西武|seibu|三井|三菱|住友|銀行/.test(nm)) return 'department_grand';
    if (/ヒカリエ|スクランブル|qfront|マークシティ|magnet|zara/.test(nm)) return 'glass_tower';
    if (b.district === 'dogenzaka') return (b.id % 3 === 0) ? 'traditional_machiya' : (b.id % 2 === 0 ? 'brick_boutique' : 'tokyo_pencil');
    if (b.district === 'centergai') return (b.id % 4 === 0) ? 'brick_boutique' : (b.id % 2 === 0 ? 'tokyo_pencil' : 'modern_terrace');
    if (b.district === 'hikarie') return (b.id % 2 === 0) ? 'glass_tower' : 'modern_terrace';
    if (b.district === 'seibu') return (b.id % 2 === 0) ? 'department_grand' : 'modern_terrace';
    return ARCHETYPES[Math.abs(b.id || 0) % ARCHETYPES.length];
  }

  function buildWorldFromOsm(worldGroup, osm) {
    osmData = osm;
    halfSize = (osm.meta && osm.meta.halfSizeM) || 175;
    clearStaticColliders();
    activeBuildings = sanitizeBuildings(osm.buildings || []);
    buildSpatialIndex(activeBuildings);
    cleanAndAnalyzeRoads(osm);
    buildingMatPairs = {};
    allBuildingMeshes = [];

    while (worldGroup.children.length > 0) worldGroup.remove(worldGroup.children[0]);

    // 1) Cozy Sunlit Spring Ground + Cached Night Ground (Crisp 2048px + 16x Anisotropy!)
    const groundDayCanvas = renderMapCanvas(osm, 2048, 'ground_day');
    groundTexDay = new THREE.CanvasTexture(groundDayCanvas);
    groundTexDay.colorSpace = THREE.SRGBColorSpace;
    groundTexDay.anisotropy = 16;

    const groundNightCanvas = renderMapCanvas(osm, 2048, 'ground_night');
    groundTexNight = new THREE.CanvasTexture(groundNightCanvas);
    groundTexNight.colorSpace = THREE.SRGBColorSpace;
    groundTexNight.anisotropy = 16;

    groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(halfSize * 2, halfSize * 2),
      new THREE.MeshToonMaterial({ map: groundTexDay, gradientMap: Toon.getToonGradient() })
    );
    groundMesh.rotation.x = -Math.PI / 2;
    // Wide outer horizon skirt so perimeter buildings near Hikarie never float over void!
    const skirtMat = Toon.toonMat(0xefe6d5);
    const skirtMesh = new THREE.Mesh(new THREE.PlaneGeometry(920, 920), skirtMat);
    skirtMesh.rotation.x = -Math.PI / 2;
    skirtMesh.position.y = -0.18;
    skirtMesh.userData.isHorizonSkirt = true;
    worldGroup.add(skirtMesh, groundMesh);

    // Storybook radar & fullmap base canvases
    minimapBaseCanvas = renderMapCanvas(osm, 512, 'radar');
    fullMapBaseCanvas = renderMapCanvas(osm, 640, 'fullmap');

    // 2) Extrude Real OSM Buildings with 6 Distinct Tokyo Architectural Archetypes
    // Merged by archetype + vertex-colored roofs/parapets/rooftops/gates so the
    // entire city skyline renders in ~15 draw calls instead of ~850!
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x4a3f3a, transparent: true, opacity: 0.42 });

    // Pre-build 6 shared archetype day materials (night textures built lazily on first night switch)
    const archDefaults = {
      glass_tower:         { wall: '#dbeafe', accent: '#0284c7', win: '#7dd3fc' },
      tokyo_pencil:        { wall: '#f8f4ec', accent: '#e07a5f', win: '#9fcddd' },
      brick_boutique:      { wall: '#e09f7d', accent: '#c26d53', win: '#8ecae6' },
      modern_terrace:      { wall: '#faf7f0', accent: '#f59e0b', win: '#9fcddd' },
      traditional_machiya: { wall: '#7f5539', accent: '#8d6346', win: '#fff3c4' },
      department_grand:    { wall: '#f3ead8', accent: '#e9c46a', win: '#98c1d9' }
    };
    const wallBuilders = {};
    for (const arch of ARCHETYPES) {
      const def = archDefaults[arch] || archDefaults.tokyo_pencil;
      const dayTex = createArchetypeFacadeTexture(arch, def.wall, def.accent, def.win, false);
      buildingMatPairs[arch] = {
        arch,
        def,
        dayMat: new THREE.MeshToonMaterial({ map: dayTex, gradientMap: Toon.getToonGradient(), vertexColors: true }),
        nightMat: null,
        meshes: []
      };
      wallBuilders[arch] = createGeoBuilder(true);
    }

    const roofAndTrimGeo = createGeoBuilder(true);
    const edgesBuilder = createLineBuilder();
    const worldSolidGeo = createGeoBuilder(true);
    const worldBasicGeo = createGeoBuilder(true);
    const worldGlassGeo = createGeoBuilder(true);
    const worldSignGeo = createGeoBuilder(false);
    const worldSignAtlas = createGridAtlas(512, 512, 2, 9);
    const terraceHedges = [];

    const addWorldSign = (key, title, sub, accentHex, cx, cy, cz, w, h, d, ry, customDraw) => {
      const uv = worldSignAtlas.alloc(key, (g, cw, ch) => {
        if (customDraw) customDraw(g, cw, ch);
        else drawCozySignInRect(g, cw, ch, title, sub, accentHex);
      });
      if (d > 0.01) worldSignGeo.uvBox(cx, cy, cz, w, h, d, 0, ry || 0, 0, uv[0], uv[1], uv[2], uv[3]);
      else worldSignGeo.uvPanel(cx, cy, cz, w, h, 0, ry || 0, 0, uv[0], uv[1], uv[2], uv[3], true);
    };

    const Assets = window.ShibuyaAssets;
    let signCount = 0;
    let waterTankCount = 0;
    let acUnitCount = 0;

    for (let bi = 0; bi < activeBuildings.length; bi++) {
      const b = activeBuildings[bi];
      if (!b.pts || b.pts.length < 3) continue;
      const shape = new THREE.Shape();
      shape.moveTo(b.pts[0][0], -b.pts[0][1]);
      for (let i = 1; i < b.pts.length; i++) shape.lineTo(b.pts[i][0], -b.pts[i][1]);
      shape.closePath();

      const dKey = DISTRICT_PALETTE[b.district] ? b.district : 'scramble';
      const pal = DISTRICT_PALETTE[dKey];
      const arch = pickArchetype(b);
      const bw = b.bbox[2] - b.bbox[0];
      const bd = b.bbox[3] - b.bbox[1];
      const minDim = Math.min(bw, bd);

      // Tiny Scramble Plaza OSM structures -> Detailed Tokyo Metro Glass Subway Entrances (batched!)
      const isSubwayKiosk = minDim < 5.5 && Math.max(bw, bd) < 10.5 && Math.hypot(b.cx, b.cz) < 34;
      if (isSubwayKiosk) {
        const kH = 2.45;
        let longAng = 0, longLen = -1;
        for (let i = 0; i < b.pts.length; i++) {
          const a = b.pts[i], c = b.pts[(i + 1) % b.pts.length];
          const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
          if (L > longLen) { longLen = L; longAng = Math.atan2(c[1] - a[1], c[0] - a[0]); }
        }
        const ux = Math.cos(longAng), uz = Math.sin(longAng);
        const vx = -uz, vz = ux;
        let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
        for (const p of b.pts) {
          const du = (p[0] - b.cx) * ux + (p[1] - b.cz) * uz;
          const dv = (p[0] - b.cx) * vx + (p[1] - b.cz) * vz;
          uMin = Math.min(uMin, du); uMax = Math.max(uMax, du);
          vMin = Math.min(vMin, dv); vMax = Math.max(vMax, dv);
        }
        const kw = (uMax - uMin) * 0.98;
        const kd = (vMax - vMin) * 0.98;
        const kcx = b.cx + ux * (uMin + uMax) / 2 + vx * (vMin + vMax) / 2;
        const kcz = b.cz + uz * (uMin + uMax) / 2 + vz * (vMin + vMax) / 2;
        const yaw = -longAng;
        const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
        const kPt = (lx, ly, lz) => [kcx + lx * cosY + lz * sinY, ly, kcz - lx * sinY + lz * cosY];
        addStaticCollider({ type: 'box', x: kcx, z: kcz, w: kw, d: kd, yaw, label: 'subway kiosk' });

        worldSolidGeo.setColor(0x1e293b);
        worldSolidGeo.box(kcx, (kH - 0.35) / 2, kcz, kw - 0.35, kH - 0.35, kd - 0.35, 0, yaw, 0);
        worldGlassGeo.setColor(0xbae6fd);
        worldGlassGeo.box(kcx, (kH - 0.2) / 2, kcz, kw, kH - 0.2, kd, 0, yaw, 0);
        worldSolidGeo.setColor(0x16a34a);
        worldSolidGeo.box(kcx, kH, kcz, kw + 0.35, 0.38, kd + 0.35, 0, yaw, 0);
        worldSolidGeo.setColor(0x475569);
        for (const px of [-kw * 0.48, 0, kw * 0.48]) {
          for (const pz of [-kd * 0.48, kd * 0.48]) {
            const [wx, wy, wz] = kPt(px, kH / 2, pz);
            worldSolidGeo.cyl(wx, wy, wz, 0.07, 0.07, kH, 6);
          }
        }
        const [sx, sy, sz] = kPt(0, kH + 0.62, kd * 0.46);
        addWorldSign('subway_exit', '', '', '#16a34a', sx, sy, sz, Math.min(kw * 0.78, 3.6), 0.92, 0.16, yaw, drawSubwayExitInRect);
        continue;
      }

      // Varied building heights per archetype so skyline has rich natural rhythm!
      const hBoost = arch === 'glass_tower' ? 3.5 : arch === 'traditional_machiya' ? -2.0 : 0;
      const h = b._podiumH || Math.min(23, Math.max(6.2, b.h * 0.52 + hBoost));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);

      const roofCol = arch === 'traditional_machiya' ? 0x334155
        : arch === 'glass_tower' ? 0x94a3b8
        : arch === 'brick_boutique' ? 0xc26d53
        : arch === 'modern_terrace' ? 0xe5e0d8
        : pal.roof;
      const wallTint = arch === 'tokyo_pencil' ? pal.wall : 0xffffff;
      roofAndTrimGeo.appendGeometry(geo, null, roofCol, 0);
      wallBuilders[arch].appendGeometry(geo, null, wallTint, 1);

      const edgesGeo = new THREE.EdgesGeometry(geo, 35);
      edgesBuilder.appendEdges(edgesGeo);
      if (edgesGeo.dispose) edgesGeo.dispose();
      if (geo.dispose) geo.dispose();

      // Architectural Parapet / Cornice Trim merged into roofAndTrimGeo
      if (!b._podiumH) {
        const trimGeo = new THREE.ExtrudeGeometry(shape, { depth: arch === 'traditional_machiya' ? 0.7 : 0.48, bevelEnabled: false });
        trimGeo.rotateX(-Math.PI / 2);
        const trimColor = arch === 'traditional_machiya' ? 0x1e293b
          : arch === 'department_grand' ? 0xe9c46a
          : pal.accent;
        const lipX = 1 + 0.32 / Math.max(bw, 1);
        const lipZ = 1 + 0.32 / Math.max(bd, 1);
        roofAndTrimGeo.appendGeometry(trimGeo, {
          sx: lipX, sy: 1, sz: lipZ,
          tx: b.cx * (1 - lipX), ty: h - 0.06, tz: b.cz * (1 - lipZ)
        }, trimColor);
        if (trimGeo.dispose) trimGeo.dispose();
      } else {
        worldSolidGeo.setColor(0x40916c);
        for (let i = 0; i < b.pts.length; i++) {
          const a = b.pts[i], c = b.pts[(i + 1) % b.pts.length];
          const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
          if (len < 1.2) continue;
          worldSolidGeo.box((a[0] + c[0]) / 2, h + 0.27, (a[1] + c[1]) / 2, len, 0.55, 0.5, 0, Math.atan2(-(c[1] - a[1]), c[0] - a[0]), 0);
        }
      }

      // Rooftop Architectural Silhouettes (batched into worldSolidGeo / wallBuilders / terraceHedges!)
      if (minDim > 5.5 && b.id !== 155538676 && !b._podiumH) {
        const [ax, az, anchorClear] = roofAnchor(b);
        if (arch === 'traditional_machiya') {
          const fit = fitRoofBox(b, ax, az, Math.min(bw * 0.56, 9.0), Math.min(bd * 0.56, 9.0));
          if (fit) {
            worldSolidGeo.setColor(0x1e293b);
            worldSolidGeo.box(ax, h + 0.58, az, fit[0], 1.15, fit[1]);
            if (roofBoxFits(b, ax, az, fit[0] * 0.85, 0.45)) {
              worldSolidGeo.setColor(0x475569);
              worldSolidGeo.box(ax, h + 1.28, az, fit[0] * 0.85, 0.32, 0.45);
            }
          }
        } else if ((arch === 'glass_tower' || arch === 'department_grand') && minDim > 11.0) {
          const fit = fitRoofBox(b, ax, az, Math.min(bw * 0.34, 6.4), Math.min(bd * 0.34, 6.4));
          if (fit) {
            const ph = 1.85;
            wallBuilders[arch].setColor(0xffffff);
            wallBuilders[arch].box(ax, h + ph / 2, az, fit[0], ph, fit[1], 0, 0, 0, 1.0);
            if (Assets && acUnitCount < 42 && bi % 2 === 0 && roofBoxFits(b, ax + fit[0] * 0.18, az, 1.6, 1.6)) {
              acUnitCount++;
              Assets.mount('prop_ac_unit', worldGroup, { x: ax + fit[0] * 0.18, y: h + ph, z: az, rotY: (bi % 4) * 1.57, scale: 0.95 });
            }
          }
        } else if (arch === 'modern_terrace') {
          const fit = fitRoofBox(b, ax, az, Math.min(bw * 0.42, 6.2), Math.min(bd * 0.42, 6.2));
          if (fit && anchorClear >= 0.8) {
            worldSolidGeo.setColor(0xb08968);
            worldSolidGeo.box(ax, h + 0.33, az, fit[0], 0.65, fit[1]);
            terraceHedges.push({ x: ax, y: h + 1.35, z: az, hex: bi % 2 === 0 ? 0x74c69d : 0xffb7c5 });
          }
        } else if (Assets && waterTankCount < 38 && (bi % 2 === 0) && anchorClear >= 1.15) {
          waterTankCount++;
          Assets.mount('prop_water_tank', worldGroup, {
            x: ax, y: h, z: az,
            rotY: (bi % 4) * (Math.PI / 2), scale: 1.02
          });
        } else if (Assets && acUnitCount < 44 && anchorClear >= 1.0) {
          acUnitCount++;
          Assets.mount('prop_ac_unit', worldGroup, {
            x: ax, y: h, z: az,
            rotY: (bi % 4) * (Math.PI / 2), scale: 1.12
          });
        }
      }

      // Grounded Rooftop Building Signs (batched into worldSignAtlas + worldSolidGeo!)
      if ((b.landmark || (b.name && h >= 14)) && signCount < 8 && minDim > 8.5 && !b._podiumH && b.name !== 'QFRONT' && b.name !== 'SHIBUYA 109') {
        const [ax, az] = roofAnchor(b);
        const ang = Math.atan2(-ax, -az);
        let w = Math.min(minDim * 0.78, 8.8);
        if (!roofBoxFits(b, ax, az, w, 0.9, ang)) w *= 0.72;
        if (roofBoxFits(b, ax, az, w, 0.9, ang)) {
          signCount++;
          const roofLabels = ['渋谷タワー', 'ファッション', '音楽館', 'カフェビル', '渋谷プラザ', '書店ビル', 'グルメ館', 'カラオケ'];
          const label = roofLabels[(signCount - 1) % roofLabels.length];
          const sh = w * 0.36;
          const baseY = h + 2.75;
          addWorldSign('roof_' + signCount, label, 'SHIBUYA DISTRICT', pal.accentHex, ax, baseY + sh * 0.5, az, w, sh, 0.32, ang);
          worldSolidGeo.setColor(0x475569);
          for (const sx of [-w * 0.34, w * 0.34]) {
            const strutH = baseY - h + 0.2;
            worldSolidGeo.cyl(ax + Math.cos(ang) * sx, h + strutH * 0.5, az - Math.sin(ang) * sx, 0.12, 0.14, strutH, 6);
          }
        }
      }
    }

    // Flush merged building walls (6 draw calls), merged roofs+parapets (1 draw call), merged edges (1 draw call)
    const roofTrimMesh = new THREE.Mesh(
      roofAndTrimGeo.toGeometry(),
      new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: Toon.getToonGradient() })
    );
    worldGroup.add(roofTrimMesh);
    allBuildingMeshes.push(roofTrimMesh);

    for (const arch of ARCHETYPES) {
      const pair = buildingMatPairs[arch];
      const wb = wallBuilders[arch];
      const wallMesh = new THREE.Mesh(wb.toGeometry(), pair.dayMat);
      worldGroup.add(wallMesh);
      pair.meshes.push(wallMesh);
      allBuildingMeshes.push(wallMesh);
    }

    worldGroup.add(new THREE.LineSegments(edgesBuilder.toGeometry(), edgeMat));

    if (terraceHedges.length) {
      const hInst = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(1.2, 0),
        Toon.toonMat(0xffffff),
        terraceHedges.length
      );
      const dummy = new THREE.Object3D();
      const tmpC = new THREE.Color();
      terraceHedges.forEach((th, idx) => {
        dummy.position.set(th.x, th.y, th.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        hInst.setMatrixAt(idx, dummy.matrix);
        tmpC.setHex(th.hex);
        hInst.setColorAt(idx, tmpC);
      });
      hInst.instanceMatrix.needsUpdate = true;
      if (hInst.instanceColor) hInst.instanceColor.needsUpdate = true;
      worldGroup.add(hInst);
    }

    // 2.5) Mount Iconic Shibuya Architectural Hero Landmarks (Scramble Amphitheatre, Station Viaduct & Train, Center Gai Shop Row)
    buildHeroLandmarks(worldGroup);
    buildCenterGaiDetail(worldGroup);

    // 2.6) 神宮通り arcade over the corridor cut through block 355250634 (batched!)
    {
      worldSolidGeo.setColor(0xf3e5cf);
      worldSolidGeo.box(1.0, 7.6, 81.5, 11.6, 4.6, 30.5);
      addWorldSign('jingu_arcade', '神宮通り', 'JINGU-DORI ARCADE', '#e07a5f', 1.0, 5.1, 66.1, 8.6, 1.7, 0.35, 0);
      addWorldSign('jingu_arcade', '神宮通り', 'JINGU-DORI ARCADE', '#e07a5f', 1.0, 5.1, 96.9, 8.6, 1.7, 0.35, Math.PI);
      worldSolidGeo.setColor(0xe07a5f);
      for (const [px, pz] of [[-4.2, 67.2], [6.2, 67.2], [-4.2, 95.8], [6.2, 95.8]]) {
        worldSolidGeo.cyl(px, 2.7, pz, 0.34, 0.4, 5.4, 8);
        addStaticCollider({ type: 'circle', x: px, z: pz, r: 0.32, label: 'arcade column' });
      }
    }

    // 2.7) Hikarie plaza slab + hedges on the restored station footprint (batched!)
    {
      worldSolidGeo.setColor(0xe9dcc0);
      worldSolidGeo.box(96, 0.22, 24, 24, 0.45, 22);
      worldSolidGeo.setColor(0x40916c);
      for (const hx of [88.5, 103.5]) {
        worldSolidGeo.box(hx, 0.9, 34.6, 6.5, 0.9, 0.8);
        addStaticCollider({ type: 'box', x: hx, z: 34.6, w: 6.5, d: 0.8, yaw: 0, label: 'hikarie hedge' });
      }
    }

    // 2.8) Boundary hedge ring at the player limit (±169)
    {
      const bound = halfSize - 6 + 0.65;
      worldSolidGeo.setColor(0x2f7d4f);
      for (const [x, z, w, d] of [
        [0, -bound, bound * 2 + 1.4, 0.9], [0, bound, bound * 2 + 1.4, 0.9],
        [-bound, 0, 0.9, bound * 2 + 1.4], [bound, 0, 0.9, bound * 2 + 1.4]
      ]) {
        worldSolidGeo.box(x, 0.57, z, w, 1.15, d);
      }
      const postGeo = new THREE.CylinderGeometry(0.14, 0.17, 1.7, 7);
      const perSide = 25;
      const posts = new THREE.InstancedMesh(postGeo, Toon.toonMat(0x8d6346), perSide * 4);
      const m4 = new THREE.Matrix4();
      let pi = 0;
      for (let i = 0; i < perSide; i++) {
        const t = -bound + (i / (perSide - 1)) * bound * 2;
        for (const [x, z] of [[t, -bound], [t, bound], [-bound, t], [bound, t]]) {
          m4.makeTranslation(x, 0.85, z);
          posts.setMatrixAt(pi++, m4);
        }
      }
      posts.instanceMatrix.needsUpdate = true;
      worldGroup.add(posts);
    }

    // 3) Iconic 1948 Bronze Akita Hachiko Statue & Pedestal (strictly inside existing r=2.0m collider!)
    const hachikoPos = resolveCollision(18, 46, 2.2);
    worldGroup.add(buildHachikoMonument(hachikoPos));
    addStaticCollider({ type: 'circle', x: hachikoPos.x, z: hachikoPos.z, r: 2.0, label: 'hachiko pedestal' });

    // 4) Opt-In Challenge Gates (Subway Purge & Boss Arena — batched into worldSolidGeo + worldSignAtlas!)
    const purgePos = resolveCollision(38, 56, 3.0);
    worldSolidGeo.setColor(0xe07a5f);
    worldSolidGeo.cyl(purgePos.x - 1.6, 1.4, purgePos.z, 0.14, 0.14, 2.8, 8);
    worldSolidGeo.cyl(purgePos.x + 1.6, 1.4, purgePos.z, 0.14, 0.14, 2.8, 8);
    addWorldSign('seal_gate', '渋谷駅 浄化', '1P VOXEL CHALLENGE', '#d98a94', purgePos.x, 2.6, purgePos.z, 4.2, 2.2, 0.4, 0);
    for (const px of [-1.6, 1.6]) {
      addStaticCollider({ type: 'circle', x: purgePos.x + px, z: purgePos.z, r: 0.24, label: 'seal gate post' });
    }

    const bossPos = resolveCollision(28, 16, 3.2);
    worldSolidGeo.setColor(0xe63946);
    worldSolidGeo.cyl(bossPos.x - 2.6, 2.6, bossPos.z, 0.24, 0.28, 5.2, 8);
    worldSolidGeo.cyl(bossPos.x + 2.6, 2.6, bossPos.z, 0.24, 0.28, 5.2, 8);
    worldSolidGeo.box(bossPos.x, 5.1, bossPos.z, 6.8, 0.55, 0.65);
    worldSolidGeo.setColor(0xd62828);
    worldSolidGeo.box(bossPos.x, 4.15, bossPos.z, 5.6, 0.32, 0.42);
    addWorldSign('boss_gate', '決戦ゲート', 'BOSS ARENA', '#e63946', bossPos.x, 3.1, bossPos.z, 3.4, 1.3, 0, 0);
    for (const px of [-2.6, 2.6]) {
      addStaticCollider({ type: 'circle', x: bossPos.x + px, z: bossPos.z, r: 0.36, label: 'boss gate post' });
    }

    // 5) Cozy Japanese Wooden Bulletin Board (掲示板)
    const signPos = findSidewalkPos(13.5, -13.5, 8);
    {
      const yaw = -Math.PI * 0.22;
      const cY = Math.cos(yaw), sY = Math.sin(yaw);
      worldSolidGeo.setColor(0x8d6346);
      worldSolidGeo.cyl(signPos.x - 1.1 * cY, 1.1, signPos.z + 1.1 * sY, 0.08, 0.09, 2.2, 6);
      worldSolidGeo.cyl(signPos.x + 1.1 * cY, 1.1, signPos.z - 1.1 * sY, 0.08, 0.09, 2.2, 6);
      worldSolidGeo.setColor(0x7f5539);
      worldSolidGeo.box(signPos.x, 2.48, signPos.z, 2.85, 0.18, 0.72, 0, yaw, 0);
      addWorldSign('bulletin_board', '渋谷 掲示板', 'DAILY QUIZ BOARD', '#7fa8bc', signPos.x, 1.7, signPos.z, 2.5, 1.35, 0.16, yaw);
    }
    addStaticCollider({ type: 'box', x: signPos.x, z: signPos.z, w: 2.6, d: 0.4, yaw: -Math.PI * 0.22, label: 'bulletin board' });

    // 6) Dedicated 3D RPG Quest Bulletin Board (クエスト掲示板)
    const questBoardPos = findSidewalkPos(-15.5, 13.5, 8);
    {
      const yaw = Math.PI * 0.25;
      const cY = Math.cos(yaw), sY = Math.sin(yaw);
      const qPt = (lx, ly, lz) => [questBoardPos.x + lx * cY + lz * sY, ly, questBoardPos.z - lx * sY + lz * cY];
      worldSolidGeo.setColor(0x6f4528);
      for (const lx of [-1.35, 1.35]) {
        const [wx, wy, wz] = qPt(lx, 1.38, 0);
        worldSolidGeo.cyl(wx, wy, wz, 0.11, 0.13, 2.75, 7);
      }
      worldSolidGeo.setColor(0x4a2c17);
      worldSolidGeo.box(questBoardPos.x, 2.86, questBoardPos.z, 3.35, 0.26, 0.96, 0, yaw, 0);
      addWorldSign('quest_board', 'クエスト掲示板', 'QUEST · FORGE · BAG', '#f59e0b', questBoardPos.x, 1.9, questBoardPos.z, 2.9, 1.62, 0.22, yaw);
      [0xfef3c7, 0xffe4e6, 0xdbeafe].forEach((fc, idx) => {
        const [wx, wy, wz] = qPt(-0.78 + idx * 0.78, 1.55, 0.14);
        worldSolidGeo.setColor(fc);
        worldSolidGeo.box(wx, wy, wz, 0.42, 0.52, 0.04, 0, yaw, (idx - 1) * 0.08);
      });
      const [lx, ly, lz] = qPt(1.52, 2.35, 0.2);
      worldBasicGeo.setColor(0xffd166);
      worldBasicGeo.sphere(lx, ly, lz, 0.19, 0.28, 0.19, 7, 5);
    }
    addStaticCollider({ type: 'box', x: questBoardPos.x, z: questBoardPos.z, w: 3.0, d: 0.45, yaw: Math.PI * 0.25, label: 'quest board' });

    // 7) Framed North Yoyogi Outskirts Sanctuary Gate
    const northGatePos = resolveCollision(0, -24, 2.2);
    worldBasicGeo.setColor(0xe6dec8);
    worldBasicGeo.disc(northGatePos.x, 0.05, northGatePos.z - 0.8, 0, 3.8, 20, true);
    worldBasicGeo.setColor(0x8fc79b);
    worldBasicGeo.disc(northGatePos.x, 0.07, northGatePos.z - 0.8, 2.1, 2.45, 24, true);
    if (Assets) {
      Assets.mount('prop_stone_lantern', worldGroup, { x: northGatePos.x - 3.3, y: 0, z: northGatePos.z - 1.2, scale: 0.92 });
      Assets.mount('prop_stone_lantern', worldGroup, { x: northGatePos.x + 3.3, y: 0, z: northGatePos.z - 1.2, scale: 0.92 });
    }
    for (const px of [-3.3, 3.3]) {
      addStaticCollider({ type: 'circle', x: northGatePos.x + px, z: northGatePos.z - 1.2, r: 0.42, label: 'north gate lantern' });
    }

    // 8) Phase 2: Ginza Line Asakusa Ticket Machine & Station Gate
    const asakusaStationPos = findSidewalkPos(48.5, 34.5, 10);
    worldSolidGeo.setColor(0xf8fafc);
    worldSolidGeo.box(asakusaStationPos.x, 1.12, asakusaStationPos.z, 2.3, 2.25, 0.95);
    worldSolidGeo.setColor(0xf59e0b);
    worldSolidGeo.box(asakusaStationPos.x, 2.08, asakusaStationPos.z, 2.38, 0.34, 1.0);
    worldBasicGeo.setColor(0x0f172a);
    worldBasicGeo.uvPanel(asakusaStationPos.x, 1.38, asakusaStationPos.z + 0.49, 1.55, 0.82, 0, 0, 0, 0, 0, 1, 1, false);
    worldBasicGeo.setColor(0xf59e0b);
    worldBasicGeo.disc(asakusaStationPos.x, 0.07, asakusaStationPos.z + 1.35, 1.85, 2.2, 24, true);
    addWorldSign('asakusa_ticket', '銀座線 · 浅草行き', 'ASAKUSA TICKET', '#c83e2b', asakusaStationPos.x, 3.05, asakusaStationPos.z, 3.2, 1.25, 0.2, 0);
    addStaticCollider({ type: 'box', x: asakusaStationPos.x, z: asakusaStationPos.z, w: 2.5, d: 1.1, yaw: 0, label: 'asakusa ticket machine' });

    // 9) Phase 3: Shinkansen Kyoto Ticket Machine & Transfer Kiosk
    const kyotoStationPos = findSidewalkPos(42.5, 42.5, 10);
    worldSolidGeo.setColor(0xf8fafc);
    worldSolidGeo.box(kyotoStationPos.x, 1.12, kyotoStationPos.z, 2.3, 2.25, 0.95);
    worldSolidGeo.setColor(0x1d4ed8);
    worldSolidGeo.box(kyotoStationPos.x, 2.08, kyotoStationPos.z, 2.38, 0.34, 1.0);
    worldBasicGeo.setColor(0x0f172a);
    worldBasicGeo.uvPanel(kyotoStationPos.x, 1.38, kyotoStationPos.z + 0.49, 1.55, 0.82, 0, 0, 0, 0, 0, 1, 1, false);
    worldBasicGeo.setColor(0x3b82f6);
    worldBasicGeo.disc(kyotoStationPos.x, 0.07, kyotoStationPos.z + 1.35, 1.85, 2.2, 24, true);
    addWorldSign('kyoto_ticket', '新幹線 · 京都行き', 'SHINKANSEN TICKET', '#1d4ed8', kyotoStationPos.x, 3.05, kyotoStationPos.z, 3.3, 1.25, 0.2, 0);
    addStaticCollider({ type: 'box', x: kyotoStationPos.x, z: kyotoStationPos.z, w: 2.5, d: 1.1, yaw: 0, label: 'kyoto shinkansen ticket machine' });

    // Flush batched static world geometry (4 draw calls total!)
    if (!worldSolidGeo.empty) {
      worldGroup.add(new THREE.Mesh(
        worldSolidGeo.toGeometry(),
        new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: Toon.getToonGradient() })
      ));
    }
    if (!worldBasicGeo.empty) {
      worldGroup.add(new THREE.Mesh(
        worldBasicGeo.toGeometry(),
        new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide })
      ));
    }
    if (!worldGlassGeo.empty) {
      worldGroup.add(new THREE.Mesh(
        worldGlassGeo.toGeometry(),
        new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.55, gradientMap: Toon.getToonGradient() })
      ));
    }
    if (!worldSignGeo.empty) {
      worldGroup.add(new THREE.Mesh(
        worldSignGeo.toGeometry(),
        new THREE.MeshBasicMaterial({ map: worldSignAtlas.toTexture(), side: THREE.DoubleSide })
      ));
    }

    return { purgePos, bossPos, hachikoPos, signPos, questBoardPos, northGatePos, asakusaStationPos, kyotoStationPos };
  }

  function setTimeOfDayVisuals(mode) {
    const isNight = mode === 'night';
    if (groundMesh && groundTexDay && groundTexNight) {
      groundMesh.material.map = isNight ? groundTexNight : groundTexDay;
      groundMesh.material.needsUpdate = true;
      if (groundMesh.parent) {
        const skirt = groundMesh.parent.children.find((c) => c.userData && c.userData.isHorizonSkirt);
        if (skirt && skirt.material) skirt.material.color.setHex(isNight ? 0x263a40 : 0xefe6d5);
      }
    }
    for (const pair of Object.values(buildingMatPairs)) {
      if (isNight && !pair.nightMat) {
        const nightTex = createArchetypeFacadeTexture(pair.arch, '#2b444a', pair.def.accent, '#20343a', true);
        pair.nightMat = new THREE.MeshToonMaterial({ map: nightTex, gradientMap: Toon.getToonGradient(), vertexColors: true });
      }
      const mat = isNight ? pair.nightMat : pair.dayMat;
      for (const m of pair.meshes) {
        m.material = mat;
      }
    }
    if (stationTrainWinMat && stationTrainWinMat.color) {
      stationTrainWinMat.color.setHex(isNight ? 0xffe082 : 0x334e68);
    }
  }

  // Smoothly animate the elevated commuter train gliding into Shibuya Station,
  // pausing briefly at the platform, and departing along the viaduct.
  function updateLandmarks(dt, time) {
    if (!stationTrainGroup) return;
    stationTrainTime = (time !== undefined ? time : stationTrainTime + (dt || 0.016));
    const period = 24.0;
    const phase = ((stationTrainTime % period) + period) % period;
    // 0..9.5s: glide south into platform (-46 -> 48), 9.5..14.5s: station dwell at 48, 14.5..24s: depart south (48 -> 122)
    let tz = 48.0;
    if (phase < 9.5) {
      const u = phase / 9.5;
      const ease = 1 - Math.pow(1 - u, 2.2);
      tz = -46 + (48 - -46) * ease;
    } else if (phase < 14.5) {
      tz = 48.0;
    } else {
      const u = (phase - 14.5) / 9.5;
      const ease = Math.pow(u, 2.0);
      tz = 48 + (122 - 48) * ease;
    }
    stationTrainGroup.position.z = tz;
  }

  function makeStripedAwningTexture(accentHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const g = c.getContext('2d');
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 === 0 ? (accentHex || '#d98a94') : '#fffdf7';
      g.fillRect(i * 32, 0, 32, 64);
    }
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(0, 54, 256, 10);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  let shopfrontEntries = [];

  function makeNorenTexture(label, bgHex, fgHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = bgHex || '#b91c1c';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = fgHex || '#fffdf7';
    g.lineWidth = 5;
    g.strokeRect(8, 8, 240, 112);
    g.fillStyle = fgHex || '#fffdf7';
    g.font = '900 54px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label || '暖簾', 128, 66, 224);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makePosterTexture(title, sub, bg1, bg2) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 240;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 160, 240);
    gr.addColorStop(0, bg1); gr.addColorStop(1, bg2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 160, 240);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.beginPath(); g.arc(80, 95, 52, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffd166';
    g.lineWidth = 6;
    g.strokeRect(4, 4, 152, 232);
    g.fillStyle = '#ffffff';
    g.font = '900 26px "Hiragino Sans", sans-serif';
    g.textAlign = 'center';
    g.fillText(title, 80, 180, 140);
    g.fillStyle = '#fef08a';
    g.font = '900 16px sans-serif';
    g.fillText(sub, 80, 212, 140);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeShowcaseWindowTexture(kind) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    if (kind === 'fashion_109') {
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#ffe4ec');
      grad.addColorStop(1, '#f9a8d4');
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
      for (const lx of [64, 192]) {
        const sp = g.createRadialGradient(lx, 24, 6, lx, 110, 95);
        sp.addColorStop(0, 'rgba(255,255,255,0.85)');
        sp.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = sp;
        g.fillRect(0, 0, 256, 256);
      }
      g.strokeStyle = '#db2777';
      g.lineWidth = 6;
      g.beginPath(); g.moveTo(26, 76); g.lineTo(230, 76); g.stroke();
      const cols = ['#d96c75', '#38bdf8', '#fbbf24', '#83759a'];
      cols.forEach((col, i) => {
        g.fillStyle = col;
        g.fillRect(38 + i * 48, 86, 34, 108);
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.fillRect(42 + i * 48, 92, 10, 96);
      });
      g.fillStyle = 'rgba(255,255,255,0.32)';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(130, 0); g.lineTo(0, 180); g.closePath(); g.fill();
      g.strokeStyle = '#d96c75';
      g.lineWidth = 10;
      g.strokeRect(5, 5, 246, 246);
    } else if (kind === 'fashion_seibu') {
      // Luxury Department Store Champagne & Gold Gift / Cosmetics Showcase (100% distinct from 109!)
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#fffbeb');
      grad.addColorStop(1, '#f3e1c0');
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
      // Warm chandelier halo
      const sp = g.createRadialGradient(128, 30, 8, 128, 120, 120);
      sp.addColorStop(0, 'rgba(255,248,220,0.9)');
      sp.addColorStop(1, 'rgba(255,248,220,0)');
      g.fillStyle = sp;
      g.fillRect(0, 0, 256, 256);
      // Stepped marble display podium + luxury crimson-ribbon gift boxes & perfume bottle!
      g.fillStyle = '#e7d5b8'; g.fillRect(28, 178, 200, 62);
      g.fillStyle = '#b45309'; g.fillRect(28, 174, 200, 8);
      // Left gift box
      g.fillStyle = '#ffffff'; g.fillRect(46, 114, 68, 60);
      g.fillStyle = '#e11d48'; g.fillRect(74, 114, 12, 60); g.fillRect(46, 138, 68, 12);
      // Right gold luxury handbag / perfume display
      g.fillStyle = '#d97706'; g.fillRect(142, 102, 64, 72);
      g.strokeStyle = '#fef3c7'; g.lineWidth = 5;
      g.beginPath(); g.arc(174, 102, 18, Math.PI, 0); g.stroke();
      g.fillStyle = '#78350f'; g.font = '900 22px serif'; g.textAlign = 'center';
      g.fillText('SEIBU LUXURY', 128, 56);
      g.strokeStyle = '#d97706'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 246);
    } else if (kind === 'clinic_glass') {
      g.fillStyle = '#e0f2fe';
      g.fillRect(0, 0, 256, 256);
      // Clinical frosted horizontal privacy bands
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.fillRect(0, 92, 256, 72);
      g.fillStyle = '#0284c7';
      g.fillRect(0, 90, 256, 6);
      g.fillRect(0, 162, 256, 6);
      g.fillStyle = '#0369a1';
      g.font = '900 26px "Hiragino Sans", sans-serif';
      g.textAlign = 'center';
      g.fillText('内科・小児科', 128, 126);
      g.font = '800 18px sans-serif';
      g.fillText('9:00 - 18:00', 128, 152);
    } else if (kind === 'bic_tv') {
      g.fillStyle = '#0f172a';
      g.fillRect(0, 0, 256, 256);
      const tvs = [
        [18, 22, 102, 92, '#38bdf8', '4K TV'],
        [136, 22, 102, 92, '#f43f5e', 'CAMERA'],
        [18, 134, 102, 92, '#22c55e', 'PC・GAME'],
        [136, 134, 102, 92, '#f59e0b', 'TAX FREE']
      ];
      for (const [x, y, w, h, col, txt] of tvs) {
        g.fillStyle = col;
        g.fillRect(x, y, w, h);
        g.strokeStyle = '#ffffff';
        g.lineWidth = 4;
        g.strokeRect(x, y, w, h);
        g.fillStyle = '#ffffff';
        g.font = '900 18px sans-serif';
        g.textAlign = 'center';
        g.fillText(txt, x + w / 2, y + h / 2 + 6);
      }
    } else if (kind === 'hikarie_glass') {
      const grad = g.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, '#bae6fd');
      grad.addColorStop(0.5, '#e0f2fe');
      grad.addColorStop(1, '#7dd3fc');
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = '#475569';
      g.lineWidth = 8;
      g.strokeRect(4, 4, 248, 248);
      g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
    } else if (kind === 'salon_window') {
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#fff5f8');
      grad.addColorStop(1, '#fce7f3');
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
      // Illuminated salon mirror silhouette inside window
      g.fillStyle = '#e0f2fe';
      g.fillRect(58, 36, 140, 168);
      g.strokeStyle = '#ec4899';
      g.lineWidth = 8;
      g.strokeRect(58, 36, 140, 168);
      g.fillStyle = '#db2777';
      g.font = '900 22px sans-serif';
      g.textAlign = 'center';
      g.fillText('CUT & COLOR', 128, 232);
    } else if (kind === 'manga_rack') {
      g.fillStyle = '#4c1d95';
      g.fillRect(0, 0, 256, 256);
      const colors = ['#ef4444', '#38bdf8', '#fbbf24', '#22c55e', '#f472b6', '#83759a', '#fb923c', '#ffffff'];
      for (let r = 0; r < 3; r++) {
        g.fillStyle = '#2e1065';
        g.fillRect(8, 12 + r * 80, 240, 68);
        for (let i = 0; i < 8; i++) {
          g.fillStyle = colors[(r * 3 + i) % colors.length];
          g.fillRect(14 + i * 29, 18 + r * 80, 24, 56);
          g.fillStyle = 'rgba(0,0,0,0.22)';
          g.fillRect(18 + i * 29, 24 + r * 80, 16, 10);
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeMiniPlaqueTexture(lines, bg, border, fg) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const g = c.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 320);
    g.strokeStyle = border;
    g.lineWidth = 12;
    g.strokeRect(6, 6, 244, 308);
    g.fillStyle = fg;
    g.textAlign = 'center';
    lines.forEach((ln, idx) => {
      g.font = idx === 0 ? '900 32px "Hiragino Sans", sans-serif' : '800 24px "Hiragino Sans", sans-serif';
      g.fillText(ln, 128, 66 + idx * 54, 220);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function buildShopfronts(worldGroup, shops) {
    shopfrontEntries = [];
    clearStaticColliders('shop');
    const Assets = window.ShibuyaAssets;

    // Pack all 15 bespoke shopfronts + decorative awnings/signs into 5 shared atlases
    // (<= 512x512) and 8 batched static meshes (~23 draw calls instead of 550, 5 textures instead of 91!)
    const headerAtlas = createGridAtlas(512, 512, 2, 7);
    const vertAtlas = createGridAtlas(512, 512, 8, 4);
    const showcaseAtlas = createGridAtlas(512, 512, 4, 2);
    const plaqueAtlas = createGridAtlas(512, 512, 4, 3);
    const awningAtlas = createGridAtlas(256, 256, 1, 8);

    const shopSolidGeo = createGeoBuilder(true);
    const shopBasicGeo = createGeoBuilder(true);
    const shopGlassGeo = createGeoBuilder(true);
    const shopHeaderGeo = createGeoBuilder(false);
    const shopVertGeo = createGeoBuilder(false);
    const shopShowcaseGeo = createGeoBuilder(false);
    const shopPlaqueGeo = createGeoBuilder(false);
    const shopAwningGeo = createGeoBuilder(false);

    const drawShowcaseInCell = (kind) => showcaseAtlas.alloc(kind, (g, cw, ch) => {
      const tmp = makeShowcaseWindowTexture(kind);
      if (tmp && tmp.image && g.drawImage) g.drawImage(tmp.image, 0, 0, cw, ch);
      else {
        g.fillStyle = '#e0f2fe';
        g.fillRect(0, 0, cw, ch);
      }
    });
    // Wait: don't create extra CanvasTextures via makeShowcaseWindowTexture; draw directly into atlas cell!
    const drawShowcaseDirect = (g, cw, ch, kind) => {
      g.save();
      if (g.scale) g.scale(cw / 256, ch / 256);
      if (kind === 'fashion_109') {
        const grad = g.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, '#ffe4ec'); grad.addColorStop(1, '#f9a8d4');
        g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
        g.strokeStyle = '#db2777'; g.lineWidth = 6;
        g.beginPath(); g.moveTo(26, 76); g.lineTo(230, 76); g.stroke();
        ['#d96c75', '#38bdf8', '#fbbf24', '#83759a'].forEach((col, i) => {
          g.fillStyle = col; g.fillRect(38 + i * 48, 86, 34, 108);
          g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(42 + i * 48, 92, 10, 96);
        });
        g.strokeStyle = '#d96c75'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 246);
      } else if (kind === 'fashion_seibu') {
        const grad = g.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, '#fffbeb'); grad.addColorStop(1, '#f3e1c0');
        g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
        g.fillStyle = '#e7d5b8'; g.fillRect(28, 178, 200, 62);
        g.fillStyle = '#b45309'; g.fillRect(28, 174, 200, 8);
        g.fillStyle = '#ffffff'; g.fillRect(46, 114, 68, 60);
        g.fillStyle = '#e11d48'; g.fillRect(74, 114, 12, 60); g.fillRect(46, 138, 68, 12);
        g.fillStyle = '#d97706'; g.fillRect(142, 102, 64, 72);
        g.fillStyle = '#78350f'; g.font = '900 22px serif'; g.textAlign = 'center';
        g.fillText('SEIBU LUXURY', 128, 56);
        g.strokeStyle = '#d97706'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 246);
      } else if (kind === 'clinic_glass') {
        g.fillStyle = '#e0f2fe'; g.fillRect(0, 0, 256, 256);
        g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(0, 92, 256, 72);
        g.fillStyle = '#0284c7'; g.fillRect(0, 90, 256, 6); g.fillRect(0, 162, 256, 6);
        g.fillStyle = '#0369a1'; g.font = '900 26px "Hiragino Sans", sans-serif'; g.textAlign = 'center';
        g.fillText('内科・小児科', 128, 126);
        g.font = '800 18px sans-serif'; g.fillText('9:00 - 18:00', 128, 152);
      } else if (kind === 'bic_tv') {
        g.fillStyle = '#0f172a'; g.fillRect(0, 0, 256, 256);
        const tvs = [
          [18, 22, 102, 92, '#38bdf8', '4K TV'], [136, 22, 102, 92, '#f43f5e', 'CAMERA'],
          [18, 134, 102, 92, '#22c55e', 'PC・GAME'], [136, 134, 102, 92, '#f59e0b', 'TAX FREE']
        ];
        for (const [x, y, ww, hh, col, txt] of tvs) {
          g.fillStyle = col; g.fillRect(x, y, ww, hh);
          g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.strokeRect(x, y, ww, hh);
          g.fillStyle = '#ffffff'; g.font = '900 18px sans-serif'; g.textAlign = 'center';
          g.fillText(txt, x + ww / 2, y + hh / 2 + 6);
        }
      } else if (kind === 'hikarie_glass') {
        const grad = g.createLinearGradient(0, 0, 256, 256);
        grad.addColorStop(0, '#bae6fd'); grad.addColorStop(0.5, '#e0f2fe'); grad.addColorStop(1, '#7dd3fc');
        g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
        g.strokeStyle = '#475569'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 248);
        g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
      } else if (kind === 'salon_window') {
        const grad = g.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, '#fff5f8'); grad.addColorStop(1, '#fce7f3');
        g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
        g.fillStyle = '#e0f2fe'; g.fillRect(58, 36, 140, 168);
        g.strokeStyle = '#ec4899'; g.lineWidth = 8; g.strokeRect(58, 36, 140, 168);
        g.fillStyle = '#db2777'; g.font = '900 22px sans-serif'; g.textAlign = 'center';
        g.fillText('CUT & COLOR', 128, 232);
      } else if (kind === 'manga_rack') {
        g.fillStyle = '#4c1d95'; g.fillRect(0, 0, 256, 256);
        const colors = ['#ef4444', '#38bdf8', '#fbbf24', '#22c55e', '#f472b6', '#83759a', '#fb923c', '#ffffff'];
        for (let r = 0; r < 3; r++) {
          g.fillStyle = '#2e1065'; g.fillRect(8, 12 + r * 80, 240, 68);
          for (let i = 0; i < 8; i++) {
            g.fillStyle = colors[(r * 3 + i) % colors.length];
            g.fillRect(14 + i * 29, 18 + r * 80, 24, 56);
          }
        }
      }
      g.restore();
    };
    const getShowcaseUv = (kind) => showcaseAtlas.alloc(kind, (g, cw, ch) => drawShowcaseDirect(g, cw, ch, kind));
    const getAwningUv = (accentHex) => awningAtlas.alloc(accentHex || '#d98a94', (g, cw, ch) => {
      const sw = cw / 8;
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 === 0 ? (accentHex || '#d98a94') : '#fffdf7';
        g.fillRect(i * sw, 0, sw, ch);
      }
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(0, ch * 0.84, cw, ch * 0.16);
    });
    const getPlaqueUv = (key, lines, bg, border, fg) => plaqueAtlas.alloc(key, (g, cw, ch) => {
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      lines.forEach((ln, idx) => {
        g.font = idx === 0 ? '900 18px "Hiragino Sans", sans-serif' : '800 14px "Hiragino Sans", sans-serif';
        g.fillText(ln, cw * 0.5, ch * 0.18 + idx * (ch * 0.21), cw - 14);
      });
    });
    const getPosterUv = (key, title, sub, bg1, bg2) => plaqueAtlas.alloc(key, (g, cw, ch) => {
      const gr = g.createLinearGradient(0, 0, cw, ch);
      gr.addColorStop(0, bg1); gr.addColorStop(1, bg2);
      g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.beginPath(); g.arc(cw * 0.5, ch * 0.40, Math.min(cw, ch) * 0.28, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ffd166'; g.lineWidth = 4; g.strokeRect(3, 3, cw - 6, ch - 6);
      g.fillStyle = '#ffffff'; g.font = '900 18px "Hiragino Sans", sans-serif'; g.textAlign = 'center';
      g.fillText(title, cw * 0.5, ch * 0.74, cw - 12);
      g.fillStyle = '#fef08a'; g.font = '900 12px sans-serif';
      g.fillText(sub, cw * 0.5, ch * 0.88, cw - 12);
    });
    const getNorenUv = (key, label, bgHex, fgHex) => plaqueAtlas.alloc(key, (g, cw, ch) => {
      g.fillStyle = bgHex || '#b91c1c'; g.fillRect(0, 0, cw, ch);
      g.strokeStyle = fgHex || '#fffdf7'; g.lineWidth = 4; g.strokeRect(5, 5, cw - 10, ch - 10);
      g.fillStyle = fgHex || '#fffdf7';
      g.font = '900 24px "Hiragino Sans", "Noto Sans JP", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(label || '暖簾', cw * 0.5, ch * 0.52, cw - 12);
    });
    const getJrBandUv = () => plaqueAtlas.alloc('jr_station_band', (g, cw, ch) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, cw, ch);
      g.fillStyle = '#78b833'; g.fillRect(0, ch * 0.62, cw, ch * 0.38);
      g.fillStyle = '#1e293b'; g.font = '900 22px "Hiragino Sans", "Noto Sans JP", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('渋谷駅', cw * 0.5, ch * 0.34, cw - 12);
      g.fillStyle = '#ffffff'; g.font = '900 13px sans-serif';
      g.fillText('HACHIKO EXIT', cw * 0.5, ch * 0.81, cw - 10);
    });
    void drawShowcaseInCell;

    const SHOP_ARCH = {
      shop_ramen:    { wall: 0x5c3a21, frame: 0x3b2314, door: 0x7f5539, glassHex: 0xfff3c4, glassKind: null,            roof: 'tiled',    vert: 'ラーメン', vBg: '#b91c1c', vFg: '#fffdf7' },
      shop_ryokan:   { wall: 0xf7f2e7, frame: 0x4a3222, door: 0x7f5539, glassHex: 0xfff3c4, glassKind: null,            roof: 'tiled',    vert: '桜旅館',   vBg: '#881337', vFg: '#fffdf7' },
      shop_bank:     { wall: 0xf1ece1, frame: 0x1e3a8a, door: 0x1d4ed8, glassHex: 0xdbeafe, glassKind: null,            roof: 'pediment', vert: '銀行ATM',  vBg: '#1d4ed8', vFg: '#ffffff' },
      shop_pharmacy: { wall: 0xffffff, frame: 0x16a34a, door: 0x22c55e, glassHex: 0xdbeafe, glassKind: null,            roof: 'flat_col', vert: '薬ドラッグ', vBg: '#16a34a', vFg: '#ffffff' },
      shop_salon:    { wall: 0xfff1f5, frame: 0xec4899, door: 0xf472b6, glassHex: 0xfff3c4, glassKind: 'salon_window',  roof: 'awning',   vert: '美容室',   vBg: '#fff1f5', vFg: '#db2777' },
      shop_cinema:   { wall: 0x271822, frame: 0xf59e0b, door: 0xbe123c, glassHex: 0xfff3c4, glassKind: null,            roof: 'marquee',  vert: '映画館',   vBg: '#be123c', vFg: '#ffd166' },
      shop_markcity: { wall: 0xb07546, frame: 0x4a2c17, door: 0x6f4528, glassHex: 0xfff3c4, glassKind: null,            roof: 'awning',   vert: '珈琲店',   vBg: '#4a2c17', vFg: '#fef3c7' },
      shop_bic:      { wall: 0xf8fafc, frame: 0xe11d48, door: 0x0284c7, glassHex: 0xdbeafe, glassKind: 'bic_tv',        roof: 'flat_col', vert: '家電カメラ', vBg: '#e11d48', vFg: '#fef08a' },
      shop_109:      { wall: 0xfff0f6, frame: 0xd96c75, door: 0xd98a94, glassHex: 0xfff3c4, glassKind: 'fashion_109',   roof: 'canopy',   vert: '109',      vBg: '#d96c75', vFg: '#ffffff' },
      shop_seibu:    { wall: 0xfffaf0, frame: 0xd97706, door: 0xb45309, glassHex: 0xfff3c4, glassKind: 'fashion_seibu', roof: 'canopy',   vert: '西武百貨', vBg: '#fffdf7', vFg: '#b45309' },
      shop_hotel:    { wall: 0x3b1838, frame: 0xf59e0b, door: 0x78350f, glassHex: 0xfff3c4, glassKind: null,            roof: 'portico',  vert: 'ホテル',   vBg: '#3b1838', vFg: '#ffd166' },
      shop_clinic:   { wall: 0xf0f9ff, frame: 0x0284c7, door: 0x7fa8bc, glassHex: 0xdbeafe, glassKind: 'clinic_glass',  roof: 'canopy',   vert: 'クリニック', vBg: '#0284c7', vFg: '#ffffff' },
      shop_hikarie:  { wall: 0xdbeafe, frame: 0x1e3a8a, door: 0x0284c7, glassHex: 0xdbeafe, glassKind: 'hikarie_glass', roof: 'canopy',   vert: 'ヒカリエ', vBg: '#1e3a8a', vFg: '#ffffff' },
      shop_station:  { wall: 0xf8fafc, frame: 0x65a30d, door: 0x1d4ed8, glassHex: 0xdbeafe, glassKind: null,            roof: 'jr_band',  vert: 'JR渋谷駅', vBg: '#65a30d', vFg: '#ffffff' },
      shop_dojo:     { wall: 0x3b1e6d, frame: 0xf59e0b, door: 0x6d28d9, glassHex: 0xfff3c4, glassKind: 'manga_rack',    roof: 'tiled',    vert: '漫画道場', vBg: '#4c1d95', vFg: '#fef08a' }
    };

    const sharedRingGeo = new THREE.RingGeometry(1.15, 1.42, 24);
    const sharedRingMat = new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });

    for (const s of shops || []) {
      const cfg = SHOP_ARCH[s.id] || SHOP_ARCH.shop_seibu;
      const g = new THREE.Group();
      g.position.set(s.wx, 0, s.wz);
      g.rotation.y = s.yaw;

      const cosY = Math.cos(s.yaw), sinY = Math.sin(s.yaw);
      const pt = (lx, ly, lz) => [s.wx + lx * cosY + lz * sinY, ly, s.wz - lx * sinY + lz * cosY];
      const sBox = (b, colHex, lx, ly, lz, bw, bh, bd, rx, ry, rz) => {
        const [wx, wy, wz] = pt(lx, ly, lz);
        if (colHex !== null && colHex !== undefined) b.setColor(colHex);
        b.box(wx, wy, wz, bw, bh, bd, rx || 0, s.yaw + (ry || 0), rz || 0);
      };
      const sUvBox = (b, uv, lx, ly, lz, bw, bh, bd, rx, ry, rz) => {
        const [wx, wy, wz] = pt(lx, ly, lz);
        b.uvBox(wx, wy, wz, bw, bh, bd, rx || 0, s.yaw + (ry || 0), rz || 0, uv[0], uv[1], uv[2], uv[3]);
      };
      const sCyl = (b, colHex, lx, ly, lz, rt, rb, ch, segs, rx, ry, rz) => {
        const [wx, wy, wz] = pt(lx, ly, lz);
        if (colHex !== null && colHex !== undefined) b.setColor(colHex);
        b.cyl(wx, wy, wz, rt, rb, ch, segs || 8, rx || 0, s.yaw + (ry || 0), rz || 0);
      };
      const sSphere = (b, colHex, lx, ly, lz, rxR, ryR, rzR, sw, sh) => {
        const [wx, wy, wz] = pt(lx, ly, lz);
        if (colHex !== null && colHex !== undefined) b.setColor(colHex);
        b.sphere(wx, wy, wz, rxR, ryR, rzR, sw || 7, sh || 5);
      };

      const w = Math.min(7.6, Math.max(5.8, s.wallWidth || 6.4));
      for (const spec of shopColliderSpecs(s, w)) addStaticCollider(spec);

      // 1) Bespoke Ground-Floor Storefront Shell flush against OSM Building
      sBox(shopSolidGeo, cfg.wall, 0, 2.2, 0.14, w, 4.4, 0.56);

      // Left & Right Display Windows
      const winW = (w - 2.35) * 0.44;
      if (winW > 0.65) {
        const wxOff = 1.18 + winW * 0.5;
        if (cfg.glassKind) {
          const wUv = getShowcaseUv(cfg.glassKind);
          sUvBox(shopShowcaseGeo, wUv, -wxOff, 1.78, 0.44, winW, 2.15, 0.14);
          sUvBox(shopShowcaseGeo, wUv, wxOff, 1.78, 0.44, winW, 2.15, 0.14);
        } else {
          sBox(shopGlassGeo, cfg.glassHex, -wxOff, 1.78, 0.44, winW, 2.15, 0.14);
          sBox(shopGlassGeo, cfg.glassHex, wxOff, 1.78, 0.44, winW, 2.15, 0.14);
        }
        sBox(shopSolidGeo, cfg.frame, -wxOff, 0.65, 0.52, winW + 0.18, 0.2, 0.34);
        sBox(shopSolidGeo, cfg.frame, wxOff, 0.65, 0.52, winW + 0.18, 0.2, 0.34);
      }

      // Center Entrance Door
      const isModernGlass = /bank|pharmacy|bic|109|hikarie|clinic|station/.test(s.id);
      sBox(shopSolidGeo, cfg.frame, 0, 1.5, 0.42, 2.05, 3.0, 0.24);
      if (isModernGlass) {
        const dGlassHex = s.id === 'shop_109' ? 0xfff3c4 : 0xdbeafe;
        sBox(shopGlassGeo, dGlassHex, -0.46, 1.4, 0.52, 0.86, 2.75, 0.1);
        sBox(shopGlassGeo, dGlassHex, 0.46, 1.4, 0.52, 0.86, 2.75, 0.1);
        sCyl(shopBasicGeo, 0xffd166, -0.1, 1.32, 0.6, 0.035, 0.035, 0.65, 6);
        sCyl(shopBasicGeo, 0xffd166, 0.1, 1.32, 0.6, 0.035, 0.035, 0.65, 6);
      } else {
        sBox(shopSolidGeo, cfg.door, 0, 1.38, 0.52, 1.74, 2.74, 0.14);
        const [gx, gy, gz] = pt(0, 1.86, 0.61);
        shopGlassGeo.setColor(0xfff3c4);
        shopGlassGeo.uvPanel(gx, gy, gz, 1.18, 1.38, 0, s.yaw, 0, 0, 0, 1, 1, false);
        sCyl(shopBasicGeo, 0xffd166, 0.58, 1.28, 0.65, 0.04, 0.04, 0.36, 6);
        if (s.id === 'shop_ryokan' || s.id === 'shop_ramen') {
          for (let lx = -0.45; lx <= 0.45; lx += 0.22) {
            sBox(shopSolidGeo, cfg.frame, lx, 1.86, 0.62, 0.05, 1.38, 0.04);
          }
        }
      }

      // 2) Roof / Canopy / Portico Architecture
      if (cfg.roof === 'tiled' && Assets) {
        Assets.mount('prop_ryokan_roof', g, { x: 0, y: 3.15, z: 1.05, scale: w / 7.2 });
      } else if (cfg.roof === 'pediment' && Assets) {
        Assets.mount('prop_bank_columns', g, { x: 0, y: 0, z: 1.12, scale: w / 7.2 });
      } else if (cfg.roof === 'marquee') {
        sBox(shopSolidGeo, 0xbe123c, 0, 3.82, 1.35, w + 0.7, 0.88, 2.2);
        sBox(shopBasicGeo, 0xffd166, 0, 3.44, 1.35, w + 0.78, 0.14, 2.28);
        for (let bx = -w * 0.46; bx <= w * 0.46; bx += 0.68) {
          sSphere(shopBasicGeo, 0xfff3b0, bx, 3.82, 2.48, 0.095, 0.095, 0.095, 6, 4);
        }
      } else if (cfg.roof === 'portico') {
        const portCol = s.id === 'shop_seibu' ? 0x581c4f : 0x3b1838;
        sBox(shopSolidGeo, portCol, 0, 3.72, 1.5, w + 0.25, 0.65, 2.6);
        sBox(shopBasicGeo, 0xffd166, 0, 3.40, 1.5, w + 0.35, 0.16, 2.68);
        for (const px of [-w * 0.46, w * 0.46]) {
          sCyl(shopSolidGeo, 0xf59e0b, px, 1.7, 2.52, 0.14, 0.16, 3.4, 8);
        }
      } else if (cfg.roof === 'jr_band') {
        sUvBox(shopPlaqueGeo, getJrBandUv(), 0, 3.82, 1.25, w + 0.5, 1.15, 2.0);
      } else if (cfg.roof === 'flat_col') {
        sBox(shopSolidGeo, cfg.frame, 0, 3.68, 1.15, w + 0.45, 0.56, 1.85);
        sBox(shopBasicGeo, 0xffffff, 0, 3.96, 1.15, w + 0.5, 0.12, 1.9);
      } else if (cfg.roof === 'canopy') {
        sBox(shopGlassGeo, 0xbae6fd, 0, 3.62, 1.3, w + 0.4, 0.18, 2.1);
        sBox(shopSolidGeo, cfg.frame, 0, 3.62, 2.34, w + 0.48, 0.24, 0.2);
      } else {
        sUvBox(shopAwningGeo, getAwningUv(s.accentHex), 0, 3.62, 1.15, w + 0.4, 0.24, 1.85, 0.28, 0, 0);
      }

      // 3) Crisp Header Signboard + Outboard Vertical Sign (batched into atlases!)
      const signY = cfg.roof === 'pediment' ? 6.85 : (cfg.roof === 'tiled' ? 5.05 : 4.72);
      if (s.id !== 'shop_station') {
        const signAccent = s.id === 'shop_clinic' ? '#0284c7' : s.accentHex;
        const hUv = headerAtlas.alloc(s.id, (ctx, cw, ch) => {
          drawCozySignInRect(ctx, cw, ch, s.nameJa, `OPEN · ${tKo(s.nameKo)}`, signAccent);
        });
        sUvBox(shopHeaderGeo, hUv, 0, signY, 0.53, w * 0.86, 1.16, 0.22);
      }

      const vUv = vertAtlas.alloc(cfg.vert + cfg.vBg + cfg.vFg, (ctx, cw, ch) => {
        drawVerticalSignInRect(ctx, cw, ch, cfg.vert, cfg.vBg, cfg.vFg);
      });
      sUvBox(shopVertGeo, vUv, w * 0.5 + 0.62, 4.95, 0.95, 0.22, 2.4, 0.96);
      for (const by of [4.1, 5.8]) {
        sBox(shopSolidGeo, cfg.frame, w * 0.5 + 0.28, by, 0.95, 0.72, 0.09, 0.09);
      }

      // 4) Shop-Specific Hero Props + Batched Outdoor Props
      const crownY = signY + 0.58;
      if (s.id === 'shop_ramen') {
        if (Assets) Assets.mount('prop_ramen_bowl', g, { x: 0, y: crownY, z: 0.85, scale: 0.88, spinY: 0.35 });
        const nUv = getNorenUv('noren_ramen', 'ラーメン', '#b91c1c', '#fffdf7');
        for (const nx of [-0.62, 0, 0.62]) sUvBox(shopPlaqueGeo, nUv, nx, 2.75, 1.05, 0.56, 0.86, 0.05);
        for (const lx of [-1.45, 1.45]) sSphere(shopBasicGeo, 0xef4444, lx, 2.65, 1.05, 0.24, 0.38, 0.24, 7, 5);
      } else if (s.id === 'shop_bank') {
        if (Assets) {
          Assets.mount('prop_bank_atm', g, { x: -w * 0.37, y: 0, z: 1.85, scale: 0.95 });
          Assets.mount('prop_bank_atm', g, { x: w * 0.37, y: 0, z: 1.85, scale: 0.95 });
        }
      } else if (s.id === 'shop_pharmacy') {
        if (Assets) Assets.mount('prop_pharmacy_cross', g, { x: 0, y: crownY, z: 0.82, scale: 0.92, bobAmp: 0.06, bobSpeed: 2.0 });
        for (const bx of [-w * 0.36, w * 0.36]) {
          sBox(shopSolidGeo, 0xf8fafc, bx, 0.52, 1.18, 1.25, 1.05, 0.65);
          const boxCols = [0xef4444, 0x22c55e, 0x38bdf8, 0xf59e0b];
          for (let i = 0; i < 4; i++) sBox(shopSolidGeo, boxCols[i], bx - 0.38 + i * 0.25, 1.18, 1.18, 0.24, 0.28, 0.24);
          sBox(shopBasicGeo, 0xef4444, bx, 0.82, 1.54, 0.95, 0.24, 0.06);
        }
      } else if (s.id === 'shop_salon') {
        if (Assets) {
          Assets.mount('prop_salon_barberpole', g, { x: -w * 0.41, y: 0, z: 1.38, scale: 1.02, spinY: 2.4 });
          Assets.mount('prop_salon_barberpole', g, { x: w * 0.41, y: 0, z: 1.38, scale: 1.02, spinY: 2.4 });
          Assets.mount('prop_salon_scissors', g, { x: 0, y: crownY, z: 0.8, scale: 0.96 });
        }
      } else if (s.id === 'shop_cinema') {
        if (Assets) Assets.mount('prop_cinema_marquee', g, { x: 0, y: crownY, z: 0.85, scale: 0.95 });
        sBox(shopBasicGeo, 0xbe123c, 0, 0.06, 2.0, 2.35, 0.02, 3.2);
        sUvBox(shopPlaqueGeo, getPosterUv('poster_1', '渋谷大冒険', 'NOW SHOWING', '#c96f5e', '#7a5a6e'), -w * 0.34, 1.78, 0.56, 1.3, 1.9, 0.14);
        sUvBox(shopPlaqueGeo, getPosterUv('poster_2', '言霊の剣', 'IMAX 3D', '#6e93a8', '#3e5a68'), w * 0.34, 1.78, 0.56, 1.3, 1.9, 0.14);
      } else if (s.id === 'shop_markcity') {
        if (Assets) Assets.mount('prop_cafe_cup', g, { x: 0, y: crownY, z: 0.82, scale: 0.86, spinY: 0.28 });
        sUvBox(shopPlaqueGeo, getPlaqueUv('cafe_menu', ['☕ MENU', '珈琲 ¥450', '抹茶ラテ ¥520', 'ケーキ ¥600'], '#1e293b', '#b45309', '#fef3c7'), -w * 0.36, 0.62, 1.55, 0.82, 1.24, 0.12, -0.15, 0, 0);
        const tx = w * 0.34, tz = 1.55;
        sCyl(shopSolidGeo, 0x3b2f2f, tx, 0.39, tz, 0.06, 0.12, 0.78, 7);
        sCyl(shopSolidGeo, 0xfff8eb, tx, 0.80, tz, 0.56, 0.56, 0.08, 10);
        sCyl(shopSolidGeo, 0xffffff, tx, 0.91, tz, 0.10, 0.08, 0.15, 8);
        for (const cx of [-0.62, 0.62]) {
          sCyl(shopSolidGeo, 0xd97706, tx + cx, 0.48, tz, 0.24, 0.24, 0.06, 8);
          sCyl(shopSolidGeo, 0x3b2f2f, tx + cx, 0.24, tz, 0.04, 0.05, 0.48, 6);
          sBox(shopSolidGeo, 0xd97706, tx + cx + (cx > 0 ? 0.2 : -0.2), 0.70, tz, 0.06, 0.42, 0.38);
        }
      } else if (s.id === 'shop_ryokan') {
        if (Assets) {
          Assets.mount('prop_stone_lantern', g, { x: -w * 0.42, y: 0, z: 1.65, scale: 0.95 });
          Assets.mount('prop_stone_lantern', g, { x: w * 0.42, y: 0, z: 1.65, scale: 0.95 });
        }
        const nUv = getNorenUv('noren_ryokan', '♨ 桜旅館', '#881337', '#fffdf7');
        for (const nx of [-0.58, 0.58]) sUvBox(shopPlaqueGeo, nUv, nx, 2.75, 1.05, 0.82, 0.88, 0.05);
        sCyl(shopSolidGeo, 0x5c3a21, -w * 0.59, 1.0, 1.45, 0.12, 0.18, 2.0, 6);
        sSphere(shopSolidGeo, 0xffb7c5, -w * 0.59, 2.25, 1.45, 0.88, 0.88, 0.88, 7, 5);
      } else if (s.id === 'shop_bic') {
        if (Assets) Assets.mount('prop_bic_camera', g, { x: 0, y: crownY, z: 0.85, scale: 0.95 });
        sUvBox(shopPlaqueGeo, getPlaqueUv('bic_l', ['カメラ', '一眼レフ', '大特価', 'SALE!'], '#e11d48', '#fde047', '#ffffff'), -w * 0.44, 1.25, 1.45, 0.92, 1.95, 0.12);
        sUvBox(shopPlaqueGeo, getPlaqueUv('bic_r', ['最新家電', 'ゲーム', '免税', 'TAX FREE'], '#0284c7', '#fde047', '#fef08a'), w * 0.44, 1.25, 1.45, 0.92, 1.95, 0.12);
      } else if (s.id === 'shop_109') {
        if (Assets) {
          Assets.mount('prop_fashion_mannequin', g, { x: -w * 0.36, y: 0, z: 1.42, scale: 1.15 });
          Assets.mount('prop_fashion_mannequin', g, { x: w * 0.36, y: 0, z: 1.42, rotY: -0.3, scale: 1.15 });
        }
      } else if (s.id === 'shop_seibu') {
        if (Assets) {
          Assets.mount('prop_seibu_crown', g, { x: 0, y: crownY, z: 0.82, scale: 0.90 });
          Assets.mount('prop_fashion_mannequin', g, { x: -w * 0.33, y: 0, z: 1.45, scale: 1.12 });
        }
        sBox(shopBasicGeo, 0xd97706, 0, 0.06, 1.85, 2.2, 0.02, 2.8);
        sBox(shopSolidGeo, 0xf59e0b, w * 0.33, 0.36, 1.42, 0.88, 0.72, 0.88);
        sBox(shopBasicGeo, 0xbe123c, w * 0.33, 0.36, 1.42, 0.92, 0.74, 0.16);
        sBox(shopSolidGeo, 0xbe123c, w * 0.33, 0.98, 1.42, 0.60, 0.52, 0.60, 0, 0.35, 0);
        sBox(shopBasicGeo, 0xffd166, w * 0.33, 0.98, 1.42, 0.64, 0.54, 0.14, 0, 0.35, 0);
      } else if (s.id === 'shop_hotel') {
        if (Assets) Assets.mount('prop_hotel_trolley', g, { x: w * 0.28, y: 0, z: 1.65, rotY: -0.3, scale: 0.92 });
        for (const sx of [-1.2, -0.4, 0.4, 1.2]) {
          sSphere(shopBasicGeo, 0xfde047, sx, crownY + 0.32, 0.72, 0.26, 0.26, 0.26, 4, 3);
        }
        sBox(shopBasicGeo, 0x881337, 0, 0.06, 1.85, 2.2, 0.02, 3.0);
        sCyl(shopSolidGeo, 0xe6ccb2, -w * 0.32, 0.28, 1.6, 0.32, 0.22, 0.55, 8);
        sSphere(shopSolidGeo, 0x40916c, -w * 0.32, 0.95, 1.6, 0.48, 0.48, 0.48, 7, 5);
        for (const sx of [-1.25, 1.25]) sSphere(shopBasicGeo, 0xfff3b0, sx, 2.55, 0.62, 0.18, 0.18, 0.18, 6, 4);
      } else if (s.id === 'shop_clinic') {
        if (Assets) Assets.mount('prop_clinic_emblem', g, { x: 0, y: crownY, z: 0.8, scale: 0.95 });
        sUvBox(shopPlaqueGeo, getPlaqueUv('clinic_hrs', ['🏥 診療案内', '月-土 9:00-18:00', '内科・小児科', '予約OK'], '#ffffff', '#0284c7', '#0369a1'), -w * 0.38, 0.72, 1.45, 0.86, 1.28, 0.12);
        sCyl(shopSolidGeo, 0xffffff, w * 0.38, 0.23, 1.35, 0.30, 0.24, 0.46, 7);
        sSphere(shopSolidGeo, 0x52b788, w * 0.38, 0.74, 1.35, 0.46, 0.46, 0.46, 6, 4);
      } else if (s.id === 'shop_station') {
        if (Assets) Assets.mount('prop_station_gate', g, { x: w * 0.32, y: 0, z: 2.15, scale: 1.08 });
        sUvBox(shopPlaqueGeo, getPlaqueUv('station_dep', ['🚉 渋谷駅 発車標', '▶ 山手線 内 2分', '▶ 山手線 外 4分', '▶ 湘南新宿 6分'], '#0f172a', '#84cc16', '#4ade80'), -w * 0.36, 1.65, 1.35, 1.25, 1.48, 0.14);
        sCyl(shopSolidGeo, 0xffffff, -w * 0.36, 2.9, 0.72, 0.42, 0.42, 0.14, 10, Math.PI / 2, 0, 0);
      } else if (s.id === 'shop_dojo') {
        if (Assets) Assets.mount('prop_dojo_books', g, { x: 0, y: crownY, z: 0.9, scale: 0.96, spinY: 0.25 });
        const mUv = getShowcaseUv('manga_rack');
        for (const rx of [-w * 0.38, w * 0.38]) sUvBox(shopShowcaseGeo, mUv, rx, 0.78, 1.35, 1.05, 1.55, 0.38);
        sUvBox(shopPlaqueGeo, getPlaqueUv('dojo_plaque', ['言霊道場', '漫画 5万冊', '24H 営業', '読破歓迎'], '#78350f', '#fbbf24', '#fef3c7'), -1.32, 2.2, 0.62, 0.65, 1.15, 0.12);
        for (const lx of [-1.25, 1.25]) sSphere(shopBasicGeo, 0xffd166, lx, 2.85, 1.08, 0.24, 0.36, 0.24, 7, 5);
      } else if (s.id === 'shop_hikarie') {
        sBox(shopSolidGeo, 0x0f172a, 0, crownY + 0.08, 0.85, 3.2, 0.24, 0.72);
        sBox(shopSolidGeo, 0x0f172a, 0, crownY + 1.2, 0.48, 2.6, 2.2, 0.18);
        if (Assets) Assets.mount('prop_hikarie_emblem', g, { x: 0, y: crownY + 0.18, z: 0.92, scale: 1.24 });
        sUvBox(shopPlaqueGeo, getPlaqueUv('hikarie_dir', ['Hikarie', '11F ロビー', '20F オフィス', '34F スカイ'], '#0f172a', '#38bdf8', '#e0f2fe'), -w * 0.40, 1.32, 1.55, 1.15, 2.65, 0.34);
        sBox(shopSolidGeo, 0x1e293b, w * 0.38, 0.31, 1.48, 1.25, 0.62, 0.58);
        sBox(shopBasicGeo, 0x38bdf8, 0, 3.82, 2.38, w + 0.55, 0.16, 0.24);
        for (const bx of [-0.32, 0, 0.32]) sCyl(shopSolidGeo, 0x22c55e, w * 0.38 + bx, 1.4, 1.48, 0.06, 0.07, 1.95, 6);
      }

      // 5) Glowing Welcome Mat (batched) + Entrance Ring (shared geo & mat!)
      sBox(shopGlassGeo, s.accentHex || '#ffb703', 0, 0.07, 1.95, 2.1, 0.02, 1.35);
      const ring = new THREE.Mesh(sharedRingGeo, sharedRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.09, 2.35);
      g.add(ring);

      worldGroup.add(g);
      shopfrontEntries.push({ shop: s, group: g, ring, ringMat: sharedRingMat });
    }

    // Decorative facades (striped awnings + lit storefronts + projecting vertical signs)
    // Batched straight into shopAwningGeo, shopSolidGeo, shopBasicGeo, and shopVertGeo!
    {
      const vertWords = ['渋谷', '喫茶', '書店', '音楽', '居酒屋', '花屋', '時計', '定食', '写真', '洋菓子'];
      const vertCols = [
        ['#fffdf7', '#e63946'], ['#fef3c7', '#b45309'], ['#e0f2fe', '#0284c7'],
        ['#fce7f3', '#db2777'], ['#dcfce7', '#15803d'], ['#ede9fe', '#6d28d9']
      ];
      const decoColors = ['#e8a7b8', '#74c69d', '#ffb703', '#38bdf8', '#c084fc', '#e07a5f'];
      const plan = facadeDecorPlan(
        activeBuildings.length ? activeBuildings : (osmData ? osmData.buildings : []), shops);

      plan.awnings.forEach((cd, decoCount) => {
        const yaw = Math.atan2(cd.nx, cd.nz);
        const awW = Math.min(cd.len - 1.2, 7.0);
        const col = decoColors[decoCount % decoColors.length];
        const aUv = getAwningUv(col);
        shopAwningGeo.uvBox(cd.mx + cd.nx * 0.85, 3.2, cd.mz + cd.nz * 0.85, awW, 0.22, 1.45, 0.24, yaw, 0, aUv[0], aUv[1], aUv[2], aUv[3]);
        shopSolidGeo.setColor(0x4a3b32);
        shopSolidGeo.box(cd.mx + cd.nx * 0.12, 1.5, cd.mz + cd.nz * 0.12, awW * 0.92, 2.6, 0.1, 0, yaw, 0);
        shopBasicGeo.setColor(0xffe8a3);
        shopBasicGeo.uvPanel(cd.mx + cd.nx * 0.19, 1.5, cd.mz + cd.nz * 0.19, awW * 0.84, 2.3, 0, yaw, 0, 0, 0, 1, 1, false);
      });

      plan.signs.forEach((cd, vertSignCount) => {
        const arch = pickArchetype(cd.b);
        const hBoost = arch === 'glass_tower' ? 3.5 : arch === 'traditional_machiya' ? -2.0 : 0;
        const rh = Math.min(23, Math.max(6.2, (cd.b.h || 10) * 0.52 + hBoost));
        const [bg, fg] = vertCols[vertSignCount % vertCols.length];
        const word = vertWords[vertSignCount % vertWords.length];
        const vUv = vertAtlas.alloc('deco_' + word + bg + fg, (ctx, cw, ch) => {
          drawVerticalSignInRect(ctx, cw, ch, word, bg, fg);
        });
        const signH = Math.max(1.6, Math.min(3.4, rh - 4.1));
        const signBottom = Math.min(rh - 0.35 - signH, Math.max(3.65, rh * 0.42));
        shopVertGeo.uvBox(cd.mx + cd.nx * 0.85, signBottom + signH * 0.5, cd.mz + cd.nz * 0.85, 0.22, signH, 1.3, 0, Math.atan2(cd.nx, cd.nz), 0, vUv[0], vUv[1], vUv[2], vUv[3]);
      });
    }

    // Flush all batched shopfront geometry (8 draw calls + 5 atlas textures total!)
    if (!shopSolidGeo.empty) {
      worldGroup.add(new THREE.Mesh(
        shopSolidGeo.toGeometry(),
        new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: Toon.getToonGradient() })
      ));
    }
    if (!shopBasicGeo.empty) {
      worldGroup.add(new THREE.Mesh(
        shopBasicGeo.toGeometry(),
        new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide })
      ));
    }
    if (!shopGlassGeo.empty) {
      worldGroup.add(new THREE.Mesh(
        shopGlassGeo.toGeometry(),
        new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.86, side: THREE.DoubleSide })
      ));
    }
    if (!shopHeaderGeo.empty) {
      worldGroup.add(new THREE.Mesh(shopHeaderGeo.toGeometry(), new THREE.MeshBasicMaterial({ map: headerAtlas.toTexture() })));
    }
    if (!shopVertGeo.empty) {
      worldGroup.add(new THREE.Mesh(shopVertGeo.toGeometry(), new THREE.MeshBasicMaterial({ map: vertAtlas.toTexture() })));
    }
    if (!shopShowcaseGeo.empty) {
      worldGroup.add(new THREE.Mesh(shopShowcaseGeo.toGeometry(), new THREE.MeshBasicMaterial({ map: showcaseAtlas.toTexture() })));
    }
    if (!shopPlaqueGeo.empty) {
      worldGroup.add(new THREE.Mesh(shopPlaqueGeo.toGeometry(), new THREE.MeshBasicMaterial({ map: plaqueAtlas.toTexture() })));
    }
    if (!shopAwningGeo.empty) {
      worldGroup.add(new THREE.Mesh(
        shopAwningGeo.toGeometry(),
        new THREE.MeshToonMaterial({ map: awningAtlas.toTexture(), gradientMap: Toon.getToonGradient() })
      ));
    }

    return shopfrontEntries;
  }

  window.ShibuyaMap = {
    buildWorldFromOsm,
    buildShopfronts,
    setTimeOfDayVisuals,
    updateLandmarks,
    resolveCollision,
    isPointClear,
    isOnVehicularRoad,
    isPedestrianZone,
    findSidewalkPos,
    addStaticCollider,
    clearStaticColliders,
    clearRuns,
    planPedestrianRoutes,
    getRoadClipStats: () => roadClipStats,
    getColliderStats: () => ({
      total: staticColliders.length,
      byGroup: staticColliders.reduce((acc, e) => { acc[e.group] = (acc[e.group] || 0) + 1; return acc; }, {})
    }),
    getPlazaFootprints: () => plazaFootprints,
    getCleanRoads: () => cleanRoadsCache,
    getVehicularIntersections: () => (cleanRoadsCache ? cleanRoadsCache.intersections : []),
    getHalfSize: () => halfSize,
    getSkylineTowerPlan: () => skylineTowerPlan(halfSize),
    getOsm: () => osmData,
    getBuildingMeshes: () => allBuildingMeshes,
    getActiveBuildings: () => activeBuildings,
    getBuildingStats: () => buildingSanitizeStats,
    getShopfronts: () => shopfrontEntries,
    getMinimapBase: () => minimapBaseCanvas,
    getFullMapBase: () => fullMapBaseCanvas
  };
})();
