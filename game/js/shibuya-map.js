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
      // Pass 2: Pedestrian / footway cobblestone walkways (Center-gai gets warm terracotta shopping street paving!)
      for (const r of walkRoads) {
        const isCenterGai = r.name === '渋谷センター街';
        traceRoad(r);
        g.strokeStyle = isCenterGai
          ? (isNight ? '#4a3d47' : '#e6cbb0')
          : (isNight ? '#394f55' : '#e8dac2');
        g.lineWidth = Math.max(2.4, Math.max(r.w, isCenterGai ? 6.6 : 3.6) * scale);
        g.stroke();
        if (isCenterGai) {
          g.save();
          g.setLineDash([4, 6]);
          g.strokeStyle = isNight ? 'rgba(255,213,102,0.28)' : 'rgba(180,120,76,0.35)';
          g.lineWidth = Math.max(2, 4.6 * scale);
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

      // 4 Perimeter Scramble Crosswalks + 2 Famous Diagonal Crosswalks!
      paintZebra(-9.5, -10.5, 9.5, -10.5, 3.1); // North (QFRONT)
      paintZebra(-9.5, 10.5, 9.5, 10.5, 3.1);   // South (Station/Hachiko)
      paintZebra(-10.8, -8.8, -10.8, 8.8, 2.9); // West (109/Dogenzaka)
      paintZebra(10.8, -8.8, 10.8, 8.8, 2.9);   // East (Jingudori)
      paintZebra(-9.2, -9.2, 9.2, 9.2, 2.3);    // Diagonal NW-SE
      paintZebra(-9.2, 9.2, 9.2, -9.2, 2.3);    // Diagonal SW-NE

      // Crisp yellow Japanese tactile paving blocks (点字ブロック) at the 4 pedestrian corners!
      g.fillStyle = isNight ? 'rgba(233, 180, 76, 0.52)' : '#e9b44c';
      for (const [bx, bz] of [[-13.4, -13.2], [13.4, -13.2], [-13.4, 13.2], [13.4, 13.2]]) {
        g.fillRect((bx - 1.6) * scale, (bz - 0.55) * scale, 3.2 * scale, 1.1 * scale);
      }
      g.restore();

      // Stepping-stone mosaic plaza circle at Hachiko Square!
      const hx = toPx(PEDESTRIAN_ZONES[1].x), hz = toPx(PEDESTRIAN_ZONES[1].z);
      g.fillStyle = isNight ? '#354b52' : '#f4e6cf';
      g.beginPath(); g.arc(hx, hz, PEDESTRIAN_ZONES[1].r * scale, 0, Math.PI * 2); g.fill();
      g.strokeStyle = isNight ? '#e0aa3e' : '#d4a373';
      g.lineWidth = 3;
      g.stroke();
      g.beginPath(); g.arc(hx, hz, 7.5 * scale, 0, Math.PI * 2);
      g.strokeStyle = isNight ? 'rgba(224,170,62,0.35)' : 'rgba(212,163,115,0.5)';
      g.lineWidth = 2;
      g.stroke();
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

  function makeCozySignTexture(title, sub, accentHex) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 220;
    const g = c.getContext('2d');
    g.fillStyle = '#fffdf7';
    g.fillRect(0, 0, 512, 220);
    g.fillStyle = accentHex || '#ff6b8b';
    g.fillRect(0, 0, 512, 28);
    g.fillRect(0, 192, 512, 28);
    g.strokeStyle = '#3b2f2f';
    g.lineWidth = 10;
    g.strokeRect(5, 5, 502, 210);
    g.fillStyle = '#2d2424';
    g.font = '900 58px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(title, 256, 102, 460);
    g.fillStyle = accentHex || '#ff6b8b';
    g.font = '900 24px sans-serif';
    g.fillText(sub || 'SHIBUYA TOWN', 256, 162, 460);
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
    grad.addColorStop(0, '#a8c8d8');
    grad.addColorStop(0.5, '#e8dcc4');
    grad.addColorStop(1, '#e5b7b0');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 320);
    // Stylish Shibuya broadcast graphics
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.beginPath(); g.arc(410, 90, 110, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(90, 260, 85, 0, Math.PI * 2); g.fill();
    // Header bar
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 48);
    g.fillStyle = '#ffd166';
    g.font = '900 21px sans-serif';
    g.textAlign = 'center';
    g.fillText('LIVE ● QFRONT SHIBUYA VISION', 256, 32, 430);
    // Big vibrant Japanese broadcast title (generous 44px horizontal safe margin!)
    g.fillStyle = '#ffffff';
    g.font = '900 54px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.fillText('渋谷スクランブル', 256, 150, 410);
    g.fillStyle = '#fef08a';
    g.font = '900 26px sans-serif';
    g.fillText('KOTOBA TOWN · TSUTAYA · 2F CAFE', 256, 218, 410);
    // Bottom news ticker
    g.fillStyle = '#1e293b';
    g.fillRect(0, 274, 512, 46);
    g.fillStyle = '#38bdf8';
    g.font = '900 18px "Hiragino Sans", sans-serif';
    g.fillText('☀️ 渋谷快晴 · 15店舗でお店の人と話そう！', 256, 304, 410);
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
    g.font = '900 104px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('109', 128, 132, 224);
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
    g.fillStyle = '#84cc16'; // Iconic JR Yamanote Line lime green!
    g.fillRect(0, 82, 512, 46);
    // JY20 Square Badge
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#65a30d';
    g.lineWidth = 8;
    g.fillRect(18, 14, 78, 60);
    g.strokeRect(18, 14, 78, 60);
    g.fillStyle = '#1e293b';
    g.font = '900 26px sans-serif';
    g.textAlign = 'center';
    g.fillText('JY20', 57, 54);
    // Station Name
    g.textAlign = 'left';
    g.font = '900 44px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.fillText('JR 渋谷駅', 114, 58);
    g.fillStyle = '#ffffff';
    g.font = '900 26px sans-serif';
    g.fillText('SHIBUYA STATION · YAMANOTE LINE', 24, 113, 468);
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
    // 1) QFRONT Iconic Curved Mega LED Screen — Pure Flush Curved Cylindrical Shell Hugging Real QFRONT Wall (z=-29)!
    // ZERO flat-box corners poking through the screen, ZERO protruding dark planks at street level!
    const qfrontGroup = new THREE.Group();
    qfrontGroup.position.set(-2.5, 0, -44.2);
    const qScreenTex = makeQfrontScreenTexture();
    // Thin curved dark-navy backing shell cleanly behind the screen (radius 15.85, wider by 0.025 rad each side!)
    const qBackShell = new THREE.Mesh(
      new THREE.CylinderGeometry(15.85, 15.85, 14.2, 28, 1, true, -0.38, 0.76),
      Toon.toonMat(0x1e293b, { side: THREE.FrontSide })
    );
    qBackShell.position.set(0, 12.2, 0);
    // Curved glowing LED screen sits cleanly 0.25m IN FRONT of the curved backing (radius 16.10, FrontSide ONLY!)
    const qScreen = new THREE.Mesh(
      new THREE.CylinderGeometry(16.10, 16.10, 13.0, 28, 1, true, -0.35, 0.70),
      new THREE.MeshBasicMaterial({ map: qScreenTex, side: THREE.FrontSide })
    );
    qScreen.position.set(0, 12.2, 0);
    // Sleek dark-steel top & bottom LED bezel rims matching exact arc
    const qBezelTop = new THREE.Mesh(
      new THREE.CylinderGeometry(16.16, 16.16, 0.55, 28, 1, true, -0.38, 0.76),
      Toon.toonMat(0x0f172a, { side: THREE.FrontSide })
    );
    qBezelTop.position.set(0, 18.95, 0);
    const qBezelBot = qBezelTop.clone();
    qBezelBot.position.y = 5.45;
    // Glowing 2F Starbucks panoramic window ribbon neatly nested directly under the bottom bezel!
    const qCafeWin = new THREE.Mesh(
      new THREE.CylinderGeometry(16.02, 16.02, 2.35, 28, 1, true, -0.37, 0.74),
      new THREE.MeshBasicMaterial({ color: 0xffe8a3, side: THREE.FrontSide })
    );
    qCafeWin.position.set(0, 4.02, 0);
    qfrontGroup.add(qBackShell, qScreen, qBezelTop, qBezelBot, qCafeWin);
    worldGroup.add(qfrontGroup);

    // 2) SHIBUYA 109 Iconic Cylindrical Tower — Positioned Cleanly at West Corner (-79.5, -24.5), ZERO Signboard Clipping!
    const drumTex = make109DrumTexture();
    const build109Turret = (x, z, r, h) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const cyl = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(r, r * 1.02, h, 28), 0xfff5f8, {}, 1.02);
      cyl.position.y = h / 2;
      g.add(cyl);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.62, h - 3.2, 0.35), new THREE.MeshBasicMaterial({ color: 0x9fcddd }));
        rib.position.set(Math.sin(a) * (r + 0.06), h * 0.48, Math.cos(a) * (r + 0.06));
        rib.rotation.y = a;
        g.add(rib);
      }
      for (const ry of [h * 0.35, h * 0.68]) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.16, r + 0.16, 0.36, 28), Toon.toonMat(0xd98a94));
        ring.position.y = ry;
        g.add(ring);
      }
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
    build109Turret(-79.5, -24.5, 5.4, 23.0);

    // 3) SHIBUYA HIKARIE Iconic Stacked Offset Glass-Curtain Volumes (Nikken Sekkei style!)
    const hikarie = new THREE.Group();
    hikarie.position.set(96, 0, 24);
    const hikGlassTex1 = createArchetypeFacadeTexture('glass_tower', '#dbeafe', '#0284c7', '#7dd3fc', false);
    hikGlassTex1.repeat.set(0.14, 0.14);
    const hikGlassTex2 = createArchetypeFacadeTexture('modern_terrace', '#fef3c7', '#f59e0b', '#93c5fd', false);
    hikGlassTex2.repeat.set(0.14, 0.14);
    const hikMatCool = new THREE.MeshToonMaterial({ map: hikGlassTex1, gradientMap: Toon.getToonGradient() });
    const hikMatWarm = new THREE.MeshToonMaterial({ map: hikGlassTex2, gradientMap: Toon.getToonGradient() });
    const hikRoof = Toon.toonMat(0x94a3b8);
    const strata = [
      { w: 18.5, h: 8.5, d: 16.5, ox: 0, oz: 0, mat: hikMatCool, band: 0x0284c7 },
      { w: 15.5, h: 7.5, d: 14.5, ox: -2.2, oz: -1.4, mat: hikMatCool, band: 0x38bdf8 },
      { w: 13.5, h: 7.0, d: 13.5, ox: 1.8, oz: 1.6, mat: hikMatWarm, band: 0xf59e0b },
      { w: 10.5, h: 6.0, d: 10.5, ox: -0.6, oz: 0.4, mat: hikMatCool, band: 0x7fa8bc }
    ];
    let cy = 0;
    for (const st of strata) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(st.w, st.h, st.d),
        [st.mat, st.mat, hikRoof, hikRoof, st.mat, st.mat]
      );
      Toon.addOutline(box, 1.015, 0x3b2f2f);
      box.position.set(st.ox, cy + st.h / 2, st.oz);
      const glowBand = new THREE.Mesh(new THREE.BoxGeometry(st.w + 0.25, 0.5, st.d + 0.25), new THREE.MeshBasicMaterial({ color: st.band }));
      glowBand.position.set(st.ox, cy + st.h - 0.32, st.oz);
      const terraceGlow = new THREE.Mesh(new THREE.BoxGeometry(st.w + 0.16, 0.28, st.d + 0.16), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
      terraceGlow.position.set(st.ox, cy + 0.25, st.oz);
      hikarie.add(box, glowBand, terraceGlow);
      cy += st.h;
    }
    const hikSignTex = makeCozySignTexture('渋谷ヒカリエ', 'SHIBUYA Hikarie', '#0284c7');
    const hikSign = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.5, 0.45), new THREE.MeshBasicMaterial({ map: hikSignTex }));
    Toon.addOutline(hikSign, 1.03, 0x1e293b);
    hikSign.position.set(-0.6, cy + 1.5, 5.2);
    hikSign.rotation.y = -0.35;
    hikarie.add(hikSign);
    worldGroup.add(hikarie);

    // 4) Iconic JR SHIBUYA STATION Rooftop Architectural Crown cleanly ATOP Building 155538676 (Zero clipping!)
    const jrGroup = new THREE.Group();
    jrGroup.position.set(44.5, 6.6, 45.2);
    jrGroup.rotation.y = -Math.PI * 0.22;
    const jrBandTex = makeJrStationBandTexture();
    const canopyRoof = Toon.makeOutlinedMesh(new THREE.BoxGeometry(15.2, 0.55, 3.2), 0xf8fafc, {}, 1.02);
    canopyRoof.position.set(0, 0.55, 0);
    const limeBand = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.58, 3.35), new THREE.MeshBasicMaterial({ color: 0x7fae6d }));
    limeBand.position.set(0, 0.2, 0);
    const jrSign = new THREE.Mesh(
      new THREE.BoxGeometry(14.6, 3.3, 0.45),
      new THREE.MeshBasicMaterial({ map: jrBandTex })
    );
    Toon.addOutline(jrSign, 1.03, 0x3b2f2f);
    jrSign.position.set(0, 2.65, 0);
    for (const sx of [-5.2, 5.2]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.1, 8), Toon.toonMat(0x475569));
      strut.position.set(sx, 0.9, 0);
      jrGroup.add(strut);
    }
    jrGroup.add(canopyRoof, limeBand, jrSign);
    worldGroup.add(jrGroup);

    // 5) Distant Low-Poly Tokyo Skyline Horizon Ring (gives Hikarie & Scramble vistas rich urban depth!)
    // Muted blue-grey and pushed out so it reads as unreachable backdrop
    // beyond the hedge boundary, not as white walk-through buildings.
    const skyColors = [0xb9c9dd, 0xc3cfdd, 0xb4c4d6, 0xcdbfae, 0xaec6d8];
    for (const tower of skylineTowerPlan(halfSize)) {
      // Never render a backdrop tower inside the playable square: it has
      // no collider, so it reads as a plain grey building blocking the
      // road that the player walks straight through.
      if (tower.intersectsPlayable) continue;
      const bgTower = new THREE.Mesh(
        new THREE.BoxGeometry(tower.w, tower.h, tower.d),
        Toon.toonMat(skyColors[tower.index % skyColors.length])
      );
      bgTower.position.set(tower.x, tower.h / 2 - 0.15, tower.z);
      bgTower.rotation.y = tower.yaw;
      bgTower.userData.isSkylineBackdrop = true;
      worldGroup.add(bgTower);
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

    // 2) Extrude 163 Real OSM Buildings with 6 Distinct Tokyo Architectural Archetypes + Rooftop Details!
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x4a3f3a, transparent: true, opacity: 0.42 });

    // Pre-build Day/Night material pairs per (district × archetype)
    for (const [dKey, pal] of Object.entries(DISTRICT_PALETTE)) {
      for (const arch of ARCHETYPES) {
        const pairKey = `${dKey}_${arch}`;
        const dayTex = createArchetypeFacadeTexture(arch, pal.wall, pal.accentHex, pal.win, false);
        const nightTex = createArchetypeFacadeTexture(arch, '#2b444a', pal.accentHex, '#20343a', true);
        const roofCol = arch === 'traditional_machiya' ? 0x334155
          : arch === 'glass_tower' ? 0x94a3b8
          : arch === 'brick_boutique' ? 0xc26d53
          : arch === 'modern_terrace' ? 0xe5e0d8
          : pal.roof;
        buildingMatPairs[pairKey] = {
          dayMat: new THREE.MeshToonMaterial({ map: dayTex, gradientMap: Toon.getToonGradient() }),
          nightMat: new THREE.MeshToonMaterial({ map: nightTex, gradientMap: Toon.getToonGradient() }),
          roofMat: Toon.toonMat(roofCol),
          meshes: []
        };
      }
    }

    const Assets = window.ShibuyaAssets;
    const vertWords = ['渋谷', '喫茶', '書店', '音楽', '居酒屋', '花屋', '時計', '定食', '写真', '洋菓子'];
    const vertCols = [
      ['#fffdf7', '#e63946'], ['#fef3c7', '#b45309'], ['#e0f2fe', '#0284c7'],
      ['#fce7f3', '#db2777'], ['#dcfce7', '#15803d'], ['#ede9fe', '#6d28d9']
    ];
    let signCount = 0;
    let waterTankCount = 0;
    let acUnitCount = 0;
    let vertSignCount = 0;

    for (let bi = 0; bi < activeBuildings.length; bi++) {
      const b = activeBuildings[bi];
      if (!b.pts || b.pts.length < 3) continue;
      const shape = new THREE.Shape();
      shape.moveTo(b.pts[0][0], -b.pts[0][1]);
      for (let i = 1; i < b.pts.length; i++) shape.lineTo(b.pts[i][0], -b.pts[i][1]);
      shape.closePath();

      const dKey = DISTRICT_PALETTE[b.district] ? b.district : 'scramble';
      const arch = pickArchetype(b);
      const pair = buildingMatPairs[`${dKey}_${arch}`];
      const bw = b.bbox[2] - b.bbox[0];
      const bd = b.bbox[3] - b.bbox[1];
      const minDim = Math.min(bw, bd);

      // Tiny Scramble Plaza OSM structures -> Detailed Tokyo Metro Glass Subway Entrances (with Stairs, Railings & Sign)!
      const isSubwayKiosk = minDim < 5.5 && Math.max(bw, bd) < 10.5 && Math.hypot(b.cx, b.cz) < 34;
      if (isSubwayKiosk) {
        const kH = 2.45;
        // Align the visual box to the footprint's long axis instead of
        // the world axes: these OSM polygons sit 5-9° off-axis, so the
        // old axis-aligned glass box stuck out past the collision
        // polygon at the corners (26-34% of its area was walk-through,
        // user feedback 2026-12-21) while polygon corners were
        // invisible walls. Project the footprint onto its long axis
        // and register a collider for the exact visual box as well.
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
        // THREE rotation.y: local +x maps to world (cos, -sin), so the
        // long axis (angle longAng in xz) needs yaw = -longAng.
        const yaw = -longAng;
        const subGroup = new THREE.Group();
        subGroup.position.set(kcx, 0, kcz);
        subGroup.rotation.y = yaw;
        addStaticCollider({ type: 'box', x: kcx, z: kcz, w: kw, d: kd, yaw, label: 'subway kiosk' });
        // Dark recessed stairwell opening + glazed side walls + steel corner posts
        const darkCore = new THREE.Mesh(new THREE.BoxGeometry(kw - 0.35, kH - 0.35, kd - 0.35), Toon.toonMat(0x1e293b));
        darkCore.position.y = (kH - 0.35) / 2;
        const glassShell = new THREE.Mesh(
          new THREE.BoxGeometry(kw, kH - 0.2, kd),
          new THREE.MeshToonMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.55, gradientMap: Toon.getToonGradient() })
        );
        glassShell.position.y = (kH - 0.2) / 2;
        const roofSlab = Toon.makeOutlinedMesh(new THREE.BoxGeometry(kw + 0.35, 0.38, kd + 0.35), 0x16a34a, {}, 1.03);
        roofSlab.position.y = kH;
        for (const px of [-kw * 0.48, 0, kw * 0.48]) {
          for (const pz of [-kd * 0.48, kd * 0.48]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, kH, 8), Toon.toonMat(0x475569));
            post.position.set(px, kH / 2, pz);
            subGroup.add(post);
          }
        }
        const subTex = makeSubwayExitSignTex();
        const subSign = new THREE.Mesh(new THREE.BoxGeometry(Math.min(kw * 0.78, 3.6), 0.92, 0.16), new THREE.MeshBasicMaterial({ map: subTex }));
        Toon.addOutline(subSign, 1.04, 0x0f172a);
        subSign.position.set(0, kH + 0.62, kd * 0.46);
        subGroup.add(darkCore, glassShell, roofSlab, subSign);
        worldGroup.add(subGroup);
        continue;
      }

      // Varied building heights per archetype so skyline has rich natural rhythm!
      // Infra / concourse outlines render as low podiums instead of blocks.
      const hBoost = arch === 'glass_tower' ? 3.5 : arch === 'traditional_machiya' ? -2.0 : 0;
      const h = b._podiumH || Math.min(23, Math.max(6.2, b.h * 0.52 + hBoost));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);

      const mesh = new THREE.Mesh(geo, [pair.roofMat, pair.dayMat]);
      worldGroup.add(mesh);
      pair.meshes.push(mesh);
      allBuildingMeshes.push(mesh);

      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 35), edgeMat);
      worldGroup.add(edges);

      // Architectural Parapet / Cornice Trim. Scaled out by a 0.16m lip
      // about the centroid so its walls are never coplanar with the facade
      // below (the old same-footprint extrusion z-fought along every wall).
      if (!b._podiumH) {
        const trimGeo = new THREE.ExtrudeGeometry(shape, { depth: arch === 'traditional_machiya' ? 0.7 : 0.48, bevelEnabled: false });
        trimGeo.rotateX(-Math.PI / 2);
        const trimColor = arch === 'traditional_machiya' ? 0x1e293b
          : arch === 'department_grand' ? 0xe9c46a
          : DISTRICT_PALETTE[dKey].accent;
        const trim = new THREE.Mesh(trimGeo, Toon.toonMat(trimColor));
        const lipX = 1 + 0.32 / Math.max(bw, 1);
        const lipZ = 1 + 0.32 / Math.max(bd, 1);
        trim.scale.set(lipX, 1, lipZ);
        trim.position.set(b.cx * (1 - lipX), h - 0.06, b.cz * (1 - lipZ));
        worldGroup.add(trim);
      } else {
        // Podiums are solid low blocks: a hedge rail along the top edge
        // makes "low wall you cannot climb" read intentionally.
        const hedgeMat = Toon.toonMat(0x40916c);
        for (let i = 0; i < b.pts.length; i++) {
          const a = b.pts[i], c = b.pts[(i + 1) % b.pts.length];
          const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
          if (len < 1.2) continue;
          const hedge = new THREE.Mesh(new THREE.BoxGeometry(len, 0.55, 0.5), hedgeMat);
          hedge.position.set((a[0] + c[0]) / 2, h + 0.27, (a[1] + c[1]) / 2);
          hedge.rotation.y = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
          worldGroup.add(hedge);
        }
      }

      // Rooftop Architectural Silhouettes (skip JR Station building 155538676 so JR rooftop crown never clips!)
      // Every rooftop box is corner-checked against the real footprint at an
      // interior anchor point, shrunk until it fits, or skipped — concave
      // footprints used to leave box corners hanging over the street.
      if (minDim > 5.5 && b.id !== 155538676 && !b._podiumH) {
        const [ax, az, anchorClear] = roofAnchor(b);
        if (arch === 'traditional_machiya') {
          const fit = fitRoofBox(b, ax, az, Math.min(bw * 0.56, 9.0), Math.min(bd * 0.56, 9.0));
          if (fit) {
            const ridge = Toon.makeOutlinedMesh(new THREE.BoxGeometry(fit[0], 1.15, fit[1]), 0x1e293b, {}, 1.03);
            ridge.position.set(ax, h + 0.58, az);
            worldGroup.add(ridge);
            if (roofBoxFits(b, ax, az, fit[0] * 0.85, 0.45)) {
              const capBeam = Toon.makeOutlinedMesh(new THREE.BoxGeometry(fit[0] * 0.85, 0.32, 0.45), 0x475569, {}, 1.04);
              capBeam.position.set(ax, h + 1.28, az);
              worldGroup.add(capBeam);
            }
          }
        } else if ((arch === 'glass_tower' || arch === 'department_grand') && minDim > 11.0) {
          // Compact louvered mechanical penthouse (textured with architectural facade, never a blank beige box!)
          const fit = fitRoofBox(b, ax, az, Math.min(bw * 0.34, 6.4), Math.min(bd * 0.34, 6.4));
          if (fit) {
            const ph = 1.85;
            const pent = new THREE.Mesh(
              new THREE.BoxGeometry(fit[0], ph, fit[1]),
              [pair.dayMat, pair.dayMat, pair.roofMat, pair.roofMat, pair.dayMat, pair.dayMat]
            );
            Toon.addOutline(pent, 1.02, 0x3b2f2f);
            pent.position.set(ax, h + ph / 2, az);
            worldGroup.add(pent);
            if (Assets && acUnitCount < 42 && bi % 2 === 0 && roofBoxFits(b, ax + fit[0] * 0.18, az, 1.6, 1.6)) {
              acUnitCount++;
              Assets.mount('prop_ac_unit', worldGroup, { x: ax + fit[0] * 0.18, y: h + ph, z: az, rotY: (bi % 4) * 1.57, scale: 0.95 });
            }
          }
        } else if (arch === 'modern_terrace') {
          const fit = fitRoofBox(b, ax, az, Math.min(bw * 0.42, 6.2), Math.min(bd * 0.42, 6.2));
          if (fit && anchorClear >= 0.8) {
            const planter = Toon.makeOutlinedMesh(new THREE.BoxGeometry(fit[0], 0.65, fit[1]), 0xb08968, {}, 1.04);
            planter.position.set(ax, h + 0.33, az);
            const hedge = Toon.makeOutlinedMesh(new THREE.DodecahedronGeometry(1.2, 1), bi % 2 === 0 ? 0x74c69d : 0xffb7c5, {}, 1.04);
            hedge.position.set(ax, h + 1.35, az);
            worldGroup.add(planter, hedge);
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

      // Grounded Rooftop Building Signs (skip QFRONT & SHIBUYA 109 so ZERO crown collisions!)
      if ((b.landmark || (b.name && h >= 14)) && signCount < 8 && minDim > 8.5 && !b._podiumH && b.name !== 'QFRONT' && b.name !== 'SHIBUYA 109') {
        const [ax, az] = roofAnchor(b);
        const ang = Math.atan2(-ax, -az);
        let w = Math.min(minDim * 0.78, 8.8);
        if (!roofBoxFits(b, ax, az, w, 0.9, ang)) w *= 0.72;
        if (roofBoxFits(b, ax, az, w, 0.9, ang)) {
          signCount++;
          const pal = DISTRICT_PALETTE[dKey];
          const rawLabel = (b.name || '渋谷').replace(/SHIBUYA/i, '109').trim();
          const label = rawLabel.length > 9 ? rawLabel.slice(0, 9) : rawLabel;
          const signTex = makeCozySignTexture(label, dKey.toUpperCase(), pal.accentHex);
          const sh = w * 0.36;
          const roofSign = new THREE.Mesh(
            new THREE.BoxGeometry(w, sh, 0.32),
            new THREE.MeshBasicMaterial({ map: signTex })
          );
          Toon.addOutline(roofSign, 1.03, 0x2d2424);
          // Clear the rooftop structure sharing this anchor (machiya
          // ridge top h+1.44, penthouse h+1.85, terrace hedge ~h+2.55):
          // the sign bottom sits above all of them on full-height struts
          // instead of intersecting the ridge/penthouse.
          const baseY = h + 2.75;
          roofSign.position.set(ax, baseY + sh * 0.5, az);
          roofSign.rotation.y = ang;
          for (const sx of [-w * 0.34, w * 0.34]) {
            const strutH = baseY - h + 0.2;
            const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, strutH, 8), Toon.toonMat(0x475569));
            strut.position.set(ax + Math.cos(ang) * sx, h + strutH * 0.5, az - Math.sin(ang) * sx);
            worldGroup.add(strut);
          }
          worldGroup.add(roofSign);
        }
      }
    }

    // 2.5) Mount Iconic Real Shibuya Architectural Hero Landmarks (QFRONT, 109, Hikarie, JR Station)!
    buildHeroLandmarks(worldGroup);

    // 2.6) 神宮通り arcade over the corridor cut through block 355250634:
    // a bridge slab + sign spanning the gap so the avenue reads as a
    // covered arcade, with columns (colliders) at the gap corners.
    {
      const bridge = Toon.makeOutlinedMesh(new THREE.BoxGeometry(11.6, 4.6, 30.5), 0xf3e5cf, {}, 1.01);
      bridge.position.set(1.0, 7.6, 81.5);
      const arcadeSignTex = makeCozySignTexture('神宮通り', 'JINGU-DORI ARCADE', '#e07a5f');
      const arcadeSign = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.7, 0.35),
        new THREE.MeshBasicMaterial({ map: arcadeSignTex }));
      Toon.addOutline(arcadeSign, 1.03, 0x3b2f2f);
      arcadeSign.position.set(1.0, 5.1, 66.1);
      const arcadeSign2 = arcadeSign.clone();
      arcadeSign2.position.z = 96.9;
      arcadeSign2.rotation.y = Math.PI;
      worldGroup.add(bridge, arcadeSign, arcadeSign2);
      for (const [px, pz] of [[-4.2, 67.2], [6.2, 67.2], [-4.2, 95.8], [6.2, 95.8]]) {
        const col = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.34, 0.4, 5.4, 10), 0xe07a5f, {}, 1.05);
        col.position.set(px, 2.7, pz);
        worldGroup.add(col);
        addStaticCollider({ type: 'circle', x: px, z: pz, r: 0.32, label: 'arcade column' });
      }
    }

    // 2.7) Hikarie plaza slab + hedges on the restored station footprint.
    {
      const slab = Toon.makeOutlinedMesh(new THREE.BoxGeometry(24, 0.45, 22), 0xe9dcc0, {}, 1.01);
      slab.position.set(96, 0.22, 24);
      worldGroup.add(slab);
      for (const hx of [88.5, 103.5]) {
        const hedge = Toon.makeOutlinedMesh(new THREE.BoxGeometry(6.5, 0.9, 0.8), 0x40916c, {}, 1.03);
        hedge.position.set(hx, 0.9, 34.6);
        worldGroup.add(hedge);
        addStaticCollider({ type: 'box', x: hx, z: 34.6, w: 6.5, d: 0.8, yaw: 0, label: 'hikarie hedge' });
      }
    }

    // 2.8) Boundary hedge ring at the player limit (±169): the map edge
    // is a planted border with posts, not an invisible wall in front of
    // painted roads and white skyline boxes.
    {
      const bound = halfSize - 6 + 0.65;
      const hedgeMat = Toon.toonMat(0x2f7d4f);
      const postMat = Toon.toonMat(0x8d6346);
      for (const [x, z, w, d] of [
        [0, -bound, bound * 2 + 1.4, 0.9], [0, bound, bound * 2 + 1.4, 0.9],
        [-bound, 0, 0.9, bound * 2 + 1.4], [bound, 0, 0.9, bound * 2 + 1.4]
      ]) {
        const hedge = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, d), hedgeMat);
        hedge.position.set(x, 0.57, z);
        worldGroup.add(hedge);
      }
      const postGeo = new THREE.CylinderGeometry(0.14, 0.17, 1.7, 7);
      const perSide = 25;
      const posts = new THREE.InstancedMesh(postGeo, postMat, perSide * 4);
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

    // 3) Iconic Cozy Hachiko Statue & Sakura Plaza (Hachiko Square!)
    const hachikoPos = resolveCollision(18, 46, 2.2);
    const hachiGroup = new THREE.Group();
    hachiGroup.position.set(hachikoPos.x, 0, hachikoPos.z);
    hachiGroup.add(Toon.makeContactShadow(2.8, 0.7));
    const ped = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(1.7, 2.0, 1.2, 12), 0xe6ccb2, {}, 1.04);
    ped.position.y = 0.6;
    hachiGroup.add(ped);
    const bronzeDog = Toon.buildShibaCompanion3D();
    bronzeDog.root.scale.setScalar(1.7);
    bronzeDog.root.position.y = 1.2;
    hachiGroup.add(bronzeDog.root);
    const hSignTex = makeCozySignTexture('ハチ公広場', 'HACHIKO SQUARE', '#e07a5f');
    const hSign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.5), new THREE.MeshBasicMaterial({ map: hSignTex, side: THREE.DoubleSide }));
    hSign.position.set(0, 4.1, 0);
    hachiGroup.add(hSign);
    worldGroup.add(hachiGroup);
    addStaticCollider({ type: 'circle', x: hachikoPos.x, z: hachikoPos.z, r: 2.0, label: 'hachiko pedestal' });

    // 4) Opt-In Challenge Gates (Subway Purge & Boss Arena — styled cleanly like Japanese torii/station signs!)
    const purgePos = resolveCollision(38, 56, 3.0);
    const sealGroup = new THREE.Group();
    sealGroup.position.set(purgePos.x, 0, purgePos.z);
    sealGroup.add(Toon.makeContactShadow(2.4, 0.7));
    const sealTex = makeCozySignTexture('渋谷駅 浄化', '1P VOXEL CHALLENGE', '#d98a94');
    const sealSlab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.4), new THREE.MeshBasicMaterial({ map: sealTex }));
    Toon.addOutline(sealSlab, 1.05, 0x3b2f2f);
    sealSlab.position.y = 2.6;
    const pPost1 = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.14, 0.14, 2.8, 8), 0xe07a5f, {}, 1.08);
    pPost1.position.set(-1.6, 1.4, 0);
    const pPost2 = pPost1.clone(); pPost2.position.x = 1.6;
    sealGroup.add(pPost1, pPost2, sealSlab);
    worldGroup.add(sealGroup);
    for (const px of [-1.6, 1.6]) {
      addStaticCollider({ type: 'circle', x: purgePos.x + px, z: purgePos.z, r: 0.24, label: 'seal gate post' });
    }

    const bossPos = resolveCollision(28, 16, 3.2);
    const bossGate = new THREE.Group();
    bossGate.position.set(bossPos.x, 0, bossPos.z);
    bossGate.add(Toon.makeContactShadow(3.4, 0.7));
    // Japanese Torii-inspired Challenge Arch!
    const tL = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.24, 0.28, 5.2, 10), 0xe63946, {}, 1.06);
    tL.position.set(-2.6, 2.6, 0);
    const tR = tL.clone(); tR.position.x = 2.6;
    const tTop = Toon.makeOutlinedMesh(new THREE.BoxGeometry(6.8, 0.55, 0.65), 0xe63946, {}, 1.05);
    tTop.position.set(0, 5.1, 0);
    const tSub = Toon.makeOutlinedMesh(new THREE.BoxGeometry(5.6, 0.32, 0.42), 0xd62828, {}, 1.05);
    tSub.position.set(0, 4.15, 0);
    const bSignTex = makeCozySignTexture('決戦ゲート', 'BOSS ARENA', '#e63946');
    const bSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.3), new THREE.MeshBasicMaterial({ map: bSignTex, side: THREE.DoubleSide }));
    bSign.position.set(0, 3.1, 0);
    bossGate.add(tL, tR, tTop, tSub, bSign);
    worldGroup.add(bossGate);
    for (const px of [-2.6, 2.6]) {
      addStaticCollider({ type: 'circle', x: bossPos.x + px, z: bossPos.z, r: 0.36, label: 'boss gate post' });
    }

    // 5) Cozy Japanese Wooden Bulletin Board (掲示板) for Scramble Sign Quizzes!
    const signPos = findSidewalkPos(13.5, -13.5, 8);
    const boardGroup = new THREE.Group();
    boardGroup.position.set(signPos.x, 0, signPos.z);
    boardGroup.rotation.y = -Math.PI * 0.22;
    boardGroup.add(Toon.makeContactShadow(1.4, 0.55));
    const bp1 = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 7), 0x8d6346, {}, 1.08);
    bp1.position.set(-1.1, 1.1, 0);
    const bp2 = bp1.clone(); bp2.position.x = 1.1;
    const bTex = makeCozySignTexture('渋谷 掲示板', 'DAILY QUIZ BOARD', '#7fa8bc');
    const bPanel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.35, 0.16), new THREE.MeshBasicMaterial({ map: bTex }));
    Toon.addOutline(bPanel, 1.05, 0x3b2f2f);
    bPanel.position.y = 1.7;
    const bRoof = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.85, 0.18, 0.72), 0x7f5539, {}, 1.05);
    bRoof.position.set(0, 2.48, 0);
    boardGroup.add(bp1, bp2, bPanel, bRoof);
    worldGroup.add(boardGroup);
    addStaticCollider({ type: 'box', x: signPos.x, z: signPos.z, w: 2.6, d: 0.4, yaw: -Math.PI * 0.22, label: 'bulletin board' });

    // 6) Dedicated 3D RPG Quest Bulletin Board (クエスト掲示板) on Southwest Scramble Sidewalk Plaza!
    const questBoardPos = findSidewalkPos(-15.5, 13.5, 8);
    const qBoard = new THREE.Group();
    qBoard.position.set(questBoardPos.x, 0, questBoardPos.z);
    qBoard.rotation.y = Math.PI * 0.25;
    qBoard.add(Toon.makeContactShadow(1.9, 0.6));
    const qp1 = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 8), 0x6f4528, {}, 1.07);
    qp1.position.set(-1.35, 1.38, 0);
    const qp2 = qp1.clone(); qp2.position.x = 1.35;
    const qTex = makeCozySignTexture('クエスト掲示板', 'QUEST · FORGE · BAG', '#f59e0b');
    const qPanel = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.62, 0.22), new THREE.MeshBasicMaterial({ map: qTex }));
    Toon.addOutline(qPanel, 1.04, 0x3b2f2f);
    qPanel.position.y = 1.9;
    const qRoof = Toon.makeOutlinedMesh(new THREE.BoxGeometry(3.35, 0.26, 0.96), 0x4a2c17, {}, 1.04);
    qRoof.position.set(0, 2.86, 0);
    // Decorative pinned quest scrolls & warm hanging lantern
    const flyerCols = [0xfef3c7, 0xffe4e6, 0xdbeafe];
    flyerCols.forEach((fc, idx) => {
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.04), Toon.toonMat(fc));
      fl.position.set(-0.78 + idx * 0.78, 1.55, 0.14);
      fl.rotation.z = (idx - 1) * 0.08;
      qBoard.add(fl);
    });
    const qLant = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    qLant.scale.set(0.85, 1.25, 0.85);
    qLant.position.set(1.52, 2.35, 0.2);
    qBoard.add(qp1, qp2, qPanel, qRoof, qLant);
    worldGroup.add(qBoard);
    addStaticCollider({ type: 'box', x: questBoardPos.x, z: questBoardPos.z, w: 3.0, d: 0.45, yaw: Math.PI * 0.25, label: 'quest board' });

    // 7) Framed North Yoyogi Outskirts Sanctuary Gate (stone apron + twin lanterns + guide sign)
    const northGatePos = resolveCollision(0, -24, 2.2);
    const nApron = new THREE.Mesh(
      new THREE.CircleGeometry(3.8, 20),
      new THREE.MeshBasicMaterial({ color: 0xe6dec8, side: THREE.DoubleSide })
    );
    nApron.rotation.x = -Math.PI / 2;
    nApron.position.set(northGatePos.x, 0.05, northGatePos.z - 0.8);
    const nGlow = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 2.45, 24),
      new THREE.MeshBasicMaterial({ color: 0x8fc79b, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    nGlow.rotation.x = -Math.PI / 2;
    nGlow.position.set(northGatePos.x, 0.07, northGatePos.z - 0.8);
    worldGroup.add(nApron, nGlow);
    if (Assets) {
      Assets.mount('prop_stone_lantern', worldGroup, { x: northGatePos.x - 3.3, y: 0, z: northGatePos.z - 1.2, scale: 0.92 });
      Assets.mount('prop_stone_lantern', worldGroup, { x: northGatePos.x + 3.3, y: 0, z: northGatePos.z - 1.2, scale: 0.92 });
    }
    for (const px of [-3.3, 3.3]) {
      addStaticCollider({ type: 'circle', x: northGatePos.x + px, z: northGatePos.z - 1.2, r: 0.42, label: 'north gate lantern' });
    }

    // 8) Phase 2: Ginza Line Asakusa Ticket Machine & Station Gate near Shibuya Station plaza
    const asakusaStationPos = findSidewalkPos(48.5, 34.5, 10);
    const asGate = new THREE.Group();
    asGate.position.set(asakusaStationPos.x, 0, asakusaStationPos.z);
    asGate.add(Toon.makeContactShadow(2.2, 0.7));
    const kioskBase = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.3, 2.25, 0.95), 0xf8fafc, {}, 1.04);
    kioskBase.position.y = 1.12;
    const kioskStripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 0.34, 1.0),
      Toon.toonMat(0xf59e0b) // Ginza Line orange-gold stripe
    );
    kioskStripe.position.y = 2.08;
    const kioskScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.82),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    kioskScreen.position.set(0, 1.38, 0.49);
    const asTex = makeCozySignTexture('銀座線 · 浅草行き', 'ASAKUSA TICKET', '#c83e2b');
    const asSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.25, 0.2),
      new THREE.MeshBasicMaterial({ map: asTex })
    );
    Toon.addOutline(asSign, 1.04, 0x3b2f2f);
    asSign.position.set(0, 3.05, 0);
    const asRing = new THREE.Mesh(
      new THREE.RingGeometry(1.85, 2.2, 24),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    asRing.rotation.x = -Math.PI / 2;
    asRing.position.set(0, 0.07, 1.35);
    asGate.add(kioskBase, kioskStripe, kioskScreen, asSign, asRing);
    worldGroup.add(asGate);
    addStaticCollider({ type: 'box', x: asakusaStationPos.x, z: asakusaStationPos.z, w: 2.5, d: 1.1, yaw: 0, label: 'asakusa ticket machine' });

    // 9) Phase 3: Shinkansen Kyoto Ticket Machine & Transfer Kiosk at Shibuya Station plaza
    const kyotoStationPos = findSidewalkPos(42.5, 42.5, 10);
    const kyGate = new THREE.Group();
    kyGate.position.set(kyotoStationPos.x, 0, kyotoStationPos.z);
    kyGate.add(Toon.makeContactShadow(2.2, 0.7));
    const kyBase = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.3, 2.25, 0.95), 0xf8fafc, {}, 1.04);
    kyBase.position.y = 1.12;
    const kyStripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.38, 0.34, 1.0),
      Toon.toonMat(0x1d4ed8) // Tokaido Shinkansen blue stripe
    );
    kyStripe.position.y = 2.08;
    const kyScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 0.82),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    kyScreen.position.set(0, 1.38, 0.49);
    const kyTex = makeCozySignTexture('新幹線 · 京都行き', 'SHINKANSEN TICKET', '#1d4ed8');
    const kySign = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 1.25, 0.2),
      new THREE.MeshBasicMaterial({ map: kyTex })
    );
    Toon.addOutline(kySign, 1.04, 0x3b2f2f);
    kySign.position.set(0, 3.05, 0);
    const kyRing = new THREE.Mesh(
      new THREE.RingGeometry(1.85, 2.2, 24),
      new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    kyRing.rotation.x = -Math.PI / 2;
    kyRing.position.set(0, 0.07, 1.35);
    kyGate.add(kyBase, kyStripe, kyScreen, kySign, kyRing);
    worldGroup.add(kyGate);
    addStaticCollider({ type: 'box', x: kyotoStationPos.x, z: kyotoStationPos.z, w: 2.5, d: 1.1, yaw: 0, label: 'kyoto shinkansen ticket machine' });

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
      const sideMat = isNight ? pair.nightMat : pair.dayMat;
      for (const m of pair.meshes) {
        m.material = [pair.roofMat, sideMat];
      }
    }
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
    const glassWarm = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.92 });
    const glassCool = new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.9 });
    const handleGold = new THREE.MeshBasicMaterial({ color: 0xffd166 });

    const tex109Win = new THREE.MeshBasicMaterial({ map: makeShowcaseWindowTexture('fashion_109') });
    const texSeibuWin = new THREE.MeshBasicMaterial({ map: makeShowcaseWindowTexture('fashion_seibu') });
    const texClinicWin = new THREE.MeshBasicMaterial({ map: makeShowcaseWindowTexture('clinic_glass') });
    const texBicWin = new THREE.MeshBasicMaterial({ map: makeShowcaseWindowTexture('bic_tv') });
    const texHikWin = new THREE.MeshBasicMaterial({ map: makeShowcaseWindowTexture('hikarie_glass') });
    const texSalonWin = new THREE.MeshBasicMaterial({ map: makeShowcaseWindowTexture('salon_window') });
    const texMangaRack = new THREE.MeshBasicMaterial({ map: makeShowcaseWindowTexture('manga_rack') });

    // Per-shop visual architecture config — 15 UNMISTAKABLY DISTINCT FACADES!
    const SHOP_ARCH = {
      shop_ramen:    { wall: 0x5c3a21, frame: 0x3b2314, door: 0x7f5539, glass: glassWarm,    roof: 'tiled',    vert: 'ラーメン', vBg: '#b91c1c', vFg: '#fffdf7' },
      shop_ryokan:   { wall: 0xf7f2e7, frame: 0x4a3222, door: 0x7f5539, glass: glassWarm,    roof: 'tiled',    vert: '桜旅館',   vBg: '#881337', vFg: '#fffdf7' },
      shop_bank:     { wall: 0xf1ece1, frame: 0x1e3a8a, door: 0x1d4ed8, glass: glassCool,    roof: 'pediment', vert: '銀行ATM',  vBg: '#1d4ed8', vFg: '#ffffff' },
      shop_pharmacy: { wall: 0xffffff, frame: 0x16a34a, door: 0x22c55e, glass: glassCool,    roof: 'flat_col', vert: '薬ドラッグ', vBg: '#16a34a', vFg: '#ffffff' },
      shop_salon:    { wall: 0xfff1f5, frame: 0xec4899, door: 0xf472b6, glass: texSalonWin,  roof: 'awning',   vert: '美容室',   vBg: '#fff1f5', vFg: '#db2777' },
      shop_cinema:   { wall: 0x271822, frame: 0xf59e0b, door: 0xbe123c, glass: glassWarm,    roof: 'marquee',  vert: '映画館',   vBg: '#be123c', vFg: '#ffd166' },
      shop_markcity: { wall: 0xb07546, frame: 0x4a2c17, door: 0x6f4528, glass: glassWarm,    roof: 'awning',   vert: '珈琲店',   vBg: '#4a2c17', vFg: '#fef3c7' },
      shop_bic:      { wall: 0xf8fafc, frame: 0xe11d48, door: 0x0284c7, glass: texBicWin,    roof: 'flat_col', vert: '家電カメラ', vBg: '#e11d48', vFg: '#fef08a' },
      shop_109:      { wall: 0xfff0f6, frame: 0xd96c75, door: 0xd98a94, glass: tex109Win,    roof: 'canopy',   vert: '109',      vBg: '#d96c75', vFg: '#ffffff' },
      shop_seibu:    { wall: 0xfffaf0, frame: 0xd97706, door: 0xb45309, glass: texSeibuWin,  roof: 'canopy',   vert: '西武百貨', vBg: '#fffdf7', vFg: '#b45309' },
      shop_hotel:    { wall: 0x3b1838, frame: 0xf59e0b, door: 0x78350f, glass: glassWarm,    roof: 'portico',  vert: 'ホテル',   vBg: '#3b1838', vFg: '#ffd166' },
      shop_clinic:   { wall: 0xf0f9ff, frame: 0x0284c7, door: 0x7fa8bc, glass: texClinicWin, roof: 'canopy',   vert: 'クリニック', vBg: '#0284c7', vFg: '#ffffff' },
      shop_hikarie:  { wall: 0xdbeafe, frame: 0x1e3a8a, door: 0x0284c7, glass: texHikWin,    roof: 'canopy',   vert: 'ヒカリエ', vBg: '#1e3a8a', vFg: '#ffffff' },
      shop_station:  { wall: 0xf8fafc, frame: 0x65a30d, door: 0x1d4ed8, glass: glassCool,    roof: 'jr_band',  vert: 'JR渋谷駅', vBg: '#65a30d', vFg: '#ffffff' },
      shop_dojo:     { wall: 0x3b1e6d, frame: 0xf59e0b, door: 0x6d28d9, glass: texMangaRack, roof: 'tiled',    vert: '漫画道場', vBg: '#4c1d95', vFg: '#fef08a' }
    };

    for (const s of shops || []) {
      const cfg = SHOP_ARCH[s.id] || SHOP_ARCH.shop_seibu;
      const g = new THREE.Group();
      g.position.set(s.wx, 0, s.wz);
      g.rotation.y = s.yaw;

      const w = Math.min(7.6, Math.max(5.8, s.wallWidth || 6.4));
      // Shell + front props are solid (door apron stays open). This is
      // what stops shop_109 / shop_hikarie facades being walk-through.
      for (const spec of shopColliderSpecs(s, w)) addStaticCollider(spec);
      const frameMat = Toon.toonMat(cfg.frame);
      const doorMat = Toon.toonMat(cfg.door);

      // 1) Bespoke Ground-Floor Storefront Shell flush against OSM Building
      const surround = Toon.makeOutlinedMesh(new THREE.BoxGeometry(w, 4.4, 0.56), cfg.wall, {}, 1.03);
      surround.position.set(0, 2.2, 0.14);
      g.add(surround);

      // Left & Right Display Windows (with shop-matched showcase textures & sills!)
      const winW = (w - 2.35) * 0.44;
      if (winW > 0.65) {
        const wL = new THREE.Mesh(new THREE.BoxGeometry(winW, 2.15, 0.14), cfg.glass);
        wL.position.set(-(1.18 + winW * 0.5), 1.78, 0.44);
        const wR = wL.clone();
        wR.position.x = 1.18 + winW * 0.5;
        const sillL = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.18, 0.2, 0.34), frameMat);
        sillL.position.set(wL.position.x, 0.65, 0.52);
        const sillR = sillL.clone(); sillR.position.x = wR.position.x;
        g.add(wL, wR, sillL, sillR);
      }

      // Center Entrance Door (Double glass doors for modern venues, Wood/Lattice for traditional!)
      const isModernGlass = /bank|pharmacy|bic|109|hikarie|clinic|station/.test(s.id);
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 3.0, 0.24), frameMat);
      doorFrame.position.set(0, 1.5, 0.42);
      g.add(doorFrame);
      if (isModernGlass) {
        const dGlassMat = s.id === 'shop_clinic' ? glassCool : (s.id === 'shop_109' ? glassWarm : glassCool);
        const glassDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.75, 0.1), dGlassMat);
        glassDoorL.position.set(-0.46, 1.4, 0.52);
        const glassDoorR = glassDoorL.clone(); glassDoorR.position.x = 0.46;
        const barL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.65, 6), handleGold);
        barL.position.set(-0.1, 1.32, 0.6);
        const barR = barL.clone(); barR.position.x = 0.1;
        g.add(glassDoorL, glassDoorR, barL, barR);
      } else {
        const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.74, 2.74, 0.14), doorMat);
        doorLeaf.position.set(0, 1.38, 0.52);
        const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.38), glassWarm);
        doorGlass.position.set(0, 1.86, 0.61);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 6), handleGold);
        handle.position.set(0.58, 1.28, 0.65);
        g.add(doorLeaf, doorGlass, handle);
        if (s.id === 'shop_ryokan' || s.id === 'shop_ramen') {
          for (let lx = -0.45; lx <= 0.45; lx += 0.22) {
            const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.38, 0.04), frameMat);
            slat.position.set(lx, 1.86, 0.62);
            g.add(slat);
          }
        }
      }

      // 2) Roof / Canopy / Portico Architecture — COMPLETELY DIFFERENT BY SHOP TYPE!
      if (cfg.roof === 'tiled' && Assets) {
        Assets.mount('prop_ryokan_roof', g, { x: 0, y: 3.15, z: 1.05, scale: w / 7.2 });
      } else if (cfg.roof === 'pediment' && Assets) {
        Assets.mount('prop_bank_columns', g, { x: 0, y: 0, z: 1.12, scale: w / 7.2 });
      } else if (cfg.roof === 'marquee') {
        const marq = Toon.makeOutlinedMesh(new THREE.BoxGeometry(w + 0.7, 0.88, 2.2), 0xbe123c, {}, 1.03);
        marq.position.set(0, 3.82, 1.35);
        const goldBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.78, 0.14, 2.28), handleGold);
        goldBand.position.set(0, 3.44, 1.35);
        g.add(marq, goldBand);
        const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
        for (let bx = -w * 0.46; bx <= w * 0.46; bx += 0.68) {
          const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), bulbMat);
          b1.position.set(bx, 3.82, 2.48);
          g.add(b1);
        }
      } else if (cfg.roof === 'portico') {
        const portCol = s.id === 'shop_seibu' ? 0x581c4f : 0x3b1838;
        const canopy = Toon.makeOutlinedMesh(new THREE.BoxGeometry(w + 0.25, 0.65, 2.6), portCol, {}, 1.03);
        canopy.position.set(0, 3.72, 1.5);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.16, 2.68), handleGold);
        trim.position.set(0, 3.40, 1.5);
        g.add(canopy, trim);
        for (const px of [-w * 0.46, w * 0.46]) {
          const col = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.14, 0.16, 3.4, 12), 0xf59e0b, {}, 1.06);
          col.position.set(px, 1.7, 2.52);
          g.add(col);
        }
      } else if (cfg.roof === 'jr_band') {
        const jrTex = makeJrStationBandTexture();
        const jrCanopy = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 1.15, 2.0), new THREE.MeshBasicMaterial({ map: jrTex }));
        Toon.addOutline(jrCanopy, 1.03, 0x3b2f2f);
        jrCanopy.position.set(0, 3.82, 1.25);
        g.add(jrCanopy);
      } else if (cfg.roof === 'flat_col') {
        const flatCanopy = Toon.makeOutlinedMesh(new THREE.BoxGeometry(w + 0.45, 0.56, 1.85), cfg.frame, {}, 1.03);
        flatCanopy.position.set(0, 3.68, 1.15);
        const whiteTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.12, 1.9), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        whiteTrim.position.set(0, 3.96, 1.15);
        g.add(flatCanopy, whiteTrim);
      } else if (cfg.roof === 'canopy') {
        const glassCan = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.4, 0.18, 2.1),
          new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 })
        );
        glassCan.position.set(0, 3.62, 1.3);
        const edgeBar = Toon.makeOutlinedMesh(new THREE.BoxGeometry(w + 0.48, 0.24, 0.2), cfg.frame, {}, 1.04);
        edgeBar.position.set(0, 3.62, 2.34);
        g.add(glassCan, edgeBar);
      } else {
        const awningTex = makeStripedAwningTexture(s.accentHex);
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.4, 0.24, 1.85),
          new THREE.MeshToonMaterial({ map: awningTex, gradientMap: Toon.getToonGradient() })
        );
        Toon.addOutline(awning, 1.03, 0x3b2f2f);
        awning.position.set(0, 3.62, 1.15);
        awning.rotation.x = 0.28;
        g.add(awning);
      }

      // 3) Crisp Header Signboard — ZERO OBSTRUCTION BY HERO PROPS!
      // On shop_station, the unified JY20 JR 渋谷駅 lime-green canopy IS the main sign (no duplicate overlapping sign behind it!)
      const signY = cfg.roof === 'pediment' ? 6.85
        : (cfg.roof === 'tiled' ? 5.05 : 4.72);
      if (s.id !== 'shop_station') {
        const signAccent = s.id === 'shop_clinic' ? '#0284c7' : s.accentHex;
        const signTex = makeCozySignTexture(s.nameJa, `OPEN · ${tKo(s.nameKo)}`, signAccent);
        const headerSign = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.86, 1.16, 0.22),
          new THREE.MeshBasicMaterial({ map: signTex })
        );
        Toon.addOutline(headerSign, 1.04, 0x3b2f2f);
        headerSign.position.set(0, signY, 0.53);
        g.add(headerSign);
      }

      const vTex = makeVerticalSignTexture(cfg.vert, cfg.vBg, cfg.vFg);
      const sideSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 2.4, 0.96),
        new THREE.MeshBasicMaterial({ map: vTex })
      );
      Toon.addOutline(sideSign, 1.04, 0x3b2f2f);
      // Hangs outboard of every canopy/awning/marquee slab (widest is
      // marquee at w/2+0.35, tiled roof GLB ~w/2+0.37; sign inner edge
      // is w/2+0.51) on two brackets, top (6.15) below the lowest host
      // rooflines (salon/ryokan ~6.2) instead of spearing the roof slab.
      sideSign.position.set(w * 0.5 + 0.62, 4.95, 0.95);
      g.add(sideSign);
      for (const by of [4.1, 5.8]) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.09), frameMat);
        bracket.position.set(w * 0.5 + 0.28, by, 0.95);
        g.add(bracket);
      }

      // 4) UNMISTAKABLE SHOP-SPECIFIC BLENDER .GLB HERO PROPS — SEATED DIRECTLY ATOP SIGNBOARD FOR 100% VISIBILITY!
      const crownY = signY + 0.58; // Rests flush directly atop the header signboard frame!

      if (s.id === 'shop_ramen') {
        if (Assets) Assets.mount('prop_ramen_bowl', g, { x: 0, y: crownY, z: 0.85, scale: 0.88, spinY: 0.35 });
        const norenTex = makeNorenTexture('ラーメン', '#b91c1c', '#fffdf7');
        for (const nx of [-0.62, 0, 0.62]) {
          const flap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.86, 0.05), new THREE.MeshBasicMaterial({ map: norenTex }));
          flap.position.set(nx, 2.75, 1.05);
          g.add(flap);
        }
        for (const lx of [-1.45, 1.45]) {
          const lant = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
          lant.scale.set(0.85, 1.35, 0.85);
          lant.position.set(lx, 2.65, 1.05);
          g.add(lant);
        }
      } else if (s.id === 'shop_bank') {
        if (Assets) {
          Assets.mount('prop_bank_atm', g, { x: -w * 0.37, y: 0, z: 1.85, scale: 0.95 });
          Assets.mount('prop_bank_atm', g, { x: w * 0.37, y: 0, z: 1.85, scale: 0.95 });
        }
      } else if (s.id === 'shop_pharmacy') {
        if (Assets) Assets.mount('prop_pharmacy_cross', g, { x: 0, y: crownY, z: 0.82, scale: 0.92, bobAmp: 0.06, bobSpeed: 2.0 });
        // Stocked 3-tier colorful medicine & cosmetics street display racks!
        for (const bx of [-w * 0.36, w * 0.36]) {
          const rack = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.25, 1.05, 0.65), 0xf8fafc, {}, 1.05);
          rack.position.set(bx, 0.52, 1.18);
          g.add(rack);
          const boxCols = [0xef4444, 0x22c55e, 0x38bdf8, 0xf59e0b];
          for (let i = 0; i < 4; i++) {
            const mb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), Toon.toonMat(boxCols[i]));
            mb.position.set(bx - 0.38 + i * 0.25, 1.18, 1.18);
            g.add(mb);
          }
          const tag = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.06), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
          tag.position.set(bx, 0.82, 1.54);
          g.add(tag);
        }
      } else if (s.id === 'shop_salon') {
        if (Assets) {
          Assets.mount('prop_salon_barberpole', g, { x: -w * 0.41, y: 0, z: 1.38, scale: 1.02, spinY: 2.4 });
          Assets.mount('prop_salon_barberpole', g, { x: w * 0.41, y: 0, z: 1.38, scale: 1.02, spinY: 2.4 });
          Assets.mount('prop_salon_scissors', g, { x: 0, y: crownY, z: 0.8, scale: 0.96 });
        }
      } else if (s.id === 'shop_cinema') {
        if (Assets) Assets.mount('prop_cinema_marquee', g, { x: 0, y: crownY, z: 0.85, scale: 0.95 });
        const carpet = new THREE.Mesh(
          new THREE.PlaneGeometry(2.35, 3.2),
          new THREE.MeshBasicMaterial({ color: 0xbe123c, side: THREE.DoubleSide })
        );
        carpet.rotation.x = -Math.PI / 2;
        carpet.position.set(0, 0.06, 2.0);
        g.add(carpet);
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.9, 0.14), new THREE.MeshBasicMaterial({ map: makePosterTexture('渋谷大冒険', 'NOW SHOWING', '#c96f5e', '#7a5a6e') }));
        p1.position.set(-w * 0.34, 1.78, 0.56);
        const p2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.9, 0.14), new THREE.MeshBasicMaterial({ map: makePosterTexture('言霊の剣', 'IMAX 3D', '#6e93a8', '#3e5a68') }));
        p2.position.set(w * 0.34, 1.78, 0.56);
        g.add(p1, p2);
      } else if (s.id === 'shop_markcity') {
        if (Assets) Assets.mount('prop_cafe_cup', g, { x: 0, y: crownY, z: 0.82, scale: 0.86, spinY: 0.28 });
        // Handwritten Cafe Menu Chalkboard A-Frame!
        const menuTex = makeMiniPlaqueTexture(['☕ MENU', '珈琲 ¥450', '抹茶ラテ ¥520', 'ケーキ ¥600'], '#1e293b', '#b45309', '#fef3c7');
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.24, 0.12), new THREE.MeshBasicMaterial({ map: menuTex }));
        Toon.addOutline(board, 1.05, 0x3b2f2f);
        board.position.set(-w * 0.36, 0.62, 1.55);
        board.rotation.x = -0.15;
        // Outdoor Cafe Bistro Table + 2 Chairs + Porcelain Cup!
        const tx = w * 0.34, tz = 1.55;
        const tLeg = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.06, 0.12, 0.78, 8), 0x3b2f2f, {}, 1.06);
        tLeg.position.set(tx, 0.39, tz);
        const tTop = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 14), 0xfff8eb, {}, 1.05);
        tTop.position.set(tx, 0.80, tz);
        const miniCup = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.10, 0.08, 0.15, 10), 0xffffff, {}, 1.06);
        miniCup.position.set(tx, 0.91, tz);
        g.add(board, tLeg, tTop, miniCup);
        for (const cx of [-0.62, 0.62]) {
          const seat = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 10), 0xd97706, {}, 1.06);
          seat.position.set(tx + cx, 0.48, tz);
          const leg = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.04, 0.05, 0.48, 8), 0x3b2f2f, {}, 1.06);
          leg.position.set(tx + cx, 0.24, tz);
          const back = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.06, 0.42, 0.38), 0xd97706, {}, 1.06);
          back.position.set(tx + cx + (cx > 0 ? 0.2 : -0.2), 0.70, tz);
          g.add(seat, leg, back);
        }
      } else if (s.id === 'shop_ryokan') {
        if (Assets) {
          Assets.mount('prop_stone_lantern', g, { x: -w * 0.42, y: 0, z: 1.65, scale: 0.95 });
          Assets.mount('prop_stone_lantern', g, { x: w * 0.42, y: 0, z: 1.65, scale: 0.95 });
        }
        const norenTex = makeNorenTexture('♨ 桜旅館', '#881337', '#fffdf7');
        for (const nx of [-0.58, 0.58]) {
          const flap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.88, 0.05), new THREE.MeshBasicMaterial({ map: norenTex }));
          flap.position.set(nx, 2.75, 1.05);
          g.add(flap);
        }
        const trunk = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.12, 0.18, 2.0, 7), 0x5c3a21, {}, 1.06);
        trunk.position.set(-w * 0.59, 1.0, 1.45);
        const crown = Toon.makeOutlinedMesh(new THREE.DodecahedronGeometry(0.88, 1), 0xffb7c5, {}, 1.04);
        crown.position.set(-w * 0.59, 2.25, 1.45);
        g.add(trunk, crown);
      } else if (s.id === 'shop_bic') {
        if (Assets) Assets.mount('prop_bic_camera', g, { x: 0, y: crownY, z: 0.85, scale: 0.95 });
        // Bold Red & Yellow Vertical Japanese Electronics Sale Banners (のぼり / 懸垂幕)!
        const banTexL = makeMiniPlaqueTexture(['カメラ', '一眼レフ', '大特価', 'SALE!'], '#e11d48', '#fde047', '#ffffff');
        const banTexR = makeMiniPlaqueTexture(['最新家電', 'ゲーム', '免税', 'TAX FREE'], '#0284c7', '#fde047', '#fef08a');
        const bL = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.95, 0.12), new THREE.MeshBasicMaterial({ map: banTexL }));
        Toon.addOutline(bL, 1.04, 0x1e293b);
        bL.position.set(-w * 0.44, 1.25, 1.45);
        const bR = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.95, 0.12), new THREE.MeshBasicMaterial({ map: banTexR }));
        Toon.addOutline(bR, 1.04, 0x1e293b);
        bR.position.set(w * 0.44, 1.25, 1.45);
        g.add(bL, bR);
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
        // Luxury Department Store Stacked Gold-Ribbon Gift Boxes + Plush Champagne Carpet!
        const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.8), new THREE.MeshBasicMaterial({ color: 0xd97706, side: THREE.DoubleSide }));
        carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.06, 1.85);
        const gb1 = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.88, 0.72, 0.88), 0xf59e0b, {}, 1.05);
        gb1.position.set(w * 0.33, 0.36, 1.42);
        const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.74, 0.16), new THREE.MeshBasicMaterial({ color: 0xbe123c }));
        rib1.position.copy(gb1.position);
        const gb2 = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.60, 0.52, 0.60), 0xbe123c, {}, 1.05);
        gb2.position.set(w * 0.33, 0.98, 1.42);
        gb2.rotation.y = 0.35;
        const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.54, 0.14), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
        rib2.position.copy(gb2.position); rib2.rotation.y = 0.35;
        g.add(carpet, gb1, rib1, gb2, rib2);
      } else if (s.id === 'shop_hotel') {
        // Shift golden trolley cleanly clear of the right portico pillar + Add 4 Glowing Golden Hotel Stars atop signboard!
        if (Assets) Assets.mount('prop_hotel_trolley', g, { x: w * 0.28, y: 0, z: 1.65, rotY: -0.3, scale: 0.92 });
        for (const sx of [-1.2, -0.4, 0.4, 1.2]) {
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
          Toon.addOutline(star, 1.12, 0x78350f);
          star.position.set(sx, crownY + 0.32, 0.72);
          g.add(star);
        }
        const carpet = new THREE.Mesh(
          new THREE.PlaneGeometry(2.2, 3.0),
          new THREE.MeshBasicMaterial({ color: 0x881337, side: THREE.DoubleSide })
        );
        carpet.rotation.x = -Math.PI / 2;
        carpet.position.set(0, 0.06, 1.85);
        const urn = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.22, 0.55, 10), 0xe6ccb2, {}, 1.06);
        urn.position.set(-w * 0.32, 0.28, 1.6);
        const topiary = Toon.makeOutlinedMesh(new THREE.SphereGeometry(0.48, 10, 8), 0x40916c, {}, 1.06);
        topiary.position.set(-w * 0.32, 0.95, 1.6);
        // Warm brass wall sconces on hotel pillars
        for (const sx of [-1.25, 1.25]) {
          const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
          sconce.position.set(sx, 2.55, 0.62);
          g.add(sconce);
        }
        g.add(carpet, urn, topiary);
      } else if (s.id === 'shop_clinic') {
        if (Assets) Assets.mount('prop_clinic_emblem', g, { x: 0, y: crownY, z: 0.8, scale: 0.95 });
        const hrsTex = makeMiniPlaqueTexture(['🏥 診療案内', '月-土 9:00-18:00', '内科・小児科', '予約OK'], '#ffffff', '#0284c7', '#0369a1');
        const hrsSign = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.28, 0.12), new THREE.MeshBasicMaterial({ map: hrsTex }));
        Toon.addOutline(hrsSign, 1.05, 0x0369a1);
        hrsSign.position.set(-w * 0.38, 0.72, 1.45);
        g.add(hrsSign);
        const pot = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.30, 0.24, 0.46, 8), 0xffffff, {}, 1.06);
        pot.position.set(w * 0.38, 0.23, 1.35);
        const leaf = Toon.makeOutlinedMesh(new THREE.DodecahedronGeometry(0.46, 1), 0x52b788, {}, 1.06);
        leaf.position.set(w * 0.38, 0.74, 1.35);
        g.add(pot, leaf);
      } else if (s.id === 'shop_station') {
        // Place scaled-up IC ticket gate cleanly clear of the right storefront edge!
        if (Assets) Assets.mount('prop_station_gate', g, { x: w * 0.32, y: 0, z: 2.15, scale: 1.08 });
        // Glowing LED Train Departure Board on left!
        const depTex = makeMiniPlaqueTexture(['🚉 渋谷駅 発車標', '▶ 山手線 内 2分', '▶ 山手線 外 4分', '▶ 湘南新宿 6分'], '#0f172a', '#84cc16', '#4ade80');
        const depBoard = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.48, 0.14), new THREE.MeshBasicMaterial({ map: depTex }));
        Toon.addOutline(depBoard, 1.04, 0x3b2f2f);
        depBoard.position.set(-w * 0.36, 1.65, 1.35);
        const clock = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 18), 0xffffff, {}, 1.06);
        clock.rotation.x = Math.PI / 2;
        clock.position.set(-w * 0.36, 2.9, 0.72);
        g.add(depBoard, clock);
      } else if (s.id === 'shop_dojo') {
        if (Assets) Assets.mount('prop_dojo_books', g, { x: 0, y: crownY, z: 0.9, scale: 0.96, spinY: 0.25 });
        // Two Colorful Outdoor Manga Display Stands + Carved Dojo Plaque!
        for (const rx of [-w * 0.38, w * 0.38]) {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.55, 0.38), texMangaRack);
          Toon.addOutline(stand, 1.04, 0x2e1065);
          stand.position.set(rx, 0.78, 1.35);
          g.add(stand);
        }
        const plaqueTex = makeMiniPlaqueTexture(['言霊道場', '漫画 5万冊', '24H 営業', '読破歓迎'], '#78350f', '#fbbf24', '#fef3c7');
        const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 0.12), new THREE.MeshBasicMaterial({ map: plaqueTex }));
        plaque.position.set(-1.32, 2.2, 0.62);
        g.add(plaque);
        for (const lx of [-1.25, 1.25]) {
          const lant = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
          lant.scale.set(0.85, 1.3, 0.85);
          lant.position.set(lx, 2.85, 1.08);
          g.add(lant);
        }
      } else if (s.id === 'shop_hikarie') {
        // Bold High-Contrast Dark-Navy Architectural Backing + Large Glowing Blender 3D Hikarie Skyscraper Crest!
        const crestPlinth = Toon.makeOutlinedMesh(new THREE.BoxGeometry(3.2, 0.24, 0.72), 0x0f172a, {}, 1.04);
        crestPlinth.position.set(0, crownY + 0.08, 0.85);
        const crestBack = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.6, 2.2, 0.18), 0x0f172a, {}, 1.04);
        crestBack.position.set(0, crownY + 1.2, 0.48);
        g.add(crestPlinth, crestBack);
        if (Assets) Assets.mount('prop_hikarie_emblem', g, { x: 0, y: crownY + 0.18, z: 0.92, scale: 1.24 });
        // Illuminated Corporate Glass Directory Monolith + Twin Corporate Reception Glass Bollards!
        const dirTex = makeMiniPlaqueTexture(['Hikarie', '11F ロビー', '20F オフィス', '34F スカイ'], '#0f172a', '#38bdf8', '#e0f2fe');
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.65, 0.34), new THREE.MeshBasicMaterial({ map: dirTex }));
        Toon.addOutline(pylon, 1.04, 0x1e3a8a);
        pylon.position.set(-w * 0.40, 1.32, 1.55);
        // Sleek Architectural Bamboo Planter + Illuminated Office Tower Plaque on right
        const plan = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.25, 0.62, 0.58), 0x1e293b, {}, 1.05);
        plan.position.set(w * 0.38, 0.31, 1.48);
        const cyanBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.16, 0.24), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        cyanBar.position.set(0, 3.82, 2.38);
        g.add(pylon, plan, cyanBar);
        for (const bx of [-0.32, 0, 0.32]) {
          const stalk = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.06, 0.07, 1.95, 8), 0x22c55e, {}, 1.06);
          stalk.position.set(w * 0.38 + bx, 1.4, 1.48);
          g.add(stalk);
        }
      }

      // 5) Glowing Welcome Mat right at doorX, doorZ (tells player "Enter Here!")
      const matColor = new THREE.Color(s.accentHex || '#ffb703');
      const matMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 1.35),
        new THREE.MeshBasicMaterial({ color: matColor, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
      );
      matMesh.rotation.x = -Math.PI / 2;
      matMesh.position.set(0, 0.07, 1.95);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.42, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.09, 2.35);
      g.add(matMesh, ring);

      worldGroup.add(g);
      shopfrontEntries.push({ shop: s, group: g, ring, ringMat });
    }

    // Decorative facades (striped awnings + lit storefronts + projecting
    // vertical signs 袖看板). Selection is band-quota'd with no distance
    // cap (facadeDecorPlan), so 100m+ streets get lit fake storefronts
    // too; textures are cached per colour/word.
    {
      const vertWords = ['渋谷', '喫茶', '書店', '音楽', '居酒屋', '花屋', '時計', '定食', '写真', '洋菓子'];
      const vertCols = [
        ['#fffdf7', '#e63946'], ['#fef3c7', '#b45309'], ['#e0f2fe', '#0284c7'],
        ['#fce7f3', '#db2777'], ['#dcfce7', '#15803d'], ['#ede9fe', '#6d28d9']
      ];
      const decoColors = ['#e8a7b8', '#74c69d', '#ffb703', '#38bdf8', '#c084fc', '#e07a5f'];
      const glowCols = [0xffe8a3, 0xffd6e0, 0xd6f0ff, 0xfff3c4];
      const awningTexCache = new Map();
      const vertTexCache = new Map();
      const plan = facadeDecorPlan(
        activeBuildings.length ? activeBuildings : (osmData ? osmData.buildings : []), shops);

      plan.awnings.forEach((cd, decoCount) => {
        const yaw = Math.atan2(cd.nx, cd.nz);
        const awW = Math.min(cd.len - 1.2, 7.0);
        const col = decoColors[decoCount % decoColors.length];
        if (!awningTexCache.has(col)) awningTexCache.set(col, makeStripedAwningTexture(col));
        const aw = new THREE.Mesh(
          new THREE.BoxGeometry(awW, 0.22, 1.45),
          new THREE.MeshToonMaterial({ map: awningTexCache.get(col), gradientMap: Toon.getToonGradient() })
        );
        aw.position.set(cd.mx + cd.nx * 0.85, 3.2, cd.mz + cd.nz * 0.85);
        aw.rotation.order = 'YXZ'; // tilt around the awning's own width axis
        aw.rotation.y = yaw;
        aw.rotation.x = 0.24;
        // Lit storefront frame+glow at every distance (was <82m only,
        // which left edge streets dark at night).
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(awW * 0.92, 2.6, 0.1),
          Toon.toonMat(0x4a3b32)
        );
        frame.position.set(cd.mx + cd.nx * 0.12, 1.5, cd.mz + cd.nz * 0.12);
        frame.rotation.y = yaw;
        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(awW * 0.84, 2.3),
          new THREE.MeshBasicMaterial({ color: glowCols[decoCount % glowCols.length] })
        );
        glow.position.set(cd.mx + cd.nx * 0.19, 1.5, cd.mz + cd.nz * 0.19);
        glow.rotation.y = yaw;
        worldGroup.add(aw, frame, glow);
      });

      plan.signs.forEach((cd, vertSignCount) => {
        const arch = pickArchetype(cd.b);
        const hBoost = arch === 'glass_tower' ? 3.5 : arch === 'traditional_machiya' ? -2.0 : 0;
        const rh = Math.min(23, Math.max(6.2, (cd.b.h || 10) * 0.52 + hBoost));
        const [bg, fg] = vertCols[vertSignCount % vertCols.length];
        const word = vertWords[vertSignCount % vertWords.length];
        const key = word + bg + fg;
        if (!vertTexCache.has(key)) vertTexCache.set(key, makeVerticalSignTexture(word, bg, fg));
        // Bottom edge stays above awning height (3.2) and the top below
        // the roofline: the old center formula let short buildings'
        // signs run 2.1..5.9, spearing through awnings and trim.
        const signH = Math.max(1.6, Math.min(3.4, rh - 4.1));
        const signBottom = Math.min(rh - 0.35 - signH, Math.max(3.65, rh * 0.42));
        const vSign = new THREE.Mesh(new THREE.BoxGeometry(0.22, signH, 1.3),
          new THREE.MeshBasicMaterial({ map: vertTexCache.get(key) }));
        Toon.addOutline(vSign, 1.04, 0x3b2f2f);
        vSign.position.set(cd.mx + cd.nx * 0.85, signBottom + signH * 0.5, cd.mz + cd.nz * 0.85);
        vSign.rotation.y = Math.atan2(cd.nx, cd.nz);
        worldGroup.add(vSign);
      });
    }

    return shopfrontEntries;
  }

  window.ShibuyaMap = {
    buildWorldFromOsm,
    buildShopfronts,
    setTimeOfDayVisuals,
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
